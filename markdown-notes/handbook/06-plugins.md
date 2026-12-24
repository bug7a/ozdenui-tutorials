# 6. Plugins

*Türkçe: [6. Eklentiler](turkce/06-plugins.md)*

A plugin is a feature of Tauri that is written already: Rust code with a JavaScript side for the page. This chapter
reads how the dialog plugin of the template was added and what it can do, adds a second plugin (the app remembers the
last folder and "Hidden files" between two runs), and lists the official plugins.

## What a plugin is

- A crate named `tauri-plugin-<name>`: its Rust code, its permissions and a JavaScript file.
- With `"withGlobalTauri": true`, the JavaScript of every plugin crate in `Cargo.toml` is in the page as
  `window.__TAURI__.<name>`, the name in camelCase (`clipboard-manager` is `clipboardManager`). No npm package.
- `Object.keys(window.__TAURI__)` lists only the 12 parts of Tauri itself (`core`, `event`, `window`...), not the
  plugins, but `window.__TAURI__.dialog.open` is there (tried): test a plugin by its name, not by the list.
- The list of the plugins and their documents: https://tauri.app/plugin/

## cargo tauri add: the three places

`cargo tauri add dialog`, in the root of the project, wrote three lines. `src-tauri/Cargo.toml`, the crate:

```toml
tauri-plugin-dialog = "2"
```

`src-tauri/src/main.rs`, the plugin in the app (its Rust side starts with the app):

```rust
        .plugin(tauri_plugin_dialog::init())
```

`src-tauri/capabilities/default.json`, the permission (what the page may call). The command wrote
`"dialog:default"`; the template then made it narrower, to the one dialog its page opens:

```json
  "permissions": ["core:default", "dialog:allow-open"]
```

- Tried with `cargo tauri add store` (2026-11-27, tauri-cli 2.12.4): the same three places. It put the `.plugin(...)`
  line at the top of the builder, ran `cargo fmt`, and wrote `capabilities/default.json` again with one value a line.
  It also runs in `src-tauri/`.
- A plugin made only for desktops (`window-state`, `updater`, `global-shortcut`, `autostart`) goes under
  `[target.'cfg(not(any(target_os = "android", target_os = "ios")))'.dependencies]`, and its permission into a new
  `capabilities/desktop.json` (tried).

Each place that is missing has its own error (tried on macOS with the store plugin, and with `opener` for a crate that
is not added; the `TypeError` is worded by the web view of the system):

```text
no crate             TypeError: undefined is not an object (evaluating 'window.__TAURI__.opener.openPath')
no .plugin(...)      plugin store not found
no permission        store.load not allowed. Permissions associated with this command: store:allow-load, store:default
```

The message of a missing permission names the permissions that allow the call: add one of them.

## The dialogs from the page

The dialog plugin has five functions (`tauri-plugin-dialog` 2.8.4: its JavaScript file and its Rust code):

| Function | The answer |
|---|---|
| `open(options)` | a path, a list of paths (with `multiple: true`), or `null` |
| `save(options)` | a path, or `null` |
| `message(text, options)` | `"Ok"` (or the text of `okLabel`) |
| `ask(text, options)` | `true` for Yes, `false` for No |
| `confirm(text, options)` | `true` for Ok, `false` for Cancel |

- The options of `open`: `title`, `defaultPath`, `directory`, `multiple`, `filters`, `recursive`,
  `canCreateDirectories`; of `save`: `title`, `defaultPath`, `filters`, `canCreateDirectories`. `filters` is a list
  of `{ name, extensions }`.
- The options of `message`, `ask` and `confirm`: `title`, `kind` (`"info"`, `"warning"` or `"error"`), `okLabel`,
  and `cancelLabel` for the two that have two buttons. `null` is the answer of Cancel.

Four of them as functions of `ui/backend.js`, each with its sample answer:

```js
// Text files to open. The answer: a list of paths, or null when the dialog is closed with Cancel.
Backend.chooseTextFiles = function (startPath) {
    if (!Backend.isInApp()) return Promise.resolve([Backend.SAMPLE_HOME + "/notes.txt"]);
    return window.__TAURI__.dialog.open({
        defaultPath: startPath,
        multiple: true,
        filters: [{ name: "Text", extensions: ["txt", "md"] }],
    });
};

// Where to save a file. The answer: a path, or null. WHY no file: the dialog only asks, a command of yours writes.
Backend.chooseSavePath = function (fileName) {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_HOME + "/" + fileName);
    return window.__TAURI__.dialog.save({
        defaultPath: fileName,
        filters: [{ name: "CSV", extensions: ["csv"] }],
    });
};

// A question with Yes and No. The answer: true for Yes.
Backend.askYesNo = function (text, title) {
    if (!Backend.isInApp()) return Promise.resolve(true);
    return window.__TAURI__.dialog.ask(text, { title: title, kind: "warning" });
};

// A message with one button. The answer: "Ok".
Backend.showMessage = function (text, title) {
    if (!Backend.isInApp()) return Promise.resolve("Ok");
    return window.__TAURI__.dialog.message(text, { title: title, kind: "info" });
};
```

Ex: `Backend.askYesNo("The list is long. Measure it?", "Sizes").then(function (isYes) { if (isYes) Sizes.start(); })`.

- A dialog of the system waits for a person, so no check opens one: the five functions are in the page (tried), and
  the options and the answers above are read from the code of the plugin.
- **The permission.** `dialog:default`, the line `cargo tauri add dialog` writes, allows `allow-open`, `allow-save`
  and `allow-message`; `ask` and `confirm` are `message` in Rust (`dialog:allow-ask` and `dialog:allow-confirm` are
  old names of it, to go in Tauri 3). The template keeps only `"dialog:allow-open"`: its page only opens folders. The
  functions above need their own lines: `"dialog:allow-save"` for `save()`, `"dialog:allow-message"` for
  `message()`, `ask()` and `confirm()`. Without it the call is refused (tried with `ask()`):
  `dialog.message not allowed. Permissions associated with this command: dialog:allow-ask, dialog:allow-confirm,
  dialog:allow-message, dialog:default` ([8. Security](08-security.md)).
- **A scope** is the list of the paths (or addresses) that a permission allows. A path the user chose in `open` or
  `save` is added to the scope of the `fs` plugin when that plugin is in the app (with `recursive: true`, also the
  folders inside): the page may then read that file with `fs` (seen in the Rust code of the dialog plugin; not tried).
  The template reads with its own command, so it needs no `fs`.

## A second plugin: the store

The store plugin keeps values in a JSON file of the app. Here it keeps the last folder and "Hidden files".
(`opener`, "open with the app of the system", was the other choice: its `default` permission does not open files,
`openPath` needs `opener:allow-open-path` with a scope of paths.)

**1. Add it**, in the root of the project: `cargo tauri add store`. It writes `tauri-plugin-store = "2"`,
`.plugin(tauri_plugin_store::Builder::new().build())` and `"store:default"` (all the functions of the store).

**2. The calls**, in `ui/backend.js` (in a browser the settings go to the localStorage of the browser):

```js
// Settings kept between two runs, in a file of the store plugin (tauri-plugin-store).
// In a browser: the localStorage of the browser (basic.storage).
Backend.SETTINGS_FILE = "settings.json";
Backend.settingsStore = null; // a promise of the store, made at the first use

Backend.openSettings = function () {
    if (!Backend.settingsStore) Backend.settingsStore = window.__TAURI__.store.load(Backend.SETTINGS_FILE);
    return Backend.settingsStore;
};

// The value of a setting, or fallback when it was never saved
Backend.loadSetting = function (key, fallback) {
    if (!Backend.isInApp()) return Promise.resolve(basic.storage.loadOr(key, fallback));
    return Backend.openSettings()
        .then(function (store) { return store.get(key); })
        .then(function (value) { return (value === undefined) ? fallback : value; });
};

// The store writes its file by itself, a moment after a change
Backend.saveSetting = function (key, value) {
    if (!Backend.isInApp()) return Promise.resolve(basic.storage.save(key, value));
    return Backend.openSettings().then(function (store) { return store.set(key, value); });
};
```

**3. The page** (`ui/app.js`). `openFolder` gets a second argument, the function for its error, so the start can fall
back to the home folder: `const openFolder = function (path, onError = showError) {`, and in its `.catch`,
`if (isLatest()) onError(error);`. Then `start()` calls `openLastFolder();` in the place of
`openFolder(Theme.takeOpenFolder());`:

```js
// The folder and the "Hidden files" choice of the last run. A folder that is not there any more (a disk
// that was taken out): the home folder.
const openLastFolder = function () {
    const lastFolder = Backend.loadSetting("lastFolder", "");
    const lastShowHidden = Backend.loadSetting("showHidden", false);
    Promise.all([lastFolder, lastShowHidden])
        .then(function (values) {
            showHidden = values[1];
            chkHidden.setChecked(showHidden ? 1 : 0, 1);
            // (the first one: the folder that was open when the theme changed and the page was drawn again)
            openFolder(Theme.takeOpenFolder() || values[0], openHome);
        })
        .catch(function (error) {
            Toast.error(String(error), { titleText: "The settings could not be read" });
            openHome();
        });
};
```

`setChecked(..., 1)` changes the check box without its `onChange`. The two values are saved where they change: in
the `if (isNewFolder)` block of `showFolder()`, `Backend.saveSetting("lastFolder", folder.path);`, and in
`onHiddenChange()`, `Backend.saveSetting("showHidden", showHidden);` under its first line.

**4. The window check.** The app and the check now share the settings: a check that starts with "Hidden files" on
fails at "the hidden file is not listed". In `checks/window-check.js`, before `// THE FIRST EXAMPLE`:

```js
    // The settings of the store plugin (chapter 6 of the handbook): the check starts with Hidden files off, and it
    // puts the settings back at its end (they are the settings of the app on this computer)
    WindowCheck.kept.lastFolder = await Backend.loadSetting("lastFolder", "");
    WindowCheck.kept.showHidden = await Backend.loadSetting("showHidden", false);
    chkHidden.setChecked(0);
```

after the step "Hidden files: the hidden file is listed too" a step of the store:

```js
    const keptShowHidden = await Backend.loadSetting("showHidden", false);
    WindowCheck.expect(keptShowHidden === true, "the store plugin keeps the Hidden files choice");
```

and the two values back at the end of `WindowCheck.runInNewLook`, which looks at the page after the theme changed:

```js
    await Backend.saveSetting("lastFolder", kept.lastFolder);
    await Backend.saveSetting("showHidden", kept.showHidden);
```

Run `cargo tauri dev`, open a folder, tick "Hidden files", close the app and run it again: it opens there.

- The file is `settings.json` in the data folder of the app, named by the `identifier` of `tauri.conf.json`: on macOS
  `~/Library/Application Support/io.github.bug7a.tauri-starter/settings.json` (tried), with
  `{ "showHidden": false, "lastFolder": "/Users/me" }` in it.
- `get` of a key that was never set gives `undefined`; texts, numbers and lists come back as they went (tried).
  `load` of the same file again gives the same store.
- The store writes its file 100 ms after a change, and when the app ends (its Rust code); `store.save()` writes now.

## The official plugins

What the crates said on 2026-11-27 (after `cargo tauri add` in a copy of the template). Their pages at
https://tauri.app/plugin/ tell the rest.

| Plugin | For | `window.__TAURI__.` | Its `default` permission allows |
|---|---|---|---|
| `dialog` | the dialogs of the system | `dialog` | `open`, `save`, `message` (`ask`, `confirm`) |
| `fs` | files and folders | `fs` | to read (and make) the folders of the app; another path needs a scope |
| `store` | values in a file | `store` | every function |
| `opener` | a file or an address in its app | `opener` | web, mail and phone addresses; `revealItemInDir` |
| `notification` | notifications of the system | `notification` | every function |
| `clipboard-manager` | the clipboard | `clipboardManager` | nothing: add Ex: `clipboard-manager:allow-write-text` |
| `os` | the system, its version, the language | `os` | every function but `hostname` |
| `process` | end or start again the app | `process` | `exit`, `relaunch` |
| `shell` | run a program | `shell` | `open` of addresses (an old function: use `opener`) |
| `http` | requests made by Rust | `http` | `fetch`, but no address: each one is added as a scope |
| `window-state` | the size and the place of the windows | `windowState` | every function |
| `single-instance` | one copy of the app at a time | (none) | (no permission) |
| `updater` | updates of the app | `updater` | every function; it needs a `pubkey` and `endpoints` |
| `global-shortcut` | keys heard when the app is behind | `globalShortcut` | nothing: add the ones the page uses |
| `log` | logs in the terminal and a file | `log` | `log`: but the command did not add `log:default` |
| `autostart` | start the app at login | `autostart` | `enable`, `disable`, `isEnabled` |

- `window-state`, `updater`, `global-shortcut`, `autostart` and `single-instance` are for desktops (the `[target...]`
  part of `Cargo.toml`); `single-instance` is set up in Rust only. `cargo tauri add updater` also wrote a
  `plugins.updater` part into `tauri.conf.json` and said to set its `pubkey` and `endpoints` (chapter 10).
- `log` is the one plugin whose permission the command did not write: add `"log:default"` yourself.

## Taking a plugin out

`cargo tauri remove store` (tried) takes out the line of `Cargo.toml` and the permission, then says
`Now, you must manually remove the plugin from your Rust code.`: delete the `.plugin(...)` line, and the calls of the
page in `ui/backend.js`. `cargo test` tells what is left. The dialog of the template:
[2. The project](02-the-project.md).

## What the project test checks

`every_plugin_the_page_uses_is_added_and_has_its_permission` (`src-tauri/tests/project.rs`) looks for every
`window.__TAURI__.<name>` of `ui/*.js` that is not a part of Tauri itself, and wants its crate and a permission of it:

```text
the page uses window.__TAURI__.store, but capabilities/ gives no "store:..." permission
```

It looks for one permission of the plugin, not for the right one: a page that calls `store.load` with only
`"store:allow-get"` passes the test and fails in the window. The window check, or a try in the app, tells that.

## The usual mistakes

- **`... not allowed. Permissions associated with this command: ...`**: add one of the permissions it names, the
  narrowest that is enough; never a wide one to make the error go away.
- **`window.__TAURI__.<name>` is `undefined`**: the crate is not in `Cargo.toml` (`cargo tauri add <name>`), or
  `withGlobalTauri` is not `true`.
- **`plugin <name> not found`**: the `.plugin(...)` line is not in `main.rs`.
- A change of `capabilities/` is in the app after the next build (`build.rs` reads the folder).
  More: [11. Troubleshooting](11-troubleshooting.md).

## Next

[7. The window and the app](07-the-window-and-the-app.md): the window from the page and from Rust, more windows, a
menu, the folders of the app.
