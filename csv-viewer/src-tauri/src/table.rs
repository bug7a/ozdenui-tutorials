// table.rs - Long Table
// THE CSV FILE: opens a file of any size, counts its rows in a thread, and reads any rows of it at once.
// The file is only read: it is opened with File::open (read only), never written, never locked.
//
// WHY an index of every STEP-th row and not of every row: five million rows would be 40 MB of offsets; one offset of
// 256 rows is 160 KB, and a read goes from the nearest offset over at most 255 rows (about 20 KB): a millisecond.
//
// The page (ui/backend.js):
//   invoke("open_file", { path, job })  -> { job, path, name, size, delimiter, encoding, header, firstRows, rows, odd,
//                                            firstOdd, done, millis, error }
//   invoke("read_rows", { job, start, count })    -> { job, start, rows: [[cell, ...], ...] }
// and the events of the count (job: the number the page gave, so it drops the events of a file it left):
//   "count-progress"  { job, rows, odd, firstOdd, bytes, size }   at most every PROGRESS_INTERVAL
//   "count-done"      { job, rows, odd, firstOdd, millis, error }  the end (error: a text when the file could not be read)
// odd: the rows that do not look like the others (csv.rs: a quote out of its place or never closed, another count of
// cells than the header); firstOdd: the first of them (from 0), or null.
//
// Where a row ends and what its cells are: csv.rs, the same rules for the count, the reader and the search.

use crate::csv::{cells_of, RowReader, Text};
use serde::Serialize;
use std::fs::{self, File};
use std::io::{self, Read};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::{Arc, Mutex, RwLock};
use std::time::{Duration, Instant, SystemTime};
use tauri::{AppHandle, Emitter, State};

pub const STEP: u64 = 256; // a known offset every STEP rows
pub(crate) const PROGRESS_INTERVAL: Duration = Duration::from_millis(120);
const COUNT_BUFFER: usize = 1 << 20; // bytes read at a time by the count
const READ_BUFFER: usize = 64 << 10;
const FIRST_ROWS: u64 = 200; // sent with the answer of open_file: the page shows them at once (BLOCK_ROWS of app.js)
pub const MAX_ROWS_PER_READ: u64 = 2000;
const SAMPLE_BYTES: usize = 1 << 20; // the start of the file that tells its delimiter and its kind of text
const DELIMITERS: [u8; 4] = *b",;\t|";
pub(crate) const CHANGED: &str = "The file was changed by another program after it was opened. Open it again to see it as it is now.";

/// The open file and its search (find.rs): kept by Tauri (.manage() in main.rs)
#[derive(Default)]
pub struct Tables {
    pub(crate) current: Mutex<Option<Arc<Source>>>,
    pub(crate) find: Mutex<Option<Arc<crate::find::Find>>>,
}

pub(crate) struct Source {
    pub(crate) job: AtomicU32, // the number of the page for this file; the events carry it
    stop: AtomicBool,
    pub(crate) path: PathBuf,
    pub(crate) size: u64,
    modified: Option<SystemTime>,
    pub(crate) delimiter: u8,
    pub(crate) text: Text,
    header: Vec<String>,
    pub(crate) index: RwLock<Index>,
}

pub(crate) struct Index {
    pub(crate) starts: Vec<u64>, // starts[k]: the byte offset of data row k * STEP (row 0: the first row under the header)
    rows: u64,                   // the rows counted so far
    odd: u64,                    // the rows that do not look like the others
    first_odd: Option<u64>,
    done: bool,
    millis: f64, // the time of the count, when it is done
    error: Option<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Opened {
    job: u32,
    path: String,
    name: String,
    size: u64,
    delimiter: String,
    encoding: &'static str,
    header: Vec<String>,
    first_rows: Vec<Vec<String>>,
    rows: u64,
    odd: u64,
    first_odd: Option<u64>,
    done: bool,
    millis: f64,
    error: Option<String>,
}

#[derive(Serialize)]
pub struct Rows {
    job: u32,
    start: u64,
    rows: Vec<Vec<String>>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Progress {
    job: u32,
    rows: u64,
    odd: u64,
    first_odd: Option<u64>,
    bytes: u64,
    size: u64,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Done {
    job: u32,
    rows: u64,
    odd: u64,
    first_odd: Option<u64>,
    millis: f64,
    error: Option<String>,
}

/// Opens a CSV file: the header and the first rows come in the answer, the count goes on in a thread.
/// The same file again, not changed (the page drawn again in another look): its count is kept.
#[tauri::command(async)]
pub fn open_file(
    app: AppHandle,
    tables: State<Tables>,
    path: String,
    job: u32,
) -> Result<Opened, String> {
    let file_path = PathBuf::from(&path);
    let with_path = |error: io::Error| format!("{path}: {error}");
    let meta = fs::metadata(&file_path).map_err(with_path)?;
    if meta.is_dir() {
        return Err(format!("{path}: a folder, not a file"));
    }

    let mut current = tables.current.lock().map_err(|error| error.to_string())?;
    let kept = current
        .as_ref()
        .filter(|source| source.path == file_path && !source.is_changed())
        .cloned();
    let source = match kept {
        Some(source) => {
            source.job.store(job, Ordering::SeqCst);
            source
        }
        None => {
            if let Some(old) = current.take() {
                old.stop.store(true, Ordering::SeqCst);
            }
            crate::find::stop(&tables);
            let source = Arc::new(Source::open(file_path, &meta, job).map_err(with_path)?);
            let counted = Arc::clone(&source);
            std::thread::spawn(move || count_rows(&app, &counted));
            source
        }
    };
    *current = Some(Arc::clone(&source));
    drop(current);

    let first_rows = source.read(0, FIRST_ROWS)?;
    // WHY after the rows: the count of a small file may be over now; the page then needs no event of its end (an
    // event can come before this answer, and the page would not know its file yet)
    let index = source.index.read().map_err(|error| error.to_string())?;
    Ok(Opened {
        job,
        path: source.path.display().to_string(),
        name: source
            .path
            .file_name()
            .map(|name| name.to_string_lossy().to_string())
            .unwrap_or_else(|| path.clone()),
        size: source.size,
        delimiter: (source.delimiter as char).to_string(),
        encoding: source.text.name(),
        header: source.header.clone(),
        first_rows,
        rows: index.rows,
        odd: index.odd,
        first_odd: index.first_odd,
        done: index.done,
        millis: index.millis,
        error: index.error.clone(),
    })
}

/// The rows start .. start + count of the open file (fewer at its end). Row 0 is the first row under the header.
#[tauri::command(async)]
pub fn read_rows(tables: State<Tables>, job: u32, start: u64, count: u64) -> Result<Rows, String> {
    let source = tables
        .current
        .lock()
        .map_err(|error| error.to_string())?
        .clone()
        .filter(|source| source.job.load(Ordering::SeqCst) == job)
        .ok_or("Another file is open")?;
    let rows = source.read(start, count.min(MAX_ROWS_PER_READ))?;
    Ok(Rows { job, start, rows })
}

impl Source {
    pub(crate) fn open(path: PathBuf, meta: &fs::Metadata, job: u32) -> io::Result<Source> {
        let mut sample = Vec::new();
        File::open(&path)?
            .take(SAMPLE_BYTES as u64)
            .read_to_end(&mut sample)?;
        // WHY: a file saved by a spreadsheet on Windows often starts with the byte order mark of UTF-8
        let bom = if sample.starts_with(&[0xEF, 0xBB, 0xBF]) {
            3
        } else {
            0
        };
        let text = Text::of(&sample[bom..], bom > 0);
        let delimiter = guess_delimiter(&sample[bom..]);

        // (an empty file: no header, no rows)
        let mut reader = RowReader::new(&path, bom as u64, delimiter, READ_BUFFER)?;
        let header = match reader.next_row()? {
            Some((_, _, bytes)) => cells_of(bytes, delimiter, text),
            None => Vec::new(),
        };
        let data_start = reader.position();
        Ok(Source {
            job: AtomicU32::new(job),
            stop: AtomicBool::new(false),
            path,
            size: meta.len(),
            modified: meta.modified().ok(),
            delimiter,
            text,
            header,
            index: RwLock::new(Index {
                starts: vec![data_start],
                rows: 0,
                odd: 0,
                first_odd: None,
                done: false,
                millis: 0.0,
                error: None,
            }),
        })
    }

    /// Another program wrote the file, or it is not there any more: its offsets are not right now
    pub(crate) fn is_changed(&self) -> bool {
        match fs::metadata(&self.path) {
            Ok(meta) => meta.len() != self.size || meta.modified().ok() != self.modified,
            Err(_) => true,
        }
    }

    fn read(&self, start: u64, count: u64) -> Result<Vec<Vec<String>>, String> {
        if self.is_changed() {
            return Err(CHANGED.to_string());
        }
        let (offset, skip) = {
            let index = self.index.read().map_err(|error| error.to_string())?;
            if index.done && start >= index.rows {
                return Ok(Vec::new());
            }
            let step = ((start / STEP) as usize).min(index.starts.len() - 1);
            (index.starts[step], start - step as u64 * STEP)
        };
        // WHY a limit: a row far after the count would be a long walk through the file (the page asks only counted rows)
        if skip > STEP * 8 {
            return Err(format!("Row {} is not counted yet", start + 1));
        }
        let with_path = |error: io::Error| format!("{}: {error}", self.path.display());
        let mut reader =
            RowReader::new(&self.path, offset, self.delimiter, READ_BUFFER).map_err(with_path)?;
        for _ in 0..skip {
            if reader.next_row().map_err(with_path)?.is_none() {
                return Ok(Vec::new());
            }
        }
        let mut rows = Vec::new();
        while (rows.len() as u64) < count {
            match reader.next_row().map_err(with_path)? {
                Some((_, _, bytes)) => rows.push(cells_of(bytes, self.delimiter, self.text)),
                None => break,
            }
        }
        Ok(rows)
    }

    fn is_current(&self) -> bool {
        !self.stop.load(Ordering::SeqCst)
    }
}

/// The thread of the count: every row of the file, an offset every STEP rows, events to the page
fn count_rows(app: &AppHandle, source: &Source) {
    let started = Instant::now();
    let result = count_into(source, &mut |index, bytes| {
        let _ = app.emit(
            "count-progress",
            Progress {
                job: source.job.load(Ordering::SeqCst),
                rows: index.rows,
                odd: index.odd,
                first_odd: index.first_odd,
                bytes,
                size: source.size,
            },
        );
    });
    if !source.is_current() {
        return;
    }
    let millis = started.elapsed().as_secs_f64() * 1000.0;
    let done = {
        let Ok(mut index) = source.index.write() else {
            return;
        };
        index.done = true;
        index.millis = millis;
        index.error = result
            .err()
            .map(|error| format!("{}: {error}", source.path.display()));
        Done {
            job: source.job.load(Ordering::SeqCst),
            rows: index.rows,
            odd: index.odd,
            first_odd: index.first_odd,
            millis,
            error: index.error.clone(),
        }
    };
    let _ = app.emit("count-done", done);
}

/// The count itself (no window: a test runs it too). progress(index so far, bytes read) at most every
/// PROGRESS_INTERVAL; the index has all of the file at the end (done is set by count_rows).
fn count_into(source: &Source, progress: &mut dyn FnMut(&Index, u64)) -> io::Result<()> {
    let data_start = source.index.read().map_err(lock_error)?.starts[0];
    let mut reader = RowReader::new(&source.path, data_start, source.delimiter, COUNT_BUFFER)?;
    let header_cells = source.header.len();
    let mut rows = 0u64;
    let mut odd = 0u64;
    let mut first_odd = None;
    let mut new_starts = Vec::new();
    let mut last_progress = Instant::now();

    while let Some((_, row, _)) = reader.next_row()? {
        if row.is_odd || (header_cells > 0 && row.cells != header_cells) {
            odd += 1;
            first_odd.get_or_insert(rows);
        }
        rows += 1;
        if rows.is_multiple_of(STEP) {
            new_starts.push(reader.position());
        }
        // WHY every STEP rows: a clock read at every row of five million would cost more than the count
        if rows.is_multiple_of(STEP) && last_progress.elapsed() >= PROGRESS_INTERVAL {
            if !source.is_current() {
                return Ok(());
            }
            last_progress = Instant::now();
            let index = publish(source, &mut new_starts, rows, odd, first_odd)?;
            progress(&index, reader.position());
        }
    }
    publish(source, &mut new_starts, rows, odd, first_odd).map(|_| ())
}

/// The offsets found so far go into the index: the page can read those rows while the count goes on
fn publish<'a>(
    source: &'a Source,
    new_starts: &mut Vec<u64>,
    rows: u64,
    odd: u64,
    first_odd: Option<u64>,
) -> io::Result<std::sync::RwLockWriteGuard<'a, Index>> {
    let mut index = source.index.write().map_err(lock_error)?;
    index.starts.append(new_starts);
    index.rows = rows;
    index.odd = odd;
    index.first_odd = first_odd;
    Ok(index)
}

/// A lock whose thread stopped in a panic (the guard in the error can not leave this thread)
fn lock_error(error: impl std::fmt::Display) -> io::Error {
    io::Error::other(error.to_string())
}

/// The delimiter of the first line: the one of DELIMITERS seen most often outside quotes (a comma when none is)
fn guess_delimiter(head: &[u8]) -> u8 {
    let mut counts = [0usize; DELIMITERS.len()];
    let mut is_quoted = false;
    for &byte in head {
        match byte {
            b'"' => is_quoted = !is_quoted,
            b'\n' if !is_quoted => break,
            _ if !is_quoted => {
                if let Some(found) = DELIMITERS.iter().position(|&it| it == byte) {
                    counts[found] += 1;
                }
            }
            _ => {}
        }
    }
    let mut best = 0;
    for (index, &count) in counts.iter().enumerate() {
        if count > counts[best] {
            best = index;
        }
    }
    DELIMITERS[best]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_delimiter_is_guessed_from_the_first_line() {
        assert_eq!(guess_delimiter(b"a;b;c\n1,5;2;3"), b';');
        assert_eq!(guess_delimiter(b"a\tb\tc"), b'\t');
        assert_eq!(guess_delimiter(b"\"x;y\",b\n"), b',');
        assert_eq!(guess_delimiter(b"one column"), b',');
    }

    /// A file of the test folder, opened and counted as the app does (without the window)
    fn open_and_count(name: &str, bytes: &[u8]) -> (Source, PathBuf) {
        let folder =
            std::env::temp_dir().join(format!("long-table-test-{}-{name}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        let path = folder.join(name);
        fs::write(&path, bytes).unwrap();
        let meta = fs::metadata(&path).unwrap();
        let source = Source::open(path.clone(), &meta, 1).unwrap();
        count_into(&source, &mut |_, _| {}).unwrap();
        source.index.write().unwrap().done = true;
        (source, folder)
    }

    #[test]
    fn a_file_is_read_from_any_row_and_never_changed() {
        let mut text = String::from("\u{FEFF}n;name\r\n");
        for row in 0..1000 {
            text.push_str(&format!("{row};\"name {row}\"\r\n"));
        }
        let (source, folder) = open_and_count("rows.csv", text.as_bytes());
        let path = source.path.clone();
        assert_eq!(source.header, ["n", "name"]);
        assert_eq!(source.delimiter, b';');
        assert_eq!(source.index.read().unwrap().rows, 1000);
        assert_eq!(source.index.read().unwrap().odd, 0);
        assert_eq!(
            source.read(0, 2).unwrap(),
            [["0", "name 0"], ["1", "name 1"]]
        );
        assert_eq!(source.read(999, 5).unwrap(), [["999", "name 999"]]);
        assert_eq!(source.read(513, 1).unwrap(), [["513", "name 513"]]);
        assert!(source.read(1000, 5).unwrap().is_empty());
        assert_eq!(fs::read(&path).unwrap(), text.as_bytes());

        // Another program writes the file: the next read says so
        fs::write(&path, "n;name\r\n").unwrap();
        assert_eq!(source.read(0, 1).unwrap_err(), CHANGED);
        let _ = fs::remove_dir_all(&folder);
    }

    #[test]
    fn a_wrong_quote_in_row_1000_leaves_the_rows_after_it() {
        let mut text = String::from("ride,note,bicycle\r\n");
        for row in 1..=5000 {
            let note = match row {
                1000 => "New tyre 26\" wide".to_string(),
                3000 => "\"Never closed".to_string(),
                3001 => "\"Seat too low, raised it\"".to_string(),
                _ => String::new(),
            };
            text.push_str(&format!("{row},{note},0417\r\n"));
        }
        let (source, folder) = open_and_count("quotes.csv", text.as_bytes());
        let index = source.index.read().unwrap();
        assert_eq!(
            (index.rows, index.odd, index.first_odd),
            (5000, 2, Some(999))
        );
        drop(index);
        assert_eq!(
            source.read(999, 1).unwrap(),
            [["1000", "New tyre 26\" wide", "0417"]]
        );
        assert_eq!(
            source.read(2999, 3).unwrap(),
            [
                vec!["3000".to_string(), "Never closed,0417".to_string()],
                vec![
                    "3001".to_string(),
                    "Seat too low, raised it".to_string(),
                    "0417".to_string()
                ],
                vec!["3002".to_string(), String::new(), "0417".to_string()],
            ]
        );
        assert_eq!(source.read(4999, 1).unwrap()[0][0], "5000");
        let _ = fs::remove_dir_all(&folder);
    }

    #[test]
    fn a_file_of_an_old_windows_program_shows_its_letters() {
        let (source, folder) = open_and_count("old.csv", b"name;price\r\nCaf\xE9;3\r\n");
        assert_eq!(source.text, Text::Windows1252);
        assert_eq!(source.read(0, 1).unwrap(), [["Café", "3"]]);
        let _ = fs::remove_dir_all(&folder);
    }
}
