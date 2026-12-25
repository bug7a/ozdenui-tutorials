# ProgressBar

Horizontal progress bar with a title and a value text; determinate or indeterminate. Two parts (70 + 5) in their own colors, moving stripes, limit lines and a dark track.

- file: `_basic/comp/progress-bar.js`
- examples: `_basic/examples/progress-bar.htm`, `_basic/examples/progress-bar-ozden.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## ProgressBar

`_basic/comp/progress-bar.js` v26.12

Params:

- `key: "0"`
- `width: 320`
- `height: "auto"`
- `value: 0`: 0 - maxValue
- `secondValue: 0`: A second part after the value (value + secondValue <= maxValue). 0: none
- `maxValue: 100`
- `stripes: 0`: 1: moving stripes on the value part
- `secondStripes: 0`: 1: moving stripes on the second part
- `limits: []`: Lines at these values: [80] or [{ value: 80, color: "indianred" }]
- `darkTrack: 0`: 1: the track in the colors of style.darkTrack (the bars keep theirs)
- `indeterminate: 0`: 1: Progress is not known, show a moving bar.
- `status: "normal"`: "normal", "success", "error"
- `titleText: ""`
- `allowHtml: 0`: 1: titleText and the text of valueFormat are HTML (only for your own texts)
- `valuePosition: "top"`: "top", "right", "none" (Only at create time)
- `valueFormat: function (self)`: Returns the value text.
- `onChange: function (self)`: self.value
- `onComplete: function (self)`: Called once when the value reaches maxValue.
- `styleName: "light"`: "light" ("classic": its old name), "dark", "modern", "ozden", "ozdenDark", "minimal", "minimalDark" or a name added to ProgressBar.styles
- `style: { layout, track, darkTrack, bar, secondBar, stripes, limit, successBar, errorBar, title, valueText, indeterminate }`: The base of every package (a thin dark bar on a light gray track): a package changes only some keys

Functions: `getPercent()`, `setValue(value, silent = 0)`, `setSecondValue(value)`, `setValues(value, secondValue, silent = 0)`, `setStripes(value)`, `setSecondStripes(value)`, `setDarkTrack(value)`, `setLimits(limits)`, `addValue(step = 1)`, `setMaxValue(value)`, `setIndeterminate(indeterminate)`, `setStatus(status)`, `setTitleText(text)`, `reset()`, `refresh()`

Style packages: `light`, `dark`, `ozden`, `ozdenDark`, `modern`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Progress Bar - v26.12

UI COMPONENT TEMPLATE
- A horizontal progress bar with a title and a value text.
- Determinate: value / maxValue (smooth animation when the value changes).
- Indeterminate: a moving bar, when the progress is not known. (Ex: "Connecting...")
- Status colors: "normal", "success", "error".
- Value text position: "top" (right of the title), "right" (right of the bar), "none".
- TWO PARTS: secondValue is a second part after the value (Ex: 70 done + 5 on the way);
  its own color (style.secondBar). The value text and onComplete are of the value only. It is drawn from 0 under the
  bar: a second part that is not transparent ("ozden") looks like a second bar next to it; bar.joinEdge: 0 leaves
  out the edge of the bar between them, the two colors meet ("ozden").
- STRIPES: stripes: 1 (the value) and secondStripes: 1 (the second part) draw light diagonal stripes that move
  slowly (a job is running); setStripes() / setSecondStripes(). Still with prefers-reduced-motion. (style.stripes)
- LIMITS: limits: [80] or [{ value: 30, color: "#7BA7D9" }, { value: 80, text: "80" }]: marks at these values (in
  the units of value / maxValue), a text under a mark (style.limit); setLimits(). limit.shape "line": a line over the
  bar, a little longer than it; "dot" ("ozden"): a dot inside the track that has the color of
  the part under it (limit.barColor on the bar, secondBarColor on the second part, color on the track; on a dark
  track darkTrack.limitColor), half and half while the end of the bar goes over it. The own color of a limit is
  its color on the track. limit.dotOpacity: every dot ("ozden": 0.85).
- Style packages: "light" (default; the old name "classic" works too) and "dark" (the light and dark look of the kit: a
  thin round track of 10 px with no edge, the bar in the accent: _designs/progress-bar.htm), "modern", "ozden" (the bar is a cyan SmartButton
  ozden, with its edge and its line at the bottom; a round track, the second part a light bar next to it; a dark
  limit line with a text). "ozdenDark" (for a dark page). Select with styleName.
  (ProgressBar.styles)
- THE ENDS: an end of a bar at an end of the track is as round as the track; an end in the middle of the track has
  style.bar.innerRound ("": as round as the track; "ozden": 0, straight).
- A DARK TRACK: darkTrack: 1 gives the track the colors of style.darkTrack (#242424 with a faint white edge;
  "ozden": Black(0.85) with no edge); the bars keep theirs. setDarkTrack().
- THE TRACK of the base (ProgressBarDefaults.style): 16 px, #F2F2F2, a 2 px light gray edge, round 4 ("light",
  "dark" and "modern" have their own: 10 px, no edge, round ends; "ozden" has round ends).
- Everything is drawn with code (no image files needed).

NOTE: _basic/comp/line-progress-bar.js (vertical lines style) is named LineProgressBar, so both can be loaded on the same page.
```
