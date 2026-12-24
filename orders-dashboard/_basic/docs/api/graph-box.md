# GraphBox

Charts with no library: one file draws them as SVG. Line, area, bar, pie, doughnut, radar, scatter and bubble, with a tooltip, a legend, a table and its themes (light, dark, minimal).

- file: `_basic/comp/graph-box.js`
- examples: `_basic/examples/graph-box.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## GraphBox

`_basic/comp/graph-box.js` v26.12

Params:

- `key: "0"`
- `width: 500`
- `height: 300`
- `type: "line"`: "line", "area", "bar", "pie", "doughnut", "radar", "scatter", "bubble"
- `theme: "light"`: "light", "dark", "auto" (follows the system setting), "minimal", "minimalDark"
- `titleText: ""`
- `subtitleText: ""`
- `labels: null`: ["Jan", "Feb", "Mar"]
- `values: null`: [12, 19, 7] Shortcut: creates one dataset.
- `datasets: null`: [{ label: "2026", data: [12, 19, 7], ...see A DATASET above }]
- `data: null`: { labels, datasets } (Used instead of labels, values and datasets.)
- `legend: "auto"`: "auto" (2+ datasets; a pie: at the right, or at the bottom of a narrow box), "top", "bottom", "left", "right", "none"
- `stacked: 0`: 1: Bars one on the other, lines and areas over each other. The tooltip adds totalText.
- `horizontal: 0`: 1: The values grow to the right. (Long names read better so.)
- `totalText: "Total"`: The last row of the tooltip of a stacked chart. "": No total
- `targetLines: null`: [{ value: 90000, label: "Target", color: "" }] No label: its value. label: "": No text.
- `maxSlices: 8`: A pie, a doughnut: at most this many slices; the smallest ones become "Other". 0: No limit.
- `otherText: "Other"`: The name of that slice
- `centerText: ""`: The big text in the middle of a doughnut. Ex: "1,284"
- `centerSubText: ""`: The small text under it. Ex: "Users"
- `beginAtZero: 1`: 1: The value axis holds 0. (A bar chart always holds it: the length of a bar is its value.)
- `minValue: null`: null: From the values.
- `maxValue: null`: null: From the values. Ex: 100
- `softMinValue: null`: The axis goes at least this low. Unlike minValue, a smaller value still widens it.
- `softMaxValue: null`: The axis goes at least this high. Ex: 260
- `valueStep: 0`: 0: The axis finds its own step. Ex: 1: a line and a text for every whole number.
- `minX: null`: scatter, bubble: the limits of the x axis. null: From the values. (They do not hold 0 by themselves.)
- `maxX: null`
- `sizeText: "Size"`: bubble: the name of its size in the tooltip
- `xAxisText: ""`: A small title under the chart. Ex: "Height (cm)"
- `yAxisText: ""`: A small title at the left of the chart, turned. Ex: "Weight (kg)"
- `showValues: 0`: 1: The values on the chart, only where they fit.
- `tableView: 0`: 1: A table of the values in place of the chart. setTableView()
- `tableHeadText: ""`: The title of the first column of the table
- `useScrollBar: 1`: basic/scroll-bar.js on a long legend and on the table (when it is loaded before). 0: no bar.
- `maxLabels: 0`: At most this many labels on the index axis. 0: As many as fit.
- `curve: "linear"`: "linear", "smooth" (never goes over a value)
- `showPoints: "auto"`: "auto": When there is room for them. 1, 0
- `formatValue: null`: function (value) { return value + " ₺"; } For the tooltip and the value axis.
- `formatX: null`: scatter, bubble: the same for the x axis.
- `locale: ""`: "": The language of the browser. Ex: "tr-TR"
- `maxCount: 0`: addValue(): 0: No limit. Ex: 20 (the first value is removed, for live data)
- `emptyText: "No data"`: In the middle of a chart with no values. "": Nothing
- `animated: 0`: 1: Small motions when the data changes. setAnimated()
- `onClick: function (self, item, event)`: item: { datasetIndex, index, label, value, datasetLabel, dataset }
- `style: { box, colors, title, subtitle, legend, axis, bar, line, target, pie, radar, scatter, values, table, scrollBar, tooltip }`

Functions: `whenReady(func)`, `update()`, `setData(data)`, `setLabels(labels)`, `setDatasets(datasets)`, `setValues(values, datasetIndex = 0)`, `addValue(label, values)`, `addPoint(point, datasetIndex = 0)`, `addDataset(dataset)`, `removeDataset(position)`, `setDatasetVisible(position, visible)`, `setSliceVisible(index, visible)`, `setType(type)`, `setCenterText(text, subText = box.centerSubText)`, `setTitleText(text)`, `setSubtitleText(text)`, `setLegend(legend)`, `setShowValues(value)`, `setTableView(value)`, `getTableData()`, `getCanvas(scale = 2)`, `getImage(imageType = "image/png", scale = 2)`, `download(fileName = "chart.png")`, `setTargetLines(lines)`, `setMaxSlices(count)`, `setStacked(stacked)`, `setHorizontal(horizontal)`, `setAnimated(value)`, `setCurve(curve)`, `setValueLimits(minValue, maxValue)`, `setSoftLimits(softMinValue, softMaxValue)`, `setValueStep(step)`, `setXLimits(minX, maxX)`, `setAxisTexts(xAxisText, yAxisText)`, `setFormatValue(func)`, `setFormatX(func)`, `setTheme(theme)`, `setStyle(style)`

## Notes of its source

```text
GraphBox - v26.12

NEW PROJECTS: the chart of new pages and projects, with theme: "dark" on a dark page. The model
page is _basic/examples/graph-box.htm. A small box with a number and a graph stays MiniGraphBox / SparkLineBox.

UI COMPONENT
- Charts with no library: this one file draws the whole chart as one SVG. No Chart.js, no other file, no internet.
  (An old page of ChartBox, the bridge to Chart.js, can move over: see below.)
- Chart types: "line", "area", "bar" (more than one dataset: bars side by side; stacked: 1 one on the other;
  horizontal: 1 bars that grow to the right), "pie", "doughnut" (the first dataset: a part of the whole), "radar",
  "scatter" and "bubble" (two number axes: data: [{ x: 1, y: 2 }]).
- Light and dark themes ("light", "dark", "auto"), and "minimal", "minimalDark" (the lines of _designs/minimal-theme.htm:
  its colors and its shapes: smaller texts, less round, thin lines). A dataset gets its color from the theme and keeps it,
  also when another dataset is hidden or removed.
- The axis finds clean numbers by itself (0, 20K, 40K...). A label that has no room is skipped (a line chart: time)
  or it turns (a bar chart: every bar needs its name).
- Mouse, touch and keyboard: a tooltip with every dataset at that place. (Left / right arrows, Escape, Enter.)
- The legend hides and shows a dataset (or a slice of a pie) with a click.
- targetLines: a line of a goal or a limit over the chart, with no dataset: [{ value: 90000, label: "Target" }]. The axis
  holds it, and the tooltip shows it next to the values.
- maxSlices: a pie with too many slices can not be read, so its smallest slices become one "Other" slice. The tooltip
  names them and the table keeps every one of them.
- showValues: 1: the values on the chart, only where they fit: at the end of a bar, in a part of a stack, in a slice,
  at the end of a line. A value that has no room stays in the tooltip and in the table.
- setTableView(1): the same values as a table. A chart can not be read by everyone (a color, a screen reader); this
  can. getTableData() gives its rows.
- A long legend and the table scroll, with the bar of basic/scroll-bar.js (v26.12) when it is loaded before, made the
  first time they scroll (useScrollBar: 0 -> no bar).
- getImage() and download("chart.png"): the whole card as a picture.
- animated: 1: a change of the data moves the marks to their new places, a new value of a live chart slides in, the
  tooltip follows softly. No motion at the first view, and none when the system asks for less motion.

USAGE:
const sales = GraphBox({
    width: 500, height: 300,
    type: "bar",
    titleText: "Sales",
    labels: ["Jan", "Feb", "Mar"],
    values: [12, 19, 7], // Shortcut for one dataset. Or: datasets: [{ label: "2026", data: [12, 19, 7] }]
    formatValue: (value) => value + " ₺",
    onClick: (self, item) => println(item.label + ": " + item.value),
});
sales.addValue("Apr", 15);
sales.setTheme("dark");

A SCATTER DATASET: { label: "Group A", data: [{ x: 170, y: 65, label: "Ayşe" }, [182, 80]] }
- A bubble has a size too: { x: 170, y: 65, r: 12 } or [170, 65, 12]. (Its area follows the value.)
- graph.addPoint({ x: 1, y: 2 }, 0) adds a point to a dataset.

A DATASET: { label: "2026", data: [12, null, 7], color: "#2A78D6", type: "line" }
- null in data: no value at that place (a line breaks there).
- color: its own color. colors: [...]: a color for each bar.
- type: "line", "area", "bar" (only this dataset; the others keep the type of the chart: a mixed chart).
- fill: 1 (a soft area under the line), "gradient" (it fades towards the base line). fillTo: "start": the area ends at
  the start of the axis, not at 0. (Ex: a cold room: under 0 an area up to 0 would fill the part over the line.)
- showInLegend: 0: no item in the legend.
- curve: "linear", "smooth". dashed: 1 (Ex: a target). showPoints: 1, 0, "auto". hidden: 1.

MOVING A PAGE FROM ChartBox: the same functions (setType, setValues, addValue, setData, update, setTheme, download...)
and these changes:
- title, subtitle -> titleText, subtitleText. style.chart -> style.colors.
- In a dataset: tension -> curve: "smooth". borderDash -> dashed: 1. pointRadius: 0 -> showPoints: 0.
  borderColor / backgroundColor -> color. fill: true -> fill: 1. ChartBox.gradient() -> fill: "gradient".
- options.scales.y.max -> maxValue. suggestedMax -> softMaxValue. ticks.stepSize -> valueStep.
  options.scales.x.ticks.maxTicksLimit -> maxLabels. options.cutout -> style.pie.hole.
  options.elements.point.radius: 0 -> showPoints: 0. A color for each slice: backgroundColor: [...] -> colors: [...].
  fill: "start" -> fillTo: "start". maxBarThickness -> style.bar.maxThickness. A legend filter -> showInLegend: 0.
- There is no options, plugins and box.chart: this is not Chart.js. A chart with two value axes can not be made, on purpose:
  where two scales meet is free, so it shows a relation that is not in the data. (Two charts, one under the other.)
- "polarArea" is not here yet.

NEEDS: basic.js v26.10.25 (basic.resolveTheme, listenTo, setFocusRing...).
```
