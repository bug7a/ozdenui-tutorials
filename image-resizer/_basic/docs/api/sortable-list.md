# SortableList

A list whose order is changed by drag and drop, the keyboard or up / down buttons, with locked rows.

- file: `_basic/comp/sortable-list.js`
- examples: `_basic/examples/sortable-list.htm`, `_basic/examples/gallery-styled.htm`

## SortableList

`_basic/comp/sortable-list.js` v26.12

Params:

- `key: "0"`
- `width: 340`
- `height: 320`: "auto": grows with the rows (no scrolling)
- `items: []`: Strings or { key, text, description, locked } (style.desc is the look of the description)
- `dragBy: "handle"`: "handle": drag by the grip at the left, "row": drag by the whole row (touch: the list then scrolls only by the scroll bar)
- `showHandle: 1`: The grip at the left. (dragBy: "row" can hide it)
- `showNumbers: 1`: Position numbers
- `showButtons: 0`: Up / down buttons
- `removable: 0`: A remove button and the Delete key
- `enabled: 1`
- `rowGap: 6`: Space between the rows
- `emptyText: "No items"`
- `useScrollBar: 1`: basic/scroll-bar.js. 0: the scrollbar of the browser.
- `ariaLabel: "Sortable list"`
- `createItemView: null`: function (item, index, self) { ... } Objects created here go into the content group of the row.
- `texts: { handle, moveUp, moveDown, remove, locked, grabb… }`
- `onChange: function (self, item, fromIndex, toIndex)`: self.getItems() for the new order
- `onRemove: function (self, item, index)`
- `onItemClick: function (self, item, index)`
- `onDragStart: function (self, item, index)`
- `onDragEnd: function (self, item, index)`: index: the new position
- `styleName: "light"`: "light" ("classic": its old name), "modern", "dark" or a name added to SortableList.styles
- `style: { box, row, rowFocus, rowDragging, rowLocked, handle, number, text, desc, button, empty, disabled, scrollBar }`: Light style package (default)

Functions: `setItems(items)`, `getItems()`, `getKeys()`, `getIndexByKey(key)`, `moveItem(fromIndex, toIndex, silent = 0)`, `moveUp(index)`, `moveDown(index)`, `addItem(item, index = -1)`, `removeItem(index, silent = 0)`, `setEnabled(enabled)`, `focusItem(index = 0)`, `refresh()`

Style packages: `light`, `modern`, `dark`, `classic`

## Notes of its source

```text
SortableList - v26.12

UI COMPONENT TEMPLATE
- A list whose order can be changed.
- Items: strings or objects { key, text, description, locked }. getItems() / getKeys() give the new order.
- Mouse and touch: drag the handle (dragBy: "handle", default) or the whole row (dragBy: "row").
  The other rows slide out of the way. Near the top / bottom edge the list scrolls by itself.
- Keyboard: ArrowUp / ArrowDown move the focus. Space or Enter grabs the row, the arrow keys move it,
  Space / Enter drops it, Escape puts it back. Alt (or Ctrl) + ArrowUp / ArrowDown moves the row at once.
  Screen readers hear the moves (aria-live). Texts are in "texts" (English by default).
- showButtons: 1 -> Up / down buttons on every row. removable: 1 -> A remove (x) button (and the Delete key).
- locked: 1 on an item -> It does not move and the other rows can not pass it (Ex: a fixed first row).
- showNumbers: 1 -> The position number (1, 2, 3...) at the left of the row.
- createItemView(item, index, self) -> Draw your own row content (instead of the text and the description).
- height: "auto" -> The list grows with its rows. Otherwise it scrolls with basic/scroll-bar.js (if it is loaded).
- onChange(self, item, fromIndex, toIndex) is NOT called when the component is created,
  by setItems() or by the silent: 1 parameter.
- Everything is drawn with code (no image files needed).
- Style packages: "light" (default; the old name "classic" works too), "modern", "dark". Select with styleName. (SortableList.styles)

USAGE:
const list = SortableList({
    width: 360,
    height: 320,
    items: ["Sales", "Stock", "Collections", "Branches"],
    onChange: function (self, item, fromIndex, toIndex) { println(self.getKeys()); },
});
list.getItems();                          // Items in the new order (the same objects / strings you gave)
list.moveItem(0, 2);                      // onChange is called
list.addItem({ key: "hr", text: "Staff", description: "Headcount by department" });
list.removeItem(1);
SortableList({ items: [{ key: "home", text: "Home", locked: 1 }, "Orders", "Reports"], showButtons: 1, removable: 1 });
SortableList({ height: "auto", dragBy: "row", showNumbers: 0, styleName: "modern" });
```
