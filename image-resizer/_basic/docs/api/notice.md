# Notice

A short message in the middle of the screen over a soft cover: five types, an icon, a second line; it goes by itself. The new version of notice (M1).

- file: `_basic/comp/notice.js`
- examples: `_basic/examples/notice.htm`

## Notice

`_basic/comp/notice.js` v26.12

Params:

- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: "100%"`
- `messageText: "No message"`
- `descriptionText: ""`: "": no second line
- `type: "info"`: "info", "warning", "error", "note", "success"
- `iconFile: ""`: "": no icon
- `allowHtml: 0`: 1: the texts are HTML (only for your own texts)
- `displayTime: 2000`: ms; 0: it stays until a click or Escape
- `closeOnClick: 1`
- `onClose: function (self)`
- `styleName: "classic"`: "classic" or a name added to Notice.styles
- `style: { cover, message, text, desc, icon, motion }`: Classic style package

Functions: `close()`

Style packages: `classic`

Of the component: `Notice.show(params = {})`, `Notice.close()`

## Notes of its source

```text
Notice - v26.12

A short message in the middle of the screen over a soft dark cover: "Process completed", "No internet connection".
It comes in, stays a moment (displayTime) and goes. The look:
a round box with a thin line and a soft shadow, a big text, a color by its type, an icon at the left.
- Notice.show({ messageText, descriptionText, type, iconFile, displayTime }) makes it on page. Only one at a time: a new
  notice takes the place of the one that is seen.
- type: "info" (white), "warning" (yellow), "error" (red), "note" (blue), "success" (green). Notice.COLORS
- descriptionText: a smaller second line. The texts are plain text (allowHtml: 1: HTML, only for your own texts).
- A click (on the cover or the message) or Escape closes it before its time. displayTime 0: it stays until then.
- Motion: it grows in from a little smaller with a fade in 0.2 s and goes at once; none with reduced motion.
- Accessibility: role "status" (an error: "alert"), so a screen reader reads it.

USAGE:
Notice.show({ messageText: "Process completed" });
Notice.show({ messageText: "No internet connection.", descriptionText: "Please, try again later.", type: "warning" });
Notice.show({ messageText: "Failed to copy", type: "error", iconFile: "_basic/assets/icons/alert.png" });
const notice = Notice.show({ messageText: "Saving...", displayTime: 0 }); notice.close();
Notice.close(); // the notice that is seen
```
