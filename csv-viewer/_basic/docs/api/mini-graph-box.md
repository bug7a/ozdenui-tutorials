# MiniGraphBox

Small KPI box with a title, a value, an icon and a live bar graph.

- file: `_basic/comp/mini-graph-box.js`
- examples: `_basic/examples/mini-graph-box.htm`

## MiniGraphBox

`_basic/comp/mini-graph-box.js` v26.12

Params:

- `key: "0"`
- `width: 200`
- `height: 80`
- `titleText: "Sold Items"`
- `valueText: "1.3K"`
- `allowHtml: 0`: 1: titleText and valueText are HTML (only for your own texts)
- `iconFile: ""`: "": No icon
- `barColor: "tomato"`
- `values: []`: [10, 20, { value: 15, color: "orange" }]
- `maxValue: 0`: 0: Auto (the biggest visible value is the top of the graph)
- `animated: 1`: 1: Bar heights change with a short motion.
- `showTooltip: 1`: 1: the value of the bar under the mouse, in a small box (at once)
- `valueFormat: function (value, index, self)`: The text of the tooltip
- `onClick: function (self)`
- `style: { box, text, title, valueText, icon, bars, tooltip }`

Functions: `addValue(value, color)`, `setValues(values)`, `getValues()`, `getLastValue()`, `clear()`, `setTitleText(text)`, `setValueText(text)`, `setIcon(iconFile)`, `setBarColor(color)`, `setMaxValue(maxValue)`, `refresh()`

## Notes of its source

```text
MiniGraphBox - v26.12

UI COMPONENT TEMPLATE
- A small box with a title, a value text, an icon and a bar graph.
- The title, value text and icon can be changed. (setTitleText, setValueText, setIcon)
- The bar color can be changed. (setBarColor) A value can have its own color too. (addValue(12, "red"))
- New values are added to the right. When the graph is full, the first value is removed
  and all the bars move one step to the left.
- WHY: Bar objects are created one time. Only their heights and colors change. (Fast for live data)
- Bar count: As many bars as fit in the width. It is calculated again when the size changes.
- TOOLTIP ("at once, no delay"): the mouse over the bars shows the value of the bar under it in a
  small box over the bar. The bar is found from the mouse x (the bars are thin), the box follows live values.
  valueFormat(value, index, self) makes its text; showTooltip: 0 turns it off.

VALUE: A number, or { value, color }

USAGE:
const graph = MiniGraphBox({ titleText: "Sold Items", valueText: "1.3K", iconFile: "carrot.png", barColor: "tomato" });
graph.addValue(24);
graph.addValue(30, "orange");
graph.setValues([10, 20, 15]);
MiniGraphBox({ valueFormat: function (value) { return value + " items"; } });
```
