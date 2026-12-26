# Long Table

A desktop app that opens very large CSV files: five million rows and more, past the one million row limit of a
spreadsheet. The first rows show at once, the table scrolls to the very last row, and **the file is never changed**:
Long Table only reads it.

<p align="center">
  <img src="images/app.png" width="800"
       alt="The window of Long Table: a top bar with an Open button, the name and the facts of rides.csv, a table of bicycle rides with a row number column, and a status bar: Rows 1 - 18 of 5,000,000, 5,000,000 rows, counted in 1.8 s">
</p>

- **Open...**, Ctrl + O (Cmd + O on macOS), or drop a file on the window. A comma, a semicolon, a tab or `|` between
  the cells is found by itself; quoted cells with commas, quotes and line breaks are read right; UTF-8, with or
  without a byte order mark.
- **Scroll:** the mouse wheel, the scroll bar at the right (drag it, or press above or below it), ↑ ↓, Page Up /
  Page Down, Home / End. A wide file scrolls sideways (Shift + wheel, or the bar at the bottom).
- The status bar shows the rows on the screen and the count of the file. The count goes on in the background (about
  2 s for 5,000,000 rows / 383 MB); the rows counted so far can be read meanwhile.
- **Files people make:** a quote inside a cell (26") is a letter of the text, and a quote that never closes spoils
  only its own row. A row that does not look like the others (such a quote, or another count of cells than the
  header) is counted beside the count of rows; a click on it shows the first one. A file of an old Windows program
  (Windows-1252) shows its letters (Café).
- The light and the dark look: the button at the top right (System, Light, Dark).

- **Find:** type over the table (0417), in every column or in one; only the rows found stay, each with its own row
  number in the file. A second condition on top: a column over, under or between values (minutes over 60, a start
  between two days). One line says how many were found. The search runs in Rust while you go on typing; a click on a
  found row shows it in its place, between the rows before and after it (Escape goes back).

Made with [OzdenUI for Tauri](https://bug7a.github.io/ozdenui-tauri-template/): the window is a page written with
basic.js in plain JavaScript (`ui/`), the file is read by Rust (`src-tauri/src/table.rs`).

## What you need (once)

1. **Rust** 1.90 or newer: https://rustup.rs/
2. **The tools of your system:**
   - Windows: "Desktop development with C++" of the Microsoft C++ Build Tools, and WebView2 (it is in Windows 11, and
     in Windows 10 from version 1803).
   - macOS: `xcode-select --install`
   - Linux and others: https://tauri.app/start/prerequisites/
3. **The Tauri CLI:** `cargo install tauri-cli --version "^2" --locked` (it compiles for some minutes).

## A big file to try: five million rides

`src-tauri/examples/make-rides.rs` writes five million made-up bicycle rides (ride number, start, from, to,
bicycle, minutes, price, note) into the **temp folder of the computer**, never into the project:

```sh
cd src-tauri
cargo run --release --example make-rides
```

```text
Written: C:\Users\<you>\AppData\Local\Temp\long-table\rides.csv
5,000,000 rides, 383.2 MB, in 2.1 s
Bicycle 0417 is lost: its last ride is data row 4,812,377 (ride 4,812,377, line 4,812,378 of the file with its header).
```

Everything in it is made up: the stations are invented words; no real place, no person, no brand, no e-mail. The same
file comes out at every run. Bicycle 0417 is lost: its last ride is **row 4,812,377** (the `#` column of Long Table;
the ride number is the same), from Calloquay Pier to Grisdane Park, with the note "Not docked at the end, lock open;
bicycle not found". It never rides again after it. `cargo run --release --example make-rides -- 20000` writes a smaller file.

## Run it

In the folder of the project:

```sh
cargo tauri dev
```

The first run compiles about 250 to 290 crates (some minutes); the next runs take seconds. The page opens in a
browser too, without Rust: `node _basic/tools/serve.js`, with a sample file of five million rides made in the page.

## Build the app

```sh
cargo tauri build
```

The installers (`-setup.exe`, `.msi` on Windows) are in `src-tauri/target/release/bundle/`. Before a release, write a
domain or an account of yours in place of `com.example` in the `identifier` of `src-tauri/tauri.conf.json`: it is the
address of the data of the app on a computer (the chosen theme), and stays after the first release.

## Tests

In `src-tauri/`:

```sh
cargo fmt --check
cargo clippy --all-targets --features window-check -- -D warnings
cargo test                              # the reader of CSV and the project tests
cargo run --features window-check       # the page in its real window: PASS / FAIL lines
```

The window check opens a CSV file made for it (quoted commas, quotes and line breaks, a cell that is an HTML tag,
70,000 rows), and the rides of `make-rides` when they are in the temp folder: the first rows, the count, the last row,
row 4,812,377 of bicycle 0417, the keys, the theme. At its end it checks that both files are byte for byte (the rides:
size and time) as they were.

## How it reads a big file

- Rust opens the file read only, reads the header and the first 200 rows, and answers: the page shows them at once.
- A thread counts the rows (a line break outside quotes ends a row) and keeps the byte offset of every 256th row: 160 KB
  for five million rows.
- The page draws only the rows on the screen and asks Rust for blocks of 200 rows; Rust seeks to the nearest kept
  offset and reads at most 455 rows. A jump to any row takes some milliseconds.
- Another program writes the file while it is open: the next read says so; open it again to see it as it is now.

The handbook of the template: [handbook/](handbook/README.md). The rules for an AI assistant: [AGENTS.md](AGENTS.md).

## License

Apache License 2.0: [LICENSE](LICENSE), [NOTICE](NOTICE).
