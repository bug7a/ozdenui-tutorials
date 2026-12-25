# ItemList

A list of items with an icon, a title and a description (or your own rows): vertical, horizontal or grid, single or multiple selection, section titles, search and keyboard; a picture gallery; a pressed flash and animated add / remove.

- file: `_basic/comp/item-list.js`
- uses when loaded: `_basic/comp/search-input.js` (showSearch: 1)
- examples: `_basic/examples/item-list.htm`, `_basic/examples/item-list-2.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## ItemList

`_basic/comp/item-list.js` v26.12

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `width: 600`
- `height: 400`: "auto": grows with the rows (no scrolling)
- `items: []`: Strings or { key, text, description, iconFile, searchText, enabled }. A title row: { type: "section", text: "VIEWS" }
- `layout: "vertical"`: "vertical", "horizontal", "grid"
- `selection: "single"`: "single", "multiple", "none"
- `selectedKeys: []`: The keys selected at create time
- `scrollToSelected: 1`: 1: the list scrolls to the selected item at create time and after setSelected() / select()
- `createItemView: null`: function (item, row, self) { ... } Objects created here go into the row (instead of the icon and texts). Not called for a section.
- `createSectionView: null`: function (item, row, self) { ... } Your own section row (instead of its title)
- `animated: 0`: 1: addItem / removeItem move the rows (a new row fades in, a removed one fades out). setAnimated(0/1)
- `showSearch: 0`: 1: a search box over the list (_basic/comp/search-input.js SearchInput must be loaded)
- `searchParams: {}`: More params of the SearchInput. Ex: { placeholder: "Ara", searchIconFile: "_basic/comp/search-input/search.svg" }
- `itemFilter: null`: function (item) { return true; } Only the items it accepts are shown (with the search). setItemFilter()
- `emptyText: "No items"`
- `noResultText: "No results"`
- `enabled: 1`
- `useScrollBar: 1`: basic/scroll-bar.js. 0: the scrollbar of the browser.
- `ariaLabel: "List"`
- `onItemClick: function (self, item, index, event)`
- `onChange: function (self, selectedItems)`: Not at create time, not by setItems(), not with silent: 1
- `styleName: "ozden"`: "ozden", "ozdenDark", "light", "dark", "gallery", "galleryDark", "minimal", "minimalDark" or a name added to ItemList.styles
- `style: { box, list, row, tile, section, hover, pressed, selected, disabled, focus, icon, title, desc, check, empty, search, scrollBar }`: The ozden style package (default)

Functions: `setItems(items)`, `getItems()`, `getItem(key)`, `getRow(key)`, `addItem(item, index = -1)`, `removeItem(key, silent = 0)`, `updateItem(key, changes = {})`, `getSelectedKeys()`, `getSelected()`, `setSelected(keys, silent = 0)`, `select(key, silent = 0)`, `unselect(key, silent = 0)`, `clearSelection(silent = 0)`, `search(text)`, `setItemFilter(fn)`, `setLayout(layout)`, `setSelection(selection)`, `setEnabled(enabled)`, `setAnimated(value)`, `scrollToItem(key)`, `focusItem(key)`, `forEach(func)`, `refresh()`, `setActiveKey(key)`

Style packages: `ozden`, `classic`, `ozdenDark`, `light`, `dark`, `gallery`, `galleryDark`, `minimal`, `minimalDark`

## Notes of its source

```text
ItemList - v26.12

UI COMPONENT TEMPLATE
- NEW PROJECTS: use styleName "ozden" on a light page (the default: rows that are white with a thin line above
  and under them under the mouse; its search box the ozden SearchInput in white) and "ozdenDark" on a dark page (_basic/examples/item-list.htm), unless the user asks for
  another look.
- A list of items: an icon, a title and a description on every row, or your own row (createItemView).
- Layouts: "vertical" (a list), "horizontal" (one row of tiles: categories, cards) and "grid" (tiles that
  wrap: files, icons, pictures). setLayout() changes it later. style.tile.fitRow: 1: the tiles of a grid share the
  whole row (as many as fit at tile.width, then wider), so no empty end is left before the scroll bar.
- Selection: "single", "multiple" or "none". The selected keys: getSelectedKeys(), the items: getSelected().
  style.selected.canSelectAgain: 0 (ozden, ozdenDark; light and dark: 1): in a single list the selected row can not
  be chosen again: a click, Enter or Space does nothing (no onItemClick), no look under the mouse, no hand cursor.
  The keys can still go to it (its focus ring; a screen reader reads it as selected).
  onChange(self, selectedItems) is NOT called at create time, by setItems() or with silent: 1.
- Search box: showSearch: 1 puts a SearchInput (_basic/comp/search-input.js, load it first) over the list;
  its look is style.search, more params in searchParams (Ex: the icon paths for your page). box.searchInput.
- Search: search(text) shows only the matching items (text, description and searchText; Turkish letters are
  matched without their marks: "isik" finds "Işık"). It returns the count of the shown items.
- A filter of the page (a scope, a tab, a status): setItemFilter(fn) shows only the items fn(item) accepts, together
  with search(text). Both hide the rows that do not match and show them again: no row is made again (setItems()
  makes all of them), so a search and a filter stay fast. It returns the count of the shown items. null: no filter.
- Keyboard (a listbox): the arrow keys move the focus (Up / Down in a list, Left / Right in a row, all four in a
  grid), Home / End, PageUp / PageDown (a page of rows), letters (type-ahead: the next item whose text starts with
  them). Enter or Space is a click (onItemClick and the selection). Only one row is in the Tab order: the focused
  one, or the first selected one, or the first one. multiple: Shift + a move, Shift + Space and Shift + click select
  the rows from the last clicked one; Ctrl / Cmd + A selects all the shown items (again: none). With a search box:
  the arrow down goes from it into the list, the arrow up from the first line back to it, Escape clears it.
- A combobox whose keyboard stays in its field (SelectBox) shows its active row with setActiveKey(key): the look of
  the mouse (style.hover), also on a selected row, and only on that row. null: none.
- Items: strings or objects { key, text, description, iconFile, searchText, enabled }. Any other keys stay on the
  item for your createItemView. An item without a key gets its index as its key. style.title and style.desc are the
  look of its text and its description.
- Sections: an item { type: "section", text: "VIEWS" } is a title row between the items (style.section). It is
  never selected, focused, hovered or clicked, the arrow keys skip it, and getSelected(), search() and the empty
  text count only the items. It is shown while at least one item under it (until the next section) is shown: in
  a search, only the sections with a match (a section without items is hidden too).
  ItemList draws it, also with createItemView: createItemView gets only the items (a function written for your
  items does not break on a title). Your own section row: createSectionView(item, row, self).
  getItems() and forEach() give the sections too (item.type === "section").
- Tiles under the mouse and pressed: style.tile.hoverIconScale (Ex: 1.08) and pressedIconScale (Ex: 0.92) change the
  size of the icon, with tile.iconMotion (1: no change, the default).
- Pressed: style.pressed.color (null: none). A click, Enter or Space paints the row in this color at once, then
  the row fades back to its look with the row motion (style.row.motion).
- animated: 1 -> addItem() and removeItem() move the other rows to their new places (FLIP: transform), a new row
  fades in from a little higher, a removed row fades out and then leaves (its data and the counts change at once).
  Nothing moves at create time, with setItems() or with a search. Off when the system asks for reduced motion.
  setAnimated(0/1).
- height: "auto" -> The list grows with its rows (no scrolling). Otherwise it scrolls with basic/scroll-bar.js
  (if it is loaded).
- Style packages: "ozden" (default; the name "classic" still works), "ozdenDark" (the same on a dark page), "gallery" and
  "galleryDark" (pictures: layout "grid", a big photo on every tile with its title under it),
  "light" and "dark" (the light and dark look of the kit: a white box with one thin line, flat 56 px rows, the
  selected one in a tint of the accent with a full mark: _designs/item-list.htm), "minimal" and "minimalDark"
  (lines, 28 px rows: _designs/minimal-theme.htm).
  Select with styleName. (ItemList.styles)

USAGE:
const list = ItemList({
    width: 360,
    height: 400,
    items: [
        { key: "broccoli", text: "Broccoli", description: "Vegetable", iconFile: "assets/fruids/brokoli.png" },
        { key: "strawberry", text: "Strawberry", description: "Fruit", iconFile: "assets/fruids/cilek.png" },
    ],
    onChange: function (self, selectedItems) { println(self.getSelectedKeys()); },
});
list.search("fruit");                       // 1 (the count of the shown items)
list.setItemFilter(function (item) { return item.description === "Fruit"; }); // with the search; null: all
list.setSelected(["broccoli"], 1);          // silent: onChange is not called
list.addItem({ key: "tomato", text: "Tomato", description: "Vegetable" });
list.updateItem("tomato", { description: "Fruit, really" });
list.setLayout("grid");
ItemList({ selection: "multiple", styleName: "light" });
ItemList({ layout: "horizontal", height: 200, styleName: "dark" });
ItemList({ showSearch: 1, searchParams: { placeholder: "Ara" } });
ItemList({
    style: { row: { height: "auto" } },
    createItemView: function (item, row, self) {     // Objects created here go into the row.
        Label({ plainText: item.text, fontSize: 18 });
    },
});
ItemList({ items: [{ type: "section", text: "FRUITS" }, "Apple", "Banana", { type: "section", text: "VEGETABLES" }, "Carrot"] });
ItemList({ style: { hover: {} } }); // No look under the mouse
ItemList({ selection: "none", style: { pressed: { color: Black(0.2) }, row: { motion: "background-color 0.3s" } } });
const animatedList = ItemList({ animated: 1, items: ["A", "B", "C"] });
animatedList.removeItem("0");               // "A" fades out, then "B" and "C" move up
```
