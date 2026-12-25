# SearchInput

Search field with a search icon and a clear button.

- file: `_basic/comp/search-input.js`
- examples: `_basic/examples/search-input.htm`, `_basic/examples/search-input-2-light.htm`, `_basic/examples/search-input-3-dark.htm`, `_basic/examples/search-input-place.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## SearchInput

`_basic/comp/search-input.js` v24.04

Params:

- `left: 0`
- `top: 0`
- `width: 300`
- `height: 50`
- `searchIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`
- `clearIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`
- `searchIconSize: 24`
- `searchIconLeft: 16`: px: the search icon from the left side of the box
- `searchIconGap: 8`: px: between the search icon and the text
- `clearIconRight: 16`: px: the clear icon from the right side of the box (more: the right end is for an object of the page)
- `textEndSpace: null`: px between the end of the text and the clear icon. null: 20 - searchIconSize (where it always was)
- `showClearIcon: 1`
- `clearIconMinTextWidth: 0`: px: the clear icon is not shown when the text beside it would be narrower (0: always shown)
- `textFadeWidth: 24`: px: a text longer than the box fades out over this width where it is cut (0: cut sharply)
- `clearOnEscape: 0`: 1: Escape clears the text (as the clear icon); in an empty field it goes on to the page
- `value: ""`: The text in the box: typing changes it. setValue(), getValue()
- `placeholder: "Search"`
- `color: "whitesmoke"`
- `textColor: "rgba(0, 0, 0, 0.8)"`
- `placeholderColor: ""`: "": the color of the browser. On a dark ground give a color like White(0.35).
- `searchIconOpacity: 1`
- `clearIconOpacity: 0.6`: The clear icon while it is shown
- `border: 0`
- `borderColor: "rgba(0, 0, 0, 0.1)"`
- `borderBottomStyle: "2px solid rgba(0, 0, 0, 0.06)"`
- `focusBorderColor: ""`: the edge while typing: 2 px of this color ("": it does not change)
- `focusBorderWidth: 2`: px of the edge while typing: 2 the edge and a 1 px line inside it, 1 only the edge
- `keyFocusColor: "#3D7A6B"`: with no focusBorderColor: a 2 px line when the keyboard (Tab), not a click, came to the field. "": none
- `round: 6`
- `fontSize: 20`
- `textOffsetY: 0`: px: the text up (-) or down (+) from the middle of the box (the ozden packages: -2)
- `clearIconOffsetY: 0`: px: the clear icon up (-) or down (+) from the middle of the box (the ozden packages: -1)
- `searchIconOffsetY: 0`: px: the search icon up (-) or down (+) from the middle of the box (light and dark: 1)
- `invertIconColor: 0`: 1: both icons are inverted (white icons for a dark field)
- `invertSearchIconColor: null`: null: invertIconColor. 0 / 1: only the search icon
- `invertClearIconColor: null`: null: invertIconColor. 0 / 1: only the clear icon
- `animated: 0`: 1: small hover / focus / clear motions. (box.setAnimated(0/1))
- `hoverRingColor: "rgba(0, 0, 0, 0.08)"`: animated: the thin line inside the border under the mouse
- `focusRingColor: "rgba(0, 0, 0, 0.16)"`: animated: the line while typing
- `onChange: function (self)`: The text changed (typed, pasted, cleared, setValue()): self.value, self.getSearchText() (lower case). Not at create time, not with setValue(value, 1)
- `onEnter: function (self)`: Enter, and the clear icon: self.getSearchText()
- `styleName: "ozden"`: "ozden", "ozdenDark", "original" (the look of these defaults), "light" ("classic": its old name), "dark", "minimal", "minimalDark" or a name added to SearchInput.styles
- `style: {}`: WHY: the look is in the flat params above; the packages are packages of params (see SearchInput.styles).

Functions: `setValue(value, silent = 0)`, `getValue()`, `getSearchText()`, `setPlaceholder(text)`, `focus()`, `setAnimated(value)`, `setClearIconRight(right)`

Style packages: `original`, `light`, `dark`, `ozden`, `ozdenDark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Search Input - v24.04

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
- Style packages: "ozden" (the default), "ozdenDark", "original" (the first look: whitesmoke with a soft bottom line,
  the values of SearchInputDefaults), "light" (its old name "classic") and
  "dark" (the light and dark look of the kit: a white / dark field with one thin line, round 10, a line search icon,
  a soft round clear button, the accent on the edge while typing: _designs/search-input.htm).
  Select with styleName. (SearchInput.styles)
-- "light", "dark", "ozden" and "ozdenDark" are 44 px high ("original" and the defaults: 50). A
   height given by the page wins over it.
- focusBorderColor: the edge while typing, 2 px of this color ("": the edge does not change). It is a
  color, not a motion: also with animated: 0. "light" and "dark" have it. focusBorderWidth: 1 only the edge (minimal).
- keyFocusColor: a look whose edge does not change while typing (ozden, ozdenDark, original) has a 2 px line in this
  color when the keyboard (Tab) came to the field. A click on the field does not show it.
- The vertical place: textOffsetY / clearIconOffsetY / searchIconOffsetY move the text and the icons from the
  middle of the box. ozden / ozdenDark: -2 / -1: center() does not count their 3 px bottom line, and the small letters
  of Open Sans sit low in their line (measured: the text was about 3 px low, the clear icon 1 px; the search icon is
  right where it is: its round lens is over the middle, its handle under it). light / dark: the icons 1 px under the
  middle, at the middle of the small letters of the text.
-- A package is a package of params (basic.js v26.10.27): its keys fill the params you did not give.
-- SearchInput.styles.myStyle = { style: {}, color: "white", textColor: "#222", ... };
- animated: 1 adds small motions (not at the first view): under the mouse a thin line and a bigger search icon,
  while typing a stronger line and a tilted search icon (a small pulse at every letter), the clear icon grows in
  and turns under the mouse. Off in every package, "ozden" and "ozdenDark" too: give animated: 1.
  Only transform, opacity and box-shadow change (smooth, cheap). Off when the system asks for reduced motion.
- Place: left / top (default 0, 0), or right / bottom: SearchInput({ right: 20, bottom: 20 }) is at the right bottom
  corner of its box (the default left / top is not used then). Sample: _basic/examples/search-input-place.htm
- The right end: clearIconRight moves the clear icon and the end of the text to the left, so
  the right end of the box is kept for an object of the page (the column chip of SmartTable); setClearIconRight().
  A click on such an object keeps its own click (it does not start typing). textEndSpace: the px between the end of
  the text and the clear icon (light and dark: 6). clearIconMinTextWidth: a narrow box does
  not show its clear icon when the text beside it would be narrower than this; the text gets its place.
- A cut text: a text longer than the box is not cut sharply: it fades out over textFadeWidth px
  at the side where it goes on (under the clear icon, an object of the page, or the search icon). While not typing,
  it goes on under the icon at its end (SearchInput.TEXT_UNDER_END: 20 px, the width of the clear icon) and fades
  out slowly into it. While typing, the text ends before the icon and only the far side of a caret at the end of the
  text fades, so the caret is always seen. textFadeWidth: 0 cuts sharply.
- Escape: clearOnEscape: 1 makes Escape clear the text, as the clear icon (also in a narrow
  box with no clear icon). The key is used (preventDefault): a Dialog or a SidePanel around the field does not close;
  in an empty field Escape goes on to them. Off by default; SmartTable turns it on for its filter.
```
