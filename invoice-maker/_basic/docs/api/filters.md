# Filters

A filter menu: a button and a panel with a search field, groups of check boxes, the number of the selected options and Clear all. In the page or as a popup.

- file: `_basic/comp/filters.js`
- uses when loaded: `_basic/comp/search-input.js` (the look of the search box), `_basic/comp/check-box.js` (the look of the options)
- examples: `_basic/examples/filters.htm`

## Filters

`_basic/comp/filters.js` v26.12

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `width: 380`: The width of the panel (the button stands at its right)
- `height: "auto"`: The button and the panel
- `panelHeight: 620`
- `panelOpened: 1`: 0: only the button; a click opens the panel
- `panelMode: "inline"`: "inline": the panel is under the button, in the layout of the page (it moves the objects under it). "popup": the panel opens over the page, under the right edge of the button (above it, when there is no space below); a click outside it or Escape closes it.
- `buttonText: "Filters"`
- `searchPlaceholder: "Search"`
- `selectedText: "Selected"`
- `clearText: "Clear all"`
- `noResultText: "No results"`
- `sections: []`: [{ key, text, opened, options: [{ key, text, checked }] or ["text"] }]
- `animated: 0`: 1: the panel and an opened section come in, the arrows turn (box.setAnimated(0/1))
- `searchInputParams: { styleName, width, height, fontSize, searchIconS… }`: The search field: the params of its SearchInput (_basic/comp/search-input.js). Its placeholder is searchPlaceholder; its animated is the animated of Filters (unless it is given here).
- `checkBoxParams: { styleName: "light", style: {} }`: The check boxes: the params of every CheckBox (_basic/comp/check-box.js). The row look is style.row and the checked mark is the accent; a style given here wins. Their animated is the animated of Filters (unless it is given here).
- `onChange: function (self)`: The selection changed: self.getSelected(). (Not at create time, not with silent: 1)
- `onPanelToggle: function (self)`: The panel opened / closed: self.panelOpened
- `styleName: "light"`: "light" or a name added to Filters.styles
- `style: { accentColor, textColor, softTextColor, fontSize, button, buttonIcon, panel, field, header, row, check, badge, footer, listGap, scrollBar }`: Light style package (default)

Functions: `getSelected()`, `getSelectedCount()`, `setSelected(sectionKey, optionKeys, silent = 0)`, `clearAll(silent = 0)`, `setSectionOpened(sectionKey, isOpened)`, `setSections(sections)`, `search(text)`, `openPanel()`, `closePanel()`, `togglePanel()`, `setPanelOpened(isOpened, silent = 0)`, `setButtonText(text)`, `setAnimated(value)`

Style packages: `light`

## Notes of its source

```text
Filters - v26.12

UI COMPONENT
- A filter menu: a "Filters" button, and under it a panel with a search field, groups of options with check
  boxes and a footer with the number of the selected options and "Clear all".
- The groups (sections) open and close (a click, or Enter / Space on the title); the search shows the options with
  the text; every change of the selection goes to onChange (not at create time, not with silent: 1).
- The fields of the kit: the search field is a SearchInput (_basic/comp/search-input.js, its
  params: searchInputParams, "ozden" by default) and every option is a CheckBox (_basic/comp/check-box.js, its params:
  checkBoxParams, "light" by default; the row is the check box, its checked mark takes the accent). Load them
  before this file; without them a plain field and a plain check are drawn.
- animated: 1: the panel and an opened section come with a fade and a short slide (they go faster),
  the arrows turn with a small spring, and the search field and the check boxes get their own motions (SearchInput,
  CheckBox). Nothing moves at the first view; off when the system asks for reduced motion. setAnimated(0/1).
- The icon of the button is two-tone: sliders on a light box, in the accent (style.buttonIcon).
- Style packages: "light" (default). Select with styleName. (Filters.styles)

USAGE:
const filters = Filters({
    sections: [
        { key: "type", text: "Type", opened: 1, options: [
            { key: "car", text: "Car" },
            { key: "truck", text: "Truck", checked: 1 },
        ] },
        { key: "status", text: "Status", opened: 0, options: ["Online", "Offline"] }, // a text: its key is the text
    ],
    onChange: function (self) { println(JSON.stringify(self.getSelected())); }, // { type: ["truck"], status: [] }
});
filters.setSelected("status", ["Online"]);  // onChange is called; setSelected("status", ["Online"], 1): silent
filters.clearAll();
filters.setSectionOpened("status", 1);
filters.openPanel(); filters.closePanel(); filters.togglePanel();
filters.search("tru");                       // the search field does it too
filters.setSections([...]);                  // new data (the selection comes from the data)
Filters({ panelOpened: 0 });                 // only the button: a click opens the panel
Filters({ panelMode: "popup", panelOpened: 0 }); // the panel opens over the page; a click outside / Escape closes it
Filters({ style: { accentColor: "#2E7D5B" } }); // change only some keys of the style
Filters({ animated: 1 });                    // the motions (filters.setAnimated(0) stops them)
Filters({ checkBoxParams: { styleName: "modern" }, searchInputParams: { styleName: "light" } });
```
