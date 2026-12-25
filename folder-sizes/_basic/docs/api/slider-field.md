# SliderField

A slider in the shape of a field: the label at the left, the value at the right, step dots, drag, click to jump and typed editing. The ozden look: a cyan fill with a white knob that never cuts a text.

- file: `_basic/comp/slider-field.js`
- examples: `_basic/examples/slider-field.htm`, `_basic/examples/slider-field-ozden.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## SliderField

`_basic/comp/slider-field.js` v26.12

Params:

- `key: "0"`
- `width: 320`
- `height: 44`
- `labelText: ""`: Text at the left. Ex: "Width"
- `value: 0`
- `minValue: 0`
- `maxValue: 10`
- `step: 1`
- `precision: "auto"`: Decimals shown and used for rounding. "auto": the decimals of the step (0.25 -> 2)
- `unitText: ""`: After the value. Ex: "px", " kg" (with the space)
- `editable: 1`: 1: A click on the value opens the typing.
- `showTicks: 1`: 1: Dots for the steps in the empty part.
- `maxTicks: 30`: More steps than this -> fewer dots
- `enabled: 1`
- `ariaLabel: "Value"`: Used when labelText is empty
- `valueFormat: function (value, self)`: Text of the value
- `onChange: function (self)`: self.value (also while dragging)
- `onChangeEnd: function (self)`: After a drag, a key step or a typed value
- `styleName: "light"`: "light" ("classic": its old name), "dark", "modern", "ozden", "minimal", "minimalDark" or a name added to SliderField.styles
- `style: { box, boxFocus, fill, handle, tick, label, value, input, disabled }`: The base of every package (a light gray field with a gray fill): a package changes only some keys

Functions: `setValue(value, silent = 0)`, `getValue()`, `increase(steps = 1)`, `decrease(steps = 1)`, `setRange(min, max)`, `setMinValue(min)`, `setMaxValue(max)`, `setStep(step)`, `setPrecision(precision)`, `setLabelText(text)`, `setUnitText(text)`, `setShowTicks(showTicks)`, `setEnabled(enabled)`, `formatNumber(value)`, `focus()`, `refresh()`

Style packages: `light`, `dark`, `ozden`, `modern`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
SliderField - v26.12

UI COMPONENT TEMPLATE
- A slider in the shape of a field: [ Width  |  ·  ·  ·  ·  ·     3 ]
  The label is at the left, the value at the right, the filled part ends with a small handle,
  and the dots in the empty part show the steps. (Like the property sliders of design tools.)
- Drag anywhere on the field, or click a point to jump there. A click on the value opens the typing (editable: 1).
- minValue, maxValue, step and precision (decimals, "auto": from the step). Unit text after the value ("px", "%")
  and a valueFormat() for your own text.
- Keyboard: ArrowRight / ArrowUp one step, ArrowLeft / ArrowDown one step back, PageUp / PageDown ten steps,
  Home / End min / max, Enter (or a digit) starts the typing, Escape cancels it.
- Step dots: one dot for each step, up to maxTicks and as many as there is room for (tick.minSpace; then fewer dots
  that divide the range evenly). Dots under the fill, the label or the value are hidden. showTicks: 0 hides them all.
- Width can be a percent ("100%"): the view is updated with box.onResize (basic.js removes it with the box).
- onChange is called while dragging (every new value), onChangeEnd when the change is finished
  (the drag is released, a key step, a typed value). Neither is called at create time or with silent: 1.
- Everything is drawn with code (no image files needed). Accessibility: role="slider", aria-valuenow...
- Style packages: "light" (default; the old name "classic" works too) and "dark" (the light and dark look of the kit:
  a quiet gray field, a fill in a tint of the accent, the handle and the focus in the accent: _designs/slider-field.htm),
  "modern", "ozden", "minimal", "minimalDark".
  Select with styleName. (SliderField.styles)
  "ozden" (a more usable look for general use), in the colors of SmartButton: a cyan fill with
  an edge and a white knob, a focus ring. Its sample: _basic/examples/slider-field-ozden.htm.
- The handle never crosses a text (style.fill.aroundLabel and beforeValue, 1 by default): at min the fill holds the
  label (and the handle stands 6 px after it), at max it ends before the value; the handle is always seen. 0: the
  handle can go under them (it hides there).
- Not the same as _basic/comp/slider.js (Slider: a track with a round thumb). THE SLIDER OF NEW PAGES is Slider "round";
  SliderField is the parallel design, for a page that asks for its shape.

USAGE:
const sfWidth = SliderField({ labelText: "Width", value: 3, minValue: 0, maxValue: 10, onChange: (self) => println(self.value) });
sfWidth.setValue(5);                // onChange and onChangeEnd are called
sfWidth.setValue(5, 1);             // silent
SliderField({ labelText: "Opacity", value: 80, minValue: 0, maxValue: 100, step: 5, unitText: "%" });
SliderField({ labelText: "Scale", value: 1.5, minValue: 0.5, maxValue: 3, step: 0.1 }); // precision "auto" -> 1 decimal
SliderField({ labelText: "Blur", width: "100%", valueFormat: (value) => (value === 0) ? "Off" : value + " px" });
SliderField({ styleName: "ozden", labelText: "Volume", value: 60, minValue: 0, maxValue: 100, unitText: "%" });
SliderField({ styleName: "ozden", labelText: "Speed", style: { fill: { color: "#7BC362", hoverColor: "#70B756", activeColor: "#67AD4D" } } }); // the green of SmartButton
```
