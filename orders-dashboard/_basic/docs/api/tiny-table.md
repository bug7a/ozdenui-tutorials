# TinyTable

A light table for short lists: a colored title row, one line rows (a long text slides under the mouse), a soft color under the mouse; scrolling rows. The new version of TinyTable (M1).

- file: `_basic/comp/tiny-table.js`
- needs: `_basic/comp/scrolling-text.js`
- examples: `_basic/examples/tiny-table.htm`

## TinyTable

`_basic/comp/tiny-table.js` v26.10

Params:

- `width: "auto"`: As wide as the columns
- `height: "auto"`
- `columns: []`: [{ title, width (px), align: "left" | "center" | "right" }]
- `rows: []`: [["text", "text", ...], ...]
- `bodyHeight: "auto"`: "auto" or a number: the rows scroll
- `allowHtml: 0`: 1: the titles and the cells are HTML (only for your own texts)
- `onCellCreate: function (cell, self)`: cell.rowIndex, cell.columnIndex, cell.value, cell.label (Ex: cell.label.bold = 1)
- `onRowClick: function (self, rowIndex)`
- `styleName: "classic"`: "classic", "light", "dark" or a name added to TinyTable.styles
- `style: { box, header, body, cell, rowHover, scrollBar }`: Classic style package (default)

Functions: `setRows(rows)`

Style packages: `classic`, `light`, `dark`

## Notes of its source

```text
Tiny Table - v26.10

A light table for short lists: a colored title row, one line rows (a long text ends with "..."), a soft color under
the mouse.
WHEN TO USE IT: a small table between the lines of a page, like a table in a text, for small
data that needs nothing more: it has no sorting, no search and no selection. A table with them: _basic/comp/data-table.js
(DataTable); very big data: _basic/comp/smart-table.js (SmartTable).
- columns: [{ title, width, align }]; rows: [["1", "404", "Not found"], ...]. The texts are plain text;
  allowHtml: 1 lets them be HTML (Ex: <b>bold</b>), only for texts of your own code, never for user input.
- bodyHeight: "auto" (as high as the rows) or a number: the rows scroll (basic/scroll-bar.js ScrollBar when loaded).
- A text that does not fit ends with "..." and slides under the mouse (_basic/comp/scrolling-text.js ScrollingText,
  mode "hover"; load it first. Without it: only "..."). The text of a cell or a title is cell.label.
- onCellCreate(cell, self): change a cell when it is made (cell.rowIndex, cell.columnIndex, cell.value, cell.label).
- onRowClick(self, rowIndex): a click on a row.
- setRows(rows): new rows (the cells are made again).
- Style packages: "classic" (default), "light", "dark". (TinyTable.styles)

USAGE:
TinyTable({
    columns: [{ title: "ID", width: 50, align: "center" }, { title: "VALUE", width: 80 }, { title: "DESCRIPTION", width: 380 }],
    rows: [["1", "404", "HTTP status code for Not Found"], ["2", "null", "The absence of a value"]],
    style: { header: { color: "indianred" } },
});
```
