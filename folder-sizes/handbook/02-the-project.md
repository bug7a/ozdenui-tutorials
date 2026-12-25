# 2. The project

*Türkçe: [2. Proje](turkce/02-the-project.md)*

What every file of the template is for, what happens when the app starts, and the two files of settings:
`tauri.conf.json` and `Cargo.toml`. Then you make the project your own and take out an example you do not need.

## The files

```text
README.md                   the first page of the template (write your own)
AGENTS.md                   the rules for an AI assistant; CLAUDE.md is one line: @AGENTS.md
LICENSE, NOTICE             Apache 2.0; NOTICE names basic.js and the Open Sans font
.gitignore                  the files git does not take (src-tauri/.gitignore: the compiled app)
.github/workflows/          tests.yml (every push: the checks), build.yml (a tag: the installers, a draft release)
images/app.png              the picture of the README
handbook/                   this handbook (English; turkce/: Turkish)
checks/window-check.js      the steps of the window check, run inside the real window
ui/                         THE PAGE: the files the window shows
    index.html              loads the files below, in this order
    basic/                  basic.js (basic.min.js, basic.min.css, scroll-bar.min.js, the font): a copy
    comp/components.min.js  the components of the page in one file: a copy (comp/_sources.txt lists them)
    comp/API.md             their params, functions and style packages
    backend.js              every call to Rust and every event of Rust (Backend.); the sample answers of a browser
    app.js                  the view; example 1 (Folders) and 3 (Open...)
    sizes.js                example 2 (Sizes)
    theme.js                the light and the dark look: the button at the top right and its menu
src-tauri/                  THE RUST SIDE
    Cargo.toml, Cargo.lock  the package tauri-starter 0.1.0 (the version of the app is here), its crates
    build.rs                runs before the app is compiled: tauri_build::build()
    tauri.conf.json         the name, the identifier, the window, the security policy (CSP), the installers
    capabilities/default.json   what the page may use: core:default, dialog:allow-open
    app-icon.svg, icons/    the icon: one drawing, and the files the systems need
    examples/make-icons.rs  makes those files from the drawing
    src/main.rs             starts the app: the plugin, the state, the list of the commands
    src/files.rs            example 1: the command list_folder, and its tests
    src/sizes.rs            example 2: the commands measure_folder and stop_measure, the events, and their tests
    src/theme.rs            opens the window in the color of its page; the commands get_theme and set_theme
    src/check.rs            the window check (compiled only with --features window-check)
    tests/project.rs        6 tests that read the page and Rust together
    target/, gen/           made by the build; not in git
```

The repository on GitHub also has `docs/`: the site of the template, which GitHub Pages serves.

**Two sides and one bridge.** `ui/` is a page, as in a browser: it can not read a file of the computer by itself.
`src-tauri/` is a Rust program: it opens the window, and its commands do what the page can not. Only one file of the
page talks to Rust: `ui/backend.js`. Every call and every event goes through a function of `Backend`, and each
function has a sample answer for a browser, so the page also opens without Rust (chapter 1).

## When the app starts

```text
src-tauri/src/main.rs     main(): tauri::Builder with the plugin, the state and the commands, then .run()
-> the window "main"      960 x 640, from tauri.conf.json; it loads ui/index.html
-> ui/index.html          the scripts in order: basic.js, the components, backend.js, app.js, sizes.js, theme.js
-> basic.js               makes the global page (the whole window), then calls start() of app.js
-> start()                the top bar, the table, the status bar; the listeners; openFolder("")
-> ui/backend.js          invoke("list_folder", { path: "", showHidden: false })
-> src-tauri/src/files.rs list_folder: an empty path is the home folder; Ok(a Folder), sent as JSON
-> showFolder(folder)     the rows of the table, the path, the counts
```

- `main()` makes the app with `tauri::Builder::default()`: `.plugin(...)`, `.manage(...)` and `.invoke_handler(...)`
  add to it, and `.run(tauri::generate_context!())` starts it.
- `generate_context!()` reads `tauri.conf.json` when the program is compiled; the permissions and the files of `ui/`
  go into the program with it. So the app you build is one program with its page inside: a change in `ui/` needs a
  new build (chapter 10). Under `cargo tauri dev` a change reloads the window.
- The window of `tauri.conf.json` has no `label`, so its label is `main`: the name `capabilities/default.json` gives
  its permissions to. In the app you build the page comes from inside the program, not from the web (its address is
  `tauri://localhost` on macOS).
- The scripts of `ui/index.html` run one after the other, and they share their names: there is no `import`. A
  `const` at the top of `app.js` (Ex: `lineIcon`) can be used by `sizes.js`, which loads after it.

## tauri.conf.json

The settings of the app, in `src-tauri/`. Here it is with some lines joined, and the long text of the security policy
cut (chapter 8 reads it part by part):

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Tauri Starter",
  "identifier": "io.github.bug7a.tauri-starter",
  "build": { "frontendDist": "../ui" },
  "app": {
    "withGlobalTauri": true,
    "windows": [{ "create": false, "title": "Tauri Starter", "width": 960, "height": 640, "minWidth": 820,
      "minHeight": 420 }],
    "security": { "csp": "default-src 'self'; style-src 'self' 'unsafe-inline'; ..." }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "publisher": "Bugra Ozden",
    "copyright": "Copyright 2020-2026 Bugra Ozden",
    "license": "Apache-2.0",
    "homepage": "https://bug7a.github.io/ozdenui-tauri-template/",
    "category": "Utility",
    "shortDescription": "A desktop app with a Rust side and a basic.js interface",
    "macOS": { "signingIdentity": "-" },
    "icon": ["icons/128x128.png", "icons/128x128@2x.png", "icons/32x32.png", "icons/icon.icns", "icons/icon.ico"]
  }
}
```

- `$schema`: the description of every field, so an editor (Ex: VS Code) completes the names and marks a mistake.
- `productName`: the name of the app as people see it: the name of `Tauri Starter.app` and of the `.dmg` on macOS, of
  the installers, the folder of the app and the Start menu on Windows.
- `identifier`: the one name of the app among all apps, a domain written backwards (`io.github.bug7a` is
  `bug7a.github.io`). Only letters, digits, `-` and `.`. The systems know the app by it, and the folders where the app
  keeps its data are named after it ([7. The window and the app](07-the-window-and-the-app.md)).
- `build.frontendDist`: the folder of the page, from `src-tauri/`: `../ui`.
- `app.withGlobalTauri`: the page gets `window.__TAURI__`, so it reaches Tauri with no npm package and no `import`.
- `app.windows`: the window the app opens at the start: its title, its size and its smallest size. No
  `"theme"`: the window follows the system, or the theme a person chose. `"create": false`: Tauri does not make it by
  itself, `src/theme.rs` does, in the color of the page. Chapter 7 has the other fields.
- `app.security.csp`: the security policy of the page: where scripts, styles, pictures, fonts and calls may come from
  ([8. Security](08-security.md)).
- `bundle`: what `cargo tauri build` makes. `"targets": "all"` makes every installer of the system it runs on (the
  `.app` and a `.dmg` on macOS; a `-setup.exe` and an `.msi` on Windows; a `.deb`, an `.rpm` and an `.AppImage` on
  Linux). The texts (`publisher`, `copyright`, `license`, `homepage`, `category`, `shortDescription`) are written
  into the installers. `"signingIdentity": "-"` signs the macOS app without a certificate, and `icon` names the
  icon files the installers use ([10. Building and releasing](10-building-and-releasing.md)); the first PNG of the
  list is also the icon of the window on Linux.
- There is no `version`: Tauri takes the version of `Cargo.toml`, so it is written in one place.

## Cargo.toml

The Rust package of the app, in `src-tauri/`:

```toml
[package]
name = "tauri-starter"
version = "0.1.0"
description = "A desktop app: a Rust side and a basic.js interface"
authors = ["Bugra Ozden"]
license = "Apache-2.0"
edition = "2021"
# The oldest Rust that builds Tauri 2 of Cargo.lock: an older one says so, and "rustup update" brings a new one
rust-version = "1.90"

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
serde = { version = "1", features = ["derive"] }
# The folder dialog of the system (the "Open..." button): added with "cargo tauri add dialog"
tauri-plugin-dialog = "2"
serde_json = { version = "1", optional = true }

[features]
# cargo run --features window-check: the page is played in its real window (src/check.rs, checks/window-check.js)
window-check = ["dep:serde_json"]

# A small app (the "App Size" guide of Tauri): the release build takes longer, the app is a few MB.
[profile.release]
codegen-units = 1
lto = true
opt-level = "s"
panic = "abort"
strip = true

# The crates without debug information in a dev build (cargo run, cargo test, the window check): target/ is GBs
# smaller and links faster. "*" is every crate that is not this package: the code of the app keeps its information,
# so a panic still shows its line.
[profile.dev.package."*"]
debug = false
```

- `[package]`: `name` is the name of the program file (`tauri-starter`; `tauri-starter.exe` on Windows). `version` is
  the version of the app: the only place it is written. `edition` is the edition of the rules of the Rust language
  the code follows; `rust-version` is the oldest Rust that builds it.
- `[build-dependencies]`: the crate that `build.rs` uses.
- `[dependencies]`: the crates of the app. `tauri`; `serde`, which turns a `struct` of Rust into the JSON the page
  gets; `tauri-plugin-dialog`, which `cargo tauri add dialog` wrote; `serde_json`, which only the window check uses.
  `"2"` means any version 2.x of the crate, never a 3; `Cargo.lock` keeps the exact one.
- `[features]`: `window-check` is off unless a command asks for it (`--features window-check`). With it, the program
  also has `src/check.rs` and `serde_json`; the app you build has neither
  ([9. Tests and checks](09-tests-and-checks.md)).
- `[profile.release]`: the settings of `cargo tauri build`, for a small program. `opt-level = "s"` makes the code
  small rather than fast; `lto` and `codegen-units = 1` let the compiler look at all the code at once; a `panic` (a
  stop of the program on an error it can not go on from) ends the app at once; `strip` leaves out the names used by
  debuggers. The price is time: a clean `cargo tauri build` took 2 min 7 s on an Apple Silicon Mac (2026-11-20), and
  the app is 3.6 MB.
- `[profile.dev.package."*"]`: the crates of others (Tauri and the crates it brings) are built without debug
  information in a dev build (`cargo run`, `cargo test`, the window check): `target/` is GBs smaller and the program
  links faster ([11. Troubleshooting](11-troubleshooting.md#the-disk)). The code of your app keeps its information,
  so a panic still names the line of your code.

## The other files of src-tauri/

- `build.rs` runs before the app is compiled. `tauri_build::build()` reads `tauri.conf.json` and `capabilities/`,
  stops the build when they have a mistake, and writes `gen/schemas/` (the `$schema` of
  `capabilities/default.json` points there, so the editor knows the names of the permissions).
- `capabilities/default.json`: what the page of the window `main` may use. `core:default` is the core of Tauri,
  `dialog:allow-open` the folder dialog of the plugin (`cargo tauri add dialog` wrote `dialog:default`, which also
  allows the save dialog and the messages; the page opens only folders). The commands of `src/` need no line here; a
  plugin needs its own ([6. Plugins](06-plugins.md), [8. Security](08-security.md)).
- `Cargo.lock`: the exact version of every crate, written by `cargo`. It is in git, so every computer and every
  workflow builds the app with the same crates. `cargo update` takes newer ones.
- `target/` (the compiled crates and the app, some GB) and `gen/` (written by `build.rs`) are not in git.
  `cargo clean` in `src-tauri/` deletes `target/`; the next build compiles everything again.
- `app-icon.svg` is the drawing of the icon, and `icons/` holds the files that `examples/make-icons.rs` makes from it.

## Make it your own

1. **The name.** In `src-tauri/tauri.conf.json`: `productName` and the `title` of the window. In
   `src-tauri/Cargo.toml`: `name` (small letters and `-`, Ex: `my-notes`; `cargo` writes the new name into
   `Cargo.lock` by itself). In `ui/index.html`: the `<title>` of the page.
2. **The identifier.** A domain of yours written backwards, and the name of the app (Ex: `com.yourname.notes`, or
   `io.github.yourname.notes` for a GitHub name). Choose it, and the name, before the first release: the systems
   remember an app by them.
3. **The version** in `src-tauri/Cargo.toml` (`version = "0.1.0"`). The release workflow wants a tag of the same
   version ([10. Building and releasing](10-building-and-releasing.md)).
4. **The icon.** Draw over `src-tauri/app-icon.svg`: a square with round corners that goes from edge to edge. Then, in
   `src-tauri/`, `cargo run --example make-icons` writes the five files of `src-tauri/icons/`
   (`cargo run --example make-icons -- my-icon.png`: another drawing, an SVG or a PNG of 1024 px). WHY not
   `cargo tauri icon` alone: it makes every file from the same picture, and the systems want two. macOS wants room
   around the square (100 px of 1024 at each side); Windows and Linux draw the picture as it is, so with that room the
   icon is a fifth smaller than the ones beside it. The tool adds the room only to the icon of macOS.
5. **The texts of the installers:** `publisher`, `copyright`, `license`, `homepage`, `category` and
   `shortDescription` in `bundle`; `description` and `authors` in `Cargo.toml`.
6. **The files of the template itself:** its `README.md` (write your own), `images/`, `handbook/` (keep it if it
   helps you) and `docs/`. Keep `AGENTS.md` and change it with your app: your AI assistant reads it (chapter 9).

## The license

The template is under the Apache License 2.0: you may use it for any app, open or closed, free or sold. When you give
your app or its code to other people, the license asks for these (its text in `LICENSE` is the rule; this is a short
reading of it):

- A copy of `LICENSE`, and the text of `NOTICE`, go with it (Ex: in the files of the download, or in an About window).
  You may add your own lines to `NOTICE`; keep its lines.
- A file that came from the template keeps its copyright and license lines. A file you changed says that you changed
  it (Ex: a line of yours under them).
- Your own new files take your own header, and your own license if you want another one.
- `ui/basic/` is a copy of basic.js with its own `LICENSE`, and the font in it has its own license: they stay with the
  files.

## Taking an example out

**Sizes** (the events of Rust):

1. Delete `ui/sizes.js`, and its `<script>` line in `ui/index.html`.
2. Delete `src-tauri/src/sizes.rs`. In `src-tauri/src/main.rs`, delete `mod sizes;`, the `.manage(...)` line with its
   comment, and the two `sizes::` commands of `generate_handler!`. Run `cargo fmt` in `src-tauri/`: the list of one
   command is written on one line.
3. In `ui/app.js`: delete `Sizes.createButton();` (`createTopBar()`), `Sizes.listen();` (`start()`), `Sizes.stop();`
   (`showFolder()`; in `ui/theme.js`: `Theme.drawAgain()`) and the function `setRowSize()`. In `toRow()`, a folder has
   no size any more:

   ```js
           size: entry.isFolder ? NO_SIZE : entry.size,
   ```

4. In `ui/backend.js`: delete `Backend.measureFolder`, `Backend.stopMeasure` and the sample measure
   (`SAMPLE_MEASURE_STEP`, `SAMPLE_FILE_SIZE`, `sampleMeasure`, `measureSampleFolders`, `stopSampleMeasure`,
   `endSampleMeasure`). Keep `Backend.listen`, `Backend.sampleListeners` and `Backend.emitSample`: your own events
   use them ([5. Events and state](05-events-and-state.md)).
5. In `checks/window-check.js`: delete the block `// THE SECOND EXAMPLE: Rust sends events`.

**Open...** (the dialog plugin):

1. In the root of the project, `cargo tauri remove dialog` takes out two of the three places that
   `cargo tauri add dialog` wrote: the lines of `Cargo.toml` and the permission of the plugin in
   `capabilities/default.json` (tried: it took out `"dialog:allow-open"`).
   The third one is yours: delete `.plugin(tauri_plugin_dialog::init())` and its comments in `src-tauri/src/main.rs`.
2. In `ui/app.js`: the `Open...` button of `createTopBar()`, the function `chooseFolder()`, and `o: chooseFolder` in
   `KEY_ACTIONS`.
3. In `ui/backend.js`: `Backend.chooseFolder` and `Backend.SAMPLE_CHOSEN_FOLDER`.
4. In `checks/window-check.js`: the block `// THE THIRD EXAMPLE: a plugin of Tauri`.

Then, in `src-tauri/`, `cargo test` and the window check tell what is left
([9. Tests and checks](09-tests-and-checks.md)). Both print fewer lines then: the tests of `sizes.rs` and the steps of
the two examples are gone.

## Next

[3. The page](03-the-page.md): the page is an ordinary basic.js page; what it is made of, and a button, a text and a
message of your own.
