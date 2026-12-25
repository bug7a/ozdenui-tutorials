# Folder Sizes: see what fills a folder

A desktop app: choose a folder, and everything in it comes into the list as it is measured, the largest always on
top, each with its size and a bar of its share. The status bar counts the files. **Stop** ends the measure at any
moment, and what was found stays. A click on a folder opens it at once, from what was already measured: nothing is
measured again.

<p align="center">
  <img src="images/app.png" width="800"
       alt="The window of Folder Sizes: a top bar with Up, Open... and Measure again, the path of the folder, and a table of the folders and files, the largest first, with their size, a bar of their share and their count of files">
</p>

- **A size is the room on the disk** (the blocks of a file on macOS and Linux; its length on Windows), so the sizes
  add up to what fills the disk. A file with two names (a hard link) and a folder seen twice (a firmlink of macOS)
  are counted once; a link is not followed.
- **A folder that could not be read** (no permission) is said in the status bar, and the sizes above it are written
  "≥ 1.2 GB": at least that much. A measure that is stopped writes "≥" on the folders it did not finish.
- **Making room:** mark entries with the box at the start of a row (or Space on the selected row); the bar at the
  bottom adds up what comes back. **Move to the Recycle Bin...** shows every marked entry with its size first, and
  only **Move** there moves them: to the Recycle Bin of Windows or the Trash of macOS and Linux, never deleted for
  good. The room comes back when the Recycle Bin is emptied. Nothing moves while the folder is measured, the chosen
  folder itself is never moved, and nothing outside it can be touched: the page sends marks of the measure, and Rust
  makes the paths itself and looks at the disk again right before the move (`src-tauri/src/scan/room.rs`).
- **The keys:** ↑ ↓, Page Up / Page Down, Home / End, Enter opens a folder, Cmd / Ctrl + ↑ goes up, Cmd / Ctrl + O
  chooses a folder.
- A light and a dark look (the button at the top right: System, Light, Dark). The measure goes on when the look
  changes.

Made with [Tauri 2](https://tauri.app/) and [OzdenUI](https://bug7a.github.io/js-components/) for Tauri
([the template](https://bug7a.github.io/ozdenui-tauri-template/)): the window is a page written with basic.js in
plain JavaScript, the measure is done in Rust.

## What you need (once)

1. **Rust** 1.90 or newer: https://rustup.rs/
2. **The tools of your system:**
   - macOS: `xcode-select --install`
   - Windows: "Desktop development with C++" of the Microsoft C++ Build Tools, and WebView2 (it is in Windows 11).
   - Linux (Debian / Ubuntu):
     `sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev`.
     Other systems: https://tauri.app/start/prerequisites/
3. **The Tauri CLI:** `cargo install tauri-cli --version "^2" --locked`

## Run it

```sh
cargo tauri dev
```

The page opens in a browser too, without Rust (`node _basic/tools/serve.js`): it measures a sample folder there
(`ui/backend.js`), so the look can be made without the app.

## Build it

```sh
cargo tauri build
```

The installers are in `src-tauri/target/release/bundle/`. A tag of the version of `src-tauri/Cargo.toml` (`v0.1.0`)
pushed to GitHub builds them for macOS, Windows and Linux into a draft release (`.github/workflows/build.yml`).

**Not signed with a certificate:** the system asks once before it opens the app. macOS: System Settings > Privacy &
Security > "Open Anyway". Windows: "More info" > "Run anyway".

**macOS and protected folders:** the first time a measure reaches Desktop, Documents, Downloads or a drive, macOS
asks whether Folder Sizes may read it. Some folders (Mail, Messages, the Library of other apps) need Full Disk Access
(System Settings > Privacy & Security > Full Disk Access); without it they are counted as "could not be read".

## The files

```text
ui/backend.js        the only file that calls Rust; a sample measure for a browser
ui/app.js            the page: the top bar, the table of a folder, the status bar
ui/map.js            the map beside the list: the same folder as rectangles, as large as their share
ui/room.js           making room: the marks, their sum, the list before the move
ui/scan.js           starts and stops the measure, listens to its events
ui/theme.js          the light and the dark look
src-tauri/src/scan.rs    the measure: a thread that keeps the tree of the folder; folder_view answers from it
src-tauri/src/theme.rs   the window opens in the color of the page, the chosen theme is kept
src-tauri/src/main.rs    the plugins, the state, the commands
checks/window-check.js   the page played in its real window (cargo run --features window-check)
```

## Tests

In `src-tauri/`:

```sh
cargo fmt --check
cargo clippy --all-targets --features window-check -- -D warnings
cargo test                          # the measure, and the page and Rust read together
cargo test practice -- --nocapture  # a practice folder: the known answer beside the answer of the app
cargo run --features window-check   # the page in its real window: PASS / FAIL lines
```

And for the page, in the root: `node _basic/tools/check.js` (pictures in `.check/`).

## License

Apache License 2.0: [LICENSE](LICENSE). The Open Sans font has its own license (`ui/basic/font/open-sans/`).
