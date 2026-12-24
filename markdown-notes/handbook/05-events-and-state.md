# 5. Events and state

*Türkçe: [5. Olaylar ve durum](turkce/05-events-and-state.md)*

A command answers once. An event is for what comes later: the steps of a long job, or a thing that happens by itself.
This chapter reads "Sizes", the events of the template, and the state its commands share; then it adds a watch of the
open folder: a file added in Finder or Explorer appears in the list by itself.

## When an answer is not enough

A long job: "Sizes" on `/usr` (68,000 files) took 1.7 s, and the page showed its progress 17 times meanwhile (the
release build, Apple M1 with 8 GB, 2026-11-04). A thing that happens by itself: a file appears in the open folder, and
nobody asked. Rust sends an event any number of times; the page listens to it:

```text
the page (ui/sizes.js)                            Rust (src-tauri/src/sizes.rs)
invoke("measure_folder", { path, job })   -->     starts a thread, answers at once (null)
listen("measure-progress", ...)           <--     app.emit("measure-progress", { job, files, bytes })   many times
listen("measure-folder", ...)             <--     app.emit("measure-folder", { job, path, files, bytes, skipped })
listen("measure-done", ...)               <--     app.emit("measure-done", { job, files, bytes, skipped, millis,
                                                                        stopped, error })
```

## Rust sends: app.emit

```rust
use tauri::{AppHandle, Emitter, State};

let _ = app.emit("measure-folder", folder_size); // folder_size: a FolderSize, a struct of sizes.rs
```

- `emit` is a function of the trait `Emitter`: a trait gives a type more functions, and they are there only where the
  trait is in `use`. Without it the compiler says ``no method named `emit` found for reference `&AppHandle` `` and,
  under it, ``trait `Emitter` which provides `emit` is implemented but not in scope``.
- The payload is a struct with `#[derive(Clone, Serialize)]`: `Serialize` sends it as JSON, `Clone` is asked by
  `emit` (without it: ``the trait bound `FolderSize: Clone` is not satisfied``). Two words in a name need
  `#[serde(rename_all = "camelCase")]` ([4. Commands](04-commands.md)). `let _ =` drops the answer of `emit`.
- A name has only letters, digits, `-`, `/`, `:` and `_`. Another letter is an error of the page: ``invalid args
  `event` for command `listen`: Event name must include only alphanumeric characters, `-`, `/`, `:` and `_`.``

## The page listens

`Backend.listen(eventName, handler)` of `ui/backend.js` calls `window.__TAURI__.event.listen(eventName, ...)` in the
app, and keeps the handler for `Backend.emitSample(eventName, payload)` in a browser.

- The event that `listen` gets has `event` (its name), `id` and `payload`; the handler of `Backend.listen` gets the
  payload. Listen once, when the page starts (`Sizes.listen()`): every `listen` adds one more handler.
- **An event sent before the page listens is lost** (tried: 0 of 1 arrived). That is why the template listens first.
- `Backend.listen` listens for the whole life of the page. `listen` itself gives a promise of a function that stops
  it (tried: a stopped handler got nothing): `const stopListening = await window.__TAURI__.event.listen(name, fn);`,
  then `stopListening();`. `once` takes only the first event (tried: 1 of 2).

## "Sizes", step by step

**1. The page gives the job a number** and starts it (`Sizes.start()` in `ui/sizes.js`): `Sizes.lastJob++`,
`Sizes.job = Sizes.lastJob`, then `Backend.measureFolder(currentFolder.path, Sizes.job)`.

**2. The command starts a thread and answers** (`src-tauri/src/sizes.rs`):

```rust
#[tauri::command]
pub fn measure_folder(app: AppHandle, measure: State<Measure>, path: String, job: u32) {
    let stop = Arc::new(AtomicBool::new(false));
    let old_stop = measure.stop_flag.lock().unwrap().replace(stop.clone());
    if let Some(old_stop) = old_stop {
        old_stop.store(true, Ordering::SeqCst);
    }
    std::thread::spawn(move || run_job(&app, job, &PathBuf::from(path), &stop));
}
```

- `AtomicBool` is a `true` / `false` that two threads may read and write at once. `Arc` shares one value between
  threads: `stop.clone()` is one more handle to the same flag. The flag of the job before is set: one job at a time.
- `std::thread::spawn(move || ...)` runs the function in a thread of its own; `move` gives it `app`, `path` and
  `stop`. The command ends at once, so it is a plain command ([4. Commands](04-commands.md)).

**3. The thread sends events.** `run_job` measures each folder inside, sends `measure-folder` after each one and
`measure-done` at the end. `measure-progress` comes at most every `PROGRESS_INTERVAL` (100 ms): a folder of a million
files would send a million events otherwise.

**4. The page drops what is not its job:** every handler of `ui/sizes.js` starts with
`if (folderSize.job != Sizes.job) return;`. WHY the page gives the number, not Rust: an event of a small folder can
come before the answer of `measure_folder`, so the page must know the number before it asks.

**5. Stop.** `stop_measure` sets the flag; the thread sees it at its next folder and sends `measure-done` with
`stopped: true`.

**6. What went wrong is said.** A folder that Rust may not read is counted in `skipped`: its row shows `–`, a folder
that holds one shows `≥ 48 MB`, and the status bar says how many there were. When the open folder itself can not be
read, `measure-done` brings an `error`. WHY both: without them a folder that was not read looks like an empty one. And a
command that fails starts no thread, so no event comes: the `.catch` of `Sizes.start()` ends the job on the page.

## State: .manage() and State<T>

```rust
#[derive(Default)]
pub struct Measure {
    stop_flag: Mutex<Option<Arc<AtomicBool>>>, // the stop flag of the running job
}
```

- `.manage(sizes::Measure::default())` in `main.rs` gives Tauri one value of this type for the life of the app
  (`#[derive(Default)]` makes `default()`: every field empty). A command takes it as `measure: State<Measure>`; a
  place that has only the `AppHandle` (a thread) takes it with `app.state::<Measure>()` (and `use tauri::Manager`).
- Two commands can run at the same time on two threads. A `Mutex` lets one of them hold the value at a time:
  `lock()` waits for its turn and gives the value; it is let go at the end of the line (or of the block).
  `.unwrap()` stops the app only when a thread stopped while it held the lock.
- WHY state and not a global value: Rust allows a changing global only with care. A state is made once in `main.rs`,
  has a type, and reaches only the commands that name it.
- A command whose state is not given to `.manage()` compiles, and fails when the page calls it (tried):
  ``state not managed for field `watch` on command `watch_folder`. You must call `.manage()` before using this command``

## A watch of the open folder

Rust looks at the open folder once a second. When its list changed (an entry added, deleted or renamed: then the
time of the folder changes), it sends `folder-changed`, and the page reads the folder again.

**1. The command and its thread:** a new file, `watch.rs` in `src-tauri/src/` (with the header of the other files):

```rust
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, SystemTime};
use tauri::{AppHandle, Emitter, Manager, State};

// WHY: one look at the folder in a second costs nothing, and a person does not wait longer for the new list
const WATCH_INTERVAL: Duration = Duration::from_secs(1);

/// The number of the watch that runs (0: none): kept by Tauri (.manage() in main.rs)
#[derive(Default)]
pub struct Watch {
    job: Mutex<u32>,
}

#[derive(Clone, Serialize)]
struct FolderChanged {
    job: u32,
    path: String,
}

/// Watches a folder until the page watches another one. It answers at once: a thread looks at the folder.
#[tauri::command]
pub fn watch_folder(app: AppHandle, watch: State<Watch>, path: String, job: u32) {
    *watch.job.lock().unwrap() = job;
    std::thread::spawn(move || watch_until_replaced(&app, &PathBuf::from(path), job));
}

fn watch_until_replaced(app: &AppHandle, folder: &Path, job: u32) {
    let mut last_change = changed_at(folder);
    loop {
        std::thread::sleep(WATCH_INTERVAL);
        if !is_current(app, job) {
            return;
        }
        let change = changed_at(folder);
        if change == last_change {
            continue;
        }
        last_change = change;
        let changed = FolderChanged {
            job,
            path: folder.display().to_string(),
        };
        let _ = app.emit("folder-changed", changed);
    }
}

// WHY app.state(): the thread has no State argument; the AppHandle gives the same state
fn is_current(app: &AppHandle, job: u32) -> bool {
    let watch = app.state::<Watch>();
    let current_job = *watch.job.lock().unwrap();
    current_job == job
}

/// The time of the last change of the list of a folder (an entry added, deleted or renamed). None: not readable.
pub fn changed_at(folder: &Path) -> Option<SystemTime> {
    fs::metadata(folder)
        .and_then(|metadata| metadata.modified())
        .ok()
}
```

- `*watch.job.lock().unwrap() = job;` writes into the value that the lock gives (`*` is "the value itself").
- `loop` runs until `return`; `continue` goes to its next turn. The thread of an old watch ends at its next look.
- A test of `changed_at`, as the one of chapter 4: a folder in the temporary folder, `changed_at` before and after a
  new file in it (wait 50 ms between them), `assert_ne!` of the two.
- Tried on macOS: a new file, a rename, a deletion and a new folder change the time of the folder; a file written
  again, or a file in a folder inside, does not. A deleted folder gives `None`: one event, and the page shows its
  error. The system can also report changes itself (the crate `notify` does it); one look a second needs no crate.

**2. Into the app.** In `src-tauri/src/main.rs`: `mod watch;`, `.manage(watch::Watch::default())` under the
`.manage(...)` of `sizes.rs`, and `watch::watch_folder` at the end of the list of `generate_handler!`.

**3. The call**, in `ui/backend.js` (to try the handler in a browser, type in the console:
`Backend.emitSample("folder-changed", { job: watchJob, path: currentFolder.path })`):

```js
// Rust watches the folder and sends "folder-changed" { job, path } when an entry is added, deleted or renamed in
// it. Only the last folder is watched. In a browser the sample folders do not change: no event comes.
Backend.watchFolder = function (path, job) {
    if (!Backend.isInApp()) return Promise.resolve(null);
    return window.__TAURI__.core.invoke("watch_folder", { path: path, job: job });
};
```

**4. The page** (`ui/app.js`): a number next to `let showHidden = false;`, the listener in `start()` next to
`Sizes.listen();`, two lines in the `if (isNewFolder)` block of `showFolder()`, and the handler:

```js
let watchJob = 0; // the number of the last folder Rust watches

    Backend.listen("folder-changed", onFolderChanged);

        watchJob++;
        Backend.watchFolder(folder.path, watchJob);

// Rust: an entry of the open folder was added, deleted or renamed. The folder is read again.
const onFolderChanged = function (changed) {
    if (changed.job != watchJob) return;
    openFolder(currentFolder.path);
};
```

Run `cargo tauri dev`, open a folder, and add a file to it in Finder (or Explorer): the row is there about a second
later (tried on macOS: 0.7 to 1.6 s). The window check can not add a file (the page has no command for it): the test
of `changed_at` and this try are the proof.

## An event from the page to Rust

The page can send an event too (`ui/backend.js`), and Rust listens to it in the `.setup()` of the builder that is there
(`src-tauri/src/main.rs`, with `use tauri::Listener;` at the top of the file), before the line that opens the window:

```js
// An event of the page to Rust (app.listen() in main.rs). In a browser nobody listens.
Backend.emit = function (eventName, payload) {
    if (!Backend.isInApp()) return Promise.resolve();
    return window.__TAURI__.event.emit(eventName, payload);
};
```

```rust
        .setup(|app| {
            // An event of the page (Backend.emit in ui/backend.js). Its payload is a JSON text, with its quotes.
            app.listen("folder-opened", |event| {
                println!("the page opened {}", event.payload());
            });
            theme::open_main_window(app.handle())?;
            Ok(())
        })
```

- With `Backend.emit("folder-opened", folder.path)` in the `if (isNewFolder)` block, the terminal prints
  `the page opened "/Users/me"` for every folder (tried); an object comes as `{"count":2,"path":"/x"}`. The window
  check talks this way too: the page sends `check-done`, `src/check.rs` listens.
- Rust values from the payload: `serde_json::from_str`. `serde_json` is only for the window check in the template;
  for the app, write `serde_json = "1"` and `window-check = []` in `Cargo.toml` (cargo refuses `dep:serde_json` for
  a crate that is not optional).
- `.setup()` runs once, when the app starts: the place for what the whole app needs (a listener, a menu). `Ok(())`
  is its answer: all went well. It runs under the window check too (tried), which is a plugin of its own. The builder
  keeps only one: a second `.setup()` takes the place of the first, and the window is never opened (`cargo test` finds
  it).
- A command is better when the page wants an answer or a typed argument; an event, when it only tells.

## Events and more windows

`app.emit` goes to every window; `app.emit_to("main", "name", payload)` to the window with that label. In the page,
`window.__TAURI__.event.listen` hears the events of every window (tried: it got an `emit_to("main", ...)` and one to
a label no window has); `window.__TAURI__.webviewWindow.getCurrentWebviewWindow().listen` hears only the events of
its own window (tried: only the one to `"main"`). More windows:
[7. The window and the app](07-the-window-and-the-app.md).

## The usual mistakes

- **A name with a typo:** no error on either side; the page waits for an event that never comes. Copy the name.
- **Listening after Rust sent:** the event is lost. Listen in `start()`, before the first command.
- **An event of an old job:** it lands in the rows of another folder. Give every job a number and check it.
- **`listen` twice:** the handler runs twice ([11. Troubleshooting](11-troubleshooting.md)).

## Next

[6. Plugins](06-plugins.md): a feature of Tauri with no Rust to write, its permission, and a second plugin that keeps
the settings of the app.
