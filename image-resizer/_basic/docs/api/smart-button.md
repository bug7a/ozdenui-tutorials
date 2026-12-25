# SmartButton

The default button: an icon and a text (or one of them; an empty text makes an icon button). The look in three steps: styleName (the template: ozden ... ozden4, pill, outlined, ozdenDark-4Dark, light and dark (ozden2, ozden2Dark), minimal, minimalDark), tone (white, cyan, orange, yellow, green, blue, and blueDark... for a dark page) and style (your own colors: the color and the color under the mouse; pressed, it gets darker by itself). A waiting clock or dots while a job runs, and a two-click ask with a bubble.

- file: `_basic/comp/smart-button.js`
- uses when loaded: `_basic/comp/tooltip.js` (ask: the question in a bubble (without it only the orange button))
- examples: `_basic/examples/smart-button.htm`, `_basic/examples/smart-button-3-ozden.htm`, `_basic/examples/smart-button-alternatif.htm`, `_basic/examples/smart-button-4-dark.htm`, `_basic/examples/smart-button-5-features.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## SmartButton

`_basic/comp/smart-button.js` v26.12

Params:

- `key: "0"`
- `styleName: "ozden"`: the template (SmartButton.styles): "ozden" (the default) ... "ozden4", "pill", "outlined", "ozdenDark" ... "ozden4Dark", "light" (ozden2), "dark" (ozden2Dark), "minimal", "minimalDark", "minimalDanger", "minimalDangerDark"
- `tone: ""`: a color of the kit (SmartButton.tones): "white", "cyan", "orange", "yellow", "green", "blue", "cyanDark"..., "ink" / "inkDark" (minimal). "": the gray of the template. setTone()
- `width: "auto"`: an icon button (labelText: "") is a square
- `height: 44`: "auto": as high as its padding and content (an icon on top of a text is "auto")
- `labelText: "Button"`: "": an icon button
- `allowHtml: 0`: 1: labelText is HTML (only for your own texts)
- `iconFile: ""`: "": no icon (Ex: "_basic/comp/smart-button/alert-black.png")
- `iconPosition: "left"`: "left", "top"
- `enabled: 1`: 0: gray, can not be pressed (set later with setEnabled)
- `ariaLabel: ""`: "": labelText is read. An icon button needs it (Ex: "Delete")
- `waiting: 0`: 1: it waits (set later with setWaiting)
- `waitingType: "clock"`: "clock" (the default wait) or "dots"
- `animated: 1`: 1: pressed it gets smaller and darker (style.press). setAnimated()
- `ripple: 0`: 1: a wave from the pressed point (it works with animated: 0 too). setRipple()
- `ask: ""`: "Click again to delete.": two clicks (the first one asks with an orange button and this text in a bubble). setAsk()
- `onBeforeClick: null`: function (self): false stops the press, with no ask either
- `onClick: function (self)`: Not called while waiting
- `onWaitingEnd: function (self)`: The wait ended (setWaiting(0))
- `style: { layout, icon, label, box, hover, ask, focus, disabled, press, ripple, waiting }`: ozden (the default template)

Functions: `setLabelText(text)`, `setIcon(file)`, `setAnimated(value)`, `setRipple(value)`, `setEnabled(value)`, `cancelAsk()`, `setAsk(text)`, `press()`, `setStyle(style)`, `setTone(toneName)`, `setWaiting(value, delay = 0)`

Style packages: `ozden`, `ozden2`, `ozden3`, `ozden4`, `pill`, `outlined`, `ozdenDark`, `ozden2Dark`, `ozden3Dark`, `ozden4Dark`, `light`, `dark`, `minimal`, `minimalDark`, `minimalDanger`, `minimalDangerDark`

Of the component: `SmartButton.createClockSvg(clockStyle)`

## Notes of its source

```text
Smart Button - v26.12

THE DEFAULT BUTTON of new pages and projects. The same button many times (in every card or row of a long list):
_basic/comp/light-button.js (LightButton: its looks and tones, without the parts that cost).

THE MODEL PAGE: _basic/examples/smart-button.htm: new pages and projects take their buttons from it.
The other samples: smart-button-alternatif.htm (pill and outlined with the colors of the page), smart-button-3-ozden.htm
(the templates), smart-button-4-dark.htm (the dark templates and tones), smart-button-5-features.htm.

- A button with an icon and a text (or only one of them); the icon on the left or on top (iconPosition).
- THE LOOK IN THREE STEPS. The order: style > tone > the template.
  1. styleName: the template (the shape), gray. "ozden" (THE DEFAULT: #E3E3E3, a thin dark edge and a darker
     line at the bottom), "ozden2" (no bottom line), "ozden3" (a faint edge), "ozden4" (a ghost: no
     surface, no edge, only its hover is gray), "pill" (round, no edge, a bold text), "outlined" (round, a thicker
     edge with a line at its bottom). For a dark page (the draft _designs/smart-button-dark.htm):
     "ozdenDark" ... "ozden4Dark" (#2E2E2C, a white text and icon, the dark waiting clock).
     "light" / "dark" (the themes of the kit, the names the other components have): today "ozden2" / "ozden2Dark".
     "minimal" / "minimalDark" (the minimal theme, _designs/minimal-theme.htm): 28 px high, a 13 px text, only a line
     that gets darker under the mouse; the main action takes the tone "ink" / "inkDark"; a delete "minimalDanger" /
     "minimalDangerDark" (the line and the text in the danger color).
     A template is only a style (SmartButton.styles); the minimal ones also give the height.
  2. tone: a color of the kit (SmartButton.tones), three colors: the button, the button under the mouse, its text.
     "white", "cyan" (the main action), "orange" (a delete, a reject), "yellow" (go on, but look first), "green"
     (after a good result), "blue" (nothing changes). For a dark page: "cyanDark", "orangeDark", "yellowDark",
     "greenDark", "blueDark" (deeper, a light text and a white icon). "": the gray of the template. setTone().
     "ink" / "inkDark" (the main action of the minimal templates) color the edge too (a tone with edge / hoverEdge).
     A tone looks the same on every template: its text (and its icon) come with it.
  3. style: your own look, only the keys you change. A color is two colors: the button and the button under the mouse.
     style: { box: { color: "#9DC7B5" }, hover: { color: "#91BCA9" } }
  Pressed, a button gets a little smaller and darker (animated: 1, style.press): a press has no color of its own.
- AN ICON BUTTON: labelText: "" -> the icon in the middle, no room at the sides; with no width it is a square
  (44 x 44). The same template and tone as a text button. Give it an ariaLabel. setLabelText("") makes a text button
  an icon button, and a text makes it a text button again (Ex: the names of a bar that go in a narrow window).
  An "auto" height keeps the room of style.layout.padding (Ex: padding [10, 10] -> 44 x 44).
- HEIGHT: 44 by default (40 looked narrow); every template, pill and outlined too. An icon on
  top of a text makes it "auto" (as high as its padding and content).
- KEYBOARD AND ACCESSIBILITY: role "button", Tab reaches it, Enter / Space press it (Space when it goes up), a focus
  ring only for the keyboard; a click of the mouse does not take the focus (as the buttons of macOS: Enter and Space
  stay with the page or the field that had them); ariaLabel for a button with only an icon (else labelText is read).
  The ring takes the first one of style.focus.ringColors that is well seen on the button and on what is behind it (dark
  on a light button, white on a dark one), so it fits a color of your own too. When none of them is seen on both (Ex: a
  gold button on a deep teal page), the ring is a little inside the button. Your own ring: style.focus.ringColor.
- setEnabled(0): no click, no hover, out of the Tab order (aria-disabled): a flat light gray button, a faint edge, no
  bottom line, the text and the icon faint gray (the same for every color; chosen on
  experimental/smart-button-bench.htm).
- ASK (two clicks): ask: "Click again to delete." -> the first click turns the button orange (style.ask.button) and
  shows the text in a bubble over it (_basic/comp/tooltip.js, Tooltip.show(): it stays inside the screen; without
  tooltip.js only the orange button); the second click runs onClick. It forgets after style.ask.time. One button asks
  at a time. setAsk(text), cancelAsk(), isAsking. onBeforeClick(self) returns false: no ask and no onClick (Ex: a
  form with an error must not ask "Sure?" first). press(): a press like a click (the ask too), Ex: Enter in a field.
- WAITING: setWaiting(1) while a job runs (a download, a save): the text and the icon fade and a small animation is
  in the middle; the button can not be clicked. waitingType: "clock" (the default: the clock of the waiting views
  with moving hands; style.waiting.clock "ozden", or "ozdenDark" in the dark templates) or "dots" (three dots one
  after the other).
  setWaiting(0) ends it (after delay ms, if given). Nothing turns with prefers-reduced-motion.
  (_basic/comp/loading-screen.js draws its clock and its dots with SmartButton.createClockSvg / createDots)
- MOTION: animated: 1 (default): pressed 0.94 and a little darker. ripple: 0 (default; 1 gives a wave from the
  pressed point, from the middle for the keyboard; its color fits the button). setAnimated(0/1), setRipple(0/1).
- setStyle(style): changes the look after create with only the keys it gets.

USAGE:
SmartButton({ labelText: "Cancel", onClick: function (self) { } }); // the default: ozden, gray
SmartButton({ tone: "cyan", labelText: "Send", iconFile: "_basic/assets/icons/send.png", onClick: send });
SmartButton({ styleName: "pill", tone: "blue", labelText: "Follow" });
SmartButton({ styleName: "ozdenDark", tone: "blueDark", labelText: "Send" }); // on a dark page
SmartButton({ styleName: "ozden2", tone: "white", labelText: "", iconFile: "trash.svg", ariaLabel: "Delete", ask: "Click again to delete.", onClick: deleteFile });
SmartButton({ labelText: "Archive", style: { box: { color: "#C3DBCE" }, hover: { color: "#B5D0C1" } } }); // your own color
const btnDownload = SmartButton({ labelText: "Download", onClick: function (self) {
    self.setWaiting(1);
    download().then(function () { self.setWaiting(0); });
} });
btnSave.setTone("green"); // another color after create ("": the gray of its template)
```
