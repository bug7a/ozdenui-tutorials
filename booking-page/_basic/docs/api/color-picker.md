# ColorPicker

Color picker: a field that opens a palette, or an always visible palette.

- file: `_basic/comp/color-picker.js`
- examples: `_basic/examples/color-picker.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## ColorPicker

`_basic/comp/color-picker.js` v26.11

Params:

- `key: "0"`
- `width: 170`: Field width (not used if inline: 1)
- `height: 44`: Field height (not used if inline: 1)
- `selectedColor: ""`: "#3871E0" or "" (nothing is selected). WHY: not "color", Box.color is the background.
- `colors: [ // The palette. Any CSS color text is accepte…`: The palette. Any CSS color text is accepted. ("red", "rgb(0, 0, 0)"...)
- `columns: 5`
- `showText: 1`: 1: The color text is written in the field.
- `placeholder: "Select color"`
- `inline: 0`: 1: The palette is always visible, no field.
- `enabled: 1`
- `closeOnSelect: 1`
- `onChange: function (self)`: self.value ("#3871E0" or "")
- `onOpen: function (self)`
- `onClose: function (self)`
- `styleName: "light"`: "light" ("classic": its old name), "dark", "minimal", "minimalDark" or a name added to ColorPicker.styles
- `style: { field, fieldHover, fieldFocus, focus, fieldText, placeholder, fieldSwatch, panel, swatch, mark, disabled }`: Light style package (default)

Functions: `setColor(colorText, silent = 0)`, `getColor()`, `setColors(colors)`, `open()`, `close()`, `toggle()`, `isOpen()`, `setEnabled(enabled)`, `refresh()`

Style packages: `light`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Color Picker - v26.11

UI COMPONENT TEMPLATE
- A color picker: a field that opens a palette (popup), or an always visible palette (inline: 1).
- The palette is a simple grid of colors. A click selects the color and closes the panel.
- The selected color has a mark (a dot) in a color that can be seen on it (light or dark).
- Everything is drawn with code (no image files needed).
- Value: the color text. (Ex: "#3871E0")
- Style packages: "light" (default; the old name "classic" works too), "dark", "minimal", "minimalDark" (a package of
  params: its height too). Select with styleName. (ColorPicker.styles)

Keyboard:
- Field: Enter, Space or ArrowDown opens the panel.
- Panel: Arrow keys select the color next to the selected one, Enter or Escape closes.
- The field the keyboard is on has the edge of style.fieldFocus (inline: the palette has it), or a 2 px line in the
  color of style.focus.ringColor (the minimal packages). A click leaves none.

USAGE:
const picker = ColorPicker({
    width: 170,
    selectedColor: "#3871E0",
    onChange: function (self) { page.color = self.value; },
});
picker.setColor("#D64545");
picker.setColors(["#000000", "#FFFFFF"]);   // Your own palette
```
