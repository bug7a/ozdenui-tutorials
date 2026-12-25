# A desktop app that shows what fills a disk, and makes room

A desktop app that finds what fills a disk and makes room, made with six requests and no line of code by hand. It works for minutes and it can remove files, so four rules come first: let it read before it builds, describe the wait, test it with an answer you know, and allow only what you can undo.

- **Its window in your browser:** https://bug7a.github.io/ozdenui-tutorials/folder-sizes/ (sample data: only the real app reads and writes files)
- **The video:** "An AI built an app that can remove my files. Why I trust it", soon on [@js-components](https://www.youtube.com/@js-components)

An AI coding tool (Claude Code, Opus) wrote the code with the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills): 6 requests, 105 minutes of its work. The code is as the tool left it; only this README and the license were added, and by hand: the picture `images/app.png`, taken again from the finished app.

## The requests

Each request is one commit, so you can see what it changed.

**1.** I want a desktop app that shows me what fills my disk. Take the Tauri template of OzdenUI, but don't build anything yet. Read it first, and tell me three things: what it can already do for us, what has to go, and what is missing.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/07cb2c6f8e12fe33cff50126c5c143ab07aa4e7b) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/07cb2c6f8e12fe33cff50126c5c143ab07aa4e7b/folder-sizes)

**2.** Good, build on that: one folder that I choose, the look of the template, and call it Folder Sizes. A big folder takes minutes, so this is what I see in that time: everything inside comes into the list as it is measured, the largest always on top, each with its size and a bar, and a line counts the files. I can stop at any moment, and what was found stays. A click on a folder goes into it at once, without measuring again.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/66fc87f2ef6e50d60ba43b593f051f80e0dfa730) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/66fc87f2ef6e50d60ba43b593f051f80e0dfa730/folder-sizes)

**3.** Next, a map beside the list: the same folder as one picture, where everything inside is a rectangle as large as its share, with its name and size on it. A click on a rectangle goes in, as in the list. The list and the map always show the same thing, also while it measures. Change nothing else.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/36811514a9bbe8c3cfaa16d4dccdcfeefd7082c0) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/36811514a9bbe8c3cfaa16d4dccdcfeefd7082c0/folder-sizes)

**4.** How do I know the numbers are right? Make a practice folder where you know the answer before the app measures it: one big file, many small ones, a hidden file, an empty folder, a link to another folder, and whatever else could fool the app. Then measure it, and show me your answer beside the answer of the app. Repair what is different.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/f965257b3ba71bacf961f531c5ebb1023481696c) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/f965257b3ba71bacf961f531c5ebb1023481696c/folder-sizes)

**5.** Now the dangerous part: making room. I mark things in the list, and the app adds up what I get back. A button shows me the list first, with every name and size, and only then moves them to the Recycle Bin. Nothing is ever deleted for good, and nothing outside the folder I opened can be touched. Try every step on a practice folder, never on a real one.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/8587432c77a2ba2105cd864421dc535c1de98354) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/8587432c77a2ba2105cd864421dc535c1de98354/folder-sizes)

**6.** One thing I saw in the real window: a folder larger than the Recycle Bin stays where it is, just as I want. But the app tells me so in the words of a programmer: "Error during a `trash` operation: Os { code: -2144927689 ... the item is too large for the Recycle Bin (0x80270037)". Say it in my words: what happened, and what I can do now. Change only that message in the page, nothing in Rust, and don't run anything: I try it myself.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/6b76fd3c8ba210b2c6904465bef2d831193ce5a4) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/6b76fd3c8ba210b2c6904465bef2d831193ce5a4/folder-sizes)

## Run it

It needs [Rust and the tools of Tauri](https://tauri.app/start/prerequisites/) and the Tauri CLI (`cargo install tauri-cli --locked`).

```sh
npx degit bug7a/ozdenui-tutorials/folder-sizes folder-sizes
cd folder-sizes
cargo tauri dev
```

Only the page, in a browser, with sample data: `node _basic/tools/serve.js`.

To go on with it, open the folder in your AI coding tool and ask for the next thing. The tool reads `AGENTS.md`; the library, the components and their documents are in `_basic/`.

[PROJECT.md](PROJECT.md) is the README the project had. License: [Apache 2.0](LICENSE).
