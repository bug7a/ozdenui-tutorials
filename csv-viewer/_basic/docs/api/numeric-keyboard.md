# NumericKeyboard

Number keys on the screen for a PIN, an amount or a kiosk: two layouts, a hidden PIN, the keyboard of the computer too. The new version of UINumericKeyboard.

- file: `_basic/comp/numeric-keyboard.js`
- examples: `_basic/examples/numeric-keyboard.htm`

## NumericKeyboard

`_basic/comp/numeric-keyboard.js` v26.10

Params:

- `width: "auto"`: As wide as the keys
- `height: "auto"`
- `keyLayout: "wide"`: "wide": two rows; "phone": a 3 x 4 grid with an enter key
- `titleText: "PIN"`: "": no title
- `value: ""`
- `maxLength: 4`
- `mask: 0`: 1: a • for each digit (a PIN)
- `showValue: 1`: 0: only the keys (the value is shown somewhere else)
- `onChange: function (self)`
- `onEnter: function (self)`
- `styleName: "light"`: "light" ("classic": its old name), "dark" or a name added to NumericKeyboard.styles
- `style: { box, layout, title, value, key, keyHover, keyPressed, enterKey, focus }`: Classic style package

Functions: `setValue(value, silent = 0)`, `getValue()`, `clear(silent = 0)`, `setTitleText(text)`

Style packages: `light`, `dark`, `classic`

## Notes of its source

```text
Numeric Keyboard - v26.10

Number keys on the screen (a PIN, an amount, a kiosk, a touch screen): a title, the typed value, the keys.
The look: white keys with a thin
dark line and round corners, a big bold value, a small gray title.
- keyLayout "wide": two rows (1 2 3 4 5 ⌫ / 6 7 8 9 0). "phone": 1-9 in three rows, then ⌫ 0 ✓ (onEnter).
- maxLength: the most digits; mask: 1 shows • for each digit (a PIN).
- The keyboard of the computer works too while the component has the focus: the digits, Backspace, Enter.
- The backspace key is drawn with SVG (no image file).
- onChange(self) at every change of self.value; onEnter(self): the ✓ key or Enter.

USAGE:
const pin = NumericKeyboard({ titleText: "PIN", maxLength: 4, mask: 1, onChange: function (self) { println(self.value); } });
NumericKeyboard({ keyLayout: "phone", titleText: "AMOUNT", maxLength: 8, onEnter: function (self) { pay(self.value); } });
pin.setValue("12");
pin.clear();
```
