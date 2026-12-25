# DatePicker

Date picker as a popup or an always visible calendar, with a month and year view.

- file: `_basic/comp/date-picker.js`
- examples: `_basic/examples/date-picker.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## DatePicker

`_basic/comp/date-picker.js` v26.11

Params:

- `key: "0"`
- `width: 220`: Field width (not used if inline: 1)
- `height: 44`: Field height (not used if inline: 1)
- `date: null`: Date, "YYYY-MM-DD" or null
- `minDate: null`: Date, "YYYY-MM-DD" or null
- `maxDate: null`: Date, "YYYY-MM-DD" or null
- `format: "DD.MM.YYYY"`: Tokens: YYYY, MMMM, MMM, MM, M, DD, D, dddd, ddd
- `language: "en"`: "en", "tr"
- `firstDayOfWeek: 1`: 0: Sunday, 1: Monday
- `placeholder: ""`: Empty: uses the language text
- `inline: 0`: 1: Calendar is always visible, no field.
- `scale: null`: Multiplies every size. null: basic.uiScale (1, or 1 / page.zoom on a fitted page). (Only at create time)
- `enabled: 1`
- `closeOnSelect: 1`
- `showTodayButton: 1`
- `showClearButton: 1`
- `onChange: function (self)`: self.date (Date or null), self.value ("YYYY-MM-DD"), self.dateText
- `onOpen: function (self)`
- `onClose: function (self)`
- `styleName: "light"`: "light" ("classic": its old name), "dark", "minimal", "minimalDark" or a name added to DatePicker.styles
- `style: { field, fieldHover, fieldFocus, focus, fieldText, placeholder, icon, panel, title, arrow, weekDay, day, today, selectedDay, disabledDay, footerButton, divider, disabled }`: Light style package (default)

Functions: `setDate(date, silent = 0)`, `getDate()`, `open()`, `close()`, `toggle()`, `isOpen()`, `setEnabled(enabled)`, `setMinDate(date)`, `setMaxDate(date)`, `refresh()`

Style packages: `light`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Date Picker - v26.11

UI COMPONENT TEMPLATE
- A date picker: a field that opens a calendar panel (popup), or an always visible calendar (inline: 1).
- Day view and month/year view (click the title).
- Supports: minDate, maxDate, first day of week, date format, language (en, tr),
  Today/Clear buttons, enabled, keyboard navigation.
- Everything is drawn with code (no image files needed).
- Style packages: "light" (default; the old name "classic" works too), "dark", "minimal", "minimalDark" (a package of
  params: its height too). Select with styleName. (DatePicker.styles)
- scale: multiplies every size (the style, width / height, the field, the calendar and its cells). Its default is
  basic.uiScale: on a page fitted with page.fit() (basic.uiScale = 1 / page.zoom) the field and the calendar keep
  their size on the screen. (Needs basic.js v26.11.01 for a scale other than 1.)

Keyboard (when the calendar is focused):
- Arrow keys: move day, PageUp/PageDown: move month, Enter/Space: select, Escape: close.
- The field the keyboard is on has the edge of style.fieldFocus (inline: the calendar has it), or a 2 px line in the
  color of style.focus.ringColor (the minimal packages). A click leaves none.
```
