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

use crate::csv::{cell_at, cells_of, next_row, RowReader};
use crate::table::{Source, Tables, CHANGED, PROGRESS_INTERVAL};
use memchr::memmem;
use serde::{Deserialize, Serialize};
use std::cmp::Ordering as Order;
use std::fs::File;
use std::io::{self, Read, Seek, SeekFrom};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, RwLock};
use std::time::{Duration, Instant};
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
        let mut progress = |found: u64, bytes: u64| {
            let _ = app.emit(
                "find-progress",
                Progress {
                    find: run.id,
                    found,
                    bytes,
                    size: run.source.size,
                },
            );
        };
        let result = search(&run, &text, column, condition.as_ref(), &mut progress, None);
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
    let first_offset = wanted.first().map_or(0, |it| it.1);
    let mut reader = RowReader::new(&source.path, first_offset, source.delimiter, 16 << 10)
        .map_err(with_path)?;
    let mut rows = Vec::with_capacity(wanted.len());
    for (row, offset) in wanted {
        reader.seek(offset).map_err(with_path)?;
        let cells = match reader.next_row().map_err(with_path)? {
            Some((_, _, bytes)) => cells_of(bytes, source.delimiter, source.text),
            None => Vec::new(),
        };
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
fn number_of(text: &str) -> Option<f64> {
    let text = text.trim();
    // WHY the test first: a copy of the text only when it has a comma (60,5)
    if text.contains(',') {
        text.replace(',', ".").parse().ok()
    } else {
        text.parse().ok()
    }
}

/// A value of the condition, with its number found once (not again at every row)
struct Bound<'a> {
    text: &'a str, // trimmed
    number: Option<f64>,
}

impl<'a> Bound<'a> {
    fn new(text: &'a str) -> Bound<'a> {
        let text = text.trim();
        Bound {
            text,
            number: number_of(text),
        }
    }
}

/// compare() of a cell with a Bound: the cell is trimmed and read as a number once by the caller
fn compare_bound(cell: &str, cell_number: Option<f64>, bound: &Bound) -> Option<Order> {
    match (cell_number, bound.number) {
        (Some(a), Some(b)) => a.partial_cmp(&b),
        (None, Some(_)) => None,
        _ => Some(cell.cmp(bound.text)),
    }
}

fn compare(cell: &str, value: &str) -> Option<Order> {
    compare_bound(cell.trim(), number_of(cell), &Bound::new(value))
}

/// A condition made ready once for a search: the order of "between" and its kind of value are found once
// WHY: the measure: testing 5,000,000 cells was 1.9 s of 3.1 s, most of it the values read again at every row
struct Ready<'a> {
    kind: &'a str,
    low: Bound<'a>,  // over, under: the value; between: the smaller one
    high: Bound<'a>, // between: the bigger one
    is_text: bool, // between: the bigger one is not a number (a day: starts_with holds the whole of it)
}

impl<'a> Ready<'a> {
    fn new(condition: &'a Condition) -> Ready<'a> {
        let (from, to) = (condition.from.trim(), condition.to.trim());
        // WHY in order: "between 31 and 1" is the same as "between 1 and 31"
        let (low, high) = if condition.kind == "between" && compare(to, from) == Some(Order::Less) {
            (to, from)
        } else {
            (from, to)
        };
        let high = Bound::new(high);
        Ready {
            kind: condition.kind.as_str(),
            low: Bound::new(low),
            is_text: high.number.is_none(),
            high,
        }
    }

    fn passes(&self, cell: &str) -> bool {
        let number = number_of(cell);
        let cell = cell.trim();
        match self.kind {
            "over" => compare_bound(cell, number, &self.low) == Some(Order::Greater),
            "under" => compare_bound(cell, number, &self.low) == Some(Order::Less),
            "between" => {
                let is_above = matches!(
                    compare_bound(cell, number, &self.low),
                    Some(Order::Greater | Order::Equal)
                );
                // WHY starts_with: "between 2025-01-01 and 2025-01-31" holds the whole last day ("2025-01-31 23:50").
                // Only for a text: "between 100 and 105" must not hold 1050.
                let is_below = matches!(
                    compare_bound(cell, number, &self.high),
                    Some(Order::Less | Order::Equal)
                ) || (self.is_text && cell.starts_with(self.high.text));
                is_above && is_below
            }
            _ => true,
        }
    }
}

fn passes_condition(cell: &str, condition: &Condition) -> bool {
    Ready::new(condition).passes(cell)
}

/// Where the time of a search goes (the measure of tests::measure_two_days; the app gives None: no clock is read)
#[derive(Default, Debug)]
pub(crate) struct Profile {
    read: Duration,   // the file into the buffer
    scan: Duration,   // the ends of the rows (scan_row_ends)
    quick: Duration,  // the quick look at the bytes (a text)
    parse: Duration,  // the rows cut into cells (read_row)
    test: Duration,   // the cells tested (Test::passes)
    keep: Duration,   // the found rows kept, the events
    rows_looked: u64, // the rows cut into cells
    first_found: Option<Duration>,
}

/// The thread of the search: every row of the file, from its first one. Its answer: the count of the rows found.
/// progress(found, bytes) runs at most every PROGRESS_INTERVAL and at the end.
fn search(
    run: &Find,
    text: &str,
    column: Option<usize>,
    condition: Option<&Condition>,
    progress: &mut dyn FnMut(u64, u64),
    mut profile: Option<&mut Profile>,
) -> io::Result<u64> {
    let started = Instant::now();
    let clock = |profile: &Option<&mut Profile>| profile.as_ref().map(|_| Instant::now());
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
    let ready = condition.map(Ready::new);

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
        let clock_read = clock(&profile);
        let read = match file.read(&mut buffer[filled..]) {
            Ok(read) => read,
            Err(error) if error.kind() == io::ErrorKind::Interrupted => continue,
            Err(error) => return Err(error),
        };
        let is_end = read == 0;
        filled += read;
        if let (Some(p), Some(t)) = (profile.as_deref_mut(), clock_read) {
            p.read += t.elapsed();
        }

        let clock_scan = clock(&profile);
        // The rows of the buffer, cut by the rules of csv.rs (the same as the count and the table)
        ends.clear();
        let mut at = 0;
        while let Some(found) = next_row(&buffer[at..filled], source.delimiter, is_end) {
            at += found.end;
            ends.push(at);
        }
        if let (Some(p), Some(t)) = (profile.as_deref_mut(), clock_scan) {
            p.scan += t.elapsed();
        }

        // The rows that may hold the text
        let clock_quick = clock(&profile);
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
        if let (Some(p), Some(t)) = (profile.as_deref_mut(), clock_quick) {
            p.quick += t.elapsed();
        }

        for index in candidates {
            let start = if index == 0 { 0 } else { ends[index - 1] };
            let bytes = &buffer[start..ends[index]];
            // WHY one cell first: a condition looks at one column, and most rows do not pass it; only a row that
            // passes is cut into all of its cells (the measure: cutting every row was 2.9 s of 5.0 s)
            if let (Some(condition), Some(ready)) = (condition, &ready) {
                let clock_cell = clock(&profile);
                let cell = cell_at(bytes, source.delimiter, condition.column, source.text);
                let clock_cell_test = clock(&profile);
                let is_in = ready.passes(&cell);
                if let (Some(p), Some(t1), Some(t2)) =
                    (profile.as_deref_mut(), clock_cell, clock_cell_test)
                {
                    p.parse += t2 - t1;
                    p.test += t2.elapsed();
                }
                if !is_in {
                    continue;
                }
            }
            let clock_parse = clock(&profile);
            let cells = cells_of(bytes, source.delimiter, source.text);
            let clock_test = clock(&profile);
            let passes = test.passes(&cells);
            if let (Some(p), Some(t1), Some(t2)) = (profile.as_deref_mut(), clock_parse, clock_test)
            {
                p.parse += t2 - t1;
                p.test += t2.elapsed();
                p.rows_looked += 1;
            }
            if !passes {
                continue;
            }
            found_count += 1;
            if found_count as usize <= MAX_FOUND {
                new_found.push((row + index as u64, position + start as u64));
            }
            if let Some(p) = profile.as_deref_mut() {
                p.first_found.get_or_insert(started.elapsed());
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
            let clock_keep = clock(&profile);
            last_progress = Instant::now();
            run.found
                .write()
                .map_err(|error| io::Error::other(error.to_string()))?
                .append(&mut new_found);
            progress(found_count, position);
            if let (Some(p), Some(t)) = (profile.as_deref_mut(), clock_keep) {
                p.keep += t.elapsed();
            }
        }
        if is_end {
            return Ok(found_count);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The most memory the process held (the peak working set of Windows), in MB
    #[cfg(windows)]
    fn peak_memory_mb() -> f64 {
        #[repr(C)]
        #[derive(Default)]
        struct Counters {
            cb: u32,
            page_fault_count: u32,
            peak_working_set_size: usize,
            working_set_size: usize,
            quota_peak_paged_pool_usage: usize,
            quota_paged_pool_usage: usize,
            quota_peak_non_paged_pool_usage: usize,
            quota_non_paged_pool_usage: usize,
            pagefile_usage: usize,
            peak_pagefile_usage: usize,
        }
        #[link(name = "kernel32")]
        extern "system" {
            fn GetCurrentProcess() -> isize;
            fn K32GetProcessMemoryInfo(process: isize, counters: *mut Counters, cb: u32) -> i32;
        }
        let mut counters = Counters {
            cb: std::mem::size_of::<Counters>() as u32,
            ..Default::default()
        };
        // SAFETY: the struct is PROCESS_MEMORY_COUNTERS, and cb is its size
        unsafe { K32GetProcessMemoryInfo(GetCurrentProcess(), &mut counters, counters.cb) };
        counters.peak_working_set_size as f64 / 1_000_000.0
    }

    #[cfg(not(windows))]
    fn peak_memory_mb() -> f64 {
        0.0
    }

    /// One search of the rides: its time, its rows (a fingerprint of all of them) and, with a profile, its steps
    fn measure(
        source: &Arc<Source>,
        text: &str,
        column: Option<usize>,
        condition: Option<&Condition>,
        with_clocks: bool,
    ) {
        let run = Find {
            id: 1,
            stop: AtomicBool::new(false),
            source: Arc::clone(source),
            found: RwLock::new(Vec::new()),
        };
        let mut profile = Profile::default();
        let started = Instant::now();
        let found = search(
            &run,
            text,
            column,
            condition,
            &mut |_, _| {},
            with_clocks.then_some(&mut profile),
        )
        .unwrap();
        let total = started.elapsed();
        let rows = run.found.read().unwrap();
        let fingerprint = rows.iter().fold(0u64, |sum, (row, offset)| {
            sum.wrapping_mul(1_000_003)
                .wrapping_add(row ^ (offset << 1))
        });
        println!(
            "{:<8} {:>8.0} ms  found {}  first row {}  last row {}  fingerprint {:016x}",
            if with_clocks { "clocks" } else { "plain" },
            total.as_secs_f64() * 1000.0,
            found,
            rows.first().map_or(0, |it| it.0 + 1),
            rows.last().map_or(0, |it| it.0 + 1),
            fingerprint
        );
        if with_clocks {
            let ms = |it: Duration| it.as_secs_f64() * 1000.0;
            println!(
                "         read {:.0} ms | row ends {:.0} ms | quick look {:.0} ms | cut into cells {:.0} ms ({} rows) | test {:.0} ms | keep {:.0} ms | first found after {:.0} ms",
                ms(profile.read), ms(profile.scan), ms(profile.quick), ms(profile.parse), profile.rows_looked,
                ms(profile.test), ms(profile.keep), profile.first_found.map_or(0.0, ms)
            );
        }
    }

    #[test]
    #[ignore = "measures the rides of make-rides: cargo test --release measure_two_days -- --ignored --nocapture"]
    fn measure_two_days() {
        let path = std::env::temp_dir().join("long-table").join("rides.csv");
        let meta = std::fs::metadata(&path).expect("run make-rides first");
        let source = Arc::new(Source::open(path, &meta, 1).unwrap());
        let days = condition(1, "between", "2026-02-25", "2026-02-26");
        println!("start between 2026-02-25 and 2026-02-26, no text:");
        measure(&source, "", None, Some(&days), true);
        measure(&source, "", None, Some(&days), true);
        measure(&source, "", None, Some(&days), false);
        println!("0417 in every column:");
        measure(&source, "0417", None, None, false);
        println!("minutes over 60, no text:");
        measure(
            &source,
            "",
            None,
            Some(&condition(5, "over", "60", "")),
            false,
        );
        println!("pier in every column (a text in many rows):");
        measure(&source, "pier", None, None, false);
        println!("e in every column (a text in nearly every row):");
        measure(&source, "e", None, None, false);
        println!("peak memory of the process: {:.0} MB", peak_memory_mb());
    }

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
