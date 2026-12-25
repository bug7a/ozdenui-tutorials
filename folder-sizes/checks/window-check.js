/* Bismillah */

/*

window-check.js - Folder Sizes (from the Tauri template of OzdenUI)

THE WINDOW CHECK: this script plays the page in the real window of the app and tells Rust what it saw.
Run it in src-tauri/:  cargo run --features window-check
Rust (src-tauri/src/check.rs) makes a small folder (window.CHECK.folder: "b-folder" with a file of 200 kB in it,
"a-file.txt" of 5 bytes, ".hidden-file" and, not on Windows, a folder whose name is an HTML tag (window.CHECK.tagName)
and a folder in "b-folder" that can not be read (window.CHECK.hasLockedFolder)),
runs this script when the page is loaded, prints its lines and closes the app. The exit code is 0 when no line failed.
The errors of the page are kept by check.rs from its first line (window.CHECK_PAGE_ERRORS), also the ones of its load.

A CHECK OF YOUR OWN: add a step to WindowCheck.run() below. A step waits for what the page shows
(await WindowCheck.until(...)) and says what it saw (WindowCheck.expect(...)).
It must not open a dialog of the system: that waits for a person.
The last step chooses another theme, so the page is loaded again and this script runs a second time: the lines of the
first run come with it (WindowCheck.KEPT_KEY), and WindowCheck.runInNewLook() looks at the new page.

Started Date: December 2026

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const WindowCheck = {};

WindowCheck.WAIT_LIMIT = 10000; // ms: the longest wait for one step
WindowCheck.WAIT_STEP = 50; // ms
WindowCheck.KEPT_KEY = "window-check"; // sessionStorage: { lines, failed, theme, job, id } for the page in its other look
WindowCheck.kept = {}; // what a step leaves for the second run
WindowCheck.lines = [];
WindowCheck.failed = 0;
// WHY from check.rs: it keeps the errors of the page from its first line, also the ones while the page loaded
WindowCheck.pageErrors = window.CHECK_PAGE_ERRORS || [];

// USAGE: WindowCheck.expect(names.length == 2, "the folder has two entries")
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

WindowCheck.namesOf = function (view) {
    return view.entries.map(function (entry) { return entry.name; }).join(", ");
};

WindowCheck.entryOf = function (name) {
    return currentView.entries.find(function (entry) { return entry.name == name; });
};

// The tiles that the map shows now, in the order of their rows
WindowCheck.mapTiles = function () {
    return MapView.tiles.filter(function (tile) { return tile.visible == 1 && tile.row; });
};

WindowCheck.tableShows = function (text) {
    return table.elem.textContent.includes(text);
};

WindowCheck.isShown = function (id) {
    return Boolean(currentView) && currentView.job == Scan.job && currentView.id == id;
};

WindowCheck.open = function (id) {
    openFolder(id);
    return WindowCheck.until(function () { return WindowCheck.isShown(id); }, "the folder " + id);
};

// Measures a folder to its end: the answer is the job
WindowCheck.measure = async function (path) {
    const lastJob = Scan.lastJob;
    Scan.start(path);
    await WindowCheck.until(function () { return Scan.job > lastJob && !Scan.isRunning && WindowCheck.isShown(0) && currentView.step == "done"; }, "the measure of " + path);
    return Scan.job;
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
// still run as code until the first wait of the script is over. A page that was ready at once failed here with its
// policy on.
WindowCheck.canRunTextAsCode = function () {
    return new Promise(function (resolve) {
        setTimeout(function () { resolve(runText()); }, 0);
    });
};

// WHY getAttribute: an icon that has no file yet (a row that is not filled) is not a broken picture
WindowCheck.pictures = function () {
    return Array.from(document.images).filter(function (image) {
        return Boolean(image.getAttribute("src"));
    });
};

WindowCheck.pictureCount = function () {
    return WindowCheck.pictures().length;
};

WindowCheck.brokenPictureCount = function () {
    return WindowCheck.pictures().filter(function (image) {
        return image.complete && image.naturalWidth == 0;
    }).length;
};

WindowCheck.run = async function () {

    const folderPath = CHECK.folder;

    // The page in the app, before a folder is chosen
    WindowCheck.expect(Backend.isInApp(), "the page runs in the app (window.__TAURI__)");
    WindowCheck.expect(startView.visible == 1 && Scan.job == 0 && await Backend.scanState() === null, "the app starts with no measure: the start view asks for a folder");
    // The content security policy of tauri.conf.json (app.security.csp): it is on, and the page works with it
    WindowCheck.expect(!await WindowCheck.canRunTextAsCode(), "the security policy is on (a text does not run as code)");
    WindowCheck.expect(WindowCheck.isCodeStyleApplied(), "a style made by the code is applied (style-src of the security policy)");

    // A measure: everything in the folder, the largest first, the hidden file too
    const job = await WindowCheck.measure(folderPath);
    WindowCheck.expect(currentView.entries[0].name == "b-folder", "the largest comes first: " + WindowCheck.namesOf(currentView));
    WindowCheck.expect(Boolean(WindowCheck.entryOf(".hidden-file")) && Boolean(WindowCheck.entryOf("a-file.txt")), "the files of the folder are listed, the hidden one too");
    const inside = WindowCheck.entryOf("b-folder");
    WindowCheck.expect(inside.isFolder && inside.files == 1 && inside.bytes >= 200000, "a folder has the size and the count of the files in it: " + inside.bytes + " bytes, " + inside.files + " file");
    WindowCheck.expect(currentView.files == 3 && currentView.bytes >= 200005, "the chosen folder counts all its files: " + currentView.files);
    // WHY a wait: the table draws its rows a moment after it gets them
    await WindowCheck.until(function () { return WindowCheck.tableShows("b-folder"); }, "the rows of the table");
    WindowCheck.expect(WindowCheck.tableShows("a-file.txt") && WindowCheck.tableShows("%"), "the table shows the entries with their share");
    WindowCheck.expect(lblScan.elem.textContent.includes("Measured: ") && lblScan.elem.textContent.includes("3 files"), "the status bar tells the end: " + lblScan.elem.textContent);

    // The map: the same answer as the list, a tile for each entry that takes room, the largest the largest tile
    const tiles = WindowCheck.mapTiles();
    const roomy = currentView.entries.filter(function (entry) { return entry.bytes > 0; });
    WindowCheck.expect(MapView.view === currentView && MapView.box.visible == 1, "the map shows the same folder as the list");
    // WHY in the order of the list, not all of them: a tile smaller than a pixel (5 bytes beside 200 kB) is not drawn
    const tileNames = tiles.map(function (tile) { return tile.row.name; }).join(", ");
    const listNames = roomy.slice(0, tiles.length).map(function (entry) { return entry.name; }).join(", ");
    WindowCheck.expect(tiles.length > 0 && tileNames == listNames && tiles[0].row.name == "b-folder", "the tiles are the entries of the list, in its order, the largest first: " + tileNames);
    const largest = tiles[0];
    WindowCheck.expect(largest.lblName.elem.textContent == "b-folder" && largest.elem.getAttribute("role") == "button", "the tile of a folder shows its name and is a button");
    WindowCheck.expect(tiles.every(function (tile) { return tile.width * tile.height <= largest.width * largest.height; }), "no tile is larger than the tile of the largest entry");
    WindowCheck.expect(Scan.button.visible == 1 && Scan.button.elem.textContent.includes("Measure again"), "after the measure the button measures again");
    WindowCheck.expect(WindowCheck.pictureCount() > 0 && WindowCheck.brokenPictureCount() == 0, "the icons are drawn (img-src of the security policy): " + WindowCheck.pictureCount() + " pictures, " + WindowCheck.brokenPictureCount() + " broken");

    if (CHECK.hasLockedFolder) {
        await WindowCheck.until(function () { return WindowCheck.tableShows("≥ "); }, "the size of a folder that could not be read whole");
        const isSaid = inside.skipped == 1 && WindowCheck.tableShows("≥ ") && lblScan.elem.textContent.includes("1 folder could not be read");
        WindowCheck.expect(isSaid, "a folder that could not be read is said, its size is \"≥\": " + lblScan.elem.textContent);
    }

    // A folder of the measure opens at once, without a new measure
    await WindowCheck.open(inside.id);
    WindowCheck.expect(Scan.job == job && WindowCheck.namesOf(currentView).startsWith("inside.bin"), "a folder inside opens from the measure (no new one): " + WindowCheck.namesOf(currentView));
    WindowCheck.expect(btnUp.enabled == 1 && crumbs.elem.textContent.includes("b-folder"), "the path shows the folder inside, Up is on");
    openParent();
    await WindowCheck.until(function () { return WindowCheck.isShown(0); }, "Up: the chosen folder");
    WindowCheck.expect(WindowCheck.isShown(0) && btnUp.enabled == 0, "Up goes back to the chosen folder, and no higher");

    // A click on a tile of the map goes in, as in the list, and the map follows the list there
    WindowCheck.mapTiles()[0].elem.click();
    await WindowCheck.until(function () { return WindowCheck.isShown(inside.id); }, "the folder of the tile");
    const insideTiles = WindowCheck.mapTiles();
    WindowCheck.expect(Scan.job == job && insideTiles.length == 1 && insideTiles[0].row.name == "inside.bin", "a click on a tile opens its folder (no new measure), the map shows what is in it");
    WindowCheck.expect(insideTiles[0].elem.getAttribute("role") === null, "the tile of a file is not a button");
    await WindowCheck.open(0);

    // A name is a text, never HTML: the table, the path and an error toast show the name of the tag folder
    if (CHECK.tagName) {
        await WindowCheck.open(WindowCheck.entryOf(CHECK.tagName).id);
        showError(CHECK.tagName + ": an error of the check");
        WindowCheck.expect(crumbs.elem.textContent.includes(CHECK.tagName), "the path shows a name with a tag in it as it is written");
        WindowCheck.expect(!document.querySelector('img[src="x"]') && !window.CHECK_TAG_RAN, "a name with a tag in it does not become HTML (the table, the path, a toast)");
        await WindowCheck.open(0);
    }

    // A folder that can not be measured is an error, and the measure that is shown stays
    const missingError = await Backend.startScan(folderPath + "-missing", Scan.lastJob + 100).then(function () { return ""; }, String);
    WindowCheck.expect(missingError.includes("-missing"), "a folder that is not there is an error with a text: " + missingError);
    Scan.start(folderPath + "-missing");
    await WindowCheck.until(function () { return document.body.textContent.includes("could not be measured"); }, "the error of a folder that is not there");
    const isKept = Scan.job == job && (await Backend.folderView(job, 0)).files == 3;
    WindowCheck.expect(isKept, "after the error the measure before is still there");

    // Stop: the job ends, what it found stays, and its folders still open
    const lastJob = Scan.lastJob;
    Scan.start(folderPath);
    await WindowCheck.until(function () { return Scan.job > lastJob; }, "a new measure");
    Backend.stopScan();
    await WindowCheck.until(function () { return !Scan.isRunning; }, "the end of a stopped measure");
    WindowCheck.expect(!Scan.isRunning && /^(Stopped|Measured): /.test(lblScan.elem.textContent), "Stop ends the measure: " + lblScan.elem.textContent);
    const stoppedView = await Backend.folderView(Scan.job, 0);
    WindowCheck.expect(stoppedView.job == Scan.job && !stoppedView.running, "what a stopped measure found can still be opened");
    await WindowCheck.measure(folderPath);

    // THE PRACTICE FOLDER (src-tauri/src/practice.rs): the answer is known before the app measures it. Each entry of
    // the folder: the known answer beside the answer of the app, through the real window.
    await WindowCheck.measurePractice();
    // MAKING ROOM, on the practice folder only (never on a folder of the person)
    await WindowCheck.makeRoom();
    await WindowCheck.measure(folderPath);

    // THE DIALOG: a plugin of Tauri (the dialog itself waits for a person: only its function is looked at)
    const dialog = window.__TAURI__.dialog;
    WindowCheck.expect(Boolean(dialog) && typeof dialog.open == "function", "the dialog plugin is in the page (window.__TAURI__.dialog.open)");

    // The theme (theme.rs): nothing is chosen yet, so the window has the look of the system
    const firstTheme = await Backend.getTheme();
    WindowCheck.expect(firstTheme == "system" && page.color == PAGE_COLOR, "the window follows the system until a theme is chosen: " + (IS_DARK ? "dark" : "light"));
    const themeError = await Backend.setTheme("blue").then(function () { return ""; }, String);
    WindowCheck.expect(themeError.includes("blue") && await Backend.getTheme() == "system", "a theme that is not there is an error: " + themeError);

    WindowCheck.expectNoPageError("no error in the page");
    await WindowCheck.open(WindowCheck.entryOf("b-folder").id);
    await WindowCheck.chooseOtherLook();

};

WindowCheck.totalsText = function (totals) {
    return formatNumber(totals.bytes) + " bytes, " + countText(totals.files, "file") + (totals.skipped ? ", " + totals.skipped + " skipped" : "");
};

WindowCheck.isSame = function (known, app) {
    return Boolean(app) && known.bytes == app.bytes && known.files == app.files && known.skipped == app.skipped;
};

WindowCheck.measurePractice = async function () {
    const practice = CHECK.practice;
    await WindowCheck.measure(practice.folder);
    const total = { bytes: currentView.bytes, files: currentView.files, skipped: currentView.skipped };
    WindowCheck.expect(WindowCheck.isSame(practice.total, total), "practice folder: known " + WindowCheck.totalsText(practice.total) + " | app " + WindowCheck.totalsText(total));
    practice.children.forEach(function (child) {
        const entry = WindowCheck.entryOf(child.name);
        const app = entry ? { bytes: entry.bytes, files: entry.files, skipped: entry.skipped } : null;
        const appText = app ? WindowCheck.totalsText(app) : "not found";
        WindowCheck.expect(WindowCheck.isSame(child.answer.totals, app), "practice " + child.name + ": known " + WindowCheck.totalsText(child.answer.totals) + " | app " + appText);
    });
    // The status bar and the table write the same total
    const totalText = formatSize(practice.total.bytes);
    WindowCheck.expect(lblCount.elem.textContent.includes(totalText) && lblScan.elem.textContent.includes(totalText), "practice: the status bar writes the known total, " + totalText);
    // More files than the 1000 rows of a view: the table has 1000, the folder counts all
    await WindowCheck.open(WindowCheck.entryOf("many").id);
    const isCut = currentView.entries.length == 1000 && currentView.itemCount == practice.manyFiles && currentView.files == practice.manyFiles;
    WindowCheck.expect(isCut, "practice many: 1000 rows of " + formatNumber(currentView.itemCount) + " items, " + countText(currentView.files, "file") + " counted");
    practice.notes.forEach(function (note) { WindowCheck.lines.push("NOTE " + note); });
};

WindowCheck.rowOf = function (name) {
    const entry = WindowCheck.entryOf(name);
    return entry ? rowsByKey.get(entry.isFolder ? "d" + entry.id : "f:" + name) : null;
};

WindowCheck.knownOf = function (name) {
    return CHECK.practice.children.find(function (child) { return child.name == name; }).answer.totals;
};

WindowCheck.dialogText = function () {
    return Room.dialog ? Room.dialog.elem.textContent : "";
};

WindowCheck.makeRoom = async function () {

    const practice = CHECK.practice;
    WindowCheck.expect(Scan.rootPath == practice.folder, "making room: the folder that is measured is the practice folder");
    await WindowCheck.open(0);
    const job = Scan.job;
    const known = WindowCheck.knownOf("big.bin").bytes + WindowCheck.knownOf("many").bytes;
    const totalBefore = currentView.bytes;

    // Marks: a file inside "many", then "many" itself (it takes the mark inside it), then big.bin
    await WindowCheck.open(WindowCheck.entryOf("many").id);
    Room.toggle(WindowCheck.rowOf("file-0001.txt"), currentView);
    await WindowCheck.open(0);
    Room.toggle(WindowCheck.rowOf("many"), currentView);
    Room.toggle(WindowCheck.rowOf("big.bin"), currentView);
    WindowCheck.expect(Room.marks.size == 2, "a mark inside a marked folder goes with the folder: " + Room.marks.size + " marks");
    WindowCheck.expect(Room.total().bytes == known && Room.lblSum.elem.textContent.includes(formatSize(known)), "the marks add up: known " + formatNumber(known) + " bytes | app " + formatNumber(Room.total().bytes) + " (" + Room.lblSum.elem.textContent + ")");
    await WindowCheck.open(WindowCheck.entryOf("many").id);
    // WHY the first row: file-0001.txt (2 bytes) is not in the 1000 largest rows that a view sends
    const firstInside = WindowCheck.rowOf(currentView.entries[0].name);
    // WHY the wait for a name of the folder: the rows of the folder before stay a moment, with their own marks
    await WindowCheck.until(function () { return WindowCheck.tableShows(currentView.entries[0].name); }, "the rows inside the marked folder");
    const drawnRows = table.itemLineList.filter(function (line) { return line.itemData; });
    const drawnMarked = drawnRows.filter(function (line) { return line.itemCell0.elem.getAttribute("aria-checked") == "true"; }).length;
    WindowCheck.expect(Room.isCovered(currentView) && Room.isShownMarked(firstInside, currentView) && drawnRows.length > 2 && drawnMarked == drawnRows.length, "inside a marked folder every row is shown marked: " + drawnMarked + " of " + drawnRows.length + " rows drawn marked");
    await WindowCheck.open(0);

    // Nothing moves with a wrong mark, an old measure, or a path made by the page
    const refusals = [
        [job, [{ folder: 0, name: null }]],
        [job, [{ folder: 0, name: "../practice-outside/target.bin" }]],
        [job, [{ folder: 999999, name: null }]],
        [job + 1000, [{ folder: 0, name: "big.bin" }]],
    ];
    const errors = [];
    for (const [refusedJob, marks] of refusals) {
        errors.push(await Backend.moveToRecycleBin(refusedJob, marks).then(function () { return ""; }, String));
    }
    const stillThere = await Backend.folderView(job, 0);
    const isWhole = stillThere.bytes == totalBefore && stillThere.entries.some(function (entry) { return entry.name == "big.bin"; });
    WindowCheck.expect(errors.every(Boolean) && isWhole, "nothing is moved for a wrong mark: " + errors.join(" | "));

    // The list first: every name and size, and Cancel moves nothing
    Room.confirm();
    await WindowCheck.until(function () { return Room.dialog && Room.dialog.isOpen(); }, "the list of what is moved");
    const listText = WindowCheck.dialogText();
    const isListed = listText.includes("big.bin") && listText.includes("many/") && listText.includes(formatSize(WindowCheck.knownOf("big.bin").bytes)) && listText.includes(formatSize(known));
    WindowCheck.expect(isListed, "the list shows every name and size and the total before anything moves");
    WindowCheck.expect(document.activeElement == Room.dialog.getButton("cancel").elem, "Cancel has the focus in the list");
    Room.dialog.getButton("cancel").elem.click();
    await WindowCheck.until(function () { return !Room.dialog; }, "the list to close");
    const afterCancel = await Backend.folderView(job, 0);
    WindowCheck.expect(afterCancel.bytes == totalBefore && Room.marks.size == 2, "Cancel moves nothing, and the marks stay");

    // Move: the entries go to the Recycle Bin, the folder gets smaller by exactly what was marked
    Room.confirm();
    await WindowCheck.until(function () { return Room.dialog && Room.dialog.isOpen(); }, "the list again");
    Room.dialog.getButton("move").elem.click();
    await WindowCheck.until(function () { return Room.marks.size == 0 && WindowCheck.isShown(0) && !WindowCheck.entryOf("big.bin"); }, "the move");
    const report = Room.lastReport || { moved: [], failed: [], bytes: 0 };
    WindowCheck.expect(report.failed.length == 0 && report.moved.length == 2 && report.bytes == known, "moved to the " + Room.BIN_NAME + ": known " + formatNumber(known) + " bytes | app " + formatNumber(report.bytes) + (report.failed.length ? " | failed: " + JSON.stringify(report.failed) : ""));
    WindowCheck.expect(currentView.bytes == totalBefore - known && !WindowCheck.entryOf("many"), "the folder is smaller by exactly that: " + formatNumber(totalBefore) + " - " + formatNumber(known) + " = " + formatNumber(currentView.bytes));

    // The disk says the same: a new measure of the practice folder
    await WindowCheck.measure(practice.folder);
    WindowCheck.expect(currentView.bytes == totalBefore - known && !WindowCheck.entryOf("big.bin") && !WindowCheck.entryOf("many") && Boolean(WindowCheck.entryOf("sparse.bin")), "a new measure finds them gone, and the rest where it was");

};

WindowCheck.expectNoPageError = function (text) {
    WindowCheck.expect(WindowCheck.pageErrors.length == 0, text + (WindowCheck.pageErrors.length ? ": " + WindowCheck.pageErrors.join(" | ") : ""));
};

// The menu of the theme button: the page is loaded again in the other look, and this page ends
WindowCheck.chooseOtherLook = async function () {
    const theme = IS_DARK ? "light" : "dark";
    Object.assign(WindowCheck.kept, { lines: WindowCheck.lines, failed: WindowCheck.failed, theme: theme, job: Scan.job, id: currentView.id });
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
    await WindowCheck.until(function () { return WindowCheck.isShown(kept.id); }, "the folder that was shown");
    WindowCheck.expect(Scan.job == kept.job && WindowCheck.isShown(kept.id), "the measure goes on in the new look, in the folder that was shown (no new measure)");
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
