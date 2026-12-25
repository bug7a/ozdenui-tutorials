# SettingsRow

A row of a settings page: a title, a small text that fades in and out, and a control (a switch, a stepper) or an arrow at the right; bands between the groups. For a mobile app with a 600 px design (page.fit(600, 800)): on a normal page its sizes are too big.

- file: `_basic/comp/settings-row.js`
- examples: `_basic/examples/settings-row.htm`

## SettingsRow

`_basic/comp/settings-row.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `width: "100%"`
- `height: 100`
- `color: "white"`: The background of the row
- `titleText: ""`
- `descriptionText: ""`: The small text under the title. "": the title stands in the middle (setDescriptionText)
- `titleColor: Black(0.8)`: Ex: "orangered" for a row that deletes something (setTitleColor)
- `control: null`: function (row): the objects made in it stand at the right (Ex: a Toggle). Its result: row.controlObject
- `arrow: 0`: 1: a chevron at the right (a row that opens a page: give it onClick)
- `onClick: null`: function (self, event): the row can be clicked (role "button", Enter / Space)
- `style: { layout, title, desc, arrow, line, focus, motionTime }`

Functions: `setTitleText(text)`, `setDescriptionText(text)`, `setTitleColor(color)`

Of the component: `SettingsRow.createSection(titleText, params = {})`

## Notes of its source

```text
SettingsRow - v26.11

A ROW OF A SETTINGS PAGE of a mobile app.
- The sizes are px of a 600 px design: the page is fitted with page.fit(600, 800), like the mobile template
  (04-templates/mobile-app-template/classic).
- A white row, 100 px high, a thin line at the bottom. A title (20 px) at the left; with a small text (descriptionText,
  one line, "..." at its end) the title stands 14 px over the middle and the small text 14 px under it.
- setDescriptionText(text): the small text fades in or out and the title slides to its place (0.3 s; no motion at the
  first view, none with prefers-reduced-motion). The old text stays while it fades out.
- A control at the right: control: function (row) { Toggle({...}); } -> the objects made in it stand in a row at
  the right side, 20 px from the right, in the middle of the row (they need no left / top / right).
- arrow: 1 -> a chevron at the right (drawn in SVG), for a row that opens a page. Give that row an onClick: a row
  with onClick can be clicked (role "button"), Tab reaches it, Enter / Space press it (a focus ring only for the
  keyboard). A click on a control in the row is the control's own (it does not call onClick).
- titleColor: Ex: "orangered" for a row that deletes something.
- SettingsRow.createSection(titleText, params): the band between the groups of rows (Ex: "APPEARANCE").
- The rows go one under the other in a VGroup, or in a ScrollArea when they are taller than the window.

USAGE:
VGroup({ width: "100%", height: "auto", align: "left top", gap: 0 });
    SettingsRow.createSection("APPEARANCE");
    SettingsRow({ titleText: "Dark Mode", descriptionText: "Use interface colors inverted.", control: function (row) {
        Toggle({ width: 60, height: 40, onChange: function (self) { saveDarkMode(self.value); } });
    } });
    const videoRow = SettingsRow({ titleText: "Video Quality", descriptionText: "Remaining disk space: 2.3GB" });
    SettingsRow({ titleText: "Security", arrow: 1, onClick: function (self) { App.open("security"); } });
    SettingsRow({ titleText: "Delete All Downloads", titleColor: "orangered", arrow: 1, onClick: deleteDownloads });
endGroup();
videoRow.setDescriptionText("");          // the small text fades out, the title slides to the middle
videoRow.setTitleColor("orangered");
```
