# TapEffect

A soft circle where the screen is tapped, over everything; it never catches the tap. TapEffect.start() / stop(), also on a page fitted with page.fit().

- file: `_basic/comp/tap-effect.js`
- examples: `_basic/examples/tap-effect.htm`

## TapEffect

`_basic/comp/tap-effect.js` v26.12

Params:

- `x: 0`: px: the middle of the circle (the place of the tap)
- `y: 0`
- `size: 80`: px: the width of the circle
- `color: "#000000"`
- `opacity: 0.05`: at the start; it fades to 0
- `duration: 0.2`: s: the fade
- `zIndex: 100001`: WHY: over everything: Tooltip (100000), Notice (50000), Dialog (4000 and up)

Of the component: `TapEffect.start(options = {})`, `TapEffect.stop()`, `TapEffect.show(x, y)`

## Notes of its source

```text
Tap Effect - v26.12

A soft circle where the screen is tapped. A black circle
(80 px, opacity 0.05) comes in the middle of the tap, fades to 0 in 0.2 s (it starts 50 ms after the tap) and goes
(removed at 250 ms). It is over everything and never catches a tap: the tap goes to the object under it.
- TapEffect.start(options): the taps of the page make circles. TapEffect.stop(): no more circles (its window
  listener is removed; a circle that is seen goes by itself). TapEffect.isOn: 1 while it is started.
- options (TapEffect.DEFAULT_OPTIONS): { color: "#000000", opacity: 0.05, size: 80, duration: 0.2, oneAtATime: 1 }
  -- size: page px (on a page fitted with page.fit() the circle is zoomed with the page)
  -- duration: s, the fade
  -- oneAtATime: 1: a tap while a circle is seen makes no new one. 0: every tap gets its own circle.
- TapEffect.show(x, y): a circle at a place of the page (page px) with the options of start(). It returns the
  circle, or null when there is none (one at a time, reduced motion). It works without start() too.
- Only real taps: a click of the keyboard or of the code (event.detail 0) has no place on the screen.
- A tap does not change "that" of the page. (TapEffect.show() called by your code makes the circle "that".)
- A page fitted with page.fit(): the place of the tap is read in page px (withPageZoom of clientX / clientY).
- Nothing when the system asks for reduced motion.
- TapEffect(params): one circle in the current container (x, y: its middle; size, color, opacity, duration).
  TapEffect.show() makes it on page.

USAGE:
TapEffect.start();
TapEffect.start({ color: "#FFFFFF", opacity: 0.12 }); // on a dark page
TapEffect.stop();
TapEffect.show(200, 300); // a circle at x 200, y 300 of the page
if (TapEffect.isOn) TapEffect.stop();
```
