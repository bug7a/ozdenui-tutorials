# Tooltip

A hint bubble over an object: it follows the mouse or stays at the object, with an optional bordered arrow, always inside the screen; your own content in it, or a popover that stays and can be clicked.

- file: `_basic/comp/tooltip.js`
- examples: `_basic/examples/tooltip.htm`, `_basic/examples/tooltip-2.htm`, `_basic/examples/tooltip-3.htm`, `_basic/examples/tooltip-4.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## Tooltip

`_basic/comp/tooltip.js` v26.12

Params:

- `target: null`
- `hintText: ""`
- `hintPosition: "top"`: "top", "left", "bottom", "right"
- `lbl_fontSize: 12`
- `lbl_spaceX: 8`
- `lbl_spaceY: 3`
- `lbl_color: "rgba(255, 255, 255, 0.90)"`
- `lbl_textColor: "rgba(0, 0, 0, 0.85)"`
- `lbl_round: 3`
- `lbl_border: 1`
- `lbl_borderColor: "rgba(0, 0, 0, 0.9)"`
- `lbl_arrow: 0`: px: the side of the arrow (0: no arrow)
- `content: null`: function (bubble): its own objects in the bubble, in place of hintText
- `trigger: "hover"`: "hover": it follows the mouse; "click": a popover (it stays, its content can be clicked)
- `look: null`: Tooltip.BUBBLE_LOOK keys over the lbl_ ones (Ex: { shadow, padding: [16, 14], contentGap })
- `styleName: ""`: a look of Tooltip.looks under look ("minimal", "minimalDark"). "": the lbl_ params
- `scale: null`: every size of the bubble multiplied (Ex: 1.5); null: basic.uiScale when the bubble opens
- `visible: 0`

Functions: `setHintText(text)`, `hideHint()`, `setLbl_color(color)`

Of the component: `Tooltip.show(target, text, look, side = "top", content = null)`, `Tooltip.openPopover(target, content, look, side = "bottom", text = "", options = {})`, `Tooltip.closePopover()`

## Notes of its source

```text
Tooltip - v26.12

- A hint over an object: it follows the mouse while the mouse is on its target (Tooltip({ target, hintText })).
- THEMES: styleName "minimal" / "minimalDark" (Tooltip.looks: on the ground of the window with a line, no shadow,
  no arrow); Tooltip.show(target, text, Tooltip.looks.minimal) for a bubble at an object.
- THE BUBBLE: an optional arrow (lbl_arrow, px) that points at the mouse / the target; the
  edge of the bubble (lbl_border) goes around the arrow too, as one line. The bubble never goes out of the screen:
  it slides inside, or goes to the other side when there is no room (top <-> bottom, left <-> right); the arrow
  still points at its place.
- Tooltip.show(target, text, look, side, content): a bubble at an object, not under the mouse (Ex: the "Click
  again" of a SmartButton ask); it returns the bubble, bubble.remove() takes it away. look: Tooltip.BUBBLE_LOOK keys.
  It stays at its target while a box under it scrolls, and hides while the target is out of sight. The popover does the same.
- CONTENT: content: function (bubble) { ... } builds its own objects in the bubble in place of the text
  (a title and a text, a shortcut, a user card...); they are made one under the other (look.contentGap).
- POPOVER: trigger: "click" (or Tooltip.openPopover()): a click on the target opens the bubble and it
  stays; its content can be clicked (buttons, fields). A click outside, Escape or a second click on the target closes
  it. One popover at a time (Tooltip.closePopover()).
- SCALE: scale (the param of Tooltip(), look.scale of Tooltip.show() / openPopover()) multiplies every
  size of the bubble: its text, padding, round corners, edge, shadow, arrow and its gaps. null (default):
  basic.uiScale when the bubble opens (1; a page fitted with page.fit() sets 1 / page.zoom: the bubble keeps its
  size on the screen). The objects of content(bubble) are made by the page: bubble.look.scale is their scale.

USAGE:
btn.tooltip = Tooltip({ target: btn, hintText: "Save the file", hintPosition: "top", lbl_arrow: 10 });
avatar.tooltip = Tooltip({ target: avatar, content: function (bubble) { Label({ text: "Ayşe Kaya", bold: 1 }); } });
btnShare.tooltip = Tooltip({ target: btnShare, trigger: "click", lbl_arrow: 12, content: function (bubble) {
    Label({ text: "Share the link" });
    SmartButton({ labelText: "Copy", onClick: function () { Tooltip.closePopover(); } });
} });
const bubble = Tooltip.show(button, "Click again to delete.", { color: "#E8796D", textColor: "white", arrow: 12 });
bubble.remove();
Tooltip.show(button, "Saved", { arrow: 10, scale: 1.5 }); // every size x 1.5 (default: basic.uiScale)
```
