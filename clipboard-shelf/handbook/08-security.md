# 8. Security

*Türkçe: [8. Güvenlik](turkce/08-security.md)*

What keeps the app safe: the security policy of the page, the capabilities of each window, and your own commands,
which guard themselves. What each part stops was tried in the real window, on macOS (Apple Silicon, 2026-11-27),
with the window check (a debug build) and with a release build.

## Why a desktop app needs it

A web page can not read your files; the page of the app can, through Rust: `list_folder` lists any folder the page
names. Whatever runs in the page has that power. So the app makes sure that only its own code runs in the page, and
that the page reaches only what it needs:

- **The security policy** (CSP, `app.security.csp` in `src-tauri/tauri.conf.json`): what the page may load and run.
- **The capabilities** (`src-tauri/capabilities/`): which functions of Tauri and of the plugins each window may call.
- **Your own commands** have no such wall: any page of the app may call them, with any argument. They check what they
  get.

## The security policy of the page

The line of the template, part by part:

```text
default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:;
connect-src 'self' ipc: http://ipc.localhost
```

| Part | It allows |
|---|---|
| `default-src 'self'` | the files of the app, for all that has no part of its own (scripts, frames...) |
| `style-src 'self' 'unsafe-inline'` | styles from the files and from code: basic.js writes the styles of its objects |
| `img-src 'self' data: blob:` | pictures from the files, and `data:` / `blob:`: the icons of the page are SVG texts |
| `font-src 'self' data:` | fonts from the files (Open Sans is in `ui/basic/font/`) and `data:` |
| `connect-src 'self' ipc: http://ipc.localhost` | the calls of `invoke` to Rust (`ipc:`; on Windows the other one) |

When it compiles the app, Tauri changes the policy: it adds a `script-src` part with `'self'`, a sha256 hash of each
script of its own and of each `<script>` with code written in an HTML file of `ui/`, and a nonce (a random number,
new at each load) of each `<script src="https://...">` written there. The policy the window really got (read in the
window, the hashes cut here):

```text
script-src 'self' 'sha256-7FwNKsZ8kg2nY4g/2xsg6wGnjZqtXXiHG3LGBLFJDSY=' 'sha256-HBtqarCxdsKj3JgAMiV...
```

So a script written into an HTML file runs, also one from the web (both tried in the window). The policy stops what
comes later: a script made by code, a text run as code. The files of `ui/` are yours, so what they load is a rule
you keep, and a project test keeps it with you (below). What Rust runs in the page (`eval()` of a webview in Rust)
is not stopped either: Rust is trusted, and the window check runs its script that way.

## What it stops, and how it shows

Tried in the window:

| In the page | Runs? | Stopped by |
|---|---|---|
| a `<script src="...">` of a file of `ui/`, written in an HTML file | yes | |
| a `<script>` with code, written in an HTML file of `ui/` | yes (a hash) | the project test |
| a `<script src="https://...">`, written in an HTML file of `ui/` | yes (a nonce) | the project test |
| a `<script>` made by code, with a text or a web address | no | `script-src-elem` |
| `onclick="..."`, written in HTML or made by code | no | `script-src-attr` |
| `eval()`, `new Function()`, `setTimeout()` with a text | no | `script-src` (`eval`) |
| a picture, a font, a frame from the web | no | `img-src`, `font-src`, `frame-src` |
| `fetch()` to the web | no | `connect-src`; the promise: `TypeError: Load failed` |

A part that stops something sends the event `securitypolicyviolation` to the page (`event.effectiveDirective` is the
part, `event.blockedURI` the address), and the inspector of the window shows it in its console. The window check
keeps these events from the first line of the page, so its last step names them:
`security policy: img-src https://...`. `eval()` throws an error with the whole policy in it:

```text
EvalError: Refused to evaluate a string as JavaScript because 'unsafe-eval' or 'trusted-types-eval' is not an
allowed source of script in the following Content Security Policy directive: "script-src 'self' 'sha256-...'".
```

The window check proves the policy at every run: "the security policy is on (a text does not run as code)", a style
made by code is applied, the icons are drawn. Tried: with `'unsafe-eval'` added to the policy, its line says
`FAIL the security policy is on (a text does not run as code)`.

`cargo test` keeps the HTML files (the test `the_pages_load_scripts_only_from_the_files_of_the_app` of
`src-tauri/tests/project.rs`). Tried, with a `<script>` with code, then with a script from the web in `ui/index.html`:

```text
<script> in ui/*.html: a script written into the page; put its code into a .js file of ui/ and load it with
<script src="...">
<script src="https://cdn.jsdelivr.net/npm/dayjs@1.11.13/dayjs.min.js"> in ui/*.html: a script from the web would run
in the app with all that the page may do; save a copy of it into ui/ and load that
```

A browser (Live Server) has no such policy: a thing that works there can be stopped in the window.

## Changing it for a real need

The policy is compiled into the app: a change is seen when it is compiled again. After a change, run the window
check. Add only the address you need, to the part that needs it.

**Pictures from a web address.** Its address in `img-src` (tried: the picture was drawn):

```text
img-src 'self' data: blob: https://www.google.com
```

**A web service called from the page.** Its address in `connect-src`:

```text
connect-src 'self' ipc: http://ipc.localhost https://api.github.com
```

The service must also accept calls from another site (CORS): with their addresses in the policy,
`https://api.github.com/` answered `200`, `https://example.com/` gave `TypeError: Load failed`. Call it from Rust
instead (a command with an HTTP crate, or the http plugin: https://tauri.app/plugin/http-client/) when it needs a key
or a password (in the page, anyone can read it), when it does not accept calls from other sites, or when Rust uses
the answer anyway. From the page: a public service that accepts it.

**A font.** A font file in `ui/` needs no change (as `ui/basic/font/`). A font from the web is stopped by `font-src`
(tried); its address goes there, and into `style-src` when its CSS file comes from the web too (not tried here).

**Never add:**

- `'unsafe-eval'`: any text could run as code (the window check fails, above).
- `'unsafe-inline'` in `script-src`: it asks the window to run code written into HTML (an `onclick`); the page of
  the template needs none.
- A script from the web, in `script-src` or in an HTML file: that code would run with all the power of the page, and
  it changes when its site changes. Put a copy of the library into `ui/` and load it with its own `<script src>`
  line.

More: https://tauri.app/security/csp/

## Texts from outside are text

A file name is a text from outside: anyone can name a folder `<img src=x onerror=...>`. In basic.js `text` is HTML
and `plainText` is text; the components show their texts as text unless `allowHtml: 1`. The page of the template
writes every name from Rust with `plainText` ([3. The page](03-the-page.md)). The window check opens a folder with
such a name and proves that the table, the path and a message show it as it is written (on macOS and Linux: a name
of Windows can not hold `<` or `>`). The policy is a second wall (an `onclick` written as HTML did not run, above):
do not count on it.

## The capabilities

`src-tauri/capabilities/default.json` gives the window `main` what its page may call:

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "What the page of the main window may use. ...",
  "windows": ["main"],
  "permissions": ["core:default", "dialog:allow-open"]
}
```

- `core:default`: the questions to the windows (title, size, place, theme...), the events (`listen`, `emit`), the
  folders of the app (`window.__TAURI__.path`), the name and the version of the app, menus and images. Not the
  changes of a window ([7. The window and the app](07-the-window-and-the-app.md)).
- A plugin needs its line (`dialog:allow-open`); the commands of `src/` need none.
- Every file of `capabilities/` is read; each one names its windows (`"windows"`, the labels).

**A window in no list** gets nothing of Tauri; the commands of the app still answer. A window of its own gets a file
of its own with only what its page uses (the `keys.json` of chapter 7). Tried, an event sent from the Keys window:

```text
event.emit not allowed on window "keys", webview "keys", URL: local

allowed on: [windows: "main", URL: local]

referenced by: capability: default, permission: allow-emit
```

**A narrower line.** `cargo tauri add dialog` wrote `dialog:default`, which allows `open`, `save` and `message`
(which `ask` and `confirm` use). The page of the template only opens folders, so the template keeps the narrower
`"dialog:allow-open"`. A page that asks or tells (`ask()`, `confirm()`, `message()`, the question of chapter 7) adds
`"dialog:allow-message"`; one that saves adds `"dialog:allow-save"`. Tried: the window check passed with the narrow
lines, and the other dialogs were refused with no dialog opened:

```text
dialog.save not allowed. Permissions associated with this command: dialog:allow-save, dialog:default
dialog.message not allowed. Permissions associated with this command: dialog:allow-ask, dialog:allow-confirm,
dialog:allow-message, dialog:default
```

In the built app these texts are short: `Command plugin:dialog|save not allowed by ACL` (the form of the release
build, tried with another command).

**A scope: a line limited to some paths.** Ex: the fs plugin (`cargo tauri add fs`, [6. Plugins](06-plugins.md)),
allowed to read text files only in the folder `notes` of the data folder of the app. In `permissions`, an object
instead of a text:

```json
{
  "identifier": "fs:allow-read-text-file",
  "allow": [{ "path": "$APPDATA/notes/**" }]
}
```

Tried from the page (`const fs = window.__TAURI__.fs;` and `const AppData = fs.BaseDirectory.AppData;`):

| The call | The answer |
|---|---|
| `fs.readTextFile("notes/todo.txt", { baseDir: AppData })` | the text of the note |
| `fs.readTextFile("settings.json", { baseDir: AppData })` | refused: `forbidden path` (1) |
| `fs.readTextFile("/etc/hosts")` | refused: `forbidden path` (1) |
| `fs.readTextFile("notes/../settings.json", { baseDir: AppData })` | refused by the plugin itself (2) |
| `fs.writeTextFile("notes/x.txt", "x", { baseDir: AppData })` | refused: no line allows writing (3) |

```text
(1) forbidden path: /etc/hosts, maybe it is not allowed on the scope for `allow-read-text-file` permission in your
    capability file
(2) invalid args `path` for command `read_text_file`: invalid value: string "notes/../settings.json", expected Unsafe
    PathBuf: cannot traverse directory, rewrite the path without the use of `../`
(3) fs.write_text_file not allowed. Permissions associated with this command: fs:allow-app-write, ... (a long list)
```

`fs:default` itself reads only the folders of the app (it says so in its description). More:
https://tauri.app/security/capabilities/ and https://tauri.app/security/scope/

## Your own commands guard themselves

No line of the capabilities guards a command of `src/`: every page of the app may call it, from any window, with any
argument. `list_folder` reads any folder on purpose: it is a file browser. A command of another app takes only what
it needs:

- The safest command takes no path at all: Rust makes the path itself (Ex: a file of the data folder).
- When the page names a file, the command checks that it is in its folder.
- The same for an event that Rust listens to (`app.listen`): `core:default` lets the page send any event.

Ex: an app keeps notes in the folder `notes` of its data folder, and the page asks for a note by its name. A new
file `notes.rs` in `src-tauri/src/` (with the header of the other files), with `mod notes;` in `main.rs` and
`notes::read_note` in `generate_handler!`:

```rust
use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

/// The text of a note. name: "todo.txt", or "2026/todo.txt" in a folder of the notes folder.
#[tauri::command]
pub fn read_note(app: AppHandle, name: String) -> Result<String, String> {
    let data_folder = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    let file = inside_folder(&data_folder.join("notes"), Path::new(&name))?;
    fs::read_to_string(&file).map_err(|error| format!("{name}: {error}"))
}

/// The real path of `asked` (a path from the page) when it is inside `folder`; an error when it leads out.
// WHY canonicalize: it follows "..", "." and links to the place they really lead to, so "../secret.txt" and a link
// that points out are seen as what they are. A path that is not there can not be followed: it is an error too.
pub fn inside_folder(folder: &Path, asked: &Path) -> Result<PathBuf, String> {
    let real_folder = folder
        .canonicalize()
        .map_err(|error| format!("{}: {}", folder.display(), error))?;
    // WHY join: a relative path is read in the folder; an absolute one ("/etc/hosts") stays itself and is refused
    let real_path = real_folder
        .join(asked)
        .canonicalize()
        .map_err(|error| format!("{}: {}", asked.display(), error))?;
    if !real_path.starts_with(&real_folder) {
        return Err(format!("{}: not in {}", asked.display(), folder.display()));
    }
    Ok(real_path)
}
```

- `canonicalize()` gives the real path of a file that is there: with no `..`, no `.`, and with each link replaced by
  the place it points to. A text test of the path (Ex: "has no `..`") misses a link; this does not.
- `starts_with()` of a `Path` compares whole parts: `notes-old/a.txt` is not in `notes`.
- A new file is not there yet, so it can not be canonicalized: check its folder with `inside_folder()`, and that its
  name is a plain name (not in this sample).

The tests, at the end of the same file (`cargo test` in `src-tauri/`):

```rust
#[cfg(test)]
mod tests {
    use super::*;

    // A folder "notes" with a note in it, and a secret file next to the folder
    fn make_notes(name: &str) -> PathBuf {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-{name}-{}", std::process::id()));
        fs::create_dir_all(folder.join("notes")).unwrap();
        fs::write(folder.join("notes").join("todo.txt"), "milk").unwrap();
        fs::write(folder.join("secret.txt"), "secret").unwrap();
        folder
    }

    #[test]
    fn a_note_in_the_folder_is_allowed() {
        let folder = make_notes("notes-in");
        let path = inside_folder(&folder.join("notes"), Path::new("todo.txt")).unwrap();
        assert_eq!(fs::read_to_string(path).unwrap(), "milk");
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_path_that_leads_out_is_refused() {
        let folder = make_notes("notes-out");
        let notes = folder.join("notes");
        assert!(inside_folder(&notes, Path::new("../secret.txt")).is_err());
        assert!(inside_folder(&notes, &folder.join("secret.txt")).is_err());
        fs::remove_dir_all(&folder).unwrap();
    }

    #[cfg(unix)]
    #[test]
    fn a_link_that_points_out_is_refused() {
        let folder = make_notes("notes-link");
        let notes = folder.join("notes");
        std::os::unix::fs::symlink(folder.join("secret.txt"), notes.join("link.txt")).unwrap();
        assert!(inside_folder(&notes, Path::new("link.txt")).is_err());
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_path_that_is_not_there_is_refused() {
        let folder = make_notes("notes-missing");
        let error = inside_folder(&folder.join("notes"), Path::new("missing.txt")).unwrap_err();
        assert!(error.starts_with("missing.txt: "));
        fs::remove_dir_all(&folder).unwrap();
    }
}
```

The 4 tests pass (the test of the link is only for macOS and Linux: `#[cfg(unix)]`). In the window, with a note
`notes/todo.txt` in the data folder, `invoke("read_note", { name: ... })` answered:

```text
todo.txt           milk
../settings.json   ../settings.json: not in /Users/you/Library/Application Support/io.github.bug7a.tauri-starter/notes
/etc/hosts         /etc/hosts: not in /Users/you/Library/Application Support/io.github.bug7a.tauri-starter/notes
missing.txt        missing.txt: No such file or directory (os error 2)
```

## Never a page from the web in a window with commands

A page from the web in a window of the app (Ex: a window made with `WebviewUrl::External`) gets
`window.__TAURI__` too, but Tauri refuses its calls. Tried with a page of another address, in the built app:

```text
Command list_folder not allowed by ACL
Command plugin:app|version not allowed by ACL
```

(a debug build names the address: `app.version not allowed on window "remote", webview "remote",
URL: http://127.0.0.1:8765/`). A capability can open them to an address (`"remote": { "urls": [...] }`): never for a
page that is not yours. A link to the web belongs in the browser of the system (the opener plugin of chapter 6), and
a frame of a web page in the page is stopped by the policy (`frame-src`, above).

## Keeping the crates new

The crates of `Cargo.lock` get fixes, also of security. In `src-tauri/`, `cargo update` takes their newest versions
that `Cargo.toml` allows (`"2"`: any 2.x); then `cargo test` and the window check, and commit `Cargo.lock`. The tool
`cargo-audit` (`cargo install cargo-audit --locked`, then `cargo audit`) lists the crates of `Cargo.lock` that have a
known security problem (not tried in this handbook).

## Before a release

1. `csp`: no address you do not need; no `'unsafe-eval'`, no `'unsafe-inline'` in `script-src`, no script from the
   web.
2. `capabilities/`: every line is used by the page; a narrower line where a `default` gives more; a scope for a
   plugin that reaches files; a file of its own for each other window.
3. Every command that takes a path or a name from the page: limited to its folder, or free on purpose (as
   `list_folder`).
4. Every text from outside is shown with `plainText`.
5. No window with a page from the web, and no `remote` in a capability for a page that is not yours.
6. `cargo update`, then `cargo test` and the window check: `WINDOW CHECK: ALL PASS`, with its lines of the policy.

The guide of Tauri: https://tauri.app/security/

## Next

[9. Tests and checks](09-tests-and-checks.md): what `cargo test`, the project tests and the window check catch, and
how to add a check of your own.
