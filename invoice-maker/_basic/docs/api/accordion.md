# Accordion

Sections that fold: a title row and the objects under it, one or more open, with a note, an icon and the keyboard. A closed section keeps its objects. Light and dark themes.

- file: `_basic/comp/accordion.js`
- examples: `_basic/examples/accordion.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## Accordion

`_basic/comp/accordion.js` v26.12

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: "auto"`: "auto": it grows with its open sections. A number or "100%": the sections scroll inside it.
- `sections: []`: [SECTION] (See A SECTION above)
- `multiple: 1`: 1: more than one section can be open. 0: a section that opens closes the others.
- `arrowSide: "right"`: "right", "left": where the arrow of a row is
- `enabled: 1`
- `animated: 0`: 1: the arrow turns, the objects of a section fade in. setAnimated()
- `useScrollBar: 1`: basic/scroll-bar.js (when it is loaded), with a height that is not "auto". 0: the scrollbar of the browser.
- `onToggle: function (self, section)`: section.key, section.opened. (Not at create time, not with silent: 1)
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to Accordion.styles
- `style: { box, row, title, note, icon, arrow, line, content, disabled, focus, scrollBar }`: Light style package (default)

Functions: `open(key, silent = 0)`, `close(key, silent = 0)`, `toggle(key, silent = 0)`, `openAll(silent = 0)`, `closeAll(silent = 0)`, `isOpen(key)`, `getOpenKeys()`, `getSection(key)`, `getContent(key)`, `startSection(key)`, `endSection()`, `addSection(section)`, `removeSection(key)`, `setSections(sections)`, `setSectionText(key, text)`, `setSectionDescription(key, text)`, `setSectionEnabled(key, value)`, `setEnabled(value)`, `setAnimated(value)`, `focus(key)`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
Accordion - v26.12

UI COMPONENT
- Sections that fold: a row with a title, and under it the objects of the section. (Advanced settings in a small window,
  the groups of a long form, questions and answers.)
- multiple: 1 (default): more than one section can be open. 0: a section that opens closes the others.
- A closed section keeps its objects: they keep their sizes, and can be made or changed while it is closed. It is only out
  of sight and out of the reach of the keyboard. WHY not display: none: objects made in a hidden group are not in its flow.
- height: "auto" (default): it grows with its open sections. A number or "100%": the sections scroll inside it.
- Keyboard: Tab comes to the rows; Enter or Space opens and closes; ArrowUp, ArrowDown, Home and End move between the rows.
- animated: 1: the arrow turns, and the objects of a section fade in when it opens. Nothing moves at the first view, and
  nothing with reduced motion. (_basic/docs/basic-js-animated-rules.md: the height does not move.)
- Style packages: "light" (default), "dark", "minimal", "minimalDark". Select with styleName (Accordion.styles), or later
  with setTheme().

A SECTION: { key, text, description, iconFile, icon, opened, enabled, data }
- A text is also accepted: "General" -> { key: "General", text: "General" }. Without a key: its text is its key.
- text, description: plain text (never read as HTML). description: a soft text at the end of the row (Ex: "3 files").
  style.title and style.note are their look.
- icon: an SVG text (your own code, not a user text): it takes the color of style.icon (use stroke="currentColor" or
  fill="currentColor"). iconFile: an image file.
- opened: 1 -> open at the start. enabled: 0 -> it does not open or close with the mouse and the keyboard.
- data: anything of yours.

USAGE:
const settings = Accordion({
    sections: [{ key: "general", text: "General", opened: 1 }, { key: "advanced", text: "Advanced", description: "2 items" }],
    onToggle: function (self, section) { println(section.key + ": " + section.opened); },
});
settings.startSection("general");
    Label({ text: "The objects of this section, one under the other." });
settings.endSection();
createIn(settings.getContent("advanced"), function () { SmartButton({ labelText: "Reset" }); });
settings.open("advanced");             // onToggle is called
settings.close("advanced", 1);         // silent
settings.toggle("general");
settings.isOpen("general");
settings.getOpenKeys();                // ["general"]
settings.addSection({ key: "more", text: "More" });
settings.setSectionDescription("more", "New");
settings.setTheme("dark");
Accordion({ multiple: 0, sections: ["One", "Two"], styleName: "dark", animated: 1 });
```
