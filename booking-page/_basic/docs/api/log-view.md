# LogView

The output of a program: colored lines with their time and level, following the last line. Fast output is drawn in batches. Light and dark themes.

- file: `_basic/comp/log-view.js`
- examples: `_basic/examples/log-view.htm`, `_basic/examples/gallery-styled.htm`

## LogView

`_basic/comp/log-view.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `width: "100%"`
- `height: 260`
- `lines: []`: The first lines: "Text" or { text, level, time }
- `maxLines: 1000`: The oldest lines go. 0: no limit
- `autoScroll: 1`: 1: follows the last line
- `showTime: 1`
- `showLevel: 1`
- `wrapLines: 1`
- `emptyText: "No output yet."`
- `newLinesText: "{count} new"`: The button that goes back to the end
- `levelTexts: { info, success, warn, error, debug }`
- `ariaLabel: "Output"`
- `styleName: "light"`: "light", "dark" or a name added to LogView.styles
- `style: { box, line, area, time, levels, empty, newLines, scrollBar, focus }`: Light style package (default)

Functions: `addLine(text, level = "info", time = "")`, `info(text)`, `success(text)`, `warn(text)`, `error(text)`, `debug(text)`, `clearLines()`, `getText()`, `scrollToEnd()`, `setAutoScroll(value)`, `setShowTime(value)`, `setShowLevel(value)`, `setWrapLines(value)`, `setMaxLines(value)`, `setLevels(levels)`, `setTheme(styleName)`

Style packages: `light`, `dark`

## Notes of its source

```text
LogView - v26.11

UI COMPONENT
- The output of a program: one line for each message, colored by its level (info, success, warn, error, debug),
  with its time and the name of its level.
- It follows the last line. A scroll up stops that (the lines being read stay in place); a small "12 new" button
  goes back to the end. It also waits while a text is selected.
- The texts are shown as they are (never as HTML), they can be selected and copied, and their spaces are kept.
  A text with many lines becomes many lines. A long line wraps under its own text (wrapLines: 0: it does not wrap,
  the view scrolls sideways).
- maxLines: the oldest lines go, so a program that writes for days does not fill the memory.
- A fast program does not draw for each line: the lines that come together are drawn together.
- setLevels(["warn", "error"]) shows only those levels.
- Uses ScrollBar (basic/scroll-bar.js) if the page has loaded it; it works without it too.
- Style packages: "light" (default), "dark". Select with styleName (LogView.styles), or later with setTheme().

USAGE:
const log = LogView({ width: 600, height: 300 });
log.addLine("Reading config.json");
log.success("14 files found");
log.warn("photo.jpg is very large");
log.error("disk.bin can not be read");
log.debug("cache: 31 items");
log.addLine("A line of a level of your own", "myLevel");  // its look: style.levels.myLevel (or info)
log.clearLines();
log.getText();                                            // all the lines that are shown, as a text
log.setLevels(["warn", "error"]);  log.setLevels([]);     // [] : all of them
log.setShowTime(0);
log.setShowLevel(0);
log.setWrapLines(0);
log.setAutoScroll(0);                                     // it does not follow the last line
log.setTheme("dark");                                     // the lines stay
log.scrollToEnd();                                        // goes to the end, and follows again
LogView({ styleName: "dark", lines: ["First line", { text: "Second line", level: "warn" }] });
LogView({ levelTexts: { info: "BİLGİ", warn: "UYARI", error: "HATA" }, emptyText: "Henüz çıktı yok.", newLinesText: "{count} yeni" });
```
