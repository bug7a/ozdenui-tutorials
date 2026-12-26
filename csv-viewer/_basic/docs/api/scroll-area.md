# ScrollArea

A box whose content scrolls, in one call: the page of a window, or a list between two bars (in a group it takes the room the other objects leave). The scroll bar of the kit; light, dark and minimal.

- file: `_basic/comp/scroll-area.js`
- examples: `_basic/examples/scroll-area.htm`, `_basic/examples/gallery-styled.htm`

## ScrollArea

`_basic/comp/scroll-area.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`: The place on a box (the page). In a group, the group places it.
- `top: 0`
- `width: "100%"`: "100%" in an HGroup: the width the other objects leave.
- `height: "100%"`: "100%" in a VGroup: the height the other objects leave.
- `align: "left top"`: The content, as in a VGroup: "center top", "center center" (in the middle while it fits)...
- `gap: 0`: px between the objects of the content
- `padding: 0`: Around the content, it scrolls with it: 40, [x, y] or [left, top, right, bottom]
- `scrollY: 1`: 1: it scrolls down.
- `scrollX: 0`: 1: it scrolls to the side too.
- `useScrollBar: 1`: 1: the ScrollBar of the kit, when basic/scroll-bar.js is loaded. (Only at create time)
- `onScroll: function (self)`: The content moved. (self.getScrollTop())
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to ScrollArea.styles
- `style: { scrollBar }`: Light style package (default)

Functions: `setAlign(value)`, `setGap(value)`, `setPadding(value)`, `setScrollY(value)`, `setScrollX(value)`, `getScrollTop()`, `setScrollTop(value)`, `scrollToTop()`, `scrollToEnd()`, `scrollToObject(obj)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
ScrollArea - v26.11

UI COMPONENT
- A box whose content scrolls: the page of a window, a list between a bar at the top and a bar at the bottom. Start it
  like VGroup and close it with endGroup(): the objects go into its content (a VGroup: align, gap, padding), one under
  the other, and they scroll when they are taller than the area.
- On a box (the page): it fills it (0, 0, 100%, 100%). In a group: it takes the room the other objects leave (the height
  left in a VGroup, the width left in an HGroup), so a column of a MenuBar, a ScrollArea and a StatusBar needs no css.
  A size of its own (height: 300) wins. (A group with height: "auto" leaves no room: give the area a height there.)
- scrollY: 1 (default) scrolls down. scrollX: 1 scrolls to the side too: what can wrap (a text, a group with wrap: 1)
  wraps at the width of the area, what can not (a wide table, a row of tiles) scrolls.
- The scroll bar of the kit (basic/scroll-bar.js), when it is loaded. Without it the area scrolls with the wheel and the
  finger, with no bar (basic.css hides the bar of the browser).
- Objects added later: createIn(area.content, function () { ... }). The place: scrollToTop(), scrollToEnd(),
  scrollToObject(obj), getScrollTop() / setScrollTop(), onScroll.
- The look of the area is the one of a Box (color, border, round): give it in the params. Its padding is the one of the
  content: it scrolls with it.
- Style packages (the scroll bar): "light" (default), "dark" (a light bar), "minimal", "minimalDark" (a thin bar
  without the dots). Select with styleName. (ScrollArea.styles)

USAGE:
ScrollArea({ align: "center top", gap: 20, padding: 40 }); // the whole window
    Label({ text: "A long page" });
endGroup();

VGroup({ gap: 0 });
    MenuBar({ menus: [{ text: "File", items: ["Open", "Save"] }] });
    ScrollArea({ gap: 8, padding: 16 }); // the height between the two bars
        Label({ text: "A row" });
    endGroup();
    StatusBar({ messageText: "Ready" });
endGroup();

const list = ScrollArea({ height: 300, styleName: "dark", onScroll: function (self) { println(self.getScrollTop()); } });
endGroup();
createIn(list.content, function () { Label({ text: "Added later" }); });
list.scrollToEnd();

ScrollArea({ height: 120, scrollX: 1, scrollY: 0 }); // only to the side
    HGroup({ hug: 1, gap: 8 });
        Label({ text: "A wide row" });
    endGroup();
endGroup();
```
