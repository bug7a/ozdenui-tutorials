# A desktop app for Markdown notes

A desktop app that opens and writes real files, made with seven requests and no line of code by hand. Before it may touch a file, four rules: the window first, say what it may touch, ask "what if", and try the real window yourself.

- **Its window in your browser:** https://bug7a.github.io/ozdenui-tutorials/markdown-notes/ (sample data: only the real app reads and writes files)
- **The video:** "Would you let an AI app write to your real files?", soon on [@js-components](https://www.youtube.com/@js-components)

An AI coding tool (Claude Code, Opus) wrote the code with the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills): 7 requests, 96 minutes of its work. The code is as the tool left it; only this README and the license were added.

## The requests

Each request is one commit, so you can see what it changed.

**1.** Build a desktop app for my notes, with OzdenUI and Tauri. The notes are Markdown files in one folder. The list of the notes stands at the left, the text I write in the middle, and beside it the same text as a finished page. Make only the window for now, with eight sample notes, so I can look at it. No real files yet. No questions: where something is open, choose, and tell me what you chose.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/49cf951da3eb25ec05c4f47cb36e828b3d3844e2) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/49cf951da3eb25ec05c4f47cb36e828b3d3844e2/markdown-notes)

**2.** I see two things. When I scroll a long note, the page on the right stays at the top. Make it follow the text. And a note I change gets a new time, but it keeps its old place in the list. Move it to the top. Change nothing else.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/564e0f239123924711006b1b4f8a7fb86d7a9613) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/564e0f239123924711006b1b4f8a7fb86d7a9613/markdown-notes)

**3.** Next, my real notes. A button lets me choose the folder, and the app remembers it. It may read the .md files in that folder, and nothing else on my computer. A click on a note opens it. No saving yet.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/4d75062d5c230821c26a585a84f123831a292b41) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/4d75062d5c230821c26a585a84f123831a292b41/markdown-notes)

**4.** Next, saving. Ctrl S writes the open note back into its file, and a dot in the list marks a note that is not saved yet. New note asks for a name. The app never deletes a file, and it never writes over a note that is already there.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/a343aa3d3e4e582d823f77c01e6e8acca9b1e56f) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/a343aa3d3e4e582d823f77c01e6e8acca9b1e56f/markdown-notes)

**5.** Don't change anything now, only answer. What happens to my text in these cases? I close the window while a note is not saved. Another program changes the file while I have it open. I choose another folder in the middle of a sentence. Tell me where I lose words.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/9004a35dda1f84b4f619a6ca70856ed544ecb0b1) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/9004a35dda1f84b4f619a6ca70856ed544ecb0b1/markdown-notes)

**6.** Then one more rule: the app never throws words away without asking. Closing the window, or choosing another folder, asks me first: save all, don't save, or cancel. When a save is refused, I choose: open the text of the file, or keep mine as a new note. Try each one.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/bcbe5e7fefc9cc5050303ea0dd37cdbb18592aab) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/bcbe5e7fefc9cc5050303ea0dd37cdbb18592aab/markdown-notes)

**7.** I tried it in the real window, with a test folder. After "Keep mine", two notes in the list are called Groceries, and I can't tell them apart. Fix that. The program file is still named tauri-starter: name it notes. Then build the installer, and tell me what only I can try.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/5e92c4057875dde81c1663730740b0872eb80fd4) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/5e92c4057875dde81c1663730740b0872eb80fd4/markdown-notes)

## Run it

It needs [Rust and the tools of Tauri](https://tauri.app/start/prerequisites/) and the Tauri CLI (`cargo install tauri-cli --locked`).

```sh
npx degit bug7a/ozdenui-tutorials/markdown-notes markdown-notes
cd markdown-notes
cargo tauri dev
```

Only the page, in a browser, with sample data: `node _basic/tools/serve.js`.

To go on with it, open the folder in your AI coding tool and ask for the next thing. The tool reads `AGENTS.md`; the library, the components and their documents are in `_basic/`.

[PROJECT.md](PROJECT.md) is the README the project had. License: [Apache 2.0](LICENSE).
