---
name: ozdenui
description: Build user interfaces with OzdenUI, the ready components of basic.js (the whole UI in plain JavaScript, no HTML markup, no CSS, no build step), as a web page or web app, a desktop window from Python, Go or Ruby, an app under a Jupyter notebook cell, or a desktop app with Tauri. Use when the user names OzdenUI or basic.js, or the project already uses them (a _basic/ folder, basic.js in a script tag, the ozdenui package, module or gem).
license: Apache-2.0
metadata:
  author: Bugra Ozden
  homepage: https://bug7a.github.io/js-components/
---

# OzdenUI

OzdenUI is a kit of ready UI components (lists, tables, trees, side panels, dialogs, fields, charts...) on
**basic.js**, a small library that builds the whole interface in plain JavaScript. Every kit of the family brings
its own rules for an AI coding tool, written for the version that is installed. This skill finds the right kit,
starts the project and sends you to those rules. **Do not write OzdenUI code from memory:** names change between
versions, and the installed rules are always right for the installed code. When they and this file differ, they win.

## 1. Pick the kit by where the interface runs

| The interface runs... | Start | Its rules |
|---|---|---|
| in a browser: a site, a web app, an admin panel, a mobile web app | `npm create basicjs@latest <folder>` | `AGENTS.md` of the new project |
| in a desktop window of a Python program | `pip install ozdenui` | `python -m ozdenui agents --print` |
| in a desktop window of a Go program | `go get github.com/bug7a/ozdenui-go` | `go run github.com/bug7a/ozdenui-go/cmd/ozdenui agents --print` (the version in `go.mod`) |
| in a desktop window of a Ruby program | `gem install ozdenui` | `ozdenui agents --print` |
| under a cell of a Jupyter notebook | `pip install ozdenui-jupyter` | `python -m ozdenui_jupyter agents --print` |
| as a desktop app with an installer (Tauri) | `npm create basicjs@latest <folder> -- --template tauri` | `AGENTS.md` of the new project |

Where the interface runs decides, not the language of the rest of the project: "a browser admin panel for my Python
API" is the web kit, "a window with a file picker for my Python script" is the Python kit. A request that names no
place (no desktop program, script, notebook or installer) is a browser app: take the web kit and say so in the
questions of step 2, so the user can change it in the same answer.

## 2. Ask first: a new project only

Before you start a new project, ask the user a few questions in one round: the project fits them better, and the
options show them what the kit can do. Not for a change in a project that exists.

- Ask only what the request leaves open ("a dark booking app" answers 1 and 2). Ask nothing when the user's
  instructions (your tool gave them to you already: do not look for the file) or the request say so, or when you know
  that no one can answer: take the recommended answers and name them in your report.
- One round: with the question tool of your coding tool when it has one, else as a numbered list in your message (the
  user answers "1A 2B"), then wait for the answer. A is the recommended option; say so.

| | Question | Options |
|---|---|---|
| 1 | Where to start (web) | A. An empty project, with every component · B. A mobile app template: `shop`, `booking`, `coffee-shop`, `starter` (tabs, pages, a side menu) · C. An admin panel (`panel`) · D. Web forms (`forms`) |
| 2 | The look | A. Light · B. Dark · C. Follows the system (Python, Go, Ruby, Jupyter) · D. Minimal, light or dark (web: the dark one also in four colored themes: Night blue, Warm brown, Forest green, Deep teal) · or a main color of their own (a word or a hex code; on the web it comes with the minimal look) |
| 3 | The screen (web) | A. Phone and desktop · B. Phone first · C. Desktop first |

**Minimal** is the second look of the kit: small controls and thin lines, every component drawn as one family, more
data on a screen. When people work in the app, mostly on a computer (it manages data: customers, orders, stock, a
database; an admin panel, a dashboard, an editor), D is the recommended answer of question 2: say so with that reason
in a few words. "Dark" or "light" in the request does not answer it: still offer D, in that tone. When no one can
answer, take D for such an app (light, or the tone of the request), and say in your report why and that the default
look is bigger and softer. For any other app take A, or the tone of the request. For a landing page, a shop, a game or
a phone app leave D out, in the questions and in the report: its controls are small for a finger. The `AGENTS.md` of a
web project says how each look is used: the look is chosen here, so do not ask for it or choose it again when you read
it.

## 3. Start the project

**Web and Tauri**

- An empty current folder, or one with only `.git` and the skill (`.claude/`, `.agents/`, `skills-lock.json`):
  make the project in it, `npm create basicjs@latest .`, so the skill and the project stay together. A folder with
  other files: the command stops; make the project in a new subfolder named after the app and work there.
- A ready template when the request is one of them, or the user chose one: `--template shop`, `booking`, `coffee-shop`, `classic`,
  `starter` (mobile apps), `panel` (an admin panel), `forms` (web forms). `npm create basicjs@latest -- --list`
  lists them. Anything else: no template; the plain project has every component.
- A project that already has `_basic/`: do not create a new one. Read its `AGENTS.md`.
  `npx create-basicjs@latest update` brings a newer kit. When it writes `AGENTS.new.md`, the `AGENTS.md` of the
  project still has the rules of the old kit: take the new rules into it, keep what the user wrote there, then delete
  `AGENTS.new.md`.

**Python, Go, Ruby, Jupyter**

- Install the package into the project's environment, then run its `agents` command without `--print` once: it
  writes the rules into `AGENTS.md` (`agents CLAUDE.md`: into that file), so the next session has them too.

## 4. Read the rules, then build

1. Read the whole `AGENTS.md` (or the printed rules) before the first line of code. They name the component for each
   need, its default look, and the mistakes that are easy to make.
2. Pick the piece for each part: **a component for a control, plain objects for the view.** A ready component for
   what has behavior that is hard to get right: a field to type in, a choice from a list, a dialog, a bubble, tabs, a
   table to sort and filter, a list with selection and keys, a date or a color picker, a page that scrolls. Its
   keys, focus and states are done and tested (web and Tauri: find it in `_basic/docs/component-index.md`, read its
   `_basic/docs/api/<name>.md` for the params, and copy the usage of its example in `_basic/examples/`). Plain basic.js objects (`Box`, `Label`, `Icon`, the groups) for
   the rest: the layout, cards, headers, texts and pictures, a view of the project's own, things repeated many
   times. They are lighter and take any look. A component that needs many style keys to look as the page wants is
   the wrong piece: draw that part with plain objects. A plain object that can be pressed gets what a button has:
   the role of a button, a place in the Tab order, Enter and Space, a hover and a press look.
3. Build what the user asked for, not a template that is close to it.
4. Make it fast, and let it answer the hand. What is repeated many times (cards, tiles, a button in every row) is
   made once: a search or a filter hides and shows it, and a view opened again is shown, not made again (unless its
   content must be fresh at every open). Hundreds of the same button are a light button (the kit's own when its rules
   name one, or a group with an icon and a label, its hover and press in one CSS rule), not the kit's full button.
   Tiles and cards that open something show the mouse and the press: a hover color, a small grow, a small press-in,
   about 0.2 s. When the installed rules name a way for these, follow them.

## 5. Check what you made

Look at the result before you say it is done; the tools give pictures, so look at them.

- Web: `node _basic/tools/check.js` after every change. It opens the pages at 390 px and 1200 px and lists errors,
  missing files, cut text and things off the screen. Fix every line, then look at the pictures in `.check/`.
- Tauri: `node _basic/tools/check.js` too (the page with its sample data, at the sizes of its window), then `cargo test`
  and the window check of its `AGENTS.md`: only the real window shows that the page and Rust understand each other.
- Python: `python -m ozdenui look app.py`. Go: `OZDENUI_LOOK=app.png go run .`. Ruby:
  `OZDENUI_LOOK=app.png ruby app.rb`. Jupyter: `python -m ozdenui_jupyter look notebook.ipynb`.
- **Say that something works only when you tried it.** A picture shows the look, not what a click does. Do every verb of
  the request once, as the user will (sort, search, save, delete...), and look at what changed. In your report, name
  what you did not try.
- Tell the user how to open it. Web: `node _basic/tools/serve.js` in the project folder (pages that read files do not
  work from `file://`; a project made before December 2026 has no `serve.js`: `npx serve`); `node _basic/tools/build.js` makes the site to publish in `dist/`.
- At the end of the first job of a new project, two short lines more: the ready components you used, by name (so the
  user learns them), and the guide of requests that work for the next ones:
  https://github.com/bug7a/ozdenui-skills/blob/main/PROMPTS.md

## Links

- Components and live examples: https://bug7a.github.io/js-components/
- basic.js: https://bug7a.github.io/basic.js/
- Python https://bug7a.github.io/ozdenui-python/ · Go https://bug7a.github.io/ozdenui-go/ ·
  Ruby https://bug7a.github.io/ozdenui-ruby/ · Jupyter https://bug7a.github.io/ozdenui-jupyter/ ·
  Tauri https://bug7a.github.io/ozdenui-tauri-template/
