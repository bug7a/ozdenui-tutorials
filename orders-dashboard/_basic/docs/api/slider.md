# Slider

Slider for choosing a value in a range, on a step. Looks: round (a thin track and a round white knob: the look of new pages), roundDark for a dark page, and split (inspired by Material 3; splitDark for a dark page).

- file: `_basic/comp/slider.js`
- examples: `_basic/examples/slider.htm`, `_basic/examples/slider-2-split.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## Slider

`_basic/comp/slider.js` v26.11

Params:

- `key: 0`
- `width: 250`
- `value: 0`: Current selected value
- `minValue: 0`: The value at the left end (setMinValue)
- `maxValue: 100`: The value at the right end (setMaxValue)
- `step: 1`: The values are min + n * step (Ex: 0.5). setStep()
- `minThumbHeight: 44`
- `thumbColor: "rgba(0,0,0,0.7)"`: Color of the draggable button
- `trackHeight: 16`: Ex: 16, 50
- `trackColor: "cadetblue"`: Color of the filled part
- `trackBackgroundColor: "rgba(0,0,0,0.05)"`: Color of the unfilled part
- `onChangeStart: function (self)`: A drag starts (a tap and a key are short drags)
- `onChange: function (self)`: self.value changed: while dragging, a tap, a key. Not at create time, not by setValue()
- `onChangeEnd: function (self)`: The drag ends: a page that saves, saves here
- `showValueAtStart: 0`
- `showValueOnSet: 1`
- `showValueOnDrag: 1`
- `ariaLabel: ""`: The name a screen reader says (Ex: "Volume"). "": none
- `styleName: "split"`: "split", "splitDark", "round", "roundDark", "minimal", "minimalDark" or a name added to Slider.styles
- `style: { thumb, dragging, track, trackDot, value, focus }`: The split style package (default): inspired by Material 3

Functions: `setValue(val)`, `getValue()`, `showValue()`, `showValueClean()`, `setMinValue(val)`, `setMaxValue(val)`, `setStep(val)`, `setTrackColor(color)`, `setTrackBackgroundColor(color)`, `setThumbColor(color)`

Style packages: `split`, `splitDark`, `round`, `roundDark`, `minimal`, `minimalDark`

## Notes of its source

```text
Slider - v26.11

UI COMPONENT TEMPLATE
- NEW PROJECTS: a page or a project that needs a slider uses this component with styleName
  "round" (_basic/examples/slider.htm), unless the user asks for another look. "split" stays the default
  of the file, for the pages made before. On a dark page: "roundDark". SliderField (_basic/comp/slider-field.js, a
  slider in the shape of a field) is a parallel design: only when a page asks for that shape.
- A value from minValue to maxValue (0 - 100 by default) on a step (1), chosen by dragging the thumb. The value
  bubble over the thumb shows the value while it is dragged (showValueOnDrag) and for a while after setValue()
  (showValueOnSet). (minValue, maxValue, step, setMinValue(), setMaxValue(), setStep().)
- A press on the track: the mouse moves the thumb there and drags from there. A finger: a move to the
  side drags from there, a tap moves the thumb there, a move up or down scrolls the page (touch-action: pan-y).
- The keyboard: ArrowRight / ArrowUp one step, ArrowLeft / ArrowDown one step back, PageUp / PageDown
  ten steps, Home / End the ends. role "slider" with aria-valuenow / valuemin / valuemax (ariaLabel: its name);
  a ring around the thumb only for the keyboard (style.focus).
- A key, a tap and a click on the track are short drags for the page: onChangeStart(self), onChange(self),
  onChangeEnd(self), so a page that saves in onChangeEnd saves them too.
- Style packages: "split" (the default: inspired by Google Material 3: a thick track split in two at the
  thumb, a thin line for the thumb, a dot at the end), "splitDark" (split for a dark page), "round" (a thin track and
  a round white knob: the look of most web and phone sliders; a ring in the track color while it is dragged) and
  "roundDark" (round for a dark page).
  Select with styleName. (Slider.styles)
  The colors and the height of the track stay params (trackColor, trackHeight...): a package fills the ones the
  page does not give, so Slider({ styleName: "round", trackColor: "tomato" }) is a tomato round slider.
- Needs basic.js v26.10.27 (a package of params).

USAGE:
const volume = Slider({ width: 280, value: 70, onChange: function (self) { println(self.value); } });
volume.setValue(40);
Slider({ styleName: "round", width: "100%", value: 30 });
Slider({ styleName: "round", minValue: 12, maxValue: 24, step: 0.5, value: 16 }); // 12, 12.5 ... 24
```
