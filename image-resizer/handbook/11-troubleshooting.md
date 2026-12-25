# 11. Troubleshooting

*Türkçe: [11. Sorun giderme](turkce/11-troubleshooting.md)*

Problems by what you see: why each one happens and what to do. The messages in `text` blocks were seen on macOS
(Apple Silicon, 2026-11-27); Windows says some of them in other words. A message longer than the page is cut into two
lines here; the program prints it on one.

## Setup

**`zsh: command not found: cargo`.** Rust is not installed, or the terminal was opened before it was. Install it from
https://rustup.rs/, then open a new terminal (`rustc --version` answers there).

**`cargo tauri` does not run:**

```text
error: no such command: `tauri`

help: view all installed commands with `cargo --list`
help: find a package to install `tauri` with `cargo search cargo-tauri`
```

The Tauri CLI is not installed: `cargo install tauri-cli --version "^2" --locked` (it compiles for some minutes).

**Rust is too old.** Cargo stops at once with `is not supported by the following packages`, and names the version the
project needs (`requires rustc 1.90`). `rustup update` brings a new Rust.

**`cargo tauri info`** prints what Tauri finds on the computer: the system, Rust, the versions of the crates of
Tauri, the plugins and the security policy. A `✘ Xcode: not installed!` line on a Mac is not a problem for a desktop
app: the command line tools (`xcode-select --install`) are enough to build it.

**The tools of the system are missing.** The first build stops with an error about a linker or a library of the
system.

- macOS: `xcode-select --install`.
- Windows: the Microsoft C++ Build Tools with "Desktop development with C++" (Rust needs its linker), and WebView2
  (Windows 11 has it, and Windows 10 from version 1803).
- Linux: the build names a system library it can not find (Ex: of WebKitGTK). Install the packages of
  [1. Getting started](01-getting-started.md); for another Linux than Debian or Ubuntu:
  https://tauri.app/start/prerequisites/

## Running

**The first `cargo tauri dev` takes long.** It compiles about 250 to 290 crates: 56 seconds on an Apple Silicon Mac
(2026-11-20), some minutes on a slower computer. The next runs take seconds.

**The window is white, or shows only the color of the page.** The code of the page stopped with an error before it
drew. Open the inspector (right-click > Inspect Element in `cargo tauri dev`,
[9. Tests and checks](09-tests-and-checks.md)) and read its console, or open the page in a browser: the same error
is in the console of the browser. The window check names the first thing the page does not have; with a missing `)`
in `ui/app.js`:

```text
PASS the page runs in the app (window.__TAURI__)
FAIL the check stopped: ReferenceError: Can't find variable: currentFolder
WINDOW CHECK: 1 FAILED
```

**The window is white for a moment, then takes the color of the page.** The window opened in another color than its
page: write the color into `src-tauri/src/theme.rs`, and keep a chosen theme with `Backend.setTheme()`
([7. The window and the app](07-the-window-and-the-app.md), "Light and dark").

**No window opens, and no error is printed.** `src-tauri/src/main.rs` has a second `.setup(...)`: it took the place of
the one that opens the window. Put both into one.

**On Windows a console window is next to the app.** The app that is built has none (`windows_subsystem` at the top of
`src-tauri/src/main.rs`), and a dev build opened with a double click closes its own (`close_own_console` there). One
that opens later belongs to a program your code starts: give its `std::process::Command` the flag CREATE_NO_WINDOW,
`creation_flags(0x0800_0000)` of `std::os::windows::process::CommandExt`, under `#[cfg(windows)]`.

**A new script or component does nothing.** Its `<script>` line in `ui/index.html` names a file that is not there
(a typo, or a file not copied into `ui/comp/`). Tauri answers a file that is not there with `ui/index.html`, so the
page reads HTML as a script. The window check says:

```text
FAIL no error in the page: SyntaxError: Unexpected token '<'
```

Compare the line with the name and the folder of the file.

**The window shows the old page.** Under `cargo tauri dev` a change in `ui/` reloads the window. The built app has
the page inside its program: build it again ([10. Building and releasing](10-building-and-releasing.md)). In a
browser, load the page again.

**The status bar says "Sample data: run the app with cargo tauri dev".** The page is open in a browser, not in the
app: `Backend.isInApp()` is false and `ui/backend.js` gives its sample answers. Run `cargo tauri dev`.

**`window.__TAURI__` is undefined.** In a browser it always is: keep every call to Tauri in `ui/backend.js`, behind
`Backend.isInApp()`. In the app, `"withGlobalTauri": true` is missing from `app` in `src-tauri/tauri.conf.json`.

## Commands

**The page gets `Command read_note not found`.** The command is not in `generate_handler!` of `src-tauri/src/main.rs`,
or the page writes its name in another way. `cargo test` tells it before the app runs. A command written in Rust but
not added (the compiler also warns ``function `read_note` is never used``):

```text
read_note is written with #[tauri::command], but it is not in generate_handler! of src/main.rs: the page can not call it
```

A name the page calls that Rust does not have:

```text
the page calls invoke("read_note"), but generate_handler! of src/main.rs has no read_note
```

**An argument has the wrong name, or is missing.** The page sent `show_hidden`, or no key at all, where Tauri waits
for `showHidden`:

```text
invalid args `showHidden` for command `list_folder`: command list_folder missing required key showHidden
```

The keys of the page are the names of the Rust arguments in camelCase: `show_hidden` is `showHidden`. No test sees it
before the call runs: the window check does, when a step uses the call.

**An argument has the wrong type.** A number where Rust waits for a `String`:

```text
invalid args `path` for command `list_folder`: invalid type: integer `5`, expected a string
```

**The answer has other names than the page expects** (`entry.isFolder` is `undefined`). The struct of the answer has
no `#[serde(rename_all = "camelCase")]`, so its fields reach the page as they are written in Rust (`is_folder`). Add
the line above the struct ([4. Commands](04-commands.md)).

**The window stops while a command works.** The command is a plain `#[tauri::command]` and takes long. Write
`#[tauri::command(async)]`, or start a thread and send events ([5. Events and state](05-events-and-state.md)).

An `Err` of Rust is not a problem of Tauri: its text is the error of the promise, and the page shows it. Ex: a folder
that is not there gives `.../tauri-starter-check-19517-missing: No such file or directory (os error 2)`.

**On Linux a command that uses the store of passwords never answers**, and the terminal shows a panic: `Cannot
start a runtime from within a runtime`. The `keyring` crate (the Keychain of macOS, the Credential Manager of
Windows, the Secret Service of Linux) reaches the Secret Service through zbus, which waits on a runtime of its own;
inside an async command (a thread of the runtime of Tauri) that panics. macOS and Windows do not show it. Use the
store in a thread of its own:

```rust
// WHY a thread: on Linux the store is the Secret Service, reached through zbus, which panics in an async command
let password = std::thread::spawn(move || {
    keyring::Entry::new("my-app", &user).and_then(|entry| entry.get_password())
})
.join()
.map_err(|_| "the store of passwords stopped".to_string())?
.map_err(|error| error.to_string())?;
```

The runner of GitHub has no Secret Service: a window check that saves a password needs one started in its step
(`gnome-keyring-daemon --unlock` inside `dbus-run-session`).

## Events

**Nothing arrives.** Neither `emit` nor `listen` gives an error for a name nobody uses: compare the two names letter
by letter. Then: the page must listen before Rust sends (the template listens once, at the start: `Sizes.listen()`),
and an event of an old job is dropped on purpose (the number of the job). A step of the window check that waits for
the event says `FAIL waited 10 s for: ...` when it never comes.

**A handler runs twice.** `listen` was called twice for the same name: each call adds a handler, so two `listen`
calls and one `emit` run it two times. Listen once, when the page starts.

## Plugins and permissions

**`... not allowed. Permissions associated with this command: ...`** The page called a part of Tauri or of a plugin
that `src-tauri/capabilities/default.json` does not allow. The message names the permissions that allow it:

```text
dialog.open not allowed. Permissions associated with this command: dialog:allow-open, dialog:default
window.set_title not allowed. Permissions associated with this command: core:window:allow-set-title
```

Add one of them to `permissions` (the narrower one, Ex: `dialog:allow-open`, when that is all the page needs). The
template allows only the folder dialog (`dialog:allow-open`): `ask()`, `confirm()`, `message()` and `save()` need
their lines ([6. Plugins](06-plugins.md)). `core:default` does not allow everything: changing the window from the
page needs its own lines ([7. The window and the app](07-the-window-and-the-app.md)). The file is compiled into the
app: the change is seen when the app is compiled again. For a plugin, `cargo test` tells it first:

```text
the page uses window.__TAURI__.dialog, but capabilities/ gives no "dialog:..." permission
```

**The plugin is not on `window.__TAURI__`:**

```text
TypeError: undefined is not an object (evaluating 'window.__TAURI__.opener.openPath')
```

The plugin is not added. Add it with `cargo tauri add <name>`, as [6. Plugins](06-plugins.md) shows. `cargo test`
tells this one first too:

```text
the page uses window.__TAURI__.opener, but Cargo.toml has no tauri-plugin-opener:
run "cargo tauri add opener" in src-tauri/
```

## The security policy

**A picture, a font or a call to an address of the web does not load.** The security policy (`csp` in
`src-tauri/tauri.conf.json`) stops it. The page sees only that it failed (an `error` event of the picture;
`TypeError: Load failed` for a `fetch`). The window check keeps the reason from the first line of the page, also
while it loads, and prints it in its last step. A picture from the web in `ui/index.html`:

```text
FAIL the icons are drawn (img-src of the security policy): 17 pictures, 1 broken
FAIL no error in the page: a file did not load: https://example.com/picture.png | security policy: img-src
https://example.com/picture.png
```

A font and a call give `security policy: font-src https://example.com/font.woff2` and
`security policy: connect-src https://example.com/`. The word after `security policy:` is the part to change for a
real need: `img-src` for pictures, `font-src` for fonts, `connect-src` for calls. When a call to the web belongs to
Rust instead: [8. Security](08-security.md).

**Scripts.** The policy stops a script that the page makes while it runs: a `<script>` element made by the code, with
a text in it (`security policy: script-src-elem inline`) or with an address of the web
(`security policy: script-src-elem https://cdn.jsdelivr.net/npm/dayjs@1.11.13/dayjs.min.js`), and `eval` and
`new Function`. It did not stop the scripts written into `ui/index.html` (seen on macOS): an inline `<script>` there
runs (when the app is compiled, Tauri adds its hash to the policy), and a `<script src="https://cdn.jsdelivr.net/...">`
there loaded from the web while the window check said `ALL PASS`. The project test
`the_pages_load_scripts_only_from_the_files_of_the_app` stops both (`cargo test`):

```text
<script src="https://cdn.jsdelivr.net/npm/dayjs@1.11.13/dayjs.min.js"> in ui/*.html: a script from the web would run
in the app with all that the page may do; save a copy of it into ui/ and load that
```

Put a copy of the file in `ui/` and load it with its own `<script src>` line ([8. Security](08-security.md)); put the
code of an inline `<script>` into a `.js` file of `ui/`.

## Building

**The tag is not the version.** The workflow "Build" stops at its first step:

```text
::error::The tag is v0.2.0, but the version of src-tauri/Cargo.toml is 0.1.0. Write 0.2.0 as the version there and
commit (or tag the commit of v0.1.0 instead), then delete the tag v0.2.0 and push it again.
```

Either the tag is right and `Cargo.toml` was not changed, or the tag has a typo. Delete the tag, on your computer and
on GitHub, then tag the commit that has the right version:

```sh
git tag -d v0.2.0
git push --delete origin v0.2.0
```

**A build of the workflow fails on Linux at a crate of the system.** A package is missing from the `apt-get install`
line: add it to that line in `build.yml` and in `tests.yml`.

**The app does not open on another computer.**

- A Mac with an Intel processor needs the `.dmg` whose name has `x64` (the `aarch64` one is for Apple Silicon).
- Windows needs WebView2 (Windows 11 has it, and Windows 10 from version 1803).
- Linux: the app was built on a newer Linux than the one of the user: build on the oldest one you support (the
  workflow uses `ubuntu-24.04` for that).

**macOS stops a downloaded copy.** The app has no certificate (only the ad hoc signature): the user opens it once
with System Settings > Privacy & Security > "Open Anyway" (on macOS 14 and older: right click > Open). A certificate
removes the question: [10. Building and releasing](10-building-and-releasing.md).

A copy whose files changed after the build no longer matches its signature, and macOS may then say that the app is
damaged. Send the files as the build made them. `codesign --verify --strict "Tauri Starter.app"` prints nothing when
the signature is whole, and this when a file changed:

```text
Tauri Starter.app: a sealed resource is missing or invalid
```

**Windows says "Windows protected your PC".** SmartScreen, for an app that is not signed: "More info" >
"Run anyway".

## The disk

`src-tauri/target/` is the compiled app: 1.8 GB in the folder of the template with a dev and a release build (the
dev build 1.0 GB; Apple Silicon, 2026-12-07). It was 3.2 GB (2026-11-27) before the crates of others lost their
debug information in a dev build (`[profile.dev.package."*"]` of `Cargo.toml`). It is not in git. `cargo clean` in
`src-tauri/` deletes it; the next build is a first build again.

## Where to ask

- **Tauri itself** (the window, the plugins, the permissions, the build): its documents https://tauri.app/ (version 2
  only), its Discord https://discord.com/invite/tauri and https://github.com/tauri-apps/tauri. Give the output of
  `cargo tauri info` with the question.
- **The template** (its code, the window check, the workflows, this handbook): the issues of
  https://github.com/bug7a/ozdenui-tauri-template
- **The page** (the objects, the groups, the components): the handbook of basic.js
  https://bug7a.github.io/basic.js-handbook/ and the components https://bug7a.github.io/js-components/

## Back to the start

[The handbook](README.md): every chapter, from the first run to a release. Tauri: https://tauri.app/
