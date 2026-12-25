/* Bismillah */

/*

app.js - Folder Sizes

THE PAGE OF THE APP: what fills a folder. Choose a folder; Rust measures it (src-tauri/src/scan.rs) and the page shows
what is in it as it is measured: the largest on top, each with its size and a bar, and the status bar counts the files.
Stop keeps what was found. A click on a folder opens it at once, from what Rust has already measured.
backend.js is the bridge to Rust; scan.js starts and stops the measure; theme.js has the light and the dark look.

The keys: click a row, then ↑ ↓ Page Up / Page Down Home End, Enter opens a folder, Cmd / Ctrl + ↑ goes up,
Cmd / Ctrl + O chooses a folder.

Started Date: December 2026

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
const TITLE_TEXT_COLOR = IS_DARK ? White(0.92) : Black(0.85);
const STYLE_NAME = IS_DARK ? "dark" : "light"; // the style package of the components
const BUTTON_STYLE_NAME = IS_DARK ? "ozdenDark" : "ozden"; // the one of SmartButton: with a line at the bottom
const MAIN_TONE = IS_DARK ? "blueDark" : "blue";
const STOP_TONE = IS_DARK ? "orangeDark" : "orange";
// The bars of the sizes: a folder in the blue of its icon, a file in gray, on a light track
const FOLDER_BAR_COLOR = IS_DARK ? "#5B8DEF" : "#2F6FED";
const FILE_BAR_COLOR = IS_DARK ? "#8E8F94" : "#A9AAAE";
const TRACK_COLOR = IS_DARK ? White(0.08) : Black(0.06);
const SPACE = 16;
const BUTTON_GAP = 8;
const TOP_BAR_HEIGHT = 72;
const STATUS_BAR_HEIGHT = 40;
const STATUS_SIDE_SPACE = 20; // px: the texts of the status bar from the sides of the window
const STATUS_FONT_SIZE = 13;
const START_TITLE_SIZE = 24;
const START_TEXT_SIZE = 15;
const START_WIDTH = 420;
const MAX_CRUMBS = 5; // a deeper path shows "…" in its middle
// A narrow window shows fewer parts of the path (fitCrumbs): "Projects › … › web-shop › dist", then "Projects › … › dist"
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

// THE TABLE: SmartTable makes only the rows that are seen. Rust sends the rows the largest first, so the titles do not
// sort (the order of sizes is the point of the app).
const ROW_HEIGHT = 40;
const TABLE_TITLE_HEIGHT = 48;
const TABLE_INFO_HEIGHT = 52; // the line under the rows: the filter and "1 - 12 / 932"
const ROW_ICON_SIZE = 22;
const MIN_NAME_WIDTH = 180;
const SHARE_BAR_WIDTH = 120;
const SHARE_BAR_HEIGHT = 8;
const SHARE_TEXT_WIDTH = 48;
const MIN_BAR_WIDTH = 2; // px: a share that is not 0 is seen
const COLUMN = { mark: 0, icon: 1, name: 2, size: 3, share: 4, files: 5 };
// THE MAP beside the table (map.js): the table keeps the room of its columns, the map takes the rest
const TABLE_MIN_WIDTH = 740; // px: the columns at their smallest, and the scroll of the table
const TABLE_SHARE = 0.55; // of the width, in a wide window
const COLUMNS = [ // the name takes the width that is left (fitColumns)
    { name: "", dataTitle: "mark", dataType: "string", width: 40, sortable: 0 }, // the box that marks it (room.js)
    { name: "", dataTitle: "icon", dataType: "string", width: 44, sortable: 0 },
    { name: "Name", dataTitle: "name", dataType: "string", width: MIN_NAME_WIDTH, sortable: 0 },
    { name: "Size", dataTitle: "size", dataType: "integer", width: 110, sortable: 0 },
    { name: "Of this folder", dataTitle: "share", dataType: "float", width: SHARE_BAR_WIDTH + SHARE_TEXT_WIDTH + 40, sortable: 0 },
    { name: "Files", dataTitle: "files", dataType: "integer", width: 120, sortable: 0 },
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
    open: lineIcon('<path d="M3 19V6a1.5 1.5 0 0 1 1.5-1.5h4.2l2.2 2.5h6.6A1.5 1.5 0 0 1 19 8.5V10"/><path d="M3 19l2.6-7.9A1.5 1.5 0 0 1 7 10h13.4a1 1 0 0 1 .95 1.3L19 19z"/>'),
    folder: twoToneIcon('<path d="M2.5 18V5.5a2 2 0 0 1 2-2h4.6a2 2 0 0 1 1.5.7l1.4 1.8h7.5a2 2 0 0 1 2 2V18z" fill="STRONG"/><rect x="2.5" y="8" width="19" height="12.5" rx="2.5" fill="LIGHT"/>', "#93B7F7", "#2F6FED"),
    file: twoToneIcon('<rect x="4" y="2.5" width="16" height="19" rx="3" fill="LIGHT"/><path d="M8 8h8M8 12h8M8 16h5" fill="none" stroke="STRONG" stroke-width="2" stroke-linecap="round"/>', "#C4C5C9", "#6E6F74"),
};

let currentView = null; // the last answer of Backend.folderView() that is shown
let wantedId = null; // the folder the page asked for last (a refresh asks for it, not for the one that is shown)
let lastViewNumber = 0;
let rowsByKey = new Map(); // "d12" (a folder) or "f:name" (a file) -> its row: the same row object at every refresh
let topRow, btnUp, crumbs, tableBox, table, startView, lblCount, lblScan;

// *** START:

const start = function () {

    page.color = PAGE_COLOR;
    Toast.setOptions({ theme: STYLE_NAME, offsetTop: TOP_BAR_HEIGHT + SPACE });

    createTopBar();
    createTable();
    MapView.create(0, TOP_BAR_HEIGHT + SPACE, 0, "calc(100% - " + (TOP_BAR_HEIGHT + SPACE + STATUS_BAR_HEIGHT) + "px)");
    createStartView();
    createStatusBar();
    Room.createBar();
    fitSplit();
    fitColumns();
    showStart(1);

    window.addEventListener("keydown", onKeyDown);
    page.onResize(function () {
        fitSplit();
        fitCrumbs();
        fitColumns();
    });
    Scan.listen();
    Theme.listen();
    Scan.goOn(Theme.takeShownFolder());

};

// *** VIEW:

const createTopBar = function () {

    // BOX: Top bar
    startBox(0, 0, "100%", TOP_BAR_HEIGHT, { color: BAR_COLOR, css: { borderBottom: "1px solid " + LINE_COLOR } });

        // GROUP: The buttons, the path and the theme in a row
        topRow = HGroup({ width: "100%", height: "100%", align: "left center", gap: SPACE, padding: [SPACE, 0], clipContent: 0 });

            // GROUP: Buttons
            HGroup({ hug: 1, gap: BUTTON_GAP, shrink: 0, clipContent: 0 });
                btnUp = SmartButton({ labelText: "Up", iconFile: ICONS.up, styleName: BUTTON_STYLE_NAME, onClick: openParent });
                btnUp.setEnabled(0);
                SmartButton({ labelText: "Open...", iconFile: ICONS.open, styleName: BUTTON_STYLE_NAME, onClick: chooseFolder });
                Scan.createButton();
            endGroup();

            crumbs = Breadcrumbs({ styleName: STYLE_NAME, maxItems: MAX_CRUMBS, onClick: onCrumbClick });
            crumbs.css = { minWidth: "0px" };
            crumbs.shrink = 1;

            // BOX: The free room (pushes the theme button to the right)
            Box({ width: 1, height: 1, color: "transparent", grow: 1 });

            Theme.createButton();

        endGroup();

    endBox();

};

const createTable = function () {

    // BOX: The place of the table
    tableBox = startBox(SPACE, TOP_BAR_HEIGHT + SPACE, "calc(100% - " + (SPACE * 2) + "px)", "calc(100% - " + (TOP_BAR_HEIGHT + SPACE + STATUS_BAR_HEIGHT) + "px)", { color: "transparent" });

        // TABLE: What is in the folder, the largest first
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
            sortByTitleIndex: -1, // WHY -1: the order of Rust (the largest first)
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

    if (columnIndex == COLUMN.mark) Room.createCell(cell);

    if (columnIndex == COLUMN.icon) {
        cell.label.visible = 0;
        // ICON: Folder or file
        cell.icon = Icon({ width: ROW_ICON_SIZE, height: ROW_ICON_SIZE });
        cell.add(cell.icon);
    }

    if (columnIndex == COLUMN.share) {
        cell.label.visible = 0;
        // BOX: The track of the bar, and the bar of the share in it
        cell.track = Box({ width: SHARE_BAR_WIDTH, height: SHARE_BAR_HEIGHT, round: SHARE_BAR_HEIGHT / 2, color: TRACK_COLOR });
        cell.bar = Box({ left: 0, top: 0, width: 0, height: "100%", round: SHARE_BAR_HEIGHT / 2, color: FOLDER_BAR_COLOR });
        cell.track.add(cell.bar);
        cell.add(cell.track);
        // LABEL: "42%"
        cell.percent = Label({ width: SHARE_TEXT_WIDTH, fontSize: STATUS_FONT_SIZE, textColor: STATUS_TEXT_COLOR, css: { textAlign: "right" } });
        cell.add(cell.percent);
    }

    // WHY css: a group gets its align when it is made; the numbers stand at the right
    if (columnIndex == COLUMN.size || columnIndex == COLUMN.files) cell.css = { justifyContent: "flex-end" };

    return cell;

};

// A cell shows the value of another row (SmartTable fills only the rows that are seen)
const updateCellView = function (cell, columnIndex, value) {

    // SmartTable keeps the row of a line in it
    const row = cell.containerBox.itemData;

    if (columnIndex == COLUMN.mark) Room.updateCell(cell);

    if (columnIndex == COLUMN.icon && cell.iconName != value) {
        cell.iconName = value;
        cell.icon.load(ICONS[value]);
    }

    // WHY: a folder that is not read yet has no count; "0 files" would say that it is empty
    const isNotRead = row.step == "waiting" && row.size == 0;
    if (columnIndex == COLUMN.size) cell.label.plainText = sizeTextOf(row);
    if (columnIndex == COLUMN.files) cell.label.plainText = (row.isFolder && !isNotRead) ? countText(value, "file") : "";

    if (columnIndex == COLUMN.share) {
        const width = value > 0 ? Math.max(MIN_BAR_WIDTH, Math.round(value * SHARE_BAR_WIDTH)) : 0;
        if (cell.barWidth !== width) {
            cell.barWidth = width;
            cell.bar.width = width;
        }
        cell.bar.color = row.isFolder ? FOLDER_BAR_COLOR : FILE_BAR_COLOR;
        cell.percent.plainText = isNotRead ? "" : percentText(value);
    }

};

// "1.2 GB", "–" (not measured yet), or "≥ 1.2 GB": a part of the whole (stopped, or a folder in it could not be read)
const sizeTextOf = function (row) {
    if (row.step == "waiting" && row.size == 0) return "–";
    return (isPartial(row) ? "≥ " : "") + formatSize(row.size);
};

const isPartial = function (row) {
    const isLeftHalf = row.step != "done" && !Scan.isRunning;
    return row.skipped > 0 || isLeftHalf;
};

// The name takes the width that is left (the columns of SmartTable have fixed widths)
const fitColumns = function () {
    const otherWidths = COLUMNS.reduce(function (sum, column, index) {
        return (index == COLUMN.name) ? sum : sum + column.width;
    }, 0);
    // WHY the box, not the table: the table takes the width of its box a moment later (fitSplit gives the box its width)
    const tableWidth = tableBox.width - table.getVerticalScrollWidth();
    table.setTitleCellWidth(COLUMN.name, Math.max(MIN_NAME_WIDTH, tableWidth - otherWidths));
};

// The table at the left, the map beside it (the map draws itself again when its size changes)
const fitSplit = function () {
    const room = page.width - SPACE * 3;
    const tableWidth = Math.max(TABLE_MIN_WIDTH, Math.round(room * TABLE_SHARE));
    tableBox.width = tableWidth;
    MapView.box.left = SPACE * 2 + tableWidth;
    MapView.box.width = Math.max(0, room - tableWidth);
    // The bar of the marks (room.js) takes its room over the status bar while something is marked
    const barHeight = (Room.bar && Room.bar.visible) ? Room.BAR_HEIGHT : 0;
    const height = Math.max(0, page.height - TOP_BAR_HEIGHT - SPACE - STATUS_BAR_HEIGHT - barHeight - (barHeight ? SPACE : 0));
    tableBox.height = height;
    MapView.box.height = height;
};

// Before a folder is chosen: what the app does, and the button that starts it
const createStartView = function () {

    startView = startBox(SPACE, TOP_BAR_HEIGHT + SPACE, "calc(100% - " + (SPACE * 2) + "px)", "calc(100% - " + (TOP_BAR_HEIGHT + SPACE + STATUS_BAR_HEIGHT) + "px)", { color: "transparent" });

        // GROUP: In the middle of the window
        VGroup({ align: "center", gap: SPACE });

            Label({ text: "What fills this folder?", fontSize: START_TITLE_SIZE, fontWeight: "bold", textColor: TITLE_TEXT_COLOR });
            Label({
                text: "Choose a folder. Everything in it comes into the list as it is measured, the largest on top.",
                width: START_WIDTH,
                fontSize: START_TEXT_SIZE,
                textColor: STATUS_TEXT_COLOR,
                css: { whiteSpace: "normal", lineHeight: "1.4", textAlign: "center" },
            });
            SmartButton({ labelText: "Choose a folder...", iconFile: ICONS.open, styleName: BUTTON_STYLE_NAME, tone: MAIN_TONE, onClick: chooseFolder });

        endGroup();

    endBox();

};

const showStart = function (isShown) {
    startView.visible = isShown ? 1 : 0;
    tableBox.visible = isShown ? 0 : 1;
    MapView.box.visible = isShown ? 0 : 1;
};

const createStatusBar = function () {

    // GROUP: Status bar: this folder on the left, the measure on the right
    HGroup({ left: 0, bottom: 0, width: "100%", height: STATUS_BAR_HEIGHT, align: "left center", gap: SPACE, padding: [STATUS_SIDE_SPACE, 0], position: "absolute" });

        lblCount = Label({ fontSize: STATUS_FONT_SIZE, textColor: STATUS_TEXT_COLOR, ellipsis: 1, css: { minWidth: "0px" } });
        Box({ width: 1, height: 1, color: "transparent", grow: 1 });
        lblScan = Label({ fontSize: STATUS_FONT_SIZE, textColor: STATUS_TEXT_COLOR });
        lblScan.shrink = 0;

    endGroup();

};

// *** FOLDERS:

// Asks Rust for a folder of the measure and shows it. USAGE: openFolder(0) opens the chosen folder
// WHY a number: an answer that comes after a newer question is not shown
const openFolder = function (id) {

    wantedId = id;
    lastViewNumber++;
    const viewNumber = lastViewNumber;
    const job = Scan.job;

    Backend.folderView(job, id)
        .then(function (view) {
            if (viewNumber == lastViewNumber) showView(view);
        })
        .catch(function (error) {
            if (viewNumber == lastViewNumber && job == Scan.job) showError(error);
        });

};

// The measure goes on: the folder is asked again, its rows get their new sizes
const refreshFolder = function () {
    if (wantedId !== null && Scan.job) openFolder(wantedId);
};

const openParent = function () {
    if (!currentView || currentView.crumbs.length < 2) return;
    openFolder(currentView.crumbs[currentView.crumbs.length - 2].id);
};

// A plugin of Tauri: the folder dialog of the system opens at the folder that is measured
const chooseFolder = function () {
    Backend.chooseFolder(Scan.rootPath)
        .then(function (path) {
            // WHY: null is the answer of a dialog closed with Cancel
            if (path) Scan.start(path);
        })
        .catch(showError);
};

const showView = function (view) {

    const oldView = currentView;
    const isSameFolder = Boolean(oldView) && oldView.job == view.job && oldView.id == view.id;
    currentView = view;
    showStart(0);

    if (!isSameFolder) {
        rowsByKey = new Map();
        clearFilter();
    }
    const rows = view.entries.map(function (entry) { return toRow(entry, view); });
    rowsByKey = new Map(rows.map(function (row) { return [row.key, row]; }));
    table.lblNoDataFound.plainText = (view.step == "waiting") ? "Not measured yet" : "Nothing here";

    if (isSameFolder) {
        showRowsInPlace(rows);
    } else {
        table.setItemDataList(rows);
        // WHY: going up (Up, Cmd + Up, the path), the folder we come from is selected, so the keys go on from it
        const cameFrom = oldView && oldView.job == view.job ? childIdOf(oldView, view) : null;
        if (cameFrom !== null) table.selectItem(rowsByKey.get("d" + cameFrom));
    }

    // WHY the same rows: the map and the list show the same answer of Rust
    MapView.show(view, rows);

    if (!isSameFolder) fitCrumbs();
    btnUp.setEnabled(view.crumbs.length > 1 ? 1 : 0);
    showCounts(view);

};

// WHY not setItemDataList: it takes the rows to the top. A refresh comes every 200 ms while Rust measures, and the
// person may be scrolling down the list. The rows are the same objects (toRow), so the selected one stays selected.
const showRowsInPlace = function (rows) {
    if (table.searchKeyword) {
        table.setItemDataList(rows);
        return;
    }
    const topIndex = table.startedItemIndexForScrolling;
    table.itemDataList = rows;
    table.visibleItemDataList = rows.slice();
    table.startedItemIndexForScrolling = Math.max(0, Math.min(topIndex, rows.length - table.itemLineCount));
    if (table.selectedItemData && !rows.includes(table.selectedItemData)) table.selectedItemData = null;
    table.refreshData();
    table.syncScrollPosition();
};

// The folder inside "view" on the path of "oldView" (oldView: a/b/c, view: a -> the id of b), or null
const childIdOf = function (oldView, view) {
    const index = oldView.crumbs.findIndex(function (crumb) { return crumb.id == view.id; });
    if (index == -1 || index == oldView.crumbs.length - 1) return null;
    return oldView.crumbs[index + 1].id;
};

const clearFilter = function () {
    table.searchKeyword = "";
    table.searchInput.setValue("", 1);
};

// A row of the table: the entry of Rust with the values of the columns. The same object at every refresh.
const toRow = function (entry, view) {
    const key = entry.isFolder ? "d" + entry.id : "f:" + entry.name;
    const row = rowsByKey.get(key) || { key: key };
    row.icon = entry.isFolder ? "folder" : "file";
    row.name = entry.name;
    row.size = entry.bytes;
    row.share = view.bytes > 0 ? entry.bytes / view.bytes : 0;
    row.files = entry.files;
    row.id = entry.id;
    row.isFolder = entry.isFolder;
    row.step = entry.step;
    row.skipped = entry.skipped;
    return row;
};

const toCrumbItem = function (crumb) {
    return { text: crumb.name, key: crumb.id };
};

// The path fits the top bar: the first step of CRUMB_STEPS that leaves room for the theme button
const fitCrumbs = function () {
    if (!currentView) return;
    const items = currentView.crumbs.map(toCrumbItem);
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

// "This folder: 24 items, 12.4 GB in 1,204 files". A big folder: "The largest 1,000 of 150,000 items: ..."
const showCounts = function (view) {
    let text = countText(view.itemCount, "item");
    if (view.entries.length < view.itemCount) text = "The largest " + formatNumber(view.entries.length) + " of " + text;
    const size = (view.skipped > 0 || (view.step != "done" && !view.running) ? "≥ " : "") + formatSize(view.bytes);
    lblCount.plainText = "This folder: " + text + ", " + size + " in " + countText(view.files, "file");
};

// *** EVENTS:

const onRowClick = function (self, row) {
    if (!row.isFolder) return;
    openFolder(row.id);
};

const onCrumbClick = function (self, item) {
    openFolder(item.key);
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

// 0.42 -> "42%", 0.004 -> "0.4%", a share that is not 0 never "0%"
const percentText = function (share) {
    const percent = share * 100;
    if (percent == 0) return "0%";
    if (percent < 0.1) return "< 0.1%";
    return percent.toFixed(percent < 10 ? 1 : 0) + "%";
};

// 850 -> "850 ms", 4200 -> "4.2 s", 125000 -> "2 min 5 s"
const formatDuration = function (millis) {
    if (millis < 1000) return Math.round(millis) + " ms";
    if (millis < 60000) return (millis / 1000).toFixed(1) + " s";
    const seconds = Math.round(millis / 1000);
    return Math.floor(seconds / 60) + " min " + (seconds % 60) + " s";
};

// 100000 -> "100,000"
const formatNumber = function (number) {
    return number.toLocaleString("en-US");
};

// countText(1, "file") -> "1 file", countText(3000, "file") -> "3,000 files"
const countText = function (count, name) {
    return formatNumber(count) + " " + name + (count == 1 ? "" : "s");
};

// *** THE CHECK OF THE PAGE (node _basic/tools/check.js): a picture of each state, with the sample measure
window.checkViews = {
    measuring: function () {
        Scan.start(Backend.SAMPLE_FOLDER);
        return new Promise(function (resolve) {
            setTimeout(function () {
                Backend.pauseSampleScan();
                resolve();
            }, 1600);
        });
    },
    measured: function () {
        Scan.start(Backend.SAMPLE_FOLDER);
        Backend.finishSampleScan();
        return new Promise(function (resolve) { setTimeout(resolve, 300); });
    },
    marked: function () {
        return window.checkViews.measured().then(function () {
            const rows = currentView.entries.map(function (entry) { return rowsByKey.get(entry.isFolder ? "d" + entry.id : "f:" + entry.name); });
            Room.toggle(rows[0], currentView);
            Room.toggle(rows[2], currentView);
        });
    },
    confirm: function () {
        return window.checkViews.marked().then(function () {
            Room.confirm();
            return new Promise(function (resolve) { setTimeout(resolve, 400); });
        });
    },
    inside: function () {
        Scan.start(Backend.SAMPLE_FOLDER);
        Backend.finishSampleScan();
        return new Promise(function (resolve) {
            setTimeout(function () {
                openFolder(currentView.entries[0].id);
                setTimeout(resolve, 300);
            }, 300);
        });
    },
};
