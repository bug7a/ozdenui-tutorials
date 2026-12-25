# Tauri Starter: rules for an AI assistant

This project is a desktop app made with **Tauri 2**: the window is a page written with **basic.js** (plain
JavaScript, no npm, no build step for the page), and the work is done in **Rust**. Do not guess from React, Vue,
Vite or a web framework: there is no `package.json`, no bundler, no HTML markup to write and no CSS file. The page
reaches Tauri through `window.__TAURI__` (`withGlobalTauri: true`), not through `import`.

## Where the truth is

- **The code of this project.** Read the file you change, and the one on the other side of the call: a page function
  of `ui/backend.js` and its command in `src-tauri/src/`.
- **basic.js** (the objects, the groups, the events): https://bug7a.github.io/basic.js/ and its handbook
  https://bug7a.github.io/basic.js-handbook/. The library is `ui/basic/basic.min.js`; its version
  is `basic.version` (in the file: `version:"..."`). The rules in short: `_basic/docs/basic-js-core.md` and
  `_basic/docs/basic-js-code-rules.md`.
- **The components:** the whole kit is in `_basic/` (outside `ui/`, so it is not in the app): every component by its
  need in `_basic/docs/component-index.md`, its params in `_basic/docs/api/<name>.md`, its example in
  `_basic/examples/`. Look there before you draw a control by hand; never invent a param. The page has copies of
  seven of them (`ui/comp/components.min.js`; their params are in `ui/comp/API.md` too); "The page" says how another
  one comes in. No `_basic/` here (a project made on GitHub): `npx create-basicjs@latest update` brings it.
- **The handbook of this template** (11 chapters): `handbook/` here, or
  https://bug7a.github.io/ozdenui-tauri-template/handbook/
- **Tauri:** https://tauri.app/ (only version 2: the code of Tauri 1 does not work here).

## The files

THIS APP: **Small Copies**. Photos or a folder dropped on the window get small copies in a new folder beside the
folder of the photos, for a target the person picks (an email, a web page, a big screen: TARGETS of `ui/app.js` holds
the size, the quality and the reason shown). The photos of the user are only read: every write of `copies.rs` is
inside the new folder (made with `create_dir`, never over a file), and the window check compares every original
file before and after.

```text
ui/index.html            the page: the scripts in order (basic.js, the components, backend.js, app.js, copies.js,
                         theme.js)
ui/backend.js            the ONLY file that calls Rust; each function has a sample answer for a browser (a sample job)
ui/app.js                the page (start() runs first): the target cards, the "why" panel, the drop area, the table
ui/copies.js             the job: the events of copies.rs fill the rows of the table; Stop
ui/compare.js            a finished row clicked: yours and its copy in the same place, a line to drag, Close up
ui/samples/              the sample photos of a browser and samples.js (made by examples/make-samples.rs: do not
                         edit them, run it again)
src-tauri/examples/      blind-test.rs (a blind test of the quality from photos/), make-samples.rs: both make their
                         copies with src/copies.rs itself (#[path]), so they show what the app makes
ui/theme.js              the button of the light and the dark look; it draws the page again when the look changes
                         (it waits while a job runs; the table of the last job comes back)
src-tauri/src/copies.rs  the job: plan (which photos, where), the copies in a few threads, the events; show_folder;
                         compare_picture (only the photos of the jobs of the app, as bytes)
ui/basic/, ui/comp/      the library and the components of the page (copies: do not edit them)
_basic/                  the whole kit: every component, their docs and examples, tools/check.js (do not edit it)
src-tauri/src/main.rs    the plugins, the state, the list of the commands (generate_handler!)
src-tauri/src/theme.rs   opens the window in the color of the page (PAGE_COLOR of ui/app.js), keeps a chosen theme
src-tauri/app-icon.svg   the icon, drawn from edge to edge; examples/make-icons.rs makes the files of icons/ from it
src-tauri/tauri.conf.json      the window, the security policy (CSP), the bundle
src-tauri/capabilities/default.json   what the page may use: "core:default" and the permission of each plugin
src-tauri/tests/project.rs     the tests that read the page and the Rust side together
checks/window-check.js   the page played in its real window (src-tauri/src/check.rs runs it)
checks/mouse-check.js    the compare view used with a real mouse in Chrome (DevTools input, the hit test of a hand):
                         node --experimental-websocket checks/mouse-check.js. Run it after a change of compare.js.
                         WHY: basic.css gives every box pointer-events: none; an event sent by code (dispatchEvent)
                         reaches a box the mouse can not, and the drag once passed the window check while it did not work
```

## The three patterns

**1. A command: the page asks, Rust answers.** Write the function in `src-tauri/src/`, add it to
`generate_handler!` in `main.rs`, then one function in `ui/backend.js`:

```rust
#[tauri::command]
pub fn read_note(path: String) -> Result<String, String> {
    std::fs::read_to_string(&path).map_err(|error| format!("{path}: {error}"))
}
```

```js
Backend.readNote = function (path) {
    if (!Backend.isInApp()) return Promise.resolve("A sample note");
    return window.__TAURI__.core.invoke("read_note", { path: path });
};
```

- The arguments are an object whose keys are the names of the Rust arguments in camelCase (`show_hidden` is
  `showHidden`). The answer is a promise; an `Err` of Rust rejects it with its text.
- A command that may take time is `#[tauri::command(async)]`, so the window does not wait for it.
- A struct sent to the page derives `Serialize`, with `#[serde(rename_all = "camelCase")]` for names of two words.

**2. Events: a long job tells the page how it goes.** The command starts a thread and answers at once; the thread
sends `app.emit("name", payload)`; the page listens once, at the start: `Backend.listen("name", handler)`. Shared
state is a struct given to `.manage()` in `main.rs` and taken by a command as `State<MyState>`. Give every job a
number from the page and send it back in every event, so the page drops the events of an old job (`sizes.rs`).

**3. A plugin of Tauri.** In the project: `cargo tauri add <name>` (Ex: `cargo tauri add dialog`). It writes the line of
`Cargo.toml`, the `.plugin(...)` line of `main.rs` and the permission in `capabilities/default.json` itself. The page
calls it through `window.__TAURI__.<name>` in a function of `ui/backend.js` (`Backend.chooseFolder`). A plugin call
without its permission fails in the app with "... not allowed" (a debug build also names the permissions that allow
it).

## The page (basic.js)

- `start()` runs when the page is ready; the global `page` is the window. Objects are made in code:
  `Box`, `Label`, `Button`, `Input`, `Icon`, with the params object last: `Label({ text: "Hi", fontSize: 16 })`.
- `HGroup` / `VGroup` ... `endGroup()` and `startBox()` ... `endBox()`: the objects made between them go inside.
  Every start needs its end. A group is 100% x 100% by default: inside another group give it `hug: 1` or a size.
- **In a plain Box every object needs its place:** `left: 0, top: 0`. Without it the object is made outside the box and
  nobody sees it, also a component. A group places its objects itself.
- Bold text is `bold: 1`. A prop basic.js does not know (`fontWeight: "bold"`) changes nothing and gives no error.
- **Only a Box or a group holds objects**: never put an object into a `Label` or a button.
- **`text` is HTML.** A name of a file, a text typed by the user or anything that comes from Rust goes in with
  `plainText` (`lblName.plainText = entry.name`). The window check opens a folder whose name is an HTML tag to prove it.
- After an object is made, change it with its properties (`label.text = ...`) or the `set...()` functions of a
  component (`button.setLabelText("Stop")`).
- Events: `obj.on("click", fn)`, a component's `onClick` / `onChange` / `onSelect` param, `page.onResize(fn)`.
- Colors and sizes are named constants at the top of the file (`PAGE_COLOR`, `ROW_HEIGHT`).
- **Two looks:** every color has a light and a dark value (`IS_DARK ? ... : ...`, at the top of `ui/app.js`), and every
  component gets its package: `styleName: STYLE_NAME`, a `SmartButton` `BUTTON_STYLE_NAME`, a tone ends with "Dark" on
  the dark page (`cyanDark`). Look at both before you say it is done. When the look changes, the page loads again
  (`Theme.drawAgain()` of `ui/theme.js`): what it must not lose (a text that is not saved) is kept there.
- **The window opens in the color of the page**, before the page is drawn: a new `PAGE_COLOR` goes into
  `src-tauri/src/theme.rs` too (`cargo test` compares them), else the window flashes at every start. The chosen theme
  goes through `Backend.setTheme()`, never only into `localStorage`: Rust can not read that before the window is there
  (handbook chapter 7, "Light and dark": also an app with one look).
- The components in `ui/comp/components.min.js`: `SmartButton`, `Breadcrumbs`, `CheckBox`, `SearchInput`,
  `ContextMenu`, `SmartTable`, `Toast`. Another component: copy its file from `_basic/comp/` into `ui/comp/` and add
  its `<script>` after `components.min.js` in `ui/index.html`.
  - The files on the line "needs" of its `_basic/docs/api/<name>.md` come too, loaded before it (`text-field.js`, then
    `password-field.js`), and a folder with its name (`_basic/comp/<name>/`). Without them: "TextField is not defined".
  - A component needs a basic.js at least as new as the one it was written for. After an update of `_basic/` copy
    `basic.min.js`, `basic.min.css` and `scroll-bar.min.js` from `_basic/basic/` into `ui/basic/` in the same job.
- `page` never scrolls: content taller than the window goes into a box with `scrollY: 1`, or a table.

## Mistakes to avoid

1. A command written in Rust but not added to `generate_handler!`, or called from the page with another name:
   `cargo test` (the project tests) names it. Arguments in snake_case from the page (`show_hidden`) fail only when
   the call runs: the window check shows it.
2. Calling `window.__TAURI__` outside `ui/backend.js`: the page then breaks in a browser, and the sample answers of
   `Backend` are lost.
3. A text from Rust or from the user written with `text` (HTML) instead of `plainText`.
4. A slow job in a command that is not `async` and not in a thread: the window stops.
5. Loosening the security policy (`csp` of `tauri.conf.json`: a script from the web, `'unsafe-eval'`,
   `'unsafe-inline'` for scripts) or giving the page wide permissions to make an error go away. Find the one
   permission it needs.
6. A `<script>` with code or with a web address in `ui/index.html`: the security policy lets it run (Tauri adds
   its hash or a nonce when it builds the app), so `cargo test` stops it. Code goes into a `.js` file of `ui/`; a
   library from the web is saved into `ui/` and loaded from there.
7. Code of Tauri 1 (`allowlist`, `@tauri-apps/api/tauri`, `tauri::api::...`): it does not exist in Tauri 2.
8. An `npm install` or a bundler for the page: the page has none; the files of `ui/` are served as they are.
9. Saying the app works without running the checks below.
10. The store of passwords (`keyring`) called right in an async command: on Linux it panics there and the command
    never answers. Call it in a thread of its own (`std::thread::spawn`; handbook chapter 11, "Commands").
11. A second `.setup(...)` in `main.rs`: the builder keeps only the last one, and the window is opened in the one that
    is there. Add your lines to it (`cargo test` finds a second one).
12. `cargo tauri icon` for the icon of the app: it gives every system the same picture, and only macOS wants room
    around it. Run `cargo run --example make-icons` in `src-tauri/`.
13. A program started from Rust (`std::process::Command`) without `creation_flags(0x0800_0000)` (CREATE_NO_WINDOW,
    `std::os::windows::process::CommandExt`, under `#[cfg(windows)]`): on Windows a console window opens with it.
14. A new name in the window only. An app gets its name at the start, everywhere at once: `productName`, `title` and
    `identifier` in `tauri.conf.json`, `name` in `Cargo.toml` (the file of the program: people see `tauri-starter.exe`
    in the installed folder), the `<title>` of `ui/index.html`, the first lines of `README.md`.
15. Work that can be lost, guarded only by the close of the window: Quit of macOS (Cmd + Q) ends the app without it.
    What asks there: handbook chapter 7, "Before the window closes". The window is not the only way out: another
    folder or file that is opened, a file that another program changed, a page that is drawn again.

## Running and checking

All in `src-tauri/` (`cargo tauri dev` and `cargo tauri build` in the root of the project):

```sh
cargo fmt --check                                            # the code is formatted (cargo fmt writes it)
cargo clippy --all-targets --features window-check -- -D warnings
cargo test                                                   # the Rust tests and the project tests
cargo run --features window-check                            # the page in its real window: PASS / FAIL lines
```

- The window check opens the real window for a few seconds, plays the page, prints a line for every step and closes
  the app; the last line is `WINDOW CHECK: ALL PASS` and the exit code is 0. A new feature gets a step in
  `checks/window-check.js`: `await WindowCheck.until(() => ..., "what it waits for")`, then
  `WindowCheck.expect(isTrue, "what it saw")`. A step must not open a dialog of the system: it waits for a person.
- `cargo tauri dev` opens the app and keeps it open: a person closes it. An assistant that can not see the window
  runs the window check instead.
- **Look at the page after every change of it:** `node _basic/tools/check.js` in the root of the project opens it in
  Chrome with the sample answers of `Backend`, at the smallest and the first size of the window (`tauri.conf.json`),
  lists errors, missing files and cut texts, and writes pictures to `.check/`: look at them, once with `--light` and
  once with `--dark`. A state of the page (a panel that opens) gets its own pictures:
  `window.checkViews = { settings: function () { ... } };`. The picture is taken six seconds of the page later: a view of
  a job that still runs stops the sample in its middle, else the picture shows its end. It is not a test of the Rust
  side. To use the page in a browser: `node _basic/tools/serve.js`.
- The GitHub workflows: `.github/workflows/tests.yml` runs the four checks above on Linux, macOS and Windows at every
  push; `build.yml` makes a draft release from a tag that is the version of `src-tauri/Cargo.toml` (`v0.1.0`);
  `try-deb.yml` (by hand) installs the `.deb` of a release on a clean Ubuntu and starts it, before it is published.
