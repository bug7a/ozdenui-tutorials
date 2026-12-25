# Gauge

A value drawn on an arc: a full ring or a half arc.

- file: `_basic/comp/gauge.js`
- examples: `_basic/examples/gauge.htm`

## Gauge

`_basic/comp/gauge.js` v26.09

Params:

- `key: "0"`
- `width: 180`
- `height: 180`
- `value: 0`
- `minValue: 0`
- `maxValue: 100`
- `startAngle: 0`: 0: the top (12 o'clock). They grow clockwise.
- `sweepAngle: 360`: 360: a full ring. 180: a half arc.
- `radius: 74`
- `markerValue: null`: null: no marker line. (A target, a reserve, a limit...)
- `valueText: ""`: "": the value itself, with decimals and valueSuffix.
- `valueSuffix: "%"`
- `decimals: 0`
- `subText: ""`: The small line under the value.
- `titleText: ""`: Under the whole gauge.
- `duration: 600`: Length of the animation, in milliseconds.
- `ariaLabel: "Gauge"`
- `onChange: function (self)`
- `styleName: "light"`: "light" ("classic": its old name), "dark", "modern" or a name added to Gauge.styles
- `style: { track, bar, marker, value, sub, title }`: Light style package (default)

Functions: `setValue(value, silent = 0)`, `setMarkerValue(value)`, `setBarColor(color)`, `setValueText(text)`, `setValueSuffix(text)`, `setSubText(text)`, `setTitleText(text)`, `setRange(minValue, maxValue)`, `refresh()`

Style packages: `light`, `dark`, `modern`, `classic`

## Notes of its source

```text
Gauge - v26.09

UI COMPONENT
- A value drawn on an arc: a full ring (sweepAngle: 360) or a half arc (sweepAngle: 180).
  Both are the same drawing, only the swept angle is different.
- Parts: the track behind, the bar of the value, an optional marker line (a target, a reserve,
  a limit), the value in the middle, a line under it and a title under the whole gauge.
- Everything is one SVG, so it stays sharp at every size and the value moves with a CSS
  transition. No image file and no other library is needed.
- Angles: 0 is the top (12 o'clock) and they grow clockwise. A half arc that opens upwards is
  startAngle: -90, sweepAngle: 180.
- The drawing area is measured from the arc itself, so a half arc does not leave an empty half.

USAGE:
const battery = Gauge({ width: 180, height: 180, value: 46, subText: "Charging", styleName: "dark" });
battery.setValue(72);
battery.setBarColor("#F2B24C");

const nozzle = Gauge({
    width: 200, height: 130,
    startAngle: -90, sweepAngle: 180,      // half arc
    maxValue: 300, value: 215,
    valueSuffix: "°", titleText: "Nozzle",
    markerValue: 220,                      // the target line
});
nozzle.setMarkerValue(240);
```
