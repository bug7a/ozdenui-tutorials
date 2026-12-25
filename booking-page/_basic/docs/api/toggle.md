# Toggle

On and off switch for light and dark pages. Many looks: ozden (the default), light and dark (the look of the kit), classic, the shapes float, round, slim, outline and square, and tick, badge and label with a check, a cross or a text.

- file: `_basic/comp/toggle.js`
- examples: `_basic/examples/toggle.htm`, `_basic/examples/toggle-2.htm`, `_basic/examples/toggle-3.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## Toggle

`_basic/comp/toggle.js` v26.12

Params:

- `key: "0"`
- `width: 70`: Standard box features are added automatically.
- `height: 40`
- `spacing: 3`: px: between the track and the knob
- `value: 0`
- `invertColor: 0`
- `offButtonScale: 0.6`: The size of the knob when off. (1: the same size as on)
- `onMark: ""`: Shows when on: "check", "cross" or a text ("ON"). "": nothing
- `offMark: ""`: Shows when off
- `markPlace: "track"`: "track": on the free side of the track, "knob": in the knob (Only at create time)
- `animated: 1`: 1: small motions of a toggle with marks. (box.setAnimated(0/1))
- `focusRingColor: "#141414"`: the ring of the keyboard focus, on the edge of the track. "": none
- `markStyle: { size, lineWidth, fontSize, color, selectedColor }`
- `onChange: function (self)`: self.value changed (a click, a key, setValue()). Not at create time, not with setValue(value, 1)
- `backgroundStyle: { color, selectedColor, border, borderColor, sele… }`: The track
- `buttonStyle: { color, selectedColor, border, round, shadow, se… }`: The knob
- `styleName: "ozden"`: "ozden", "ozdenDark", "light", "dark", "classic", "float", "round", "slim", "outline", "square", "tick", "badge", "label", "minimal", "minimalDark" or a name added to Toggle.styles
- `style: {}`: WHY: the look is in the params above; the packages are packages of params (see Toggle.styles).

Functions: `switch()`, `setValue(value, silent = 0)`, `setBackgroundSelectedColor(color)`, `setState(state)`, `setMarks(onMark, offMark)`, `setAnimated(value)`, `setSecondState(state)`, `refresh()`

Style packages: `ozden`, `ozdenDark`, `light`, `dark`, `classic`, `float`, `round`, `slim`, `outline`, `square`, `tick`, `badge`, `label`, `minimal`, `minimalDark`

## Notes of its source

```text
Toggle - v26.12

UI COMPONENT TEMPLATE
- An on / off switch: a round knob (box.button) slides on a track (box.background). A click switches it.
- Style packages: "ozden" (default: the knob is smaller when off), "ozdenDark" (for a dark page), "light" and
  "dark" (the light and dark look of the kit), "classic" and more shapes (toggle-2.htm). Select with styleName.
  (Toggle.styles)
-- "ozden": a darker line around the colored track when on (selectedBorderColor: the light
   look had no clear edge when on). Its size: 70 x 40, a round knob.
   When on, a shadow to the left of the knob and a thin line around it, so the white knob stands
   out on the track (buttonStyle.selectedShadow). A page with its own selectedShadow keeps that.
-- "light" / "dark" (_designs/toggle.htm): a flat pill track of 52 x 30 that turns to the accent of the kit when on, a
   white (dark: light gray) knob of the same size on and off with a soft shadow, 12 px marks. A mark in the knob
   (markPlace "knob"): give it a dark color, markStyle: { color: Black(0.6), selectedColor: Black(0.6) }.
-- "classic": for a 600 px design: 60 x 40, a light
   gray track that turns blue, a white knob of the same size on and off, with a shadow.
-- A package is a package of params (basic.js v26.10.27): its keys fill the params you did not give, also the
   keys inside backgroundStyle and buttonStyle (Ex: the classic package with your own selectedColor).
-- "float", "round", "slim", "outline", "square": other shapes, with their sizes, in soft colors
   (the "Soft" palette of basic.js Designer). "float": a knob bigger than its track, "round": a big knob, "slim": a low
   track, "outline": a line around the track when off, "square": small corners.
-- "tick", "badge", "label": with marks. "tick": a check or a cross on the track, "badge": in the knob, on a green or
   red track, "label": ON / OFF on the track, small corners.
- onMark, offMark: what shows when on / off: "check", "cross" or a text ("ON"). "": nothing. setMarks() changes them.
  markPlace: "track" (on the free side of the track) or "knob" (in the knob). markStyle: its size and colors.
- animated: 1 (the default) gives a toggle with marks small motions (not at the first view): a drawn mark (check,
  cross) on the track grows in behind the knob, in the knob it turns in with a small spring, it grows a little under
  the mouse; the knob gets flatter while pressed. A text mark (ON / OFF) has no motion: it shows and goes at once. A
  toggle without marks does not change. Off with prefers-reduced-motion. setAnimated().
- offButtonScale: the size of the knob when off (1: the same size as on).
- focusRingColor: the ring of the keyboard focus, on the edge of the track ("": none). One color for on and off: dark
  on a light page, white on a dark one (the accent was lost on the track when on).
- backgroundStyle.selectedBorderColor: the line of the track when on ("": the same as borderColor). A page that gives
  its own borderColor and no selectedBorderColor keeps that line when on too (the line of "ozden" when on is for
  its own colors).
- backgroundStyle.left, top, width, height: a track of another size than the box (Ex: "float").
- buttonStyle.shadow / buttonStyle.selectedShadow: the shadow of the knob when off / on.

USAGE:
const toggle = Toggle({ value: 1, onChange: (self) => println(self.value) });
toggle.switch();
toggle.setValue(0);                             // onChange is called
toggle.setValue(1, 1);                          // silent: onChange is not called
toggle.setBackgroundSelectedColor("tomato");
Toggle({ styleName: "classic" });
Toggle({ styleName: "classic", backgroundStyle: { selectedColor: "#6AC966" } }); // A green classic toggle
Toggle({ styleName: "outline" });
Toggle({ onMark: "check", offMark: "cross", markPlace: "knob" });
Toggle({ styleName: "label", onMark: "AÇIK", offMark: "KAPALI", width: 92 }); // A param you give wins.
Toggle({ styleName: "badge", animated: 0 });    // No motion
```
