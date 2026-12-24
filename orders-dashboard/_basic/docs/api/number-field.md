# NumberField

A TextField that accepts only numbers.

- file: `_basic/comp/number-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- examples: `_basic/examples/number-field.htm`, `_basic/examples/gallery-styled.htm`

## NumberField

`_basic/comp/number-field.js` v26.11. Made from TextField: its params and functions too.

Params:

- `required: 0`
- `type: "number"`
- `titleText: "NUMERIC"`
- `maxLength: 35`
- `placeholder: "(auto)"`
- `allowNegative: 0`
- `allowDecimal: 1`
- `decimalSeparator: "."`: ","
- `maxDecimalDigits: 2`

Functions: `applyFormattedValueToInput()`

## Notes of its source

```text
NumberField - v26.11

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
- NEW PROJECTS: styleName "light" (the default) on a light page, "dark" on a dark page (the packages
  of TextField, _basic/comp/text-field.js; the look of _basic/examples/text-field-8-light-dark.htm), unless the user asks for another one.
```
