# Copy Shelf

A shelf for the things you copy. When you copy something new, the thing you copied before is not gone: it waits on the
shelf, newest on top, until you need it again.

- **Ctrl+Shift+V** brings the shelf from any program. Click a thing: it is on the clipboard and the shelf goes away, so
  you can paste at once. Esc or the same keys put it away too.
- **You know a thing without reading it.** A text shows its lines, a link a blue chain, a color the color itself, a
  picture the picture itself.
- **Search** as you type, **pin** what you use every day, **throw away** what you do not want (with Undo).
- **The icon beside the clock** shows the shelf, pauses it and quits the app. Closing the window only hides it.

## Your copies stay yours

What a password manager marks as secret never comes in. What only looks like a secret (a key, a card number, a code,
also inside a longer text) is shown as dots and is gone after ten minutes. Everything else stays in memory and is gone
when you quit; only what you pin is written to disk. Nothing leaves your computer. The whole promise, and what it can
not promise, is in [PRIVACY.md](PRIVACY.md): every line of it has a test with the same words.

## Systems

Windows and macOS read the clipboard. On Linux the window opens, but the clipboard is not read yet (the window says so).

## Run it, build it

You need Rust and the Tauri CLI (`cargo install tauri-cli --version "^2"`).

```sh
cargo tauri dev      # the app, in the root of the project
cargo tauri build    # the installer
```

The checks, in `src-tauri/`:

```sh
cargo fmt --check
cargo clippy --all-targets --features window-check -- -D warnings
cargo test                          # the Rust tests, the promise of PRIVACY.md, the project tests
cargo run --features window-check   # the page in its real window: PASS / FAIL lines
```

The window check reads and writes the clipboard: run it on a computer whose clipboard holds nothing of yours.

## How it is made

A [Tauri 2](https://tauri.app/) app. The window is a page written with OzdenUI
([basic.js](https://bug7a.github.io/basic.js/) and its components) in plain JavaScript, with no npm and no build step;
Rust reads the clipboard and keeps the shelf. It began as the
[OzdenUI Tauri template](https://bug7a.github.io/ozdenui-tauri-template/); its handbook is in [handbook/](handbook/README.md).

| Where | What |
|---|---|
| `ui/app.js` | the shelf: the rows, the search, the keys |
| `ui/backend.js` | the one file that calls Rust (with sample answers in a browser) |
| `src-tauri/src/clipboard.rs` | the clipboard of Windows and macOS, and the marks of the password managers |
| `src-tauri/src/privacy.rs` | what must not be kept |
| `src-tauri/src/shelf.rs` | the shelf in memory; the pinned things in `pins.json` |
| `src-tauri/src/watch.rs` | the thread that looks at the clipboard |
| `src-tauri/src/shell.rs` | Ctrl+Shift+V, the icon beside the clock, a close that hides |

## License

Apache License 2.0: [LICENSE](LICENSE) and [NOTICE](NOTICE).
