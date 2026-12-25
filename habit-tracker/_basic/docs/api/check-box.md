# CheckBox

Check box with a label, drawn with code; classic, modern, dark, minimal and minimalDark style packages.

- file: `_basic/comp/check-box.js`
- examples: `_basic/examples/check-box.htm`, `_basic/examples/check-box-2.htm`, `_basic/examples/check-box-3.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## CheckBox

`_basic/comp/check-box.js` v26.12

Params:

- `key: "0"`
- `width: "auto"`
- `height: "auto"`
- `checked: 0`: 0, 1
- `enabled: 1`: 0, 1
- `labelText: ""`
- `allowHtml: 0`: 1: labelText is HTML (only for your own texts)
- `labelPosition: "right"`: "right", "left"
- `wrapLabel: 0`: 1: a long label wraps (the check box needs a width); 0: one line
- `animated: 0`: 1: the square grows a little under the mouse, the tick draws in (box.setAnimated(0/1))
- `onChange: function (self)`: self.checked
- `styleName: "light"`: "light" ("classic": its old name), "modern", "dark", "minimal", "minimalDark" or a name added to CheckBox.styles
- `style: { box, hoverBox, checkedBox, hoverCheckedBox, layout, mark, checkedMark, hoverMark, tick, label, disabled, focus }`: Light style package (default)

Functions: `setChecked(checked, silent = 0)`, `toggle()`, `setEnabled(enabled)`, `setLabelText(text)`, `refresh()`, `setAnimated(value)`

Style packages: `light`, `modern`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Check Box - v26.12

UI COMPONENT TEMPLATE
- A customizable check box with a label.
- Checkmark is drawn with code (no image files needed).
- Supports: checked, enabled, label position (left/right), keyboard (Space/Enter).
- wrapLabel: 1 -> a long label wraps to more lines (give the check box a width, or grow: 1 in an HGroup).
  The label is HTML: a text of the user goes in with basic.escapeHtml(text).
- Whole object background can change on hover and checked states (style.hoverBox, style.checkedBox).
- The empty square under the mouse: style.hoverMark (its borderColor, and its color when given; v26.11).
- animated: 1 (_basic/docs/basic-js-animated-rules.md): the square grows a little under the mouse
  (1.05) and the tick draws in from 0.6 with a fade, in 0.25 s with a soft stop. Nothing moves at the first view; off
  when the system asks for reduced motion. animated: 0 (default) keeps the short tick motion it always had.
  setAnimated(0/1).
- style.focus.ringColor: the keyboard focus shows on the mark (its edge in this color, 1 px thicker), in every
  package; a click does not show it. "": none. style.focus.gapColor: a line of this color between that edge and the fill
  of a checked mark, so the edge is seen on a fill of any color. "": none.
- Style packages: "light" (default; the old name "classic" works too), "modern", "dark", "minimal", "minimalDark". Select with styleName. (CheckBox.styles)
  NEW PROJECTS: use "light" on a light page and "dark" on a dark page, unless the user
  asks for another one ("modern" only when asked).
```
