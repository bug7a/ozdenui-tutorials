# TimePicker

Time picker with scrollable hour and minute columns, as a popup or inline.

- file: `_basic/comp/time-picker.js`
- examples: `_basic/examples/time-picker.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## TimePicker

`_basic/comp/time-picker.js` v26.11

Params:

- `key: "0"`
- `width: 160`: Field width (not used if inline: 1)
- `height: 44`: Field height (not used if inline: 1)
- `time: null`: "HH:mm", Date or null
- `minTime: null`: "HH:mm" or null
- `maxTime: null`: "HH:mm" or null. If it is smaller than minTime, the range goes over midnight.
- `minuteStep: 5`: 1, 5, 10, 15, 30...
- `format: "HH:mm"`: Tokens: HH, H, hh, h, mm, A (AM/PM), a (am/pm)
- `language: "en"`: "en", "tr"
- `placeholder: ""`: Empty: uses the language text
- `inline: 0`: 1: Panel is always visible, no field.
- `enabled: 1`
- `closeOnSelect: 1`: 1: Close after a minute is selected.
- `useScrollBar: 1`: basic/scroll-bar.js. 0: the scrollbar of the browser.
- `showNowButton: 1`
- `showClearButton: 1`
- `onChange: function (self)`: self.value ("19:30" or ""), self.hours, self.minutes (number or null), self.timeText
- `onOpen: function (self)`
- `onClose: function (self)`
- `styleName: "light"`: "light" ("classic": its old name), "dark", "minimal", "minimalDark" or a name added to TimePicker.styles
- `style: { field, fieldHover, fieldFocus, focus, fieldText, placeholder, icon, panel, columnTitle, column, scrollBar, cell, selectedCell, disabledCell, footerButton, divider, disabled }`: Light style package (default)

Functions: `setTime(time, silent = 0)`, `getTime()`, `open()`, `close()`, `toggle()`, `isOpen()`, `setEnabled(enabled)`, `setMinTime(time)`, `setMaxTime(time)`, `setMinuteStep(minuteStep)`, `refresh()`

Style packages: `light`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Time Picker - v26.11

UI COMPONENT TEMPLATE
- A time picker: a field that opens a panel (popup), or an always visible panel (inline: 1).
- The panel has two scrollable columns: hours (00-23) and minutes (with minuteStep).
- The columns scroll with basic/scroll-bar.js (ScrollBar), not with the scrollbar of the browser.
  (useScrollBar: 0, or the file is not loaded: the scrollbar of the browser is used.)
- Supports: minTime, maxTime (also over midnight: 22:00 - 02:00), minuteStep, format,
  language (en, tr), Now/Clear buttons, enabled, keyboard navigation.
- Everything is drawn with code (no image files needed).
- Value: "HH:mm" text. (Ex: "19:30")
- Style packages: "light" (default; the old name "classic" works too), "dark", "minimal", "minimalDark" (a package of
  params: its height too). Select with styleName. (TimePicker.styles)

Keyboard (when the panel is focused):
- ArrowUp/ArrowDown: change the value of the active column, ArrowLeft/ArrowRight: change the column,
  Enter: close, Escape: close.
- The field the keyboard is on has the edge of style.fieldFocus (inline: the panel has it), or a 2 px line in the
  color of style.focus.ringColor (the minimal packages). A click leaves none.
```
