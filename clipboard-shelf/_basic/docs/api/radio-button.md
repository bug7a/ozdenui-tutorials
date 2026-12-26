# RadioButton

Radio buttons that work in groups, with keyboard support and style packages.

- file: `_basic/comp/radio-button.js`
- examples: `_basic/examples/radio-button.htm`, `_basic/examples/radio-button-2.htm`, `_basic/examples/radio-button-3.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## RadioButton

`_basic/comp/radio-button.js` v26.12

Params:

- `key: "0"`
- `width: "auto"`
- `height: "auto"`
- `group: "default"`: Radio buttons with the same group name work together.
- `value: ""`: Returned by RadioButton.getValue(group)
- `checked: 0`: 0, 1
- `enabled: 1`: 0, 1
- `labelText: ""`
- `allowHtml: 0`: 1: labelText is HTML (only for your own texts)
- `labelPosition: "right"`: "right", "left"
- `onChange: function (self)`: Called when this radio button is selected.
- `styleName: "light"`: "light" ("classic": its old name), "modern", "dark", "minimal", "minimalDark" or a name added to RadioButton.styles
- `style: { box, hoverBox, checkedBox, hoverCheckedBox, layout, mark, checkedMark, hoverMark, dot, label, disabled, focus }`: Light style package (default)

Functions: `select(silent = 0)`, `setChecked(checked, silent = 0)`, `_uncheck()`, `setEnabled(enabled)`, `setLabelText(text)`, `refresh()`

Style packages: `light`, `modern`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Radio Button - v26.12

UI COMPONENT TEMPLATE
- A customizable radio button with a label.
- Radio buttons with the same "group" name work together: only one can be selected.
- Mark is drawn with code (no image files needed).
- Supports: checked, enabled, value, label position (left/right),
  keyboard (Space/Enter to select, Arrow keys to move in the group).
- Whole object background can change on hover and checked states (style.hoverBox, style.checkedBox).
- The empty circle under the mouse: style.hoverMark (its borderColor, and its color when given; v26.11).
- style.focus.ringColor: the keyboard focus shows on the mark in every package: a thick edge in this color; the dot of a
  checked mark keeps its color (a little smaller in a small mark). A click does not show it. "": none.
- Style packages: "light" (default; the old name "classic" works too), "modern", "dark", "minimal", "minimalDark". Select with styleName. (RadioButton.styles)
  NEW PROJECTS: use "light" on a light page and "dark" on a dark page, unless the user
  asks for another one ("modern" only when asked).
```
