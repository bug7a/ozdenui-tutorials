// csv.rs - Long Table
// THE RULES OF A ROW, in one place: the count (table.rs), the reader (table.rs) and the search (find.rs) all cut the
// file with next_row() and read the cells with cells_of() / cell_at(), so they always agree where a row ends.
//
// - A quote opens a quoted cell only at the start of a cell. A quote inside a cell (New tyre 26" wide) is a letter of
//   the text, and the row is odd.
// - In a quoted cell, "" is one quote, and a line break is a part of the text. A quoted cell that is not closed within
//   MAX_QUOTED_BREAKS line breaks or MAX_ROW_BYTES bytes (or before the end of the file) was never closed: its row
//   ends at its first line break, the row is odd, and the rows after it are read as they are.
//   WHY: one wrong mark may spoil one row, never the rest of the file.
// - An odd row: a quote out of its place, a quote that never closes, or another count of cells than the header.
// - The text: UTF-8, or Windows-1252 (a file of an old Windows program) when the start of the file is not UTF-8.

use memchr::{memchr, memchr2, memchr3};
use std::borrow::Cow;
use std::fs::File;
use std::io::{self, Read, Seek, SeekFrom};
use std::path::Path;

pub(crate) const MAX_QUOTED_BREAKS: usize = 100;
pub(crate) const MAX_ROW_BYTES: usize = 256 << 10;
pub(crate) const MAX_CELL_BYTES: usize = 2000; // a longer cell is cut, with "…" at its end
pub(crate) const MAX_COLUMNS: usize = 1000;

/// The kind of text of a file
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) enum Text {
    Utf8,
    Windows1252,
}

impl Text {
    pub(crate) fn name(self) -> &'static str {
        match self {
            Text::Utf8 => "UTF-8",
            Text::Windows1252 => "Windows-1252",
        }
    }

    /// The start of a file: UTF-8 (a letter cut at the end of the sample is not an error), else Windows-1252
    pub(crate) fn of(sample: &[u8], has_bom: bool) -> Text {
        match std::str::from_utf8(sample) {
            Ok(_) => Text::Utf8,
            Err(error) if has_bom || error.error_len().is_none() => Text::Utf8,
            Err(_) => Text::Windows1252,
        }
    }

    pub(crate) fn decode(self, bytes: &[u8]) -> String {
        match self {
            Text::Utf8 => String::from_utf8_lossy(bytes).into_owned(),
            Text::Windows1252 => bytes.iter().map(|&byte| windows_1252(byte)).collect(),
        }
    }

    /// The text of the bytes without a copy when it can be (UTF-8, or only ASCII)
    fn borrow(self, bytes: &[u8]) -> Option<&str> {
        match self {
            Text::Utf8 => std::str::from_utf8(bytes).ok(),
            Text::Windows1252 => bytes
                .is_ascii()
                .then(|| std::str::from_utf8(bytes).ok())
                .flatten(),
        }
    }
}

/// A byte of Windows-1252: 0x80..0x9F are its own letters (€, „, …), the others are the ones of Latin-1
fn windows_1252(byte: u8) -> char {
    const HIGH: [char; 32] = [
        '€', '\u{81}', '‚', 'ƒ', '„', '…', '†', '‡', 'ˆ', '‰', 'Š', '‹', 'Œ', '\u{8D}', 'Ž',
        '\u{8F}', '\u{90}', '‘', '’', '“', '”', '•', '–', '—', '˜', '™', 'š', '›', 'œ', '\u{9D}',
        'ž', 'Ÿ',
    ];
    match byte {
        0x80..=0x9F => HIGH[(byte - 0x80) as usize],
        _ => byte as char,
    }
}

/// A row found by next_row()
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct RowEnd {
    pub(crate) end: usize,   // the bytes of the row, with its line break
    pub(crate) cells: usize, // its count of cells (a quote that never closed: the cells before it)
    pub(crate) is_odd: bool, // a quote out of its place, or a quote that never closes
}

/// The first row of bytes (they start at the start of a row). None: more bytes are needed to tell (at_end: there are
/// no more, the file ends with them)
pub(crate) fn next_row(bytes: &[u8], delimiter: u8, at_end: bool) -> Option<RowEnd> {
    if bytes.is_empty() {
        return None;
    }
    let mut at = 0;
    let mut cells = 1;
    let mut cell_start = 0; // the first byte of the cell being read
    let mut is_quoted = false;
    let mut closed_at: Option<usize> = None; // the quote that closed the last quoted part
    let mut is_odd = false;
    let mut first_break: Option<usize> = None; // the first line break inside quotes
    let mut quoted_breaks = 0;
    let never_closed = |first_break: usize, cells: usize| RowEnd {
        end: first_break + 1,
        cells,
        is_odd: true,
    };

    loop {
        let found = if is_quoted {
            memchr2(b'"', b'\n', &bytes[at..])
        } else {
            memchr3(b'"', b'\n', delimiter, &bytes[at..])
        };
        let Some(offset) = found else { break };
        let index = at + offset;
        at = index + 1;
        let byte = bytes[index];

        if byte == b'"' {
            if is_quoted {
                // A quoted cell over a line break must close at the end of its cell: else this quote opens the cell
                // of a row below (2,"never closed ... 3,"note"), and the quote of this row never closed
                if let Some(first) = first_break {
                    let next = bytes.get(index + 1).copied();
                    let after_next = bytes.get(index + 2).copied();
                    let is_end_of_cell = match next {
                        None => true,
                        Some(b'"') => true, // "" : one quote, the cell goes on
                        Some(b'\n') => true,
                        Some(b'\r') => after_next.is_none() || after_next == Some(b'\n'),
                        Some(other) => other == delimiter,
                    };
                    let needs_more = !at_end
                        && (next.is_none() || (next == Some(b'\r') && after_next.is_none()));
                    if needs_more {
                        return None;
                    }
                    if !is_end_of_cell {
                        return Some(never_closed(first, cells));
                    }
                }
                is_quoted = false;
                closed_at = Some(index);
            } else if index > 0 && closed_at == Some(index - 1) {
                // "" in a quoted cell: one quote, and the cell goes on
                is_quoted = true;
                closed_at = None;
            } else if index == cell_start {
                is_quoted = true;
                first_break = None;
                quoted_breaks = 0;
            } else {
                is_odd = true; // 26": a quote inside a cell that is not quoted
            }
            continue;
        }
        if is_quoted {
            // byte is a line break inside quotes
            quoted_breaks += 1;
            let first = *first_break.get_or_insert(index);
            if quoted_breaks > MAX_QUOTED_BREAKS || index >= MAX_ROW_BYTES {
                return Some(never_closed(first, cells));
            }
            continue;
        }
        if let Some(closed) = closed_at.take() {
            // After a closing quote only the end of the cell may come ("a"b is odd; "a"\r\n is not)
            let between = &bytes[closed + 1..index];
            if !(between.is_empty() || (byte == b'\n' && between == b"\r")) {
                is_odd = true;
            }
        }
        if byte == delimiter {
            cells += 1;
            cell_start = index + 1;
            continue;
        }
        return Some(RowEnd {
            end: index + 1,
            cells,
            is_odd,
        });
    }

    if is_quoted {
        let is_sure = at_end || bytes.len() >= MAX_ROW_BYTES;
        return match first_break {
            Some(first) if is_sure => Some(never_closed(first, cells)),
            None if at_end => Some(RowEnd {
                end: bytes.len(),
                cells,
                is_odd: true,
            }),
            _ => None,
        };
    }
    if !at_end {
        return None;
    }
    if let Some(closed) = closed_at {
        let after = &bytes[closed + 1..];
        if !(after.is_empty() || after == b"\r") {
            is_odd = true;
        }
    }
    Some(RowEnd {
        end: bytes.len(),
        cells,
        is_odd,
    })
}

/// Reads the rows of a file one by one, from an offset that is the start of a row
pub(crate) struct RowReader {
    file: File,
    buffer: Vec<u8>,
    start: usize,  // the first byte of buffer not given yet
    filled: usize, // the bytes of buffer that are read
    at_end: bool,
    position: u64, // the offset of buffer[start] in the file
    delimiter: u8,
    step: usize, // the most bytes read at a time
}

impl RowReader {
    /// step: the bytes read at a time (a big step for the whole file, a small one for a few rows)
    pub(crate) fn new(
        path: &Path,
        offset: u64,
        delimiter: u8,
        step: usize,
    ) -> io::Result<RowReader> {
        let mut file = File::open(path)?;
        file.seek(SeekFrom::Start(offset))?;
        Ok(RowReader {
            file,
            buffer: vec![0; step.max(MAX_ROW_BYTES * 2)],
            start: 0,
            filled: 0,
            at_end: false,
            position: offset,
            delimiter,
            step,
        })
    }

    /// The next rows from another offset (the start of a row)
    pub(crate) fn seek(&mut self, offset: u64) -> io::Result<()> {
        self.file.seek(SeekFrom::Start(offset))?;
        self.start = 0;
        self.filled = 0;
        self.at_end = false;
        self.position = offset;
        Ok(())
    }

    /// The next row: its offset in the file, how it looks, its bytes. None at the end of the file.
    pub(crate) fn next_row(&mut self) -> io::Result<Option<(u64, RowEnd, &[u8])>> {
        loop {
            if let Some(row) = next_row(
                &self.buffer[self.start..self.filled],
                self.delimiter,
                self.at_end,
            ) {
                let (offset, first) = (self.position, self.start);
                self.start += row.end;
                self.position += row.end as u64;
                return Ok(Some((offset, row, &self.buffer[first..first + row.end])));
            }
            if self.at_end {
                return Ok(None);
            }
            self.fill()?;
        }
    }

    /// The offset of the next row
    pub(crate) fn position(&self) -> u64 {
        self.position
    }

    fn fill(&mut self) -> io::Result<()> {
        self.buffer.copy_within(self.start..self.filled, 0);
        self.filled -= self.start;
        self.start = 0;
        if self.filled == self.buffer.len() {
            // A row longer than the buffer
            self.buffer.resize(self.buffer.len() * 2, 0);
        }
        let end = (self.filled + self.step).min(self.buffer.len());
        loop {
            match self.file.read(&mut self.buffer[self.filled..end]) {
                Ok(0) => self.at_end = true,
                Ok(read) => self.filled += read,
                Err(error) if error.kind() == io::ErrorKind::Interrupted => continue,
                Err(error) => return Err(error),
            }
            return Ok(());
        }
    }
}

/// The cells of one row (its bytes, as next_row() cut them)
pub(crate) fn cells_of(row: &[u8], delimiter: u8, text: Text) -> Vec<String> {
    let mut cells = Vec::new();
    walk_cells(row, delimiter, |index, cell, is_cut| {
        if index < MAX_COLUMNS {
            cells.push(cell_text(cell, is_cut, text));
        }
        true
    });
    cells
}

/// The cell `column` of one row: the same text cells_of() gives in that place, "" when the row has fewer cells.
/// WHY a way without a copy: a condition looks at one cell of every row (the measure: a copy of it was 1.3 s of 1.5 s).
pub(crate) fn cell_at(row: &[u8], delimiter: u8, column: usize, text: Text) -> Cow<'_, str> {
    if column >= MAX_COLUMNS {
        return Cow::Borrowed("");
    }
    if memchr(b'"', row).is_none() {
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
            if let Some(found) = text.borrow(bytes) {
                return Cow::Borrowed(found);
            }
        }
    }
    let mut found = String::new();
    walk_cells(row, delimiter, |index, cell, is_cut| {
        if index == column {
            found = cell_text(cell, is_cut, text);
            return false;
        }
        true
    });
    Cow::Owned(found)
}

fn cell_text(cell: &[u8], is_cut: bool, text: Text) -> String {
    let mut found = text.decode(cell);
    if is_cut {
        found.push('…');
    }
    found
}

/// Gives each cell of a row (its index, its bytes, whether it was cut) to take(); stops when take() returns false
fn walk_cells(row: &[u8], delimiter: u8, mut take: impl FnMut(usize, &[u8], bool) -> bool) {
    let mut cell: Vec<u8> = Vec::new();
    let mut is_cut = false;
    let mut index = 0;
    let mut is_quoted = false;
    let mut closed_at: Option<usize> = None;
    let mut cell_start = 0;
    let mut position = 0;
    let push = |cell: &mut Vec<u8>, is_cut: &mut bool, byte: u8| {
        if cell.len() < MAX_CELL_BYTES {
            cell.push(byte);
        } else if byte & 0b1100_0000 != 0b1000_0000 || cell.len() >= MAX_CELL_BYTES + 3 {
            // WHY: a letter of two or more bytes is not cut in its middle
            *is_cut = true;
        } else if !*is_cut {
            cell.push(byte);
        }
    };
    while position < row.len() {
        let byte = row[position];
        if byte == b'"' {
            if is_quoted {
                is_quoted = false;
                closed_at = Some(position);
            } else if position > 0 && closed_at == Some(position - 1) {
                push(&mut cell, &mut is_cut, b'"');
                is_quoted = true;
                closed_at = None;
            } else if position == cell_start {
                is_quoted = true;
            } else {
                push(&mut cell, &mut is_cut, b'"');
            }
        } else if is_quoted {
            push(&mut cell, &mut is_cut, byte);
        } else if byte == delimiter {
            if !take(index, &cell, is_cut) {
                return;
            }
            index += 1;
            cell.clear();
            is_cut = false;
            cell_start = position + 1;
        } else if byte == b'\n' {
            break;
        } else {
            push(&mut cell, &mut is_cut, byte);
        }
        position += 1;
    }
    // The end of the row: its line break is not a part of the last cell (also of a quote that never closed)
    if cell.last() == Some(&b'\n') {
        cell.pop();
    }
    if cell.last() == Some(&b'\r') {
        cell.pop();
    }
    take(index, &cell, is_cut);
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The rows of a text, as the count and the reader see them: (cells, is odd)
    fn rows_of(text: &str) -> Vec<(Vec<String>, bool)> {
        let mut bytes = text.as_bytes();
        let mut rows = Vec::new();
        while let Some(row) = next_row(bytes, b',', true) {
            rows.push((
                cells_of(&bytes[..row.end], b',', Text::Utf8),
                row.is_odd || row.cells != 3,
            ));
            bytes = &bytes[row.end..];
        }
        rows
    }

    #[test]
    fn quoted_cells_keep_their_commas_quotes_and_line_breaks() {
        let rows = rows_of("a,\"b, c\",\"say \"\"hi\"\"\"\r\n\"two\nlines\",,end\r\nx,y,last");
        assert_eq!(rows.len(), 3);
        assert_eq!(
            rows[0],
            (vec!["a".into(), "b, c".into(), "say \"hi\"".into()], false)
        );
        assert_eq!(
            rows[1],
            (vec!["two\nlines".into(), "".into(), "end".into()], false)
        );
        assert_eq!(
            rows[2],
            (vec!["x".into(), "y".into(), "last".into()], false)
        );
    }

    #[test]
    fn a_wrong_quote_spoils_one_row_never_the_rest() {
        // A quote inside a cell: a letter of the text, the row is odd
        let mut text = String::from("1,New tyre 26\" wide,x\r\n");
        // A quote that opens and never closes: its row ends at its line break
        text.push_str("2,\"never closed,x\r\n");
        for row in 3..300 {
            text.push_str(&format!("{row},\"note {row}\",x\r\n"));
        }
        let rows = rows_of(&text);
        assert_eq!(rows.len(), 299);
        assert_eq!(
            rows[0],
            (
                vec!["1".into(), "New tyre 26\" wide".into(), "x".into()],
                true
            )
        );
        assert_eq!(rows[1], (vec!["2".into(), "never closed,x".into()], true));
        assert_eq!(
            rows[2],
            (vec!["3".into(), "note 3".into(), "x".into()], false)
        );
        assert_eq!(rows.iter().filter(|(_, is_odd)| *is_odd).count(), 2);
        // A quote that never closes at the end of the file
        assert_eq!(rows_of("a,b,c\n\"open").len(), 2);
    }

    #[test]
    fn one_cell_is_the_same_as_in_the_whole_row() {
        let long = format!("{},end\n", "é".repeat(MAX_CELL_BYTES));
        let rows = [
            "a,\"b, c\",\"say \"\"hi\"\"\"\r\n",
            "\"two\nlines\",,end\r\n",
            "x,y\"q\"z,last",
            "\"a\"b,c\n",
            "plain,row,\r\n",
            "a,b\r,c\r\n",
            "no,line,end\r",
            "only\r\n",
            "\r\n",
            "2,\"never closed,x\r\n",
            long.as_str(),
        ];
        for row in rows {
            let cells = cells_of(row.as_bytes(), b',', Text::Utf8);
            for column in 0..cells.len() + 2 {
                let expected = cells.get(column).cloned().unwrap_or_default();
                assert_eq!(
                    cell_at(row.as_bytes(), b',', column, Text::Utf8),
                    expected,
                    "{row:?} column {column}"
                );
            }
        }
    }

    #[test]
    fn a_file_of_an_old_windows_program_is_read_as_windows_1252() {
        let bytes = b"name\r\nCaf\xE9 \x80 5\r\n";
        let text = Text::of(bytes, false);
        assert_eq!(text, Text::Windows1252);
        assert_eq!(cells_of(&bytes[6..], b',', text), ["Café € 5"]);
        assert_eq!(cell_at(&bytes[6..], b',', 0, text), "Café € 5");
        assert_eq!(Text::of("Café".as_bytes(), false), Text::Utf8);
        // A letter of UTF-8 cut at the end of the sample
        assert_eq!(Text::of(&"Café".as_bytes()[..4], false), Text::Utf8);
    }
}
