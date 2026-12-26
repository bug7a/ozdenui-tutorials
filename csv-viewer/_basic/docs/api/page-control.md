# PageControl

Sliding or fading pages for wizards, carousels and app screens, with swipe, dots, arrows and auto play.

- file: `_basic/comp/page-control.js`
- examples: `_basic/examples/page-control.htm`

## PageControl

`_basic/comp/page-control.js` v26.12

Params:

- `key: "0"`
- `width: 600`
- `height: 400`: "auto": as high as the open page (the page around it scrolls)
- `pages: []`: Keys of the pages to create at start. Ex: ["welcome", "details"]
- `value: null`: Key of the open page. null: the first page
- `transition: "slide"`: "slide", "slide-vertical", "fade", "none" (Only at create time)
- `motion: 0.3`: Seconds. 0: No animation
- `easing: "cubic-bezier(0.2, 0, 0, 1)"`
- `loop: 0`: 1: next() after the last page opens the first page.
- `swipe: 1`: 1: Drag with a finger or the mouse to change the page. (slide transitions)
- `mouseSwipe: 1`: 0: Only a finger drags the pages, not the mouse (with swipe: 1)
- `swipeThreshold: 0.2`: Part of the box size (0.2: 20%) to change the page. A fast flick also changes it.
- `keyboard: 1`: 1: Arrow keys (when the box has the focus), Home / End
- `dots: 0`: 1: Page dots at the bottom
- `arrows: 0`: 1: Previous / next buttons at the sides
- `autoPlay: 0`: Seconds. 0: Off. Ex: 4 -> next page every 4 seconds (loop is used)
- `pageScroll: 0`: 1: Every page scrolls its own content (scrollY)
- `useScrollBar: 1`: pageScroll: 1: basic/scroll-bar.js on a page taller than the box (when it is loaded before). 0: no bar.
- `enabled: 1`
- `ariaLabel: "Pages"`
- `onBeforeChange: function (self, fromKey, toKey)`: Return false to stop the change.
- `onChange: function (self)`: self.value, self.previousValue
- `onClose: function (self, key)`: The old page is out of the view (after the motion)
- `style: { box, page, scrollBar, dots, arrows, focus, disabled }`

Functions: `addPage(key, index = -1)`, `startPage(key)`, `endPage()`, `getPage(key = box.value)`, `getKeys()`, `getIndex(key = box.value)`, `getCount()`, `open(key, silent = 0)`, `openIndex(index, silent = 0)`, `next(silent = 0)`, `previous(silent = 0)`, `isFirst()`, `isLast()`, `removePage(key, silent = 0)`, `clear()`, `setLoop(loop)`, `setAutoPlay(seconds)`, `setEnabled(enabled)`, `refresh()`, `focus()`

## Notes of its source

```text
PageControl - v26.12

UI COMPONENT TEMPLATE
- A box that holds pages side by side and shows one of them. The pages slide (or fade) when another one is opened.
  (Wizards, onboarding screens, carousels, mobile app screens...)
- Pages are created with addPage(key) and filled with startPage(key) ... endPage(), or with getPage(key).
  Every page is built once; opening it only moves or shows it. startPage(key) on a filled page builds it again
  (its old content is removed): in onChange, a page that is new at every open (USAGE).
- Transitions: "slide" (horizontal, default), "slide-vertical", "fade", "none". The move is done with CSS transforms.
- The pages always have the size of the box: width: "100%" and window resizes need no code. (No setSizes())
- height: "auto": the box is as high as its open page, and it follows the page when its content grows or a filter hides
  a part of it. In a ScrollArea the whole window scrolls (the title and the tabs over the pages go up with it), not the
  pages. Fill the pages with startPage() ... endPage(). (slide, fade, none; slide-vertical keeps a height of its own)
- Swipe with a finger or a mouse drag (swipe: 1), keyboard arrows when the box has the focus (keyboard: 1).
  mouseSwipe: 0: only a finger swipes (the mouse is left to the content: a text to select, a list to drag in).
- Dots (dots: 1) and arrow buttons (arrows: 1) drawn with code, loop: 1 (after the last page comes the first),
  autoPlay: seconds (carousel; it pauses while the mouse is over the box).
- Inactive pages are hidden from the keyboard and screen readers (inert, aria-hidden).
- pageScroll: 1: every page scrolls its own content, with the bar of basic/scroll-bar.js (v26.12) when it is loaded
  before, made the first time the page scrolls (useScrollBar: 0 -> no bar). The keyboard scrolls the open page from the
  box (one stop of Tab): Page Up / Down, and Up / Down when the pages slide to the side.
- Events: onBeforeChange(self, fromKey, toKey) can return false to stop the change (Ex: form validation),
  onChange(self) when the new page is opened, onClose(self, key) when the old page is out of the view (after the motion).
- onChange is NOT called when the component is created or when a page is opened with silent: 1.

USAGE:
const pages = PageControl({ width: "100%", height: 400, dots: 1, arrows: 1 });
pages.addPage("welcome");
pages.startPage("welcome");
    Label({ text: "Welcome" });
pages.endPage();
pages.addPage("details");
pages.open("details");            // Slides to the page. onChange is called.
pages.next(); pages.previous();
PageControl({ transition: "fade", autoPlay: 4, loop: 1, pages: ["a", "b", "c"] });
PageControl({ width: "100%", height: "auto", pages: ["list", "map"] }); // in a ScrollArea: the window scrolls

// A page built again at every open (the others stay as they were built):
const shop = PageControl({ pages: ["list", "cart"], onChange: function (self) {
    if (self.value === "cart") fillCart(); // (not called at create and with silent: 1: call it yourself there)
} });
const fillCart = function () {
    shop.startPage("cart"); // its old content is removed
        Label({ text: "Items: " + cart.length });
    shop.endPage();
};
```
