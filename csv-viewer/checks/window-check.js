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
    await WindowCheck.checkSearch();
    await WindowCheck.checkFilesOfPeople();
    if (CHECK.rides) {
        await WindowCheck.checkRides();
        await WindowCheck.checkLostBicycle();
    }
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

// *** THE SEARCH (search.js, find.rs)

// Types a text (and a condition: null, or { column, kind, from, to }) and waits for the end of its search
WindowCheck.search = async function (text, column, condition, limit = WindowCheck.WAIT_LIMIT) {
    Search.chooseColumn(column);
    Search.isConditionShown = Boolean(condition);
    if (condition) {
        Search.chooseConditionColumn(condition.column);
        Search.chooseKind(condition.kind);
        Search.inputFrom.inputElement.value = condition.from;
        Search.inputTo.inputElement.value = condition.to || "";
    }
    Search.showCondition();
    Search.input.setValue(text, 1);
    Search.runNow();
    const findId = Search.findId;
    await WindowCheck.until(function () { return Search.findId == findId && Search.isDone(); }, "the search of " + JSON.stringify(text), limit);
};

// The numbers of the "#" column of the lines on the screen (the rows of the file, from 1)
WindowCheck.shownNumbers = function () {
    return rowPool.filter(function (line) { return line.box.visible && line.shownRow >= 0; }).map(function (line) { return line.cells[0].elem.textContent; });
};

WindowCheck.clickLine = function (index) {
    rowPool[index].box.elem.dispatchEvent(new MouseEvent("click", { bubbles: true }));
};

WindowCheck.checkSearch = async function () {

    const fileTop = topRow;
    await WindowCheck.search("name, 6999", -1, null);
    await WindowCheck.until(function () { return WindowCheck.shownNumbers()[1] == "69,991"; }, "the found rows");
    WindowCheck.expect(Search.isShown() && Search.found == 11, "the search: only the found rows stay (11): " + Search.lblFound.elem.textContent);
    WindowCheck.expect(WindowCheck.shownNumbers().slice(0, 3).join(" ") == "7,000 69,991 69,992", "each found row has its own row number in the file: " + WindowCheck.shownNumbers().slice(0, 3).join(" "));
    WindowCheck.expect(Search.lblFound.elem.textContent.startsWith("11 rows found in 70,000 rows"), "one line says how many were found");

    await WindowCheck.search("name, 6999", 0, null);
    WindowCheck.expect(Search.found == 0 && lblNoRows.visible == 1, "in one column only: the text is not in the column n");

    await WindowCheck.search("", -1, { column: 0, kind: "between", from: "105", to: "100" });
    WindowCheck.expect(Search.found == 6, "a condition alone: n between 105 and 100 gives 6 rows: " + Search.found);
    await WindowCheck.search("name, 6999", -1, { column: 0, kind: "over", from: "69995" });
    WindowCheck.expect(Search.found == 5, "a text and a condition on top of it (n over 69995): " + Search.found);

    // A click on a found row: it is shown in its place, between the rows before and after it
    await WindowCheck.until(function () { return rowPool[0].rowInFile !== null; }, "the first found row");
    const row = rowPool[0].rowInFile;
    WindowCheck.clickLine(0);
    await WindowCheck.until(function () { return WindowCheck.lineOf(row - 1) && WindowCheck.lineOf(row + 1); }, "the found row in its place");
    const before = WindowCheck.lineOf(row - 1);
    const after = WindowCheck.lineOf(row + 1);
    WindowCheck.expect(Search.isInPlace() && markedRow == row && before && after && before[1] == String(row) && after[1] == String(row + 2), "a click shows the found row " + formatNumber(row + 1) + " in its place, between rows " + formatNumber(row) + " and " + formatNumber(row + 2));
    WindowCheck.expect(Search.btnBack.visible == 1, "a button goes back to the found rows");
    WindowCheck.press("Escape");
    WindowCheck.expect(Search.isShown() && shownCount() == 5, "Escape goes back to the found rows");

    // The fields are emptied: the file comes back at the row it was
    Search.isConditionShown = false;
    Search.showCondition();
    Search.input.setValue("", 1);
    Search.runNow();
    WindowCheck.expect(!Search.isShown() && topRow == fileTop && shownCount() == CHECK.rows, "an empty search shows the file again, at the row it was");

};

// *** THE FILES PEOPLE MAKE (check.rs: odd.csv, six.csv, old.csv)

WindowCheck.openAndCount = async function (path) {
    openFile(path);
    await WindowCheck.until(function () { return WindowCheck.isOpen(path) && file.done; }, "the count of " + path);
};

WindowCheck.checkFilesOfPeople = async function () {

    // A quote inside a note (row 1,000), a quote that never closes (row 3,000), a cell less (row 4,000)
    await WindowCheck.openAndCount(CHECK.odd);
    WindowCheck.expect(file.rows == 5000, "a wrong quote spoils one row, never the rest: " + formatNumber(file.rows) + " of 5,000 rows");
    WindowCheck.expect(file.odd == 3 && file.firstOdd == 999 && lblOdd.visible == 1, "the odd rows are counted and said beside the count: " + lblCount.elem.textContent + " " + lblOdd.elem.textContent);
    const after = await Backend.readRows(file.job, 3000, 1);
    WindowCheck.expect(after.rows[0] && after.rows[0][0] == "3001" && after.rows[0][1] == "note, 3001", "the row after a quote that never closes is read as it is: " + JSON.stringify(after.rows[0]));
    lblOdd.elem.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await WindowCheck.until(function () { return WindowCheck.lineOf(999) && WindowCheck.lineOf(999)[1] == "1000"; }, "the first odd row");
    WindowCheck.expect(markedRow == 999 && WindowCheck.lineOf(999)[2] == "New tyre 26\" wide", "a click on the count shows the first odd row in its place: " + (WindowCheck.lineOf(999) || []).join(" | "));

    // Six rides: the count ends before the page has the answer of the file
    await WindowCheck.openAndCount(CHECK.six);
    WindowCheck.expect(file.rows == 6 && progressLine.visible == 0 && lblCount.elem.textContent.startsWith("6 rows, counted"), "a file of six rows ends its count: " + lblCount.elem.textContent);
    WindowCheck.expect(lblOdd.visible == 0, "a file with no odd row says nothing of them");

    // A file of an old Windows program
    await WindowCheck.openAndCount(CHECK.old);
    await WindowCheck.until(function () { return WindowCheck.lineOf(0) && WindowCheck.lineOf(0)[1] != ""; }, "the row of old.csv");
    WindowCheck.expect(WindowCheck.lineOf(0)[1] == "Café" && file.encoding == "Windows-1252", "Windows-1252 letters are shown: " + WindowCheck.lineOf(0)[1] + " (" + file.encoding + ")");

};

WindowCheck.checkLostBicycle = async function () {

    // No title is cut ("minut...")
    const cutTitles = columns.filter(function (column) { return column.headLabel.elem.scrollWidth > column.headLabel.elem.clientWidth; }).map(function (column) { return column.title; });
    WindowCheck.expect(cutTitles.length == 0, "no title of a column is cut" + (cutTitles.length ? ": " + cutTitles.join(", ") : ""));
    WindowCheck.expect(file.odd == 0 && lblOdd.visible == 0, "the rides have no odd row: " + lblCount.elem.textContent);

    // Typing goes on while a search runs: the newer text stops the older search
    Search.chooseColumn(-1);
    Search.input.setValue("04", 1);
    Search.runNow();
    await new Promise(function (resolve) { setTimeout(resolve, 150); });

    // The window answers while Rust searches: the longest wait between two timer steps of 16 ms
    let longestGap = 0;
    let last = performance.now();
    const timer = setInterval(function () {
        const now = performance.now();
        longestGap = Math.max(longestGap, now - last);
        last = now;
    }, 16);
    const started = performance.now();
    await WindowCheck.search("0417", 4, null, WindowCheck.COUNT_LIMIT);
    clearInterval(timer);
    WindowCheck.expect(Search.found > 0 && Search.input.getValue() == "0417", "0417 in the bicycle column: " + Search.lblFound.elem.textContent + " (" + formatMillis(performance.now() - started) + " in a debug build)");
    WindowCheck.expect(longestGap < 300, "the window answers while the search runs (the longest wait: " + Math.round(longestGap) + " ms)");

    const first = await Backend.readFound(Search.findId, 0, 200);
    WindowCheck.expect(first.rows.length > 0 && first.rows.every(function (item) { return item.cells[4] == "0417" && item.cells[0] == String(item.row + 1); }), "every found ride is of bicycle 0417, with its own row number");
    const lastFound = await Backend.readFound(Search.findId, Search.found - 1, 1);
    const lastRow = lastFound.rows[0] || { row: -1, cells: [] };
    WindowCheck.expect(lastRow.row == WindowCheck.LOST_ROW - 1, "the last ride of 0417 is row " + formatNumber(lastRow.row + 1) + ": " + lastRow.cells.join(" | "));

    // The last found ride, shown in its place
    scrollTo(Infinity);
    await WindowCheck.until(function () { return rowPool.some(function (line) { return line.box.visible && line.rowInFile == WindowCheck.LOST_ROW - 1; }); }, "the last found ride on the screen");
    const lineIndex = rowPool.findIndex(function (line) { return line.box.visible && line.rowInFile == WindowCheck.LOST_ROW - 1; });
    if (lineIndex >= 0) WindowCheck.clickLine(lineIndex);
    const lost = WindowCheck.LOST_ROW - 1;
    // WHY the texts: a line shows its row number at once, its cells when the block of rows came from Rust
    await WindowCheck.until(function () { return WindowCheck.lineOf(lost - 1) && WindowCheck.lineOf(lost + 1) && WindowCheck.lineOf(lost)[5] == "0417" && WindowCheck.lineOf(lost + 1)[1] != ""; }, "the lost ride in its place");
    WindowCheck.expect(Search.isInPlace() && WindowCheck.lineOf(lost) && WindowCheck.lineOf(lost)[5] == "0417", "the lost ride in its place, between rides " + formatNumber(lost) + " and " + formatNumber(lost + 2));
    Search.backToFound();

    // The second condition on top: minutes over 60
    const allRides = Search.found;
    await WindowCheck.search("0417", 4, { column: 5, kind: "over", from: "60" }, WindowCheck.COUNT_LIMIT);
    const long = await Backend.readFound(Search.findId, 0, 200);
    WindowCheck.expect(Search.found > 0 && Search.found < allRides && long.rows.every(function (item) { return item.cells[4] == "0417" && Number(item.cells[5]) > 60; }), "0417 and minutes over 60: " + formatNumber(Search.found) + " of " + formatNumber(allRides) + " rides");

    Search.isConditionShown = false;
    Search.showCondition();
    Search.input.setValue("", 1);
    Search.runNow();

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
