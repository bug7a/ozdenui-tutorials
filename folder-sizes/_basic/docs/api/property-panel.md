# PropertyPanel

A design tool style property inspector at the right side, built from a JSON: numbers, selects, segmented buttons, toggles and constraints, with change events.

- file: `_basic/comp/property-panel.js`
- uses when loaded: `_basic/comp/context-menu.js` (the menu of a color, with its submenu)
- examples: `_basic/examples/property-panel.htm`

## PropertyPanel

`_basic/comp/property-panel.js` v26.12

Params:

- `key: "0"`
- `width: 240`
- `data: {}`: tabs, activeTab, headerTitle, headerItem, title, titleActions, sections, footer, empty (See the USAGE above)
- `opened: 1`: 1: Open at create time.
- `onChange: function (self, change)`: Every change: { kind, key, value, oldValue, item, sectionKey }
- `palettes: null`: The color groups of the color picker: [{ key, name, colors, canAdd, emptyText }] or function (panel) -> that
- `recentColorsKey: ""`: The recent colors of the color picker are kept in basic.storage with this key. "": only until the page closes.
- `pickColor: null`: function (panel, done): the eyedropper where the browser has none (VS Code, Safari, Firefox): the page
- `style: { panel, grid, text, sectionTitle, tab, field, segmented, button, accent, menu, constraints, alignGrid, textarea, colorPicker, empty, swatch, scrollBar }`: lets the user pick a color itself and calls done("#RRGGBB") (done("") : nothing was picked)

Functions: `setData(data)`, `getData()`, `getValues()`, `getValue(key)`, `setValue(key, value, silent = 0)`, `openColorPickerFor(request)`, `buildColorStrip(request)`, `isColorPickerOpen()`, `closeColorPicker()`, `isPopupElement(element)`, `setValues(values, silent = 0)`, `setEnabled(key, enabled)`, `setItemVisible(key, visible)`, `getItem(key)`, `setTitle(text)`, `setActiveTab(key, silent = 0)`, `listen(fn)`, `open()`, `close()`, `toggle()`

## Notes of its source

```text
PropertyPanel - v26.12

UI COMPONENT TEMPLATE
- A property inspector at the right side of the screen, like the "Design" panel of design tools.
  Full height, 240 px wide (width), in the dark look of the kit: its warm dark, fields with a thin line, the
  accent #65A293, the titles of the sections in small capitals and a line under the chosen tab (style.tab.look:
  "pill" puts a field behind it; style.sectionTitle.uppercase: 0 writes the titles as they are).
- Built from a JSON (data): header tabs, a title with action icons, and sections of items.
  footer: one more section, fixed at the bottom (out of the scrolling part). Ex: a note field.
  A section with mark: 1 has a line in the accent color at its left (style.panel.markWidth): a place the eye
  finds again (Ex: Size and Position). WHY a line: a lighter background is too weak, an inverted one too strong.
  headerTitle: a name at the left of the header; the tabs and the headerItem come next to it.
  empty: { icon, title, text, hints: [{ keys, text }] } -> a page in the middle in place of the sections
  (Ex: nothing is selected).
  Each item has a type, a key, a value and its own settings. Every item type is a small object
  built by its own function (see *** ITEM TYPES):
    number     -> [X  396]  prefix text or icon (drag the prefix to change the value; prefixWidth for a word), unit, min, max, step, autoText
                  prefixClick: a click on the prefix (not a drag) gives this value, like a pick of the menu of a combo;
                  the prefix lights up under the mouse (Ex: "Left" -> the value "__side:right")
                  parseText(text): a text that is not a plain number goes to it; it returns the value ("100%", "auto")
                  or undefined (the old value comes back). A text value is shown as it is.
                  commaIsList: 1 -> a comma separates values ("12,0" goes to parseText as a list), it is not a decimal comma.
                  textToNumber(value): the number of a text value, to drag or step it (Ex: "100%" -> its width in px).
                  button: { icon, hint } -> [P  14, 10  ▢] a small button at the end of the field (also of a text). Its
                  click sends { kind: "action", key, value: "button", field } (field: the field, Ex: to open an editor
                  of the value at its height). So do a click on the prefix (not a drag; without prefixClick) and Alt+Down.
    text       -> [ name ]  a text field
    textarea   -> a text of more lines (rows: 2). caption: the first line of the placeholder (it goes while writing). Saved on blur or Cmd/Ctrl+Enter.
    select     -> [ Left ⌄]  a menu of options, optional icon, look: "plain" (no background)
    combo      -> [16  | ⌄]  a number field and a menu of preset values
    segmented  -> [≡|≡|≡]  icon or text buttons. With a value: one is selected. Without: action buttons.
    iconButton -> [◎]  an action, or a toggle (toggle: 1, value true/false)
    constraints-> Horizontal and vertical selects and the constraints diagram. value: { horizontal, vertical }
    alignGrid  -> a 3x3 grid of the places of the content (the align of a group). value: "left top", "center"...
    color      -> [■ #3871E0 | 100%]  a swatch, the color text and its opacity. A click on the swatch opens the
                  color picker (at the left of the panel): saturation / brightness, hue, opacity, the eyedropper (the browser's, or pickColor of the page)
                  (Chrome), the color text, and the color groups (palettes) under them.
                  palettes (a param of the panel): [{ key, name, colors, canAdd, emptyText }] or function (panel) -> that.
                  colors: ["#FFFFFF", { value: "var(--color-primary)", color: "#3871E0", hint: "Primary" }, ...]
                  canAdd: 1 -> an editable group: a + button adds the current color: change { kind: "addColor", key: palette key, value };
                  its colors are put in order by dragging: { kind: "orderColors", key, value: [the values in the new order] }.
                  A right click on a color: "Copy to ›" an editable group (they open at its side; addColor), "Delete" from an editable group
                  ({ kind: "removeColor", key, value }) or from Recent. A color with fixed: 1 is not moved (it can be deleted).
                  presets (of the item, old): shown as the first palette, "Presets".
                  Also: the color before / now (a click on "before" goes back), HEX / RGB / HSL text, and the
                  recent colors (recentColorsKey: kept in basic.storage).
                  The ticks before "Recent" and the group name: their colors are shown under every color field of
                  the panel (Recent | the selected group, two rows, "+N" shows the others); a click on one gives it to
                  the field, a right click opens the same menu (Copy to, Delete; a ContextMenu with a submenu when
                  _basic/comp/context-menu.js is loaded). Kept with recentColorsKey.
- Items of a row: put them in an array. span: 1 (one column), 2 (two columns), "full", or a width in px (a
  number over 2: Ex: a switch of 100 and a field of 108 fill a row with the gap). An iconButton takes the
  small last column. label: the caption above the item.
- Listen to every change from outside: onChange(panel, change) or panel.listen(fn): fn(panel, change) (returns a remover).
  change = { kind: "value" | "action" | "tab" | "addColor" | "removeColor" | "orderColors", key, value, oldValue, item, sectionKey }
  The panel keeps the values: getValues(), getValue(key), getData() (the JSON with the current values).
- openColorPickerFor(request): the same color picker (its groups, its recent colors) for a color that is not an item of
  the panel. Ex: a parameter of a component, a cell of a table. The title of the picker moves it (a double click on it: back).
- buildColorStrip(request): the colors under a color field (the ticks of the picker) for such a color.
- setValue(key, value, silent) changes an item from outside (Ex: another object was selected).
- It is always created on the page (whatever container is open) and opened at the right side.
  open() / close() / toggle() slide it. (Not show / hide: those are basic.js methods.)
- The menus (select, combo) are created on the page and removed with the panel.

USAGE:
const panel = PropertyPanel({
    data: {
        tabs: [{ key: "properties", text: "Properties" }, { key: "events", text: "Events" }],
        activeTab: "properties",
        title: "Label",
        sections: [
            { key: "position", title: "Position", items: [
                [{ key: "x", type: "number", label: "Position", prefix: "X", value: 396 },
                 { key: "y", type: "number", prefix: "Y", value: 668 }],
                { key: "rotation", type: "number", label: "Rotation", icon: "angle", value: 0, unit: "°" },
            ] },
        ],
    },
    onChange: function (self, change) { println(change.key + " = " + change.value); },
});
panel.setValue("x", 400, 1);        // silent
panel.getValues();                  // { x: 400, y: 668, rotation: 0 }
```
