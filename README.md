# OzdenUI Tutorials

Projects built with an AI coding tool and [OzdenUI](https://bug7a.github.io/js-components/), one request at a time. Each
one belongs to a video of [@js-components](https://www.youtube.com/@js-components) that shows how it was asked for: what was
requested, what came back, what was wrong, and what to say next.

| Project | What it is | Live | Requests | Video |
| :--- | :--- | :--- | ---: | :--- |
| [A dashboard for a flower shop](orders-dashboard) | Web | [Try it](https://bug7a.github.io/ozdenui-tutorials/orders-dashboard/) | 8 | "Why does your AI app fall apart after the first prompt?", soon on [@js-components](https://www.youtube.com/@js-components) |
| [A desktop app for Markdown notes](markdown-notes) | Desktop app (Tauri) | [Its window](https://bug7a.github.io/ozdenui-tutorials/markdown-notes/) | 7 | "Would you let an AI app write to your real files?", soon on [@js-components](https://www.youtube.com/@js-components) |
| [A booking page for a barber shop](booking-page) | Web | [Try it](https://bug7a.github.io/ozdenui-tutorials/booking-page/) | 6 | "I gave an AI one photo. Six requests later: a booking page", soon on [@js-components](https://www.youtube.com/@js-components) |
| [A desktop app that shows what fills a disk, and makes room](folder-sizes) | Desktop app (Tauri) | [Its window](https://bug7a.github.io/ozdenui-tutorials/folder-sizes/) | 6 | "An AI built an app that can remove my files. Why I trust it", soon on [@js-components](https://www.youtube.com/@js-components) |
| [A habit tracker for my phone](habit-tracker) | Web | [Try it](https://bug7a.github.io/ozdenui-tutorials/habit-tracker/) | 10 | "Build a habit tracker with AI, and undo any step in 24 seconds", soon on [@js-components](https://www.youtube.com/@js-components) |
| [A desktop app that makes photos small enough for an email](image-resizer) | Desktop app (Tauri) | [Its window](https://bug7a.github.io/ozdenui-tutorials/image-resizer/) | 5 | "Which photo is 19x smaller? I let AI choose, then used my eyes", soon on [@js-components](https://www.youtube.com/@js-components) |
| [A drag-and-drop board for a small band](kanban-board) | Web | [Try it](https://bug7a.github.io/ozdenui-tutorials/kanban-board/) | 8 | "Build a drag-and-drop board with AI: first ask how a drag can end", soon on [@js-components](https://www.youtube.com/@js-components) |
| [A shelf for the things you copy](clipboard-shelf) | Desktop app (Tauri) | [Its window](https://bug7a.github.io/ozdenui-tutorials/clipboard-shelf/) | 5 | "This AI-built app sees all I copy. Did it keep my password?", soon on [@js-components](https://www.youtube.com/@js-components) |
| [An invoice maker for a bicycle repair shop](invoice-maker) | Web | [Try it](https://bug7a.github.io/ozdenui-tutorials/invoice-maker/) | 7 | "My AI-built invoice app was 7 dollars off, and it made no mistake", soon on [@js-components](https://www.youtube.com/@js-components) |
| [A viewer for very large CSV files](csv-viewer) | Desktop app (Tauri) | [Its window](https://bug7a.github.io/ozdenui-tutorials/csv-viewer/) | 4 | "One quote mark hid 4 million rows. My AI-built app said nothing", soon on [@js-components](https://www.youtube.com/@js-components) |

## How to read a project

- Its folder has the finished code and a README with every request, word for word.
- **Each request is one commit.** Open "What it changed" beside a request to see what the tool did with it.
- The code is as the tool left it, so you see what you would get. If something small was changed by hand, the README of
  the project names it.

## Take one project

```sh
npx degit bug7a/ozdenui-tutorials/booking-page my-app
cd my-app
node _basic/tools/serve.js
```

## Build your own

Install the skill in an empty folder and describe your app. It works in Claude Code, Codex, Cursor and others.

```sh
npx skills add bug7a/ozdenui-skills --skill ozdenui
```

Requests that work: [PROMPTS.md](https://github.com/bug7a/ozdenui-skills/blob/main/PROMPTS.md).

## License

[Apache 2.0](LICENSE). The shops, the people and the data in the projects are made up. OzdenUI is made by Buğra Özden,
developed with the help of Claude Code (Anthropic).
