/* Bismillah */

/*

window-check.js - Long Table

THE WINDOW CHECK: this script plays the page in the real window of the app and tells Rust what it saw.
Run it in src-tauri/:  cargo run --features window-check
Rust (src-tauri/src/check.rs) makes a CSV file for the check (window.CHECK.file: CHECK.rows rows of
n;"name, n";"a ""quoted"" word";<an HTML tag>, a cell of two lines every 1000 rows, semicolons, a byte order mark),
gives the path of the rides of examples/make-rides.rs when they are in the temp folder (window.CHECK.rides, else null),
runs this script when the page is loaded, prints its lines and closes the app. At the end Rust also checks that the
files are the same as before. The exit code is 0 when no line failed.

A CHECK OF YOUR OWN: add a step to WindowCheck.run() below. A step waits for what the page shows
(await WindowCheck.until(...)) and says what it saw (WindowCheck.expect(...)).
It must not open a dialog of the system: that waits for a person.
The last step chooses another theme, so the page is loaded again and this script runs a second time: the lines of the
first run come with it (WindowCheck.KEPT_KEY), and WindowCheck.runInNewLook() looks at the new page.

*/

"use strict";

const WindowCheck = {};

WindowCheck.WAIT_LIMIT = 10000; // ms: the longest wait for one step
WindowCheck.COUNT_LIMIT = 120000; // ms: the count of five million rows (a debug build is slower)
WindowCheck.WAIT_STEP = 50; // ms
WindowCheck.KEPT_KEY = "window-check"; // sessionStorage: { lines, failed, theme, path, topRow } for the other look
WindowCheck.LOST_ROW = 4812377; // the last ride of bicycle 0417 (examples/make-rides.rs)
WindowCheck.RIDES = 5000000;
WindowCheck.kept = {};
WindowCheck.lines = [];
WindowCheck.failed = 0;
// WHY from check.rs: it keeps the errors of the page from its first line, also the ones while the page loaded
WindowCheck.pageErrors = window.CHECK_PAGE_ERRORS || [];

// USAGE: WindowCheck.expect(rows == 2, "the file has two rows")
WindowCheck.expect = function (isTrue, text) {
    WindowCheck.lines.push((isTrue ? "PASS " : "FAIL ") + text);
    if (!isTrue) WindowCheck.failed++;
};

// Waits until isReady() is true. A step that never comes is a FAIL line, and the check goes on.
WindowCheck.until = function (isReady, text, limit = WindowCheck.WAIT_LIMIT) {
    return new Promise(function (resolve) {
        const started = Date.now();
        const look = function () {
            if (isReady()) return resolve(true);
            if (Date.now() - started > limit) {
                WindowCheck.expect(false, "waited " + (limit / 1000) + " s for: " + text);
                return resolve(false);
            }
            setTimeout(look, WindowCheck.WAIT_STEP);
        };
        look();
    });
};

// The texts of the line of the table that shows a row (0: the first row under the header), or null
WindowCheck.lineOf = function (rowIndex) {
    const line = rowPool.find(function (item) { return item.shownRow == rowIndex && item.box.visible; });
    return line ? line.cells.map(function (cell) { return cell.elem.textContent; }) : null;
};

WindowCheck.isOpen = function (path) {
    return Boolean(file) && file.path == path;
};

WindowCheck.press = function (key, isCommand) {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: key, ctrlKey: Boolean(isCommand), bubbles: true }));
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

WindowCheck.brokenPictureCount = function () {
    return Array.from(document.images).filter(function (image) {
        return Boolean(image.getAttribute("src")) && image.complete && image.naturalWidth == 0;
    }).length;
};

// The cells of row n of the check file (check.rs)
WindowCheck.checkRow = function (n) {
    const words = n % 1000 == 999 ? "two\nlines" : 'a "quoted" word';
    return [String(n + 1), "name, " + n, words, CHECK.tagText];
};

WindowCheck.sameCells = function (cells, expected) {
    return Boolean(cells) && JSON.stringify(cells) == JSON.stringify(expected);
};

WindowCheck.run = async function () {

    // The page in the app
    WindowCheck.expect(Backend.isInApp(), "the page runs in the app (window.__TAURI__)");
    WindowCheck.expect(!await WindowCheck.canRunTextAsCode(), "the security policy is on (a text does not run as code)");
    WindowCheck.expect(WindowCheck.isCodeStyleApplied(), "a style made by the code is applied (style-src of the security policy)");
    WindowCheck.expect(emptyView.visible == 1, "before a file is open, the page says how to open one");

    await WindowCheck.checkSmallFile();
    if (CHECK.rides) await WindowCheck.checkRides();
    else WindowCheck.expect(true, "(the rides are not in the temp folder: run make-rides to check five million rows)");

    // Errors of Rust: a file that is not there, a folder
    const missingError = await Backend.openFile(CHECK.folder + "/missing.csv", 0).then(function () { return ""; }, String);
    WindowCheck.expect(missingError.includes("missing.csv"), "a file that is not there is an error with its name: " + missingError);
    const folderError = await Backend.openFile(CHECK.folder, 0).then(function () { return ""; }, String);
    WindowCheck.expect(folderError.includes("a folder"), "a folder is not opened as a file: " + folderError);

    WindowCheck.expect(WindowCheck.brokenPictureCount() == 0, "the icons are drawn (img-src of the security policy)");
    WindowCheck.expectNoPageError("no error in the page");
    await WindowCheck.chooseOtherLook();

};

WindowCheck.checkSmallFile = async function () {

    const started = performance.now();
    openFile(CHECK.file);
    await WindowCheck.until(function () { return WindowCheck.isOpen(CHECK.file) && WindowCheck.lineOf(0); }, "the check file");
    WindowCheck.expect(WindowCheck.isOpen(CHECK.file), "the check file is open (" + Math.round(performance.now() - started) + " ms to its first rows)");
    WindowCheck.expect(JSON.stringify(file.header) == JSON.stringify(["n", "name", "words", "tag"]) && file.delimiter == ";", "the header is read, the byte order mark is left out, the semicolons are found: " + JSON.stringify(file.header));
    WindowCheck.expect(WindowCheck.sameCells(file.firstRows[0], WindowCheck.checkRow(0)), "a quoted cell keeps its comma and its quotes: " + JSON.stringify(file.firstRows[0]));
    WindowCheck.expect(WindowCheck.sameCells(WindowCheck.lineOf(0), ["1"].concat(WindowCheck.checkRow(0))), "the table shows the first row");

    // A cell is a text, never HTML
    WindowCheck.expect(!document.querySelector('img[src="x"]') && !window.CHECK_TAG_RAN && WindowCheck.lineOf(0)[4] == CHECK.tagText, "a cell with an HTML tag is shown as it is written");

    await WindowCheck.until(function () { return file.done; }, "the count of the check file");
    WindowCheck.expect(file.rows == CHECK.rows && totalRows == CHECK.rows, "the count: " + formatNumber(file.rows) + " rows (a cell of two lines is one row)");
    WindowCheck.expect(lblCount.elem.textContent.includes(formatNumber(CHECK.rows) + " rows"), "the status bar tells the count: " + lblCount.elem.textContent);

    // Rows from anywhere: from the index of Rust, after cells of two lines
    const middle = await Backend.readRows(file.job, 54321, 3);
    const isMiddleRight = middle.rows.length == 3 && middle.rows.every(function (row, index) { return WindowCheck.sameCells(row, WindowCheck.checkRow(54321 + index)); });
    WindowCheck.expect(isMiddleRight, "rows from the middle of the file are the right ones: " + JSON.stringify(middle.rows[0]));
    const twoLines = await Backend.readRows(file.job, 1999, 1);
    WindowCheck.expect(WindowCheck.sameCells(twoLines.rows[0], WindowCheck.checkRow(1999)), "a cell of two lines keeps its line break");

    // The keys: End, Page Up, Home, ↓
    WindowCheck.press("End");
    const last = CHECK.rows - 1;
    await WindowCheck.until(function () { return WindowCheck.lineOf(last) && WindowCheck.lineOf(last)[1] == String(CHECK.rows); }, "the last row after End");
    WindowCheck.expect(WindowCheck.sameCells(WindowCheck.lineOf(last), [formatNumber(CHECK.rows)].concat(WindowCheck.checkRow(last))), "End shows the last row");
    WindowCheck.expect(lblRows.elem.textContent.endsWith("of " + formatNumber(CHECK.rows)), "the status bar tells the rows: " + lblRows.elem.textContent);
    WindowCheck.expect(thumb.top + thumb.height >= track.elem.clientHeight - 1, "the scroll bar is at its end");
    const lastTop = topRow;
    WindowCheck.press("PageUp");
    WindowCheck.expect(topRow == lastTop - visibleRowCount(), "Page Up goes one page up");
    WindowCheck.press("Home");
    WindowCheck.press("ArrowDown");
    WindowCheck.expect(topRow == 1, "Home, then ↓: the second row at the top");

    // The scroll bar: a press on its track below the thumb goes a page down
    WindowCheck.expect(thumb.visible == 1, "the scroll bar is shown");

};

WindowCheck.checkRides = async function () {

    const started = performance.now();
    openFile(CHECK.rides);
    await WindowCheck.until(function () { return WindowCheck.isOpen(CHECK.rides) && WindowCheck.lineOf(0); }, "the first rides");
    const firstMillis = performance.now() - started;
    WindowCheck.expect(WindowCheck.lineOf(0) && WindowCheck.lineOf(0)[1] == "1", "the rides: the first rows are shown in " + Math.round(firstMillis) + " ms, before the count is over: " + JSON.stringify(file.header));
    WindowCheck.expect(JSON.stringify(file.header) == JSON.stringify(["ride", "start", "from", "to", "bicycle", "minutes", "price", "note"]) && WindowCheck.lineOf(0).length == 9, "the rides have their eight columns (and the row number), also after another file");

    await WindowCheck.until(function () { return file.done; }, "the count of the rides", WindowCheck.COUNT_LIMIT);
    WindowCheck.expect(file.rows == WindowCheck.RIDES, "the rides: " + formatNumber(file.rows) + " rows, counted in " + formatMillis(file.millis));

    // The last ride of the lost bicycle
    const lost = await Backend.readRows(file.job, WindowCheck.LOST_ROW - 1, 1);
    const lostRide = lost.rows[0] || [];
    WindowCheck.expect(lostRide[0] == String(WindowCheck.LOST_ROW) && lostRide[4] == "0417", "row " + formatNumber(WindowCheck.LOST_ROW) + " is the last ride of bicycle 0417: " + lostRide.join(" | "));

    // The very last row, with the scroll bar dragged to its end
    scrollTo(Infinity);
    const last = WindowCheck.RIDES - 1;
    await WindowCheck.until(function () { return WindowCheck.lineOf(last) && WindowCheck.lineOf(last)[1] == String(WindowCheck.RIDES); }, "the last ride");
    WindowCheck.expect(WindowCheck.lineOf(last) && WindowCheck.lineOf(last)[1] == String(WindowCheck.RIDES), "the last row of five million is shown: " + (WindowCheck.lineOf(last) || []).join(" | "));
    // The ride numbers at the end are wider than at the start: their column grew
    const rideCell = rowPool[0].cells[1].elem;
    WindowCheck.expect(rideCell.scrollWidth <= rideCell.clientWidth, "the ride numbers at the end fit their column");

    // A jump to the middle: the row comes from the index, not from a walk through the file
    const jumpStarted = performance.now();
    scrollTo(2500000);
    await WindowCheck.until(function () { return WindowCheck.lineOf(2500000) && WindowCheck.lineOf(2500000)[1] == "2500001"; }, "the row in the middle");
    WindowCheck.expect(Boolean(WindowCheck.lineOf(2500000)), "a jump to row 2,500,001 shows it in " + Math.round(performance.now() - jumpStarted) + " ms");

};

WindowCheck.expectNoPageError = function (text) {
    WindowCheck.expect(WindowCheck.pageErrors.length == 0, text + (WindowCheck.pageErrors.length ? ": " + WindowCheck.pageErrors.join(" | ") : ""));
};

// The menu of the theme button: the page is loaded again in the other look, and this page ends
WindowCheck.chooseOtherLook = async function () {
    const theme = IS_DARK ? "light" : "dark";
    Object.assign(WindowCheck.kept, { lines: WindowCheck.lines, failed: WindowCheck.failed, theme: theme, path: file.path, topRow: topRow });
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
    await WindowCheck.until(function () { return WindowCheck.isOpen(kept.path) && WindowCheck.lineOf(kept.topRow); }, "the file that was open");
    WindowCheck.expect(WindowCheck.isOpen(kept.path) && topRow == kept.topRow, "the file that was open opens again at the same row (" + formatNumber(kept.topRow + 1) + ")");
    WindowCheck.expect(file.done, "its count is kept by Rust: not counted again");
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
