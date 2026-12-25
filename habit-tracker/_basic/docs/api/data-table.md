# DataTable

A table for lists of any length: only the rows near the scroll are made (10,000 or 50,000 rows on the screen in about 10 ms), rows of any height, sorting, search, keyboard selection (many rows, from cell to cell), copying as TSV, resizable columns, your own cells and row updates by id. Millions of rows or very many columns: SmartTable.

- file: `_basic/comp/data-table.js`
- needs: `_basic/comp/search-input.js`
- uses when loaded: `_basic/comp/tooltip.js` (a title cut by its column shows its whole text in a bubble)
- examples: `_basic/examples/data-table.htm`, `_basic/examples/data-table-2.htm`, `_basic/examples/data-table-3.htm`, `_basic/examples/data-table-4.htm`, `_basic/examples/data-table-5.htm`, `_basic/examples/data-table-6.htm`, `_basic/examples/minimal-theme.htm`

## DataTable

`_basic/comp/data-table.js` v26.12

Params:

- `width: 600`
- `height: 400`
- `columns: []`: See "A COLUMN" above.
- `rows: []`: [[1, "John", "Paris"], ...] or [{ id: 1, name: "John", city: "Paris" }, ...]
- `idIndex: 0`: The id of a row array: row[idIndex]
- `idKey: "id"`: The id of a row object: row[idKey]
- `sortKey: ""`: "": the order of the data
- `sortDirection: "asc"`: "asc" or "desc"
- `sortRows: 1`: 0: a sort shows its arrow and calls onSort; the rows keep the order of their data (a server orders them)
- `canSelect: 1`: 0: a click runs onRowClick, no row is selected
- `rowHeight: "auto"`: "auto": as high as its text (more lines); a number: one line, cut with "..."
- `titleText: ""`: "": no title in the header
- `showSearch: 0`: 1: a search box in the header (_basic/comp/search-input.js SearchInput must be loaded)
- `searchParams: {}`: More params of the SearchInput. Ex: { placeholder: "Ara" }
- `rowFilter: null`: function (data) { return true; } Only the rows it accepts are seen (with the search). setRowFilter()
- `paintCell: null`: function (cell, value, row, self): paints a cell (cell.color, cell.label.textColor...) when it is made and when its value changes; paintCells() runs it again on the made cells (a state the data does not hold). null: none
- `emptyText: "There are no records."`
- `noResultText: "No records found."`
- `sortIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`
- `useScrollBar: 1`: basic/scroll-bar.js ScrollBar
- `bottomSpace: 0`: px of empty room under the last row (something of the page covers the lower edge). setBottomSpace()
- `multiple: 0`: 1: more rows can be selected (Shift, Cmd / Ctrl + a click or an arrow, Cmd / Ctrl + A)
- `canSelectCell: 0`: 1: a cell of the selected row is selected too: Left / Right, Tab go from cell to cell
- `onRowClick: function (self, row)`: A click on a row, or Enter on the selected row
- `onSelect: function (self, row)`: The selected row changed (row: null when nothing is selected), the selected rows (multiple: getSelectedIds()) or the selected cell (canSelectCell: self.selectedColumn). Not with silent: 1
- `onSort: function (self)`: self.sortKey, self.sortDirection
- `onCopy: function (self, text, copied)`: The selection went to the clipboard (Cmd / Ctrl + C, copySelection()). copied: what was selected at the press, { ids, column } (column: the one of the copied cell, null when rows were copied); the selection may be another one now
- `onColumnResize: function (self, column)`: A drag changed the width of a column (column.width: a number now)
- `onRowDoubleClick: function (self, row, column, event)`: column: the column of the cell under the mouse, or null
- `onContextMenu: null`: function (self, row, column, x, y, event): a right click on a row, or the menu key on the selected one; open your menu at x, y (px of the window). null: the menu of the browser
- `styleName: "light"`: "light" ("classic": its old name), "plain", "dark", "minimal", "minimalDark" or a name added to DataTable.styles
- `style: { box, focus, selectedCell, header, headerTitle, search, searchStyleName, titleHintStyleName, titleRow, titleCell, titleIcon, sortIcon, row, empty, scrollBar }`: Light style package (default)

Functions: `setRows(rows)`, `updateRows(rows)`, `addRow(data)`, `updateRow(data)`, `removeRow(id)`, `clearRows()`, `getRows()`, `getRow(id)`, `sortBy(key, direction = "asc")`, `clearSort()`, `search(text, key = "")`, `setRowFilter(fn)`, `setBottomSpace(px)`, `select(id, silent = 0)`, `selectCell(id, key, silent = 0)`, `selectIds(ids, silent = 0)`, `selectAll(silent = 0)`, `clearSelection(silent = 0)`, `getSelectedId()`, `getSelectedData()`, `getSelectedIds()`, `getSelectedText(withTitles = 0)`, `copySelection(withTitles = 0)`, `getCellOfEvent(event)`, `paintCells()`, `scrollToRow(id)`, `setColumnWidth(key, width)`, `setTitleText(text)`, `getBiggestId()`

Style packages: `light`, `plain`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Data Table - v26.12

A table made from data: the columns from a list of objects, the rows from a list of arrays (or objects).
WHEN TO USE IT: the better looking table (style packages, sorting, search, selection, your own
cells, rows of any height). Only the rows near the scroll are made (THE WINDOW, below), so a long list costs as much as
a short one. Measured (headless Chrome, Apple M1, 4 columns), the time to the screen: 2 000, 10 000 or 50 000 rows
about 10 ms (before the window: 0.25 s, 1.2 s, 7.9 s); 50 000 rows: a sort 120 ms, a search 205 ms. Millions of rows,
very many columns: _basic/comp/smart-table.js (SmartTable: rows of one height, it scrolls sideways by columns). A few rows
inside a text: _basic/comp/tiny-table.js (TinyTable).
- Samples: _basic/examples/data-table.htm, data-table-2.htm ... data-table-6.htm (data: assets/data-table/).
- Sorting: a click on a sortable title (again: the other direction), the keyboard (Enter / Space on a title), sortBy().
- Search: showSearch: 1 puts a SearchInput (_basic/comp/search-input.js, load it first) in the header; search(). Escape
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
- A title cut by its column (...) shows its whole text in a bubble under the mouse (_basic/comp/tooltip.js, loaded before the
  table is used; without it the title of the browser). Its look: style.titleHintStyleName (Tooltip.looks).
- A double click on a row: onRowDoubleClick(self, row, column, event). A right click, or the menu key (ContextMenu,
  Shift + F10) on the selected row: onContextMenu(self, row, column, x, y, event) opens your menu (_basic/comp/context-menu.js)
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
```
