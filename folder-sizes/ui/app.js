/* Bismillah */

/*

app.js - Tauri Starter v0.1 (OzdenUI for Tauri)

THE PAGE OF THE APP: a small file browser in three examples. backend.js is the bridge to Rust.
1. Folders (this file): the page asks Rust for a folder (src-tauri/src/files.rs) and shows it in a SmartTable.
2. Sizes (sizes.js): Rust measures the folders inside in a thread and tells the page how it goes, with events.
3. Open... (this file): the folder dialog of the system, from a plugin of Tauri (no Rust code of the app).
The light and the dark look, and the button that chooses one: theme.js.

TRY: click a folder, a part of the path at the top, Up (or Cmd / Ctrl + Up), Open..., Filter, Hidden files, Sizes, the theme.
The keys: click a row, then ↑ ↓ Page Up / Page Down Home End, Enter opens a folder, Cmd / Ctrl + ↑ goes up,
Cmd / Ctrl + O opens the folder dialog.

YOUR OWN APP: keep backend.js as the one place that calls Rust, and write your page here (start() runs first).

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-tauri-template/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// *** VARIABLES:

// THE TWO LOOKS. The window follows the system, or the theme chosen with the button at the top right (theme.js); when the
// look changes, the page is drawn again from its start, so a color is asked once, here.
const IS_DARK = Backend.isDark();
// The window opens in it, before the page is drawn: the same two colors are in src-tauri/src/theme.rs
const PAGE_COLOR = IS_DARK ? "#1A1A19" : "#F4F5F2";
const BAR_COLOR = IS_DARK ? "#232322" : "white";
const LINE_COLOR = IS_DARK ? White(0.1) : Black(0.08);
const STATUS_TEXT_COLOR = IS_DARK ? White(0.6) : Black(0.55);
const STYLE_NAME = IS_DARK ? "dark" : "light"; // the style package of the components
const BUTTON_STYLE_NAME = IS_DARK ? "ozdenDark" : "ozden"; // the one of SmartButton: with a line at the bottom
const STOP_TONE = IS_DARK ? "orangeDark" : "orange";
const SPACE = 16;
const BUTTON_GAP = 8;
const TOP_BAR_HEIGHT = 72;
const STATUS_BAR_HEIGHT = 40;
const STATUS_SIDE_SPACE = 20; // px: the texts of the status bar from the sides of the window
const STATUS_FONT_SIZE = 13;
const MAX_CRUMBS = 5; // a deeper path shows "…" in its middle
// A narrow window shows fewer parts of the path (fitCrumbs): "/ › … › Documents › Invoices", then "/ › … › Invoices"
const CRUMB_STEPS = [
    { maxItems: MAX_CRUMBS, itemsAfterCollapse: 2 },
    { maxItems: 1, itemsAfterCollapse: 2 }, // WHY 1: every path that has parts to hide is collapsed
    { maxItems: 1, itemsAfterCollapse: 1 },
    // WHY: a path of three parts is never collapsed ("…" for one part saves no room), and its last one was cut away
    { maxItems: 1, itemsAfterCollapse: 1, isLastOnly: 1 },
];
const PIXEL_TOLERANCE = 0.5; // px: the widths of texts are fractions
const SIZE_UNIT = 1000; // WHY 1000: the sizes of Finder (1 KB = 1000 bytes)
const SIZE_NAMES = ["bytes", "KB", "MB", "GB", "TB"];
const NO_SIZE = -1; // the size of a folder that is not measured yet (sizes.js measures it)

// THE TABLE: SmartTable makes only the rows that are seen, so a folder of 100 000 files is shown at once.
// fitLineCount: its rows are about ROW_HEIGHT px high; their count follows the height of the window.
const ROW_HEIGHT = 40;
const TABLE_TITLE_HEIGHT = 48;
const TABLE_INFO_HEIGHT = 52; // the line under the rows: the filter and "1 - 12 / 932"
const ROW_ICON_SIZE = 22;
const MIN_NAME_WIDTH = 160;
const COLUMN = { icon: 0, name: 1, kind: 2, size: 3, modified: 4 };
const COLUMNS = [ // the name takes the width that is left (fitColumns)
    { name: "", dataTitle: "icon", dataType: "string", width: 48, sortable: 0 },
    { name: "Name", dataTitle: "name", dataType: "string", width: MIN_NAME_WIDTH, sortable: 1 },
    { name: "Kind", dataTitle: "kind", dataType: "string", width: 110, sortable: 1 },
    { name: "Size", dataTitle: "size", dataType: "integer", width: 110, sortable: 1 },
    { name: "Modified", dataTitle: "modified", dataType: "integer", width: 170, sortable: 1 },
];
// The look of the table is the one of the kit (STYLE_NAME); the page gives only its size (the box around it)
const TABLE_STYLE = { width: "100%", height: "100%" };

// The icons (24 x 24). The buttons: line icons, as on the model page of SmartButton.
const ICON_COLOR = "#1F1F1F";
const svgIcon = function (attributes, body) {
    return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"' + attributes + ">" + body + "<\/svg>");
};
const lineIcon = function (paths) {
    return svgIcon(' fill="none" stroke="' + ICON_COLOR + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"', paths);
};
// The rows: two-tone icons (a light shape and a strong detail on it)
const twoToneIcon = function (body, lightColor, strongColor) {
    return svgIcon("", body.split("LIGHT").join(lightColor).split("STRONG").join(strongColor));
};
const ICONS = {
    up: lineIcon('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    home: lineIcon('<path d="M4 10.5L12 4l8 6.5V20h-5v-6H9v6H4z"/>'),
    open: lineIcon('<path d="M3 19V6a1.5 1.5 0 0 1 1.5-1.5h4.2l2.2 2.5h6.6A1.5 1.5 0 0 1 19 8.5V10"/><path d="M3 19l2.6-7.9A1.5 1.5 0 0 1 7 10h13.4a1 1 0 0 1 .95 1.3L19 19z"/>'),
    folder: twoToneIcon('<path d="M2.5 18V5.5a2 2 0 0 1 2-2h4.6a2 2 0 0 1 1.5.7l1.4 1.8h7.5a2 2 0 0 1 2 2V18z" fill="STRONG"/><rect x="2.5" y="8" width="19" height="12.5" rx="2.5" fill="LIGHT"/>', "#93B7F7", "#2F6FED"),
    file: twoToneIcon('<rect x="4" y="2.5" width="16" height="19" rx="3" fill="LIGHT"/><path d="M8 8h8M8 12h8M8 16h5" fill="none" stroke="STRONG" stroke-width="2" stroke-linecap="round"/>', "#C4C5C9", "#6E6F74"),
};

let currentFolder = null; // the last answer of Backend.listFolder() that is shown
let rowsByPath = new Map(); // path -> the row of the table (sizes.js changes the size of a folder row)
let lastRequestNumber = 0;
let waitingPath = null; // the folder that was asked for and has not come yet (null: none)
let showHidden = false;
let topRow, btnUp, crumbs, chkHidden, table, lblCount, lblSpeed;

// *** START:

const start = function () {

    page.color = PAGE_COLOR;
    Toast.setOptions({ theme: STYLE_NAME, offsetTop: TOP_BAR_HEIGHT + SPACE });

    createTopBar();
    createTable();
    createStatusBar();

    window.addEventListener("keydown", onKeyDown);
    page.onResize(function () {
        fitCrumbs();
        fitColumns();
    });
    Sizes.listen();
    Theme.listen();
    openFolder(Theme.takeOpenFolder());

};

// *** VIEW:

const createTopBar = function () {

    // BOX: Top bar
    startBox(0, 0, "100%", TOP_BAR_HEIGHT, { color: BAR_COLOR, css: { borderBottom: "1px solid " + LINE_COLOR } });

        // GROUP: The buttons, the path and the options in a row
        topRow = HGroup({ width: "100%", height: "100%", align: "left center", gap: SPACE, padding: [SPACE, 0], clipContent: 0 });

            // GROUP: Buttons
            HGroup({ hug: 1, gap: BUTTON_GAP, shrink: 0, clipContent: 0 });
                btnUp = SmartButton({ labelText: "Up", iconFile: ICONS.up, styleName: BUTTON_STYLE_NAME, onClick: openParent });
                SmartButton({ labelText: "Home", iconFile: ICONS.home, styleName: BUTTON_STYLE_NAME, onClick: openHome });
                SmartButton({ labelText: "Open...", iconFile: ICONS.open, styleName: BUTTON_STYLE_NAME, onClick: chooseFolder });
                Sizes.createButton();
            endGroup();

            crumbs = Breadcrumbs({ styleName: STYLE_NAME, maxItems: MAX_CRUMBS, onClick: onCrumbClick });
            crumbs.css = { minWidth: "0px" };
            crumbs.shrink = 1;

            // BOX: The free room (pushes the check box and the theme button to the right)
            Box({ width: 1, height: 1, color: "transparent", grow: 1 });

            chkHidden = CheckBox({ styleName: STYLE_NAME, labelText: "Hidden files", onChange: onHiddenChange });
            chkHidden.shrink = 0;

            Theme.createButton();

        endGroup();

    endBox();

};

const createTable = function () {

    // BOX: The place of the table
    startBox(SPACE, TOP_BAR_HEIGHT + SPACE, "calc(100% - " + (SPACE * 2) + "px)", "calc(100% - " + (TOP_BAR_HEIGHT + SPACE + STATUS_BAR_HEIGHT) + "px)", { color: "transparent" });

        // TABLE: The entries of the folder
        // WHY left / top: an object in a Box (not in a group) is made at -1000, -1000 by basic.js until it is placed
        table = SmartTable({
            left: 0,
            top: 0,
            titleDataList: COLUMNS,
            itemDataList: [],
            fitLineCount: 1,
            itemHeight: ROW_HEIGHT,
            titleHeight: TABLE_TITLE_HEIGHT,
            infoHeight: TABLE_INFO_HEIGHT,
            sortByTitleIndex: -1, // WHY -1: the order of Rust (the folders first) until a title is clicked
            searchTitleIndex: COLUMN.name, // the filter looks at the names
            wheelScroll: 1, // the mouse wheel scrolls the rows
            noDataFoundAlert: "Nothing here",
            createCellView: createCellView,
            updateCellView: updateCellView,
            onSelect: onRowClick,
            styleName: STYLE_NAME,
            style: TABLE_STYLE,
        });
        fitColumns();

    endBox();

};

// The cells of a column that are not only a text (once for every cell, when it is made)
const createCellView = function (cell, columnIndex) {

    if (columnIndex == COLUMN.icon) {
        cell.label.visible = 0;
        // ICON: Folder or file
        cell.icon = Icon({ width: ROW_ICON_SIZE, height: ROW_ICON_SIZE });
        cell.add(cell.icon);
    }

    // WHY css: a group gets its align when it is made; the numbers of the sizes stand at the right
    if (columnIndex == COLUMN.size) cell.css = { justifyContent: "flex-end" };

    return cell;

};

// A cell shows the value of another entry (SmartTable fills only the rows that are seen)
const updateCellView = function (cell, columnIndex, value) {

    if (columnIndex == COLUMN.icon && cell.iconName != value) {
        cell.iconName = value;
        cell.icon.load(ICONS[value]);
    }

    if (columnIndex == COLUMN.size) cell.label.plainText = sizeTextOf(cell, value);
    if (columnIndex == COLUMN.modified) cell.label.plainText = formatDate(value);

};

// "1.2 MB", "–" (not measured), or "≥ 1.2 MB": a folder that could not be read whole (sizes.js)
const sizeTextOf = function (cell, size) {
    if (size == NO_SIZE) return "–";
    const row = cell.containerBox.itemData; // SmartTable keeps the entry of a row in its line
    return (Sizes.isPartial(row.path) ? "≥ " : "") + formatSize(size);
};

// The name takes the width that is left (the columns of SmartTable have fixed widths)
const fitColumns = function () {
    const otherWidths = COLUMNS.reduce(function (sum, column, index) {
        return (index == COLUMN.name) ? sum : sum + column.width;
    }, 0);
    table.setTitleCellWidth(COLUMN.name, Math.max(MIN_NAME_WIDTH, table.width - otherWidths));
};

const createStatusBar = function () {

    // GROUP: Status bar: the counts on the left, what Rust did on the right
    HGroup({ left: 0, bottom: 0, width: "100%", height: STATUS_BAR_HEIGHT, align: "left center", gap: SPACE, padding: [STATUS_SIDE_SPACE, 0], position: "absolute" });

        lblCount = Label({ fontSize: STATUS_FONT_SIZE, textColor: STATUS_TEXT_COLOR, ellipsis: 1, css: { minWidth: "0px" } });
        Box({ width: 1, height: 1, color: "transparent", grow: 1 });
        lblSpeed = Label({ fontSize: STATUS_FONT_SIZE, textColor: STATUS_TEXT_COLOR });
        lblSpeed.shrink = 0;

    endGroup();

};

// *** FOLDERS:

// The page asks Rust (backend.js) and shows the answer. USAGE: openFolder("") opens the home folder
const openFolder = function (path) {

    lastRequestNumber++;
    const requestNumber = lastRequestNumber;
    waitingPath = path;
    // WHY: an answer that comes after a newer click is not shown (a slow folder, a network drive)
    const isLatest = function () {
        return requestNumber == lastRequestNumber;
    };

    Backend.listFolder(path, showHidden)
        .then(function (folder) {
            if (isLatest()) showFolder(folder);
        })
        .catch(function (error) {
            if (isLatest()) showError(error);
        })
        .finally(function () {
            if (isLatest()) waitingPath = null;
        });

};

const openHome = function () {
    openFolder("");
};

// THE THIRD EXAMPLE: a plugin of Tauri. The folder dialog of the system opens at the folder that is shown.
const chooseFolder = function () {
    const startPath = currentFolder ? currentFolder.path : "";
    Backend.chooseFolder(startPath)
        .then(function (path) {
            // WHY: null is the answer of a dialog closed with Cancel
            if (path) openFolder(path);
        })
        .catch(showError);
};

const openParent = function () {
    if (!currentFolder || !currentFolder.parent) return;
    openFolder(currentFolder.parent);
};

const showFolder = function (folder) {

    const isNewFolder = !currentFolder || currentFolder.path != folder.path;
    const oldFolder = currentFolder;
    currentFolder = folder;

    // WHY: a new folder starts with no filter (Hidden files keeps it), and a measure of the old folder stops
    if (isNewFolder) {
        clearFilter();
        Sizes.stop();
    }

    const rows = folder.entries.map(toRow);
    rowsByPath = new Map(rows.map(function (row) { return [row.path, row]; }));
    table.setItemDataList(rows);
    // WHY: going up (Up, Cmd + Up, the path), the folder we come from is selected, so the keys go on from it
    if (oldFolder) table.selectItem(rowsByPath.get(childPathOf(oldFolder, folder)));

    fitCrumbs();
    btnUp.setEnabled(folder.parent ? 1 : 0);
    showCounts(folder);
    showSpeed(folder);

};

// The folder inside "folder" on the path of "oldFolder" (oldFolder: /a/b/c, folder: /a -> /a/b), or ""
const childPathOf = function (oldFolder, folder) {
    const index = oldFolder.crumbs.findIndex(function (crumb) { return crumb.path == folder.path; });
    if (index == -1 || index == oldFolder.crumbs.length - 1) return "";
    return oldFolder.crumbs[index + 1].path;
};

const clearFilter = function () {
    table.searchKeyword = "";
    table.searchInput.setValue("", 1);
};

// A row of the table: the entry of Rust with the values of the columns (the size of a measured folder: sizes.js)
const toRow = function (entry) {
    return {
        icon: entry.isFolder ? "folder" : "file",
        name: entry.name,
        kind: kindOf(entry),
        size: entry.isFolder ? Sizes.sizeOf(entry.path) : entry.size,
        modified: entry.modified,
        path: entry.path,
        isFolder: entry.isFolder,
    };
};

// sizes.js: a folder is measured. Only the rows that are seen are drawn again.
const setRowSize = function (path, bytes) {
    const row = rowsByPath.get(path);
    if (!row) return;
    row.size = bytes;
    table.refreshData();
};

const toCrumbItem = function (crumb) {
    return { text: crumb.name, key: crumb.path };
};

// The path fits the top bar: the first step of CRUMB_STEPS that leaves room for the check box and the theme button
const fitCrumbs = function () {
    if (!currentFolder) return;
    const items = currentFolder.crumbs.map(toCrumbItem);
    // WHY shrink 0: the path keeps its whole width while the top bar is measured
    crumbs.shrink = 0;
    CRUMB_STEPS.some(function (step) {
        crumbs.itemsAfterCollapse = step.itemsAfterCollapse;
        crumbs.setItems(step.isLastOnly ? items.slice(-1) : items, 1);
        crumbs.setMaxItems(step.maxItems);
        return !isTopRowFull();
    });
    // WHY shrink 1: a path that is still too long is cut with "…", and the last buttons stay in the window
    crumbs.shrink = 1;
};

// WHY the theme button: it is the last object of the row; it goes over the padding of the row when the row is full
const isTopRowFull = function () {
    const rowRight = topRow.elem.getBoundingClientRect().right - SPACE;
    return Theme.button.elem.getBoundingClientRect().right > rowRight + PIXEL_TOLERANCE;
};

const showError = function (error, titleText = "The folder could not be opened") {
    Toast.error(String(error), { titleText: titleText });
};

// "24 items: 6 folders, 18 files (12.4 MB)". A big folder: "The first 100,000 of 150,000 items: ..."
const showCounts = function (folder) {

    const folderCount = folder.entries.filter(function (entry) { return entry.isFolder; }).length;
    const fileCount = folder.entries.length - folderCount;
    const fileSize = folder.entries.reduce(function (sum, entry) { return sum + entry.size; }, 0);

    let text = countText(folder.total, "item");
    if (folder.entries.length < folder.total) text = "The first " + formatNumber(folder.entries.length) + " of " + text;
    text += ": " + countText(folderCount, "folder") + ", " + countText(fileCount, "file");
    if (fileCount > 0) text += " (" + formatSize(fileSize) + ")";
    lblCount.plainText = text;

};

// "Read by Rust in 0.4 ms". In a browser: the sample data.
const showSpeed = function (folder) {
    if (!Backend.isInApp()) {
        lblSpeed.plainText = "Sample data: run the app with cargo tauri dev";
        return;
    }
    lblSpeed.plainText = "Read by Rust in " + formatMillis(folder.millis);
};

// *** EVENTS:

const onRowClick = function (self, row) {
    if (!row.isFolder) return;
    openFolder(row.path);
};

const onCrumbClick = function (self, item) {
    openFolder(item.key);
};

const onHiddenChange = function (self) {
    showHidden = basic.isOn(self.checked);
    // WHY the folder on its way first: asking for the one that is shown would cancel it
    if (waitingPath !== null) openFolder(waitingPath);
    else if (currentFolder) openFolder(currentFolder.path);
};

// Cmd + Up (Ctrl + Up): the folder above, as in Finder. Cmd + O (Ctrl + O): the folder dialog.
const KEY_ACTIONS = { ArrowUp: openParent, o: chooseFolder };

const onKeyDown = function (event) {
    const isCommandKey = event.metaKey || event.ctrlKey;
    if (!isCommandKey) return;
    const action = KEY_ACTIONS[event.key];
    if (!action) return;
    event.preventDefault();
    action();
};

// *** TEXTS:

// "Folder", the extension of a file ("PDF"), or "File"
const kindOf = function (entry) {
    if (entry.isFolder) return "Folder";
    const dot = entry.name.lastIndexOf(".");
    // WHY dot > 0: ".zshrc" is a name, not an extension
    if (dot > 0 && dot < entry.name.length - 1) return entry.name.slice(dot + 1).toUpperCase();
    return "File";
};

// 1243500 -> "1.2 MB"
const formatSize = function (bytes) {
    let size = bytes;
    let unit = 0;
    while (size >= SIZE_UNIT && unit < SIZE_NAMES.length - 1) {
        size = size / SIZE_UNIT;
        unit++;
    }
    if (unit == 0) return countText(bytes, "byte");
    return size.toFixed(size < 10 ? 1 : 0) + " " + SIZE_NAMES[unit];
};

// "2026-11-04 14:05" (local time)
const formatDate = function (millis) {
    if (!millis) return "";
    const date = new Date(millis);
    const day = date.getFullYear() + "-" + basic.twoDigitFormat(date.getMonth() + 1) + "-" + basic.twoDigitFormat(date.getDate());
    return day + " " + basic.twoDigitFormat(date.getHours()) + ":" + basic.twoDigitFormat(date.getMinutes());
};

const formatMillis = function (millis) {
    if (millis < 10) return millis.toFixed(1) + " ms";
    if (millis < 1000) return Math.round(millis) + " ms";
    return (millis / 1000).toFixed(1) + " s";
};

// 100000 -> "100,000"
const formatNumber = function (number) {
    return number.toLocaleString("en-US");
};

// countText(1, "file") -> "1 file", countText(3000, "file") -> "3,000 files"
const countText = function (count, name) {
    return formatNumber(count) + " " + name + (count == 1 ? "" : "s");
};
