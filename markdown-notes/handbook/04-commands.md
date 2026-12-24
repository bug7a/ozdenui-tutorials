# 4. Commands

*Türkçe: [4. Komutlar](turkce/04-commands.md)*

A command is a Rust function that the page calls and waits for. This chapter reads the command of the template line
by line, then adds one of your own: a preview of a text file, with its test and its sample answer.

## The idea

```text
the page (ui/backend.js)                          Rust (src-tauri/src/files.rs)
invoke("list_folder", { path, showHidden })  -->  list_folder(app, path, show_hidden)
.then(folder)  or  .catch(error)             <--  Ok(Folder)  or  Err(String)
```

The page gives a name and an object of arguments. Tauri finds the command of that name, turns the arguments into Rust
values, runs it and sends its answer back as JSON. The page gets a promise. There is no server and no port.

## The command of the template, line by line

`src-tauri/src/files.rs`:

```rust
#[tauri::command(async)]
pub fn list_folder(
    app: tauri::AppHandle,
    path: String,
    show_hidden: bool,
) -> Result<Folder, String> {
    let folder = if path.is_empty() {
        app.path().home_dir().map_err(|error| error.to_string())?
    } else {
        PathBuf::from(path)
    };
    read_folder(&folder, show_hidden)
}
```

- `#[tauri::command(async)]` makes the function a command (`(async)`: "Which thread runs a command" below). `pub fn`
  is a function that other files (`main.rs`) may use.
- Every argument has a type: `path: String` is a text, `show_hidden: bool` is `true` or `false`; the page sends them.
  Tauri gives the others itself, wherever they stand in the list: `app: tauri::AppHandle` (the app: its folders with
  `app.path()`, its events, its state), `state: tauri::State<T>` (a value the app keeps for its commands, chapter 5)
  and `window: tauri::WebviewWindow` (the window that called; tried: its `label()` is `"main"`).
- `-> Result<Folder, String>`: the answer is `Ok(a Folder)`, or `Err(a text)`. The last line without `;` is the
  answer of a function: here the answer of `read_folder`.
- A `String` is a text the function owns. `&` lends a value without giving it away (`&folder`): a lent text is a
  `&str`, a lent path a `&Path`.
- `|error| error.to_string()` is a small function, as `function (error) { return String(error); }`. `map_err` turns
  the error of `home_dir()` into a text with it; `?` gives the value of an `Ok`, or ends the command with the `Err`.

## The three places of a command

1. **The function** with `#[tauri::command]` in a file of `src-tauri/src/`. A file is a *module*: `mod files;` at the
   top of `main.rs` makes `files.rs` a part of the app.
2. **Its name** in `tauri::generate_handler![...]` of `src-tauri/src/main.rs`, with its module: `files::list_folder`.
3. **A function of `Backend`** in `ui/backend.js`, with its sample answer for a browser:

```js
Backend.listFolder = function (path, showHidden) {
    if (!Backend.isInApp()) return Backend.listSampleFolder(path, showHidden);
    return window.__TAURI__.core.invoke("list_folder", { path: path, showHidden: showHidden });
};
```

**The names.** The page calls a command by the name of its function (`"list_folder"`). The keys of the arguments are
the names of Rust in camelCase: `show_hidden` is `showHidden`; a key written as in Rust is not read, and the call
fails as if it was missing. `#[tauri::command(rename_all = "snake_case")]` makes one command take the names of Rust
as they are (tried); the template does not use it.

## A command of your own: a preview

A click on a file shows its first characters in a message. Rust reads only the start of the file, so a file of some
GB costs nothing.

**1. The command:** a new file, `preview.rs` in `src-tauri/src/` (with the header of the other files):

```rust
use serde::Serialize;
use std::fs::File;
use std::io::Read;
use std::path::Path;

// WHY two limits: a file can be some GB, so only its start is read; the page shows fewer characters than that
const MAX_READ_BYTES: u64 = 4096;
const PREVIEW_LENGTH: usize = 200; // characters

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Preview {
    text: String, // the first PREVIEW_LENGTH characters
    is_cut: bool, // the file has more
}

/// The first characters of a text file. An Err reaches JavaScript as a rejected promise with its text.
#[tauri::command(async)]
pub fn preview_file(path: String) -> Result<Preview, String> {
    read_preview(Path::new(&path))
}

// WHY without Tauri: the test below calls it
pub fn read_preview(path: &Path) -> Result<Preview, String> {
    let file = File::open(path).map_err(|error| format!("{}: {}", path.display(), error))?;
    let mut bytes = Vec::new();
    file.take(MAX_READ_BYTES)
        .read_to_end(&mut bytes)
        .map_err(|error| format!("{}: {}", path.display(), error))?;

    // WHY: a 0 byte is in pictures, archives and programs, not in a text
    if bytes.contains(&0) {
        return Err(format!("{}: not a text file", path.display()));
    }
    let text = String::from_utf8_lossy(&bytes);
    Ok(Preview {
        text: text.chars().take(PREVIEW_LENGTH).collect(),
        is_cut: text.chars().count() > PREVIEW_LENGTH,
    })
}
```

- `use` brings names of crates and modules into the file (`std` is the library that comes with Rust).
- A `struct` is an object whose fields and types are fixed. `#[derive(Serialize)]` lets the crate serde write it as
  JSON; `rename_all = "camelCase"` writes `is_cut` as `isCut`, the name the page reads.
- `u64` is a whole number from 0, `usize` a count, `f64` a number with a fraction: numbers in JavaScript. `Vec` is a
  list (an array). `Option<String>` (Ex: `parent` in the `Folder` of `list_folder`) is `Some(a text)` or `None`;
  `None` is `null` in the page (tried: the root `/` has `parent: null`).
- `let mut` may change. `file.take(MAX_READ_BYTES)` reads at most 4096 bytes; `read_to_end` puts them into `bytes`,
  lent with the right to change it (`&mut`). `format!` makes a text, as a template string does.
- `String::from_utf8_lossy` reads the bytes as UTF-8 (a byte that is not UTF-8 becomes `�`). The command only calls
  `read_preview`, a function of plain values, which can be tested without a window.

**2. Its test**, at the end of the same file:

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn a_text_file_gives_its_first_characters() {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-preview-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        fs::write(folder.join("short.txt"), "hello").unwrap();
        fs::write(folder.join("long.txt"), "a".repeat(PREVIEW_LENGTH + 1)).unwrap();
        fs::write(folder.join("picture.png"), [137, 80, 78, 71, 0, 0]).unwrap();
        let short = read_preview(&folder.join("short.txt")).unwrap();
        assert_eq!(short.text, "hello");
        assert!(!short.is_cut);
        let long = read_preview(&folder.join("long.txt")).unwrap();
        assert_eq!(long.text.chars().count(), PREVIEW_LENGTH);
        assert!(long.is_cut);
        let picture = read_preview(&folder.join("picture.png")).err().unwrap();
        assert!(picture.ends_with("not a text file"));
        fs::remove_dir_all(&folder).unwrap();
    }
}
```

`cargo test` in `src-tauri/` now gives `7 passed` for `src/`. Reading and writing tests:
[9. Tests and checks](09-tests-and-checks.md).

**3. Into the app.** In `src-tauri/src/main.rs`: `mod preview;` under `mod files;`, and `preview::preview_file` at
the end of the list of `generate_handler!` (with a comma after `sizes::stop_measure`).

**4. The call**, in `ui/backend.js` after `Backend.listFolder` (and its sample text next to `SAMPLE_CHOSEN_FOLDER`):

```js
// The first characters of a text file. The answer: { text, isCut }
Backend.previewFile = function (path) {
    if (!Backend.isInApp()) return Promise.resolve({ text: Backend.SAMPLE_PREVIEW, isCut: false });
    return window.__TAURI__.core.invoke("preview_file", { path: path });
};

Backend.SAMPLE_PREVIEW = "Buy milk and bread. Call the bank about the letter of Monday."; // every file in a browser
```

**5. The page.** In `ui/app.js`, a click on a file did nothing (`if (!row.isFolder) return;` in `onRowClick`). Make
that line `if (!row.isFolder) { showPreview(row); return; }` (on four lines), and add the function:

```js
// A file: its first characters in a toast. WHY the key: a click on another file uses the same toast.
const showPreview = function (row) {
    Backend.previewFile(row.path)
        .then(function (preview) {
            const text = preview.isCut ? preview.text + "…" : preview.text;
            Toast.info(text || "An empty file", { key: "preview", titleText: row.name });
        })
        .catch(function (error) {
            Toast.error(String(error), { key: "preview", titleText: "No preview" });
        });
};
```

Run `cargo tauri dev` and click a text file; a picture says `...: not a text file`.

- `.then` gets the value of the `Ok`; `.catch` gets the text of the `Err`, a string (not an `Error` object), Ex:
  `/Users/me/notes.txt: No such file or directory (os error 2)`. In an `async` function: `await` in a `try`.
- A command with no `->` (`stop_measure`) answers `null`. `Toast` writes its texts as plain text (no HTML).

**6. A step of the window check** (`checks/window-check.js`, after "the table shows the entries"); the check prints
one line more, `PASS a preview gives the start of a file: hello`:

```js
    // A command of chapter 4 of the handbook
    const preview = await Backend.previewFile(WindowCheck.entryOf("a-file.txt").path);
    const isPreviewRight = preview.text == "hello" && preview.isCut === false;
    WindowCheck.expect(isPreviewRight, "a preview gives the start of a file: " + preview.text);
```

## Which thread runs a command

- **A plain `#[tauri::command]`** runs on the main thread, the one that draws the window. Measured on an Apple M1 with
  8 GB (2026-11-27, `cargo run`): a plain command that took 1.5 s let the page draw 1 frame (not about 90), and a
  `list_folder` called in that time was answered after 1.4 s.
- **`#[tauri::command(async)]`** runs on another thread: with the same command the page drew 91 frames, and the
  `list_folder` was answered in 5 ms. An **`async fn`** runs off the main thread too, and waits with `.await`.
- A command that reads the disk or the network is `(async)`, as `list_folder` and `preview_file`. `measure_folder` is
  plain on purpose: it starts a thread and answers at once. A job of seconds with steps to tell: chapter 5.

## Big answers

An answer is one JSON text: a folder of 100,000 entries is about 15 MB, read by Rust in 226 ms and in the page after
302 ms (the release build, Apple M1 with 8 GB, 2026-11-04). `MAX_ENTRIES` in `files.rs` stops the list there (`total`
tells how many there are). For more, send it in parts: an argument for the first entry, or events (chapter 5).

## What the project tests catch

The compiler does not see a name that is only on one side, so `cargo test` reads the files
(`src-tauri/tests/project.rs`). Without `preview::preview_file` in `generate_handler!`:

```text
the page calls invoke("preview_file"), but generate_handler! of src/main.rs has no preview_file
```

The second test names the function too (`preview_file is written with #[tauri::command], but it is not in
generate_handler!...`), and the compiler warns that `preview_file` is never used. The tests look for `invoke("...")`
with the name written in it: keep the name in the call, not in a variable. All four project tests: chapter 9.

## The usual mistakes

What the page sent, and the error of its promise (tried in the window):

```text
invoke("list_foldr", ...)
    Command list_foldr not found
{ path: "" }  or  { path: "", show_hidden: false }
    invalid args `showHidden` for command `list_folder`: command list_folder missing required key showHidden
{ path: 5, showHidden: false }
    invalid args `path` for command `list_folder`: invalid type: integer `5`, expected a string
{ path: "", showHidden: "yes" }
    invalid args `showHidden` for command `list_folder`: invalid type: string "yes", expected a boolean
invoke("measure_folder", { path: "/x", job: -1 })
    invalid args `job` for command `measure_folder`: invalid value: integer `-1`, expected u32
```

- A key that Rust does not have is no error: it is left out. An `Option<String>` argument may be left out or `null`:
  Rust gets `None` (tried).
- A command whose `State` the app does not keep: chapter 5. More: [11. Troubleshooting](11-troubleshooting.md).

## Next

[5. Events and state](05-events-and-state.md): when one answer is not enough. Rust tells the page how a long job goes,
and the app keeps a value for its commands.
