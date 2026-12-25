# HoldToConfirmButton

A button that runs only after it is pressed and held; for risky actions like delete.

- file: `_basic/comp/hold-to-confirm-button.js`
- examples: `_basic/examples/hold-to-confirm-button.htm`

## HoldToConfirmButton

`_basic/comp/hold-to-confirm-button.js` v26.01

Params:

- `key: "0"`
- `width: "auto"`
- `height: 50`
- `labelText: "Hold to Delete"`: Hold to Vanish, Hold to Delete
- `completedText: "DELETED"`: Poof! And it's gone.  // DELETED // REMOVED
- `allowHtml: 0`: 1: labelText and completedText are HTML (only for your own texts)
- `iconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`: a bin (a page can give its own picture)
- `holdingIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`: the bin in red while it is held
- `onConfirm: function (self)`
- `onReset: function (self)`
- `holdDuration: 3000`: ms
- `resetDelay: 3000`: ms: the completed text stays this long
- `style: { layout, icon, label, holdingLabel, completedLabel, box, holdingBox, completedBox }`

Functions: `startHold(self, event)`, `cancelHold()`, `onHoldComplete()`, `refresh()`

## Notes of its source

```text
Hold To Confirm Button - v26.01

- A button that runs its action only after it is held down (holdDuration ms): a red layer fills it from the left.
- Released early: the layer goes back. Done: the completed text is shown, resetDelay ms later the button is ready again.

USAGE:
HoldToConfirmButton({
    labelText: "Hold to Delete",
    completedText: "DELETED",
    onConfirm: function (self) { println("deleted"); },
    onReset: function (self) { println("ready again"); },
});


Design inspired by a layout seen on Pinterest
Source: https://tr.pinterest.com/pin/528187862570909645/
```
