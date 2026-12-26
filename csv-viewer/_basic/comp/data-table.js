/* Bismillah */

/*

Data Table - v26.12

A table made from data: the columns from a list of objects, the rows from a list of arrays (or objects).
WHEN TO USE IT: the better looking table (style packages, sorting, search, selection, your own
cells, rows of any height). Only the rows near the scroll are made (THE WINDOW, below), so a long list costs as much as
a short one. Measured (headless Chrome, Apple M1, 4 columns), the time to the screen: 2 000, 10 000 or 50 000 rows
about 10 ms (before the window: 0.25 s, 1.2 s, 7.9 s); 50 000 rows: a sort 120 ms, a search 205 ms. Millions of rows,
very many columns: comp/smart-table.js (SmartTable: rows of one height, it scrolls sideways by columns). A few rows
inside a text: comp/tiny-table.js (TinyTable).
- Samples: _basic/examples/data-table.htm, data-table-2.htm ... data-table-6.htm (data: assets/data-table/).
- Sorting: a click on a sortable title (again: the other direction), the keyboard (Enter / Space on a title), sortBy().
- Search: showSearch: 1 puts a SearchInput (comp/search-input.js, load it first) in the header; search(). Escape
  clears it (searchParams: { clearOnEscape: 0 } turns it off). On a narrow table the box gets smaller by itself: at most
  60% of the header beside a title, the whole row with no title (searchParams: { width } is its width with room).
- A filter of the page (a scope, a status): setRowFilter(fn) shows only the rows whose data fn(data) accepts, together
  with the search. The data stays as it is (no updateRows), and only the rows near the scroll are made. null: no filter.
- Selection: a click, the arrow keys (Home / End), Enter runs onRowClick. select(id), getSelectedData().
- The keyboard scrolls the rows from the table (one stop of Tab): the arrows, Page Up / Down, Home / End when nothing is
  selected (canSelect: 0), Left / Right without canSelectCell.
- multiple: 1, more rows: Shift + a click or an arrow selects the rows between, Cmd / Ctrl + a click adds a row or takes
  it away, Cmd / Ctrl + A selects them all (selectAll()). getSelectedIds(): the selected rows in their order.
  selectIds(ids, silent): restore a selection from those ids, skipping filtered and missing rows.
- canSelectCell: 1, a cell of the selected row is selected too (a ring): a click, Left / Right, Tab and Shift + Tab
  (Tab goes on to the next row). selectCell(id, key), box.selectedColumn.
- Cmd / Ctrl + C copies the selected rows as TSV: a tab between the values, a line for each row (they paste into a
  spreadsheet); one row with canSelectCell: its selected cell. getSelectedText() and copySelection(): the rows (1: the
  titles in the first line too); onCopy.
- A column with resizable: 1: a drag of the edge at the right of its title changes its width. setColumnWidth(key,
  width), onColumnResize.
- A title cut by its column (...) shows its whole text in a bubble under the mouse (comp/tooltip.js, loaded before the
  table is used; without it the title of the browser). Its look: style.titleHintStyleName (Tooltip.looks).
- A double click on a row: onRowDoubleClick(self, row, column, event). A right click, or the menu key (ContextMenu,
  Shift + F10) on the selected row: onContextMenu(self, row, column, x, y, event) opens your menu (comp/context-menu.js)
  at x, y; the row of the click becomes the selection unless it is one of the selected rows. Without it: the menu of
  the browser. getCellOfEvent(event): the row and the cell under any event of the mouse.
- A state the data does not hold (a changed cell, a row to delete): paintCell(cell, value, row, self) paints a cell
  when it is made (also a row the scroll makes later) and when its value changes; paintCells() paints them again.
- Rows ordered by a server (a page of many): sortRows: 0, a click on a title shows its arrow and calls onSort, and the
  rows keep the order of their data.
- updateRows() adds, changes and removes rows by their id: the sorting, the search and the selection stay.
- Your own cell: column.createView(cell, value, row, self) makes objects in the cell (a chart, a button). It runs
  again when the value of the row changes (updateRows, updateRow).
- The rows scroll with the ScrollBar of basic.js (basic/scroll-bar.js, load it first; useScrollBar: 0 turns it off).
- A table narrower than its columns (a phone): the rows scroll to the side and the titles go with them; an "auto"
  column is never narrower than its minWidth. A column with hideBelow: 440 is hidden while the table is narrower than
  440 px (the others take its room); its value stays in the data, the sort, the search and a copy.
- THE WINDOW: up to 300 rows seen, all of them are made (their heights are real, the scroll bar is exact). More: only
  the rows of the screen and half a screen above and under it are made; the others are the empty room of the scroll
  (their measured height, or the mean of the measured rows), so the scroll bar is as long as all the rows. A scroll
  makes the rows that come; past 400 made rows the farthest ones are removed (made again when they come back). The
  sort and the search work on the data, not on the rows; the keys, select() and a sort reach a row not made yet.
  A row is measured again when the font comes, when the width changes and when a row of the screen grows (a picture
  of createView). 10 000 rows: about 200 DOM nodes instead of 90 000; the scroll stays at 60 frames a second.
- box.rowList: the rows that are made now; box.shownRows: the records that are seen ({ id, data, row }: row is null
  while it is not made); getRow(id): the row object or null. The data of every row: getRows(), getSelectedData().
- Something of the page stands over the lower edge of the rows (a small card, a round button): bottomSpace, px of empty
  room under the last row, so it can be scrolled over that thing; a selected row stops over it too. setBottomSpace().
- The values are shown as plain text (a value can not inject HTML).
- Style packages: "light" (default; the old name "classic" works too), "plain" (white, lines only), "dark",
  "minimal", "minimalDark" (the minimal theme, _designs/minimal-theme.htm: as SmartTable "minimal"). (DataTable.styles)

A COLUMN:
{
    key: "age",           // its name (sortBy("age"), search(text, "age"))
    title: "Age",         // the text of the title ("": an empty title)
    valueIndex: 3,        // the index of the value in a row array (no value: the index of the column).
                          // A row object: row[key].
    type: "number",       // "text" (default) or "number": how it is sorted (a text of a long number by all its digits)
    width: 100,           // a number or "auto" (default): the "auto" columns share the width that is left
    minWidth: 100,        // an "auto" column is never narrower (default 100); a narrower table scrolls to the side
    hideBelow: 0,         // px: hidden while the table is narrower than this (0: always shown)
    align: "left",        // "left" (default), "center", "right"
    sortable: 1,          // a click on the title sorts the rows (default 0: a click does nothing)
    resizable: 1,         // a drag of the edge at the right of the title changes the width, not under its title (default 0)
    iconFile: "",         // a small icon before the title
    cellColor: "",        // the color of the cells of the column ("": the color of the row)
    cellStyle: {},        // props of the labels of the column (Ex: { fontSize: 12, bold: 1 })
    createView: null,     // function (cell, value, row, self) {}: your objects in the cell (cell.label is hidden)
}

USAGE:
const table = DataTable({
    width: 600,
    height: 400,
    titleText: "Customers",
    showSearch: 1,
    columns: [
        { key: "id", title: "#", valueIndex: 0, type: "number", width: 60, sortable: 1 },
        { key: "name", title: "Name", valueIndex: 1, sortable: 1 },
        { key: "city", title: "City", valueIndex: 2 },
    ],
    rows: [[1, "John Smith", "New York"], [2, "Jane Doe", "Paris"]],
    sortKey: "name",
    onRowClick: function (self, row) { println(row.data); },
});
table.updateRows(newRows);
table.sortBy("id", "desc");
table.search("paris");
table.setRowFilter(function (data) { return data[2] == "Paris"; }); // with the search; null: all
table.select(2);
DataTable({ styleName: "dark", ... });
DataTable({ multiple: 1, canSelectCell: 1, columns: [{ key: "name", title: "Name", resizable: 1 }], ... });
table.getSelectedIds(); // [2, 5, 6]
table.copySelection(1); // the selected rows to the clipboard, the titles in the first line

Started Date: October 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// Default values:
const DataTableDefaults = {
    width: 600,
    height: 400,
    columns: [], // See "A COLUMN" above.
    rows: [], // [[1, "John", "Paris"], ...] or [{ id: 1, name: "John", city: "Paris" }, ...]
    idIndex: 0, // The id of a row array: row[idIndex]
    idKey: "id", // The id of a row object: row[idKey]
    sortKey: "", // "": the order of the data
    sortDirection: "asc", // "asc" or "desc"
    sortRows: 1, // 0: a sort shows its arrow and calls onSort; the rows keep the order of their data (a server orders them)
    canSelect: 1, // 0: a click runs onRowClick, no row is selected
    rowHeight: "auto", // "auto": as high as its text (more lines); a number: one line, cut with "..."
    titleText: "", // "": no title in the header
    showSearch: 0, // 1: a search box in the header (comp/search-input.js SearchInput must be loaded)
    searchParams: {}, // More params of the SearchInput. Ex: { placeholder: "Ara" }
    rowFilter: null, // function (data) { return true; } Only the rows it accepts are seen (with the search). setRowFilter()
    // function (cell, value, row, self): paints a cell (cell.color, cell.label.textColor...) when it is made and when
    // its value changes; paintCells() runs it again on the made cells (a state the data does not hold). null: none
    paintCell: null,
    emptyText: "There are no records.",
    noResultText: "No records found.",
    sortIconFile: "data:image/svg+xml;utf8," + encodeURIComponent('<?xml version="1.0" encoding="UTF-8"?> <svg xmlns="http://www.w3.org/2000/svg" id="Outline" viewBox="0 0 24 24" width="512" height="512"><path d="M17.71,9.88l-4.3-4.29a2,2,0,0,0-2.82,0L6.29,9.88a1,1,0,0,0,0,1.41,1,1,0,0,0,1.42,0L11,8V19a1,1,0,0,0,2,0V8l3.29,3.29a1,1,0,1,0,1.42-1.41Z"/></svg>'),
    useScrollBar: 1, // basic/scroll-bar.js ScrollBar
    bottomSpace: 0, // px of empty room under the last row (something of the page covers the lower edge). setBottomSpace()
    multiple: 0, // 1: more rows can be selected (Shift, Cmd / Ctrl + a click or an arrow, Cmd / Ctrl + A)
    canSelectCell: 0, // 1: a cell of the selected row is selected too: Left / Right, Tab go from cell to cell
    onRowClick: function (self, row) {}, // A click on a row, or Enter on the selected row
    // The selected row changed (row: null when nothing is selected), the selected rows (multiple: getSelectedIds())
    // or the selected cell (canSelectCell: self.selectedColumn). Not with silent: 1
    onSelect: function (self, row) {},
    onSort: function (self) {}, // self.sortKey, self.sortDirection
    // The selection went to the clipboard (Cmd / Ctrl + C, copySelection()). copied: what was selected at the press,
    // { ids, column } (column: the one of the copied cell, null when rows were copied); the selection may be another one now
    onCopy: function (self, text, copied) {},
    onColumnResize: function (self, column) {}, // A drag changed the width of a column (column.width: a number now)
    onRowDoubleClick: function (self, row, column, event) {}, // column: the column of the cell under the mouse, or null
    // function (self, row, column, x, y, event): a right click on a row, or the menu key on the selected one; open your
    // menu at x, y (px of the window). null: the menu of the browser
    onContextMenu: null,
    styleName: "light", // "light" ("classic": its old name), "plain", "dark", "minimal", "minimalDark" or a name added to DataTable.styles
    style: { // Light style package (default)
        box: { color: "white", border: 1, borderColor: Black(0.15), round: 6 },
        focus: { ringColor: "#3D7A6B" }, // The ring of the keyboard focus
        selectedCell: { ringColor: "rgba(95, 158, 160, 0.6)" }, // The edge of a selected cell, and of a title that is made wider
        header: { height: 60, padding: [16, 0], gap: 12 },
        headerTitle: { fontSize: 20, textColor: Black(0.75), fontFamily: "opensans-bold" },
        search: { width: 220, height: 40, fontSize: 16, searchIconSize: 20 }, // + the params of SearchInput
        searchStyleName: "ozden",
        titleHintStyleName: "minimal", // the look of the bubble of a cut title (Tooltip.looks)
        titleRow: { height: 50, color: "whitesmoke", lineColor: Black(0.2) },
        titleCell: {
            padding: 10,
            gap: 6,
            fontSize: 15,
            textColor: Black(0.8),
            fontFamily: "opensans-bold",
            lineColor: Black(0.08), // between two titles
            hoverColor: "white",
            uppercase: 1,
        },
        titleIcon: { size: 16, opacity: 0.7, invert: 0 }, // invert: 1 -> a dark icon is drawn light (a dark page)
        sortIcon: { size: 16, opacity: 0.25, activeOpacity: 1, invert: 0 },
        row: {
            padding: [10, 12], // the space around the text of a cell: [left / right, top / bottom]
            fontSize: 15,
            textColor: Black(0.7),
            fontFamily: "opensans",
            oddColor: "white",
            evenColor: "#F7F7F7",
            hoverColor: "rgba(254, 193, 8, 0.08)",
            selectedColor: "rgba(254, 193, 8, 0.18)",
            lineColor: Black(0.08),
        },
        empty: { fontSize: 15, textColor: Black(0.45), top: 40 },
        scrollBar: { neverHide: 0, showDots: 0 },
    },
};

const DataTable = function (params = {}) {

    // Merge style package: params.style > DataTable.styles[styleName] > DataTableDefaults.style (light)
    basic.applyStylePackage(params, DataTable.styles, DataTableDefaults);

    // Merge params:
    mergeIntoIfMissing(params, DataTableDefaults);

    // Edit params: copies, the caller's lists do not change
    params.columns = DataTable.fitColumns(params.columns);
    params.rows = Array.isArray(params.rows) ? params.rows.slice() : [];

    // BOX: Component container
    let box = startObject(params);

    // *** PRIVATE VARIABLES:
    const _s = box.style;
    const ARROW_DOWN = 180; // deg: the sort icon of "desc"
    const ROW_LINE_HEIGHT = 1.4; // the line of a text in a row, x its font size (only a guess: guessRowHeight)
    // THE WINDOW: only the rows near the scroll are made (WINDOW_MARGIN of a screen above and under it)
    const WINDOW_MARGIN = 0.5;
    const MIN_MARGIN = 200; // px: the least room made above and under the screen
    const SCROLL_KEY_STEP = 40; // px: an arrow that scrolls the rows
    const PAGE_KEY_PART = 0.9; // Page Up / Down: this part of the rows seen
    const SIDE_KEYS = ["ArrowLeft", "ArrowRight"];
    const MAX_MADE_ROWS = 400; // more made rows than this: the farthest ones are removed (made again when they come back)
    const MAX_WINDOW_PASSES = 3; // a row measured higher or lower than its guess moves the others: the window again
    // Up to this many rows seen, all of them are made: their heights are real, so the scroll bar is exact (rows of
    // other heights, as the wrapped texts of a phone, made the guess of the rows not made yet too long or too short)
    const ALL_ROWS_LIMIT = 300;
    const RESIZE_EDGE_WIDTH = 8; // px: the edge at the right of a title that a drag moves
    const RESIZE_LINE_WIDTH = 2; // px: its line under the mouse
    const MIN_TITLE_TEXT_WIDTH = 24; // px: a narrowed column keeps this much of the text of its title
    const CELL_RING_WIDTH = 2; // px: the ring of the selected cell (canSelectCell)
    const SEARCH_PART = 0.6; // the most of the header the search box takes beside a title
    let searchText = "";
    let searchKey = "";
    let shownRowCount = 0;
    let items = []; // one for each record, in the order of the data: { id, data, row (its object, or null), height, shownIndex }
    let measuredSum = 0; // the heights of the measured rows (their mean is the guess of a row not made yet)
    let measuredCount = 0;
    let isWindowQueued = 0;
    let lastWidth = 0;
    let tableWidth = 0; // the width the hidden columns were found with (hideBelow)
    let searchWidth = 0; // px: the width the search box has when there is room (0: no search box, or a width in percent)
    let selectedItems = new Set(); // multiple: the selected records
    let anchorItem = null; // multiple: where a selection with Shift starts
    let resizing = null; // a drag of the edge of a title: { titleCell, startX, startWidth, minWidth }

    // *** PUBLIC VARIABLES:
    box.rowList = []; // The row objects that are made now: the rows near the scroll (row.data, row.id, row.cells)
    box.shownRows = []; // The records that are seen (the search), in the order on the screen: { id, data, row }
    // The selected row; with multiple: the row the keys move from (the last one clicked or reached by a key, even when
    // Cmd / Ctrl took it away): the selected rows are getSelectedIds()
    box.selectedRow = null;
    box.selectedColumn = null; // canSelectCell: the column of the selected cell (in box.selectedRow)
    box.titleCells = []; // The title cells, in the order of the columns
    // NOTE: Default values are also public variables. (box.columns, box.sortKey, box.sortDirection...)

    let scrollBarWatch = null; // ScrollBar.whenNeeded(): the bar is made the first time the box scrolls

    // *** PRIVATE FUNCTIONS:

    const getRowId = function (data) {
        if (Array.isArray(data)) return data[box.idIndex];
        return data ? data[box.idKey] : undefined;
    };

    const getValue = function (data, column) {
        if (Array.isArray(data)) return data[column.valueIndex];
        return data ? data[column.key] : undefined;
    };

    const findColumn = function (key) {
        return box.columns.find(function (column) { return column.key == key; }) || null;
    };

    // hideBelow: a column of a narrow table. (WHY not at 0: a table in a hidden box has no width yet)
    const isHiddenColumn = function (column) {
        return tableWidth > 0 && tableWidth < column.hideBelow;
    };

    const findShownColumns = function () {
        return box.columns.filter(function (column) { return !isHiddenColumn(column); });
    };

    // The width the columns need: a narrower table scrolls to the side.
    const findColumnsWidth = function () {
        return findShownColumns().reduce(function (sum, column) {
            return sum + ((column.width == "auto") ? column.minWidth : Number(column.width));
        }, 0);
    };

    const findItem = function (id) {
        return items.find(function (item) { return item.id == id; }) || null;
    };

    // The flex size of a column: a number is fixed, "auto" shares the free width, not under its minWidth.
    // WHY the minimum: with a minimum of 0, a narrow table (a phone) gave its "auto" column no width, and its text
    //     broke after every letter, so every row was very tall.
    const applyColumnWidth = function (cell, column) {
        if (column.hideBelow) cell.visible = isHiddenColumn(column) ? 0 : 1;
        if (column.width == "auto") {
            cell.width = 0;
            cell.css = { flex: "1 1 0", minWidth: column.minWidth + "px" };
            return;
        }
        // WHY minWidth "": an "auto" column a drag made a number keeps no minimum of "auto"
        cell.css = { flex: "0 0 auto", minWidth: "" };
        cell.width = column.width;
    };

    // The width of a column in its title and in its made cells (the rows made later take it from the column)
    const applyColumn = function (column) {
        const index = box.columns.indexOf(column);
        applyColumnWidth(box.titleCells[index], column);
        box.rowList.forEach(function (row) {
            applyColumnWidth(row.cells[index], column);
        });
        box.rowsGroup.css = { minWidth: findColumnsWidth() + "px" };
    };

    // The table has another width: the columns with hideBelow come or go
    const refreshHiddenColumns = function () {
        const wereHidden = box.columns.map(isHiddenColumn);
        tableWidth = box.width;
        box.columns.forEach(function (column, i) {
            if (isHiddenColumn(column) != wereHidden[i]) applyColumn(column);
        });
    };

    // A new width: the text of an "auto" row may take more or fewer lines, so the heights are measured again
    const afterColumnWidth = function () {
        if (box.rowHeight == "auto") items.forEach(forgetHeight);
        queueWindow();
    };

    // *** THE TITLES:

    const createTitleCell = function (column, index) {

        const isLast = (index == box.columns.length - 1);

        // GROUP: Title cell
        const titleCell = HGroup({
            height: "100%",
            align: DataTable.toAlign(column.align),
            gap: _s.titleCell.gap,
            padding: [_s.titleCell.padding, 0],
            color: "transparent",
        });
        applyColumnWidth(titleCell, column);
        if (!isLast) titleCell.css = { borderRight: "1px solid " + _s.titleCell.lineColor };
        titleCell.column = column;

            if (column.iconFile) {
                // ICON: Title icon
                titleCell.icon = Icon({ width: _s.titleIcon.size, height: _s.titleIcon.size, opacity: _s.titleIcon.opacity });
                titleCell.icon.load(column.iconFile);
                titleCell.icon.shrink = 0;
                if (_s.titleIcon.invert) titleCell.icon.css = { filter: "invert(1)" };
            }

            // LABEL: Title text
            titleCell.label = Label({
                plainText: column.title,
                fontSize: _s.titleCell.fontSize,
                textColor: _s.titleCell.textColor,
                fontFamily: _s.titleCell.fontFamily,
                ellipsis: 1,
                css: { minWidth: "0px", textTransform: _s.titleCell.uppercase ? "uppercase" : "none" },
            });

            if (column.sortable) {
                // ICON: Sort direction
                titleCell.sortIcon = Icon({ width: _s.sortIcon.size, height: _s.sortIcon.size, opacity: _s.sortIcon.opacity });
                titleCell.sortIcon.load(box.sortIconFile);
                titleCell.sortIcon.shrink = 0;
                if (_s.sortIcon.invert) titleCell.sortIcon.css = { filter: "invert(1)" };
                titleCell.sortIcon.setMotion("opacity 0.3s, transform 0.3s");
            }

            if (column.resizable) titleCell.edge = createResizeEdge(titleCell);

        endGroup();

        if (column.sortable) makeTitleSortable(titleCell);
        showWholeTitleWhenCut(titleCell);

        return titleCell;

    };

    // A title cut by its column shows its whole text in a bubble while the mouse is on it (Tooltip.show() of
    // comp/tooltip.js; without it, the title of the browser)
    const showWholeTitleWhenCut = function (titleCell) {
        // WHY: a box takes no mouse events of its own (basic.css), and a title that does not sort is not clickable
        titleCell.clickable = 1;
        const hideHint = function () {
            if (!titleCell.hint) return;
            titleCell.hint.remove();
            titleCell.hint = null;
        };
        titleCell.onHoverChange(function (self, isOver) {
            hideHint();
            const labelElem = titleCell.label.elem;
            const isCut = (labelElem.scrollWidth > labelElem.clientWidth);
            const wholeTitle = titleCell.column.title;
            if (typeof Tooltip === "undefined") {
                // WHY the property of the element: basic.js has no prop for the title of the browser
                labelElem.title = isCut ? wholeTitle : "";
                return;
            }
            if (!isOver || !isCut) return;
            const look = Tooltip.looks[_s.titleHintStyleName] || {};
            titleCell.hint = Tooltip.show(titleCell.label, wholeTitle, look, "top");
            titleCell.own(titleCell.hint);
        });
        // (a press sorts or drags the edge: the title may be whole after it)
        titleCell.on("mousedown", hideHint);
    };

    const makeTitleSortable = function (titleCell) {

        titleCell.clickable = 1;
        titleCell.cursor = "pointer";
        titleCell.role = "button";
        titleCell.tabIndex = 0;
        titleCell.aria = { label: "Sort by " + (titleCell.column.title || titleCell.column.key) };
        titleCell.setFocusRing(_s.focus.ringColor);

        titleCell.onHoverChange(function (self, isOver) {
            titleCell.color = isOver ? _s.titleCell.hoverColor : "transparent";
        });
        titleCell.on("click", function () {
            toggleSort(titleCell.column);
        });
        titleCell.on("keydown", function (self, event) {
            if (event.key != "Enter" && event.key != " ") return;
            event.preventDefault();
            toggleSort(titleCell.column);
        });

    };

    // The same title again changes the direction; another title starts with "asc".
    const toggleSort = function (column) {
        const isSameColumn = (box.sortKey == column.key);
        const direction = (isSameColumn && box.sortDirection == "asc") ? "desc" : "asc";
        box.sortBy(column.key, direction);
        box.onSort(box);
    };

    const paintSortIcons = function () {
        box.titleCells.forEach(function (titleCell) {
            if (!titleCell.sortIcon) return;
            const isActive = (titleCell.column.key == box.sortKey);
            titleCell.sortIcon.opacity = isActive ? _s.sortIcon.activeOpacity : _s.sortIcon.opacity;
            titleCell.sortIcon.rotate = (isActive && box.sortDirection == "desc") ? ARROW_DOWN : 0;
            titleCell.aria = { sort: isActive ? DataTable.toAriaSort(box.sortDirection) : "none" };
        });
    };

    // *** THE WIDTH OF A COLUMN: a drag of the edge at the right of its title (resizable: 1)

    // BOX: The edge. WHY the pointer capture: the moves come to the edge out of it too, the cursor stays, and the click
    //     at the end comes to the edge (it does not sort by the title the pointer was let go over).
    const createResizeEdge = function (titleCell) {
        const edge = Box({ width: RESIZE_EDGE_WIDTH, height: "100%", color: "transparent", clickable: 1, cursor: "col-resize" });
        edge.css = {
            position: "absolute",
            left: "auto",
            right: "0px",
            top: "0px",
            borderRight: RESIZE_LINE_WIDTH + "px solid transparent",
            touchAction: "none",
        };
        edge.onHoverChange(function (self, isOver) {
            edge.isOver = isOver;
            paintEdge(edge);
        });
        edge.on("click", function (self, event) { event.stopPropagation(); });
        edge.on("pointerdown", function (self, event) { startResize(titleCell, event); });
        edge.on("pointermove", function (self, event) { moveResize(event); });
        edge.on("pointerup", endResize);
        edge.on("pointercancel", endResize);
        edge.on("lostpointercapture", endResize);
        return edge;
    };

    const paintEdge = function (edge) {
        const isShown = edge.isOver || (resizing && resizing.titleCell.edge == edge);
        edge.css = { borderRightColor: isShown ? _s.selectedCell.ringColor : "transparent" };
    };

    // The least width of a column: the room of its title (the paddings, the icons) and a little of its text
    const findTitleMinWidth = function (titleCell) {
        const icons = [titleCell.icon, titleCell.sortIcon].filter(Boolean);
        const iconsWidth = icons.reduce(function (sum, icon) { return sum + icon.width + _s.titleCell.gap; }, 0);
        return _s.titleCell.padding * 2 + iconsWidth + MIN_TITLE_TEXT_WIDTH;
    };

    const startResize = function (titleCell, event) {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        // WHY try: a pointer the browser does not know (an event made by a test) can not be captured
        try { titleCell.edge.elem.setPointerCapture(event.pointerId); } catch (e) { }
        resizing = {
            titleCell: titleCell,
            startX: event.clientX,
            startWidth: titleCell.elem.offsetWidth,
            minWidth: findTitleMinWidth(titleCell),
        };
        paintEdge(titleCell.edge);
    };

    const moveResize = function (event) {
        if (!resizing) return;
        const width = Math.round(resizing.startWidth + withPageZoom(event.clientX - resizing.startX));
        const column = resizing.titleCell.column;
        column.width = Math.max(resizing.minWidth, width);
        applyColumn(column);
    };

    const endResize = function () {
        if (!resizing) return;
        const titleCell = resizing.titleCell;
        const isChanged = (titleCell.elem.offsetWidth != resizing.startWidth);
        resizing = null;
        paintEdge(titleCell.edge);
        if (!isChanged) return;
        afterColumnWidth();
        box.onColumnResize(box, titleCell.column);
    };

    // *** THE ROWS:

    // The height of a row before it is made and measured. "auto" rows: one line of text.
    const guessRowHeight = function () {
        if (typeof box.rowHeight === "number") return box.rowHeight;
        const padding = _s.row.padding;
        const paddingY = Array.isArray(padding) ? padding[1] : (padding || 0);
        return Math.round(_s.row.fontSize * ROW_LINE_HEIGHT + paddingY * 2 + 1);
    };

    // A row: a group of cells. Its container must be set (createIn).
    const createRow = function (item) {

        // GROUP: Row
        const row = HGroup({
            width: "100%",
            height: box.rowHeight,
            align: "left top",
            color: _s.row.oddColor,
            clickable: 1,
            cursor: "pointer",
            role: "row",
            css: {
                borderBottom: "1px solid " + _s.row.lineColor,
                flex: "0 0 auto",
            },
        });
        row.item = item;
        row.data = item.data;
        row.id = item.id;
        row.isHover = 0;
        row.cells = [];

            box.columns.forEach(function (column) {
                row.cells.push(createCell(row, column));
            });

        endGroup();

        row.onHoverChange(function (self, isOver) {
            row.isHover = isOver;
            paintRow(row);
        });
        row.on("click", function (self, event) {
            clickRow(row, event);
        });

        return row;

    };

    const createCell = function (row, column) {

        const isOneLine = (box.rowHeight != "auto");

        // GROUP: Cell
        const cell = HGroup({
            height: "auto",
            align: DataTable.toAlign(column.align),
            padding: _s.row.padding,
            color: column.cellColor || "transparent",
            role: "cell",
            css: { alignSelf: "stretch" },
        });
        applyColumnWidth(cell, column);
        cell.column = column;

            // LABEL: Value
            cell.label = Label({
                fontSize: _s.row.fontSize,
                textColor: _s.row.textColor,
                fontFamily: _s.row.fontFamily,
                textAlign: column.align,
                ellipsis: isOneLine ? 1 : 0,
                css: isOneLine ? { minWidth: "0px" } : { minWidth: "0px", whiteSpace: "normal", overflowWrap: "anywhere" },
                ...column.cellStyle,
            });

        endGroup();

        applyCellValue(cell, row);
        return cell;

    };

    // The value of the row in the cell: its text, or the objects of column.createView (made again).
    const applyCellValue = function (cell, row) {

        const column = cell.column;
        const value = getValue(row.data, column);

        if (column.createView) showCellView(cell, value, row);
        else cell.label.plainText = DataTable.toText(value);
        if (typeof box.paintCell === "function") box.paintCell(cell, value, row, box);

    };

    const showCellView = function (cell, value, row) {
        const column = cell.column;
        cell.label.visible = 0;
        if (cell.content) cell.content.remove();
        cell.content = createIn(cell, function () {
            const content = HGroup({ width: "100%", height: "auto", align: DataTable.toAlign(column.align), clipContent: 0 });
                column.createView(cell, value, row, box);
            endGroup();
            return content;
        });
    };

    // A record gets its new data; its row, when it is made, keeps its objects and is measured again.
    const refreshItem = function (item, data) {
        item.data = data;
        const row = item.row;
        if (!row) return;
        row.data = data;
        row.cells.forEach(function (cell) {
            applyCellValue(cell, row);
        });
        forgetHeight(item);
    };

    const addItem = function (data) {
        const item = { id: getRowId(data), data: data, row: null, height: 0, shownIndex: -1 };
        items.push(item);
        return item;
    };

    // The row of a record is made (in the window) or removed (far from it, or the record is gone).
    const makeRow = function (item) {
        item.row = createIn(box.rowsGroup, function () { return createRow(item); });
        box.rowList.push(item.row);
    };

    const removeRow = function (item) {
        const row = item.row;
        if (!row) return;
        if (row == box.selectedRow) box.selectedRow = null;
        box.rowList.splice(box.rowList.indexOf(row), 1);
        item.row = null;
        row.remove();
    };

    const removeItem = function (item) {
        removeRow(item);
        forgetHeight(item);
        selectedItems.delete(item);
        if (item == anchorItem) anchorItem = null;
    };

    // The color of a row: selected > under the mouse > odd / even. The ring of the selected cell (canSelectCell).
    const paintRow = function (row) {
        const isSelected = isItemSelected(row.item);
        if (isSelected) {
            row.color = _s.row.selectedColor;
        } else if (row.isHover) {
            row.color = _s.row.hoverColor;
        } else {
            row.color = row.isEven ? _s.row.evenColor : _s.row.oddColor;
        }
        row.aria = { selected: isSelected };
        if (box.canSelectCell == 1) paintCellRing(row);
    };

    const paintCellRing = function (row) {
        row.cells.forEach(function (cell) {
            const isSelectedCell = (row == box.selectedRow && cell.column == box.selectedColumn);
            cell.css = { boxShadow: isSelectedCell ? "inset 0 0 0 " + CELL_RING_WIDTH + "px " + _s.selectedCell.ringColor : "none" };
        });
    };

    // The ring of the keyboard focus (style.focus.ringColor): a box over the rows and the line around the table.
    // WHY not the outline of the table (setFocusRing): it is painted under the boxes of its rows, so they hid it, and a
    // translucent selected row showed it as a line at its left.
    // WHY a CSS rule: only :focus-visible knows a focus of the keyboard (not of a click).
    const createFocusRing = function () {
        const ringColor = _s.focus.ringColor;
        if (!ringColor) return;
        DataTable.addFocusCss();
        const edge = Number(_s.box.border) || 0;
        const size = "calc(100% + " + (2 * edge) + "px)";

        // BOX: Ring (over the line around the table, as an outline was)
        box.focusRing = Box(-edge, -edge, size, size, { color: "transparent", round: _s.box.round || 0 });
        box.focusRing.elem.classList.add("data-table-ring");
        box.elem.classList.add("data-table-focus");
        box.elem.style.setProperty("--data-table-focus", ringColor);
    };

    // *** SORT AND SEARCH: one function shows the rows (the order, the search, the colors, the empty text)

    const compareRows = function (rowA, rowB, column) {
        const a = getValue(rowA.data, column);
        const b = getValue(rowB.data, column);
        if (column.type == "number") return DataTable.compareNumbers(a, b);
        // WHY numeric: "10" comes after "9"; sensitivity base: "a" and "A" are sorted together
        return DataTable.toText(a).localeCompare(DataTable.toText(b), undefined, { numeric: true, sensitivity: "base" });
    };

    const getSortedItems = function () {
        const column = findColumn(box.sortKey);
        if (!column || box.sortRows != 1) return items.slice();
        const direction = (box.sortDirection == "desc") ? -1 : 1;
        return items.slice().sort(function (itemA, itemB) {
            return compareRows(itemA, itemB, column) * direction;
        });
    };

    const isItemMatching = function (item) {
        if (typeof box.rowFilter === "function" && !box.rowFilter(item.data)) return false;
        if (searchText == "") return true;
        return box.columns.some(function (column) {
            if (searchKey && searchKey != column.key) return false;
            return DataTable.toSearchText(getValue(item.data, column)).includes(searchText);
        });
    };

    // The records that are seen, in their order: only data, no object is made here (the window makes the rows)
    const showRows = function () {

        items.forEach(function (item) { item.shownIndex = -1; });
        box.shownRows = getSortedItems().filter(isItemMatching);
        box.shownRows.forEach(function (item, index) { item.shownIndex = index; });
        shownRowCount = box.shownRows.length;
        // WHY: a row the search hides is not copied or changed with the selected ones
        selectedItems.forEach(function (item) {
            if (item.shownIndex == -1) selectedItems.delete(item);
        });

        placeRows();
        paintSortIcons();
        showEmptyText();

    };

    // *** THE WINDOW: the rows near the scroll are made, the others are the empty room above and under them
    // (the padding of the group of the rows), so the scroll bar is as long as all the rows

    const setItemHeight = function (item, height) {
        if (!item.height) measuredCount++;
        measuredSum += height - item.height;
        item.height = height;
    };

    const forgetHeight = function (item) {
        if (!item.height) return;
        measuredCount--;
        measuredSum -= item.height;
        item.height = 0;
    };

    const getItemHeight = function (item) {
        if (item.height) return item.height;
        return measuredCount ? measuredSum / measuredCount : guessRowHeight();
    };

    // An empty table has nothing to scroll over what covers it
    const findBottomSpace = function () {
        return box.shownRows.length ? box.bottomSpace : 0;
    };

    // The rows of the screen, a margin above and under it: their first and last index in box.shownRows, the room above
    // the first one and the room under the last one.
    const findWindow = function () {
        const shownCount = box.shownRows.length;
        if (shownCount <= ALL_ROWS_LIMIT) return { first: shownCount ? 0 : -1, last: shownCount - 1, roomAbove: 0, roomUnder: 0 };
        const area = box.scrollBox.elem;
        const margin = Math.max(MIN_MARGIN, area.clientHeight * WINDOW_MARGIN);
        const fromY = area.scrollTop - margin;
        const toY = area.scrollTop + area.clientHeight + margin;
        const shown = box.shownRows;
        const range = { first: -1, last: -1, roomAbove: 0, roomUnder: 0 };
        let y = 0;
        for (let i = 0; i < shown.length; i++) {
            const height = getItemHeight(shown[i]);
            if (range.first == -1 && y + height > fromY) {
                range.first = i;
                range.roomAbove = y;
            }
            if (range.first != -1 && y < toY) range.last = i;
            y += height;
        }
        // WHY: a scroll beyond the rows (they became fewer: a search) shows the last one; the scroll comes back by itself
        if (range.first == -1 && shown.length) {
            range.first = shown.length - 1;
            range.last = range.first;
            range.roomAbove = y - getItemHeight(shown[range.first]);
        }
        let heightToLast = range.roomAbove;
        for (let i = range.first; i <= range.last && i >= 0; i++) heightToLast += getItemHeight(shown[i]);
        range.roomUnder = Math.max(0, y - heightToLast);
        return range;
    };

    // WHY the CSS order: the rows are flex items made in any order; their order on the screen is their place in the list
    const showWindow = function (range) {
        const shown = box.shownRows;
        const windowRows = new Set();
        for (let i = range.first; i <= range.last && i >= 0; i++) {
            const item = shown[i];
            if (!item.row) makeRow(item);
            const row = item.row;
            row.css = { order: String(i) };
            row.isEven = (i % 2 == 1);
            row.visible = 1;
            paintRow(row);
            windowRows.add(row);
        }
        box.rowList.forEach(function (row) {
            if (!windowRows.has(row)) row.visible = 0;
        });
        box.rowsGroup.css = { paddingTop: Math.round(range.roomAbove) + "px", paddingBottom: Math.round(range.roomUnder + findBottomSpace()) + "px" };
    };

    // The real heights of the rows of the window. Returns 1 when one of them was not what the window counted with.
    const measureWindow = function (range) {
        const shown = box.shownRows;
        let isChanged = 0;
        for (let i = range.first; i <= range.last && i >= 0; i++) {
            const item = shown[i];
            // WHY not offsetHeight: a row of 41.33 px counted as 41 put the rows thousands of px away in a long list
            const height = item.row.elem.getBoundingClientRect().height;
            if (!height || Math.abs(height - item.height) < 0.01) continue;
            setItemHeight(item, height);
            isChanged = 1;
        }
        return isChanged;
    };

    // More made rows than MAX_MADE_ROWS: the ones farthest from the window go (not the selected one).
    const forgetFarRows = function (range) {
        const extraCount = box.rowList.length - MAX_MADE_ROWS;
        if (extraCount <= 0) return;
        const distanceOf = function (row) {
            const index = row.item.shownIndex;
            if (index == -1) return Infinity;
            if (index < range.first) return range.first - index;
            return index - range.last;
        };
        const farRows = box.rowList.filter(function (row) { return row.visible != 1 && row != box.selectedRow; });
        farRows.sort(function (rowA, rowB) { return distanceOf(rowB) - distanceOf(rowA); });
        farRows.slice(0, extraCount).forEach(function (row) { removeRow(row.item); });
    };

    const placeRows = function () {
        if (!box.scrollBox) return;
        let range = null;
        for (let pass = 0; pass < MAX_WINDOW_PASSES; pass++) {
            range = findWindow();
            showWindow(range);
            if (!measureWindow(range)) break;
        }
        forgetFarRows(range);
    };

    // One window for a frame of the scroll
    const queueWindow = function () {
        if (isWindowQueued) return;
        isWindowQueued = 1;
        requestAnimationFrame(function () {
            isWindowQueued = 0;
            if (!box || box._isRemoved) return;
            placeRows();
        });
    };

    // A font that came after the rows were measured (the text was in another font): every height is measured again
    const onFontsLoaded = function () {
        items.forEach(forgetHeight);
        queueWindow();
    };

    // A new width: the text of an "auto" row may take more or fewer lines, so every height is measured again
    const onRowsResize = function () {
        const width = box.scrollBox.elem.clientWidth;
        refreshHiddenColumns();
        if (width != lastWidth && box.rowHeight == "auto") {
            items.forEach(forgetHeight);
        }
        lastWidth = width;
        queueWindow();
    };

    // The top of a record in the rows (the heights of the records before it)
    const getItemTop = function (item) {
        let top = 0;
        for (let i = 0; i < item.shownIndex; i++) top += getItemHeight(box.shownRows[i]);
        return top;
    };

    const showEmptyText = function () {
        box.lblEmpty.plainText = (items.length == 0) ? box.emptyText : box.noResultText;
        box.lblEmpty.visible = (shownRowCount == 0) ? 1 : 0;
    };

    // *** SELECTION: box.selectedRow is the row the keys move from; with multiple the selected records are
    // selectedItems (a Shift selection starts at anchorItem); with canSelectCell box.selectedColumn is its cell

    const isItemSelected = function (item) {
        if (box.multiple == 1) return selectedItems.has(item);
        return Boolean(box.selectedRow) && box.selectedRow.item == item;
    };

    // multiple: the selected records become these (their made rows are painted). Returns 1 when they changed.
    const setSelectedItems = function (newItems) {
        const isSame = (newItems.length == selectedItems.size) && newItems.every(function (item) { return selectedItems.has(item); });
        if (isSame) return 0;
        const oldItems = Array.from(selectedItems);
        selectedItems = new Set(newItems);
        oldItems.concat(newItems).forEach(function (item) {
            if (item.row) paintRow(item.row);
        });
        return 1;
    };

    // The records from one to the other, in the order on the screen
    const findItemsBetween = function (itemA, itemB) {
        const from = Math.min(itemA.shownIndex, itemB.shownIndex);
        const to = Math.max(itemA.shownIndex, itemB.shownIndex);
        return box.shownRows.slice(from, to + 1);
    };

    // multiple: what a way does to the selected records. Returns 1 when they changed.
    // "only": the record alone; "range": from the anchor to it (Shift); "toggle": added or taken away (Cmd / Ctrl);
    // "keep": they stay (the selected cell moves in its row)
    const applyWay = function (item, way) {
        if (way == "keep") return 0;
        const hasAnchor = Boolean(anchorItem) && anchorItem.shownIndex != -1;
        if (way == "range" && hasAnchor) return setSelectedItems(findItemsBetween(anchorItem, item));
        anchorItem = item;
        if (way != "toggle") return setSelectedItems([item]);
        const items = Array.from(selectedItems).filter(function (selected) { return selected != item; });
        if (!selectedItems.has(item)) items.push(item);
        return setSelectedItems(items);
    };

    // The selection goes to a record whose row is made (scrollToItem makes it). way: see applyWay (without multiple:
    // the record alone). column: its selected cell (canSelectCell; undefined: the one before, else the first).
    const selectItem = function (item, way, silent, column) {
        const oldRow = box.selectedRow;
        const oldColumn = box.selectedColumn;
        const isItemsChanged = (box.multiple == 1) ? applyWay(item, way) : 0;
        if (box.canSelectCell == 1 && column) box.selectedColumn = column;
        if (box.canSelectCell == 1 && !box.selectedColumn) box.selectedColumn = box.columns[0] || null;
        box.selectedRow = item.row;
        if (oldRow && oldRow != box.selectedRow) paintRow(oldRow);
        paintRow(box.selectedRow);
        const isChanged = isItemsChanged || (oldRow != box.selectedRow) || (oldColumn != box.selectedColumn);
        if (isChanged && !silent) box.onSelect(box, box.selectedRow);
    };

    // Shift: from the anchor; Cmd / Ctrl: one more or one less
    const findWay = function (event) {
        if (!event) return "only";
        if (event.shiftKey) return "range";
        if (event.metaKey || event.ctrlKey) return "toggle";
        return "only";
    };

    // The cell of a row at x (px of the window); null: between the cells. WHY by x: the cells do not take the mouse
    const findCellAt = function (row, x) {
        const cell = row.cells.find(function (item) {
            const rect = item.elem.getBoundingClientRect();
            return x >= rect.left && x < rect.right;
        });
        return cell || null;
    };

    // canSelectCell: the column of the cell under the mouse (undefined: none, or not a cell selection)
    const findColumnAt = function (row, event) {
        if (box.canSelectCell != 1 || !event) return undefined;
        const cell = findCellAt(row, event.clientX);
        return cell ? cell.column : undefined;
    };

    const onDoubleClick = function (self, event) {
        const found = box.getCellOfEvent(event);
        if (found) box.onRowDoubleClick(box, found.row, found.column, event);
    };

    // WHY the selection first: a menu works on the selected rows; a row out of them becomes the selection, and a click
    // on one of them keeps them all
    const onRightClick = function (self, event) {
        if (typeof box.onContextMenu !== "function") return;
        const found = box.getCellOfEvent(event);
        if (!found) return;
        event.preventDefault();
        if (box.canSelect && !isItemSelected(found.row.item)) selectItem(found.row.item, "only", 0, findColumnAt(found.row, event));
        box.onContextMenu(box, found.row, found.column, event.clientX, event.clientY, event);
    };

    const isMenuKey = function (event) {
        return event.key == "ContextMenu" || (event.shiftKey && event.key == "F10");
    };

    // The menu key: the menu of the selected row, under its selected cell (canSelectCell), else under its first cell
    const openMenuOfSelection = function (event) {
        const id = box.getSelectedId();
        if (id === null) return;
        const row = box.scrollToRow(id);
        if (!row) return;
        const shownCells = row.cells.filter(function (item) { return !isHiddenColumn(item.column); });
        const cell = shownCells.find(function (item) { return item.column == box.selectedColumn; }) || shownCells[0];
        const rect = (cell || row).elem.getBoundingClientRect();
        box.onContextMenu(box, row, cell ? cell.column : null, rect.left, rect.bottom, event);
    };

    const clickRow = function (row, event) {
        if (box.canSelect) selectItem(row.item, findWay(event), 0, findColumnAt(row, event));
        box.onRowClick(box, row);
    };

    // The arrow keys move the selection over the rows that are seen (a row far away is made first).
    const moveSelection = function (step, way) {
        if (box.shownRows.length == 0) return;
        const selectedItem = box.selectedRow ? box.selectedRow.item : null;
        let index = selectedItem ? selectedItem.shownIndex : -1;
        // Nothing selected: a step down (Home) starts before the first row, a step up (End) after the last one
        if (index == -1) index = (step > 0) ? -1 : box.shownRows.length;
        const next = Math.max(0, Math.min(box.shownRows.length - 1, index + step));
        const nextItem = box.shownRows[next];
        scrollToItem(nextItem);
        selectItem(nextItem, way, 0);
    };

    // canSelectCell: Left / Right move the selected cell in its row, Tab (isWrapping) goes on to the next row.
    // Returns 0 when Tab is at the end (or the start) of the table: the focus leaves the table.
    const moveCell = function (step, isWrapping) {
        const columns = findShownColumns();
        if (!columns.length || !box.shownRows.length) return 0;
        if (!box.selectedRow || box.selectedRow.item.shownIndex == -1) {
            moveSelection(-Infinity, "only");
            return 1;
        }
        let item = box.selectedRow.item;
        let index = columns.indexOf(box.selectedColumn) + step;
        let way = "keep";
        if (index < 0 || index >= columns.length) {
            if (!isWrapping) return 1;
            const nextShown = item.shownIndex + ((step > 0) ? 1 : -1);
            if (nextShown < 0 || nextShown >= box.shownRows.length) return 0;
            item = box.shownRows[nextShown];
            index = (step > 0) ? 0 : columns.length - 1;
            way = "only";
        }
        scrollToItem(item);
        selectItem(item, way, 0, columns[index]);
        scrollToColumn(columns[index]);
        return 1;
    };

    // Scrolls the rows to the side to show the cell of a column in the selected row
    const scrollToColumn = function (column) {
        if (!box.selectedRow) return;
        const cell = box.selectedRow.cells[box.columns.indexOf(column)];
        if (!cell) return;
        const area = box.scrollBox.elem;
        const cellLeft = cell.elem.offsetLeft;
        const cellRight = cellLeft + cell.elem.offsetWidth;
        if (cellLeft < area.scrollLeft) area.scrollLeft = cellLeft;
        else if (cellRight > area.scrollLeft + area.clientWidth) area.scrollLeft = cellRight - area.clientWidth;
    };

    // The selected records in the order on the screen (only the ones that are seen)
    const findSelectedItems = function () {
        if (box.multiple == 1) return box.shownRows.filter(function (item) { return selectedItems.has(item); });
        const item = box.selectedRow ? box.selectedRow.item : null;
        return (item && item.shownIndex != -1) ? [item] : [];
    };

    // Scrolls only the rows (not the page around the table) to show a record; its row is made when it is not.
    // WHY not elem.scrollIntoView(): it scrolls every box around the row too; a table half out of a scrolling page
    //     moved the page at a selection (the same fault was found in FullScreenSelect and ItemList).
    // NOTE: offsetTop is the place on the screen, also after a sort (the rows are ordered with their CSS order).
    const scrollToItem = function (item) {
        const area = box.scrollBox.elem;
        if (item.shownIndex == -1) return;
        if (!item.row || item.row.visible != 1) {
            area.scrollTop = getItemTop(item);
            placeRows();
        }
        const row = item.row;
        const rowTop = row.elem.offsetTop + box.rowsGroup.elem.offsetTop;
        const rowBottom = rowTop + row.elem.offsetHeight;
        if (rowTop < area.scrollTop) area.scrollTop = rowTop;
        else {
            // WHY the limit: in a table lower than the space and a row, the top of the row stays seen
            const seenHeight = Math.max(area.clientHeight - box.bottomSpace, row.elem.offsetHeight);
            if (rowBottom > area.scrollTop + seenHeight) area.scrollTop = rowBottom - seenHeight;
        }
    };

    // A key that scrolls the rows, [left, top] px, or null. WHY here: the box of the rows is not a stop of Tab (the
    // browser made it a second stop of the table), so the table scrolls it.
    const findScrollOfKey = function (key) {
        const rows = box.scrollBox.elem;
        const pageStep = rows.clientHeight * PAGE_KEY_PART;
        const moves = {
            ArrowDown: [0, SCROLL_KEY_STEP],
            ArrowUp: [0, -SCROLL_KEY_STEP],
            PageDown: [0, pageStep],
            PageUp: [0, -pageStep],
            Home: [0, -rows.scrollHeight],
            End: [0, rows.scrollHeight],
            ArrowRight: [SCROLL_KEY_STEP, 0],
            ArrowLeft: [-SCROLL_KEY_STEP, 0],
        };
        return moves[key] || null;
    };

    // Returns 1 when the key scrolled the rows. keys: the keys it may use (all of them: null).
    const scrollWithKey = function (event, keys) {
        if (keys && !keys.includes(event.key)) return 0;
        const move = findScrollOfKey(event.key);
        if (!move) return 0;
        event.preventDefault();
        box.scrollBox.elem.scrollLeft += move[0];
        box.scrollBox.elem.scrollTop += move[1];
        return 1;
    };

    const onKeyDown = function (self, event) {
        if (event.target != box.elem) return; // (a key of the search box or of a title)
        if (!box.canSelect) {
            scrollWithKey(event, null);
            return;
        }
        if (typeof box.onContextMenu === "function" && isMenuKey(event)) {
            event.preventDefault();
            openMenuOfSelection(event);
            return;
        }
        const isCommand = (event.metaKey || event.ctrlKey) && !event.altKey;
        const letter = String(event.key).toLowerCase();
        if (isCommand && !event.shiftKey && letter == "c") {
            const copied = findCopied();
            if (!copied.text && !copied.column) return;
            event.preventDefault();
            writeCopied(copied).catch(function () { });
            return;
        }
        if (isCommand && letter == "a" && box.multiple == 1) {
            event.preventDefault();
            box.selectAll();
            return;
        }
        const steps = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10, End: Infinity, Home: -Infinity };
        if (steps[event.key] !== undefined) {
            event.preventDefault();
            moveSelection(steps[event.key], event.shiftKey ? "range" : "only");
            return;
        }
        if (box.canSelectCell == 1 && onCellKey(event)) return;
        if (box.canSelectCell != 1 && scrollWithKey(event, SIDE_KEYS)) return;
        if (event.key == "Enter" && box.selectedRow) {
            event.preventDefault();
            box.onRowClick(box, box.selectedRow);
        }
    };

    // Left / Right, Tab and Shift + Tab (canSelectCell). Returns 1 when the key was used.
    const onCellKey = function (event) {
        const cellSteps = { ArrowLeft: -1, ArrowRight: 1 };
        let isUsed = 0;
        if (cellSteps[event.key] !== undefined) isUsed = moveCell(cellSteps[event.key], 0);
        else if (event.key == "Tab" && !event.metaKey && !event.ctrlKey && !event.altKey) isUsed = moveCell(event.shiftKey ? -1 : 1, 1);
        if (isUsed) event.preventDefault();
        return isUsed;
    };

    // What Cmd / Ctrl + C copies, { text, ids, column }: one row with canSelectCell, its selected cell as it is (WHY an
    // empty one too: the next paste would write what was copied before it); else the selected rows (TSV)
    const findCopied = function () {
        const selected = findSelectedItems();
        const isOneCell = (box.canSelectCell == 1 && selected.length == 1 && box.selectedColumn);
        if (!isOneCell) return { text: box.getSelectedText(), ids: box.getSelectedIds(), column: null };
        const text = DataTable.toText(getValue(selected[0].data, box.selectedColumn));
        return { text: text, ids: box.getSelectedIds(), column: box.selectedColumn };
    };

    // WHY copied goes on to onCopy: the clipboard answers later, and an arrow pressed meanwhile selects another cell
    const writeCopied = function (copied) {
        return DataTable.copyText(copied.text).then(function () {
            if (box && !box._isRemoved) box.onCopy(box, copied.text, { ids: copied.ids, column: copied.column });
            return copied.text;
        });
    };

    // The copy that the clipboard event of the browser asks for (the Copy of a menu). WHY the event too: Cmd / Ctrl + C
    // is not the only way to copy.
    const onCopyEvent = function (self, event) {
        if (event.target != box.elem || !event.clipboardData) return;
        const copied = findCopied();
        if (!copied.text && !copied.column) return;
        event.preventDefault();
        event.clipboardData.setData("text/plain", copied.text);
        box.onCopy(box, copied.text, { ids: copied.ids, column: copied.column });
    };

    // *** THE HEADER (a title and the search box)

    const createHeader = function () {

        if (!box.titleText && box.showSearch != 1) return 0;

        // GROUP: Header
        box.header = HGroup({
            left: 0,
            top: 0,
            width: "100%",
            height: _s.header.height,
            align: "left center",
            gap: _s.header.gap,
            padding: _s.header.padding,
            clipContent: 0,
            position: "absolute",
        });

            // LABEL: The title of the table
            box.lblTitle = Label({ ..._s.headerTitle, plainText: box.titleText, ellipsis: 1, grow: 1, css: { minWidth: "0px" } });

            if (box.showSearch == 1) createSearch();

        endGroup();

        return _s.header.height;

    };

    const createSearch = function () {

        if (typeof SearchInput === "undefined") {
            console.warn("DataTable: showSearch needs comp/search-input.js (SearchInput).");
            return;
        }

        const searchParams = Object.assign(
            { styleName: _s.searchStyleName, clearOnEscape: 1 }, // (Escape clears the search, as in SmartTable)
            _s.search,
            box.searchParams,
        );
        searchParams.onChange = function (self) {
            box.search(self.getSearchText());
        };
        box.searchInput = SearchInput(searchParams);
        box.searchInput.shrink = 0;
        if (typeof searchParams.width !== "number") {
            box.searchInput.css = { maxWidth: SEARCH_PART * 100 + "%" };
            return;
        }
        searchWidth = searchParams.width;
        box.header.onResize(fitSearch);

    };

    // On a narrow table (a phone) the search box gets smaller, so the title keeps room; with no title it takes the row.
    // WHY a width, not a maxWidth in css: the search box makes room for its text and icons from its own width.
    const fitSearch = function () {
        if (!searchWidth) return;
        const padding = _s.header.padding;
        const paddingX = Array.isArray(padding) ? padding[0] : (padding || 0);
        const room = box.header.elem.offsetWidth - 2 * paddingX;
        if (room <= 0) return; // (a table that is hidden)
        const part = box.titleText ? SEARCH_PART : 1;
        const width = Math.min(searchWidth, Math.floor(room * part));
        if (box.searchInput.width !== width) box.searchInput.width = width;
    };

    // *** PUBLIC FUNCTIONS:

    // All the rows again. (The selection goes; the sorting and the search stay.)
    box.setRows = function (rows) {
        box.clearRows();
        box.rows = Array.isArray(rows) ? rows.slice() : [];
        box.rows.forEach(addItem);
        showRows();
    };
    // USAGE: table.setRows([[1, "John"], [2, "Jane"]])

    // Adds, changes and removes rows by their id. The objects of the rows that stay are kept.
    box.updateRows = function (rows) {

        // WHY a list for each id: rows with the same id (object rows with no id, a first column that repeats) kept
        //     only the last one in the map. The others stayed on the screen out of box.rowList, so clearRows() and
        //     setRows() could not remove them either ("ghost" rows).
        const oldItems = new Map();
        items.forEach(function (item) {
            if (!oldItems.has(item.id)) oldItems.set(item.id, []);
            oldItems.get(item.id).push(item);
        });

        box.rows = Array.isArray(rows) ? rows.slice() : [];
        items = [];

        box.rows.forEach(function (data) {
            const sameId = oldItems.get(getRowId(data));
            const item = (sameId && sameId.length) ? sameId.shift() : null;
            if (!item) {
                addItem(data);
                return;
            }
            refreshItem(item, data);
            items.push(item);
        });

        const hadSelection = !!box.selectedRow;
        oldItems.forEach(function (list) { list.forEach(removeItem); });
        showRows();
        if (hadSelection && !box.selectedRow) box.onSelect(box, null);

    };
    // USAGE: data.push([101, "New"]); table.updateRows(data);

    box.addRow = function (data) {
        box.rows.push(data);
        addItem(data);
        showRows();
    };

    // A row with this id gets the new data (its objects stay).
    box.updateRow = function (data) {
        const item = findItem(getRowId(data));
        if (!item) return;
        box.rows[items.indexOf(item)] = data;
        refreshItem(item, data);
        showRows();
    };

    box.removeRow = function (id) {
        const item = findItem(id);
        if (!item) return;
        const index = items.indexOf(item);
        const wasSelected = !!item.row && (item.row == box.selectedRow);
        box.rows.splice(index, 1);
        items.splice(index, 1);
        removeItem(item);
        showRows();
        if (wasSelected) box.onSelect(box, null);
    };
    // USAGE: table.removeRow(5)

    box.clearRows = function () {
        items.forEach(removeItem);
        items = [];
        box.rows = [];
        showRows();
    };

    // A copy of the data of the rows (in the order of the data)
    box.getRows = function () {
        return box.rows.slice();
    };

    // The row object of a record: null while it is not made (far from the scroll). Its data: getRows().
    box.getRow = function (id) {
        const item = findItem(id);
        return item ? item.row : null;
    };

    // key: the key of a column ("": the order of the data); direction: "asc" or "desc"
    box.sortBy = function (key, direction = "asc") {
        box.sortKey = findColumn(key) ? key : "";
        box.sortDirection = (direction == "desc") ? "desc" : "asc";
        box.scrollBox.elem.scrollTop = 0;
        showRows();
    };
    // USAGE: table.sortBy("age", "desc")

    box.clearSort = function () {
        box.sortBy("");
    };

    // Shows only the rows with the text (in the column key, or in every column). Returns the count of the rows seen.
    box.search = function (text, key = "") {
        searchText = DataTable.toSearchText(text).trim();
        searchKey = key;
        box.scrollBox.elem.scrollTop = 0;
        showRows();
        return shownRowCount;
    };
    // USAGE: table.search("paris") / table.search("") // all

    // Shows only the rows whose data fn(data) accepts, with the search. Returns the count of the rows seen. null: all.
    box.setRowFilter = function (fn) {
        box.rowFilter = (typeof fn === "function") ? fn : null;
        box.scrollBox.elem.scrollTop = 0;
        showRows();
        return shownRowCount;
    };
    // USAGE: table.setRowFilter(function (data) { return data.status == "open"; })

    box.setBottomSpace = function (px) {
        if (box.bottomSpace === px) return;
        box.bottomSpace = px;
        placeRows();
    };
    // USAGE: table.setBottomSpace(90) / table.setBottomSpace(0)

    // silent: 1 -> onSelect is not called. With multiple: the row alone.
    box.select = function (id, silent = 0) {
        if (!box.canSelect) return 0;
        const item = findItem(id);
        if (!item || item.shownIndex == -1) return 0;
        scrollToItem(item);
        selectItem(item, "only", silent);
        return 1;
    };

    // canSelectCell: a row and the cell of a column in it
    box.selectCell = function (id, key, silent = 0) {
        const column = findColumn(key);
        if (box.canSelectCell != 1 || !box.canSelect || !column) return 0;
        const item = findItem(id);
        if (!item || item.shownIndex == -1) return 0;
        scrollToItem(item);
        selectItem(item, "only", silent, column);
        scrollToColumn(column);
        return 1;
    };
    // USAGE: table.selectCell(5, "city")

    box.selectIds = function (ids, silent = 0) {
        if (box.multiple != 1 || !box.canSelect) return;
        const wanted = new Set(ids);
        const items = box.shownRows.filter(item => wanted.has(item.id));
        if (!items.length) return box.clearSelection(silent);
        const prior = box.getSelectedIds();
        // WHY: a selection restored after setRows may start outside the virtual window.
        scrollToItem(items[0]);
        selectItem(items[0], "only", 1);
        setSelectedItems(items);
        if (!silent && (prior.length != items.length || items.some((item, i) => item.id !== prior[i]))) {
            box.onSelect(box, box.selectedRow);
        }
    };

    // multiple: every row that is seen (the search). Cmd / Ctrl + A.
    box.selectAll = function (silent = 0) {
        if (box.multiple != 1 || !box.canSelect) return;
        if (setSelectedItems(box.shownRows.slice()) && !silent) box.onSelect(box, box.selectedRow);
    };

    box.clearSelection = function (silent = 0) {
        const oldRow = box.selectedRow;
        const isChanged = setSelectedItems([]) || Boolean(oldRow);
        box.selectedRow = null;
        anchorItem = null;
        if (oldRow) paintRow(oldRow);
        if (isChanged && !silent) box.onSelect(box, null);
    };

    // The row the keys move from (with multiple: the selected rows are getSelectedIds())
    box.getSelectedId = function () {
        return box.selectedRow ? box.selectedRow.id : null;
    };

    box.getSelectedData = function () {
        return box.selectedRow ? box.selectedRow.data : null;
    };

    // The ids of the selected rows, in their order on the screen (only the ones that are seen)
    box.getSelectedIds = function () {
        return findSelectedItems().map(function (item) { return item.id; });
    };

    // The selected rows as TSV: a tab between the values, a line for each row, a value with a tab, a line break or a
    // quote inside quotes. withTitles: 1, the titles in the first line. "": nothing is selected.
    box.getSelectedText = function (withTitles = 0) {
        const selected = findSelectedItems();
        if (!selected.length) return "";
        const lines = selected.map(function (item) {
            return box.columns.map(function (column) { return DataTable.toTsvValue(getValue(item.data, column)); }).join("\t");
        });
        if (withTitles) lines.unshift(box.columns.map(function (column) { return DataTable.toTsvValue(column.title); }).join("\t"));
        return lines.join("\n");
    };

    // The selected rows to the clipboard (getSelectedText), then onCopy. Returns a promise of the text ("": nothing).
    box.copySelection = function (withTitles = 0) {
        const text = box.getSelectedText(withTitles);
        if (!text) return Promise.resolve("");
        return writeCopied({ text: text, ids: box.getSelectedIds(), column: null });
    };
    // USAGE: table.copySelection(1).then(function (text) { println("Copied"); })

    // Scrolls the rows to a record (its row is made); the selection does not change. Returns its row, or null.
    // The row and the cell under an event of the mouse (a double click, a right click): { row, cell, column }, cell
    // and column null between the cells; null: no row (a title, the empty room under the rows)
    box.getCellOfEvent = function (event) {
        const row = box.rowList.find(function (item) { return item.elem.contains(event.target); });
        if (!row) return null;
        const cell = findCellAt(row, event.clientX);
        return { row: row, cell: cell, column: cell ? cell.column : null };
    };
    // USAGE: table.listenTo(table.elem, "mousemove", function (self, event) { const found = table.getCellOfEvent(event); })

    // paintCell again on every cell that is made (the others get it when the scroll makes them)
    box.paintCells = function () {
        if (typeof box.paintCell !== "function") return;
        box.rowList.forEach(function (row) {
            row.cells.forEach(function (cell) {
                box.paintCell(cell, getValue(row.data, cell.column), row, box);
            });
        });
    };

    box.scrollToRow = function (id) {
        const item = findItem(id);
        if (!item || item.shownIndex == -1) return null;
        scrollToItem(item);
        return item.row;
    };

    // The width of a column: a number, or "auto" (it shares the free width again)
    box.setColumnWidth = function (key, width) {
        const column = findColumn(key);
        if (!column) return;
        column.width = (width == "auto") ? "auto" : Number(width);
        applyColumn(column);
        afterColumnWidth();
    };
    // USAGE: table.setColumnWidth("name", 240)

    box.setTitleText = function (text) {
        box.titleText = text;
        if (box.lblTitle) box.lblTitle.plainText = text;
        fitSearch();
    };

    // The biggest id of the rows (a new row gets the next one)
    box.getBiggestId = function () {
        let biggestId = 0;
        box.rows.forEach(function (data) {
            biggestId = Math.max(biggestId, basic.num(getRowId(data)) || 0);
        });
        return biggestId;
    };

    // *** OBJECT VIEW:

    box.props(_s.box);
    box.role = "grid";
    box.tabIndex = 0;
    box.aria = { label: box.titleText || "Table" };

    tableWidth = box.width;
    const headerHeight = createHeader();
    const rowsTop = headerHeight + _s.titleRow.height;

    // GROUP: Title row
    box.titleRow = HGroup({
        left: 0,
        top: headerHeight,
        width: "100%",
        height: _s.titleRow.height,
        align: "left center",
        color: _s.titleRow.color,
        position: "absolute",
        role: "row",
        css: { borderBottom: "1px solid " + _s.titleRow.lineColor, borderTop: headerHeight ? "1px solid " + _s.titleRow.lineColor : "none" },
    });

        box.columns.forEach(function (column, i) {
            box.titleCells.push(createTitleCell(column, i));
        });

    endGroup();

    // BOX: Scrolling area of the rows (to the side too, when the table is narrower than its columns)
    box.scrollBox = startBox(0, rowsTop, "100%", "calc(100% - " + rowsTop + "px)", { color: "transparent", scrollY: 1, scrollX: 1 });
    box.scrollBox.tabIndex = -1; // (the table scrolls it with the keys: findScrollOfKey)
    // WHY: a click still puts the focus into a box with a tabIndex, and there the keys did not reach the table
    box.scrollBox.on("focus", function () { box.elem.focus({ preventScroll: true }); });

        // GROUP: Rows (the order: their CSS order, showRows)
        box.rowsGroup = VGroup({ width: "100%", height: "auto", align: "left top", css: { minWidth: findColumnsWidth() + "px" } });
        endGroup();

    endBox();

    // WHY: the titles are not in the box that scrolls (they stay at the top); they go to the side with the rows.
    box.scrollBox.on("scroll", function () {
        box.titleRow.elem.scrollLeft = box.scrollBox.elem.scrollLeft;
        queueWindow();
    });
    box.scrollBox.onResize(onRowsResize);
    // WHY: a row of the window that grows (a picture of createView came) moves the rows under it: they are measured again
    box.rowsGroup.onResize(queueWindow);
    if (document.fonts) box.listenTo(document.fonts, "loadingdone", onFontsLoaded);

    // LABEL: No rows / no result
    box.lblEmpty = Label({
        left: 0,
        top: rowsTop + _s.empty.top,
        width: "100%",
        fontSize: _s.empty.fontSize,
        textColor: _s.empty.textColor,
        textAlign: "center",
        visible: 0,
    });

    createFocusRing();

    // SCROLL BAR: over the rows.
    // WHY made the first time it scrolls: made up front, it was most of the making of a short one (+40 - 180 %).
    if (box.useScrollBar == 1 && typeof ScrollBar !== "undefined") {
        const barParams = _s.scrollBar;
        const keepBar = function (bar) { box.scrollBar = bar; };
        if (ScrollBar.whenNeeded) scrollBarWatch = ScrollBar.whenNeeded(box.scrollBox, { params: barParams, contentBox: box.rowsGroup, onCreate: keepBar });
        else keepBar(ScrollBar(Object.assign({ scrollableBox: box.scrollBox }, barParams))); // (an older scroll-bar.js)
    }

    // *** OBJECT INIT CODE:

    box.on("keydown", onKeyDown);
    box.on("copy", onCopyEvent);
    box.on("dblclick", onDoubleClick);
    box.on("contextmenu", onRightClick);
    const startRows = box.rows;
    box.rows = [];
    box.setRows(startRows);

    return endObject(box);

};

// *** STATIC FUNCTIONS:

// The columns with their defaults (copies: the caller's objects do not change).
DataTable.fitColumns = function (columns) {
    if (!Array.isArray(columns)) return [];
    return columns.map(function (column, i) {
        const fitted = Object.assign({
            key: "column" + i,
            title: "",
            valueIndex: i,
            type: "text",
            width: "auto",
            minWidth: 100, // px: the least width of an "auto" column (a narrower table scrolls to the side)
            hideBelow: 0, // px: hidden while the table is narrower than this (0: always shown)
            align: "left",
            sortable: 0,
            resizable: 0,
            iconFile: "",
            cellColor: "",
            cellStyle: {},
            createView: null,
        }, column);
        fitted.title = DataTable.toText(fitted.title);
        return fitted;
    });
};

DataTable.toText = function (value) {
    if (value === undefined || value === null) return "";
    return String(value);
};

// Two values of a "number" column: numbers, or texts that start with one (a text without one counts as 0).
// WHY the digits too: JavaScript rounds a long number of a database ("9007199254740993" is read as ...992)
DataTable.compareNumbers = function (a, b) {
    const difference = (parseFloat(a) || 0) - (parseFloat(b) || 0);
    if (difference || a === b) return difference || 0;
    const partsA = DataTable.PLAIN_NUMBER.exec(DataTable.toText(a));
    const partsB = DataTable.PLAIN_NUMBER.exec(DataTable.toText(b));
    if (!partsA || !partsB) return 0;
    const fractionA = partsA[2] || "";
    const fractionB = partsB[2] || "";
    const digitCount = Math.max(fractionA.length, fractionB.length);
    const wholeA = BigInt(partsA[1] + fractionA.padEnd(digitCount, "0"));
    const wholeB = BigInt(partsB[1] + fractionB.padEnd(digitCount, "0"));
    if (wholeA === wholeB) return 0;
    return (wholeA < wholeB) ? -1 : 1;
};
// "-12.50": "-12" and "50"
DataTable.PLAIN_NUMBER = /^(-?\d+)(?:\.(\d+))?$/;

// The rule of the keyboard focus (style.focus.ringColor): the ring box shows only for :focus-visible.
DataTable.addFocusCss = function () {
    basic.addCss("data-table-focus", ".data-table-focus:focus { outline: none; }" +
        ".data-table-focus:focus-visible > .data-table-ring { box-shadow: inset 0 0 0 2px var(--data-table-focus); }");
};

// A value of a TSV line: in quotes (a quote in it doubled) when it holds a tab, a line break or a quote
DataTable.toTsvValue = function (value) {
    const text = DataTable.toText(value);
    if (!/[\t\r\n"]/.test(text)) return text;
    return '"' + text.split('"').join('""') + '"';
};

// Copies a text. WHY the old way too: the Clipboard API is refused in a page that is not secure or not in focus.
DataTable.copyText = function (text) {
    if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).catch(function () { return DataTable.copyTextOldWay(text); });
    }
    return DataTable.copyTextOldWay(text);
};

DataTable.copyTextOldWay = function (text) {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    const isCopied = document.execCommand("copy");
    area.remove();
    if (!isCopied) return Promise.reject(new Error("The browser did not copy it."));
    return Promise.resolve();
};

// Lower case, the Turkish letters without their marks: "İstanbul" is found with "istanbul".
DataTable.toSearchText = function (value) {
    return DataTable.toText(value).toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");
};

// "left" / "center" / "right" -> the align of a group
DataTable.toAlign = function (align) {
    if (align == "center") return "center center";
    if (align == "right") return "right center";
    return "left center";
};

DataTable.toAriaSort = function (direction) {
    return (direction == "desc") ? "descending" : "ascending";
};

// *** STYLE PACKAGES:
// USAGE: DataTable({ styleName: "plain" })
// USAGE: DataTable({ styleName: "dark", style: { row: { fontSize: 13 } } }) // Change only some keys.
// NOTE: A new package needs only the keys that differ from the light style.
DataTable.styles = {

    // A light gray title row, striped rows, a soft yellow selection.
    light: DataTableDefaults.style,

    // White, no stripes, only lines: a table in a page.
    plain: {
        box: { color: "white", border: 0, round: 0 },
        titleRow: { height: 50, color: "white", lineColor: Black(0.2) },
        titleCell: { lineColor: "transparent", hoverColor: "whitesmoke", uppercase: 0 },
        row: { evenColor: "white", hoverColor: Black(0.02), selectedColor: Black(0.05) },
    },

    // For a dark page.
    dark: {
        box: { color: "#232428", border: 1, borderColor: "rgba(255, 255, 255, 0.12)", round: 6 },
        focus: { ringColor: "#65A293" },
        selectedCell: { ringColor: "rgba(95, 179, 181, 0.7)" },
        headerTitle: { fontSize: 20, textColor: "rgba(255, 255, 255, 0.9)", fontFamily: "opensans-bold" },
        searchStyleName: "ozdenDark",
        titleHintStyleName: "minimalDark",
        titleRow: { height: 50, color: "#2B2D31", lineColor: "rgba(255, 255, 255, 0.14)" },
        titleCell: { textColor: "rgba(255, 255, 255, 0.85)", lineColor: "rgba(255, 255, 255, 0.08)", hoverColor: "#33353A" },
        titleIcon: { size: 16, opacity: 0.8, invert: 1 },
        sortIcon: { size: 16, opacity: 0.3, activeOpacity: 1, invert: 1 },
        row: {
            textColor: "rgba(255, 255, 255, 0.75)",
            oddColor: "#232428",
            evenColor: "#27292D",
            hoverColor: "#2E3035",
            selectedColor: "#24383A",
            lineColor: "rgba(255, 255, 255, 0.06)",
        },
        empty: { fontSize: 15, textColor: "rgba(255, 255, 255, 0.45)", top: 40 },
        scrollBar: { neverHide: 0, showDots: 0, bar_color: "#A0A0A0", bar_mouseOverColor: "#D0D0D0" },
    },

};
DataTable.styles.classic = DataTable.styles.light; // the old name of light: the pages made with it keep their look

// The minimal theme (_designs/minimal-theme.htm), as SmartTable "minimal": small (30 px titles, rows of a 13 px text),
// on the ground of the window with a line around it; no stripes, thin lines between the rows, soft titles over a line,
// a faint row under the mouse and a stronger one for the selected row. minimalDark: the same on a dark window.
DataTable.createMinimalStyle = function (colors) {
    return {
        box: { color: colors.ground, border: 1, borderColor: colors.line, round: 4 },
        focus: { ringColor: colors.focus },
        selectedCell: { ringColor: colors.focus },
        header: { height: 40, padding: [12, 0], gap: 10 },
        headerTitle: { fontSize: 14, textColor: colors.text, fontFamily: "opensans-bold" },
        search: { width: 200, height: 28, fontSize: 13, searchIconSize: 14 },
        searchStyleName: colors.minimalName,
        titleHintStyleName: colors.minimalName,
        titleRow: { height: 30, color: colors.ground, lineColor: colors.line },
        titleCell: { padding: 10, gap: 6, fontSize: 12, textColor: colors.softText, fontFamily: "opensans-bold", lineColor: "transparent", hoverColor: colors.hover, uppercase: 0 },
        titleIcon: { size: 14, opacity: 0.7, invert: colors.invertIcons },
        sortIcon: { size: 14, opacity: 0.3, activeOpacity: 1, invert: colors.invertIcons },
        row: { padding: [10, 5], fontSize: 13, textColor: colors.text, fontFamily: "opensans", oddColor: colors.ground, evenColor: colors.ground, hoverColor: colors.hover, selectedColor: colors.selected, lineColor: colors.track },
        empty: { fontSize: 12, textColor: colors.softText, top: 30 },
        scrollBar: { bar_color: colors.scrollBar, bar_mouseOverColor: colors.scrollBar, bar_width: 3, bar_mouseOverWidth: 10, bar_wideHitArea: 1, showGrip: 1, bar_gripColor: colors.ground, showDots: 0, neverHide: 1 },
    };
};
DataTable.MINIMAL_COLORS = {
    ground: "#FFFFFF", text: Black(0.85), softText: Black(0.55), line: Black(0.2), track: Black(0.08), hover: Black(0.03),
    selected: Black(0.06), focus: "#3D8BD9", scrollBar: "#373836", invertIcons: 0, minimalName: "minimal",
};
DataTable.styles.minimal = DataTable.createMinimalStyle(DataTable.MINIMAL_COLORS);
DataTable.MINIMAL_DARK_COLORS = {
    ground: "#1A1A19", text: White(0.88), softText: White(0.55), line: White(0.18), track: White(0.08), hover: White(0.04),
    selected: White(0.08), focus: "#7FB6DE", scrollBar: "#CFCFCD", invertIcons: 1, minimalName: "minimalDark",
};
DataTable.styles.minimalDark = DataTable.createMinimalStyle(DataTable.MINIMAL_DARK_COLORS);
