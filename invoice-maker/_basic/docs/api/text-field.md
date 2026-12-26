# TextField

Labeled text field with an icon, a unit, hints and validation; the base of EmailField, PasswordField and the other fields.

- file: `_basic/comp/text-field.js`
- needs: `_basic/comp/tooltip.js`
- examples: `_basic/examples/text-field-8-light-dark.htm`, `_basic/examples/text-field.htm`, `_basic/examples/text-field-2.htm`, `_basic/examples/text-field-3-style.htm`, `_basic/examples/text-field-4-custom-unit.htm`, `_basic/examples/text-field-5-warning-icon.htm`, `_basic/examples/text-field-6-modern-dark.htm`, `_basic/examples/text-field-7-modern.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## TextField

`_basic/comp/text-field.js` v26.12

Params:

- `key: "0"`
- `styleName: "light"`: "light", "dark", "modern" ("classic": its old name), "modernDark", "ozden", "ozdenDark", "minimal", "minimalDark" or a name added to TextField.styles
- `type: "text"`
- `width: 350`
- `height: "auto"`
- `leftPadding: 20`
- `rightPadding: 60`
- `titleFontSize: 16`: THE SIZES (the minimal packages make them small)
- `inputFontSize: 20`
- `inputHeight: 40`: px: the row of the text
- `fieldPadding: 14`: px: over and under the title and the text (titlePosition "inside")
- `descriptionFontSize: 14`
- `titlePosition: "inside"`: "inside": the title in the field, over the text. "above": the title over the field (the field is only the row of the text). (Only at create time)
- `titleGap: 4`: px between the title and the field (titlePosition "above")
- `titleText: "INPUT NAME"`
- `placeholder: "input value"`
- `value: ""`
- `maxLength: 30`: 0: no limit (as TextAreaField)
- `autocomplete: ""`: what the browser may fill in, the words of HTML. Ex: "name", "username", "street-address", "off". "": the browser guesses
- `showDescription: 0`
- `descriptionText: ""`
- `allowHtml: 0`: 1: titleText, descriptionText and unitText are HTML (only for your own texts)
- `backgroundColor: "#F6F6F6"`
- `focusBackgroundColor: "#F3F4E0"`
- `hoverBackgroundColor: ""`: the field under the mouse (not while it is selected). "": no change
- `lineColor: "#373836"`
- `focusLineColor: "#3D7A6B"`: the accent of the kit (#65A293 was 2.7 : 1 on the field)
- `backBorderColor: Black(0)`
- `focusBackBorderColor: Black(0)`
- `focusBackBorderWidth: 1`: px of the edge while the field is selected: 1 only the edge, 2 the edge and a 1 px line inside it
- `hoverBackBorderColor: ""`: the edge under the mouse (not while it is selected). "": no change
- `backBorderTopRound: 2`
- `backBorderBottomRound: 0`
- `titleTextColor: "#555555"`
- `titleBold: 0`: 1: the title in bold (opensans-bold)
- `titleLetterSpacing: ""`: "": normal. Ex: "0.06em"
- `inputTextColor: "#373836"`
- `inputColorScheme: ""`: "": the page's. "dark": the autofill colors of the browser stay dark (on a dark field)
- `placeholderColor: ""`: "": the color of the browser
- `descriptionTextColor: "#999999"`
- `warningBallBorderColor: "#373836"`
- `required: 0`
- `requiredText: "Required"`
- `requiredColor: "white"`
- `warningText: "Invalid value format"`
- `warningColor: "#E5885E"`
- `animatedWarningBall: 1`
- `warningBallType: "color"`: "color": colored ball, "icon": icon image
- `warningBallSize: 16`: px: the colored ball (warningBallType "color")
- `warningBallBorder: 2`: px: the edge of the colored ball (warningBallBorderColor)
- `warningBorderColor: ""`: the edge of the field while it shows a warning (not while typing). "": no change
- `warningIconSize: 20`
- `requiredIconFile: ""`: image path or data URI. "": built-in icon
- `warningIconFile: ""`: image path or data URI. "": built-in icon
- `requiredIconColor: "#373836"`: built-in required icon color (built-in warning icon uses warningColor)
- `tooltipStyle: { color, hintColor, textColor, border, borderColo… }`: The tooltip of the warning ball (required / warning text), and of the buttons of the field (the show password button of PasswordField)
- `selectStyle: { color, round, spacing, invertIconColor, listBac… }`: The select inside the field (the protocol of UrlField, a TinySelect) and its open list WHY a ground a little darker than the field (in every package but minimal): it shows that there is something to choose, and the space at the start of the select sits right on it (with no ground it looked pushed in).
- `showLeftBox: 0`
- `showRightBox: 0`
- `showUnit: 0`
- `createInput: 1`
- `unitText: ""`
- `unitStyle: { padding, color, textColor, round, fontSize }`
- `onFocus: function (self)`
- `onBlur: function (self)`
- `onChange: function (self)`: the user changed the text (not at create time, not by setValue())

Functions: `applyFormattedValueToInput(value)`, `checkIfInputIsRequiredAndEmpty()`, `isValid()`, `checkInputValue()`, `showWarningIfNotValid(isValid)`, `setTitleText(titleText)`, `setDescriptionText(descriptionText)`, `setMaxLength(count)`, `setAutocomplete(text)`, `applyAutocomplete(inputElement)`, `setPlaceholder(text)`, `setValue(value)`, `getValue()`, `paintFocus(isFocused)`, `applyTextColors(fieldElement)`, `setBackgroundColor(color)`, `setFocusBackgroundColor(color)`, `setLineColor(color)`, `setFocusLineColor(color)`, `setRequired(isRequired)`, `setRequiredText(text)`, `setWarningText(text)`, `setWarningColor(color)`, `setRequiredIcon(path)`, `setWarningIcon(path)`, `setUnitText(text)`, `focusFunc()`, `blurFunc()`, `inputFunc()`

Style packages: `light`, `dark`, `modern`, `modernDark`, `ozden`, `ozdenDark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
TextField - v26.12

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
- NEW PROJECTS: use the default styleName "light" on a light page and "dark" on a dark page (the
  look of _basic/examples/text-field-8-light-dark.htm), unless the user asks for another one. The fields made from TextField
  (EmailField, PhoneField, PasswordField, UrlField, NumberField, CurrencyField, TextAreaField) take the same
  packages: give them the same styleName. The default is light; the pages made before name modern.
- _basic/comp/tooltip.js, loaded before this file, shows the hint of the warning ball in a bubble; without it the ball
  has no bubble.
```
