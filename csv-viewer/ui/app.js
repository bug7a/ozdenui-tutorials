/* Bismillah */

/*

app.js - Long Table

THE PAGE: opens a CSV file of any size and shows it as a table. backend.js is the bridge to Rust (table.rs).
- Open... (Ctrl / Cmd + O) or a file dropped on the window: Rust reads the header and the first rows at once, and
  counts the rows in a thread; the count comes as events ("count-progress", "count-done").
- The table is drawn here with plain objects: only the rows on the screen are made (ROW_POOL), and they show other rows
  as the table scrolls. The rows come from Rust in blocks of BLOCK_ROWS, kept in a small cache (MAX_BLOCKS).
  WHY not SmartTable: it keeps every row in the page (a copy of the list at each change); five million rows do not fit.
  WHY its own scroll bar: a browser can not scroll a box of five million rows (its height would be about 140 million
  px, far over the most a browser draws), so the scroll bar maps its place to a row.
- The keys: ↑ ↓ one row, Page Up / Page Down one page, Home / End (Ctrl + Home / End) the first / the last row.
- The file is never changed: Rust opens it read only.

Made from the Tauri Starter of OzdenUI: https://bug7a.github.io/ozdenui-tauri-template/
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// *** VARIABLES:

// THE TWO LOOKS (the minimal look of the kit). The window follows the system, or the theme chosen with the button at the
// top right (theme.js); when the look changes, the page is drawn again from its start, so a color is asked once, here.
const IS_DARK = Backend.isDark();
// The window opens in it, before the page is drawn: the same two colors are in src-tauri/src/theme.rs
const PAGE_COLOR = IS_DARK ? "#1A1A19" : "#FFFFFF";
const BAR_COLOR = IS_DARK ? "#222221" : "#F7F7F5";
const HEAD_COLOR = IS_DARK ? "#262625" : "#F2F2EF";
const LINE_COLOR = IS_DARK ? White(0.1) : Black(0.09);
const TEXT_COLOR = IS_DARK ? White(0.88) : Black(0.85);
const SOFT_TEXT_COLOR = IS_DARK ? White(0.55) : Black(0.5);
const STRIPE_COLOR = IS_DARK ? White(0.03) : Black(0.022);
const HOVER_COLOR = IS_DARK ? White(0.07) : Black(0.05); // a found row under the mouse: a click shows it in its place
const ODD_COLOR = IS_DARK ? "#FFB86B" : "#B4540A"; // the count of the rows that do not look like the others
const MARK_COLOR =IS_DARK ? "rgba(138, 180, 255, 0.22)" : "rgba(47, 111, 237, 0.14)"; // the found row in its place
const ACCENT_COLOR = IS_DARK ? "#8AB4FF" : "#2F6FED";
const THUMB_COLOR = IS_DARK ? White(0.28) : Black(0.26);
const THUMB_HOVER_COLOR = IS_DARK ? White(0.45) : Black(0.42);
const SCROLL_BAR_COLOR = IS_DARK ? "#E8E8E6" : "#373836"; // the bar of the columns (ScrollBar gives it its opacity)
const STYLE_NAME = IS_DARK ? "minimalDark" : "minimal"; // the style package of the components
const BUTTON_STYLE_NAME = STYLE_NAME;

const SPACE = 16;
const TOP_BAR_HEIGHT = 56;
const STATUS_BAR_HEIGHT = 32;
const PROGRESS_HEIGHT = 2;
const FONT_SIZE = 13;
const SMALL_FONT_SIZE = 12;
const FONT = FONT_SIZE + "px 'Open Sans', sans-serif"; // for the widths of the columns (canvas measureText)
const HEAD_FONT = "bold " + SMALL_FONT_SIZE + "px 'Open Sans', sans-serif";

// THE TABLE
const ROW_HEIGHT = 28;
const HEAD_HEIGHT = 32;
const CELL_SPACE = 10; // px at the left and the right of a text in a cell
const MIN_COLUMN_WIDTH = 56;
const MAX_COLUMN_WIDTH = 360;
const MAX_SHOWN_COLUMNS = 300; // a file with more columns shows its first ones (and says so)
const SCROLL_WIDTH = 14;
const MIN_THUMB_HEIGHT = 32;
const WHEEL_LINE_ROWS = 3; // a wheel that counts in lines: rows for each line
const BLOCK_ROWS = 200; // rows asked from Rust at a time (FIRST_ROWS of table.rs: the first block comes with the file)
const MAX_BLOCKS = 120; // blocks kept in the page (24,000 rows); the oldest one goes first
const NUMBER_PATTERN = /^[-+]?\d+([.,]\d+)?$/; // a column of such texts stands at the right

const ICON_COLOR = "#1F1F1F";
const svgIcon = function (attributes, body) {
    return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"' + attributes + ">" + body + "<\/svg>");
};
const lineIcon = function (paths) {
    return svgIcon(' fill="none" stroke="' + ICON_COLOR + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"', paths);
};
const ICONS = {
    open: lineIcon('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>'),
};

let file = null; // the answer of Backend.openFile() that is shown
let lastJob = 0;
let totalRows = 0; // the rows that can be shown now (the count goes on: it grows)
let topRow = 0; // the row at the top of the table (0: the first row under the header)
let columns = []; // { left, width, isNumber }; columns[0] is the row number
let sheetWidth = 0;
// THE ROWS THE TABLE SHOWS: the rows of the file, or the found rows (search.js: Search.rows, the same shape).
// blocks: block number -> its items (a Map keeps the order of use: the first one is the oldest); version: the number of
// the file or of the search, an answer of an older one is dropped.
const fileRows = {
    blocks: new Map(),
    asked: new Set(),
    version: 0,
    count: function () { return totalRows; },
    read: function (start, count) {
        return Backend.readRows(file.job, start, count).then(function (answer) { return answer.rows; });
    },
    numberOf: function (index) { return index; }, // the row of the file (0: the first one under the header)
    cellsOf: function (item) { return item; },
};
let markedRow = null; // a found row shown in its place (search.js): its line has MARK_COLOR
let waitingRow = null; // a found row not counted yet: shown in its place when the count comes to it
let headLabels = [];
let rowPool = []; // the boxes of the rows on the screen: { box, cells: [Label], shownRow }
let wheelRest = 0; // px of the wheel that are not a whole row yet
let isChangedSaid = false;
let lastCountDone = null; // a "count-done" that came before the answer of its file (a small file)
let lblOdd = null;
let lblName, lblFacts, progressLine, tableArea, viewport, sheet, headRow, corner, track, thumb, emptyView, lblNoRows, lblRows, lblCount;

// *** START:

const start = function () {

    page.color = PAGE_COLOR;
    Toast.setOptions({ theme: STYLE_NAME, offsetTop: TOP_BAR_HEIGHT + SPACE });

    createTopBar();
    Search.createBar();
    createTable();
    createStatusBar();

    window.addEventListener("keydown", onKeyDown);
    page.onResize(function () {
        layoutColumns();
        fitRowPool();
        drawRows();
    });
    Backend.listen("count-progress", onCountProgress);
    Backend.listen("count-done", onCountDone);
    Backend.onFileDrop(openFile);
    Search.listen();
    Theme.listen();

    const kept = Theme.takeOpenFile();
    if (kept) {
        Search.keptSearch = kept.search || null;
        openFile(kept.path, kept.topRow);
    }

};

// *** VIEW:

const createTopBar = function () {

    // BOX: Top bar
    startBox(0, 0, "100%", TOP_BAR_HEIGHT, { color: BAR_COLOR, border: [0, 0, 0, 1], borderColor: LINE_COLOR });

        // GROUP: The button, the name of the file and the theme in a row
        HGroup({ width: "100%", height: "100%", align: "left center", gap: 14, padding: [SPACE, 0], clipContent: 0 });

            const btnOpen = SmartButton({ labelText: "Open...", iconFile: ICONS.open, styleName: BUTTON_STYLE_NAME, onClick: chooseFile });
            btnOpen.elem.title = "Open a CSV file (Ctrl + O)";
            btnOpen.shrink = 0;

            // GROUP: The name and the facts of the file
            VGroup({ width: "auto", height: "auto", align: "left center", gap: 1, grow: 1, css: { minWidth: "0px" } });
                lblName = Label({ text: "Long Table", fontSize: 14, bold: 1, textColor: TEXT_COLOR, ellipsis: 1, css: { maxWidth: "100%" } });
                lblFacts = Label({ text: "Very large CSV files, read only", fontSize: SMALL_FONT_SIZE, textColor: SOFT_TEXT_COLOR, ellipsis: 1, css: { maxWidth: "100%" } });
            endGroup();

            Theme.createButton();

        endGroup();

        // BOX: How far the count is (under the top bar)
        progressLine = Box(0, TOP_BAR_HEIGHT - PROGRESS_HEIGHT, 0, PROGRESS_HEIGHT, { color: ACCENT_COLOR, visible: 0 });

    endBox();

};

const createTable = function () {

    // BOX: The place of the table (the wheel scrolls its rows)
    tableArea = startBox(0, TOP_BAR_HEIGHT, "100%", "calc(100% - " + (TOP_BAR_HEIGHT + STATUS_BAR_HEIGHT) + "px)", { color: "transparent" });
    placeTable();

        // BOX: The columns scroll sideways here (the rows go up and down with the scroll bar of the page)
        viewport = startBox(0, 0, "calc(100% - " + SCROLL_WIDTH + "px)", "100%", { color: "transparent", scrollX: 1, visible: 0 });
            sheet = startBox(0, 0, 100, "100%", { color: "transparent" });
                headRow = Box(0, 0, "100%", HEAD_HEIGHT, { color: HEAD_COLOR, border: [0, 0, 0, 1], borderColor: LINE_COLOR });
            endBox();
        endBox();
        // The bar of the columns (basic.js hides the one of the browser): seen when the columns are wider than the window
        ScrollBar({ scrollableBox: viewport, bar_color: SCROLL_BAR_COLOR, bar_mouseOverColor: SCROLL_BAR_COLOR, bar_width: 6, bar_mouseOverWidth: 10, bar_wideHitArea: 1 });

        // BOX: The corner above the scroll bar, in the color of the header
        corner = Box({ right: 0, top: 0, width: SCROLL_WIDTH, height: HEAD_HEIGHT, color: HEAD_COLOR, border: [0, 0, 0, 1], borderColor: LINE_COLOR, visible: 0 });

        // BOX: The scroll bar: its place is a row of the whole file
        track = startBox({ right: 0, top: HEAD_HEIGHT, width: SCROLL_WIDTH, height: "calc(100% - " + HEAD_HEIGHT + "px)", color: "transparent", visible: 0 });
            thumb = Box(3, 0, SCROLL_WIDTH - 6, MIN_THUMB_HEIGHT, { color: THUMB_COLOR, round: 4 });
        endBox();

        // LABEL: A file with a header and no rows
        lblNoRows = Label({ left: SPACE, top: HEAD_HEIGHT + SPACE, text: "No rows under the header.", fontSize: FONT_SIZE, textColor: SOFT_TEXT_COLOR, visible: 0 });

        createEmptyView();

    endBox();

    tableArea.on("wheel", onWheel);
    track.on("pointerdown", onTrackDown);
    thumb.on("pointerdown", onThumbDown);
    thumb.on("pointermove", onThumbMove);
    thumb.on("pointerup", onThumbUp);
    thumb.on("pointercancel", onThumbUp);
    thumb.onHoverChange(function (self, isOver) {
        thumb.color = (isOver || thumb.dragFrom) ? THUMB_HOVER_COLOR : THUMB_COLOR;
    });

};

// The table under the search bar (its height changes: search.js shows the line of the condition)
const placeTable = function () {
    // (search.js makes its bar before the table)
    if (!tableArea) return;
    const top = TOP_BAR_HEIGHT + Search.height();
    tableArea.top = top;
    tableArea.height = "calc(100% - " + (top + STATUS_BAR_HEIGHT) + "px)";
};

// Before a file is open: what to do
const createEmptyView = function () {

    // GROUP: In the middle of the table
    emptyView = VGroup({ left: 0, top: 0, width: "100%", height: "100%", align: "center", gap: 10, position: "absolute", clipContent: 0 });
        Label({ text: "Open a CSV file", fontSize: 22, bold: 1, textColor: TEXT_COLOR });
        Label({ text: "Press Open..., Ctrl + O, or drop a file on this window.", fontSize: FONT_SIZE, textColor: SOFT_TEXT_COLOR });
        Label({ text: "Millions of rows open at once. Long Table only reads the file: it never changes it.", fontSize: FONT_SIZE, textColor: SOFT_TEXT_COLOR });
        Box({ width: 1, height: 8, color: "transparent" });
        SmartButton({ labelText: "Open...", iconFile: ICONS.open, styleName: BUTTON_STYLE_NAME, onClick: chooseFile });
    endGroup();

};

const createStatusBar = function () {

    // GROUP: Status bar: the rows on the screen on the left, the count on the right
    HGroup({ left: 0, bottom: 0, width: "100%", height: STATUS_BAR_HEIGHT, align: "left center", gap: SPACE, padding: [SPACE, 0], position: "absolute", color: BAR_COLOR, border: [0, 1, 0, 0], borderColor: LINE_COLOR });
        lblRows = Label({ fontSize: SMALL_FONT_SIZE, textColor: SOFT_TEXT_COLOR, ellipsis: 1, css: { minWidth: "0px" } });
        Box({ width: 1, height: 1, color: "transparent", grow: 1 });
        lblCount = Label({ fontSize: SMALL_FONT_SIZE, textColor: SOFT_TEXT_COLOR });
        lblCount.shrink = 0;
        // LABEL: The rows that do not look like the others: a click shows the first one in its place
        lblOdd = Label({ fontSize: SMALL_FONT_SIZE, textColor: ODD_COLOR, bold: 1, cursor: "pointer", visible: 0, role: "button", tabIndex: 0 });
        lblOdd.shrink = 0;
        lblOdd.elem.title = "Show the first one";
        lblOdd.on("click", showFirstOdd);
        lblOdd.elem.addEventListener("keydown", function (event) {
            if (event.key == "Enter" || event.key == " ") showFirstOdd();
        });
    endGroup();

};

// *** THE FILE:

// The file dialog of the system
const chooseFile = function () {
    Backend.chooseFile()
        .then(function (path) {
            // WHY: null is the answer of a dialog closed with Cancel
            if (path) openFile(path);
        })
        .catch(function (error) { showError(error, "The file dialog did not open"); });
};

// USAGE: openFile("C:\\Users\\me\\rides.csv"). firstRow: the row at the top (the page drawn again in another look)
const openFile = function (path, firstRow = 0) {
    lastJob++;
    const job = lastJob;
    lblFacts.plainText = "Opening " + path + " ...";
    Backend.openFile(path, job)
        .then(function (opened) {
            if (job == lastJob) showFile(opened, firstRow);
        })
        .catch(function (error) {
            if (job != lastJob) return;
            showFileFacts();
            showError(error, "The file could not be opened");
        });
};

const showFile = function (opened, firstRow) {

    file = opened;
    resetRows(fileRows, opened.job);
    isChangedSaid = false;
    markedRow = null;
    waitingRow = null;
    fileRows.blocks.set(0, opened.firstRows);
    totalRows = Math.max(opened.rows, opened.firstRows.length);
    if (opened.done) totalRows = opened.rows;
    Search.onFileOpened(opened);

    emptyView.visible = 0;
    viewport.visible = 1;
    track.visible = 1;
    corner.visible = 1;
    lblName.plainText = opened.name;
    showFileFacts();

    createColumns(opened);
    viewport.elem.scrollLeft = 0;
    topRow = 0;
    scrollTo(firstRow);
    showCount(opened.done, opened.rows, opened.millis, opened.size, opened.size);
    showOdd(opened.odd, opened.firstOdd);
    if (opened.error) showError(opened.error, "The file could not be read to its end");
    // WHY: the count of a small file can end before this answer came; its event was kept for it
    const early = lastCountDone;
    lastCountDone = null;
    if (early && early.job == opened.job && !opened.done) onCountDone(early);

};

// "C:\...\rides.csv · 383.2 MB · comma separated · 8 columns · read only"
const showFileFacts = function () {
    if (!file) {
        lblFacts.plainText = "Very large CSV files, read only";
        return;
    }
    const columnCount = Math.max(file.header.length, firstRowWidth(file));
    let text = file.path + "  ·  " + formatSize(file.size) + "  ·  " + delimiterName(file.delimiter) + "  ·  " + countText(columnCount, "column");
    // A file of an old Windows program: its letters are read as Windows-1252 (Café, not Caf�)
    if (file.encoding && file.encoding != "UTF-8") text += "  ·  " + file.encoding + " text";
    if (columnCount > MAX_SHOWN_COLUMNS) text += " (the first " + MAX_SHOWN_COLUMNS + " are shown)";
    lblFacts.plainText = text + "  ·  read only";
};

const firstRowWidth = function (opened) {
    return opened.firstRows.reduce(function (most, row) { return Math.max(most, row.length); }, 0);
};

// *** COLUMNS:

const textMeasure = document.createElement("canvas").getContext("2d");
const textWidthOf = function (text, font) {
    textMeasure.font = font;
    return textMeasure.measureText(text).width;
};

// The width a cell needs for its text (between MIN_COLUMN_WIDTH and MAX_COLUMN_WIDTH)
const cellWidthOf = function (textWidth) {
    return Math.ceil(basic.clamp(textWidth + CELL_SPACE * 2 + 2, MIN_COLUMN_WIDTH, MAX_COLUMN_WIDTH));
};

// The widths come from the header and the first rows (and grow with wider rows: widenColumns); a column of numbers
// stands at the right
const createColumns = function (opened) {

    const columnCount = Math.min(MAX_SHOWN_COLUMNS, Math.max(opened.header.length, firstRowWidth(opened)));

    // The row number: as wide as the biggest one of a file of this size
    const numberWidth = textWidthOf(formatNumber(Math.max(totalRows, opened.size / 40)), FONT);
    columns = [{ title: "#", natural: cellWidthOf(numberWidth), isNumber: true, isRowNumber: true }];

    for (let index = 0; index < columnCount; index++) {
        const title = opened.header[index] || "Column " + (index + 1);
        let widest = textWidthOf(title, HEAD_FONT);
        let isNumber = true;
        let isEmpty = true;
        opened.firstRows.forEach(function (row) {
            const value = row[index] || "";
            if (value === "") return;
            isEmpty = false;
            if (!NUMBER_PATTERN.test(value)) isNumber = false;
            widest = Math.max(widest, textWidthOf(value, FONT));
        });
        columns.push({ title: title, natural: cellWidthOf(widest), isNumber: isNumber && !isEmpty });
    }

    // WHY first: the lines of the last file have its count of cells; the new lines get the cells of these columns
    rowPool.forEach(function (line) { line.box.remove(); });
    rowPool = [];
    createHead();
    fitTitles();
    layoutColumns();
    fitRowPool();

};

const createHead = function () {
    headLabels.forEach(function (label) { label.remove(); });
    headLabels = createIn(headRow, function () {
        return columns.map(function (column, index) {
            // LABEL: The title of a column
            column.headLabel = Label(0, 0, column.natural, HEAD_HEIGHT, {
                fontSize: SMALL_FONT_SIZE, bold: 1, textColor: SOFT_TEXT_COLOR, ellipsis: 1, padding: [CELL_SPACE, 0],
                lineHeight: HEAD_HEIGHT, textAlign: column.isNumber ? "right" : "left",
                border: [0, 0, index == columns.length - 1 ? 0 : 1, 0], borderColor: LINE_COLOR,
            });
            column.headLabel.plainText = column.title;
            column.headLabel.elem.title = column.title;
            return column.headLabel;
        });
    });
};

// The places of the columns: each one as wide as its text needs, the last one takes the width that is left
// A title is never cut: its column is as wide as the title drawn on the page needs.
// WHY the page and not the canvas measure: on Windows the font of the title can be another one, or come later, than
// the one the canvas measured ("minut..." was cut there)
const fitTitles = function () {
    let isWider = false;
    columns.forEach(function (column) {
        const needed = Math.ceil(column.headLabel.elem.scrollWidth) + 2;
        if (needed > column.headLabel.elem.clientWidth && column.natural < MAX_COLUMN_WIDTH) {
            column.natural = Math.min(MAX_COLUMN_WIDTH, Math.max(column.natural, needed));
            isWider = true;
        }
    });
    return isWider;
};

// The fonts came after the columns were made: the titles are measured again
document.fonts.ready.then(function () {
    if (columns.length && fitTitles()) layoutColumns();
});

const layoutColumns = function () {
    if (columns.length == 0) return;
    let left = 0;
    columns.forEach(function (column) {
        column.left = left;
        column.width = column.natural;
        left += column.width;
    });
    const last = columns[columns.length - 1];
    last.width = Math.max(last.natural, viewport.elem.clientWidth - last.left);
    sheetWidth = last.left + last.width;
    sheet.width = sheetWidth;
    columns.forEach(function (column, index) {
        column.headLabel.left = column.left;
        column.headLabel.width = column.width;
        rowPool.forEach(function (line) {
            line.cells[index].left = column.left;
            line.cells[index].width = column.width;
        });
    });
    rowPool.forEach(function (line) { line.box.width = sheetWidth; });
};

// The rows of a block that came: a column whose text is wider than it grows (Ex: the ride numbers at the end of the
// file have more digits than the ones at its start)
const widenColumns = function (rows) {
    let isWider = false;
    columns.forEach(function (column, index) {
        if (column.isRowNumber || column.natural >= MAX_COLUMN_WIDTH) return;
        // WHY a guess first: no letter of FONT is wider than 10 px, so a short text fits without a measure
        const sureFit = (column.natural - CELL_SPACE * 2 - 2) / 10;
        rows.forEach(function (row) {
            const value = row[index - 1];
            if (!value || value.length <= sureFit) return;
            const width = cellWidthOf(textWidthOf(value, FONT));
            if (width <= column.natural) return;
            column.natural = width;
            isWider = true;
        });
    });
    if (isWider) layoutColumns();
};

// *** ROWS:

// The rows that fit the table, and one more for the part of a row at the bottom
const visibleRowCount = function () {
    // WHY clientHeight: the scroll bar of the columns (a wide file) takes a line at the bottom
    return Math.max(1, Math.floor((viewport.elem.clientHeight - HEAD_HEIGHT) / ROW_HEIGHT));
};

const fitRowPool = function () {
    if (!file) return;
    const needed = visibleRowCount() + 1;
    createIn(sheet, function () {
        while (rowPool.length < needed) rowPool.push(createRowLine(rowPool.length));
    });
    rowPool.forEach(function (line, index) {
        line.box.visible = index < needed ? 1 : 0;
    });
};

// A line of the table: made once, it shows the row of its place (drawRows)
const createRowLine = function (index) {
    const box = Box(0, HEAD_HEIGHT + index * ROW_HEIGHT, sheetWidth, ROW_HEIGHT, { color: "transparent", border: [0, 0, 0, 1], borderColor: LINE_COLOR });
    const cells = createIn(box, function () {
        return columns.map(function (column) {
            return Label(column.left, 0, column.width, ROW_HEIGHT, {
                fontSize: FONT_SIZE, textColor: column.isRowNumber ? SOFT_TEXT_COLOR : TEXT_COLOR, ellipsis: 1,
                padding: [CELL_SPACE, 0], lineHeight: ROW_HEIGHT - 1, textAlign: column.isNumber ? "right" : "left",
            });
        });
    });
    const line = { box: box, cells: cells, shownRow: -1, shownBlock: null, shownRows: null, rowInFile: null, isOver: false };
    // A found row: a click shows it in its place, between the rows before and after it (search.js)
    box.on("click", function () {
        if (shownRows() === Search.rows && line.rowInFile !== null) Search.showInPlace(line.rowInFile);
    });
    box.onHoverChange(function (self, isOver) {
        line.isOver = isOver;
        paintLine(line);
    });
    return line;
};

// The rows the table shows now: the found rows (search.js), or the rows of the file
const shownRows = function () {
    return Search.isShown() ? Search.rows : fileRows;
};

const shownCount = function () {
    return shownRows().count();
};

const resetRows = function (rows, version) {
    rows.blocks = new Map();
    rows.asked = new Set();
    rows.version = version;
};

// The color of a line: the found row in its place, a found row under the mouse, a stripe every second row
const paintLine = function (line) {
    const isFound = shownRows() === Search.rows;
    let color = line.shownRow % 2 ? STRIPE_COLOR : "transparent";
    if (isFound && line.isOver && line.rowInFile !== null) color = HOVER_COLOR;
    if (!isFound && markedRow !== null && line.rowInFile === markedRow) color = MARK_COLOR;
    line.box.color = color;
    line.box.cursor = isFound ? "pointer" : "default";
};

// The rows of topRow .. on the screen: from the blocks of the page; a block that is not here is asked from Rust
const drawRows = function () {

    if (!file) return;
    const lineCount = visibleRowCount() + 1;
    const rows = shownRows();
    const count = rows.count();

    rowPool.forEach(function (line, index) {
        if (index >= lineCount) return;
        const rowIndex = topRow + index;
        if (rowIndex >= count) {
            line.box.visible = 0;
            line.shownRow = -1;
            return;
        }
        line.box.visible = 1;
        const block = blockOf(rows, rowIndex);
        // WHY shownBlock: a line already shows this row of this block; nothing to write
        if (line.shownRow == rowIndex && line.shownBlock === block && line.shownRows === rows) {
            paintLine(line);
            return;
        }
        line.shownRow = rowIndex;
        line.shownBlock = block;
        line.shownRows = rows;
        const item = block ? block[rowIndex % BLOCK_ROWS] : undefined;
        // The number of the row in the file: a found row keeps its own one
        line.rowInFile = item !== undefined || rows === fileRows ? rows.numberOf(rowIndex, item) : null;
        const cells = item !== undefined ? rows.cellsOf(item) : [];
        line.cells.forEach(function (cell, columnIndex) {
            let text = cells[columnIndex - 1] || "";
            if (columnIndex == 0) text = line.rowInFile === null ? "" : formatNumber(line.rowInFile + 1);
            if (cell.shownText !== text) {
                cell.shownText = text;
                cell.plainText = text;
                // WHY a title: a cut text shows all of it under the mouse
                cell.elem.title = text.length > 20 ? text : "";
            }
        });
        paintLine(line);
    });

    const isOver = rows === fileRows ? file.done : Search.isDone();
    lblNoRows.plainText = rows === fileRows ? "No rows under the header." : "Nothing found.";
    lblNoRows.visible = (count == 0 && isOver) ? 1 : 0;
    askBlocks(rows);
    drawScrollBar();
    showRowsText();

};

// The items of a block, or null when it is not in the page (it is asked)
const blockOf = function (rows, rowIndex) {
    const number = Math.floor(rowIndex / BLOCK_ROWS);
    const items = rows.blocks.get(number);
    if (!items) return null;
    // WHY again: a Map keeps the order of the keys, so the block used now goes to the end and the oldest is first
    rows.blocks.delete(number);
    rows.blocks.set(number, items);
    return items;
};

// A block that came while its rows were still found: more of them are there now
const isShortBlock = function (rows, number) {
    const items = rows.blocks.get(number);
    return items.length < BLOCK_ROWS && number * BLOCK_ROWS + items.length < rows.count();
};

const askBlocks = function (rows) {
    const first = Math.floor(topRow / BLOCK_ROWS);
    const last = Math.floor(Math.min(rows.count() - 1, topRow + visibleRowCount()) / BLOCK_ROWS);
    for (let number = first; number <= last; number++) askBlock(rows, number);
};

const askBlock = function (rows, number) {
    if (rows.asked.has(number)) return;
    if (rows.blocks.has(number) && !isShortBlock(rows, number)) return;
    rows.asked.add(number);
    const version = rows.version;
    rows.read(number * BLOCK_ROWS, BLOCK_ROWS)
        .then(function (items) {
            if (!file || rows.version != version) return;
            rows.asked.delete(number);
            rows.blocks.set(number, items);
            while (rows.blocks.size > MAX_BLOCKS) rows.blocks.delete(rows.blocks.keys().next().value);
            widenColumns(items.map(rows.cellsOf));
            drawRows();
        })
        .catch(function (error) {
            if (!file || rows.version != version) return;
            rows.asked.delete(number);
            // WHY once: every block on the screen gets the same error
            if (isChangedSaid) return;
            isChangedSaid = true;
            showError(error, "The rows could not be read");
        });
};

// A row of the file in the middle of the table, in MARK_COLOR (search.js: a found row in its place)
const showRowInPlace = function (row) {
    markedRow = row;
    // WHY: a row the count did not come to yet can not be read; it is shown when the count comes to it
    waitingRow = row >= totalRows ? row : null;
    scrollTo(row - Math.floor(visibleRowCount() / 2));
};

// *** SCROLLING:

const lastTopRow = function () {
    return Math.max(0, shownCount() - visibleRowCount());
};

// USAGE: scrollTo(0) the first row, scrollTo(Infinity) the last one
const scrollTo = function (row) {
    topRow = Math.round(basic.clamp(row, 0, lastTopRow()));
    drawRows();
};

const scrollBy = function (rows) {
    scrollTo(topRow + rows);
};

const onWheel = function (self, event) {
    if (!file) return;
    // WHY: a wheel to the side (or Shift + wheel) scrolls the columns, as the box does by itself
    if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const pixels = event.deltaMode == 1 ? event.deltaY * WHEEL_LINE_ROWS * ROW_HEIGHT : event.deltaMode == 2 ? event.deltaY * visibleRowCount() * ROW_HEIGHT : event.deltaY;
    wheelRest += pixels;
    const rows = Math.trunc(wheelRest / ROW_HEIGHT);
    if (rows == 0) return;
    wheelRest -= rows * ROW_HEIGHT;
    scrollBy(rows);
};

const thumbMetrics = function () {
    const trackHeight = track.elem.clientHeight;
    const shown = visibleRowCount();
    const count = shownCount();
    const height = count <= shown ? trackHeight : Math.max(MIN_THUMB_HEIGHT, Math.round(trackHeight * shown / count));
    return { trackHeight: trackHeight, height: height, room: Math.max(0, trackHeight - height) };
};

const drawScrollBar = function () {
    const metrics = thumbMetrics();
    const last = lastTopRow();
    thumb.visible = last > 0 ? 1 : 0;
    thumb.height = metrics.height;
    thumb.top = last > 0 ? Math.round(metrics.room * topRow / last) : 0;
};

// The thumb follows the mouse; its place is a row of the file
const onThumbDown = function (self, event) {
    event.stopPropagation();
    thumb.elem.setPointerCapture(event.pointerId);
    thumb.dragFrom = { y: event.clientY, top: thumb.top };
    thumb.color = THUMB_HOVER_COLOR;
};

const onThumbMove = function (self, event) {
    if (!thumb.dragFrom) return;
    const metrics = thumbMetrics();
    if (metrics.room == 0) return;
    const thumbTop = basic.clamp(thumb.dragFrom.top + event.clientY - thumb.dragFrom.y, 0, metrics.room);
    scrollTo(thumbTop / metrics.room * lastTopRow());
};

const onThumbUp = function (self, event) {
    thumb.dragFrom = null;
    if (thumb.elem.hasPointerCapture(event.pointerId)) thumb.elem.releasePointerCapture(event.pointerId);
    thumb.color = THUMB_COLOR;
};

// A press on the track, above or below the thumb: a page up or down
const onTrackDown = function (self, event) {
    if (!file) return;
    const y = event.clientY - track.elem.getBoundingClientRect().top;
    const pageRows = visibleRowCount();
    scrollBy(y < thumb.top ? -pageRows : pageRows);
};

// *** THE COUNT (events of Rust):

const onCountProgress = function (progress) {
    if (!file || progress.job != file.job) return;
    totalRows = Math.max(totalRows, progress.rows);
    showCount(false, progress.rows, 0, progress.bytes, progress.size);
    showOdd(progress.odd, progress.firstOdd);
    if (waitingRow !== null && waitingRow < totalRows && !Search.isShown()) showRowInPlace(waitingRow);
    drawRows();
};

const onCountDone = function (done) {
    if (!file || done.job != file.job) {
        // The end of the count of the file that is being opened: its answer comes after this event
        if (done.job == lastJob) lastCountDone = done;
        return;
    }
    file.done = true;
    file.rows = done.rows;
    file.millis = done.millis;
    totalRows = done.rows;
    showCount(true, done.rows, done.millis, 0, 0);
    showOdd(done.odd, done.firstOdd);
    if (waitingRow !== null && waitingRow < totalRows && !Search.isShown()) showRowInPlace(waitingRow);
    else scrollTo(topRow);
    if (done.error) showError(done.error, "The file could not be read to its end");
};

// "2 rows do not look like the others" beside the count of the rows (never silent: a wrong quote, a missing cell)
const showOdd = function (odd, firstOdd) {
    file.odd = odd;
    file.firstOdd = firstOdd;
    lblOdd.visible = odd > 0 ? 1 : 0;
    if (odd > 0) lblOdd.plainText = "·  " + (odd == 1 ? "1 row does" : formatNumber(odd) + " rows do") + " not look like the others";
};

// The first row that does not look like the others, in its place (MARK_COLOR); from the found rows too
const showFirstOdd = function () {
    if (!file || file.firstOdd === null || file.firstOdd === undefined) return;
    if (Search.isShown()) Search.showInPlace(file.firstOdd);
    else showRowInPlace(file.firstOdd);
};

const showCount = function (isDone, rows, millis, bytes, size) {
    progressLine.visible = isDone ? 0 : 1;
    if (isDone) {
        lblCount.plainText = countText(rows, "row") + ", counted in " + formatMillis(millis);
        return;
    }
    const part = size > 0 ? bytes / size : 0;
    progressLine.width = Math.round(page.width * part);
    lblCount.plainText = "Counting the rows... " + Math.floor(part * 100) + "%";
};

// "Rows 1 - 23 of 5,000,000" (while the count goes on: "of 1,200,000 so far")
const showRowsText = function () {
    const isFound = shownRows() === Search.rows;
    const count = shownCount();
    const isOver = isFound ? Search.isDone() : file.done;
    if (count == 0) {
        lblRows.plainText = isOver ? (isFound ? "Nothing found" : "No rows") : "";
        return;
    }
    const last = Math.min(count, topRow + visibleRowCount());
    const ofText = formatNumber(count) + (isOver ? "" : " so far");
    lblRows.plainText = (isFound ? "Found rows " : "Rows ") + formatNumber(topRow + 1) + " - " + formatNumber(last) + " of " + ofText;
};

// *** EVENTS:

const showError = function (error, titleText) {
    Toast.error(String(error), { titleText: titleText });
};

// Ctrl / Cmd + O opens a file; the keys of the rows move the table
const onKeyDown = function (event) {
    const isCommandKey = event.metaKey || event.ctrlKey;
    if (isCommandKey && event.key.toLowerCase() == "o") {
        event.preventDefault();
        chooseFile();
        return;
    }
    if (!file || (Theme.menu && Theme.menu.isOpen()) || Search.isMenuOpen()) return;
    // WHY: in a field of the search the keys move the text, not the table
    if (event.target && event.target.tagName == "INPUT") return;
    if (event.key == "Escape" && Search.isInPlace()) {
        Search.backToFound();
        return;
    }
    const pageRows = visibleRowCount();
    const moves = {
        ArrowDown: function () { scrollBy(1); },
        ArrowUp: function () { scrollBy(-1); },
        PageDown: function () { scrollBy(pageRows); },
        PageUp: function () { scrollBy(-pageRows); },
        End: function () { scrollTo(Infinity); },
        Home: function () { scrollTo(0); },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
};

// *** TEXTS:

const delimiterName = function (delimiter) {
    const names = { ",": "comma separated", ";": "semicolon separated", "\t": "tab separated", "|": "separated with |" };
    return names[delimiter] || "separated with " + delimiter;
};

// 383200000 -> "383.2 MB" (1 MB = 1,000,000 bytes)
const formatSize = function (bytes) {
    const names = ["bytes", "KB", "MB", "GB", "TB"];
    let size = bytes;
    let unit = 0;
    while (size >= 1000 && unit < names.length - 1) {
        size = size / 1000;
        unit++;
    }
    if (unit == 0) return countText(bytes, "byte");
    return size.toFixed(1) + " " + names[unit];
};

const formatMillis = function (millis) {
    if (millis < 1000) return Math.round(millis) + " ms";
    return (millis / 1000).toFixed(1) + " s";
};

// 5000000 -> "5,000,000"
const formatNumber = function (number) {
    return Math.round(number).toLocaleString("en-US");
};

// countText(1, "row") -> "1 row", countText(3000, "row") -> "3,000 rows"
const countText = function (count, name) {
    return formatNumber(count) + " " + name + (count == 1 ? "" : "s");
};

// *** PICTURES of node _basic/tools/check.js (in a browser, with the sample file of backend.js)

window.checkViews = {
    file: function () { openFile(Backend.SAMPLE_PATH); },
    end: function () {
        openFile(Backend.SAMPLE_PATH);
        setTimeout(function () { scrollTo(Infinity); }, 2500);
    },
};
