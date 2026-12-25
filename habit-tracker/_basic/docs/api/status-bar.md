# StatusBar

The thin bar at the bottom of a window: a short message that can go away by itself, a turning circle for a job, small parts that can be clicked. Light and dark themes.

- file: `_basic/comp/status-bar.js`
- examples: `_basic/examples/status-bar.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## StatusBar

`_basic/comp/status-bar.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `width: "100%"`
- `height: 28`
- `messageText: ""`
- `messageTone: ""`: "", "success", "warn", "error", "info"
- `items: []`: [{ key, text, icon, tone, ariaLabel, onClick }, "Text"]
- `busy: 0`
- `ariaLabel: "Status bar"`
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to StatusBar.styles
- `style: { box, layout, message, dot, busy, part, partHover, tones, focus }`: Light style package (default)

Functions: `setMessageText(text, tone = "", showTime = 0)`, `setBusy(value)`, `setItems(items)`, `getItem(key)`, `setItemText(key, text)`, `setItemVisible(key, value)`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
StatusBar - v26.11

UI COMPONENT
- The thin bar at the bottom of a window of a program: a short message at the left ("Saved"), small parts at the
  right ("3 files", "UTF-8", "100%").
- A message can have a tone (a colored dot: success, warn, error, info) and a time: after it the bar goes back to
  its lasting message.
- setBusy(1): a small turning circle in front of the message, while a job runs. (Still when the system asks for
  reduced motion.)
- A part with onClick is a real button (Tab, Enter, Space); a part without it is only a text.
- Stands at the bottom of its Box by itself; in a VGroup it takes its place in the column.
- Style packages: "light" (default), "dark", "minimal", "minimalDark" (a package of params: its height too; setTheme()
  changes only the colors and the shapes). Select with styleName (StatusBar.styles), or later with setTheme().

PART: { key, text, icon, tone, ariaLabel, onClick }
- A string is also accepted: "UTF-8" -> { key: "UTF-8", text: "UTF-8" }
- icon: an SVG text ("<svg ...>", your own code, not a user text), drawn with the color of the text of the part.
- tone: "", "success", "warn", "error", "info": the color of its text.
- onClick: function (self, part) {}: self is the StatusBar.

USAGE:
const bar = StatusBar({
    messageText: "Ready",
    items: [
        { key: "files", text: "3 files" },
        "UTF-8",
        { key: "zoom", text: "100%", onClick: function (self, part) { println(part.text); } },
    ],
});
bar.setMessageText("Ready");                 // the lasting message
bar.setMessageText("Saved", "success", 3000); // for 3 seconds, then "Ready" again
bar.setMessageText("The disk is full", "error"); // stays
bar.setBusy(1);
bar.setItemText("files", "4 files");
bar.setItemVisible("zoom", 0);
bar.setItems(["One", "Two"]);
bar.setTheme("dark");
StatusBar({ styleName: "dark" });
```
