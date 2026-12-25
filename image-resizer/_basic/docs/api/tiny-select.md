# TinySelect

Small inline select that fits into a sentence: Theme: Supernova.

- file: `_basic/comp/tiny-select.js`
- examples: `_basic/examples/tiny-select.htm`

## TinySelect

`_basic/comp/tiny-select.js` v24.06

Params:

- `titleText: ""`
- `list: []`: [{ value: "1", label: "(none)" },]
- `onChange: function (self)`: Another item is chosen: self.selectedIndex, self.getSelectedItem() ({ value, label }). Not at create time; setSelectedIndex(index) calls it, setSelectedIndex(index, 1) does not.
- `selectedIndex: 0`
- `fontSize: 20`
- `border: 0`
- `color: "transparent"`: "whitesmoke"
- `round: 3`
- `width: "auto"`
- `height: 50`
- `paddingX: 12`
- `enabled: 1`: 0: it can not be opened, a little transparent (setEnabled)
- `arrowIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`
- `arrowBorder: 0`: 1
- `arrowBorderColor: "rgba(0, 0, 0, 0.2)"`
- `arrowBackgroundColor: "transparent"`: "white"
- `arrowRound: 3`: 30
- `arrowSize: 24`
- `listFontSize: 14`
- `listTextColor: "rgba(0, 0, 0, 0.8)"`
- `listOverTextColor: "indianred"`
- `listBackgroundColor: "whitesmoke"`
- `listBorder: 1`
- `listBorderColor: "rgba(0, 0, 0, 0.6)"`
- `useScrollBar: 1`: basic/scroll-bar.js on a list made shorter to fit the page (when it is loaded before). 0: no bar.
- `emptyText: "Empty"`
- `allowHtml: 0`: 1: titleText, emptyText and the labels of the list are HTML (only for your own texts)
- `invertIconColor: 0`
- `labelBold: 1`
- `labelTextColor: "rgba(0,0,0,0.8)"`

Functions: `setList(list, selectedIndex = 0)`, `setSelectedIndex(index, silent = 0)`, `setTitleText(titleText)`, `setEnabled(value)`, `getSelectedItem()`, `getIndexByValue(value)`, `setColor(color)`

## Notes of its source

```text
Tiny Select - v24.06

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
```
