# RangeSlider

A range of values on a thin bar: two knobs and the part between them: a price, the hours of a day. A step, the smallest distance, its own text in the bubble, the keyboard. Light and dark looks.

- file: `_basic/comp/range-slider.js`
- examples: `_basic/examples/range-slider.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## RangeSlider

`_basic/comp/range-slider.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: 250`
- `height: 44`: WHY: The place a finger can take; the bar stands in its middle.
- `minValue: 0`: The value at the left end
- `maxValue: 100`: The value at the right end
- `step: 1`: The values are min + n * step (Ex: 0.5)
- `lowValue: null`: The left knob. null: minValue
- `highValue: null`: The right knob. null: maxValue
- `minGap: 0`: The smallest distance between the two values
- `showValueOnMove: 1`: 1: the bubble of the value over a knob that moves
- `formatValue: null`: function (value) { return text; }: the text of its bubble
- `enabled: 1`
- `lowAriaLabel: "Minimum"`: The names a screen reader says
- `highAriaLabel: "Maximum"`
- `onChange: function (self)`: It moves: self.lowValue, self.highValue
- `onChangeEnd: function (self)`: It was let go
- `styleName: "round"`: "round", "roundDark", "minimal", "minimalDark" or a name added to RangeSlider.styles
- `style: { track, knob, dragging, value, disabled, focus }`: The round style package (default)

Functions: `setValues(low, high)`, `getValues()`, `setMinValue(value)`, `setMaxValue(value)`, `setStep(value)`, `setMinGap(value)`, `setEnabled(value)`, `setTheme(styleName)`

Style packages: `round`, `roundDark`, `minimal`, `minimalDark`

## Notes of its source

```text
RangeSlider - v26.11

UI COMPONENT
- A range of values on a thin bar: two knobs, a part of the bar between them: a price from 100 to 500, the hours of a day.
  One value: _basic/comp/slider.js. The look of its "round" package.
- A value is minValue + n * step (0 - 100 and 1 by default). minGap: the smallest distance between the two values.
- The mouse: a knob is dragged; a press on the bar brings the nearest knob there and drags from there. Two knobs at one place: the
  direction of the first move chooses one of them.
- A finger: as the mouse on a knob. On the bar a move to the side drags, a tap moves the nearest knob, a move up or down scrolls
  the page.
- The keyboard: each knob is one Tab stop: ArrowRight / ArrowUp one step, ArrowLeft / ArrowDown one step back, PageUp / PageDown ten
  steps, Home / End as far as it can go. role "slider" with aria-valuenow / valuemin / valuemax.
- A bubble over a knob shows its value while it moves. formatValue: function (value) { return value + " TL"; }.
- onChange(self) runs while it moves, onChangeEnd(self) when it is let go. A key and a tap are short moves: they call both.
  Read self.lowValue and self.highValue. Not at create time, not with setValues().
- Style packages: "round" (default), "roundDark", "minimal", "minimalDark" (packages of params: the height too). Select
  with styleName (RangeSlider.styles), or later with setTheme().

USAGE:
const price = RangeSlider({
    width: 280,
    minValue: 0,
    maxValue: 1000,
    step: 50,
    lowValue: 200,
    highValue: 800,
    minGap: 100,
    formatValue: function (value) { return value + " TL"; },
    onChangeEnd: function (self) { println(self.lowValue + " - " + self.highValue); },
});
price.setValues(100, 500);
price.getValues();                      // [100, 500]
price.setEnabled(0);
price.setTheme("roundDark");
```
