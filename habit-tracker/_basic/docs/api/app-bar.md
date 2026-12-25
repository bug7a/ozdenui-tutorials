# AppBar

The top bar of a tab page of a mobile app: a title in the middle or at the left, a back and a menu button. For a mobile app with a 600 px design (page.fit(600, 800)): on a normal page its sizes are too big.

- file: `_basic/comp/app-bar.js`
- needs: `_basic/comp/smart-button.js`
- examples: `_basic/examples/app-bar.htm`

## AppBar

`_basic/comp/app-bar.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`: The bar stands at the top of its container (a page)
- `top: 0`
- `width: "100%"`
- `height: 105`
- `color: "white"`: The background of the bar
- `titleText: ""`
- `titleAlign: "center"`: "center" or "left" (set later with setTitleAlign)
- `line: 0`: 1: a soft line at the bottom (setLine)
- `showBack: 0`: 1: the back button at the left (setBackVisible)
- `showMenu: 1`: 1: the menu button at the right (setMenuVisible)
- `backIconFile: ""`: "": a back arrow drawn in SVG (Ex: "assets/icons/back.svg")
- `menuIconFile: ""`: "": three dots drawn in SVG
- `iconColor: Black(0.8)`: The color of the drawn icons (a file keeps its own colors)
- `backAriaLabel: "Back"`: What a screen reader says for the buttons
- `menuAriaLabel: "Menu"`
- `onBack: function (self)`
- `onMenu: function (self)`
- `style: { layout, title, button, line }`

Functions: `setTitleText(text)`, `setTitleAlign(align)`, `setLine(value)`, `setBackVisible(value)`, `setMenuVisible(value)`

## Notes of its source

```text
AppBar - v26.11

THE TOP BAR OF A TAB PAGE of a mobile app.
- The sizes are px of a 600 px design: the page is fitted with page.fit(600, 800), like the mobile template
  (04-templates/mobile-app-template/classic).
- A white bar, 105 px high. The title (28 px, bold) in the middle (titleAlign "center") or at the left ("left");
  a long title ends with "...". In the middle it keeps the same room at both sides, so it stays in the middle of
  the bar when only one button is shown.
- A back button at the left (showBack: 1) and a menu button at the right (showMenu: 1): 40 x 40, 20 px from the
  sides. The buttons and the title stand 24 px from the bottom of the bar.
- The buttons are SmartButtons (styleName "ozden4": a gray square under the mouse), with only an icon and an
  aria label: the keyboard and the screen readers work as with every SmartButton.
- The icons are drawn in SVG in iconColor (a back arrow with a shaft, three dots), or your own files
  (backIconFile, menuIconFile: a file keeps its own colors).
- line: 1 -> a 2 px soft line at the bottom. Its place is always there (a clear line when it is off), so the title
  and the buttons do not move when it changes.
- NEEDS: _basic/comp/smart-button.js, loaded before the bar is created.

USAGE:
const bar = AppBar({ titleText: "Settings", titleAlign: "left", line: 1, onMenu: function (self) { menu.open(); } });
AppBar({ titleText: "Details", showBack: 1, onBack: function (self) { App.goBack(); } });
AppBar({ titleText: "Green", color: "#5ABB9F", iconColor: "white", style: { title: { textColor: "white" } } });
bar.setTitleText("Tasks");
bar.setTitleAlign("center");
bar.setLine(0);
bar.setBackVisible(1);
bar.setMenuVisible(0);
```
