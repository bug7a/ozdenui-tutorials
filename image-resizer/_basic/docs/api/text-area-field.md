# TextAreaField

Multi-line text field in the TextField style, with a character counter.

- file: `_basic/comp/text-area-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- examples: `_basic/examples/text-area-field.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## TextAreaField

`_basic/comp/text-area-field.js` v26.12. Made from TextField: its params and functions too.

Params:

- `type: "textarea"`
- `titleText: "MESSAGE"`
- `placeholder: "How can we help you?"`
- `required: 1`
- `minCharCount: 80`: 0, 80
- `showCount: 1`: 0, 1
- `lengthText: "length: "`
- `warningText: "The entered text must be longer than 80"`
- `warningColor: "#E5885E"`
- `maxLength: 255`: 0: no limit
- `height: 170`: 170 (4line)
- `rightPadding: 5`
- `unitStyle: { padding, color, textColor }`
- `scrollBarStyle: { bar_border, bar_round, bar_borderColor, bar_wid… }`: The scroll bar of the text (the params of ScrollBar)

Functions: `setValue(value)`, `getValue()`, `setPlaceholder(text)`, `setMaxLength(count)`, `isValid()`, `focusFunc()`, `blurFunc()`, `inputFunc()`

## Notes of its source

```text
TextAreaField - v26.12

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
- NEW PROJECTS: styleName "light" (the default) on a light page, "dark" on a dark page (the packages
  of TextField, _basic/comp/text-field.js; the look of _basic/examples/text-field-8-light-dark.htm), unless the user asks for another one.
- scrollBarStyle: the scroll bar of the text (the params of ScrollBar; a style package can give it: minimal).
- rightPadding is its own (5): a style package does not change it (on the right is the scroll bar). Under its title
  (titlePosition "above", minimal), from the right edge: the scroll bar right inside the edge, the warning ball left
  of it, then the text.
- maxLength: the most letters of the text; 0: no limit (as RichTextEditor).
- A FIELD WITH NOTHING AROUND IT (the cell of a table, a note in a panel): no title row, no count, no minimum, no limit;
  the text and the scroll bar of the package only. Its keys (Enter...) are the page's: listen to box.textareaElem.
  Over other objects give it a ground (backgroundColor, focusBackgroundColor): minimal and minimalDark are transparent.
  USAGE: TextAreaField({ styleName: "minimal", titleText: "", titlePosition: "above", placeholder: "", required: 0,
         minCharCount: 0, showCount: 0, maxLength: 0, width: 360, height: 120, value: text });
```
