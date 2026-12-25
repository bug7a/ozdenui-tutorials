# MenuBar

The row of menus at the top of a window: File, Edit, View. Shortcuts, check marks, submenus and the arrow keys. Light and dark themes.

- file: `_basic/comp/menu-bar.js`
- needs: `_basic/comp/context-menu.js`
- examples: `_basic/examples/menu-bar.htm`, `_basic/examples/menu-bar-2.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## MenuBar

`_basic/comp/menu-bar.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: 34`
- `menus: []`: [{ text, key, enabled, items, onClick }]
- `enabled: 1`
- `ariaLabel: "Menu bar"`
- `onClick: function (self, item, menu)`: An item (with a click, the keyboard or its shortcut)
- `onMenuOpen: function (self, menu)`
- `onMenuClose: function (self, menu)`
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to MenuBar.styles
- `style: { box, layout, title, titleHover, titleOpen, disabled, focus, menuStyleName, menu, menuMinWidth }`: Light style package (default)

Functions: `setMenus(menus)`, `closeMenu()`, `setItemEnabled(key, value)`, `setItemChecked(key, value)`, `setEnabled(value)`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
MenuBar - v26.11

UI COMPONENT
- The row of menus at the top of a window of a program: File, Edit, View, Help.
- Its menus are ContextMenus (_basic/comp/context-menu.js: load it first), so an item can have an icon, a check mark, a
  submenu, a shortcut, and can be disabled.
- A click opens a menu, a second click closes it. While a menu is open, the mouse on another title opens that one.
- Keyboard: Tab comes to the bar; ArrowLeft / ArrowRight go between the titles (also while a menu is open);
  ArrowDown, Enter or Space open a menu; ArrowUp / ArrowDown go between its items; ArrowRight opens a submenu;
  Escape closes.
- A shortcut is shown in its item and it runs the item: "Ctrl+S", "Ctrl+Shift+N", "F5". Ctrl is also Cmd on a Mac, and
  the Mac shows it as ⌘S. It does not run under a dialog, nor for a disabled item, and a held key runs it once. In a
  text field only the shortcuts with Ctrl run, and Ctrl+C, V, X, A, Z, Y stay with the field. With a selected text
  on the page Ctrl+C copies it.
- An item can remove the bar in its onClick (a page that draws its window again).
- Too many titles for a narrow window: the row scrolls sideways.
- Style packages: "light" (default), "dark", "minimal", "minimalDark" (a package of params: its height too; setTheme()
  changes only the colors and the shapes). Select with styleName (MenuBar.styles), or later with setTheme().

MENU: { text, key, enabled, items, onClick }
- items: its items (below). A menu without items is a title that only runs its onClick.
ITEM: { text, key, icon, iconFile, shortcut, checked, enabled, items, data, onClick }
- A string is also accepted: "Copy" -> { text: "Copy" }. "-": a separator line. (As in ContextMenu)
- onClick: function (self, item, menu) {}: self is the MenuBar. The onClick of the MenuBar is called too.

USAGE:
const bar = MenuBar({
    menus: [
        { text: "File", key: "file", items: [
            { text: "Open", key: "open", shortcut: "Ctrl+O" },
            { text: "Save", key: "save", shortcut: "Ctrl+S" },
            { text: "Open recent", items: ["a.txt", "b.txt"] },
            "-",
            { text: "Quit", key: "quit", enabled: 0 },
        ] },
        { text: "View", key: "view", items: [
            { text: "Word wrap", key: "wrap", checked: 1 },
        ] },
    ],
    onClick: function (self, item, menu) { println(menu.text + " > " + item.text); },
});
bar.setItemEnabled("quit", 1);
bar.setItemChecked("wrap", 0);
bar.setMenus([...]);
bar.closeMenu();
bar.setTheme("dark");            // the check marks and the disabled items stay
MenuBar({ styleName: "dark" });
```
