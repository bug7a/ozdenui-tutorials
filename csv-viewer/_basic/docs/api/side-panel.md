# SidePanel

A drawer that slides in from a side of the screen, or of a box like an app column, over the page.

- file: `_basic/comp/side-panel.js`
- examples: `_basic/examples/side-panel.htm`, `_basic/examples/side-panel-2.htm`, `_basic/examples/minimal-theme.htm`

## SidePanel

`_basic/comp/side-panel.js` v26.12

Params:

- `key: "0"`
- `side: "right"`: "right", "left", "bottom", "top" (Only at create time)
- `container: null`: null: the page. A box: the panel and its backdrop are made in it. (Only at create time)
- `panelSize: 420`: Width of a left/right panel, height of a top/bottom panel.
- `screenMargin: 60`: The panel never comes closer than this to the opposite edge (of the page or the container).
- `duration: 300`: Length of the animation, in milliseconds.
- `fade: 1`: 1: The panel fades in / out with its slide. 0: It only slides. (The backdrop always fades.) (Only at create time)
- `titleText: ""`
- `allowHtml: 0`: 1: titleText is HTML (only for your own texts)
- `showHeader: 1`: 0: No header. (The close button goes with it.)
- `showCloseButton: 1`
- `showBackdrop: 1`: 0: the page stays clickable while it is open. Ex: the details of a row beside its table
- `closeOnBackdrop: 1`
- `closeOnEscape: 1`
- `exclusive: 1`: 1: Opening this panel closes the other open panel.
- `opened: 0`: 1: Open when it is created. (No animation.)
- `ariaLabel: "Panel"`
- `useScrollBar: 1`: basic/scroll-bar.js on the body (when it is loaded before). 0: no bar (basic.css hides the bar of the browser).
- `onOpen: function (self)`
- `onClose: function (self)`
- `onBeforeClose: function (self)`: Return false to keep the panel open.
- `styleName: "light"`: "light" ("classic": its old name), "modern", "dark", "minimal", "minimalDark" or a name added to SidePanel.styles
- `style: { panel, header, title, closeButton, body, backdrop, scrollBar }`: Light style package (default)

Functions: `open()`, `close()`, `toggle()`, `setTitleText(text)`, `setPanelSize(value)`, `startBody()`, `endBody()`, `getBody()`

Style packages: `light`, `modern`, `dark`, `classic`, `minimal`, `minimalDark`

## Notes of its source

```text
Side Panel - v26.12

UI COMPONENT
- A panel (drawer / sheet) that slides in from a side of the screen, over the page.
- side: "right", "left", "bottom" or "top". The size is the width or the height.
- It is always created on the page (or in its container), whatever container is open when it is
  called, so it is never clipped by a group or by a scrolling box.
- container: a box (Ex: the 600 px column of a mobile app in the middle of a wide screen). The panel
  and its backdrop are made in it, sized by it instead of the page and they follow its size. Nothing
  outside it is covered. The box clips its content (the default of a Box) and does not scroll.
- Its own backdrop darkens the page (or the container). A click on it closes the panel. (closeOnBackdrop)
- ESC closes the open panel. (closeOnEscape)
- exclusive: 1 -> Opening a panel closes the one that is already open.
- The panel never covers the whole screen: it keeps screenMargin pixels free on a small screen.
- fade: 1 -> The panel fades in / out with its slide. 0 -> It only slides. (The backdrop always fades.)
- style.panel.round: the corners that face the page are round (a right panel: its left corners,
  a bottom sheet: its top corners).
- The content goes into the body with startBody() ... endBody(). The body scrolls when it is tall, with the bar of
  basic/scroll-bar.js (v26.12) when it is loaded before, made the first time it scrolls (useScrollBar: 0 -> no bar).
- onBeforeClose can stop the closing. (Ex: unsaved changes.)
- The backdrop and the panel are in a layer of their own that covers the page (or the container) and clips them
  without making room to scroll (overflow: clip): a field can be focused right after open(), the page never moves.
- Everything is drawn with code (no image files needed). Accessibility: role="dialog", aria-modal.
- Style packages: "light" (default; the old name "classic" works too), "modern", "dark", "minimal", "minimalDark".
  Select with styleName. (SidePanel.styles)

USAGE:
const panel = SidePanel({ side: "right", titleText: "Filters" });
panel.startBody();
    Label({ text: "The content of the panel" });
panel.endBody();

button.on("click", panel.open);

SidePanel({ side: "bottom", panelSize: 280, styleName: "dark", titleText: "Share" });
SidePanel({ side: "left", panelSize: 320, showBackdrop: 0, onClose: (self) => println("closed") });
SidePanel({ container: appColumn, side: "bottom", panelSize: 300, style: { panel: { round: 13 } } });
SidePanel({ container: appColumn, side: "right", fade: 0, duration: 200 }); // It only slides.
panel.setTitleText("Filters (3)");
panel.remove();    // Also removes its backdrop and its window events.
```
