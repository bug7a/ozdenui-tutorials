// find.rs - Long Table
// THE SEARCH: finds the rows of the open file that hold a text (in one column or in any of them) and pass a second
// condition (a column over, under or between values: "minutes over 60", "start between 2025-01-01 and 2025-01-31").
// It runs in a thread and answers at once, so the window never waits; a new search stops the one before it.
//
// The page (ui/backend.js):
//   invoke("find_rows", { job, find, text, column, condition })  column: -1 every column, 0.. one column
//        condition: null, or { column, kind: "over" | "under" | "between", from, to }
//   invoke("read_found", { find, start, count })  -> { find, start, rows: [{ row, cells }] }  (row: in the file, from 0)
//   invoke("stop_find")
// and its events (find: the number the page gave, so it drops the events of an old search):
//   "find-progress"  { find, found, bytes, size }       at most every PROGRESS_INTERVAL
//   "find-done"      { find, found, millis, error }
//
// WHY a quick look at the bytes first: most rows do not hold the text; only the rows whose bytes hold it (ASCII letters
// in any case) are cut into cells and looked at again, cell by cell.

use crate::table::{read_row, scan_row_ends, Source, Tables, CHANGED, PROGRESS_INTERVAL};
use memchr::memmem;
use serde::{Deserialize, Serialize};
use std::cmp::Ordering as Order;
use std::fs::File;
use std::io::{self, BufReader, Read, Seek, SeekFrom};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, RwLock};
use std::time::Instant;
use tauri::{AppHandle, Emitter, State};

const FIND_BUFFER: usize = 1 << 20;
// WHY a limit: a text found in nearly every row of a huge file (a "1" in all columns) would fill the memory with offsets.
// The count goes on to the end; the first MAX_FOUND are kept and can be shown.
const MAX_FOUND: usize = 2_000_000;
const MAX_READ: u64 = 2000;

/// The search that runs (or ran last), kept in Tables
pub struct Find {
    id: u32,
    stop: AtomicBool,
    source: Arc<Source>,
    found: RwLock<Vec<(u64, u64)>>, // (row, byte offset of the row)
}

/// The second condition
#[derive(Clone, Deserialize)]
pub struct Condition {
    column: usize,
    kind: String, // "over", "under", "between"
    from: String,
    to: String,
}

#[derive(Clone, Serialize)]
struct Progress {
    find: u32,
    found: u64,
    bytes: u64,
    size: u64,
}

#[derive(Clone, Serialize)]
struct Done {
    find: u32,
    found: u64,
    millis: f64,
    error: Option<String>,
}

#[derive(Serialize)]
pub struct FoundRow {
    row: u64,
    cells: Vec<String>,
}

#[derive(Serialize)]
pub struct Found {
    find: u32,
    start: u64,
    rows: Vec<FoundRow>,
}

/// Starts a search in the open file (job: its number) and answers at once
#[tauri::command]
pub fn find_rows(
    app: AppHandle,
    tables: State<Tables>,
    job: u32,
    find: u32,
    text: String,
    column: i64,
    condition: Option<Condition>,
) -> Result<(), String> {
    let source = tables
        .current
        .lock()
        .map_err(|error| error.to_string())?
        .clone()
        .filter(|source| source.job.load(Ordering::SeqCst) == job)
        .ok_or("Another file is open")?;
    let run = Arc::new(Find {
        id: find,
        stop: AtomicBool::new(false),
        source,
        found: RwLock::new(Vec::new()),
    });
    let mut kept = tables.find.lock().map_err(|error| error.to_string())?;
    if let Some(old) = kept.replace(Arc::clone(&run)) {
        old.stop.store(true, Ordering::SeqCst);
    }
    drop(kept);

    let column = usize::try_from(column).ok();
    std::thread::spawn(move || {
        let started = Instant::now();
        let result = search(&app, &run, &text, column, condition.as_ref());
        if run.stop.load(Ordering::SeqCst) {
            return;
        }
        let found = match result {
            Ok(found) => found,
            Err(_) => run.found.read().map(|it| it.len() as u64).unwrap_or(0),
        };
        let _ = app.emit(
            "find-done",
            Done {
                find: run.id,
                found,
                millis: started.elapsed().as_secs_f64() * 1000.0,
                error: result.err().map(|error| error.to_string()),
            },
        );
    });
    Ok(())
}

/// The search box is empty: the search that runs stops
#[tauri::command]
pub fn stop_find(tables: State<Tables>) {
    if let Ok(mut kept) = tables.find.lock() {
        if let Some(old) = kept.take() {
            old.stop.store(true, Ordering::SeqCst);
        }
    }
}

/// Stops the search of a file that is left (table.rs, a new file is opened)
pub fn stop(tables: &Tables) {
    if let Ok(kept) = tables.find.lock() {
        if let Some(old) = kept.as_ref() {
            old.stop.store(true, Ordering::SeqCst);
        }
    }
}

/// The found rows start .. start + count (fewer while the search goes on), with their cells
#[tauri::command(async)]
pub fn read_found(
    tables: State<Tables>,
    find: u32,
    start: u64,
    count: u64,
) -> Result<Found, String> {
    let run = tables
        .find
        .lock()
        .map_err(|error| error.to_string())?
        .clone()
        .filter(|run| run.id == find)
        .ok_or("Another search runs")?;
    let source = &run.source;
    if source.is_changed() {
        return Err(CHANGED.to_string());
    }
    let wanted: Vec<(u64, u64)> = {
        let found = run.found.read().map_err(|error| error.to_string())?;
        let first = (start as usize).min(found.len());
        let last = (start + count.min(MAX_READ)).min(found.len() as u64) as usize;
        found[first..last].to_vec()
    };
    let with_path = |error: io::Error| format!("{}: {error}", source.path.display());
    let mut reader =
        BufReader::with_capacity(16 << 10, File::open(&source.path).map_err(with_path)?);
    let mut rows = Vec::with_capacity(wanted.len());
    for (row, offset) in wanted {
        reader.seek(SeekFrom::Start(offset)).map_err(with_path)?;
        let cells = read_row(&mut reader, source.delimiter)
            .map_err(with_path)?
            .map(|(cells, _)| cells)
            .unwrap_or_default();
        rows.push(FoundRow { row, cells });
    }
    Ok(Found { find, start, rows })
}

/// What a row must hold
struct Test<'a> {
    text: String, // in lower case; "" any row
    column: Option<usize>,
    condition: Option<&'a Condition>,
}

impl Test<'_> {
    fn passes(&self, cells: &[String]) -> bool {
        let has_text = self.text.is_empty()
            || match self.column {
                Some(column) => cells.get(column).is_some_and(|cell| self.holds(cell)),
                None => cells.iter().any(|cell| self.holds(cell)),
            };
        has_text
            && self.condition.is_none_or(|condition| {
                passes_condition(
                    cells.get(condition.column).map_or("", |it| it.as_str()),
                    condition,
                )
            })
    }

    fn holds(&self, cell: &str) -> bool {
        cell.to_lowercase().contains(&self.text)
    }
}

/// "60" and "60.5" are numbers; a number is compared as a number, any other text as a text ("2025-01-31 08:10" after
/// "2025-01-31"). With a number as its value, a cell that is not a number does not pass.
fn compare(cell: &str, value: &str) -> Option<Order> {
    let number = |text: &str| text.trim().replace(',', ".").parse::<f64>().ok();
    match (number(cell), number(value)) {
        (Some(a), Some(b)) => a.partial_cmp(&b),
        (None, Some(_)) => None,
        _ => Some(cell.trim().cmp(value.trim())),
    }
}

fn passes_condition(cell: &str, condition: &Condition) -> bool {
    let (from, to) = (condition.from.trim(), condition.to.trim());
    match condition.kind.as_str() {
        "over" => compare(cell, from) == Some(Order::Greater),
        "under" => compare(cell, from) == Some(Order::Less),
        "between" => {
            // WHY in order: "between 31 and 1" is the same as "between 1 and 31"
            let (low, high) = if compare(to, from) == Some(Order::Less) {
                (to, from)
            } else {
                (from, to)
            };
            let is_above = matches!(compare(cell, low), Some(Order::Greater | Order::Equal));
            // WHY starts_with: "between 2025-01-01 and 2025-01-31" holds the whole last day ("2025-01-31 23:50").
            // Only for a text: "between 100 and 105" must not hold 1050.
            let is_text = high.replace(',', ".").parse::<f64>().is_err();
            let is_below = matches!(compare(cell, high), Some(Order::Less | Order::Equal))
                || (is_text && cell.trim().starts_with(high));
            is_above && is_below
        }
        _ => true,
    }
}

/// The thread of the search: every row of the file, from its first one. Its answer: the count of the rows found.
fn search(
    app: &AppHandle,
    run: &Find,
    text: &str,
    column: Option<usize>,
    condition: Option<&Condition>,
) -> io::Result<u64> {
    let source = &run.source;
    let test = Test {
        text: text.to_lowercase(),
        column,
        condition,
    };
    // The quick look at the bytes: only for an ASCII text without quotes (a quote is doubled in the file)
    let quick = (!test.text.is_empty() && test.text.is_ascii() && !test.text.contains('"'))
        .then(|| memmem::Finder::new(test.text.as_bytes()).into_owned());
    let has_letters = test.text.bytes().any(|byte| byte.is_ascii_alphabetic());

    let data_start = source
        .index
        .read()
        .map_err(|error| io::Error::other(error.to_string()))?
        .starts[0];
    let mut file = File::open(&source.path)?;
    file.seek(SeekFrom::Start(data_start))?;
    let mut buffer = vec![0u8; FIND_BUFFER];
    let mut lower = Vec::new();
    let mut filled = 0; // the bytes of buffer that are read
    let mut position = data_start; // the offset of buffer[0]: always the start of a row
    let mut row = 0u64; // the row of buffer[0]
    let mut found_count = 0u64;
    let mut new_found = Vec::new();
    let mut last_progress = Instant::now();
    let mut ends = Vec::new();

    loop {
        if filled == buffer.len() {
            // A row longer than the buffer
            buffer.resize(buffer.len() * 2, 0);
        }
        let read = match file.read(&mut buffer[filled..]) {
            Ok(read) => read,
            Err(error) if error.kind() == io::ErrorKind::Interrupted => continue,
            Err(error) => return Err(error),
        };
        let is_end = read == 0;
        filled += read;

        ends.clear();
        let mut is_quoted = false;
        scan_row_ends(&buffer[..filled], &mut is_quoted, |end| {
            ends.push(end);
            true
        });
        if is_end && ends.last().copied().unwrap_or(0) < filled {
            ends.push(filled); // a last row without a line break
        }

        // The rows that may hold the text
        let mut candidates: Vec<usize> = Vec::new();
        let complete = ends.last().copied().unwrap_or(0);
        match &quick {
            Some(finder) => {
                let haystack: &[u8] = if has_letters {
                    lower.clear();
                    lower.extend(buffer[..complete].iter().map(u8::to_ascii_lowercase));
                    &lower
                } else {
                    &buffer[..complete]
                };
                for at in finder.find_iter(haystack) {
                    let index = ends.partition_point(|&end| end <= at);
                    if candidates.last() != Some(&index) {
                        candidates.push(index);
                    }
                }
            }
            None => candidates.extend(0..ends.len()),
        }

        for index in candidates {
            let start = if index == 0 { 0 } else { ends[index - 1] };
            let mut bytes = &buffer[start..ends[index]];
            let Some((cells, _)) = read_row(&mut bytes, source.delimiter)? else {
                continue;
            };
            if !test.passes(&cells) {
                continue;
            }
            found_count += 1;
            if found_count as usize <= MAX_FOUND {
                new_found.push((row + index as u64, position + start as u64));
            }
        }

        row += ends.len() as u64;
        buffer.copy_within(complete..filled, 0);
        filled -= complete;
        position += complete as u64;

        if run.stop.load(Ordering::SeqCst) {
            return Ok(found_count);
        }
        if last_progress.elapsed() >= PROGRESS_INTERVAL || is_end {
            last_progress = Instant::now();
            run.found
                .write()
                .map_err(|error| io::Error::other(error.to_string()))?
                .append(&mut new_found);
            let _ = app.emit(
                "find-progress",
                Progress {
                    find: run.id,
                    found: found_count,
                    bytes: position,
                    size: source.size,
                },
            );
        }
        if is_end {
            return Ok(found_count);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn condition(column: usize, kind: &str, from: &str, to: &str) -> Condition {
        Condition {
            column,
            kind: kind.to_string(),
            from: from.to_string(),
            to: to.to_string(),
        }
    }

    #[test]
    fn a_condition_compares_numbers_as_numbers_and_days_as_texts() {
        let over = condition(0, "over", "60", "");
        assert!(passes_condition("61", &over));
        assert!(passes_condition("120", &over)); // as a text "120" < "60"
        assert!(!passes_condition("60", &over));
        assert!(!passes_condition("", &over));

        let days = condition(0, "between", "2025-01-01", "2025-01-31");
        assert!(passes_condition("2025-01-01 00:00:00", &days));
        assert!(passes_condition("2025-01-31 23:59:59", &days));
        assert!(!passes_condition("2024-12-31 23:59:59", &days));
        assert!(!passes_condition("2025-02-01 00:00:00", &days));

        let turned = condition(0, "between", "31", "1");
        assert!(passes_condition("5", &turned));
        assert!(!passes_condition(
            "1050",
            &condition(0, "between", "100", "105")
        ));
        assert!(passes_condition("5.50", &condition(0, "under", "6", "")));
    }

    #[test]
    fn the_text_is_found_in_one_column_or_in_any_of_them() {
        let cells: Vec<String> = ["12", "Velmora Pier", "0417"].map(String::from).to_vec();
        let any = Test {
            text: "pier".into(),
            column: None,
            condition: None,
        };
        assert!(any.passes(&cells));
        let other = Test {
            text: "0417".into(),
            column: Some(1),
            condition: None,
        };
        assert!(!other.passes(&cells));
        let minutes = condition(0, "over", "10", "");
        let both = Test {
            text: "0417".into(),
            column: Some(2),
            condition: Some(&minutes),
        };
        assert!(both.passes(&cells));
    }
}
