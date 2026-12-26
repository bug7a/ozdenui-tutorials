# 9. Tests and checks

*Türkçe: [9. Testler ve denetimler](turkce/09-tests-and-checks.md)*

What tells you that the app still works after a change, and how to write a test and a step of the window check of
your own. The commands of this chapter run in `src-tauri/`.

## What checks what

| Command (in `src-tauri/`) | What it checks |
|---|---|
| `cargo test` | the work of the commands, without a window; the page and the Rust side read together |
| `cargo run --features window-check` | the page in its real window, with the real security policy (a few seconds) |
| `cargo fmt --check` | the Rust code is formatted as `cargo fmt` writes it |
| `cargo clippy --all-targets --features window-check` | the lints: Rust code that compiles but is likely a mistake |

The compiler sees only the Rust side. A name that lives in both languages (a command, an argument, a plugin) can be
right in one file and wrong in the other: the project tests and the window check are there for that.

## cargo test

```text
running 10 tests
test files::tests::a_missing_folder_is_an_error ... ok
...
test result: ok. 10 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
     Running tests/project.rs (...)
...
test result: ok. 6 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

- 16 tests on macOS and Linux: 10 in `src/files.rs`, `src/sizes.rs` and `src/theme.rs`, 6 in `tests/project.rs`. Two of
  them are only for these systems (links, a folder that may not be read); Windows has one of its own (the hidden
  attribute), so 15 run there. They run at the same time, in threads: their order changes from one run to the next.
- `cargo test the_crumbs` runs only the tests whose names contain `the_crumbs`. Cargo stops after the first group of
  tests that fails; `cargo test --no-fail-fast` runs every group.

### The project tests

`tests/project.rs` reads the files of the project as texts: the `.js` files of `ui/` itself (not `ui/basic/` or
`ui/comp/`, and not their comments: a comment may show a command that is not written yet), the pages of `ui/`
(`ui/*.html`), `src/`, `Cargo.toml` and `capabilities/`.

- `every_command_the_page_calls_is_a_command_of_the_app`: every `invoke("...")` of the page has its name in
  `generate_handler!` of `src/main.rs`. It catches a typo, or a call to a command that is not written yet.
- `every_command_of_rust_is_in_generate_handler`: every function under `#[tauri::command]` is in that list. It catches
  a command that is written but not added, so the page can not call it.
- `every_plugin_the_page_uses_is_added_and_has_its_permission`: every `window.__TAURI__.<name>` that is not a part of
  Tauri itself has its crate in `Cargo.toml` and a permission in `capabilities/`.
- `the_pages_load_scripts_only_from_the_files_of_the_app`: no `<script>` of a page of `ui/` holds code or a web
  address. The security policy does not stop these two: when the app is compiled, Tauri adds their hash or a nonce
  to it ([8. Security](08-security.md)).
- `the_window_opens_in_a_color_of_its_page`: the color of the window in `src/theme.rs` is one of the page; with another
  one the window flashes at every start ([7. The window and the app](07-the-window-and-the-app.md)).
- `the_app_has_one_setup`: `src/main.rs` has one `.setup(...)`. The builder keeps only the last one, and the window is
  opened in the one that is there.

A test that fails says what to do. Ex: a command `read_note` written in `src/files.rs` but not added to
`generate_handler!`:

```text
thread 'every_command_of_rust_is_in_generate_handler' (10219346) panicked at tests/project.rs:185:9:
read_note is written with #[tauri::command], but it is not in generate_handler! of src/main.rs: the page can not call it
```

The messages of the other tests are in [11. Troubleshooting](11-troubleshooting.md).

## A test of your own

The tests of `src/files.rs` are at the end of the file, in `mod tests`. Most of them have one shape: make a folder,
call the function, compare what it gave, delete the folder. `read_folder` sorts the names without their case
(`entry.name.to_lowercase()`), so `C.txt` comes after `b.txt`; no test of the template proves it. A new one, at the end
of `mod tests`:

```rust
    #[test]
    fn the_names_are_sorted_without_their_case() {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-names-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        fs::write(folder.join("b.txt"), "").unwrap();
        fs::write(folder.join("C.txt"), "").unwrap();
        fs::write(folder.join("a.txt"), "").unwrap();

        let shown = read_folder(&folder, false).unwrap();
        let names: Vec<&str> = shown
            .entries
            .iter()
            .map(|entry| entry.name.as_str())
            .collect();
        assert_eq!(names, ["a.txt", "b.txt", "C.txt"]);

        fs::remove_dir_all(&folder).unwrap();
    }
```

- `mod tests` is under `#[cfg(test)]`: it is compiled only by `cargo test`, and it is not in the app. Its
  `use super::*` lets the tests see every function of the file, also the private ones. `#[test]` makes a function a
  test; its name is the line that `cargo test` prints.
- The folder is made in the temporary folder of the system. Its name has a word of the test and the number of the
  process, so no test takes the folder of another.
- `.unwrap()` takes the value out of a `Result`; on an `Err` it stops the test there, and the test fails. Right in a
  test; the app itself gives its errors to the page with `?` and `map_err` ([4. Commands](04-commands.md)).
- `assert_eq!(a, b)` fails when the two values differ and prints both; `assert!(x)` fails when `x` is false.
- The test calls `read_folder`, not the command `list_folder`: a command takes an `AppHandle`, which only a running
  app has. `list_folder` only finds the home folder and gives the work to `read_folder`, a function without Tauri.

`cargo test` now gives `7 passed` for `src/`. To see it fail, write `entry.name.clone()` in place of
`entry.name.to_lowercase()` in `read_folder`, then `cargo test the_names`:

```text
test files::tests::the_names_are_sorted_without_their_case ... FAILED
...
thread 'files::tests::the_names_are_sorted_without_their_case' (10218393) panicked at src/files.rs:271:9:
assertion `left == right` failed
  left: ["C.txt", "a.txt", "b.txt"]
 right: ["a.txt", "b.txt", "C.txt"]
```

`left` is what the code gave, `right` is what the test expected, `src/files.rs:271` the line of the `assert_eq!`. A
test that fails does not reach its last line, so its folder stays in the temporary folder of the system.

**A test for a command of your own** has the same shape: the command takes what Tauri gives (`AppHandle`, `State`)
and the arguments of the page; the work is in a function of plain values, and the test calls that function. The
command of [4. Commands](04-commands.md) is made this way. What needs a running app (a window, an event that reaches
the page) is a step of the window check.

## The window check

```sh
cargo run --features window-check
```

The real window opens, the page is used as a person would use it, a line is printed for every step and the app
closes (about 5 seconds on an Apple Silicon Mac, 2026-11-27). Shortened:

```text
PASS the page runs in the app (window.__TAURI__)
PASS the home folder is listed by Rust
PASS the security policy is on (a text does not run as code)
...
PASS Sizes: the status bar tells the end: Measured by Rust: 8 bytes in 3 files (0.3 ms), 1 folder could not be read
PASS the dialog plugin is in the page (window.__TAURI__.dialog.open)
PASS Up opens the folder above
PASS a chosen theme is kept, and the page is drawn in it: dark
PASS the folder that was open opens again
PASS no error in the page in its other look
WINDOW CHECK: ALL PASS
```

- 26 lines `PASS` on macOS: a folder, Hidden files, a folder that is not there, a name that is an HTML tag, Sizes (and
  what it says when it fails), the plugin, Up, the theme, the security policy, no error in the page. 23 on Windows: a
  name can not hold `<` or `>` there, so the two steps of the folder named like a tag are left out, and the one of the
  folder that may not be read.
- The exit code is 0 when every step passed. A step that fails prints `FAIL ...`, the last line is
  `WINDOW CHECK: N FAILED` and the exit code is 1. A page that never answers is stopped after 60 seconds.

**How it works.** `src/check.rs` is compiled only with the feature `window-check` (`[features]` in `Cargo.toml`), so
it is not in the app that `cargo tauri build` makes. When the page is loaded, Rust makes a small folder in the
temporary folder (`b-folder` with a file of 3 bytes, `a-file.txt` of 5 bytes, `.hidden-file` and, not on Windows, a
folder whose name is an HTML tag), gives its path to the page as `window.CHECK` and runs `checks/window-check.js` in
the page. The script calls the functions of the page (`openFolder`, `Sizes.start`, `chkHidden.setChecked`), reads
what it shows (`currentFolder`, the text of the table), and sends its lines to Rust with an event (`check-done`).
Rust prints them, deletes the folder and closes the app. A small plugin of `check.rs` keeps the errors of the page
from its first line (`window.CHECK_PAGE_ERRORS`), also the ones while it loads: a mistake in a script, a file that is
not there, what the security policy stops. The step "no error in the page" prints them. The last step chooses the
other look in the menu of the theme: the page is loaded again, and the script goes on in the new page
(`WindowCheck.runInNewLook`). The script is put into the program when it is compiled: a change in it compiles the app
again.

### A step of your own

The note "A CHECK OF YOUR OWN" at the top of `checks/window-check.js` says how: a step waits for what the page shows
(`await WindowCheck.until(isReady, text)`) and says what it saw (`WindowCheck.expect(isTrue, text)`). Ex: the
template does not check the keys. In `WindowCheck.run`, before the step "no error in the page":

```js
    // A CHECK OF YOUR OWN: Cmd / Ctrl + Up opens the folder above, as the Up button does
    await WindowCheck.open(folderPath);
    const parentPath = currentFolder.parent;
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", ctrlKey: true }));
    await WindowCheck.until(function () { return WindowCheck.isShown(parentPath); }, "the folder above (Ctrl + Up)");
    WindowCheck.expect(WindowCheck.isShown(parentPath), "Ctrl + Up opens the folder above: " + currentFolder.path);
```

```text
PASS Ctrl + Up opens the folder above: /var/folders/0l/759ndtbs0zb5ckr3rqz8d4yw0000gn/T
```

- `WindowCheck.open(path)` opens a folder and waits until the page shows it; `folderPath` is the check folder.
- `until` looks every 50 ms, for at most 10 seconds. What never comes is a `FAIL` line, and the check goes on.
- The step is before the last one, so an error of the page in it is told by "no error in the page". It never opens
  a dialog of the system: the dialog would wait for a person.

When the step fails (here with the key `ArrowDown`, which the page does not use), the lines say where:

```text
FAIL waited 10 s for: the folder above (Ctrl + Up)
FAIL Ctrl + Up opens the folder above: /var/folders/0l/759ndtbs0zb5ckr3rqz8d4yw0000gn/T/tauri-starter-check-22930
...
WINDOW CHECK: 2 FAILED
```

## The format and the lints

`cargo fmt --check` prints what `cargo fmt` would change (a line with `-` is yours, a line with `+` its own) and
exits with 1; `cargo fmt` writes the change. Shortened:

```text
Diff in .../src-tauri/src/files.rs:81:
-    let total   =   entries.len();
+    let total = entries.len();
```

`cargo clippy --all-targets --features window-check` reads the tests too (`--all-targets`) and the window check
(`--features window-check`). With `-- -D warnings` at its end, a warning is a failure: `AGENTS.md` asks that of an
assistant; the workflow prints the warnings and stops only at an error.

## Looking inside the running app

- **The inspector of the window.** The documents of Tauri say: in development, right-click in the window and choose
  "Inspect Element", or press Cmd + Option + I on macOS, Ctrl + Shift + I on Windows and Linux. It is in the debug
  builds (`cargo tauri dev`), not in the app that `cargo tauri build` makes: https://tauri.app/develop/debug/
- **`console.log` of the page** goes to the console of the inspector, not to the terminal.
- **`println!` and `eprintln!` of Rust** go to the terminal of `cargo tauri dev` and of the window check. Ex:
  `println!("list_folder: {path:?}, show_hidden: {show_hidden}");` as the first line of `list_folder` prints:

  ```text
  list_folder: "", show_hidden: false
  list_folder: "/var/folders/.../T/tauri-starter-check-29668", show_hidden: false
  ```

  `{path:?}` writes the text with its quotes, so the empty path of the home folder is seen. A built app is opened
  without a terminal, so these lines are not seen there.
- **The page in a browser** (through a web server, Ex: Live Server): the sample answers of `ui/backend.js` and the
  developer tools of the browser. The place to make the look, not a test of the Rust side.

## The workflow tests.yml

`.github/workflows/tests.yml` runs at every push to `main`, at every pull request, and from "Run workflow" on the
Actions page of the repository. On Linux, macOS and Windows (the runners `ubuntu-latest`, `macos-latest`,
`windows-latest`), it runs `cargo fmt --check`, `cargo clippy --all-targets --features window-check`, `cargo test`
and the window check.

- On Linux it installs the packages that Tauri needs, and `xvfb`: a screen for the window on a computer that has none.
- A push that changes only texts (`docs/`, `handbook/`, Markdown files) does not run it. A newer push of a branch
  stops the run of the older one. The compiled crates are kept between runs.
- The badge at the top of the README shows the last result. In your repository, write your user and the name of
  your repository in its two addresses: `https://github.com/<you>/<your-app>/actions/workflows/tests.yml/badge.svg`.

## With an AI assistant

`AGENTS.md`, at the root of the project, is written for an AI assistant (Claude Code, Codex, Cursor, Copilot...) that
changes the app: where the truth is, the files, the three patterns, the rules of a basic.js page, the mistakes to
avoid and the checks to run before it says it is done.

- Claude Code reads it through `CLAUDE.md`, a file of one line: `@AGENTS.md`. Most other tools read `AGENTS.md` by
  themselves. An assistant that can not read your files (a chat) can read the same rules on the site:
  https://bug7a.github.io/ozdenui-tauri-template/llms.txt
- **Ask by the pattern.** "A command that gives the first lines of a text file", "an event that tells the page how a
  copy goes", "the opener plugin, to open a file with its app". Say what the page shows and where (the top bar, the
  status bar), and ask for the test of the command and a step of the window check.
- **Ask for the checks before "done":** `cargo fmt --check`, `cargo clippy --all-targets --features window-check`,
  `cargo test` and `cargo run --features window-check`, all of them passing. The window check opens the real window
  for a few seconds and closes it; `cargo tauri dev` stays open until a person closes it, so it is not a check.
- **Look at these yourself** before you keep a change: a new line in `src-tauri/capabilities/default.json` (what the
  page may now do), any change of `csp` in `src-tauri/tauri.conf.json` ([8. Security](08-security.md)), a new crate
  in `src-tauri/Cargo.toml`, a `window.__TAURI__` call outside `ui/backend.js`, and a name from Rust written with
  `text` instead of `plainText`. Then use the app yourself with `cargo tauri dev`.
- Keep `AGENTS.md` true when your app grows: a new pattern or a rule of your own goes there.

## Next

[10. Building and releasing](10-building-and-releasing.md): the app and its installers, and a release on GitHub for
every system.
