# SparkLineBox

KPI box with a line graph, a trend badge, min/max dots and a hover tooltip.

- file: `_basic/comp/spark-line-box.js`
- examples: `_basic/examples/spark-line-box.htm`

## SparkLineBox

`_basic/comp/spark-line-box.js` v26.12

Params:

- `key: "0"`
- `width: 200`
- `height: 80`
- `titleText: "Sold Items"`
- `valueText: "1.3K"`
- `allowHtml: 0`: 1: titleText, valueText, trendText and the text of valueFormat are HTML (only for your own texts)
- `iconFile: ""`: "": No icon
- `lineColor: "tomato"`
- `values: []`: [10, 20, { value: 15, color: "orange" }]
- `maxPoints: 30`: How many values are shown
- `minValue: null`: null: Auto. 0: The base line is always zero.
- `maxValue: 0`: 0: Auto (the biggest visible value is the top of the graph)
- `curve: "smooth"`: "smooth", "linear"
- `showArea: 1`: 1: Light fill under the line
- `showLastDot: 1`: 1: A dot on the last value
- `showMinMax: 0`: 1: Dots on the smallest and the biggest value
- `showTrend: 1`: 1: Trend badge (last value compared with the first visible value)
- `trendText: ""`: Your own badge text. "": Calculated. (Ex: "▲ 12%")
- `showTooltip: 1`: 1: Tooltip with the value on mouse over
- `animated: 1`: 1: The line moves with a short motion when a value is added.
- `valueFormat: function (value)`: Tooltip text
- `onClick: function (self)`
- `style: { box, text, title, valueText, icon, trend, graph, tooltip }`

Functions: `addValue(value, color)`, `setValues(values)`, `getValues()`, `getLastValue()`, `clear()`, `setTitleText(text)`, `setValueText(text)`, `setIcon(iconFile)`, `setLineColor(color)`, `setMaxValue(maxValue)`, `setMinValue(minValue)`, `setTrendText(text)`, `setMaxPoints(maxPoints)`, `refresh()`

## Notes of its source

```text
SparkLineBox - v26.12

UI COMPONENT TEMPLATE
- An alternative to MiniGraphBox: a small KPI box with a title, a value text, an icon and a line graph (sparkline)
  instead of bars. Same API: addValue, setValues, setTitleText, setValueText, setIcon...
- The line is drawn with SVG (one path for the line, one for the area under it). Objects are created one time,
  only the path data changes. (Fast for live data)
- Trend badge: "▲ 12%" or "▼ 3%", the last value compared with the first visible value. (showTrend, or your own trendText)
- Last value dot, optional min / max dots, and marked values: addValue(95, "red") draws a dot in that color.
- Mouse over: a tooltip shows the value of the nearest point. (showTooltip: 1)
- maxPoints: How many values are kept. New values are added to the right, the first value is removed when it is full.
- minValue / maxValue: 0 or null means auto (the smallest / biggest visible value). minValue: 0 keeps the base line at zero.
- curve: "smooth" or "linear".

VALUE: A number, or { value, color }

USAGE:
const graph = SparkLineBox({ titleText: "Sold Items", valueText: "1.3K", iconFile: "carrot.png", lineColor: "tomato" });
graph.addValue(24);
graph.addValue(95, "red"); // Marked value: a red dot on the line
graph.setValues([10, 20, 15]);
SparkLineBox({ titleText: "CPU", maxValue: 100, minValue: 0, valueFormat: (value) => value + "%" });
```
