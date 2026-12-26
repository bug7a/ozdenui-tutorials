# LeftMenu

Icon side menu that opens on hover, or with a tap on touch screens; or a side bar that stays open (pinned). At the left or the right side of the window (side). Folders dropped on it, favorites and titles dragged into a new order, a second line under an item, a right click menu. Style packages: dark (default), light, minimal and minimalDark.

- file: `_basic/comp/left-menu.js`
- examples: `_basic/examples/left-menu.htm`, `_basic/examples/left-menu-2.htm`, `_basic/examples/left-menu-3-minimal.htm`, `_basic/examples/left-menu-4-right.htm`, `_basic/examples/left-menu-5-sections.htm`, `_basic/examples/media-view.htm`

## LeftMenu

`_basic/comp/left-menu.js` v26.12

Params:

- `key: "0"`
- `pinned: 0`: 1: always open at expandedWidth (a side bar: no hover, no collapse)
- `side: "left"`: "left" or "right": the side of its box (Only at create time)
- `compact: 0`: 1: small rows, the look of the minimal packages
- `onItemContext: null`: function (self, item, event): the right click of an item or of a title
- `onEmptyContext: null`: function (self, event): the right click of the empty part of the menu
- `onDrop: null`: function (self, paths, target, beforeItem): paths dropped inside the menu (dropPaths)
- `onReorder: null`: function (self, item, beforeItem): a reorderable item dragged to a new place (null: the end)
- `expandedWidth: 250`: Expanded width on hover
- `itemHeight: 40`: The height of a button item
- `topBarHeight: 40`: Height of top bar to account for
- `backgroundColor: "#141414"`: Menu background color
- `hoverColor: "rgba(255, 255, 255, 0.05)"`: Hover color for buttons
- `selectedColor: "#583432"`: Selected button color
- `focusColor: "#65A293"`: The ring of the item the keyboard is on
- `titleColor: "#8E342F"`
- `textColor: "rgba(255, 255, 255, 0.6)"`: Text color
- `selectedTextColor: "rgba(255, 255, 255, 0.95)"`
- `allowHtml: 0`: 1: the texts of the items are HTML (only for your own texts)
- `invertIconColor: 1`
- `iconSize: 0`: px, 0: the size of the look (24, compact 17)
- `iconOpacity: 0.6`: The icon of an item that is not hovered or selected (1: icons in full color)
- `lineColor: ""`: A line at the right side of the menu ("": none)
- `expandedShadow: ""`: The shadow of the open menu over the page ("": none). Ex: "6px 0 18px rgba(0, 0, 0, 0.08)"
- `scrollBarColor: "#FFFFFF"`: The bar of the scroll of the items (a dark one on a light menu)
- `openOnClick: "auto"`: "auto": Tap on a touch device, hover with a mouse. 1: Always tap, 0: Always hover.
- `items: []`: [{ key, type: "button", text, iconFile }, { key, type: "header", text }]
- `onItemClick: function (self, item)`: Callback when item is clicked
- `onMenuToggle: function (self, isExpanded)`: Callback when menu expands/collapses
- `styleName: "dark"`: "dark", "light" or a name added to LeftMenu.styles
- `style: {}`: WHY: the look is in the flat params above; the packages are packages of params (LeftMenu.styles)

Functions: `clearSelection()`, `clearDrop()`, `markDrop(x, y)`, `dropPaths(paths, x, y)`, `setOpenOnClick(openOnClick)`, `isTapMode()`, `addItemToTop(item)`, `addItemToBottom(item)`, `removeItem(itemKey)`, `setItems(items)`, `getSelectedItem()`, `setSelectedItem(itemKey)`, `expand()`, `collapse()`, `toggle()`

Style packages: `dark`, `light`, `minimal`, `minimalDark`

## Notes of its source

```text
LeftMenu - v26.12

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:

- The menu opens when the mouse is over it. On a touch device there is no hover, so it opens with a tap:
  the first tap opens the menu (it does not select an item, because the texts are not visible when it is closed),
  the second tap selects the item and closes the menu. A tap outside the menu also closes it.
-- openOnClick: "auto" (touch device: tap, mouse: hover), 1: always tap, 0: always hover, "direct": a tap selects at
   once and the menu stays closed (for a short menu with clear icons).
-- itemHeight: the height of a button item. A page fitted with page.fit() is zoomed: for a finger give Ex: 44 / page.zoom.
-- leftMenu.setOpenOnClick(1) changes it later.
- Style packages: "dark" (default: a dark menu with a red selection) and "light" (for a light
  page: a light menu with a line at its right side, a soft shadow while it is open over the page, the cyan of
  SmartButton in light tones, dark icons and a dark scroll bar). A package is a package of params (LeftMenu.styles):
  LeftMenu({ styleName: "light" }), LeftMenu({ styleName: "light", selectedColor: "#DCEBEC" }) (a param wins).
  Samples: _basic/examples/left-menu.htm (dark), left-menu-2.htm (light).
- minimal and minimalDark: compact rows (13 px text, 17 px icons; compact: 1). Their dark package inverts the icons as
  dark does (black icon files); an app that draws its icons in the colors of the theme gives invertIconColor: 0, and
  iconOpacity: 1 when they are colored drawings. iconSize: 16 for icons drawn for that size.
  pinned: 1 keeps the menu open at expandedWidth (a side bar, no hover). A closed compact menu shows a short line in
  the place of a title (its text would be cut by the 40 px of the icons).
- side: "right" puts the menu at the right side of its box: it opens to the left, its icons stay at the edge, the texts
  end next to them and its line is at its left side (give it an expandedShadow that falls to the left).
- Drops (paths from a list or from the system): markDrop(clientX, clientY) while they move over the page, then
  dropPaths(paths, clientX, clientY): onDrop(self, paths, target, beforeItem) when they fall inside the menu
  (target: the item under them or null; beforeItem: where they go among the reorderable items, null: at the end).
  clearDrop() when they leave. Over a reorderable item a line shows its place (the upper half: before it, the lower
  half: after it), elsewhere a ring around the items. A closed hover menu opens while the drop is over it.
- An item with reorderable: 1 can be dragged before or after another reorderable item, or to the end:
  onReorder(self, item, beforeItem). The owner applies the new order with setItems(items). The dragged row is faint, one
  line shows each place, and none shows where the item already is (a release there changes nothing). Over the first row:
  the first place; in the empty part under the rows: the last one.
- A title with reorderable: 1 is dragged with its section: before or after a whole section (beforeItem: the title it
  goes before, null: the end). An item goes also to such a title: its upper half is the end of the section over it, its
  lower half the start of its own (never into a section of items that are not reorderable).
  Sample: _basic/examples/left-menu-5-sections.htm
- onItemContext(self, item, event): the right click of an item or of a title (open a ContextMenu).
  onEmptyContext(self, event): the right click of the empty part of the menu.
- Keyboard: the menu is one stop of the Tab key (the selected item, else the first one). ArrowUp / ArrowDown, Home and
  End go from item to item (titles are passed over), Enter and Space select as a click does. A closed hover menu opens
  while the keyboard is in it. The ring: focusColor. A click of the mouse gives no focus to an item, the keys stay with
  the page as before.
- An item: { key, type: "button", text, descriptionText, iconFile, dontSelect, muted, reorderable } (descriptionText: a
  small second line, the row is taller; dontSelect: 1: a click opens it, the selection stays; muted: 1: drawn faint,
  Ex: a favorite whose folder is gone) or a title { key, type: "header", text, reorderable }. addItemToTop(item) /
  addItemToBottom(item) add one later. setItems(items) puts new items in the place of the ones of items (the bottom
  items stay; the selection and the scroll stay when their item is still there).
```
