# BottomBar

Mobile app bottom bar built from a JSON list of buttons, with badges; the name of the selected item next to it, over it for a moment or hidden, a color per item, keyboard ready.

- file: `_basic/comp/bottom-bar.js`
- needs: `_basic/comp/badge.js`
- examples: `_basic/examples/bottom-bar.htm`, `_basic/examples/bottom-bar-2.htm`

## BottomBar

`_basic/comp/bottom-bar.js` v26.11

Params:

- `selectedIndex: 0`
- `left: 0`
- `width: "100%"`
- `height: 100`
- `items: []`: [{ iconFile: "home.png", selectedIconFile: "homes.png", text: "Home", color: "#5ABB9F" }] (selectedIconFile, color: optional)
- `onItemClick: function (self, item, index)`
- `hoverEffect: true`: For desktop usage
- `labelMode: "inline"`: "inline": the name next to the selected icon, "float": over it for a moment, "none": no names
- `allowHtml: 0`: 1: the names of the items are HTML (only for your own texts)
- `floatLabelTime: 600`: ms: from the moment the name shows over the selected item to its fade out ("float")
- `badge: { showZero, dotForOne, maxValue, dotSize, style,… }`: The params of the Badge of every item (_basic/comp/badge.js)
- `style: { container, background, layout, icon, label, selectedBox, floatLabel, focus }`

Functions: `refreshOneTime()`, `setBadge(index, value)`, `selectNone()`, `selectByIndex(index)`, `setLabelMode(mode)`, `refresh()`

## Notes of its source

```text
Component: BottomBar - v26.11
Description: Mobile application bottom bar component that creates buttons from a JSON list.

- Design idea from an Instagram post by shahinurstk02

NEEDS: _basic/comp/badge.js (Badge), loaded before the first item is created.
ITEMS: { iconFile, selectedIconFile, text, color }. selectedIconFile is the icon of the selected item ("": its iconFile).

THE NAME OF THE SELECTED ITEM (labelMode):
- "inline" (the default): next to its icon, in the selected box.
- "float": the selected box is only around the icon; the name shows over it in a small pill (style.floatLabel) and
  fades out after floatLabelTime ms. The pill follows the selected box. (Sample: _basic/examples/bottom-bar-2.htm)
- "none": no names.
ITEM COLORS: items[i].color is the color of the selected box behind that item (else style.selectedBox.color).
BADGES: the badge param goes to the Badge of every item (its style is the badgeStyle of Badge). An item shows its
  badge after bar.setBadge(index, value); bar.setBadge(index, "") removes it.
THE SPACE AFTER THE NAME: layout.labelEndSpace (and the empty side of an icon box bigger than its icon) goes after
  the name, so the selected box looks even at both ends.
KEYBOARD AND SCREEN READERS: every item is a button named by its text ("Tab 1"... without a text); the Tab key
  reaches it, Enter / Space choose it like a click.
MOTION: the first view shows at once (also a selectByIndex() of the page at start); a change after it moves.

USAGE:
const bar = BottomBar({
    top: page.height - 100,
    items: [{ iconFile: "home.png", selectedIconFile: "homes.png", text: "Home" }, { iconFile: "search.png", text: "Search" }],
    onItemClick: function (self, item, index) { println(item.data.text); },
});
bar.setBadge(1, 5);
bar.selectByIndex(0);
bar.setLabelMode("float");

// A tab bar: a white bar, a circle in the color of the item behind the selected
// icon, its name over it for a moment, a number badge with a white ring (also "0" and "1").
BottomBar({
    bottom: 0,
    height: 80,
    labelMode: "float",
    items: [{ iconFile: "home.png", text: "Home", color: "#5ABB9F" }, { iconFile: "tasks.png", text: "Tasks" }],
    badge: {
        showZero: 1,
        dotForOne: 0,
        style: { color: "indianred", border: 3, borderColor: "white", textColor: "white" },
        numberStyle: { fontSize: 14, bold: 1, padding: [8, 3], round: 20, top: -10, right: -14 },
    },
    style: {
        container: { gradient: "white" }, // NOTE: gradient is the CSS background of the box: it is written over color.
        background: { gradient: "none", round: 0 },
        layout: { barHeight: 80, padding: 20, itemSpacing: 40, iconGap: 0, selectionPadding: 8 },
        selectedBox: { color: "#141414", border: 0 },
    },
});
```
