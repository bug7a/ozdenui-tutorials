# LoginPage

A ready login and sign up page with e-mail, password and social buttons.

- file: `_basic/comp/login-page.js`
- needs: `_basic/comp/ui-effects.js`, `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`, `_basic/comp/email-field.js`, `_basic/comp/password-field.js`, `_basic/comp/tabs.js`, `_basic/comp/smart-button.js`, `_basic/comp/loading-screen.js`
- examples: `_basic/examples/login-page.htm`, `_basic/examples/login-page-dark.htm`

## LoginPage

`_basic/comp/login-page.js` v26.10

Params:

- `panelWidth: 420`
- `primaryColor: "#2C5A38"`: autoFit: 1, // add page.fit() function onResize
- `tab_backgroundColorBottom: "#242424"`: "#242424", "whitesmoke"
- `tab_backgroundColorTop: "#242424"`
- `tab_borderColor: White(0.1)`: White(0.1), Black(0),
- `tab_border: 1`: 1, 0
- `tab_textColor: White(0.75)`: White(0.75), "#373836",
- `tab_selectedColor: "#000000"`: "#000000", "white",
- `tabWidth: "auto"`: the LOGIN / SIGN UP bar: "auto" (as wide as its tabs) or a width the tabs share (Ex: the panelWidth)
- `tabStyle: {}`: more keys of the style of its Tabs (pillBar, tab, pillActive, pillIndicator...), over the tab_ look
- `inputStyleName: ""`: "": the fields take the input_ colors below. A TextField package ("ozden", "ozdenDark"...): the fields take its look.
- `buttonStyleName: ""`: "": LOGIN / SIGN UP are flat buttons in primaryColor. A SmartButton template ("ozden3"...): SmartButtons
- `buttonTone: ""`: The tone of those SmartButtons (Ex: "blue"; "": the gray of the template)
- `input_backgroundColor: "#141414"`
- `input_lineColor: "transparent"`
- `input_selectedBackgroundColor: "#202020"`
- `input_textColor: White(0.85)`: Black(0.85), White(0.85)
- `input_border: 1`: 1, 0
- `input_borderColor: White(0.1)`: White(0.1), Black(0.1)
- `orTextColor: White(0.75)`: White(0.75), Black(0.75)
- `orLineColor: White(0.1)`: White(0.1), Black(0.1)
- `panelName: "MY PANEL v25.08.11"`
- `allowHtml: 0`: 1: panelName, the alerts and the texts of the buttons are HTML (only for your own texts)
- `onLoginClick: function ()`
- `onSignupClick: function ()`
- `showPasswordIconInvert: 1`
- `showPasswordIconFile: ""`: "": the eye of PasswordField
- `hidePasswordIconFile: ""`: "": the crossed eye of PasswordField
- `waitingCoverColor: "rgba(0, 0, 0, 0.6)"`: The cover of box.waiting (LoadingScreen)
- `waitingClock: "ozden"`: The clock of box.waiting: "ozden" (a white face) or "ozdenDark" (LoadingScreen.clocks)
- `signupPasswordParams: { minLength, minLengthWarningText, mustUseNumber,… }`
- `style: { customLoginButton }`

Functions: `showAlert(text = "Error", color = "indianred")`, `setActiveTab(index)`, `createButtonWithIcon(text, iconFile, onClick)`

Of the component: `LoginPage.getAppleLogo(color)`

## Notes of its source

```text
LoginPage - v26.10

UI COMPONENT
- A full page with two views: LOGIN and SIGN UP (a tab bar switches them). The page does the service work in
  onLoginClick / onSignupClick and calls box.waiting.show() / hide() and box.showAlert() around it.
- The tab bar is Tabs (the pill variant, colored by the tab_ params), the waiting cover is
  LoadingScreen with the moving clock (box.waiting.show() / hide(); waitingCoverColor, waitingClock).
  tabWidth: "auto" (default) is as wide as its tabs; a width (Ex: the panelWidth) makes the
  tabs share it. tabStyle: more keys of the style of that Tabs (pillBar, tab, pillActive, pillIndicator...), over the
  look made from the tab_ params.
- LoginPageLightStyle: the params of a light page (...LoginPageLightStyle, or mergeIntoIfMissing). Its tab bar
: one light gray (#EFEFEF), the edge of the Google / Apple buttons (Black(0.2)), a white
  selected tab with a soft shadow (its tabStyle). A page that gives its own tabStyle after it replaces that shadow.
- The LOGIN / SIGN UP buttons: buttonStyleName "" (default) keeps the flat buttons in
  primaryColor; a SmartButton template (Ex: "ozden3") makes them SmartButtons of the kit, in buttonTone (Ex:
  "blue"), with the text color of the tone. A passive one has the passive look of SmartButton.
- The logos of createButtonWithIcon, drawn in the page (no links to other sites):
  LoginPage.GOOGLE_LOGO (the colored G) and LoginPage.getAppleLogo(color) (the apple in one color on a transparent
  ground: give it the text color of its button, loginPage.style.customLoginButton.textColor).

LOAD FIRST (in this order):
    basic.js, _basic/comp/ui-effects.js, _basic/comp/tooltip.js, _basic/comp/text-field.js, _basic/comp/email-field.js,
    _basic/comp/password-field.js, _basic/comp/tabs.js, _basic/comp/smart-button.js, _basic/comp/loading-screen.js
    (LoadingScreen needs smart-button.js: the clock drawing)

- Every call to a service is outside the component: a page finishes the login with its own service (onLoginClick, onSignupClick).
- The dark and the light page are set with the params.
- The login button is passive while both fields are empty.
- The sign up button is active only when the form has no error.
```
