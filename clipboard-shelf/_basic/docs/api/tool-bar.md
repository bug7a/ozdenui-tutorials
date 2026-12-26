# ToolBar

The row of small buttons of a window, under its menus: icons with a hint, lines between the groups, buttons that stay pressed, a button that opens a menu. What does not fit goes into a "..." menu. Shortcuts and the arrow keys. Light and dark themes.

- file: `_basic/comp/tool-bar.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/context-menu.js`, `_basic/comp/menu-bar.js`
- examples: `_basic/examples/tool-bar.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## ToolBar

`_basic/comp/tool-bar.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: 42`
- `shrink: 0`: WHY: In a full group its row must not get thinner: its height is its buttons.
- `items: []`: [ITEM] (See AN ITEM above)
- `enabled: 1`
- `ariaLabel: "Tool bar"`
- `moreText: "More"`: The name of the "..." button
- `onClick: function (self, item)`: An item (with a click, the keyboard, its shortcut or clickItem())
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to ToolBar.styles
- `style: { box, layout, button, buttonHover, buttonOn, separator, bubble, disabled, focus, menuStyleName, menu, menuMinWidth }`: Light style package (default)

Functions: `setItems(items)`, `setItemEnabled(key, value)`, `setItemChecked(key, value)`, `setItemText(key, text)`, `setItemHint(key, text)`, `isItemChecked(key)`, `getCheckedKeys()`, `clickItem(key)`, `closeMenu()`, `setEnabled(value)`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
ToolBar - v26.11

UI COMPONENT
- The row of small buttons of a window, under its menus: icons with a hint, lines between the groups of buttons, buttons
  that stay pressed (bold, a view), a button that opens a menu.
- NEEDS _basic/comp/context-menu.js (its menus) and _basic/comp/menu-bar.js (its shortcuts), loaded first. _basic/comp/tooltip.js, when it is
  loaded, draws the hints (else: the title of the browser).
- Too many buttons for the window: the last ones go into a "..." menu at the end, and come back when there is room.
- A shortcut runs its item and is written in its hint: "Ctrl+S" (Ctrl is also Cmd on a Mac; the rules are the ones of MenuBar).
  The same shortcut in a ToolBar and a MenuBar runs only one of them.
- Keyboard: Tab comes to the bar (one stop); ArrowLeft, ArrowRight, Home and End go between the buttons; Enter or Space press
  a button; ArrowDown opens its menu.
- Style packages: "light" (default), "dark", "minimal", "minimalDark" (a package of params: its height too; setTheme()
  changes only the colors and the shapes). Select with styleName (ToolBar.styles), or later with setTheme().

AN ITEM: { key, text, icon, iconFile, hint, shortcut, toggle, group, checked, enabled, items, data, onClick }
- "-" or { type: "separator" }: a line between the buttons. " " or { type: "space" }: the next items stand at the right end.
- A text is also accepted: "Save" -> { text: "Save" }.
- text: plain text next to its icon (never read as HTML). No text: an icon button.
- icon: a name of ToolBar.ICONS ("save", "undo", "bold"...), or an SVG text (your own code, not a user text) that uses
  stroke="currentColor". iconFile: an image file.
- hint: its bubble, and its name for a screen reader. A button with a text needs none.
- toggle: 1: it stays pressed and a click changes it: read item.checked. group: "align": one button of the group stays pressed.
  checked alone: it is pressed only when the page says so (setItemChecked()).
- items: it opens a menu: the items of a ContextMenu, each with its own onClick.
- onClick: function (self, item) {}. The onClick of the ToolBar is called too.

USAGE:
const bar = ToolBar({
    items: [
        { key: "new", icon: "new", hint: "New", onClick: function (self, item) { println("New"); } },
        { key: "save", icon: "save", hint: "Save", shortcut: "Ctrl+S" },
        "-",
        { key: "bold", icon: "bold", hint: "Bold", toggle: 1 },
        { key: "left", icon: "alignLeft", hint: "Left", group: "align", checked: 1 },
        { key: "right", icon: "alignRight", hint: "Right", group: "align" },
        "-",
        { key: "insert", text: "Insert", items: ["A picture", "A table"] },
        " ",
        { key: "run", icon: "play", text: "Run", shortcut: "F9" },
    ],
    onClick: function (self, item) { println(item.key); },
});
bar.setItemEnabled("save", 0);
bar.setItemChecked("bold", 1);       // onClick is not called
bar.isItemChecked("bold");           // true
bar.getCheckedKeys();                // ["bold", "left"]
bar.clickItem("run");                // as a click
bar.setItems([...]);
bar.setTheme("dark");
```
