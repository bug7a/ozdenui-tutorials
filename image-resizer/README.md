# Small Copies

Drop photos or a whole folder on the window: small copies of them go into a new folder beside yours. You only say
where they go; the app chooses the size and the quality, and tells why:

| Where they go | Size (a copy fits in it) | JPEG quality | Why |
|---|---|---|---|
| An email | 1600 px on the long side | 75 | Fills a phone or laptop screen; a 12 MP photo is ~150-300 KB, so about 50 photos fit under the 25 MB limit of Gmail and Outlook |
| A web page | 1920 px on the long side | 70 | Wide enough for a full-width photo; small files load fast; a web page is public |
| A big screen | 3840 × 2160 | 90 | A 4K TV or projector, pixel for pixel; faults a phone hides show on a big screen |

- **Your photos are only read.** Every file the app writes is inside the new folder (`Holiday` gets
  `Holiday (small for email)`, then `... 2` the next time); nothing is ever written over.
- A photo is never made bigger, it is turned as the camera held it (EXIF orientation), and keeps its color profile.
  A new copy leaves out the place (GPS) and the camera details. A photo that is already small enough is copied as it is.
- JPEG, PNG, WebP, TIFF, BMP, and HEIC on a Mac (read with `sips` of macOS). A PNG with transparency stays a PNG.
  Raw camera files get a row that says why they were not copied. Folders inside are copied with their names.
- While it works, every photo has a row: its small picture, its size before and after, its pixels, the result.
  **Stop** (or Escape) finishes the photos being made and starts no other.
- **Compare:** click a finished photo: yours and its copy are shown in the same place, with a line between them to
  drag (or ← →). **Close up** (or a double click) shows one pixel of the screen for each pixel of yours (twice the
  copy at most); ↑ ↓ go to the next photo, Escape closes it. The copy shown is its file, as it is in the new folder.
- **A blind test:** `cargo run --example blind-test` (in `src-tauri/`) makes `blind-test/blind-test.png` from the
  photos of `photos/`: the part where an email copy loses most, five times, mixed: yours, the three copies of the
  app, and one far too small. `blind-test/key.txt` tells which is which. Both folders are not in git.
- **The samples of a browser** (`node _basic/tools/serve.js`): `ui/samples/`, made from `photos/` by
  `cargo run --example make-samples`, with the real sizes of the whole photos.

Made with the Tauri template of OzdenUI: the window is an OzdenUI page (`ui/`), the work is done in Rust
(`src-tauri/src/copies.rs`). Run it with `cargo tauri dev` in this folder.

---

The notes of the template follow.

- **The site of the template:** https://bug7a.github.io/ozdenui-tauri-template/
- **The handbook** (11 chapters, from the first run to a release):
  [English](handbook/README.md) · [Türkçe](handbook/turkce/README.md) · or as a web page:
  https://bug7a.github.io/ozdenui-tauri-template/handbook/
- **With an AI assistant:** [AGENTS.md](AGENTS.md) (below).

A community template: it is not an official project of Tauri.

## A real app built on this plan: Ozden DB

<p align="center">
  <a href="https://bug7a.github.io/ozden-db/"><img src="https://raw.githubusercontent.com/bug7a/ozden-db/main/docs/images/table-light.png"
       width="640" alt="The window of Ozden DB: a tree of databases at the left, the rows of a table at the right; a changed cell, a deleted row and a new row wait for Save"></a>
</p>

[Ozden DB](https://bug7a.github.io/ozden-db/) is a small, free database editor for macOS, Windows and Linux. Its
[source](https://github.com/bug7a/ozden-db) shows where an app started like this one goes when it grows:

- the window is an OzdenUI page in the minimal look, light and dark: 19 components, one file for each tab and dialog;
- only `ui/backend.js` calls Rust; in a browser it answers from a file of sample data, so the same page is the live
  demo of its website;
- the work is done in a Rust core without Tauri: one driver for each database;
- the same checks: `cargo test` and a window check of about 200 steps, on Linux, macOS and Windows at every push.

What it taught came back into this template: a smaller `target/` folder, `try-deb.yml`, the password store on Linux
(handbook 11).

## What you need (once)

1. **Rust** 1.90 or newer: https://rustup.rs/
2. **The tools of your system:**
   - macOS: `xcode-select --install`
   - Windows: "Desktop development with C++" of the Microsoft C++ Build Tools, and WebView2 (it is in Windows 11, and
     in Windows 10 from version 1803).
   - Linux (Debian / Ubuntu):
     `sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev`.
     Other systems: https://tauri.app/start/prerequisites/
3. **The Tauri CLI:** `cargo install tauri-cli --version "^2" --locked` (it compiles for some minutes).

## Start a project

- On GitHub: **Use this template** (https://github.com/bug7a/ozdenui-tauri-template/generate), then clone your new
  repository.
- With npm: `npm create basicjs@latest my-app -- --template tauri`
- Or download this repository and copy its folder.

## Run it

In the folder of the project:

```sh
cargo tauri dev
```

The first run compiles about 250 to 290 crates (56 seconds on an Apple Silicon Mac; some minutes on a slower
computer); the next runs take seconds. A change in `ui/` reloads the window; a change in `src-tauri/src/` compiles
and starts the app again.

The page opens in a browser too, without Rust (through a web server: `node _basic/tools/serve.js` in a project made
with npm, or Live Server of VS Code): it shows sample folders and a sample measure there (`Backend.isInApp()` in
`ui/backend.js`), so the look of the page can be made without the app.

## Build the app

```sh
cargo tauri build
```

| System (2026-11-20) | Time | The app | The installers |
|---|---|---|---|
| macOS (Apple Silicon) | 2 min 7 s | `Tauri Starter.app` 3.6 MB | `.dmg` 1.7 MB |
| Windows 11 (x64) | 2 min 14 s | `tauri-starter.exe` 3.6 MB | `-setup.exe` 1.4 MB, `.msi` 1.9 MB |
| Linux | | | `.deb`, `.rpm`, `.AppImage` |

The files are in `src-tauri/target/release/bundle/`. `src-tauri/Cargo.toml` asks for a small app
(`[profile.release]`), so a release build takes longer than a dev build.

**A release on GitHub:** write the version in `src-tauri/Cargo.toml` (`version = "0.1.0"`), commit, then push a tag
of the same version:

```sh
git tag v0.1.0
git push origin v0.1.0
```

`.github/workflows/build.yml` builds the app for macOS (Apple Silicon and Intel), Windows and Linux and puts the
installers into a **draft** release: look at it on the Releases page, then publish it. Before that,
`.github/workflows/try-deb.yml` ("Run workflow", with the tag) installs its `.deb` on a clean Ubuntu and starts it.

**Not signed with a certificate:** the system of a user asks once before it opens the app. macOS: System Settings >
Privacy & Security > "Open Anyway" (on macOS 14 and older: right click on the app > Open). Windows: "More info" >
"Run anyway". A certificate removes the question: https://tauri.app/distribute/ (chapter 10 of the handbook).

## The three patterns in short

**1. A command.** Rust (`src-tauri/src/files.rs`):

```rust
#[tauri::command(async)]
pub fn list_folder(app: tauri::AppHandle, path: String, show_hidden: bool) -> Result<Folder, String> { ... }
```

It is added to the app in `src-tauri/src/main.rs`, and the page calls it in `ui/backend.js`:

```rust
.invoke_handler(tauri::generate_handler![files::list_folder, sizes::measure_folder, sizes::stop_measure])
```

```js
Backend.listFolder = function (path, showHidden) {
    if (!Backend.isInApp()) return Backend.listSampleFolder(path, showHidden);
    return window.__TAURI__.core.invoke("list_folder", { path: path, showHidden: showHidden });
};
```

The arguments are camelCase in JavaScript and snake_case in Rust (`showHidden` is `show_hidden`); an `Err` of Rust
is the error of the promise. `window.__TAURI__` is there because of `"withGlobalTauri": true` in
`src-tauri/tauri.conf.json`.

**2. Events.** The command starts a thread and answers at once; the thread sends events (`src-tauri/src/sizes.rs`)
and the page listens to them (`ui/sizes.js`):

```rust
let _ = app.emit("measure-folder", folder_size);
```

```js
Backend.listen("measure-folder", Sizes.showFolderSize);
```

**3. A plugin.** `cargo tauri add dialog` wrote the line of `Cargo.toml`, the `.plugin(...)` line of `main.rs` and the
permission `"dialog:default"` in `src-tauri/capabilities/default.json` (made narrower there: `"dialog:allow-open"`,
the only dialog the page opens). The page calls it:

```js
Backend.chooseFolder = function (startPath) {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_CHOSEN_FOLDER);
    return window.__TAURI__.dialog.open({ directory: true, defaultPath: startPath });
};
```

Each pattern, step by step, with a new command, a new event and a second plugin: chapters 4, 5 and 6 of the handbook.

## Tests

In `src-tauri/`:

```sh
cargo test                           # 16 tests (15 on Windows): the Rust functions, and 6 that read the page too
cargo run --features window-check    # the page in its real window
cargo fmt --check
cargo clippy --all-targets --features window-check
```

- The work of the commands is in functions without Tauri (`read_folder`, `add_folder`), so `cargo test` tests them
  without a window. `src-tauri/tests/project.rs` reads the files: a command the page calls that Rust does not have, a
  command that is not in `generate_handler!`, a plugin without its permission, a `<script>` in a page of `ui/` that
  holds code or a web address, a window that opens in another color than its page.
- **The window check** opens the real window for a few seconds, uses the page as a person would (a folder, Hidden
  files, an error, Sizes, Up, the plugin, the theme, the security policy, a file named like an HTML tag), prints a
  `PASS` or `FAIL` line for every step and closes the app: 26 lines on macOS, 23 on Windows (a name with `<` or `>`
  and a folder that may not be read are not made there, so their three steps are left out), then
  `WINDOW CHECK: ALL PASS`.
  Its steps are in `checks/window-check.js`; add one for a feature of yours.
- `.github/workflows/tests.yml` runs all four on Linux, macOS and Windows at every push.

## With an AI assistant

[AGENTS.md](AGENTS.md) is what an AI assistant (Claude Code, Codex, Cursor, Copilot...) must know to change this app:
where the truth is, the three patterns, the rules of a basic.js page, the mistakes to avoid and the checks to run
before it says it is done. Claude Code reads it through `CLAUDE.md` (one line: `@AGENTS.md`); most other tools read
`AGENTS.md` by themselves. An assistant that can not read the files (a chat) can read the same text on the site:
https://bug7a.github.io/ozdenui-tauri-template/llms.txt

Keep `AGENTS.md` true when your app grows: a new pattern or a rule of your own goes there.

## The files

```text
ui/                         THE PAGE
    index.html              loads the files below, in this order
    basic/                  basic.js (a copy: do not edit it)
    comp/components.min.js  the components of the page (a copy; comp/_sources.txt lists them)
    comp/API.md             their params, functions and style packages
    backend.js              every call to Rust and every event of Rust; the sample data of a browser
    app.js                  the page, example 1 (Folders) and 3 (Open...)
    sizes.js                example 2 (Sizes)
    theme.js                the light and the dark look: the button and its menu
src-tauri/                  THE RUST SIDE
    Cargo.toml              the name and the version of the app, the crates
    tauri.conf.json         the window, the security policy (CSP), the installers
    capabilities/default.json   what the page may use (core:default, dialog:allow-open)
    src/main.rs             starts the app: the plugin, the state, the commands
    src/files.rs            example 1: the command list_folder, and its tests
    src/sizes.rs            example 2: the commands measure_folder and stop_measure, the events, and their tests
    src/theme.rs            opens the window in the color of its page, and keeps a chosen theme
    src/check.rs            the window check (only with --features window-check)
    tests/project.rs        the tests that read the page and Rust together
    app-icon.svg, icons/    the icon: the drawing and its files (examples/make-icons.rs makes them)
checks/window-check.js      the steps of the window check
_basic/                     the whole kit (a project made with npm): every component, their docs and examples,
                            tools/check.js (pictures of the page). It is not in the app
.github/workflows/          tests.yml (every push), build.yml (a tag: the release), try-deb.yml (the .deb on a
                            clean Ubuntu, by hand)
handbook/                   the handbook (English, turkce/)
AGENTS.md, CLAUDE.md        the rules for an AI assistant
```

## Make it your own

1. `src-tauri/tauri.conf.json`: `productName`, `identifier` (a reversed domain of yours, Ex:
   `com.yourname.notes`), the window (`title`, `width`, `height`) and `bundle` (`publisher`, `copyright`,
   `homepage`, `shortDescription`).
2. `src-tauri/Cargo.toml`: `name`, `version`, `description`, `authors`.
3. The icon: draw it over `src-tauri/app-icon.svg`, a square from edge to edge, and run
   `cargo run --example make-icons` in `src-tauri/` (`-- my-icon.png`: another file, a PNG of 1024 px too). It writes
   the five files of `src-tauri/icons/`, with the room that macOS wants around an icon only in the one of macOS:
   `cargo tauri icon` alone gives every system the same picture, too small on Windows or too large on macOS.
4. The page: `ui/app.js` (`start()` runs first). Keep `ui/backend.js` as the one place that calls Rust. A new color of
   the page (`PAGE_COLOR`, one for each look) goes into `src-tauri/src/theme.rs` too: the window opens in it, so
   nothing flashes before the page is drawn. An app with only one look: chapter 7 of the handbook, "Light and dark".
5. Another component: put its file from `_basic/comp/` (the whole kit, in a project made with npm; elsewhere the
   `comp/` folder of [js-components](https://github.com/bug7a/js-components), or `npx create-basicjs@latest update`)
   into `ui/comp/` and load it in `ui/index.html` after `components.min.js`
   (`<script src="comp/tooltip.js" type="text/javascript" charset="utf-8"></script>`). A component that extends
   another loads after it. A component file needs a basic.js at least as new as the one it was written for.
6. Without an example: take out its files and its lines. Sizes: `ui/sizes.js` and its `<script>`,
   `src-tauri/src/sizes.rs`, its lines in `main.rs`, the `Sizes.` lines of `ui/app.js` and `ui/theme.js`, the
   measure functions of `ui/backend.js`, then its steps in `checks/window-check.js`. `cargo test` and the window check
   tell what is left.
7. The files of the template itself: this README, `images/`, `handbook/` and `docs/` (the site). Write your own
   README; keep the handbook if it helps you.

## Security

- **The security policy** (`csp` in `src-tauri/tauri.conf.json`): scripts only from the files of the app (no `eval`,
  no script made from a text, no `onclick` attribute, no script from the web), styles from code (basic.js writes
  them), pictures from the app and from `data:` / `blob:` addresses (the icons are SVG texts), and the calls to Rust.
  The window check proves that a text does not run as code. (A `<script>` written in `ui/index.html` itself, with
  code or with a web address, would run: Tauri adds its hash or a nonce to the policy when it builds the app. A
  project test of `cargo test` stops both.)
- **The permissions** (`src-tauri/capabilities/default.json`): the core of Tauri and the folder dialog of the plugin
  (`dialog:allow-open`: not its save or message dialogs, which the page does not use). The
  commands of the app need no line; each new plugin adds its own.
- **A name is shown as text:** the page writes every name that comes from Rust with `plainText`, so a file named like
  an HTML tag stays a name.
- `list_folder` reads any folder the page asks for: right for a file browser, a thing to limit in another app
  (chapter 8 of the handbook).

## Speed (2026-11-04, the release build, Apple M1 with 8 GB)

| A folder of | Rust reads it | The answer reaches the page | The rows are on the screen |
|---|---|---|---|
| 23 entries | 0.3 ms | 1 ms | 80 ms |
| 932 entries (`/usr/bin`) | 5 ms | 6 ms | 66 ms |
| 10,000 entries | 22 ms | 29 ms | 62 ms |
| 100,000 entries | 226 ms | 302 ms | 89 ms |

- `SmartTable` makes only the rows that are seen, so the time of the table does not grow with the folder.
- Rust sends at most 100,000 entries of a folder (`MAX_ENTRIES` in `files.rs`).
- "Sizes" on `/usr` (68,000 files, 3.2 GB) took 1.7 s, with 17 progress events; the page drew 60 frames a second
  meanwhile.

## Good to know

- macOS asks once before the app reads Desktop, Documents or Downloads (under `cargo tauri dev` it asks for your
  terminal or editor). A refused folder gives an error message; "Sizes" goes on without the
  folders it can not read and says how many there were (a row with `≥` has one in it).
- "Sizes" counts the bytes of the files (as the "Size" of Finder, not the room on the disk) and does not follow links.
- `src-tauri/target/` is the compiled app (some GB). It is not in git; `cargo clean` in `src-tauri/` deletes it.
- Tried on macOS (Apple Silicon) and Windows 11 on 2026-11-20: the tests, the window check and the release build.
  Linux is built and checked by the workflows of this repository.

## License

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0 (see `LICENSE` and `NOTICE`), the same as basic.js.

Developed with the help of Claude Code (Anthropic).
