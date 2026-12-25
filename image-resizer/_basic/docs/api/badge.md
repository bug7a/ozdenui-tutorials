# Badge

Notification badge on an object: a dot or a number; 0 and 1 can be shown as numbers, and the dot and the number can have their own look; style packages ozden (the default), light and dark.

- file: `_basic/comp/badge.js`
- examples: `_basic/examples/badge.htm`

## Badge

`_basic/comp/badge.js` v26.11

Params:

- `key: "0"`
- `value: 0`
- `maxValue: 99`
- `showPlus: 1`: 1: over maxValue -> "99+"
- `showZero: 0`: 1: 0 is shown as "0" (0: hidden)
- `dotForOne: 1`: 1: a dot for 1, 0: the number "1"
- `dotSize: 10`
- `badgeStyle: { color, border, borderColor, textColor }`: The dot and the number (Ex: a white ring: border: 3, borderColor: "white")
- `dotStyle: {}`: Only the dot, over badgeStyle: top, right...
- `numberStyle: {}`: Only the number, over badgeStyle: fontSize, bold, padding, round, top, right...
- `styleName: "ozden"`: "ozden", "light", "dark" or a name added to Badge.styles
- `style: {}`: WHY: the look is in the params above; the packages are packages of params (see Badge.styles).

Functions: `setValue(value)`, `getValue()`, `show()`, `hide()`, `getState()`, `isVisible()`, `setState(state)`

Style packages: `ozden`, `light`, `dark`

## Notes of its source

```text
Badge - v26.11

UI COMPONENT
- A notification badge on an object: it covers its container (100%) and shows a dot or a number at its top
  right corner.
- 0: hidden (showZero: 1 -> "0"), 1: a dot (dotForOne: 0 -> "1"), more: the number (over maxValue: "99+").
- "", null or undefined: no value, hidden (also with showZero: 1). getValue() gives 0 for it.
- badgeStyle is the look of the dot and the number; dotStyle changes only the dot and numberStyle only the number
  (over badgeStyle).
- Style packages (styleName): "ozden" (the default: an indianred mark with a thin dark edge, a dark number),
  "light" and "dark" (the look of the kit: a pill in the danger color with a white bold number, a circle for one
  digit, a ring in the color of the page around it). Badge.styles. A param you give wins over the package.

USAGE:
const badge = Badge({ value: 5 }); // In the object that gets the badge (or: box.add(badge))
badge.setValue(0); // hidden
badge.setValue(1); // a dot
badge.setValue(12); // the number

Badge({ styleName: "light", value: 5 }); // the look of the kit ("dark" on a dark page)

// A number with a white ring, also for 0 and 1:
Badge({
    value: 0,
    showZero: 1,
    dotForOne: 0,
    badgeStyle: { color: "indianred", border: 3, borderColor: "white", textColor: "white" },
    numberStyle: { fontSize: 14, bold: 1, padding: [8, 3], round: 20, top: -10, right: -14 },
});
// NOTE: A number that stands out of the corner (top / right < 0) needs a container with clipContent: 0.
```
