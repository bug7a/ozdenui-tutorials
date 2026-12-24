# UrlField

Web address field with a protocol selector.

- file: `_basic/comp/url-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`, `_basic/comp/tiny-select.js`
- examples: `_basic/examples/url-field.htm`, `_basic/examples/gallery-styled.htm`

## UrlField

`_basic/comp/url-field.js` v26.11. Made from TextField: its params and functions too.

Params:

- `width: 400`
- `required: 1`
- `titleText: "URL"`
- `placeholder: "example.com"`
- `warningText: "Invalid URL format"`
- `warningColor: "#E5885E"`
- `maxLength: 255`
- `rightPadding: 20`
- `tinySelectParams: { titleText, list, selectedIndex, paddingX, arrow… }`

Functions: `isValid()`, `getValue()`, `setValue(value)`, `focusFunc()`, `blurFunc()`, `inputFunc()`

## Notes of its source

```text
UrlField - v26.11

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
- NEW PROJECTS: styleName "light" (the default) on a light page, "dark" on a dark page (the packages
  of TextField, _basic/comp/text-field.js; the look of _basic/examples/text-field-8-light-dark.htm), unless the user asks for another one.
```
