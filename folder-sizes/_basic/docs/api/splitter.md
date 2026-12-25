# Splitter

Two areas with a line between them: a drag changes their sizes, side by side or one under the other. Keyboard, limits, sizes that follow the window. Light and dark themes.

- file: `_basic/comp/splitter.js`
- examples: `_basic/examples/splitter.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## Splitter

`_basic/comp/splitter.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: "100%"`
- `direction: "horizontal"`: "horizontal": side by side, "vertical": one under the other
- `firstSize: "30%"`: px or a part of the box
- `secondSize: null`: px or a part of the box: the second area keeps its size (firstSize is not used)
- `minFirst: 60`: px
- `minSecond: 60`: px
- `keyStep: 16`: px: an arrow key moves the line this much
- `ariaLabel: "Change the sizes of the areas"`
- `onChange: function (self)`: The line moves. (Not at create time, not with silent: 1)
- `onChangeEnd: function (self)`: The line is let go.
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to Splitter.styles
- `style: { line, grip, lineHover, lineFocus, focus }`: Light style package (default)

Functions: `setFirstSize(size, silent = 0)`, `getFirstSize()`, `setAreaVisible(areaName, value)`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
Splitter - v26.11

UI COMPONENT
- Two areas with a line between them: a drag of the line changes their sizes (a list of files and the content).
- direction: "horizontal" (side by side, default), "vertical" (one under the other).
- firstSize: the size of the first area: px (240), or a part of the box ("30%"). A part stays a part when the box
  changes, px stay px. secondSize (px or a part) instead: the second area keeps its size (an output under the content).
- minFirst, minSecond: the areas do not get smaller than this (px), also when the box gets smaller.
- box.first and box.second are groups, one object under the other: objects go into them with createIn().
- Keyboard: Tab comes to the line; the arrows move it, Home and End go to its limits; Enter, or a double click, puts it
  back where it was at the start.
- setAreaVisible("first", 0) hides an area and the line; the other one takes the whole box.
- Style packages: "light" (default), "dark", "minimal", "minimalDark". Select with styleName (Splitter.styles), or later
  with setTheme().

USAGE:
const split = Splitter({ firstSize: 240, onChangeEnd: function (self) { println(self.getFirstSize()); } });
createIn(split.first, function () { TreeView({ width: "100%", height: "100%" }); });
createIn(split.second, function () { LogView({ width: "100%", height: "100%" }); });
split.setFirstSize(300);
split.setFirstSize("40%");
split.getFirstSize();                       // px
split.setAreaVisible("first", 0);
split.setTheme("dark");
Splitter({ direction: "vertical", secondSize: 160, minFirst: 100, minSecond: 60, styleName: "dark" });
```
