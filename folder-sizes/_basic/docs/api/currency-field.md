# CurrencyField

Money field that formats the amount and shows its currency.

- file: `_basic/comp/currency-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- examples: `_basic/examples/currency-field.htm`, `_basic/examples/gallery-styled.htm`

## CurrencyField

`_basic/comp/currency-field.js` v26.12. Made from TextField: its params and functions too.

Params:

- `required: 0`
- `titleText: "CURRENCY"`
- `placeholder: "(auto)"`
- `maxLength: 35`
- `allowNegative: 1`
- `allowDecimal: 1`
- `decimalSeparator: "."`: or ","
- `maxDecimalDigits: 2`
- `groupSeparator: ","`: for thousands grouping
- `unitText: "TL"`

Functions: `getValueAsNumber()`, `applyFormattedValueToInput()`, `setValue(value)`

## Notes of its source

```text
CurrencyField - v26.12

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
- NEW PROJECTS: styleName "light" (the default) on a light page, "dark" on a dark page (the packages
  of TextField, _basic/comp/text-field.js; the look of _basic/examples/text-field-8-light-dark.htm), unless the user asks for another one.
```
