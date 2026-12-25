/* Bismillah */

/*

backend.js - Notes (OzdenUI for Tauri)

BACKEND: the bridge between the page and the Rust side of the app.

- In the app (cargo tauri dev, or the built app): window.__TAURI__.core.invoke() runs a command of
  src-tauri/src/ (a #[tauri::command]) and gives a promise of its answer. An Err of Rust rejects the promise.
- In a browser (node _basic/tools/serve.js): the same answers from samples, so the page can be drawn without Rust.
  Backend.isInApp() tells which one.

THE NOTES: in the app, the .md files of the folder the person chose (Ctrl + S writes one back, New note makes one;
no file is ever deleted or written over by a new note). In a browser, the eight samples below, kept in the page.

A name of two words is written in two ways: show_hidden in Rust is showHidden in the page (Tauri changes it).

Started Date: December 2026

*/

"use strict";

const Backend = {};

Backend.isInApp = function () {
    return Boolean(window.__TAURI__);
};

// handler(payload) runs for every event of this name that Rust sends. USAGE: Backend.listen("note-changed", showNote)
Backend.listen = function (eventName, handler) {
    if (!Backend.isInApp()) return;
    window.__TAURI__.event.listen(eventName, function (event) {
        handler(event.payload);
    });
};

// *** THE NOTES (src-tauri/src/files.rs). The page never names a folder or a path: Rust keeps the folder the person
// chose, and a note is asked for by its file name.

// The notes of the kept folder, or null when no folder is chosen yet. The answer:
// { name, path, total, notes: [{ name: "welcome.md", modified: 1766650000000, head: "# Welcome...", isWhole: true }] }
// head: the first 4 KB of the text (all of it when isWhole); readNote() gives the whole text.
Backend.listNotes = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.sampleFolder());
    return window.__TAURI__.core.invoke("list_notes");
};
// USAGE: Backend.listNotes().then(showFolder).catch(showError)

// The folder dialog of the system (Rust opens it). The chosen folder is kept and its notes come as in listNotes().
// null: the dialog was closed with Cancel.
Backend.chooseNotesFolder = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.sampleFolder());
    return window.__TAURI__.core.invoke("choose_notes_folder");
};

// The whole text of a note of the folder, by its file name. The answer: { text, modified } (its time on the disk)
Backend.readNote = function (name) {
    if (!Backend.isInApp()) return Backend.readSampleNote(name);
    return window.__TAURI__.core.invoke("read_note", { name: name });
};
// USAGE: Backend.readNote("groceries.md").then(showText)

// Writes the text into the note. modified: its time on the disk that the page knows (readNote, listNotes, the last
// saveNote). The answer: { status: "saved", name, modified } (the new time), or nothing written:
// { status: "changedOnDisk" } (another program changed the file after that) or { status: "missing" } (the file is
// not there any more)
Backend.saveNote = function (name, text, modified) {
    if (!Backend.isInApp()) return Backend.saveSampleNote(name, text, modified);
    return window.__TAURI__.core.invoke("save_note", { name: name, text: text, modified: modified });
};
// USAGE: Backend.saveNote(note.name, note.text, note.savedTime).then(showSaved).catch(showError)

// A new note in the folder. Rust says no when a file has its name. The answer: { name, modified }
Backend.createNote = function (name, text) {
    if (!Backend.isInApp()) return Backend.createSampleNote(name, text);
    return window.__TAURI__.core.invoke("create_note", { name: name, text: text });
};

// *** CLOSING (src-tauri/src/closing.rs): a window with notes that are not saved asks before it closes

// Rust stops the close of the window (and Quit on macOS) while this is true, and sends "close-asked"
Backend.setUnsaved = function (hasUnsaved) {
    if (!Backend.isInApp()) return Promise.resolve();
    return window.__TAURI__.core.invoke("set_unsaved", { hasUnsaved: hasUnsaved });
};

// After the person answered: the window closes (the app ends)
Backend.closeWindow = function () {
    if (!Backend.isInApp()) return Promise.resolve();
    return window.__TAURI__.core.invoke("close_window");
};

// *** THE THEME (src-tauri/src/theme.rs): "system", "light" or "dark". Rust keeps the choice, so the window opens in its
// color at the next start, and the window takes the look at once. theme.js has the button and draws the page again.

Backend.getTheme = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.getSampleTheme());
    return window.__TAURI__.core.invoke("get_theme");
};

Backend.setTheme = function (theme) {
    if (!Backend.isInApp()) return Backend.setSampleTheme(theme);
    return window.__TAURI__.core.invoke("set_theme", { theme: theme });
};
// USAGE: Backend.setTheme("dark").then(Theme.follow)

// Is the page dark now? The page follows its window, and the window follows the system or the choice.
Backend.DARK_LOOK = window.matchMedia("(prefers-color-scheme: dark)");
Backend.isDark = function () {
    const sampleTheme = Backend.isInApp() ? "system" : Backend.getSampleTheme();
    if (sampleTheme != "system") return sampleTheme == "dark";
    return Backend.DARK_LOOK.matches;
};

// *** A SAMPLE THEME (in a browser): kept until the tab is closed

Backend.SAMPLE_THEME_KEY = "sample-theme";

Backend.getSampleTheme = function () {
    return sessionStorage.getItem(Backend.SAMPLE_THEME_KEY) || "system";
};

Backend.setSampleTheme = function (theme) {
    sessionStorage.setItem(Backend.SAMPLE_THEME_KEY, theme);
    return Promise.resolve();
};

// *** THE SAMPLE NOTES: eight Markdown files, each with the time it was changed (hours before now)

Backend.HOUR = 60 * 60 * 1000; // ms

// The sample folder of a browser: name -> { text, modified }, made once, kept until the page is loaded again
Backend.sampleFiles = null;

Backend.sampleFilesNow = function () {
    if (Backend.sampleFiles) return Backend.sampleFiles;
    const now = Date.now();
    Backend.sampleFiles = new Map(Backend.SAMPLE_NOTES.map(function (note) {
        return [note.name, { text: note.lines.join("\n"), modified: Math.round(now - note.hoursAgo * Backend.HOUR) }];
    }));
    return Backend.sampleFiles;
};

// The same answer as list_notes, for the sample folder (in a browser)
Backend.sampleFolder = function () {
    const notes = Array.from(Backend.sampleFilesNow(), function (entry) {
        return { name: entry[0], modified: entry[1].modified, head: entry[1].text, isWhole: true };
    });
    return { name: "Sample notes", path: "", notes: notes, total: notes.length };
};

Backend.readSampleNote = function (name) {
    const file = Backend.sampleFilesNow().get(name);
    if (!file) return Promise.reject(name + ": not a note of the folder");
    return Promise.resolve({ text: file.text, modified: file.modified });
};

Backend.saveSampleNote = function (name, text, modified) {
    const file = Backend.sampleFilesNow().get(name);
    if (!file) return Promise.resolve({ status: "missing" });
    if (file.modified != modified) return Promise.resolve({ status: "changedOnDisk" });
    file.text = text;
    file.modified = Date.now();
    return Promise.resolve({ status: "saved", name: name, modified: file.modified });
};

// The change of "another program" in a browser (the check views of app.js)
Backend.changeSampleFile = function (name, text) {
    const file = Backend.sampleFilesNow().get(name);
    file.text = text;
    file.modified = Date.now() + 1;
};

Backend.createSampleNote = function (name, text) {
    const files = Backend.sampleFilesNow();
    const isTaken = Array.from(files.keys()).some(function (taken) { return taken.toLowerCase() == name.toLowerCase(); });
    if (isTaken) return Promise.reject(name + ": a note with this name is there already");
    files.set(name, { text: text, modified: Date.now() });
    return Promise.resolve({ name: name, modified: files.get(name).modified });
};

Backend.SAMPLE_NOTES = [
    {
        name: "welcome.md",
        hoursAgo: 0.2,
        lines: [
            "# Welcome to Notes",
            "",
            "Every note is a **Markdown** file in one folder. The list of the notes is on the left, the text you write in the middle, and the same text as a finished page on the right.",
            "",
            "## Try it",
            "",
            "- Write in the middle: the page on the right follows you.",
            "- Search the notes with the box over the list.",
            "- Drag the lines between the areas to give one of them more room.",
            "- *Cmd + F* in the text finds and replaces.",
            "",
            "> These are sample notes. Nothing is written to a file yet.",
            "",
            "Markdown in short: `# a heading`, `**bold**`, `*italic*`, `- a list`, `[a link](https://commonmark.org/help/)`.",
        ],
    },
    {
        name: "groceries.md",
        hoursAgo: 3,
        lines: [
            "# Groceries",
            "",
            "## Market on Saturday",
            "",
            "- [x] Tomatoes, 1 kg",
            "- [x] Fresh parsley",
            "- [ ] Lemons",
            "- [ ] White cheese",
            "- [ ] Olives, the small black ones",
            "",
            "## Bakery",
            "",
            "- [ ] Two loaves of sourdough",
            "- [ ] Simit for breakfast",
        ],
    },
    {
        name: "team-meeting-22-december.md",
        hoursAgo: 52,
        lines: [
            "# Team meeting, 22 December",
            "",
            "**There:** Elif, Can, Deniz, me",
            "",
            "## Decisions",
            "",
            "1. The new release goes out on **8 January**.",
            "2. The old export stays one more version, then it goes.",
            "3. Every bug of the tracker gets an owner this week.",
            "",
            "## Open questions",
            "",
            "- Who writes the release notes?",
            "- Do we keep the beta channel?",
            "",
            "> \"Small releases, often.\" (Deniz)",
        ],
    },
    {
        name: "reading-list.md",
        hoursAgo: 75,
        lines: [
            "# Reading list",
            "",
            "| Book | Author | State |",
            "|---|---|---|",
            "| The Name of the Rose | Umberto Eco | Reading |",
            "| Snow | Orhan Pamuk | Next |",
            "| Thinking in Systems | Donella Meadows | Done |",
            "| The Design of Everyday Things | Don Norman | Done |",
            "",
            "Notes of *Thinking in Systems*: a system is more than the sum of its parts; look at the ~~events~~ **structure** behind the events.",
        ],
    },
    {
        name: "trip-to-izmir.md",
        hoursAgo: 120,
        lines: [
            "# Trip to İzmir",
            "",
            "**When:** 14 to 18 February",
            "",
            "## Plan",
            "",
            "### Day 1",
            "- The ferry from Karşıyaka to Konak",
            "- The clock tower and Kemeraltı market",
            "",
            "### Day 2",
            "- Ephesus, early in the morning before the heat",
            "- Dinner in Şirince",
            "",
            "### Day 3",
            "- Alaçatı and the windmills",
            "",
            "---",
            "",
            "Bring: a light jacket, the camera, cash for the market.",
        ],
    },
    {
        name: "lentil-soup.md",
        hoursAgo: 190,
        lines: [
            "# Lentil soup",
            "",
            "For four bowls, in 40 minutes.",
            "",
            "## Ingredients",
            "",
            "- 1 cup of red lentils",
            "- 1 onion, 1 carrot, 1 potato",
            "- 1 spoon of tomato paste",
            "- 6 cups of water or stock",
            "- Butter, red pepper flakes, dried mint",
            "",
            "## Steps",
            "",
            "1. Fry the onion in a little oil until it is soft.",
            "2. Add the carrot, the potato, the paste and the washed lentils.",
            "3. Pour the water and cook it for 30 minutes.",
            "4. Blend it smooth, add salt.",
            "5. Melt the butter with the pepper and the mint, and pour it over each bowl.",
            "",
            "Serve with **lemon**.",
        ],
    },
    {
        name: "shell-snippets.md",
        hoursAgo: 340,
        lines: [
            "# Shell snippets",
            "",
            "The commands I always look for.",
            "",
            "## The largest files of a folder",
            "",
            "```bash",
            "du -ah . | sort -rh | head -20",
            "```",
            "",
            "## Find a text in the files",
            "",
            "```bash",
            "grep -rn \"TODO\" --include=\"*.js\" .",
            "```",
            "",
            "## A quick web server for a folder",
            "",
            "```python",
            "# python3 -m http.server 8000",
            "import http.server",
            "http.server.test(HandlerClass=http.server.SimpleHTTPRequestHandler, port=8000)",
            "```",
        ],
    },
    {
        name: "ideas.md",
        hoursAgo: 600,
        lines: [
            "# Ideas",
            "",
            "Things to make one day, in no order.",
            "",
            "- **A plant diary:** a photo a week, and the app draws how the plant grew.",
            "- **A board game night planner**",
            "  - who comes, which games",
            "  - a vote for the first game",
            "- A small app that reads my notes aloud on the way to work.",
            "- ~~A new to-do app~~ I have enough of them.",
            "",
            "*Write first, judge later.*",
        ],
    },
];
