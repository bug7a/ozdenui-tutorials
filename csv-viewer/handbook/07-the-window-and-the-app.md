# 7. The window and the app

*Türkçe: [7. Pencere ve uygulama](turkce/07-the-window-and-the-app.md)*

The window and what is around it: its settings, its changes from the page and the permission each one needs, a
question before it closes, a second window, the menu, the folders of the app, light and dark. Every sample was
compiled and run in a copy of the template on macOS (Apple Silicon, 2026-11-27).

## The window in tauri.conf.json

The template opens one window, written in `app.windows` of `src-tauri/tauri.conf.json`:

```json
{
  "create": false,
  "title": "Tauri Starter",
  "width": 960,
  "height": 640,
  "minWidth": 820,
  "minHeight": 420
}
```

The fields used most (the default is the value when the field is not written):

| Field | Default | What it does |
|---|---|---|
| `title` | `"Tauri App"` | the text of the title bar |
| `width`, `height` | 800, 600 | the size at the start, in the px of the page |
| `minWidth`, `minHeight`, `maxWidth`, `maxHeight` | none | the smallest and the largest size |
| `resizable` | `true` | the window can be made bigger and smaller |
| `center` | `false` | `true`: in the middle of the screen at the start |
| `maximized`, `fullscreen` | `false` | as large as the screen allows / the whole screen |
| `decorations` | `true` | `false`: no title bar and no border of the system |
| `theme` | the system | `"Light"` or `"Dark"` (below) |
| `label` | `"main"` | the name of the window for the code and for the capabilities |
| `create` | `true` | `false`: Tauri does not make the window, the app does (here `src-tauri/src/theme.rs`) |

- Tried: `"center": true` opened the window in the middle of the part of the screen under the menu bar of macOS.
- The file is compiled into the app: a change is seen when the app is compiled again.
- Every field: https://tauri.app/reference/config/ (the part `WindowConfig`).

## The window from the page

`window.__TAURI__.window.getCurrentWindow()` is the window of the page. `core:default` in
`src-tauri/capabilities/default.json` allows the questions, not the changes: each change needs a line of its own.

| In the page | What it does | Its line in `permissions` |
|---|---|---|
| `title()`, `innerSize()`, `scaleFactor()`, `isMaximized()`, `theme()` | questions | none (`core:default`) |
| `setTitle("Notes")` | the title | `"core:window:allow-set-title"` |
| `setSize(new window.__TAURI__.dpi.LogicalSize(900, 600))` | the size | `"core:window:allow-set-size"` |
| `minimize()` | into the Dock or the task bar | `"core:window:allow-minimize"` |
| `setTheme("light")` | the theme | `"core:window:allow-set-theme"` |
| `close()` | asks the window to close, as its close button does | `"core:window:allow-close"` |
| `destroy()` | closes it at once, with no question | `"core:window:allow-destroy"` |

Without its line the promise is rejected with a text that names the line. In a debug build (`cargo tauri dev`, the
window check), then in the built app (tried with a release build):

```text
window.set_title not allowed. Permissions associated with this command: core:window:allow-set-title
Command plugin:window|minimize not allowed by ACL
```

- `innerSize()` gives pixels of the screen: 1920 x 1280 for the window of 960 x 640 on a Retina screen, where
  `scaleFactor()` is 2.
- `document.title` (`page.title` of basic.js) does not change the title bar (tried): use `setTitle()`.
- Every line of the core: https://tauri.app/reference/acl/core-permissions/

## The title that follows the folder

The title bar shows the name of the folder: "Documents - Tauri Starter". **1.** Add
`"core:window:allow-set-title"` to `permissions` in `src-tauri/capabilities/default.json`. **2.** A function in
`ui/backend.js` (in a browser it changes the title of the tab):

```js
// The title of the window (core:window:allow-set-title in capabilities/default.json). In a browser: the tab.
Backend.setWindowTitle = function (title) {
    if (!Backend.isInApp()) {
        page.title = title;
        return Promise.resolve(null);
    }
    return window.__TAURI__.window.getCurrentWindow().setTitle(title);
};
```

**3.** In `ui/app.js`: a constant at the top (`const APP_NAME = "Tauri Starter";`), the line `showTitle(folder);` at
the end of `showFolder()`, and the function under it:

```js
// The title bar shows the folder: "Documents - Tauri Starter"
const showTitle = function (folder) {
    const lastCrumb = folder.crumbs[folder.crumbs.length - 1];
    Backend.setWindowTitle(lastCrumb.name + " - " + APP_NAME);
};
```

A step of the window check proves it (in `checks/window-check.js`, after the step "the table shows the entries"):

```js
const folderName = currentFolder.crumbs[currentFolder.crumbs.length - 1].name;
const title = await window.__TAURI__.window.getCurrentWindow().title();
WindowCheck.expect(title == folderName + " - Tauri Starter", "the title of the window follows the folder: " + title);
```

Its line: `PASS the title of the window follows the folder: tauri-starter-check-49282 - Tauri Starter`.

## Before the window closes

`onCloseRequested(handler)` runs a function when the window is asked to close (its close button, or `close()`).
With such a function Tauri does not close the window itself: it waits for the function (which may give a promise),
then the page closes the window with `destroy()`, unless the function called `event.preventDefault()`.
**So it needs `"core:window:allow-destroy"`.** Without it the window does not close at all, and the console says:

```text
window.destroy not allowed. Permissions associated with this command: core:window:allow-destroy
```

A question while "Sizes" is measuring. In `ui/backend.js`:

```js
// handler(event) runs when the window is asked to close; event.preventDefault() keeps it open.
// handler may give a promise: the window waits for it. WHY core:window:allow-destroy: with a handler, Tauri does not
// close the window itself; the page closes it after the handler (destroy).
Backend.onCloseRequested = function (handler) {
    if (!Backend.isInApp()) return;
    window.__TAURI__.window.getCurrentWindow().onCloseRequested(handler);
};

// A question of the system with Yes and No (the dialog plugin): true for Yes
Backend.ask = function (question) {
    if (!Backend.isInApp()) return Promise.resolve(window.confirm(question));
    return window.__TAURI__.dialog.ask(question, { title: "Tauri Starter", kind: "warning" });
};
```

In `ui/app.js`, the line `Backend.onCloseRequested(onCloseRequested);` in `start()`, and the function:

```js
// The window is asked to close while Rust measures: a question first; "No" keeps the window open
const onCloseRequested = function (event) {
    if (!Sizes.job) return;
    return Backend.ask("Rust is still measuring the folders. Close the window?").then(function (isSure) {
        if (!isSure) event.preventDefault();
    });
};
```

- Two lines in `permissions`: `"core:window:allow-destroy"`, and `"dialog:allow-message"` for `ask()` (it is the
  `message` command of the plugin; the template allows only `"dialog:allow-open"`: [6. Plugins](06-plugins.md)).
  Without the second one the question is refused (tried):

```text
dialog.message not allowed. Permissions associated with this command: dialog:allow-ask, dialog:allow-confirm,
dialog:allow-message, dialog:default
```

- Tried with the close request that a close button sends (made by `close()` in Rust), the dialog replaced by an
  answer of the code (a dialog waits for a person, so the window check can not open it): "No" kept the window open;
  a handler that let the close go on closed the window (the second window below). Try the question yourself in
  `cargo tauri dev`: "Sizes" on a big folder, then close the window.
- **Quit on macOS (Cmd + Q, the Dock, logging out) sends no close request**: the app ends, and nothing can ask first
  ([tao PR 1442](https://github.com/tauri-apps/tao/pull/1442), open in December 2026). For work that can be lost, give
  the menu a Quit item of your own in `src-tauri/src/main.rs`; the Dock and logging out stay unguarded. It compiles
  (tried), it was not run on a Mac:

```rust
        // The menu of the system without its Quit: this one asks the page first ("quit-asked": Backend.listen). The page
        // ends the app with a command of yours that calls app.exit(0).
        .menu(|app| {
            use tauri::menu::{MenuBuilder, MenuItemBuilder, SubmenuBuilder};
            let quit = MenuItemBuilder::with_id("quit", "Quit").accelerator("CmdOrCtrl+Q").build(app)?;
            let first = SubmenuBuilder::new(app, "App").about(None).separator().hide().separator().item(&quit).build()?;
            // WHY Edit: without it a text field of the page has no Cmd + C, Cmd + V and Cmd + Z on macOS
            let edit = SubmenuBuilder::new(app, "Edit").undo().redo().separator().cut().copy().paste().select_all().build()?;
            MenuBuilder::new(app).items(&[&first, &edit]).build()
        })
        .on_menu_event(|app, event| {
            if event.id().0 == "quit" {
                let _ = tauri::Emitter::emit(app, "quit-asked", ());
            }
        })
```

  On Windows and Linux leave the menu out (`#[cfg(target_os = "macos")]` around it): a window gets a menu bar with it.

Rust hears the windows too, in `src-tauri/src/main.rs` (Ex: to stop a job of a window that is gone):

```rust
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Destroyed = event {
                println!("the window {} is closed", window.label());
            }
        })
```

## A second window

A small window with a page of its own: the keys of the app. **1. Rust** makes it, in a new file `windows.rs` in
`src-tauri/src/` (with the header of the other files), added with `mod windows;` in `main.rs` and
`windows::open_keys_window` in `generate_handler!`:

```rust
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

const KEYS_LABEL: &str = "keys";
const KEYS_WIDTH: f64 = 420.0;
const KEYS_HEIGHT: f64 = 330.0;

/// Opens the window "keys", or brings it to the front when it is open
// WHY async: on Windows, a window made in a plain command or in an event handler stops the app (the "Known issues"
// of WebviewWindowBuilder::new)
#[tauri::command]
pub async fn open_keys_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(KEYS_LABEL) {
        return window.set_focus().map_err(|error| error.to_string());
    }
    WebviewWindowBuilder::new(&app, KEYS_LABEL, WebviewUrl::App("keys.html".into()))
        .title("Keys")
        .inner_size(KEYS_WIDTH, KEYS_HEIGHT)
        .resizable(false)
        .build()
        .map_err(|error| error.to_string())?;
    Ok(())
}
```

The label (`"keys"`) is the name of the window: one window for one label, so a second call finds it and brings it
to the front. `WebviewUrl::App("keys.html")` is a file of `ui/`. **2. Its page**, `keys.html` in `ui/`: the
library, `backend.js` (the one place that calls Tauri) and `keys.js`:

```html
<!DOCTYPE html>
<html lang="en">
    <head>
        <title>Keys</title>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" type="text/css" href="basic/basic.min.css">
        <script src="basic/basic.min.js" type="text/javascript" charset="utf-8"></script>
        <script src="backend.js" type="text/javascript" charset="utf-8"></script>
        <script src="keys.js" type="text/javascript" charset="utf-8"></script>
    </head>
    <body></body>
</html>
```

`keys.js` in `ui/`:

```js
"use strict";

// The keys of the main window, one line each
const KEYS = [
    "↑ ↓: the row above or below",
    "Page Up / Page Down: a page of rows",
    "Home / End: the first or the last row",
    "Enter: opens the folder of the row",
    "Cmd / Ctrl + ↑: the folder above",
    "Cmd / Ctrl + O: Open... (the folder dialog)",
];

const start = function () {

    const isDark = Backend.isDark();
    const textColor = isDark ? White(0.9) : Black(0.9);
    page.color = isDark ? "#1A1A19" : "white";

    // GROUP: The name of the app, then a line for every key
    VGroup({ align: "left top", gap: 10, padding: 24 });
        const lblName = Label({ text: "Tauri Starter", fontSize: 18, bold: 1, textColor: textColor });
        KEYS.forEach(function (key) {
            Label({ text: key, fontSize: 14, textColor: textColor });
        });
    endGroup();

    Backend.getAppVersion().then(function (version) {
        lblName.plainText = "Tauri Starter " + version;
    });

};
```

**3. Two functions** in `ui/backend.js` (and `Backend.SAMPLE_VERSION = "0.1.0";` with the sample data):

```js
// The second window, with its own page: ui/keys.html (src-tauri/src/windows.rs)
Backend.openKeysWindow = function () {
    if (!Backend.isInApp()) {
        window.open("keys.html", "keys");
        return Promise.resolve(null);
    }
    return window.__TAURI__.core.invoke("open_keys_window");
};

// The version of the app: the version of src-tauri/Cargo.toml
Backend.getAppVersion = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_VERSION);
    return window.__TAURI__.app.getVersion();
};
```

**4. Its permissions.** `capabilities/default.json` is for `"windows": ["main"]`. In a window that is in no list,
the commands of the app still answer (tried: `list_folder`), but nothing of Tauri does, not even `getVersion()`. The
window gets a file of its own, `keys.json` in `src-tauri/capabilities/`, with only what its page uses:

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "keys",
  "description": "The Keys window (ui/keys.html) only reads the version of the app.",
  "windows": ["keys"],
  "permissions": ["core:app:allow-version"]
}
```

- Tried: the version came; an event sent from that page was refused (`event.emit not allowed on window "keys"`, the
  whole text in [8. Security](08-security.md)).
- A window can also be written in `app.windows` of `tauri.conf.json`, with its own `"label"` and `"url"`
  (`"url": "keys.html"`): it opens with the app (tried).
- The main page closes it with `destroy()` of `Window.getByLabel("keys")` (`"core:window:allow-destroy"`).

## The menu of the app

On macOS Tauri gives the app a menu (read in the running app): the menu of the app (About, Services, Hide, Hide
Others, Quit), File (Close Window), Edit (Undo, Redo, Cut, Copy, Paste, Select All), View (Toggle Full Screen),
Window (Minimize, Zoom, Close Window) and an empty Help. On Windows and Linux the template has no menu (the code of
Tauri makes that menu only on macOS).

A menu of your own starts from it, so Quit and the Edit menu stay. A new file `app_menu.rs` in `src-tauri/src/`
(with the header of the other files):

```rust
use tauri::menu::{Menu, MenuEvent, MenuItemBuilder, SubmenuBuilder, HELP_SUBMENU_ID};
use tauri::{AppHandle, Emitter, Wry};

// The ids of the items the page does (ui/app.js: MENU_ACTIONS)
const PAGE_ITEMS: [&str; 2] = ["home", "keys"];

/// The menu of Tauri (on macOS: the app menu, File, Edit, View, Window, Help), with "Go" and an item in "Help"
pub fn create(app: &AppHandle) -> tauri::Result<Menu<Wry>> {
    let menu = Menu::default(app)?;

    let home = MenuItemBuilder::with_id("home", "Home Folder")
        .accelerator("CmdOrCtrl+Shift+H")
        .build(app)?;
    let go = SubmenuBuilder::new(app, "Go").item(&home).build()?;
    // WHY before the last two: Window and Help stay at the end, as in other apps
    let place = menu.items()?.len() - 2;
    menu.insert(&go, place)?;

    let keys = MenuItemBuilder::with_id("keys", "Keys of Tauri Starter").build(app)?;
    if let Some(help) = menu.get(HELP_SUBMENU_ID) {
        if let Some(help) = help.as_submenu() {
            help.append(&keys)?;
        }
    }
    Ok(menu)
}

/// A click on an item of the menu
pub fn on_click(app: &AppHandle, event: MenuEvent) {
    let id = event.id().as_ref();
    if PAGE_ITEMS.contains(&id) {
        let _ = app.emit("menu", id);
    }
}
```

In `src-tauri/src/main.rs`: `mod app_menu;`, and two lines on the builder (after `.manage(...)`):

```rust
        .menu(app_menu::create)
        .on_menu_event(app_menu::on_click)
```

A click sends the event `"menu"` with the id of the item; the page does it as a click on its own button. In
`ui/app.js`, the line `Backend.listen("menu", onMenuClick);` in `start()`, and:

```js
// The items of the menu (src-tauri/src/app_menu.rs): the id of the item -> what the page does
const MENU_ACTIONS = { home: openHome, keys: Backend.openKeysWindow };

const onMenuClick = function (itemId) {
    const action = MENU_ACTIONS[itemId];
    if (action) action();
};
```

- Why through the page: one place for what a button and its menu item do; and the Keys window is made by an `async`
  command, not in the menu handler (the known issue of Windows above).
- Tried on macOS, the items clicked by a script: Go > Home Folder opened the home folder, Help > Keys of Tauri
  Starter opened the second window.
- With `.menu(...)`, Tauri gives the menu to every window on Windows and Linux (a bar in the window): look at it
  there before a release.
- A window check can not click a menu: it sends the event of the item itself,
  `window.__TAURI__.event.emit("menu", "keys")`, then waits for the window `keys`.
- Check items, icons in a menu, a menu of one window: https://tauri.app/learn/window-menu/

## An icon in the menu bar

An icon of the app next to the clock (the tray), with a menu, is made in Rust with `tauri::tray::TrayIconBuilder` in
the `.setup(...)` of the builder that is there, and needs a feature of the crate `tauri` in `src-tauri/Cargo.toml`:
`tauri = { version = "2", features = ["tray-icon"] }` (`cargo tauri build` keeps the line: tried). Tauri gives the
clicks on its menu to the same `on_menu_event` as those of the menu above. The guide of Tauri:
https://tauri.app/learn/system-tray/

## The folders of the app

Each system has folders for the data of an app, named after its `identifier`. Rust asks `app.path()` (with
`use tauri::Manager;`), the page asks `window.__TAURI__.path` (allowed by `core:default`). On macOS (2026-11-27):

| Rust | The page | macOS |
|---|---|---|
| `app_config_dir()` | `appConfigDir()` | `~/Library/Application Support/io.github.bug7a.tauri-starter` |
| `app_data_dir()`, `app_local_data_dir()` | `appDataDir()`, `appLocalDataDir()` | the same folder |
| `app_cache_dir()` | `appCacheDir()` | `~/Library/Caches/io.github.bug7a.tauri-starter` |
| `app_log_dir()` | `appLogDir()` | `~/Library/Logs/io.github.bug7a.tauri-starter` |
| `home_dir()` | `homeDir()` | the home folder (`list_folder` opens it for an empty path) |
| `temp_dir()` | `tempDir()` | the temporary folder of the system |

- Change the `identifier` before the first release ([2. The project](02-the-project.md)): the data of the old one
  stays in the folders of the old name.
- The folder may not be there yet: Rust makes it before the first file, `std::fs::create_dir_all(&folder)`.
- In Rust: `let data_folder = app.path().app_data_dir().map_err(|error| error.to_string())?;` (the command of
  chapter 8 reads its notes from `data_folder.join("notes")`).
- Settings that the page keeps between two runs (the last folder, "Hidden files"): the store plugin keeps them in a
  file of these folders, with no Rust ([6. Plugins](06-plugins.md)).

## Light and dark

The page has two looks. The window follows the system until a person chooses one with the button at the top right
(System, Light, Dark), and the page follows its window:

| The theme | `theme()` of the window | `matchMedia("(prefers-color-scheme: dark)").matches` |
|---|---|---|
| System, on a computer with the dark look | `"dark"` | `true` |
| Light, on the same computer | `"light"` | `false` |

- **The colors** are at the top of `ui/app.js`, each with its two values, and so are the names of the style packages of
  the components:

  ```js
  const IS_DARK = Backend.isDark();
  const PAGE_COLOR = IS_DARK ? "#1A1A19" : "#F4F5F2";
  const STYLE_NAME = IS_DARK ? "dark" : "light"; // the style package of the components
  ```

  An object of yours gets its color the same way, a component `styleName: STYLE_NAME`, a `SmartButton`
  `styleName: BUTTON_STYLE_NAME`. In a browser the button works too, so both looks can be drawn without Rust.
- **When the look changes, the page is drawn again from its start** (`Theme.drawAgain()` of `ui/theme.js`): a choice in
  the menu, or the system that turns dark in the evening. So a color is asked once, and no component is changed by
  hand. The folder that was open opens again; what else your page must not lose (a text that is not saved, the open
  tab) is kept there, before `location.reload()`.
- **The window opens in the color of its page.** It is on the screen before the page is drawn (a moment, up to a few
  seconds at a cold start), and a window with no color of its own is white: a dark app flashes at every start. So
  `src-tauri/src/theme.rs` makes the window, with its theme and with the color of the page: `LIGHT_GROUND` and
  `DARK_GROUND` are the two values of `PAGE_COLOR`. Change them together: `cargo test` fails when the page does not
  have the color.
- **The choice is kept by Rust**, not by the page: only Rust can read it before the window is made; one in
  `localStorage` comes too late, and the window flashes again. `Backend.setTheme("dark")` keeps it (one word in the
  file `theme` of the settings folder of the app, `app_config_dir()`, above) and gives the window its look at once;
  `Backend.getTheme()` gives it back, to show it in a menu or in the settings.
- A second window (above) is made by your own code: give it the same two, `.theme(...)` and `.background_color(...)`,
  on its `WebviewWindowBuilder`.
- `setTheme()` of Tauri, from the page, needs `"core:window:allow-set-theme"`, and keeps nothing.

**An app with one look** (Ex: light, also on a dark system):

1. `tauri.conf.json`: `"theme": "Light"` in the window. The page then takes its light colors everywhere.
2. Delete `ui/theme.js` and its `<script>` line in `ui/index.html`. In `ui/app.js`: delete `Theme.createButton();` and
   `Theme.listen();`, write `openFolder("");` in the place of `openFolder(Theme.takeOpenFolder());`, and `chkHidden` in
   the place of `Theme.button` (`isTopRowFull()`).
3. `checks/window-check.js`: delete the block `// The theme (theme.rs)` and `await WindowCheck.chooseOtherLook();`.

## One copy at a time, the size between runs

Not tried in this handbook; both are plugins (the way of [6. Plugins](06-plugins.md)):

- One copy of the app at a time (a second start of the app runs a function of the first one instead):
  https://tauri.app/plugin/single-instance/
- The size and the place of the window kept between two runs: https://tauri.app/plugin/window-state/

## Next

[8. Security](08-security.md): what the page may load and run, what each window may call, and commands that guard
themselves.
