# SmartTable

Virtual-scroll table for millions of rows, with filtering, sorting, custom cells and editing. Style packages: light (default; its old name classic) and dark, the looks of DataTable, and green (the old look). A cut text shows all of it in a bubble.

- file: `_basic/comp/smart-table.js`
- needs: `_basic/comp/search-input.js`, `_basic/comp/context-menu.js`, `_basic/comp/tooltip.js`
- examples: `_basic/examples/smart-table.htm`, `_basic/examples/smart-table-2.htm`, `_basic/examples/smart-table-3.htm`, `_basic/examples/smart-table-4.htm`, `_basic/examples/smart-table-5.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## SmartTable

`_basic/comp/smart-table.js` v26.11

Params:

- `key: "0"`
- `titleHeight: 50`
- `itemHeight: 40`
- `infoHeight: 50`
- `itemLineCount: 16`
- `highlightTitle: true`
- `highlightLine: true`
- `invertColor: 0`
- `noDataFoundAlert: "No data found!"`
- `searchKeyword: ""`
- `searchTitleIndex: -1`: -1: Search in all columns (ALL). 0, 1...: Search only in this column.
- `showSearchTitleSelect: 1`: 0: Hide the column select box (ALL) next to the search input.
- `wheelScroll: 0`: 1: The mouse wheel scrolls the rows (and the page does not scroll). 0: The wheel is left to the page.
- `touchScroll: 1`: 1: A finger drag over the rows moves them. 0: The finger is left to the page.
- `allowHtml: 0`: 1: The cell values, the titles of the columns and the texts are written as HTML. 0: As plain text (safe for the text of the users)
- `showCellTooltip: 1`: 1: a cell whose text does not fit shows all of it in a bubble (_basic/comp/tooltip.js). 0: no bubble
- `allTitlesText: "ALL"`
- `canSelect: 1`: 1: a click or a key selects a row; Enter runs onSelect. 0: no selection, no keys
- `fitLineCount: 0`: 1: rows of about itemHeight px, as many as the height of the table holds
- `locale: ""`: the numbers of the info line ("": the language of the page). Ex: "en-US", "tr-TR"
- `sortByTitleIndex: 0`
- `sortDirection: "A-Z"`: "A-Z" or "Z-A"
- `fillTestData: 0`
- `onSelect: function (self, itemData)`
- `createCellView: null`: function (cell, titleDataIndex, self) { } Once for every cell (a cell shows other rows as the table scrolls): objects created here go into the cell; cell.label is its text
- `updateCellView: null`: function (cell, titleDataIndex, value, self) { } Every time a cell shows a value: paint what createCellView made
- `titleDataList: [ { name: "ID", dataTitle: "id", dataType: "int…`
- `itemDataList: [ { id: 1, name: "Bugra", desc: "about", email:…`
- `scrollBarParams: { bar_border, bar_round, bar_borderColor, bar_wid… }`
- `searchTitleMenuParams: {}`: The params of the list of the columns in the filter (ContextMenu): only its look, the component gives its onClick.
- `searchInputParams: { styleName, width, height, fontSize, searchIconS… }`: The filter box (a SearchInput): its colors and edges come from the SearchInput package of styleName.
- `styleName: "light"`: "light" ("classic": its old name), "dark", "green", "minimal", "minimalDark" or a name added to SmartTable.styles
- `style: { width, height, round, line1Color, line2Color, highlightItemCellColor, selectedItemCellColor, selectedBar, focusRingColor, highlightTitleCellColor, titleUppercase, verticalScrollWidth, verticalScrollMargin, btnScrollDownIconFile, btnScrollUpIconFile, btnScrollCenterIconFile, sortIconFile, loadingIconFile, searchTitleCheckIconFile, invertIconColor, sortIcon, cellTooltip, box, boxBorder, boxTitleLine, boxTitleCell, lblTitleCell, boxItemCell, lblItemCell, boxInfoLine, lblBoxInfoLine, lblNoDataFound, lblSearchTitle, btnScrollCenter, btnScrollUp, btnScrollDown, boxSort }`: Light style package (default): the look of DataTable "light"

Functions: `setState(state)`, `refresh(time = 3)`, `refreshData()`, `setVerticalScrollEnabled(enabled)`, `setTitleCellWidth(titleCellIndex, width)`, `createTitleLine()`, `setTitleDataList(titleDataList)`, `createSortIcon(titleCell)`, `resetSortIcons(currentTitleCell)`, `createTitleCell(titleData, titleCellIndex)`, `updateSortIcon()`, `clearColumnHighlight(titleCell)`, `applyColumnHighlight(titleCell)`, `createItemLines()`, `createItemLine(itemData, itemLineIndex)`, `setShowCellTooltip(value)`, `createItemCell(cellWidth, titleDataIndex, itemLine)`, `initScrollMetrics()`, `syncScrollPosition()`, `createScrollEvents()`, `getSelectedIndex()`, `selectItem(itemData)`, `clearSelection()`, `setCanSelect(value)`, `scrollPage(direction)`, `updateInfoLabel()`, `setLocale(locale)`, `setScrollToTop()`, `setItemDataList(itemDataList)`, `filterAndSortData()`, `generateTestData()`, `createVerticalScroll()`, `createToolbar()`, `stretchLastCell(width)`, `calcLastCellWidth()`, `setItemHeight(itemHeight)`, `setHeight(height)`, `setWidth(width)`, `getTotalWidth()`, `getVerticalScrollWidth()`, `createLoading()`, `showLoading(show)`, `createNoDataFoundLabel()`, `updateSearchTitleSelect()`, `setSearchTitleIndex(titleIndex)`, `selectNextSearchTitle()`, `setShowSearchTitleSelect(show)`, `setWheelScroll(enabled)`, `setTouchScroll(enabled)`, `setItemLineCount(count)`, `setFitLineCount(value)`, `createResizeEvent()`, `init()`

Style packages: `light`, `dark`, `green`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
SmartTable - v26.11 - "Optimized for big data"

WHEN TO USE IT: to show very big data well, in both directions: very many rows (only the rows
that are seen are made) and very many columns (it scrolls sideways). A table that looks better, with rows of any height
(it makes only the rows near the scroll too): _basic/comp/data-table.js (DataTable). A few rows inside a text: _basic/comp/tiny-table.js (TinyTable).

STYLE PACKAGES: "light" (default; the old name "classic" works too) and "dark" are the looks of DataTable (_basic/comp/data-table.js);
"minimal" / "minimalDark": the minimal theme (_designs/minimal-theme.htm);
new pages use "light" on a light page and "dark" on a dark page. "green" is the look of SmartTable before them (the
green title line, the dark edge). A package is a package of params: it also gives searchInputParams (the filter box is
a SearchInput package: "ozden" / "ozdenDark"), scrollBarParams and searchTitleMenuParams. (SmartTable.styles)
Sample: _basic/examples/smart-table.htm (the model page of SmartTable).
- SmartTable({ styleName: "dark" }), SmartTable({ styleName: "dark", style: { lblItemCell: { fontSize: 14 } } })
- A page with its own colors over the green look names it: SmartTable({ styleName: "green", style: {...} }) (the keys it
  does not give come from that package, not from classic).
- A cut text: a cell whose text does not fit (its end is "...") shows all of it in a bubble over
  the cell when the mouse rests on it (style.cellTooltip: the look; showCellTooltip: 0 turns it off). The bubble is
  _basic/comp/tooltip.js (Tooltip.show); without that file the browser's own hint (the title of the cell) shows the text.

- SmartTable is a JavaScript table component designed to run smoothly even with millions of records. Thanks to its virtual scroll architecture, it only writes the visible rows to the DOM, eliminating memory and performance issues with large datasets. It makes data exploration easy with real-time filtering, multi-column sorting, and both horizontal and vertical scroll support. Custom cell designs can be created for each column via createCellView / updateCellView, allowing flexible visual content per column. Since column widths, heights, and colors are all configurable through parameters, it can be quickly adapted to different projects.


- The search column: a press on the label at the right end of the search box (ALL) opens the list of the columns. The search looks only in the chosen column.
-- The chip is in the filter box at its right end; the clear icon shows at its left while
   there is a text, and a narrow box shows no clear icon (searchInputParams.clearIconMinTextWidth: 80 px of text).
   A narrow table gives the filter box the room up to the count (up to 240 px). Escape clears the filter
   (searchInputParams.clearOnEscape: 1); in an empty filter it goes on to the page (a Dialog around closes).
-- searchTitleIndex: -1 (ALL: every column); showSearchTitleSelect: 0 hides the label.
-- The list needs _basic/comp/context-menu.js. Without it, every press on the label goes to the next column.
- fitLineCount: 1: the rows are about itemHeight px high and their count follows the height of the table
  (style.height "100%" in a window that grows or shrinks). 0 (default): itemLineCount rows share the height of the table.
  setItemLineCount(count) makes another count of rows.
- The keys (canSelect: 1 by default): a click selects a row and gives the table the focus. The selected
  row: style.selectedItemCellColor (null: the color of the row under the mouse) and the line style.selectedBar at its
  left. Then ↑ ↓ move one row, Page Up / Page Down one page, Home / End to the first / the last record, Enter runs
  onSelect like a click. The selected row stays seen after a sort or a filter. The edge of the table shows the focus
  of the keyboard (style.focusRingColor). selectItem(itemData), clearSelection(), getSelectedIndex(),
  box.selectedItemData. canSelect: 0: no selection and no keys (a click only runs onSelect).
- locale: the language of the numbers of the info line. "": the language of the page (<html lang>); a page
  with no language keeps "tr-TR". Ex: "en-US" -> 12,499, "tr-TR" -> 12.499. setLocale(locale).
- wheelScroll: 1: the mouse wheel scrolls the rows of the table (the page does not move). The default 0: the wheel scrolls the page; the rows move with the scroll bar and its buttons.
-- smartTable.setWheelScroll(1) turns it on later.
- touchScroll: 1 (default): a finger drag over the rows moves them (a phone has no wheel), while there are more rows
  than the table shows; the finger moves the columns sideways and drags the scroll button too. 0: the finger scrolls
  the page. smartTable.setTouchScroll(0).
- The scroll buttons stand right of the table, outside its box (22 px: getVerticalScrollWidth()). The table keeps that
  room: a width in percent is that much narrower, another width has a margin at its right, so in a group the next
  object stands after the buttons. A table with a place of its own (left, top): leave the room yourself.
- allowHtml: 0 (default): the values of the cells are written as plain text (a name or a title a user wrote does not
  run as HTML). 1: the values are written as HTML (Ex: "<b>12</b>"). Your own values written with cell.label.text in
  createCellView / updateCellView are not touched.
- numberFormat on a column: its numbers are shown in a format (the options of Intl.NumberFormat), and the data keeps
  the number, so a sort is by the number, the filter looks in the number and updateCellView gets the number.
  Ex: { name: "AMOUNT", dataTitle: "amount", numberFormat: { style: "currency", currency: "USD" } }: 1200 -> "$1,200.00".
  The language is locale (above), or a locale of its own: numberFormat: { locale: "tr-TR", style: "currency", currency: "TRY" }.
```
