/* Bismillah */

/*

window-check.js - Notes (OzdenUI for Tauri)

THE WINDOW CHECK: this script plays the page in the real window of the app and tells Rust what it saw.
Run it in src-tauri/:  cargo run --features window-check
Rust (src-tauri/src/check.rs) runs this script when the page is loaded, prints its lines and closes the app. The exit
code is 0 when no line failed. The errors of the page are kept by check.rs from its first line
(window.CHECK_PAGE_ERRORS), also the ones of its load.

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
WindowCheck.SAMPLE_COUNT = 8;
// A title with an HTML tag in it: a page that writes a title as HTML would make a picture of it, and run its code
WindowCheck.TAG_TITLE = "<img src=x onerror=window.CHECK_TAG_RAN=1>";
WindowCheck.EDITED_TITLE = "Groceries for the new year";
WindowCheck.kept = {}; // what a step leaves for the second run
WindowCheck.lines = [];
WindowCheck.failed = 0;
// WHY from check.rs: it keeps the errors of the page from its first line, also the ones while the page loaded
WindowCheck.pageErrors = window.CHECK_PAGE_ERRORS || [];

// USAGE: WindowCheck.expect(notes.length == 8, "the eight notes are listed")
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

WindowCheck.open = function (key) {
    noteList.select(key);
    return WindowCheck.until(function () { return Boolean(openNote) && openNote.key == key; }, "the note " + key);
};

// The person writes: the editor gets a new text, and the page follows it after the changeDelay of the editor
WindowCheck.write = function (text, shownText) {
    editor.setValue(text);
    return WindowCheck.until(function () { return WindowCheck.previewShows(shownText); }, "the page of the text " + shownText);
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

    // The page in the app
    WindowCheck.expect(Backend.isInApp(), "the page runs in the app (window.__TAURI__)");
    await WindowCheck.until(function () { return Boolean(openNote); }, "the first note");
    WindowCheck.expect(notes.length == WindowCheck.SAMPLE_COUNT && noteList.getItems().length == WindowCheck.SAMPLE_COUNT, "the eight sample notes are in the list: " + notes.length);
    WindowCheck.expect(openNote.key == notes[0].key && editor.getValue() == openNote.text, "the newest note is open in the editor: " + openNote.name);
    WindowCheck.expect(WindowCheck.previewShows(titleOf(openNote)), "the finished page shows the note: " + titleOf(openNote));
    // The content security policy of tauri.conf.json (app.security.csp): it is on, and the page works with it
    WindowCheck.expect(!await WindowCheck.canRunTextAsCode(), "the security policy is on (a text does not run as code)");
    WindowCheck.expect(WindowCheck.isCodeStyleApplied(), "a style made by the code is applied (style-src of the security policy)");
    const pictureCount = WindowCheck.pictures().length;
    const brokenCount = WindowCheck.brokenPictureCount();
    WindowCheck.expect(pictureCount > 0 && brokenCount == 0, "the icons are drawn (img-src of the security policy): " + pictureCount + " pictures, " + brokenCount + " broken");

    // Another note opens: the editor and the page show it
    await WindowCheck.open("groceries.md");
    WindowCheck.expect(editor.getValue().startsWith("# Groceries") && WindowCheck.previewShows("Market on Saturday"), "a click on a note opens it in the editor and the page");

    // Writing: the page, the row of the list and the title follow the text
    const groceries = noteOf("groceries.md");
    const oldTime = groceries.modified;
    await WindowCheck.write("# " + WindowCheck.EDITED_TITLE + "\n\n- [ ] Pomegranates", "Pomegranates");
    WindowCheck.expect(WindowCheck.rowTitleOf("groceries.md") == WindowCheck.EDITED_TITLE && lblNoteTitle.elem.textContent == WindowCheck.EDITED_TITLE, "the list and the title show the new heading");
    WindowCheck.expect(groceries.text.includes("Pomegranates") && groceries.modified > oldTime, "the note keeps the new text and its new time");
    const isOnTop = notes[0] == groceries && noteList.getItems()[0].key == "groceries.md";
    WindowCheck.expect(isOnTop && noteList.getSelectedKeys()[0] == "groceries.md" && openNote == groceries, "a changed note goes to the top of the list, and stays selected and open");

    // A long note: the page follows the scroll of the text
    await WindowCheck.open("trip-to-izmir.md");
    await WindowCheck.write(WindowCheck.longText(), "Part " + WindowCheck.LONG_PARTS);
    editor.scrollToLine(Math.round(editor.getValue().split("\n").length / 2));
    const pageArea = preview.scrollArea.elem;
    await WindowCheck.until(function () { return pageArea.scrollTop > 0; }, "the page to follow the text");
    const pagePart = pageArea.scrollTop / (pageArea.scrollHeight - pageArea.clientHeight);
    WindowCheck.expect(pagePart > 0.3 && pagePart < 0.7, "the text scrolled to its middle scrolls the page to its middle: " + pagePart.toFixed(2));

    // A title is a text, never HTML: the list, the title bar and the page
    await WindowCheck.open("ideas.md");
    await WindowCheck.write("# " + WindowCheck.TAG_TITLE + "\n\nA tag in a title.", "A tag in a title.");
    WindowCheck.expect(WindowCheck.rowTitleOf("ideas.md") == WindowCheck.TAG_TITLE, "the list shows a title with a tag in it as it is written");
    WindowCheck.expect(!document.querySelector('img[src="x"]') && !window.CHECK_TAG_RAN, "a title with a tag in it does not become HTML (the list, the title, the page)");

    // Search
    const shownCount = noteList.search("lentils");
    WindowCheck.expect(shownCount == 1, "a search shows only the notes with its words: " + shownCount);
    noteList.search("");

    // New note
    createNote();
    WindowCheck.expect(notes.length == WindowCheck.SAMPLE_COUNT + 1 && openNote.name == "untitled.md" && noteList.getItems()[0].key == "untitled.md", "New note: an untitled note on the top of the list, open");

    // The theme (theme.rs): nothing is chosen yet, so the window has the look of the system
    const firstTheme = await Backend.getTheme();
    WindowCheck.expect(firstTheme == "system" && page.color == PAGE_COLOR, "the window follows the system until a theme is chosen: " + (IS_DARK ? "dark" : "light"));
    const themeError = await Backend.setTheme("blue").then(function () { return ""; }, String);
    WindowCheck.expect(themeError.includes("blue") && await Backend.getTheme() == "system", "a theme that is not there is an error: " + themeError);

    WindowCheck.expectNoPageError("no error in the page");
    await WindowCheck.openInOtherLook("groceries.md");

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
    await WindowCheck.until(function () { return Boolean(openNote); }, "the note that was open");
    const isSameNote = Boolean(openNote) && openNote.key == kept.openKey;
    WindowCheck.expect(isSameNote && editor.getValue().includes("Pomegranates"), "the note that was open opens again, with its changed text");
    WindowCheck.expect(notes.length == kept.noteCount, "the new note is kept too: " + notes.length + " notes");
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
