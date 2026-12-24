# PageHeader

The header of a page that slides in over the tabs of a mobile app: a small back link over a big title. For a mobile app with a 600 px design (page.fit(600, 800)): on a normal page its sizes are too big.

- file: `_basic/comp/page-header.js`
- examples: `_basic/examples/page-header.htm`

## PageHeader

`_basic/comp/page-header.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`: The header stands at the top of its container (a page)
- `top: 0`
- `width: "100%"`
- `height: 105`
- `color: "white"`: The background of the header
- `titleText: ""`
- `backText: "Back"`: The text of the back link (Ex: the name of the page it goes back to)
- `showBack: 1`: 1: the back link over the title (setBackVisible)
- `backColor: "#689BD2"`: The drawn chevron and the text of the back link
- `backIconFile: ""`: "": a chevron drawn in SVG in backColor
- `onBack: function (self)`: The back link is clicked (or pressed with Enter / Space)
- `style: { layout, back, title, line, focus }`

Functions: `setTitleText(text)`, `setBackText(text)`, `setBackVisible(value)`

## Notes of its source

```text
PageHeader - v26.11

THE HEADER OF A PAGE THAT SLIDES IN OVER THE TABS of a mobile app.
- The sizes are px of a 600 px design: the page is fitted with page.fit(600, 800), like the mobile template
  (04-templates/mobile-app-template/classic).
- A white header, 105 px high, a thin soft line at the bottom.
- A small back link at the top left: a chevron and a text ("Back", or the name of the page under it: "Settings"),
  in a soft blue. It can be clicked (a bigger place than it looks, for a finger), Tab reaches it, Enter / Space
  press it (role "button", a focus ring only for the keyboard).
- A big title (28 px, bold) under it, at the left; a long title ends with "...".
- The chevron is drawn in SVG in backColor, or your own file (backIconFile).

USAGE:
const header = PageHeader({ titleText: "Security", backText: "Settings", onBack: function (self) { App.goBack(); } });
header.setTitleText("Privacy");
header.setBackText("Back");
header.setBackVisible(0);
PageHeader({ titleText: "Details", backColor: "indianred", color: "whitesmoke" });
```
