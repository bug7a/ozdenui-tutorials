# EmailField

A TextField that checks e-mail addresses.

- file: `_basic/comp/email-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- examples: `_basic/examples/email-field.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## EmailField

`_basic/comp/email-field.js` v26.12. Made from TextField: its params and functions too.

Params:

- `required: 1`
- `type: "email"`
- `titleText: "EMAIL"`
- `placeholder: "example@site.com"`
- `warningText: "Invalid email format"`
- `warningColor: "#E5885E"`
- `maxLength: 40`

Functions: `isValid()`

## Notes of its source

```text
EmailField - v26.12

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
- NEW PROJECTS: styleName "light" (the default) on a light page, "dark" on a dark page (the packages
  of TextField, _basic/comp/text-field.js; the look of _basic/examples/text-field-8-light-dark.htm), unless the user asks for another one.
- The browser offers the address of the user (autocomplete "email"). A field for the address of somebody else:
  field.input.inputElement.setAttribute("autocomplete", "off");
```
