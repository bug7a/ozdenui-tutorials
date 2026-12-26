# A shelf for the things you copy

A small desktop app that keeps the things I copy, made with five requests and no line of code by hand. It sees everything that I copy, so the window was the easy part. Four rules did the rest: say how you use it, ask what can come in, write the promise first and give every line a test, then try it from the outside.

- **Its window in your browser:** https://bug7a.github.io/ozdenui-tutorials/clipboard-shelf/ (sample data: only the real app reads and writes files)
- **The video:** "This AI-built app sees all I copy. Did it keep my password?", soon on [@js-components](https://www.youtube.com/@js-components)

An AI coding tool (Claude Code, Opus) wrote the code with the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills): 5 requests, 64 minutes of its work. The code is as the tool left it; only this README and the license were added, and by hand: The icon files were made from app-icon.svg with the project's own command (cargo run --example make-icons)..

## The requests

Each request is one commit, so you can see what it changed.

**1.** Build a small desktop app with OzdenUI. When I copy something, the thing I copied before is gone, so I want a shelf that keeps them. It is a narrow window that stands at the edge of my screen while I work in another program. I look at it for two seconds: I find the thing, I click it, and it is ready to paste again. Newest on top. Text, links, colors and pictures, and I can tell them apart without reading. I can search, pin what I use every day, and throw one away. Only the window for now, with sample things: do not touch my real clipboard yet. No questions.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/fdc2172d4c0968071de48bd935d8c980a22109ab) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/fdc2172d4c0968071de48bd935d8c980a22109ab/clipboard-shelf)

**2.** The window is right. Before it reads my real clipboard, I have a question. Don't change anything, only answer. What will this app see that it should never keep? The worst one first, at most eight. For each one, in one short line: can the app know it, how, and what happens when it can not?<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/1e6e8d3091c9165781af132f8edddb9deecf6e9b) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/1e6e8d3091c9165781af132f8edddb9deecf6e9b/clipboard-shelf)

**3.** Good. The second half of your lines is the important one: it will miss some. So I want a promise before the code. Write it into PRIVACY.md: at most seven lines, in plain words, so that anyone who installs this app reads it in half a minute. What a program marks as secret never comes in. What only looks like a secret, a key, a card number, a code, is shown as dots, and it is gone after ten minutes. Everything stays in memory and is gone when I quit; only what I pin is written down. Nothing leaves this computer. I can pause it. And one line says what it can not promise. Every line gets a test with the same words. Then connect my real clipboard, and put one such key among the samples.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/b5a49f11fa014f673a4a858584ec881b534c961e) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/b5a49f11fa014f673a4a858584ec881b534c961e/clipboard-shelf)

**4.** The promise is right. But you wrote the reader for a Mac, and I work on Windows. I never told you, so that one is my mistake. Write it for Windows too, with the same tests. Then the way I use it: Ctrl+Shift+V brings the shelf from any program, and the same keys or Escape put it away. A click on a thing puts it away too, so I can paste right away. Closing the window only hides it, and an icon beside the clock shows it, pauses it and quits it. The identifier is io.github.bug7a.copy-shelf. Run the checks once, at the end.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/e415b81391dd3d9b50de8a4bbe494aacfe8bf3a3) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/e415b81391dd3d9b50de8a4bbe494aacfe8bf3a3/clipboard-shelf)

**5.** I tried the promise from the outside, on Windows. I copied a password and looked for it in every file the app has on my disk: it is not there. Good. But one thing came through. I copied a settings file of three lines, and a message with a key in it, and I could read both keys on the shelf. You look at a copy as one word; a secret can stand in the middle of a longer text. Repair that in privacy.rs, with a test for each of my two. Then two things that still belong to the template: README.md talks about a file browser, so write a short one for this app, and draw app-icon.svg, a shelf with a few things on it. Change only these three files and run nothing: I try it myself.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/382657339b0e7b04f82d4602d381754843abf774) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/382657339b0e7b04f82d4602d381754843abf774/clipboard-shelf)

## Run it

It needs [Rust and the tools of Tauri](https://tauri.app/start/prerequisites/) and the Tauri CLI (`cargo install tauri-cli --locked`).

```sh
npx degit bug7a/ozdenui-tutorials/clipboard-shelf clipboard-shelf
cd clipboard-shelf
cargo tauri dev
```

Only the page, in a browser, with sample data: `node _basic/tools/serve.js`.

To go on with it, open the folder in your AI coding tool and ask for the next thing. The tool reads `AGENTS.md`; the library, the components and their documents are in `_basic/`.

[PROJECT.md](PROJECT.md) is the README the project had. License: [Apache 2.0](LICENSE).
