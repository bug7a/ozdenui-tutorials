# ActionTabBar

A bottom tab bar with a big round + button for the main action of the app; a line slides under the selected tab. For a mobile app with a 600 px design (page.fit(600, 800)): on a normal page its sizes are too big.

- file: `_basic/comp/action-tab-bar.js`
- examples: `_basic/examples/action-tab-bar.htm`

## ActionTabBar

`_basic/comp/action-tab-bar.js` v26.12

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `width: 600`
- `height: 150`
- `items: []`: [{ key, text, iconFile }] (Only at create time)
- `value: null`: The key of the selected tab. null: the first tab
- `ariaLabel: "Tabs"`: The name of the tab list for a screen reader
- `actionAriaLabel: "Add"`: The name of the "+" button for a screen reader
- `onChange: function (self)`: self.value, self.previousValue, self.getIndex()
- `onAction: function (self)`: The "+" button
- `style: { bar, item, icon, label, indicator, action, focus }`

Functions: `setValue(key, silent = 0)`, `getIndex(key = box.value)`

## Notes of its source

```text
ActionTabBar - v26.12

UI COMPONENT
- A tab bar for the bottom of a mobile app, with a big round "+" button at its right end: the tabs (an icon over a
  text) change the page, the "+" runs the main action of the app (Ex: add a spending).
- The selected tab is clear (opacity 1), the others are faded. A short line under the selected tab slides to it
  (0.2 s). Only transform moves; no motion at the first view; none when the system asks for reduced motion.
- The "+" is drawn in SVG (no image file) and calls onAction. A tap on a tab selects it and calls onChange.
- KEYBOARD AND ACCESSIBILITY: the tabs are a tablist (role "tab", aria-selected) with one Tab stop (roving tabindex):
  Left / Right arrows, Home, End move between them, Enter / Space select. The "+" is a button (Tab reaches it,
  Enter / Space; its name: actionAriaLabel). A focus ring only for the keyboard.
- THE SIZES are px of a 600 px design (the page is fitted with page.fit(600, 800)): the tabs
  are 130 px wide from x 30, so three tabs fit next to the "+".
- onChange is NOT called when the component is created or when the value is set with silent: 1.
- NEEDS basic.js v26.10.23 (role, aria, tabIndex, setFocusRing).

USAGE:
const tabBar = ActionTabBar({
    bottom: 0,
    items: [
        { key: "status", text: "STATUS", iconFile: "_basic/assets/tab-bar/status.png" },
        { key: "receipts", text: "RECEIPTS", iconFile: "_basic/assets/tab-bar/transactions.png" },
        { key: "tools", text: "TOOLS", iconFile: "_basic/assets/tab-bar/settings.png" },
    ],
    value: "status",
    onChange: function (self) { openPage(self.value); },
    onAction: function (self) { openNewSpending(); },
});
tabBar.setValue("tools");        // onChange is called
tabBar.setValue("status", 1);    // silent: onChange is not called
tabBar.getIndex();               // 0: the index of the selected tab
```
