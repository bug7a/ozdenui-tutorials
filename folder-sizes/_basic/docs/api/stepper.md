# Stepper

Number stepper with decimals, a unit, typed editing and hold-to-repeat buttons. A line around the buttons and a round look (ozden; ozdenDark on a dark page).

- file: `_basic/comp/stepper.js`
- examples: `_basic/examples/stepper.htm`, `_basic/examples/stepper-2.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## Stepper

`_basic/comp/stepper.js` v26.12

Params:

- `key: "0"`
- `width: 150`
- `height: 44`
- `value: 1`
- `minValue: 0`
- `maxValue: 10`
- `step: 1`
- `precision: 0`: Decimals shown and used for rounding. (step: 0.5 -> precision: 1)
- `unitText: ""`: After the value. Ex: " kg" (with the space)
- `editable: 1`: 1: The value can be typed.
- `wrap: 0`: 1: After max comes min, before min comes max.
- `holdToRepeat: 1`: 1: Press and hold a button to change the value continuously.
- `layout: "horizontal"`: "horizontal": [-] value [+], "compact": value [-+] stacked at the right (Only at create time)
- `enabled: 1`
- `ariaLabel: "Value"`
- `valueFormat: function (value, self)`: Text of the value
- `onChange: function (self)`: self.value
- `onMinReached: function (self)`: Called when the value arrives at min
- `onMaxReached: function (self)`: Called when the value arrives at max
- `styleName: "light"`: "light" ("classic": its old name), "modern", "dark", "ozden", "ozdenDark", "minimal", "minimalDark" or a name added to Stepper.styles
- `style: { box, boxFocus, focus, button, value, input, disabled }`: Light style package (default)

Functions: `setValue(value, silent = 0)`, `getValue()`, `increase(steps = 1)`, `decrease(steps = 1)`, `setMinValue(value)`, `setMaxValue(value)`, `setRange(minValue, maxValue)`, `setStep(step)`, `setPrecision(precision)`, `setUnitText(text)`, `setEnabled(enabled)`, `formatNumber(value)`, `focus()`, `refresh()`

Style packages: `light`, `modern`, `dark`, `ozden`, `ozdenDark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Stepper - v26.12

UI COMPONENT TEMPLATE
- A number stepper: [ − ] value [ + ].
- minValue, maxValue, step and precision (decimals). Ex: 0.5 kg steps, 0.25 hours.
- Unit text after the value ("kg", "%", "pcs") and a valueFormat() for your own text ("1,250").
- Editable: click the value and type a number. Enter or blur applies it, Escape cancels. (editable: 1)
- Press and hold a button: the value keeps changing, faster after a while.
- Keyboard: ArrowUp / ArrowDown one step, PageUp / PageDown ten steps, Home / End min / max.
- wrap: 1 -> After max comes min (Ex: hours 0-23). Otherwise the buttons are disabled at the limits.
- Layout: "horizontal" (buttons at the sides, default) or "compact" (both buttons at the right, stacked).
- Everything is drawn with code (no image files needed). Accessibility: role="spinbutton", aria-valuenow...
- onChange is NOT called when the component is created or when the value is set with silent: 1.
- A line around the buttons: style.button.border and borderColor (0 and "transparent" by default: no line).
- style.button.opacity (1) / disabledOpacity: a button that can / can not be clicked (at min / max). fadeDuration:
  the time of the fade between them (s). 0: at once (the default).
- Style packages: "light" (default; the old name "classic" works too), "modern", "dark", "ozden", "ozdenDark". Select with styleName. (Stepper.styles)
-- "ozden": for a 600 px design. "ozdenDark": ozden on a dark page.
   It is a package of params (basic.js v26.10.27): it also gives the size, 150 x 50.

USAGE:
const qty = Stepper({ value: 1, minValue: 1, maxValue: 10, onChange: (self) => println(self.value) });
qty.setValue(5);                // onChange is called
qty.setValue(5, 1);             // silent
Stepper({ value: 2.5, minValue: 0, maxValue: 20, step: 0.5, precision: 1, unitText: " kg" });
Stepper({ value: 50, minValue: 0, maxValue: 100, step: 5, unitText: "%", editable: 0 });
Stepper({ value: 9, minValue: 0, maxValue: 23, wrap: 1, valueFormat: (value) => String(value).padStart(2, "0") + ":00" });
Stepper({ layout: "compact", width: 140 });
Stepper({ style: { button: { border: 1, borderColor: Black(0.3) } } }); // A line around the buttons
Stepper({ styleName: "ozden", value: 1, minValue: 1, maxValue: 10 });
```
