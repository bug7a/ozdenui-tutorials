# JsonEditor

A list or an object of JSON written in a table: add, sort and drag rows; a switch, a color, a picture or a choice in a cell; a list in a cell opens as a table of its own. Paste from a spreadsheet, a JSON view, its own undo. In the page, or in a window with Apply. Light, dark and minimal themes.

- file: `_basic/comp/json-editor.js`
- needs: `_basic/comp/context-menu.js`, `_basic/comp/search-input.js`
- examples: `_basic/examples/json-editor.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## JsonEditor

`_basic/comp/json-editor.js` v26.12

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: 400`
- `value: []`: A list or an object (or its JSON text). The editor reads it into its rows: the value of the page does not change.
- `titleText: ""`: The name of the value at the start of the path. "": texts.list or texts.object
- `noteText: ""`: A soft line under the title (Ex: what a row holds)
- `columns: []`: [A COLUMN] (See A COLUMN above): the columns of an empty list; the kind and the choices of a column
- `showTitleBar: "auto"`: "auto": when there is a title, a note or a table opened in a cell. 1: always
- `showHint: 1`: The keys of the cells at the bottom
- `showViewSwitch: 1`: Table | JSON and the copy of the JSON at the top right. 0: the page shows the text itself (a Text view of its own)
- `exactNumbers: 0`: 1: a number JavaScript keeps another way (0.123456789012345678, 9007199254740993) is not taken from a cell, a paste or the JSON view: the cell keeps its value, the status and the next getValue() say why (a page that saves the JSON of a database)
- `pictureBase: ""`: The address the relative pictures of the cells are read from. "": the page
- `ariaLabel: ""`: "": the titleText
- `texts: { list, object, name, value, addRow, addColumn, a… }`
- `onChange: function (self, value)`: The value changed in the table: a list or an object. (Not at create time, not with setValue())
- `onPickColor: null`: function (self, cell) { }: your own color picker for a color cell (See A CELL above). null: the one of the browser
- `onPickPicture: null`: function (self, cell) { }: a list of pictures for a picture cell (a click on its picture). null: the address is written
- `colorOf: null`: function (value, self) { return a color }: the color a swatch paints, when only the page can read it (Ex: a token of another document). null: the value
- `optionsOf: null`: function (key, value, self) { return [choices] or null }: the choices of a text of this name (a column, a row of an object), besides columns
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to JsonEditor.styles
- `style: { box, colors, fontSize, headFontSize, titleFontSize, codeFontFamily, rowHeight, headHeight, scrollBarSize, scrollBarInset, scrollBarHoverInset, popupShadow, searchStyleName, search, menuStyleName, window }`: Light style package (default)

Functions: `getValue()`, `setValue(value)`, `setJsonText(text)`, `getJsonText()`, `setView(view)`, `getView()`, `undo()`, `redo()`, `hasChanges()`, `setTitleText(titleText, noteText = box.noteText)`, `focus()`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

Of the component: `JsonEditor.open(options = {})`

## Notes of its source

```text
JsonEditor - v26.12

UI COMPONENT
- A list or an object of JSON written in a table: the items of a menu, the products of a shop, the settings of a
  program. + adds a row, a click on a cell writes in it, a title sorts, a row is dragged to another place.
- Every shape of a list is kept: [{ a, b }], ["A", "B"], [[1, 2], [3, 4]] and mixed ones ["A", { text: "B" }, "-"].
  An object is a table of names and values.
- A cell that holds a list or an object opens as a table of its own; the path at the top goes back.
- The kind of a column comes from its values and its name: a text, a number, on / off (a switch), a color (a swatch:
  a click on it opens the color picker of the browser, or onPickColor), a picture (a small picture: onPickPicture
  chooses one), a choice (columns: options, or optionsOf). The menu of a column changes its kind, sorts, renames, moves
  and deletes it.
- Paste: a block of a spreadsheet (from the chosen cell), or a JSON list (its items become rows).
  Cmd/Ctrl+C copies the chosen rows as lines of cells.
- The JSON view shows the same value as a text. A text that is not JSON says where its fault is; the table waits.
  showViewSwitch: 0 hides its switch: a page that shows the text in a view of its own.
- Its own undo (Cmd/Ctrl+Z, Shift for redo) and a search of the rows. Only the rows in sight are drawn, so a list of
  thousands of rows opens at once.
- The functions of the rows (onClick...) stay in their rows: a table and a JSON text can not hold their code.
- JsonEditor.open(): the editor in a window over the page, with Cancel and Apply.
- NEEDS _basic/comp/context-menu.js and _basic/comp/search-input.js, loaded first.
- Style packages: "light" (default), "dark", "minimal", "minimalDark" (the minimal theme, _designs/minimal-theme.htm).
  Select with styleName (JsonEditor.styles).

USAGE:
const editor = JsonEditor({
    height: 360,
    titleText: "Products",
    value: [{ name: "Apple", price: 1.2, unit: "kg", color: "#D64545", inStock: true }],
    columns: [{ key: "unit", options: ["kg", "piece"] }],
    onChange: function (self, value) { println(JSON.stringify(value)); },
});
editor.getValue();              // The list or the object. null: the table can not make one now (editor.errorText)
editor.setValue({ a: 1 });      // A new value; its undo starts again. (onChange is not called)
editor.setJsonText('[1, 2]');   // A text that is not JSON shows its error, the table stays.
editor.getJsonText();           // The value as a JSON text of 2 spaces
editor.setView("json");         // "table" or "json"
editor.undo();
editor.redo();
const win = JsonEditor.open({
    titleText: "Products",
    value: products,
    onApply: function (value) { products = value; }, // Apply, when something was changed
    onClose: function () { },                         // after Apply, Cancel or win.close()
});
win.close();                    // win.editor is the JsonEditor of the window
JsonEditor({
    pictureBase: "https://example.com/shop/",          // the relative pictures of the cells are read from here
    onPickPicture: function (self, cell) { myPictureList(cell.value, cell.setValue); },
    colorOf: function (value) { return myTheme.colorOf(value); },             // "var(--brand)" -> "#E0A038"
    optionsOf: function (key) { return (key === "size") ? ["S", "M", "L"] : null; },
});

A COLUMN (columns): { key, kind, options, note, columns }
- key: the name of the column. An empty list shows these columns. In an object: the name of a row.
- kind: "text", "number", "flag" (on / off), "color", "picture", "option". (None: from its values and its name)
- options: the choices of a cell: ["kg", "piece"]. A cell takes another value too, when it is written.
- note: a soft text on the title of the column.
- columns: [A COLUMN]: the columns of the list in its cells (the table it opens as).

A CELL (onPickColor, onPickPicture): { value, key, title, x, y, rect, setValue(value) }
- key: the name of the value (its column, or the name of the row of an object). x, y: the click. rect: the cell on the screen.
- setValue(): writes the cell (the calls of one pick are one step of the undo: a picker may write while it is dragged).

KEYS:
- A cell: a click or a letter writes in it. Tab: the next cell. Enter: the next row. Shift+Enter: a new line in it.
  ↑ ↓: the next row. Esc: gives up. Delete: empties it. Enter on a list or an object opens it.
- The rows: a click on a number chooses it (Shift: up to it, Cmd/Ctrl: one more). Delete deletes them,
  Cmd/Ctrl+D duplicates them, Alt+↑ ↓ moves them. Right click: the menu of a row.
- The window: Cmd/Ctrl+Enter applies. Esc closes it (when something was changed, at the second press).
```
