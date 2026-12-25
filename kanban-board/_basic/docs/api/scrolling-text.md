# ScrollingText

A one line text that slides to show its end when it does not fit: always, or only under the mouse.

- file: `_basic/comp/scrolling-text.js`
- examples: `_basic/examples/scrolling-text.htm`

## ScrollingText

`_basic/comp/scrolling-text.js` v26.12

Params:

- `width: 200`
- `height: "auto"`: As high as the text (with the padding)
- `labelText: ""`
- `allowHtml: 0`: 1: the text is HTML (only for your own texts)
- `mode: "always"`: "always": it slides again and again; "hover": only while the mouse is over it
- `speed: 40`: px in a second
- `waitTime: 1.2`: s: at the start and at the end (the longest wait: a short slide waits less)
- `minWaitTime: 0.5`: s: the wait of a very short slide (a few hidden letters are read quickly, but not in a blink)
- `fullWaitDistance: 120`: px: a slide this long (or longer) waits the whole waitTime; a shorter one waits less
- `styleName: "classic"`: "classic" or a name added to ScrollingText.styles
- `style: { box, label, fade }`

Functions: `setLabelText(text)`, `refresh()`

Style packages: `classic`

## Notes of its source

```text
Scrolling Text - v26.12

A one line text that slides to show its end when it does not fit in its box (a long name, a title, a cell).
The text waits at its start, slides to its end, waits, and goes back.
- mode "always": it slides again and again (the faded edges show that there is more text).
- The edges: the left one is clear while the text is at its start, the right one fades where the text goes on; at
  the end the text slides a little more (fade.width), so its last letters are clear too.
- mode "hover": "..." at the end while it waits. The mouse comes: the right edge fades over the "..." (0.3 s), then
  the whole text slides at once; the mouse leaves: it goes back in 0.3 s and "..." comes again
  (Ex: the cells of _basic/comp/tiny-table.js).
- A text that fits never moves. The speed is in px per second, so a long text takes longer, not faster.
- The texts are plain text; allowHtml: 1 lets them be HTML (only for texts of your own code).
- No motion when the system asks for reduced motion: the text ends with "...".

USAGE:
ScrollingText({ width: 200, labelText: "Start. Vegetables are healthy. End." });
ScrollingText({ width: 120, labelText: "A long name of a file.pdf", mode: "hover" });
ScrollingText({ width: 200, labelText: "A long title", waitTime: 2, minWaitTime: 0.8, fullWaitDistance: 200 });
text.setLabelText("Another text");
```
