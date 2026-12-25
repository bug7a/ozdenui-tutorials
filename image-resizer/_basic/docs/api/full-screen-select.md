# FullScreenSelect

A select field whose list opens on the whole screen, with a search box: for phones and long lists. The new version of UISelectText.

- file: `_basic/comp/full-screen-select.js`
- needs: `_basic/comp/search-input.js`
- examples: `_basic/examples/full-screen-select.htm`

## FullScreenSelect

`_basic/comp/full-screen-select.js` v26.12

Params:

- `width: 200`
- `height: 50`
- `items: []`: [{ key, text }] or ["Text"] (the text is its key)
- `selectedKey: null`: null: the first item
- `placeholder: "Search"`
- `emptyText: "No results"`
- `autoWidth: 0`: 1: the field is as wide as the text of the selected item
- `showSearch: 1`: 0: no search box (a short list)
- `arrowIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`
- `closeIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`
- `searchIconFile: ""`: The icons of the search box. "": the files of SearchInput (or of its style package)
- `clearIconFile: ""`
- `ariaLabel: ""`: "": the text of the selected item is read
- `onChange: function (self)`: self.selectedKey changed (not at create time, not with silent: 1)
- `onOpen: function (self)`
- `onClose: function (self)`
- `styleName: "light"`: "light" ("classic": its old name), "dark" or a name added to FullScreenSelect.styles
- `style: { box, focus, label, arrow, panel, search, searchStyleName, closeButton, list, item, itemHover, itemFocus, itemSelected, empty, scrollBar }`: Light style package (default)

Functions: `setSelectedKey(key, silent = 0)`, `setSelectedIndex(index, silent = 0)`, `getSelectedIndex()`, `getSelectedItem()`, `setItems(items)`, `open()`, `close()`

Style packages: `light`, `dark`, `classic`

## Notes of its source

```text
Full Screen Select - v26.12

A select field that opens its list on the whole screen: a search box at the top, a close button, the items under it
(a phone app, a long list).
- The field: the text of the selected item, two small arrows at the right side. A click (or Enter, Space, the down
  arrow) opens the list. autoWidth: 1 -> the field is as wide as its text.
- The list: it comes in from below with a fade. The search box (_basic/comp/search-input.js SearchInput, load it
  first; without it there is no search box) shows only the items with the typed text (Turkish letters are found
  without their marks); Enter selects the first one. The selected item has a soft yellow color.
  searchIconFile / clearIconFile: the icons of the search box ("": the default files of SearchInput, which are
  found from a page one folder under the repository: a page in another place gives its own paths).
- Keyboard in the list: Escape closes, the arrow keys move over the items, Enter selects. The focus goes back to
  the field when the list closes.
- Only one list is open at a time (FullScreenSelect.openedSelect). The list is made on page when it first opens,
  hidden when it closes and removed with the field (box.own); setItems() makes it again at the next open.
- Motion: the list comes in from below with a fade in 0.2 s (transform and opacity) and goes out at once
; no motion when the system asks for reduced motion.
- Style packages: "light" (default; the old name "classic" works too), "dark". (FullScreenSelect.styles)

USAGE:
const fruits = FullScreenSelect({
    width: 320,
    items: [{ key: "banana", text: "Banana" }, { key: "peach", text: "Peach" }, "Kiwi"],
    selectedKey: "banana",
    onChange: function (self) { println(self.selectedKey); },
});
fruits.setSelectedKey("peach");      // onChange runs (silent: fruits.setSelectedKey("peach", 1))
fruits.setItems(otherItems);
fruits.getSelectedItem();            // { key, text } or null
fruits.open(); fruits.close();
FullScreenSelect({ styleName: "dark", ... });
```
