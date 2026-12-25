/* Bismillah */

/*

window-check.js - Notes (OzdenUI for Tauri)

THE WINDOW CHECK: this script plays the page in the real window of the app and tells Rust what it saw.
Run it in src-tauri/:  cargo run --features window-check
Rust (src-tauri/src/check.rs) makes a folder of notes and keeps it as the chosen folder (window.CHECK: its name, the
name of a note with an HTML tag in it, the name of a note next to the folder that must not be read), runs this script
when the page is loaded, prints its lines and closes the app. The exit code is 0 when no line failed.
In the folder: "a-note.MD", "b-note.md", "long.md" (longer than the part the list gets), the tag note, and what is not
a note: "other.txt", ".hidden.md", "inside/deep.md" and, not on Windows, "link.md" (a link to the note outside).
The errors of the page are kept by check.rs from its first line (window.CHECK_PAGE_ERRORS), also the ones of its load.

A CHECK OF YOUR OWN: add a step to WindowCheck.run() below. A step waits for what the page shows
(await WindowCheck.until(...)) and says what it saw (WindowCheck.expect(...)).
It must not open a dialog of the system: that waits for a person.
The last step chooses another theme, so the page is loaded again and this script runs a second time: the lines of the
first run come with it (WindowCheck.KEPT_KEY), and WindowCheck.runInNewLook() looks at the new page.

Started Date: November 2026

*/

"use strict";

const WindowCheck = {};

WindowCheck.WAIT_LIMIT = 10000; // ms: the longest wait for one step
WindowCheck.WAIT_STEP = 50; // ms
WindowCheck.KEPT_KEY = "window-check"; // sessionStorage: { lines, failed, theme, ... } for the page in its other look
WindowCheck.NOTE_NAMES = ["a-note.MD", "b-note.md", "long.md"];
WindowCheck.CHANGED_TITLE = "B, changed";
WindowCheck.kept = {}; // what a step leaves for the second run
WindowCheck.lines = [];
WindowCheck.failed = 0;
// WHY from check.rs: it keeps the errors of the page from its first line, also the ones while the page loaded
WindowCheck.pageErrors = window.CHECK_PAGE_ERRORS || [];

// USAGE: WindowCheck.expect(notes.length == 3, "the notes are listed")
WindowCheck.expect = function (isTrue, text) {
    WindowCheck.lines.push((isTrue ? "PASS " : "FAIL ") + text);
    if (!isTrue) WindowCheck.failed++;
};

// Waits until isReady() is true. A step that never comes is a FAIL line, and the check goes on.
WindowCheck.until = function (isReady, text) {
    return new Promise(function (resolve) {
        const started = Date.now();
        const look = function () {
            if (isReady()) return resolve(true);
            if (Date.now() - started > WindowCheck.WAIT_LIMIT) {
                WindowCheck.expect(false, "waited " + (WindowCheck.WAIT_LIMIT / 1000) + " s for: " + text);
                return resolve(false);
            }
            setTimeout(look, WindowCheck.WAIT_STEP);
        };
        look();
    });
};

WindowCheck.LONG_PARTS = 30;

// A note taller than the window: "# A long note", then 30 parts with a heading and a line
WindowCheck.longText = function () {
    const parts = [];
    for (let i = 1; i <= WindowCheck.LONG_PARTS; i++) parts.push("## Part " + i + "\n\nA long note: the page follows the text.");
    return "# A long note\n\n" + parts.join("\n\n");
};

WindowCheck.previewShows = function (text) {
    return preview.elem.textContent.includes(text);
};

WindowCheck.rowTitleOf = function (key) {
    const row = noteList.getRow(key);
    return row ? row.lblTitle.elem.textContent : "";
};

// The names of the listed notes, in the order of the letters
WindowCheck.listedNames = function () {
    return notes.map(function (note) { return note.name; }).sort();
};

WindowCheck.isOpen = function (key) {
    return Boolean(openNote) && openNote.key == key && openNote.isLoaded && editor.getValue() == openNote.text;
};

// A click on a note: it is read (Rust) and shown in the editor
WindowCheck.open = function (key) {
    noteList.select(key);
    return WindowCheck.until(function () { return WindowCheck.isOpen(key); }, "the note " + key);
};

// The person writes: the editor gets a new text, and the page follows it after the changeDelay of the editor
WindowCheck.write = function (text, shownText) {
    editor.setValue(text);
    return WindowCheck.until(function () { return WindowCheck.previewShows(shownText); }, "the page of the text " + shownText);
};

WindowCheck.hasDot = function (key) {
    const row = noteList.getRow(key);
    return Boolean(row) && row.dot.elem.style.display == "block";
};

// Ctrl + S, as the person presses it
WindowCheck.pressSave = function () {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "s", ctrlKey: true, bubbles: true }));
};

// New note, then the name typed into the dialog, then Create
WindowCheck.typeNewNoteName = async function (name) {
    createNote();
    await WindowCheck.until(function () { return Boolean(newNoteDialog) && newNoteDialog.isOpen() && Boolean(newNoteDialog.elem.querySelector("input")); }, "the dialog of New note");
    const input = newNoteDialog.elem.querySelector("input");
    input.value = name;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    newNoteDialog.getButton("create").elem.click();
};

// The text of the error of a call that must fail ("" when it did not fail)
WindowCheck.errorOf = function (promise) {
    return promise.then(function () { return ""; }, function (error) { return String(error) || "an error"; });
};

// A style that the code of the page makes (basic.js and the components do) must pass the security policy
WindowCheck.isCodeStyleApplied = function () {
    const style = document.createElement("style");
    style.textContent = ".window-check-probe { width: 7px; }";
    const probe = document.createElement("div");
    probe.className = "window-check-probe";
    document.head.appendChild(style);
    document.body.appendChild(probe);
    const isApplied = getComputedStyle(probe).width == "7px";
    style.remove();
    probe.remove();
    return isApplied;
};

const runText = function () {
    try {
        return new Function("return 1")() == 1;
    } catch (error) {
        return false;
    }
};

// The security policy lets no text run as code (no 'unsafe-eval'): where it does, the policy is off
// WHY in a timer: Rust gives this script to the window as a text (webview.eval), and in WebView2 (Windows) a text may
// still run as code until the first wait of the script is over.
WindowCheck.canRunTextAsCode = function () {
    return new Promise(function (resolve) {
        setTimeout(function () { resolve(runText()); }, 0);
    });
};

// WHY getAttribute: an icon that has no file yet is not a broken picture
WindowCheck.pictures = function () {
    return Array.from(document.images).filter(function (image) {
        return Boolean(image.getAttribute("src"));
    });
};

WindowCheck.brokenPictureCount = function () {
    return WindowCheck.pictures().filter(function (image) {
        return image.complete && image.naturalWidth == 0;
    }).length;
};

WindowCheck.run = async function () {

    // The page in the app, with the notes of the kept folder
    WindowCheck.expect(Backend.isInApp(), "the page runs in the app (window.__TAURI__)");
    await WindowCheck.until(function () { return Boolean(openNote) && openNote.isLoaded; }, "the first note");
    const expectedNames = WindowCheck.NOTE_NAMES.slice();
    if (CHECK.tagName) expectedNames.push(CHECK.tagName);
    expectedNames.sort();
    const listedNames = WindowCheck.listedNames();
    WindowCheck.expect(listedNames.join(", ") == expectedNames.join(", "), "only the .md files right in the folder are notes (no .txt, hidden file, folder inside or link): " + listedNames.join(", "));
    WindowCheck.expect(lblFolderName.elem.textContent == CHECK.folderName, "the list shows the name of the kept folder: " + lblFolderName.elem.textContent);
    // The content security policy of tauri.conf.json (app.security.csp): it is on, and the page works with it
    WindowCheck.expect(!await WindowCheck.canRunTextAsCode(), "the security policy is on (a text does not run as code)");
    WindowCheck.expect(WindowCheck.isCodeStyleApplied(), "a style made by the code is applied (style-src of the security policy)");
    const pictureCount = WindowCheck.pictures().length;
    const brokenCount = WindowCheck.brokenPictureCount();
    WindowCheck.expect(pictureCount > 0 && brokenCount == 0, "the icons are drawn (img-src of the security policy): " + pictureCount + " pictures, " + brokenCount + " broken");

    // A click opens a note: a long one comes whole only then
    await WindowCheck.open("a-note.MD");
    WindowCheck.expect(editor.getValue() == "# A note\n\nThe text of A." && WindowCheck.previewShows("The text of A."), "a click on a note shows its text in the editor and the page");
    // WHY a new list: the page may have opened the long note already (it is the newest one of the check folder)
    const listedAgain = await Backend.listNotes();
    const longFile = listedAgain.notes.find(function (file) { return file.name == "long.md"; });
    const longLength = "# Long note\n\n".length + CHECK.longRepeat;
    WindowCheck.expect(!longFile.isWhole && longFile.head.length < longLength && !longFile.head.includes("�"), "the list has only the first part of a long note, cut between two letters: " + longFile.head.length + " letters");
    await WindowCheck.open("a-note.MD");
    await WindowCheck.open("long.md");
    WindowCheck.expect(editor.getValue().length == longLength && WindowCheck.previewShows("Long note"), "a click reads the whole long note: " + editor.getValue().length + " letters");

    // Only the notes of the folder can be read, and the page can not choose a folder
    const refusedNames = ["../" + CHECK.outsideName, CHECK.outsideName, "inside/deep.md", "other.txt", ".hidden.md"];
    if (CHECK.hasLink) refusedNames.push("link.md");
    const readNames = [];
    for (const name of refusedNames) {
        if (!await WindowCheck.errorOf(Backend.readNote(name))) readNames.push(name);
    }
    WindowCheck.expect(readNames.length == 0, "read_note reads nothing that is not a note of the folder" + (readNames.length ? ": it read " + readNames.join(", ") : ""));
    const invoke = window.__TAURI__.core.invoke;
    const dialogError = await WindowCheck.errorOf(invoke("plugin:dialog|open", { options: { directory: true } }));
    WindowCheck.expect(dialogError.includes("not allowed"), "the page can not open a dialog itself (no permission of the plugin): " + dialogError);
    const listError = await WindowCheck.errorOf(invoke("list_folder", { path: "/", showHidden: false }));
    WindowCheck.expect(Boolean(listError), "the page can not list another folder (no list_folder): " + listError);

    // A name is a text, never HTML: the list, the title bar and the page
    if (CHECK.tagName) {
        await WindowCheck.open(CHECK.tagName);
        const tagTitle = CHECK.tagName.replace(/\.md$/, "");
        WindowCheck.expect(WindowCheck.rowTitleOf(CHECK.tagName) == tagTitle && lblFileName.elem.textContent == CHECK.tagName, "a note with a tag in its name is shown as it is written");
        WindowCheck.expect(!document.querySelector('img[src="x"]') && !window.CHECK_TAG_RAN, "a name with a tag in it does not become HTML (the list, the title)");
    }

    // Writing (not saved yet): the note goes to the top of the list, and the page follows the text
    await WindowCheck.open("b-note.md");
    await WindowCheck.write("# " + WindowCheck.CHANGED_TITLE + "\n\n- [ ] Pomegranates", "Pomegranates");
    const bNote = noteOf("b-note.md");
    WindowCheck.expect(notes[0] == bNote && noteList.getItems()[0].key == "b-note.md" && WindowCheck.rowTitleOf("b-note.md") == WindowCheck.CHANGED_TITLE, "a changed note goes to the top of the list with its new heading");
    await WindowCheck.write(WindowCheck.longText(), "Part " + WindowCheck.LONG_PARTS);
    editor.scrollToLine(Math.round(editor.getValue().split("\n").length / 2));
    const pageArea = preview.scrollArea.elem;
    await WindowCheck.until(function () { return pageArea.scrollTop > 0; }, "the page to follow the text");
    const pagePart = pageArea.scrollTop / (pageArea.scrollHeight - pageArea.clientHeight);
    WindowCheck.expect(pagePart > 0.3 && pagePart < 0.7, "the text scrolled to its middle scrolls the page to its middle: " + pagePart.toFixed(2));
    await WindowCheck.write("# " + WindowCheck.CHANGED_TITLE + "\n\n- [ ] Pomegranates", "Pomegranates");

    // SAVING: the dot, Ctrl + S, the file
    WindowCheck.expect(WindowCheck.hasDot("b-note.md") && !WindowCheck.hasDot("a-note.MD") && lblSource.elem.textContent.startsWith("Not saved"), "a changed note has a dot in the list, and the status bar says it is not saved");
    const timeBeforeSave = bNote.savedTime;
    WindowCheck.pressSave();
    await WindowCheck.until(function () { return !bNote.isChanged && !bNote.isSaving; }, "the save of Ctrl + S");
    const savedText = (await Backend.readNote("b-note.md")).text;
    WindowCheck.expect(savedText == bNote.text && savedText.includes("Pomegranates"), "Ctrl + S writes the note into its file");
    WindowCheck.expect(!WindowCheck.hasDot("b-note.md") && lblSource.elem.textContent.startsWith("Saved"), "after the save the dot is gone, and the status bar says Saved: " + lblSource.elem.textContent);

    // The rules of writing: nothing over a change of another program, nothing that is not a note, no new file
    const staleError = await WindowCheck.errorOf(Backend.saveNote("b-note.md", "# Over it", timeBeforeSave));
    const textAfter = (await Backend.readNote("b-note.md")).text;
    WindowCheck.expect(staleError.includes("another program") && textAfter == savedText, "a note that changed on the disk after it was read is not written over: " + staleError);
    const writtenNames = [];
    for (const name of ["other.txt", "../" + CHECK.outsideName, "inside/deep.md", ".hidden.md", "missing.md"]) {
        if (!await WindowCheck.errorOf(Backend.saveNote(name, "# Written", 0))) writtenNames.push(name);
    }
    const isMissingMade = !await WindowCheck.errorOf(Backend.readNote("missing.md"));
    WindowCheck.expect(writtenNames.length == 0 && !isMissingMade, "save_note writes nothing that is not a note of the folder, and makes no file" + (writtenNames.length ? ": it wrote " + writtenNames.join(", ") : ""));
    const takenError = await WindowCheck.errorOf(Backend.createNote("a-note.MD", "# Over it"));
    const aText = (await Backend.readNote("a-note.MD")).text;
    WindowCheck.expect(takenError.includes("there already") && aText == "# A note\n\nThe text of A.", "create_note does not write over a note that is there: " + takenError);

    // Search
    const shownCount = noteList.search("text of a");
    WindowCheck.expect(shownCount == 1, "a search shows only the notes with its words: " + shownCount);
    noteList.search("");

    // New note: the dialog asks for a name. A name that is taken: the dialog says so and stays open.
    const countBefore = notes.length;
    await WindowCheck.typeNewNoteName("a-note.MD");
    await WindowCheck.until(function () { return newNoteDialog.elem.textContent.includes("there already"); }, "the error of a taken name");
    WindowCheck.expect(newNoteDialog.isOpen() && notes.length == countBefore, "New note with a name that is taken: the dialog says so and stays open");
    newNoteDialog.close();
    await WindowCheck.typeNewNoteName("Shopping list");
    await WindowCheck.until(function () { return Boolean(openNote) && openNote.name == "Shopping list.md"; }, "the new note");
    const made = await Backend.readNote("Shopping list.md").catch(function () { return { text: "" }; });
    const madeText = made.text;
    WindowCheck.expect(!newNoteDialog.isOpen() && notes.length == countBefore + 1 && noteList.getItems()[0].key == "Shopping list.md", "New note: the dialog closes, the note is on the top of the list, open");
    WindowCheck.expect(madeText == "# Shopping list\n\n", "New note makes its file, with its name as its heading");

    // A note left not saved, for the other look
    await WindowCheck.open("a-note.MD");
    await WindowCheck.write("# A note\n\nNot saved yet.", "Not saved yet.");

    // The theme (theme.rs): nothing is chosen yet, so the window has the look of the system
    const firstTheme = await Backend.getTheme();
    WindowCheck.expect(firstTheme == "system" && page.color == PAGE_COLOR, "the window follows the system until a theme is chosen: " + (IS_DARK ? "dark" : "light"));
    const themeError = await WindowCheck.errorOf(Backend.setTheme("blue"));
    WindowCheck.expect(themeError.includes("blue") && await Backend.getTheme() == "system", "a theme that is not there is an error: " + themeError);

    WindowCheck.expectNoPageError("no error in the page");
    await WindowCheck.openInOtherLook("b-note.md");

};

WindowCheck.expectNoPageError = function (text) {
    WindowCheck.expect(WindowCheck.pageErrors.length == 0, text + (WindowCheck.pageErrors.length ? ": " + WindowCheck.pageErrors.join(" | ") : ""));
};

// The menu of the theme button: the page is loaded again in the other look, and this page ends
WindowCheck.openInOtherLook = async function (key) {
    await WindowCheck.open(key);
    const theme = IS_DARK ? "light" : "dark";
    Object.assign(WindowCheck.kept, { lines: WindowCheck.lines, failed: WindowCheck.failed, theme: theme, openKey: key, noteCount: notes.length });
    sessionStorage.setItem(WindowCheck.KEPT_KEY, JSON.stringify(WindowCheck.kept));
    Theme.openMenu();
    await WindowCheck.until(function () { return Theme.menu.isOpen(); }, "the menu of the theme");
    Theme.menu.clickItem(Theme.CHOICES.findIndex(function (choice) { return choice.key == theme; }));
    // (a page that is not loaded again gets a FAIL line here)
    await WindowCheck.until(function () { return false; }, "the page in the look " + theme);
};

// The second run: the page after a theme was chosen
WindowCheck.runInNewLook = async function (kept) {
    WindowCheck.lines = kept.lines;
    WindowCheck.failed = kept.failed;
    const isDrawn = IS_DARK == (kept.theme == "dark") && page.color == PAGE_COLOR;
    WindowCheck.expect(isDrawn && await Backend.getTheme() == kept.theme, "a chosen theme is kept, and the page is drawn in it: " + kept.theme);
    await WindowCheck.until(function () { return WindowCheck.isOpen(kept.openKey); }, "the note that was open");
    WindowCheck.expect(WindowCheck.isOpen(kept.openKey) && editor.getValue().includes("Pomegranates"), "the note that was open opens again, with its changed text");
    const aNote = noteOf("a-note.MD");
    WindowCheck.expect(notes.length == kept.noteCount && Boolean(noteOf("Shopping list.md")), "the folder is read again, with the new note: " + notes.length + " notes");
    WindowCheck.expect(Boolean(aNote) && aNote.isChanged && aNote.text.includes("Not saved yet.") && WindowCheck.hasDot("a-note.MD"), "a note that is not saved keeps its text and its dot");
    WindowCheck.expectNoPageError("no error in the page in its other look");
};

WindowCheck.start = function () {
    const kept = JSON.parse(sessionStorage.getItem(WindowCheck.KEPT_KEY));
    sessionStorage.removeItem(WindowCheck.KEPT_KEY);
    return kept ? WindowCheck.runInNewLook(kept) : WindowCheck.run();
};

WindowCheck.start()
    .catch(function (error) {
        // WHY the errors of the page too: a mistake in a script shows here first as a name that is missing
        const pageErrors = WindowCheck.pageErrors.length ? " (errors of the page: " + WindowCheck.pageErrors.join(" | ") + ")" : "";
        WindowCheck.expect(false, "the check stopped: " + error + pageErrors);
    })
    .then(function () {
        window.__TAURI__.event.emit("check-done", { lines: WindowCheck.lines, failed: WindowCheck.failed });
    });
