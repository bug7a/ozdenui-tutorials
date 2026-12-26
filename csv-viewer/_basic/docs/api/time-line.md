# TimeLine

A vertical time line of what happened, and when: a dot for every item and a line between the dots; it grows with new items. For the steps of a job and the step of now: StepBar. Light, dark and minimal looks.

- file: `_basic/comp/time-line.js`
- examples: `_basic/examples/time-line.htm`, `_basic/examples/minimal-theme.htm`

## TimeLine

`_basic/comp/time-line.js` v26.09

Params:

- `key: "0"`
- `width: 320`: A number or "100%". (The height always grows with the items.)
- `items: []`: [{ time, text, description, color, key, data }] or ["Order created"]
- `itemGap: 20`: Space between two items. (The line is drawn in it.)
- `dotSize: 12`
- `lineWidth: 2`
- `showLine: 1`: 0: Only the dots.
- `clickableItems: 0`: 1: An item can be clicked. (onClick)
- `enabled: 1`
- `onClick: function (self, item, index)`
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to TimeLine.styles
- `style: { row, dot, line, time, title, description, hover, disabled }`: Light style package (default)

Functions: `setItems(items)`, `getItems()`, `addItem(item)`, `clear()`, `setEnabled(enabled)`, `refresh()`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
Time Line - v26.09

UI COMPONENT TEMPLATE
- A simple vertical time line: a dot for every item and a line between the dots.
- An item has a time, a text and a description. All of them are optional.
- The component grows with its items (height is always "auto"). Put it in a scrolling
  Box or in a VGroup for a long list.
- Every color, size and space is in the style object. Nothing else is needed: no image
  files, no other component.
- What happened, and when: a history that grows (addItem). For the steps of a job and the step of now: StepBar.
- Style packages: "light" (default), "dark", "minimal", "minimalDark". Select with styleName (TimeLine.styles), or
  later with setTheme(). minimal and minimalDark also give the sizes (dotSize, lineWidth, itemGap) the page does not give.

ITEM: { time, text, description, color, key, data } (style.title and style.description are the look of the two texts)
- A string is also accepted: "Order created" -> { text: "Order created" }
- color: The color of the dot of that item. (Empty: style.dot.color)
- key and data are not shown. They come back in onClick.

USAGE:
const timeLine = TimeLine({
    width: 320,
    items: [
        { time: "09:30", text: "Order created", description: "Order #1024 was created." },
        { time: "11:00", text: "Packed", color: "#E0A038" },
    ],
    clickableItems: 1,
    onClick: function (self, item, index) { println(item.text); },
});
timeLine.addItem({ time: "14:20", text: "Sent" });
timeLine.setItems([]);
TimeLine({ styleName: "dark", items: ["Order created", "Packed"] }); // On a dark page
timeLine.setTheme("minimal");
```
