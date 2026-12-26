/* Bismillah */

/*

search.js - Long Table

THE SEARCH: the bar over the table. A text (0417) in every column or in one of them, and a second condition on top of
it: a column over, under or between values ("minutes" over 60, "start" between 2025-01-01 and 2025-01-31). Only the
rows found stay in the table, each with its own row number in the file; one line tells how many were found.
- Rust searches in a thread (src-tauri/src/find.rs): typing goes on at any moment, a new text starts a new search and
  stops the one before it. The found rows come while it runs ("find-progress", "find-done").
- A click on a found row shows it in its place in the file, between the rows before and after it (MARK_COLOR);
  "Back to the found rows" (or Escape) goes back.
- The table of app.js shows Search.rows while Search.isShown(): the same lines, the same scroll bar.

*/

"use strict";

const Search = {};

Search.LINE_HEIGHT = 48; // the line of the text; the line of the condition is as high
Search.WAIT = 250; // ms after the last key before a search starts
Search.MAX_LISTED = 2000000; // MAX_FOUND of find.rs: more are counted, these are listed
Search.KINDS = [
    { key: "over", text: "is over" },
    { key: "under", text: "is under" },
    { key: "between", text: "is between" },
];
Search.ICON_PLUS = lineIcon('<path d="M12 5v14M5 12h14"/>');

Search.view = "file"; // "file": the rows of the file, "found": the found rows, "place": a found row in its place
Search.findId = 0; // the number of the last search (the events of an older one are dropped)
Search.found = 0; // the rows found (more than MAX_LISTED are counted, not listed)
Search.done = false;
Search.millis = 0;
Search.column = -1; // -1: every column
Search.isConditionShown = false;
Search.conditionColumn = null;
Search.kind = "over";
Search.fileTop = 0; // the row at the top of the file view when the search began: it comes back when the search ends
Search.foundTop = 0; // the found row at the top before a row was shown in its place
Search.timer = null;
Search.keptSearch = null; // the search of the page before it was drawn again in another look (theme.js)

// The found rows, in the shape of fileRows of app.js: an item is { row, cells }
Search.rows = {
    blocks: new Map(),
    asked: new Set(),
    version: 0,
    total: 0,
    count: function () { return Search.rows.total; },
    read: function (start, count) {
        return Backend.readFound(Search.findId, start, count).then(function (answer) { return answer.rows; });
    },
    numberOf: function (index, item) { return item.row; },
    cellsOf: function (item) { return item.cells; },
};

// *** VIEW:

Search.createBar = function () {

    // BOX: Under the top bar, seen while a file is open
    Search.bar = startBox(0, TOP_BAR_HEIGHT, "100%", Search.LINE_HEIGHT, { color: PAGE_COLOR, border: [0, 0, 0, 1], borderColor: LINE_COLOR, visible: 0 });

        // GROUP: The text, where to look, the condition button, how many were found
        HGroup({ left: 0, top: 0, width: "100%", height: Search.LINE_HEIGHT, align: "left center", gap: 8, padding: [SPACE, 0], position: "absolute", clipContent: 0 });

            Search.input = SearchInput({ styleName: STYLE_NAME, width: 240, height: 32, fontSize: 14, placeholder: "Find, as 0417", clearOnEscape: 1, onChange: Search.onChange, onEnter: Search.runNow });
            Search.input.shrink = 0;
            Search.btnColumn = SmartButton({ labelText: "In every column ▾", styleName: BUTTON_STYLE_NAME, onClick: Search.openColumnMenu });
            Search.btnColumn.shrink = 0;
            Search.btnCondition = SmartButton({ labelText: "Condition", iconFile: Search.ICON_PLUS, styleName: BUTTON_STYLE_NAME, onClick: Search.toggleCondition });
            Search.btnCondition.shrink = 0;

            Search.lblFound = Label({ fontSize: FONT_SIZE, textColor: TEXT_COLOR, ellipsis: 1, grow: 1, textAlign: "right", css: { minWidth: "0px" } });
            Search.btnBack = SmartButton({ labelText: "Back to the found rows", styleName: BUTTON_STYLE_NAME, onClick: Search.backToFound });
            Search.btnBack.shrink = 0;
            Search.btnBack.visible = 0;

        endGroup();

        // GROUP: The second condition: a column, over / under / between, one or two values
        Search.conditionLine = HGroup({ left: 0, top: Search.LINE_HEIGHT, width: "100%", height: Search.LINE_HEIGHT, align: "left center", gap: 8, padding: [SPACE, 0], position: "absolute", clipContent: 0 });

            Label({ text: "and", fontSize: FONT_SIZE, textColor: SOFT_TEXT_COLOR });
            Search.btnConditionColumn = SmartButton({ labelText: "a column ▾", styleName: BUTTON_STYLE_NAME, onClick: Search.openConditionColumnMenu });
            Search.btnKind = SmartButton({ labelText: "is over ▾", styleName: BUTTON_STYLE_NAME, onClick: Search.openKindMenu });
            Search.inputFrom = Search.createValueInput("60, or 2025-01-01");
            Search.lblAnd = Label({ text: "and", fontSize: FONT_SIZE, textColor: SOFT_TEXT_COLOR });
            Search.inputTo = Search.createValueInput("2025-01-31");
            Search.btnRemove = SmartButton({ labelText: "Remove", styleName: BUTTON_STYLE_NAME, onClick: Search.toggleCondition });

        endGroup();

    endBox();

    Search.columnMenu = ContextMenu({ items: [], minWidth: 200, styleName: STYLE_NAME, onClick: Search.onColumnClick });
    Search.conditionColumnMenu = ContextMenu({ items: [], minWidth: 200, styleName: STYLE_NAME, onClick: Search.onConditionColumnClick });
    Search.kindMenu = ContextMenu({ items: Search.KINDS, minWidth: 160, styleName: STYLE_NAME, onClick: Search.onKindClick });
    Search.showCondition();

};

// A field of a value of the condition (a plain Input in the look of the search field)
Search.createValueInput = function (placeholder) {
    const input = Input({
        width: 150, height: 32, fontSize: FONT_SIZE, placeholder: placeholder, color: PAGE_COLOR, textColor: TEXT_COLOR,
        border: 1, borderColor: IS_DARK ? White(0.18) : Black(0.16), round: 6, padding: [10, 0],
    });
    input.shrink = 0;
    input.inputElement.addEventListener("input", Search.onChange);
    input.inputElement.addEventListener("keydown", function (event) {
        if (event.key == "Enter") Search.runNow();
    });
    return input;
};

// The height of the bar over the table (0: no file)
Search.height = function () {
    if (!file) return 0;
    return Search.LINE_HEIGHT * (Search.isConditionShown ? 2 : 1);
};

Search.showCondition = function () {
    Search.conditionLine.visible = Search.isConditionShown ? 1 : 0;
    Search.btnCondition.visible = Search.isConditionShown ? 0 : 1;
    const isBetween = Search.kind == "between";
    Search.lblAnd.visible = isBetween ? 1 : 0;
    Search.inputTo.visible = isBetween ? 1 : 0;
    Search.bar.height = Search.height();
    placeTable();
    if (file) {
        layoutColumns();
        fitRowPool();
        drawRows();
    }
};

// *** THE FILE:

// A file is opened: its columns go into the menus; a search that was typed runs on it
Search.onFileOpened = function (opened) {
    Search.findId++;
    Search.view = "file";
    Search.done = false;
    Search.bar.visible = 1;
    const columns = opened.header.length ? opened.header : (opened.firstRows[0] || []).map(function (cell, index) { return "Column " + (index + 1); });
    const items = columns.map(function (title, index) { return { key: String(index), text: title || "Column " + (index + 1) }; });
    Search.columnMenu.setItems([{ key: "-1", text: "Every column" }].concat(items));
    Search.conditionColumnMenu.setItems(items);
    if (Search.column >= columns.length) Search.chooseColumn(-1);
    if (Search.conditionColumn !== null && Search.conditionColumn >= columns.length) Search.chooseConditionColumn(null);

    const kept = Search.keptSearch;
    Search.keptSearch = null;
    if (kept) Search.restore(kept, columns);
    Search.showButtons();
    Search.showCondition();
    // WHY later: the file view is drawn first (showFile of app.js), so its first row is kept for the end of the search
    if (Search.isActive()) setTimeout(Search.runNow, 0);
};

// What theme.js keeps when the page is drawn again in another look
Search.keep = function () {
    return {
        text: Search.input.getValue(), column: Search.column, isConditionShown: Search.isConditionShown,
        conditionColumn: Search.conditionColumn, kind: Search.kind,
        from: Search.inputFrom.inputElement.value, to: Search.inputTo.inputElement.value,
    };
};

Search.restore = function (kept, columns) {
    Search.input.setValue(kept.text || "", 1);
    Search.chooseColumn(kept.column < columns.length ? kept.column : -1);
    Search.isConditionShown = Boolean(kept.isConditionShown);
    Search.chooseConditionColumn(kept.conditionColumn !== null && kept.conditionColumn < columns.length ? kept.conditionColumn : null);
    Search.chooseKind(kept.kind || "over");
    Search.inputFrom.inputElement.value = kept.from || "";
    Search.inputTo.inputElement.value = kept.to || "";
};

// The row at the top of the file view (theme.js keeps it)
Search.fileTopRow = function () {
    return Search.view == "found" ? Search.fileTop : topRow;
};

// *** STATE:

Search.isShown = function () {
    return Search.view == "found";
};

Search.isInPlace = function () {
    return Search.view == "place";
};

Search.isDone = function () {
    return Search.done;
};

Search.isMenuOpen = function () {
    return Search.columnMenu.isOpen() || Search.conditionColumnMenu.isOpen() || Search.kindMenu.isOpen();
};

// The condition, or null when it is not whole (no column, or a value is missing)
Search.conditionValue = function () {
    if (!Search.isConditionShown || Search.conditionColumn === null) return null;
    const from = Search.inputFrom.inputElement.value.trim();
    const to = Search.inputTo.inputElement.value.trim();
    if (!from || (Search.kind == "between" && !to)) return null;
    return { column: Search.conditionColumn, kind: Search.kind, from: from, to: Search.kind == "between" ? to : "" };
};

Search.isActive = function () {
    return Search.input.getValue().trim() !== "" || Search.conditionValue() !== null;
};

// *** THE SEARCH:

// A key in a field: the search starts when the typing rests
Search.onChange = function () {
    Search.timer = waitAndRun(Search.timer, Search.runNow, Search.WAIT);
};

Search.runNow = function () {
    clearTimeout(Search.timer);
    if (!file) return;
    if (!Search.isActive()) {
        Search.clear();
        return;
    }
    if (Search.view == "file") Search.fileTop = topRow;
    Search.findId++;
    const findId = Search.findId;
    resetRows(Search.rows, findId);
    Search.rows.total = 0;
    Search.found = 0;
    Search.done = false;
    Search.millis = 0;
    Search.view = "found";
    markedRow = null;
    waitingRow = null;
    topRow = 0;
    Search.showFoundText(0);
    Search.showButtons();
    drawRows();
    Backend.findRows(file.job, findId, Search.input.getValue().trim(), Search.column, Search.conditionValue())
        .catch(function (error) {
            if (findId != Search.findId) return;
            Search.done = true;
            Search.lblFound.plainText = "";
            showError(error, "The search did not start");
        });
};

// The fields are empty: the rows of the file come back, at the row they were
Search.clear = function () {
    if (Search.view == "file") return;
    Search.findId++;
    Backend.stopFind();
    Search.view = "file";
    Search.done = false;
    markedRow = null;
    waitingRow = null;
    Search.lblFound.plainText = "";
    Search.showButtons();
    scrollTo(Search.fileTop);
};

Search.listen = function () {
    Backend.listen("find-progress", Search.onProgress);
    Backend.listen("find-done", Search.onDone);
};

Search.onProgress = function (progress) {
    if (progress.find != Search.findId) return;
    Search.setFound(progress.found);
    Search.showFoundText(progress.size > 0 ? progress.bytes / progress.size : 0);
    if (Search.isShown()) drawRows();
};

Search.onDone = function (done) {
    if (done.find != Search.findId) return;
    Search.done = true;
    Search.millis = done.millis;
    Search.setFound(done.found);
    Search.showFoundText(1);
    if (Search.isShown()) drawRows();
    if (done.error) showError(done.error, "The search could not read the whole file");
};

Search.setFound = function (found) {
    Search.found = found;
    Search.rows.total = Math.min(found, Search.MAX_LISTED);
};

// "Searching... 45%  ·  1,234 found", then "4,163 found in 5,000,000 rows  ·  1.2 s"
Search.showFoundText = function (part) {
    const found = countText(Search.found, "row") + " found";
    if (!Search.done) {
        Search.lblFound.plainText = "Searching... " + Math.floor(part * 100) + "%  ·  " + found;
        return;
    }
    // WHY file.done: a search that ends before the count must not tell a part of the rows as all of them
    let text = found + (file.done ? " in " + formatNumber(totalRows) + " rows" : "") + "  ·  " + formatMillis(Search.millis);
    if (Search.found > Search.MAX_LISTED) text += " (the first " + formatNumber(Search.MAX_LISTED) + " are listed)";
    Search.lblFound.plainText = text;
};

// *** A FOUND ROW IN ITS PLACE:

// USAGE: Search.showInPlace(4812376) (the row of the file, from 0)
Search.showInPlace = function (row) {
    Search.foundTop = topRow;
    Search.view = "place";
    Search.showButtons();
    showRowInPlace(row);
};

Search.backToFound = function () {
    if (Search.view != "place") return;
    Search.view = "found";
    markedRow = null;
    waitingRow = null;
    Search.showButtons();
    scrollTo(Search.foundTop);
};

Search.showButtons = function () {
    Search.btnBack.visible = Search.view == "place" ? 1 : 0;
};

// *** THE MENUS:

Search.openColumnMenu = function () {
    Search.columnMenu.openBelow(Search.btnColumn);
};

Search.onColumnClick = function (self, item) {
    Search.chooseColumn(Number(item.key));
    if (Search.isActive()) Search.runNow();
};

Search.chooseColumn = function (column) {
    Search.column = column;
    const item = Search.columnMenu.getItemByKey(String(column));
    Search.btnColumn.setLabelText(column < 0 || !item ? "In every column ▾" : "In " + item.text + " ▾");
    Search.columnMenu.getItems().forEach(function (it) {
        if (it.key !== undefined) Search.columnMenu.setItemChecked(it.key, it.key == String(column) ? 1 : 0);
    });
};

Search.openConditionColumnMenu = function () {
    Search.conditionColumnMenu.openBelow(Search.btnConditionColumn);
};

Search.onConditionColumnClick = function (self, item) {
    Search.chooseConditionColumn(Number(item.key));
    Search.inputFrom.focus();
    if (Search.conditionValue()) Search.runNow();
};

Search.chooseConditionColumn = function (column) {
    Search.conditionColumn = column;
    const item = column === null ? null : Search.conditionColumnMenu.getItemByKey(String(column));
    Search.btnConditionColumn.setLabelText(item ? item.text + " ▾" : "a column ▾");
};

Search.openKindMenu = function () {
    Search.kindMenu.openBelow(Search.btnKind);
};

Search.onKindClick = function (self, item) {
    Search.chooseKind(item.key);
    Search.showCondition();
    Search.runNow();
};

Search.chooseKind = function (kind) {
    Search.kind = kind;
    const found = Search.KINDS.find(function (it) { return it.key == kind; }) || Search.KINDS[0];
    Search.btnKind.setLabelText(found.text + " ▾");
};

// The Condition button and Remove: the line of the condition comes and goes (Remove forgets the condition)
Search.toggleCondition = function () {
    Search.isConditionShown = !Search.isConditionShown;
    if (!Search.isConditionShown) {
        Search.inputFrom.inputElement.value = "";
        Search.inputTo.inputElement.value = "";
    }
    Search.showCondition();
    if (Search.isConditionShown) Search.openConditionColumnMenu();
    else Search.runNow();
};

// *** PICTURES of node _basic/tools/check.js (in a browser, with the sample file of backend.js)

window.checkViews = window.checkViews || {};
window.checkViews.search = function () {
    openFile(Backend.SAMPLE_PATH);
    setTimeout(function () {
        Search.input.setValue("0417");
        Search.chooseColumn(4);
        Search.isConditionShown = true;
        Search.chooseConditionColumn(5);
        Search.chooseKind("over");
        Search.inputFrom.inputElement.value = "30";
        Search.showCondition();
        Search.runNow();
    }, 300);
};
