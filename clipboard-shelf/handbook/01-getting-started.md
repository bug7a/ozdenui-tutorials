# 1. Getting started

*Türkçe: [1. Başlarken](turkce/01-getting-started.md)*

This chapter sets up your computer once, makes your copy of the template and runs it. At the end you change a text of
the page and a line of Rust, and see both in the window.

## What you make

A desktop app: one program of a few MB (the app of the template is 3.6 MB on an Apple Silicon Mac, 2026-11-20), with
its installers for macOS, Windows and Linux.

- **The page** is what the window shows: plain JavaScript files in `ui/`, written with
  [basic.js](https://bug7a.github.io/basic.js/). No npm, no bundler, no build step for the page: its files are used as
  they are.
- **The Rust side** in `src-tauri/` does what a page can not do by itself: it reads the folders of the computer, runs a
  long job in a thread, opens a dialog of the system.
- **[Tauri 2](https://tauri.app/)** joins the two: it opens the window with the web view of the system (WebKit on
  macOS, WebView2 on Windows, WebKitGTK on Linux) and carries the calls between the page and Rust.

The app of the template is a small file browser. Each of its three parts is one way the page and Rust work together;
chapters 4, 5 and 6 take them one by one.

## Set up once

**1. Rust**, 1.90 or newer: https://rustup.rs/. It brings `cargo`, the tool that downloads the crates, compiles the
app and runs it. A *crate* is a package of Rust code: Tauri itself and every library of the app are crates, and
`cargo` takes them from crates.io the first time they are needed.

**2. The tools of your system:**

- macOS:

  ```sh
  xcode-select --install
  ```

- Windows: "Desktop development with C++" of the Microsoft C++ Build Tools, and WebView2 (it is in Windows 11, and in
  Windows 10 from version 1803).
- Linux (Debian / Ubuntu):

  ```sh
  sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev \
      libssl-dev libayatana-appindicator3-dev librsvg2-dev
  ```

- Other systems: https://tauri.app/start/prerequisites/

**3. The Tauri CLI:**

```sh
cargo install tauri-cli --version "^2" --locked
```

It compiles for some minutes. `--version "^2"` asks for a version 2 of the CLI, the one of Tauri 2. It adds the
command `cargo tauri`, which the handbook uses everywhere: `cargo tauri dev` runs the app while you work,
`cargo tauri build` makes the app and its installers (chapter 10), `cargo tauri add` adds a plugin (chapter 6).

Is everything there? Each of these prints a version:

```sh
rustc --version
cargo tauri --version
```

`rustc` must be 1.90 or newer (`rustup update` brings a newer one), and the CLI `tauri-cli 2.` and more numbers. When
the terminal does not know a command, open a new terminal and try again: an install changes only the terminals opened
after it. Chapter 11 has the rest.

## Your copy of the template

Three ways; each gives the same folder:

- On GitHub: **Use this template** (https://github.com/bug7a/ozdenui-tauri-template/generate) makes a repository of
  yours from it. Then clone your new repository to your computer.
- With npm. npm is needed only for this one command (the project itself has no npm); it makes the folder `my-app`:

  ```sh
  npm create basicjs@latest my-app -- --template tauri
  ```

- Or download the repository (https://github.com/bug7a/ozdenui-tauri-template) and copy its folder.

The folder of the project, its *root*, holds `ui/` (the page), `src-tauri/` (the Rust side), `checks/` (the window
check), `handbook/` (this handbook), `README.md` and `AGENTS.md`. Chapter 2 goes through every file.

## Run it

In the root of the project:

```sh
cargo tauri dev
```

The first run downloads and compiles about 250 to 290 crates: 56 seconds on an Apple Silicon Mac (2026-11-20), some
minutes on a slower computer. The next runs take seconds: the compiled crates are kept in `src-tauri/target/`.

The window opens (960 x 640) with your home folder in it:

- **The top bar:** the buttons Up, Home, Open... and Sizes, the path of the folder (click a part of it to go there)
  and Hidden files.
- **The table:** the folders first, then the files, with their kind, size and date. A click on a title sorts by it;
  "Filter" under the rows looks at the names.
- **The status bar:** the counts on the left; on the right, the time Rust took to read the folder
  (Ex: "Read by Rust in 0.4 ms").

Try the three examples:

1. **Folders: the page asks, Rust answers.** Click a folder. Every folder you open is one call to Rust
   (`list_folder`), and its answer is the list of the table.
2. **Sizes: Rust sends events.** Click Sizes. Rust measures every folder inside in a thread; the rows get their sizes
   one by one and the status bar counts the files. The button says Stop while it works.
3. **Open...: a plugin of Tauri.** The folder dialog of the system opens; the folder you choose is listed.

The keys: click a row, then ↑ ↓, Page Up / Page Down, Home / End; Enter opens a folder; Cmd / Ctrl + ↑ goes to the
folder above; Cmd / Ctrl + O is "Open...".

## A first change in the page

Leave the app running. In `ui/app.js`, find `showSpeed` and change its last text:

```js
// "Rust read it in 0.4 ms". In a browser: the sample data.
const showSpeed = function (folder) {
    if (!Backend.isInApp()) {
        lblSpeed.plainText = "Sample data: run the app with cargo tauri dev";
        return;
    }
    lblSpeed.plainText = "Rust read it in " + formatMillis(folder.millis);
};
```

Save the file: the window loads the page again and the status bar shows the new text. Nothing is compiled for a
change in `ui/`.

## A first change in Rust

`src-tauri/src/files.rs` sends at most 100,000 entries of a folder to the page:

```rust
const MAX_ENTRIES: usize = 100_000;
```

Make it 3 and save. `cargo tauri dev` sees the change, compiles the app again (some seconds) and starts it again.
The window opens your home folder, and the table has only its first 3 entries. The status bar tells it (Ex: a home
folder of 25 entries):

```text
The first 3 of 25 items: 3 folders, 0 files
```

Then write `100_000` again.

- `const` is a value with a name that never changes. `usize` is its type: a whole number that is never below 0, the
  type Rust uses for counts. `100_000` is 100000: the `_` only makes it easier to read.
- A change in `src-tauri/src/` builds the program again and starts a new window; a change in `ui/` only reloads the
  page. So a page that is being made is faster to try than Rust.
- A mistake in the Rust code is shown in the terminal, with its file and its line.

## The page in a browser

The page also opens in a browser, without Rust: open `ui/index.html` through a web server (Ex: Live Server of VS
Code). `Backend.isInApp()` in `ui/backend.js` tells that there is no Rust, and the page gets sample answers instead:
a few folders under `/Users/you`, a sample measure for Sizes, and a sample answer of the folder dialog. The status
bar says:

```text
Sample data: run the app with cargo tauri dev
```

It is useful while you make the look of the page: it needs only a browser, also on a computer without Rust. The
sample answers are not a test of Rust, and the security policy of the window is not there in a browser: try the
result in the window too ([3. The page](03-the-page.md), [9. Tests and checks](09-tests-and-checks.md)).

## Stopping the app

Close the window: the app ends. Or press Ctrl + C in the terminal where `cargo tauri dev` runs.

## What macOS asks the first time

macOS asks once before the app reads Desktop, Documents or Downloads. Under `cargo tauri dev` it asks for your
terminal or your editor, the program that started the app. A folder you refused gives an error message in the window
("The folder could not be opened"), and Sizes says how many folders it could not read.

## Next

[2. The project](02-the-project.md): every file of the template, what happens when the app starts, and how to make it
your own.
