// table.rs - Long Table
// THE CSV FILE: opens a file of any size, counts its rows in a thread, and reads any rows of it at once.
// The file is only read: it is opened with File::open (read only), never written, never locked.
//
// WHY an index of every STEP-th row and not of every row: five million rows would be 40 MB of offsets; one offset of
// 256 rows is 160 KB, and a read goes from the nearest offset over at most 255 rows (about 20 KB): a millisecond.
//
// The page (ui/backend.js):
//   invoke("open_file", { path, job })            -> { job, path, name, size, delimiter, header, firstRows, rows, done, millis }
//   invoke("read_rows", { job, start, count })    -> { job, start, rows: [[cell, ...], ...] }
// and the events of the count (job: the number the page gave, so it drops the events of a file it left):
//   "count-progress"  { job, rows, bytes, size }        at most every PROGRESS_INTERVAL
//   "count-done"      { job, rows, millis, error }      the end (error: a text when the file could not be read)
//
// A row ends at a line break that is not between quotes; every quote opens or closes a quoted part, so the count and
// the reader always agree where a row ends (also in a file whose quotes are wrong). "" between quotes is one quote.

use memchr::memchr2;
use serde::Serialize;
use std::borrow::Cow;
use std::fs::{self, File};
use std::io::{self, BufRead, BufReader, Read, Seek, SeekFrom};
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
const MAX_CELL_BYTES: usize = 2000; // a longer cell is cut, with "…" at its end
const MAX_COLUMNS: usize = 1000;
const MAX_HEADER_BYTES: u64 = 16 << 20;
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
    header: Vec<String>,
    pub(crate) index: RwLock<Index>,
}

pub(crate) struct Index {
    pub(crate) starts: Vec<u64>, // starts[k]: the byte offset of data row k * STEP (row 0: the first row under the header)
    rows: u64,                   // the rows counted so far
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
    header: Vec<String>,
    first_rows: Vec<Vec<String>>,
    rows: u64,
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
struct Progress {
    job: u32,
    rows: u64,
    bytes: u64,
    size: u64,
}

#[derive(Clone, Serialize)]
struct Done {
    job: u32,
    rows: u64,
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
        header: source.header.clone(),
        first_rows,
        rows: index.rows,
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
        let mut reader = BufReader::with_capacity(READ_BUFFER, File::open(&path)?);
        // WHY: a file saved by a spreadsheet on Windows often starts with the byte order mark of UTF-8
        let bom = {
            let head = reader.fill_buf()?;
            if head.starts_with(&[0xEF, 0xBB, 0xBF]) {
                3
            } else {
                0
            }
        };
        reader.consume(bom);
        let delimiter = guess_delimiter(reader.fill_buf()?);
        let mut limited = reader.take(MAX_HEADER_BYTES);
        // (an empty file: no header, no rows)
        let (header, used) = read_row(&mut limited, delimiter)?.unwrap_or_default();
        if used == MAX_HEADER_BYTES {
            return Err(io::Error::other(
                "the first line is longer than 16 MB: it is not a CSV file",
            ));
        }
        let data_start = bom as u64 + used;
        Ok(Source {
            job: AtomicU32::new(job),
            stop: AtomicBool::new(false),
            path,
            size: meta.len(),
            modified: meta.modified().ok(),
            delimiter,
            header,
            index: RwLock::new(Index {
                starts: vec![data_start],
                rows: 0,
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
        let mut file = File::open(&self.path).map_err(with_path)?;
        file.seek(SeekFrom::Start(offset)).map_err(with_path)?;
        let mut reader = BufReader::with_capacity(READ_BUFFER, file);
        skip_rows(&mut reader, skip).map_err(with_path)?;
        let mut rows = Vec::new();
        while (rows.len() as u64) < count {
            match read_row(&mut reader, self.delimiter).map_err(with_path)? {
                Some((cells, _)) => rows.push(cells),
                None => break,
            }
        }
        Ok(rows)
    }

    fn is_current(&self) -> bool {
        !self.stop.load(Ordering::SeqCst)
    }
}

/// The thread of the count: every row end of the file, an offset every STEP rows, events to the page
fn count_rows(app: &AppHandle, source: &Source) {
    let started = Instant::now();
    let result = count_into(app, source, started);
    if !source.is_current() {
        return;
    }
    let millis = started.elapsed().as_secs_f64() * 1000.0;
    let rows = {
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
            millis,
            error: index.error.clone(),
        }
    };
    let _ = app.emit("count-done", rows);
}

fn count_into(app: &AppHandle, source: &Source, started: Instant) -> io::Result<()> {
    let data_start = source.index.read().map_err(lock_error)?.starts[0];
    let mut file = File::open(&source.path)?;
    file.seek(SeekFrom::Start(data_start))?;
    let mut buffer = vec![0u8; COUNT_BUFFER];
    let mut position = data_start; // the offset of buffer[0]
    let mut row_start = data_start; // the offset where the row being read began
    let mut rows = 0u64;
    let mut new_starts = Vec::new();
    let mut is_quoted = false;
    let mut last_progress = started;

    loop {
        let read = match file.read(&mut buffer) {
            Ok(0) => break,
            Ok(read) => read,
            Err(error) if error.kind() == io::ErrorKind::Interrupted => continue,
            Err(error) => return Err(error),
        };
        scan_row_ends(&buffer[..read], &mut is_quoted, |end| {
            rows += 1;
            row_start = position + end as u64;
            if rows.is_multiple_of(STEP) {
                new_starts.push(row_start);
            }
            true
        });
        position += read as u64;
        if !source.is_current() {
            return Ok(());
        }
        if last_progress.elapsed() >= PROGRESS_INTERVAL {
            last_progress = Instant::now();
            publish(source, &mut new_starts, rows)?;
            let _ = app.emit(
                "count-progress",
                Progress {
                    job: source.job.load(Ordering::SeqCst),
                    rows,
                    bytes: position,
                    size: source.size,
                },
            );
        }
    }
    // A last row without a line break at its end
    if position > row_start {
        rows += 1;
    }
    publish(source, &mut new_starts, rows)
}

/// The offsets found so far go into the index: the page can read those rows while the count goes on
fn publish(source: &Source, new_starts: &mut Vec<u64>, rows: u64) -> io::Result<()> {
    let mut index = source.index.write().map_err(lock_error)?;
    index.starts.append(new_starts);
    index.rows = rows;
    Ok(())
}

/// A lock whose thread stopped in a panic (the guard in the error can not leave this thread)
fn lock_error(error: impl std::fmt::Display) -> io::Error {
    io::Error::other(error.to_string())
}

/// Calls found(index after the \n) for every row end in bytes (a \n outside quotes); stops when it returns false
pub(crate) fn scan_row_ends(
    bytes: &[u8],
    is_quoted: &mut bool,
    mut found: impl FnMut(usize) -> bool,
) -> Option<usize> {
    let mut at = 0;
    while let Some(offset) = memchr2(b'"', b'\n', &bytes[at..]) {
        let index = at + offset;
        at = index + 1;
        if bytes[index] == b'"' {
            *is_quoted = !*is_quoted;
        } else if !*is_quoted && !found(at) {
            return Some(at);
        }
    }
    None
}

/// Goes over count rows
fn skip_rows(reader: &mut impl BufRead, count: u64) -> io::Result<()> {
    let mut left = count;
    let mut is_quoted = false;
    while left > 0 {
        let bytes = reader.fill_buf()?;
        if bytes.is_empty() {
            return Ok(());
        }
        let length = bytes.len();
        let stop = scan_row_ends(bytes, &mut is_quoted, |_| {
            left -= 1;
            left > 0
        });
        reader.consume(stop.unwrap_or(length));
    }
    Ok(())
}

/// One row: its cells and the bytes it took. None at the end of the file.
pub(crate) fn read_row(
    reader: &mut impl BufRead,
    delimiter: u8,
) -> io::Result<Option<(Vec<String>, u64)>> {
    let mut cells: Vec<String> = Vec::new();
    let mut cell: Vec<u8> = Vec::new();
    let mut is_cut = false;
    let mut is_quoted = false;
    let mut was_closed = false; // the last byte closed a quoted part: a quote now is a quote of the text ("")
    let mut used = 0u64;

    loop {
        let bytes = reader.fill_buf()?;
        if bytes.is_empty() {
            if used == 0 {
                return Ok(None);
            }
            end_cell(&mut cell, &mut is_cut, &mut cells, true);
            return Ok(Some((cells, used)));
        }
        let mut taken = 0;
        let mut is_row_end = false;
        for &byte in bytes {
            taken += 1;
            if byte == b'"' {
                if is_quoted {
                    is_quoted = false;
                    was_closed = true;
                } else {
                    if was_closed {
                        push_byte(&mut cell, &mut is_cut, b'"');
                    }
                    is_quoted = true;
                    was_closed = false;
                }
                continue;
            }
            was_closed = false;
            if is_quoted {
                push_byte(&mut cell, &mut is_cut, byte);
            } else if byte == delimiter {
                end_cell(&mut cell, &mut is_cut, &mut cells, false);
            } else if byte == b'\n' {
                is_row_end = true;
                break;
            } else {
                push_byte(&mut cell, &mut is_cut, byte);
            }
        }
        reader.consume(taken);
        used += taken as u64;
        if is_row_end {
            end_cell(&mut cell, &mut is_cut, &mut cells, true);
            return Ok(Some((cells, used)));
        }
    }
}

/// The cell `column` of one row (its bytes, as scan_row_ends cut them): the same text read_row gives in that place,
/// "" when the row has fewer cells. Only that cell is made (find.rs: a condition looks at one column).
pub(crate) fn cell_at(row: &[u8], delimiter: u8, column: usize) -> Cow<'_, str> {
    if column >= MAX_COLUMNS {
        return Cow::Borrowed("");
    }
    // WHY a way without a copy: in a row with no quote a cell is the bytes between two delimiters (the measure: making
    // a copy of one cell of every row was 1.3 s of 1.5 s). A cell that read_row would cut, or that is not UTF-8,
    // takes the long way, so the text is always the same.
    if memchr::memchr(b'"', row).is_none() {
        let line = row.strip_suffix(b"\n").unwrap_or(row);
        let Some(bytes) = line.split(|&byte| byte == delimiter).nth(column) else {
            return Cow::Borrowed("");
        };
        let is_last = bytes.as_ptr_range().end == line.as_ptr_range().end;
        let bytes = if is_last {
            bytes.strip_suffix(b"\r").unwrap_or(bytes)
        } else {
            bytes
        };
        if bytes.len() <= MAX_CELL_BYTES {
            if let Ok(text) = std::str::from_utf8(bytes) {
                return Cow::Borrowed(text);
            }
        }
    }
    Cow::Owned(cell_of_any_row(row, delimiter, column))
}

/// cell_at for any row: quotes, a long cell, bytes that are not UTF-8
fn cell_of_any_row(row: &[u8], delimiter: u8, column: usize) -> String {
    let mut cell: Vec<u8> = Vec::new();
    let mut is_cut = false;
    let mut is_quoted = false;
    let mut was_closed = false;
    let mut index = 0; // the cell of the byte
    let mut is_row_end = true; // the cell ends with the row (\r at its end is dropped), not with a delimiter
    for &byte in row {
        if byte == b'"' {
            if is_quoted {
                is_quoted = false;
                was_closed = true;
            } else {
                if was_closed && index == column {
                    push_byte(&mut cell, &mut is_cut, b'"');
                }
                is_quoted = true;
                was_closed = false;
            }
            continue;
        }
        was_closed = false;
        if is_quoted {
            if index == column {
                push_byte(&mut cell, &mut is_cut, byte);
            }
        } else if byte == delimiter {
            if index == column {
                is_row_end = false;
                break;
            }
            index += 1;
        } else if byte == b'\n' {
            break;
        } else if index == column {
            push_byte(&mut cell, &mut is_cut, byte);
        }
    }
    if index < column {
        return String::new();
    }
    let mut cells = Vec::new();
    end_cell(&mut cell, &mut is_cut, &mut cells, is_row_end);
    cells.pop().unwrap_or_default()
}

fn end_cell(cell: &mut Vec<u8>, is_cut: &mut bool, cells: &mut Vec<String>, is_row_end: bool) {
    if is_row_end && cell.last() == Some(&b'\r') {
        cell.pop();
    }
    if cells.len() < MAX_COLUMNS {
        let mut text = String::from_utf8_lossy(cell).to_string();
        if *is_cut {
            text.push('…');
        }
        cells.push(text);
    }
    cell.clear();
    *is_cut = false;
}

fn push_byte(cell: &mut Vec<u8>, is_cut: &mut bool, byte: u8) {
    if cell.len() < MAX_CELL_BYTES {
        cell.push(byte);
    } else if !is_utf8_continuation(byte) || cell.len() >= MAX_CELL_BYTES + 3 {
        // WHY the continuation bytes: a letter of two or more bytes is not cut in its middle
        *is_cut = true;
    } else if !*is_cut {
        cell.push(byte);
    }
}

fn is_utf8_continuation(byte: u8) -> bool {
    byte & 0b1100_0000 == 0b1000_0000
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

    fn rows_of(text: &str, delimiter: u8) -> Vec<Vec<String>> {
        let mut reader = io::Cursor::new(text.as_bytes().to_vec());
        let mut rows = Vec::new();
        while let Some((cells, _)) = read_row(&mut reader, delimiter).unwrap() {
            rows.push(cells);
        }
        rows
    }

    fn row_ends_of(text: &str) -> usize {
        let mut is_quoted = false;
        let mut count = 0;
        scan_row_ends(text.as_bytes(), &mut is_quoted, |_| {
            count += 1;
            true
        });
        count
    }

    #[test]
    fn quoted_cells_keep_their_commas_quotes_and_line_breaks() {
        let text = "a,\"b, c\",\"say \"\"hi\"\"\"\r\n\"two\nlines\",,end\r\nlast";
        let rows = rows_of(text, b',');
        assert_eq!(rows.len(), 3);
        assert_eq!(rows[0], ["a", "b, c", "say \"hi\""]);
        assert_eq!(rows[1], ["two\nlines", "", "end"]);
        assert_eq!(rows[2], ["last"]);
        // The count finds the same row ends as the reader (the last row has no line break)
        assert_eq!(row_ends_of(text), 2);
    }

    #[test]
    fn one_cell_is_the_same_as_in_the_whole_row() {
        let long = format!("{},end\n", "é".repeat(MAX_CELL_BYTES));
        let rows = [
            "a,\"b, c\",\"say \"\"hi\"\"\"\r\n",
            "\"two\nlines\",,end\r\n",
            "x,y\"q\"z,last",
            "plain,row,\r\n",
            "a,b\r,c\r\n",
            "no,line,end\r",
            "bad \u{FFFD},x\n",
            "only\r\n",
            "\r\n",
            long.as_str(),
        ];
        for row in rows {
            let (cells, _) = read_row(&mut row.as_bytes(), b',').unwrap().unwrap();
            for column in 0..cells.len() + 2 {
                let expected = cells.get(column).cloned().unwrap_or_default();
                assert_eq!(
                    cell_at(row.as_bytes(), b',', column),
                    expected,
                    "{row:?} column {column}"
                );
            }
        }
    }

    #[test]
    fn the_delimiter_is_guessed_from_the_first_line() {
        assert_eq!(guess_delimiter(b"a;b;c\n1,5;2;3"), b';');
        assert_eq!(guess_delimiter(b"a\tb\tc"), b'\t');
        assert_eq!(guess_delimiter(b"\"x;y\",b\n"), b',');
        assert_eq!(guess_delimiter(b"one column"), b',');
    }

    #[test]
    fn a_long_cell_is_cut_and_its_row_still_ends() {
        let long = "x".repeat(MAX_CELL_BYTES + 500);
        let rows = rows_of(&format!("{long},b\nc,d\n"), b',');
        assert_eq!(rows.len(), 2);
        assert!(rows[0][0].ends_with('…') && rows[0][0].chars().count() == MAX_CELL_BYTES + 1);
        assert_eq!(rows[0][1], "b");
        assert_eq!(rows[1], ["c", "d"]);
    }

    #[test]
    fn rows_are_skipped_to_the_right_one() {
        let text = "1,a\n2,\"b\nb\"\n3,c\n4,d\n";
        let mut reader = io::Cursor::new(text.as_bytes().to_vec());
        skip_rows(&mut reader, 2).unwrap();
        let (cells, _) = read_row(&mut reader, b',').unwrap().unwrap();
        assert_eq!(cells, ["3", "c"]);
    }

    #[test]
    fn a_file_is_read_from_any_row_and_never_changed() {
        let folder = std::env::temp_dir().join(format!("long-table-test-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        let path = folder.join("rows.csv");
        let mut text = String::from("\u{FEFF}n;name\r\n");
        for row in 0..1000 {
            text.push_str(&format!("{row};\"name {row}\"\r\n"));
        }
        fs::write(&path, &text).unwrap();
        let before = fs::read(&path).unwrap();

        let meta = fs::metadata(&path).unwrap();
        let source = Source::open(path.clone(), &meta, 1).unwrap();
        assert_eq!(source.header, ["n", "name"]);
        assert_eq!(source.delimiter, b';');
        // Before the count: the first rows come from the first offset
        assert_eq!(
            source.read(0, 2).unwrap(),
            [["0", "name 0"], ["1", "name 1"]]
        );
        // The count of the thread, without the window: the same scan
        let mut is_quoted = false;
        let mut starts = Vec::new();
        let data = fs::read(&path).unwrap();
        let data_start = source.index.read().unwrap().starts[0] as usize;
        let mut rows = 0u64;
        scan_row_ends(&data[data_start..], &mut is_quoted, |end| {
            rows += 1;
            if rows.is_multiple_of(STEP) {
                starts.push((data_start + end) as u64);
            }
            true
        });
        publish(&source, &mut starts, rows).unwrap();
        source.index.write().unwrap().done = true;
        assert_eq!(rows, 1000);
        assert_eq!(source.read(999, 5).unwrap(), [["999", "name 999"]]);
        assert_eq!(source.read(513, 1).unwrap(), [["513", "name 513"]]);
        assert!(source.read(1000, 5).unwrap().is_empty());
        assert_eq!(fs::read(&path).unwrap(), before);

        // Another program writes the file: the next read says so
        fs::write(&path, "n;name\r\n").unwrap();
        assert_eq!(source.read(0, 1).unwrap_err(), CHANGED);
        let _ = fs::remove_dir_all(&folder);
    }
}
