# LabelEditor

An object based editor: add labels, change their properties in a side panel, save the styles with a name and apply them to other labels.

- file: `_basic/comp/label-editor.js`
- needs: `_basic/comp/side-panel.js`, `_basic/comp/stepper.js`, `_basic/comp/color-picker.js`, `_basic/comp/tabs.js`, `_basic/comp/check-box.js`
- examples: `_basic/examples/label-editor.htm`

## LabelEditor

`_basic/comp/label-editor.js` v26.09

Params:

- `key: "0"`
- `width: 860`
- `height: 540`
- `labels: []`: Start labels: [{ text, fontSize, ... , styleName }]
- `savedStyles: []`: Start styles: [{ name, props: { fontSize, textColor, ... } }] (storageKey wins when it has data)
- `storageKey: ""`: "": the saved styles are not kept. Ex: "label-editor-styles"
- `newLabel: { text, fontSize, textColor, color, bold, italic,… }`: Properties of a new label
- `colorPalette: [ // The colors of the color pickers in the pan…`: The colors of the color pickers in the panel
- `panelWidth: 340`
- `useScrollBar: 1`
- `texts: { title, addButton, empty, panelTitle, text, font… }`
- `onChange: function (self)`: The labels changed. self.getLabels()
- `onSelect: function (self, index)`: index: -1 when nothing is selected
- `onStylesChange: function (self)`: The saved styles changed. self.getSavedStyles()
- `styleName: "light"`: "light" ("classic": its old name), "dark" or a name added to LabelEditor.styles
- `style: { box, header, list, selection, focus, button, secondaryButton, panel, input, chip, sidePanelStyleName, stepperStyleName, tabsStyleName, checkBoxStyleName, selectColorStyleName, sidePanelStyle, stepperStyle, tabsStyle, checkBoxStyle, selectColorStyle, scrollBar }`: Light style package (default)

Functions: `addLabel(props = {}, select = 0)`, `removeLabel(index)`, `duplicateLabel(index)`, `moveLabel(fromIndex, toIndex)`, `selectLabel(index)`, `getSelectedIndex()`, `getLabels()`, `setLabels(list)`, `saveStyle(name, index = -1)`, `applyStyle(name, index = -1)`, `removeStyle(name)`, `getSavedStyles()`, `setSavedStyles(list)`, `refresh()`

Style packages: `light`, `dark`, `classic`

## Notes of its source

```text
LabelEditor - v26.09

UI COMPONENT TEMPLATE
- An object based editor for labels.
- "Add label" adds a label to the list. The labels are stacked one under the other.
- Click a label: the properties panel opens at the right side of the screen (full height, SidePanel).
  Text, font size, bold, italic, alignment, width (auto / full), text color, background, padding,
  corner radius and border are changed there. The panel has no backdrop: another label can be
  clicked while it is open.
- The panel is made of components: SidePanel, Stepper, ColorPicker, Tabs (pill), CheckBox and the
  Input / Button of basic.js.
- Saved styles: give the properties of a label a name and save them. Click a saved style to apply it
  to the selected label. The chips show a preview of each style.
- A style is linked: saving a style again with the same name updates every label that uses it.
  A label that was changed after its style was applied shows "(changed)" in the panel.
- storageKey: "..." -> The saved styles are kept in basic.storage (localStorage) and loaded next time.
- Keyboard: Tab to a label, Enter / Space selects it, Delete removes it, Escape closes the panel.
- getLabels() / setLabels() give and take plain objects, to save the work or to draw it somewhere else.
- The label texts are shown as plain text (not HTML).
- Style packages: "light" (default; the old name "classic" works too), "dark". Select with styleName. (LabelEditor.styles)

NEEDS: basic.js v26.10.27 (its "dark" package is a package of params).
NEEDS (load them before this file):
_basic/comp/side-panel.js, _basic/comp/stepper.js, _basic/comp/color-picker.js, _basic/comp/tabs.js, _basic/comp/check-box.js

USAGE:
const editor = LabelEditor({
    width: 860,
    height: 540,
    storageKey: "my-label-styles",
    onChange: function (self) { println(self.getLabels()); },
});
editor.addLabel({ text: "Monthly report", fontSize: 26, bold: 1 });
editor.saveStyle("Title", 0);            // The style of label 0 is saved as "Title"
editor.addLabel({ text: "Sales" });
editor.applyStyle("Title", 1);           // Label 1 gets the "Title" style
editor.getLabels();                      // [{ text, fontSize, textColor, color, bold, italic, textAlign, fullWidth, padding, round, border, borderColor, styleName }, ...]
editor.remove();                         // Also removes its panel from the page.
```
