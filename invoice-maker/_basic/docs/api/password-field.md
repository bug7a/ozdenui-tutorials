# PasswordField

Password field with a show and hide button.

- file: `_basic/comp/password-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- examples: `_basic/examples/password-field.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## PasswordField

`_basic/comp/password-field.js` v26.12. Made from TextField: its params and functions too.

Params:

- `required: 0`
- `requiredText: "Password must be entered"`
- `type: "password"`
- `titleText: "PASSWORD"`
- `placeholder: "Enter your password"`
- `warningText: ""`
- `warningColor: "#E5885E"`
- `maxLength: 25`
- `autocomplete: ""`: "current-password" (to sign in) or "new-password". "": the browser guesses
- `showPassword: 0`
- `showShowPasswordButton: 1`: enable show/hide icon by default
- `showPasswordIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`: an eye (a page can give its own picture)
- `hidePasswordIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`: a crossed eye
- `eyeIconSize: ""`: px: the size of the eye (both icons). "": by the height of the field (32; a small field less)
- `showPasswordHintText: "Show Password"`
- `hidePasswordHintText: "Hide Password"`
- `minLength: 0`
- `minLengthWarningText: ""`: "": "Password must be at least (minLength) characters"
- `mustUseNumber: 0`
- `mustUseNumberWarningText: "Password must contain at least one number"`
- `mustUseLetter: 0`
- `mustUseLetterWarningText: "Password must contain at least one letter"`
- `mustUseUppercase: 0`
- `mustUseUppercaseWarningText: "Password must contain at least one uppercase l…`
- `mustUseLowercase: 0`
- `mustUseLowercaseWarningText: "Password must contain at least one lowercase l…`
- `mustUseSpecialChar: 0`
- `mustUseSpecialCharWarningText: "Password must contain at least one special cha…`
- `invertIconColor: 0`

Functions: `isValid()`, `setShowPassword(show)`, `refresh()`

## Notes of its source

```text
PasswordField - v26.12

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
- NEW PROJECTS: styleName "light" (the default) on a light page, "dark" on a dark page (the packages
  of TextField, _basic/comp/text-field.js; the look of _basic/examples/text-field-8-light-dark.htm), unless the user asks for another one.
- _basic/comp/tooltip.js, loaded before this file, shows the hint of the eye button in a bubble; without it there is no bubble.
- No warning by default (required and the checks of the password are 0): a field to sign in. A page that makes a new
  password turns them on: required: 1, minLength: 8, mustUseNumber: 1... (LoginPage: its sign up form).
- Say which password it is: autocomplete: "current-password" (to sign in: the browser fills the saved one) or
  "new-password" (a new one and its repeat: the browser offers a strong one). Without it the browser guesses.
```
