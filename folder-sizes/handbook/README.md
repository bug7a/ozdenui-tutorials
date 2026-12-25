# Tauri Starter — The Handbook

Make a desktop app of your own from Tauri Starter, step by step. The window of the app is a page written with
basic.js in plain JavaScript; the work that a page can not do is written in Rust; Tauri 2 joins the two. The handbook
starts from the template as it is (a small file browser), changes it chapter by chapter and ends with the installers
of your app on GitHub. It is written for people who know some JavaScript and have not written Rust or used Tauri.

*Türkçe: [Tauri Starter — El Kitabı](turkce/README.md)*

A command in Rust (`src-tauri/src/main.rs`; its name also goes into `tauri::generate_handler![...]` there):

```rust
#[tauri::command]
fn greet(name: String) -> String {
    format!("Hello, {name}! This answer comes from Rust.")
}
```

The page calls it from `ui/backend.js`, and shows the answer (Ex: in `start()` of `ui/app.js`):

```js
Backend.greet = function (name) {
    if (!Backend.isInApp()) return Promise.resolve("Hello, " + name + "! (a sample answer)");
    return window.__TAURI__.core.invoke("greet", { name: name });
};

Backend.greet("Ada").then(function (text) {
    Toast.info(text);
});
```

## The chapters

| | Chapter | You learn |
|---|---|---|
| 1 | [Getting started](01-getting-started.md) | Rust, the Tauri CLI, your copy, a first change on each side |
| 2 | [The project](02-the-project.md) | every file, how the app starts, the settings, making it your own |
| 3 | [The page](03-the-page.md) | basic.js in the window, the components, a button and a message of yours |
| 4 | [Commands](04-commands.md) | the page asks, Rust answers: `invoke`, a new command and its test |
| 5 | [Events and state](05-events-and-state.md) | Rust tells the page how a long job goes; state kept by Tauri |
| 6 | [Plugins](06-plugins.md) | a feature of Tauri with no Rust to write; permissions |
| 7 | [The window and the app](07-the-window-and-the-app.md) | the window from the page, more windows, a menu |
| 8 | [Security](08-security.md) | the security policy, the capabilities, commands that guard themselves |
| 9 | [Tests and checks](09-tests-and-checks.md) | `cargo test`, the window check, an AI assistant |
| 10 | [Building and releasing](10-building-and-releasing.md) | `cargo tauri build`, the version, a release, signing |
| 11 | [Troubleshooting](11-troubleshooting.md) | what you see, why, and what to do |

Read 1 to 6 in order: they are the whole idea (the project, the page and the three ways the page and Rust work
together). Open 7 to 11 when you need them.

## How to read it

- A command is run in the root of the project (the folder that holds `ui/` and `src-tauri/`), unless the chapter says
  `src-tauri/`.
- Every sample is whole and was tried with the template as it is (Tauri Starter v0.1.0, Tauri 2). A sample that
  changes a file of the template names the file and the place.
- Measured numbers carry their date and the computer they were measured on.
- `Ex:` gives an example. A name in `code` is a name of the code, a file or a command.
- The Rust a chapter shows is explained where it is first seen, no more than the chapter needs.
- The objects of the page (`Box`, `Label`, the groups, the events) are taught by the handbook of basic.js:
  https://bug7a.github.io/basic.js-handbook/. Chapter 3 gives what the template uses.

## In one minute

**1. The page asks, Rust answers** (a command: chapter 4). Rust, in `src-tauri/src/files.rs`:

```rust
#[tauri::command(async)]
pub fn list_folder(
    app: tauri::AppHandle,
    path: String,
    show_hidden: bool,
) -> Result<Folder, String> {
    // reads the folder: Ok(a Folder) or Err(a text)
}
```

The page, in `ui/backend.js` (`show_hidden` in Rust is `showHidden` in JavaScript; an `Err` of Rust is the error of the
promise):

```js
Backend.listFolder = function (path, showHidden) {
    if (!Backend.isInApp()) return Backend.listSampleFolder(path, showHidden);
    return window.__TAURI__.core.invoke("list_folder", { path: path, showHidden: showHidden });
};
```

**2. Rust tells the page how a job goes** (events: chapter 5). A thread of Rust sends, in `src-tauri/src/sizes.rs`:

```rust
let _ = app.emit("measure-folder", folder_size);
```

The page listens once, when it starts (`ui/sizes.js`):

```js
Backend.listen("measure-folder", Sizes.showFolderSize);
```

**3. A plugin of Tauri** (chapter 6). `cargo tauri add dialog` added the folder dialog of the system; the page calls
it with no Rust of its own (`ui/backend.js`):

```js
Backend.chooseFolder = function (startPath) {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_CHOSEN_FOLDER);
    return window.__TAURI__.dialog.open({ directory: true, defaultPath: startPath });
};
```

`window.__TAURI__` is there because of `"withGlobalTauri": true` in `src-tauri/tauri.conf.json`: the page has no npm
package to import. `ui/backend.js` is the only file of the page that uses it.

## Other documents

- The `README.md` of the template: the short version (what you need, run, build, the files, the tests).
- `AGENTS.md`: the rules for an AI assistant that changes the app (chapter 9). An assistant that can not read the
  files reads the same text on the site: https://bug7a.github.io/ozdenui-tauri-template/llms.txt
- The site of the template: https://bug7a.github.io/ozdenui-tauri-template/ and this handbook as a web page:
  https://bug7a.github.io/ozdenui-tauri-template/handbook/index.htm
- Tauri: https://tauri.app/ (its prerequisites: https://tauri.app/start/prerequisites/, its plugins:
  https://tauri.app/plugin/, security: https://tauri.app/security/, distributing an app: https://tauri.app/distribute/).
  Tauri Starter is a community template: it is not an official project of Tauri.
- basic.js: https://bug7a.github.io/basic.js/ and its handbook https://bug7a.github.io/basic.js-handbook/. The
  components: https://bug7a.github.io/js-components/ (their sources: https://github.com/bug7a/js-components, the folder
  `comp/`).
