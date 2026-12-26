# PhoneField

Phone number field with a country code; one example opens a country list.

- file: `_basic/comp/phone-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- examples: `_basic/examples/phone-field.htm`, `_basic/examples/phone-field-select-country.htm`, `_basic/examples/gallery-styled.htm`

## PhoneField

`_basic/comp/phone-field.js` v26.12. Made from TextField: its params and functions too.

Params:

- `required: 1`
- `titleText: "PHONE NUMBER"`
- `placeholder: "(auto)"`
- `warningText: "Invalid phone number format"`
- `warningColor: "#E5885E"`
- `countryCode: "+90"`
- `phoneMask: " (___) ___-____"`
- `unitText: "TR"`: phoneMask: " (___) ___ __ __", phoneMask: " ___ ___ __ __", phoneMask: " ___ ___-__-__",
- `autocomplete: "tel"`

Functions: `applyFormattedValueToInput()`, `setValue(value)`, `setPhoneMask(mask)`, `setCountryCode(code)`, `getValue()`, `isValid()`, `refreshInput()`, `fillAutoPlaceholder()`, `focusFunc()`, `blurFunc()`, `inputFunc()`

## Notes of its source

```text
PhoneField - v26.12

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
- NEW PROJECTS: styleName "light" (the default) on a light page, "dark" on a dark page (the packages
  of TextField, _basic/comp/text-field.js; the look of _basic/examples/text-field-8-light-dark.htm), unless the user asks for another one.
```
