# LightButton

A light button for the things that are many: a button in every card or row of a long list. It looks like SmartButton and takes its tones (white, cyan, orange... and the dark ones), but it is only a group with an icon and a label: its hover, its press and its keyboard ring are one CSS rule for the page, and a look is made once and shared. 150 are made in about 8 ms (150 SmartButtons: 13.5 ms). Style packages: light, dark, ozden and ozdenDark (with a line at the bottom), minimal and minimalDark (28 px, for the rows of a data app). A single button stays a SmartButton.

- file: `_basic/comp/light-button.js`
- examples: `_basic/examples/light-button.htm`, `_basic/examples/minimal-themes.htm`

## LightButton

`_basic/comp/light-button.js` v26.12

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `width: "auto"`
- `height: 44`: not given: the height of the package (minimal: 28)
- `labelText: ""`
- `iconFile: ""`
- `tone: ""`: "white", "cyan", "orange", "yellow", "green", "blue", "cyanDark"..., "ink" / "inkDark" (minimal). "": the gray of the package
- `ariaLabel: ""`: "": the labelText (an icon button needs it)
- `enabled: 1`
- `animated: 1`: 1: pressed it goes in a little
- `onClick: function (self)`
- `styleName: "light"`: "light", "dark", "ozden", "ozdenDark", "minimal", "minimalDark", "minimalDanger", "minimalDangerDark" or a name added to LightButton.styles
- `style: {}`: Your own keys over the look (LightButton.styles.light lists them)

Functions: `setLabelText(text)`, `setIconFile(file)`, `setTone(tone)`, `setEnabled(value)`, `setAnimated(value)`

Style packages: `light`, `dark`, `ozden`, `ozdenDark`, `minimal`, `minimalDark`, `minimalDanger`, `minimalDangerDark`

## Notes of its source

```text
LightButton - v26.12

A LIGHT BUTTON for the things that are many: a button in every card or row of a long list (the parts of a hundred
recipes, the tags of a hundred products). It looks like SmartButton (_basic/comp/smart-button.js: the gray surface, the edge,
the same tones), but it is only a group with an icon and a label:
- Its look under the mouse, its press and its keyboard ring are one CSS rule for all the light buttons of the page
  (the colors of a button are CSS variables on it), so it listens only to its click and its keys.
- A look (styleName + tone) is made once and shared by every button that uses it: nothing is copied for each one
  (the same style object, a constant of the page, is shared too).
- 150 of them were made in 8 ms, 150 SmartButtons in 13.5 ms (the item atlas of Rust & Riddle); 3 elements and 2
  listeners each, against 4 and 7.
- WHEN: a button repeated many times. A single button (Save, a toolbar, a dialog) stays a SmartButton: it has the
  templates, the waiting clock, the two-click ask and the ripple.

- Style packages: "light" (default) and "dark": the light and dark of SmartButton (its ozden2 / ozden2Dark); "ozden"
  and "ozdenDark": the same with a line at the bottom (the default look of SmartButton); "minimal" and
  "minimalDark" (the minimal theme: 28 px high, a 13 px text, a 14 px icon, only a line that gets darker under the
  mouse), "minimalDanger" and "minimalDangerDark" (a delete in it: give it an icon drawn in the danger color). Select
  with styleName. The packages of MinimalAccent and MinimalThemes work too.
- tone: "white", "cyan" (the main action), "orange" (a delete), "yellow", "green", "blue"; on a dark page "cyanDark",
  "orangeDark", "yellowDark", "greenDark", "blueDark"; the main action of the minimal packages: "ink", "inkDark". "":
  the gray of the package. The colors of SmartButton.tones.
- style: your own keys over the look (the keys of LightButton.styles.light: color, hoverColor, textColor, edgeColor,
  hoverEdgeColor, bottomLine, round, fontSize, fontFamily, iconSize, iconOpacity, iconFilter, gap, padding,
  pressBrightness, pressScale, ringColor). Ex: style: { fontSize: 15, iconSize: 30, padding: 10 }
- labelText "": an icon button (a square); give it an ariaLabel.
- animated: 1 (default): pressed it goes in a little (0.15 s; not with prefers-reduced-motion). The color under the
  mouse changes with animated: 0 too.
- enabled: 0: no click, no keys, a faded look (setEnabled).
- Keyboard: it is in the Tab order; Enter and Space press it; the ring shows only for the keyboard (:focus-visible).

USAGE:
LightButton({ labelText: "Cable", iconFile: "assets/cable.png", onClick: function (self) { openItem(self.key); } });
LightButton({ labelText: "Lamp", tone: "cyan", key: "lamp", style: { fontSize: 15, iconSize: 30 } });
LightButton({ labelText: "", iconFile: "assets/plus.svg", ariaLabel: "Add", styleName: "dark" });
LightButton({ labelText: "Edit", styleName: "minimal", key: "7" }); // in every row of a data app
button.setLabelText("2 × Cable");
button.setTone("green");
button.setEnabled(0);
```
