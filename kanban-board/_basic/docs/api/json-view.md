# JsonView

A value of JSON as a tree: the answer of a server, a settings file. Keys and values in colors, the path of a row, right click to copy. A list of a million items opens at once. A text that is not JSON shows its error. Light, dark and minimal themes.

- file: `_basic/comp/json-view.js`
- needs: `_basic/comp/tree-view.js`, `_basic/comp/context-menu.js`
- examples: `_basic/examples/json-view.htm`, `_basic/examples/gallery-styled.htm`, `_basic/examples/media-view.htm`

## JsonView

`_basic/comp/json-view.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: "100%"`: A number or "100%": its rows scroll inside it. "auto": it grows with its rows.
- `value: null`: A value of JSON. null: emptyText
- `expandLevel: 1`: How many levels are open at the start. 0: only the first rows, closed.
- `pageSize: 100`: A list or an object with more items than this comes in pages.
- `emptyText: "No value"`
- `copyValueText: "Copy value"`
- `copyPathText: "Copy path"`
- `useScrollBar: 1`: basic/scroll-bar.js (when it is loaded), with a height that is not "auto". 0: the scrollbar of the browser
- `ariaLabel: "JSON"`
- `onSelect: function (self, entry)`: A row was chosen (See AN ENTRY above). (Not at create time, not with selectPath())
- `onCopy: function (self, text)`: A value or a path is on the clipboard.
- `styleName: "light"`: "light", "dark" or a name added to JsonView.styles
- `style: { box, fontFamily, kinds, tree, error, menuStyleName, menu, menuMinWidth }`: Light style package (default)

Functions: `setValue(value)`, `getValue()`, `setJsonText(text)`, `getSelectedPath()`, `getSelectedPathText()`, `getSelectedValue()`, `selectPath(path)`, `expandAll()`, `collapseAll()`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
JsonView - v26.11

UI COMPONENT
- A value of JSON as a tree: the answer of a server, a settings file, a dictionary of a program. Its keys and its values in
  colors, a branch opens with its arrow.
- NEEDS _basic/comp/tree-view.js, loaded first. _basic/comp/context-menu.js, when it is loaded, gives the right click its menu.
- A value of any size: the rows of a branch are made when it opens, and a long list comes in pages ([0 … 99], [100 … 199]),
  so a list of a million items opens at once.
- Which value is this? A click on a row gives its path (users[0].name) with onSelect. Right click, or Ctrl+C on a row: its
  value (a list or an object as JSON text) or its path goes to the clipboard.
- A text of JSON: setJsonText(). A text that is not JSON shows its error, it does not stop the page.
- Keyboard: the keys of TreeView: the arrows, Home, End, a letter jumps to a key.
- height: a number or "100%": its rows scroll inside it. "auto": it grows with its rows.
- Style packages: "light" (default), "dark", "minimal", "minimalDark". Select with styleName (JsonView.styles), or later with setTheme().

USAGE:
const view = JsonView({
    height: 400,
    value: { name: "Ada", age: 36, tags: ["a", "b"], address: { city: "İzmir" }, active: true, phone: null },
    expandLevel: 1,
    onSelect: function (self, entry) { println(entry.pathText + " " + entry.kind); },
});
view.setValue({ a: 1 });
view.setJsonText('{"a": 1}');
view.getValue();
view.getSelectedPath();                 // ["tags", 0]
view.getSelectedPathText();             // tags[0]
view.getSelectedValue();                // "a"
view.selectPath(["address", "city"]);   // opens the rows down to it
view.expandAll();
view.collapseAll();
view.setTheme("dark");

AN ENTRY (onSelect): { key, label, kind, path, pathText, value }
- kind: "object", "array", "string", "number", "boolean", "null", or "page" (a row like [0 … 99]).
- value: the value of a string, a number, a boolean or null. An object or a list: null (getSelectedValue() gives it).
```
