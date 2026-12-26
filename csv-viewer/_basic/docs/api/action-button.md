# ActionButton

Round floating action button in the corner of the screen; it opens a menu of actions. The new version of UIActionButton.

- file: `_basic/comp/action-button.js`
- examples: `_basic/examples/action-button.htm`

## ActionButton

`_basic/comp/action-button.js` v26.12

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: "100%"`
- `items: []`: [{ key, text }] or ["text"]
- `iconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`: a plus (a page can give its own picture)
- `openIconFile: ""`: "": iconFile. The icon while the menu is open.
- `iconSize: 30`
- `iconRotate: 0`: deg
- `openIconRotate: 45`: deg: the + turns into ×
- `rightSpace: 40`: The button from the right side of the container
- `bottomSpace: 40`: The button from the bottom of the container
- `menuWidth: 280`
- `menuGap: 20`: Between the menu and the button
- `animated: 0`: 1: small hover / press / open motions (_basic/docs/basic-js-animated-rules.md). (box.setAnimated(0/1))
- `onAction: function (self, key)`: An action was chosen (no items: key is "", one item: its key)
- `onMenuToggle: function (self)`: The menu opened / closed: self.menuOpened
- `styleName: "classic"`: "classic", "ozden" or a name added to ActionButton.styles
- `style: { button, menu, item, cover, focus }`: Classic style package (default)

Functions: `openMenu()`, `closeMenu()`, `toggleMenu()`, `press()`, `setItems(items)`, `setAnimated(value)`, `setButtonColor(color)`

Style packages: `classic`, `ozden`

## Notes of its source

```text
ActionButton - v26.12

UI COMPONENT
- A floating action button at the bottom right of its container (the page): a round button with a + icon.
  A click opens the menu of actions at its left side; a click on an action, on the button again, outside the
  menu or Escape closes it. With fewer than 2 actions the button runs onAction at once (no menu).
- The component covers its container (100% x 100%) but lets the mouse through: only the button, the open menu
  and its cover (to close it) catch clicks.
- Style packages: "classic" (default), "ozden" (an ink button with a white icon, a
  white menu with a shadow, animated: 1). Select with styleName. (ActionButton.styles)
- style.focus.ringColor: the ring of the keyboard focus on the button (a click does not show it). "": the ring of the
  browser.
- animated: 1 (_basic/docs/basic-js-animated-rules.md): the button grows a little with a soft shadow under the mouse
  and gets smaller when pressed, the menu grows out of the button and closes faster, its actions come in one
  after the other and get a soft tint under the mouse. Only transform, opacity and box-shadow change; nothing at
  the first view; off when the system asks for reduced motion. (box.setAnimated(0 / 1)) The turn of the icon ends
  with a small spring (the rules: a toggle icon).

USAGE:
const fab = ActionButton({
    items: [
        { key: "photo", text: "Take a Photo" },
        { key: "gallery", text: "Add from Gallery" },
        "Add from URL", // a text: its key is the text
    ],
    onAction: function (self, key) { println("Action: " + key); },
});
fab.setItems([...]);
fab.openMenu(); fab.closeMenu(); fab.toggleMenu();
fab.setButtonColor("#8BC34A");
fab.setAnimated(1);
ActionButton({ animated: 1, items: [...] }); // small, smooth motions
ActionButton({ onAction: function () { addNewNote(); } }); // no items: a direct button
ActionButton({ style: { button: { color: "#8BC34A" } } }); // Change only some keys of the style.
```
