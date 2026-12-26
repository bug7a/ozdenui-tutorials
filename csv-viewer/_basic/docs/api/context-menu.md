# ContextMenu

A simple menu that opens at the mouse point, with text or icon items (SVG icons take the text color) and submenus.

- file: `_basic/comp/context-menu.js`
- examples: `_basic/examples/context-menu.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## ContextMenu

`_basic/comp/context-menu.js` v26.12

Params:

- `key: "0"`
- `items: []`: [{ text, key, iconFile, enabled, data, onClick }, "-", "Text"]
- `target: null`: An object (or a list of objects). The menu opens on it with the trigger. One object: the menu is removed with it.
- `trigger: "contextmenu"`: "contextmenu": Right click, "click": Left click
- `minWidth: 180`
- `maxWidth: 320`: Long texts are cut with "...". 0: No limit.
- `enabled: 1`
- `ariaLabel: "Menu"`
- `onClick: function (self, item, index)`: self.source: The object that opened the menu.
- `onOpen: function (self)`
- `onClose: function (self)`
- `onSideKey: function (self, direction)`: ArrowRight (1) / ArrowLeft (-1) that no submenu takes (MenuBar: the next menu)
- `parentMenu: null`: (inside) The menu of a submenu: it handles the keys and the clicks outside for it.
- `styleName: "light"`: "light" ("classic": its old name), "dark", "minimal", "minimalDark" or a name added to ContextMenu.styles
- `style: { menu, item, itemHover, confirm, disabled, icon, submenu, shortcut, separator }`: Light style package (default)

Functions: `setItems(items)`, `getItems()`, `getItemByKey(key)`, `setItemEnabled(key, enabled)`, `setItemChecked(key, checked)`, `openAt(x, y, source = null)`, `openWithEvent(event, source = null)`, `openBelow(obj)`, `close()`, `isOpen()`, `clickItem(index)`, `attachTo(obj, trigger)`, `detach(obj)`, `setEnabled(enabled)`, `closeSubmenu()`, `openBeside(rect)`, `hasActive()`, `activateFirst()`

Style packages: `light`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
ContextMenu - v26.12

UI COMPONENT TEMPLATE
- A simple menu that opens at the mouse point. (Like the right click menu of Windows, but simpler.)
- Items can be only text, or icon + text.
- If at least one item has an icon, all texts start at the same place. (Items without icon get an empty icon space.)
- If no item has an icon, texts start near the left side.
- "-" in the item list adds a separator line.
- Closes on: item click, click outside, Escape, mouse wheel outside, page resize, window blur.
- Keyboard: ArrowUp/ArrowDown to move, Enter or Space to click, Escape to close. When it closes, the focus goes back
  to the object that had it before (a button the menu was opened from).
- The menu is made on the page (over everything), not in the group where ContextMenu() is called. A menu with one
  target is removed with it; a menu of a list, of attachTo() or of openAt() is removed by the page (or obj.own(menu)).
- Submenus: an item with items: [...] has a › at its end. Its menu opens at its side on
  hover, a click, Enter or ArrowRight (at the left when there is no room). ArrowLeft or Escape closes only the
  submenu. A click on an item of a submenu closes every menu and calls onClick(self, item, index) of the menu
  (self: the menu of the click, item: the item of the submenu). Submenus can have submenus.
- For a menu of a program (MenuBar uses them): an item with shortcut has a soft text at its end (only
  a text: the page runs it, or MenuBar), an item with checked (0 / 1) has a check mark in the icon place
  (setItemChecked), and openBelow(obj) opens the menu under an object (over it when there is no room).
- An item that needs two clicks: confirmText ("Close 10 tabs?"). The first click only asks: the menu stays, the item shows
  this text in the color of a warning (style.confirm). The second click is the click. A double-click counts as one, and
  leaving the item or closing the menu takes the question back. For an action that is easy to press by mistake.
- Style packages: "light" (default; the old name "classic" works too), "dark", "minimal", "minimalDark". Select with styleName. (ContextMenu.styles)

ITEM: { text, key, iconFile, icon, items, shortcut, checked, confirmText, enabled, data, onClick }
- A string is also accepted: "Copy" -> { text: "Copy" }
- "-" or { type: "separator" }: Separator line
- icon: an SVG text ("<svg ...>", your own code, not a user text). Drawn with the color of the text of the item
  (use stroke="currentColor" or fill="currentColor"), so one icon works in every style (dark too). Its size: style.icon.
- iconFile: an image file (its colors are its own).
- items: the items of its submenu (the item itself is not clicked).
- shortcut: a soft text at the end of the row ("Ctrl+S").
- checked: 0 or 1: the item is a choice that can be on: a check mark when 1 (its place stays empty when 0). Over an icon.
- confirmText: the question of an item that needs a second click ("": none). The menu is wide enough for it from the start.
- enabled: 0 -> Shown, but can not be clicked.
- onClick: function (self, item, index) {} -> Optional, only for this item.

USAGE:
const menu = ContextMenu({ items: ["Open", "-", { text: "Delete", key: "delete", iconFile: "delete.png" }] });
const menu2 = ContextMenu({ items: [{ text: "Copy to", icon: "<svg ...>", items: [{ text: "My colors", key: "mine" }] }] });
menu.attachTo(myBox);                 // Right click on myBox opens the menu.
menu.attachTo(myButton, "click");     // Left click on myButton opens the menu.
menu.openAt(event.clientX, event.clientY);
menu.openBelow(myButton);             // Under the object, at its left edge.
menu.setItemChecked("wrap", 1);
const menu3 = ContextMenu({ items: [{ text: "Close all", confirmText: "Close 10 tabs?", onClick: closeAll }] }); // two clicks
```
