# basic.js animated rules

How a component gets an `animated` param (the user, 2026-10-27). The model is `_basic/comp/search-input.js`
(`SearchInput`, `animated: 1`): read it before adding `animated` to another component.

## What the param is

- `animated: 0` (default) / `1`, and `box.setAnimated(0/1)`. (`Toggle`: 1 by default, the user, 2026-11-02: only a
  toggle with marks moves, a toggle without marks does not change. `SmartButton`, `MiniGraphBox`, `SparkLineBox`: 1 by
  default too.)
- `animated: 0` changes nothing: the component looks and works exactly as before (no transition, no transform,
  no box-shadow written). Only after `setAnimated(0)` on an animated object is the still look written back.
- A style package that is the user's own look (`ozden`, `ozdenDark`...) may carry `animated: 1`; `classic` stays still.
- The colors the motion needs are params next to the other look params (Ex: `hoverRingColor`, `focusRingColor`),
  with their own values in the dark packages.

## The feel

- Small, smooth, quiet: the motion answers the user, it does not ask for attention.
- **No motion at the first view.** `setMotion()` waits a moment before it starts, so the transitions are set at
  create time and the first paint does not move. No intro animation, no loop.
- One duration and one curve for the whole component: `0.25s`, `cubic-bezier(0.2, 0.8, 0.2, 1)` (a fast start,
  a soft stop). Named constants at the top (`MOTION_TIME`, `MOTION_EASE`). A panel closes faster (the table below).
- **An exception, the spring of a toggle icon (the user, 2026-10-28):** an icon that turns to show a new state
  (+ → ×, a chevron that opens a menu) may end with a small overshoot: `transform 0.35s cubic-bezier(0.34, 1.56,
  0.64, 1)` (`SPRING_TIME`, `SPRING_EASE`). Only that turn springs; the rest of the component keeps the one curve.
  The model: `_basic/comp/action-button.js`.
- **An exception, the press of `SmartButton` (the user, 2026-11-07; its design of 2026-11-04):** while it is pressed
  `transform: scale(0.94)` and `filter: brightness(0.92)` in 0.15 s (`style.press`); the color under the mouse is
  `background-color 0.2s`, also with `animated: 0`.
- **An exception, the line of a chart:** `GraphBox` and `SparkLineBox` move a line with a `d` transition: nothing else
  can change its form.
- Small sizes: grow 1.05-1.08 under the mouse, about 1.06 while focused, a short pulse 1.14 for 150 ms; a tilt of
  about 10-12 deg; a turn of 90 deg for an icon like ×. Check that a grown or tilted icon does not touch its text.

## Where motion goes (the moments)

- **Hover**: a thin line (1 px) appears, the main icon grows a little and gets clearer (opacity + 0.25).
- **Focus / active**: a stronger line (2 px), the icon a little bigger, tilted, clearer (opacity + 0.5).
- **Show / hide of a small part** (a clear icon, a badge): it grows in from 0.6 and fades; it shrinks out.
- **Hover on a small action** (×): it turns.
- **A user action that changes the value** (a typed letter): one short pulse; quick repeats make one longer pulse
  (cancel the previous `after()`), not a stutter. Listen to the event that means "the value changed" (`input`,
  not `keyup`: arrows, Shift, Enter must not pulse).

## By kind of component

What moves, at which moment. Take the row of the component; a moment it does not have is left out (a field
without an icon has no icon motion and no pulse). Values are the "feel" sizes above.

| Kind | Hover | Focus / pressed / active | Show / hide, value change |
|---|---|---|---|
| Field (input, select, textarea) | inset line 1 px; its icon grows 1.06 and gets clearer | inset line 2 px; the focus line under it grows from its middle (`scaleX` 0 → 1); the icon tilts | a small part (×, badge) grows in from 0.6; a typed letter: one pulse of the icon |
| Button | the color changes (the model: `_basic/comp/smart-button.js`) | pressed: 0.94 and a little darker | a loading icon fades in; no pulse on the text |
| Icon button / small action (×, ⋯) | turns (× 90°) or grows 1.08 | pressed: 0.92 | appears from 0.6 + fade |
| Check box / radio / switch | the box grows 1.05 or an inset line | — | the mark draws in: grows from 0.6 + fade; a switch knob slides (`translateX`) |
| List row / tree row / menu item | an inset line or a fading tint layer (opacity) | the selected mark slides or fades in | a new row fades in from 4-8 px (`translateY`); a removed one fades out |
| Card / tile | lifts 2-4 px, the shadow grows (a shadow layer's opacity) | pressed: 0.98 | — |
| Tabs / segmented | the text gets clearer (opacity) | the indicator slides to the tab (`translateX` + `scaleX`) | a count badge pulses once when it changes |
| Badge / chip / tag | — | — | grows in from 0.6; a count change: one pulse 1.14 |
| Panel / popup / menu | — | — | opens: fade + 4-8 px `translateY` (or 0.96 → 1); closes faster (0.15s) |

- A shadow that grows: put the bigger shadow on a layer and fade its opacity, or let `box-shadow` move (small
  objects only).
- A lift or a grow of a card needs room: its group gets `clipContent: 0` (or it is cut at the edge).

## The motion helpers of basic.js (the user, 2026-12-07)

Every motion, also one without an `animated` param (a dialog that opens, a panel that slides in), uses the three
helpers of basic.js, as the handbook shows (`__handbook/english/10-motion.md`). Their waits are the point:
`setMotion()` turns its transition on after 40 ms (`motionController.DONT_MOTION_TIME`), `dontMotion()` turns it off
for 40 ms, `withMotion()` runs its function after 50 ms (`WITH_MOTION_TIME`, longer on purpose) with the transition on.

- `obj.setMotion("opacity 0.2s")` once, when the object is made: its first view does not move.
- A change right after the object is made or shown, that must move from the look it has now:
  `obj.withMotion(function (self) { self.opacity = 1; })`.
- A change that must not move (a start look, a first place, a jump): `obj.dontMotion()` right before it.
- Shown again from a start look (a dialog or a popup opened again):

  ```js
  card.dontMotion();
  card.opacity = 0;                                        // the start look, no motion
  card.withMotion(function (self) { self.opacity = 1; });  // the motion, after the start look is drawn
  ```

  The model: `showWithMotion()` of `_basic/comp/dialog.js`.
- **One owner for the motion of a property of an object: basic.js or the code itself, never both** (2026-12-11).
  A fixed time is basic.js's: `setMotion()` once, `withMotion()` / `dontMotion()` at the change.
- A time or a curve chosen at the moment of the change (a fast show and a soft hide), a sequence (a pop, a shake), a
  motion that must go on from where it is when it is cut, a drag that must follow the pointer: the component gives
  that motion itself, in plain JS with the Web Animations API (`elem.animate(keyframes, { duration, easing })`):
  - the object takes its new look at once, through the props of basic.js: what the code reads back is the real value;
  - the animation shows the way there from what is seen now (`getComputedStyle()` read before the change; no `fill`
    that holds the end);
  - it is cancelled before the next one of the same property and on `remove()` (or it ends by itself before);
  - nothing runs with `prefers-reduced-motion` (or `animated: 0`), and not at the first view: a flag set by
    `box.after(FIRST_VIEW_TIME, ...)` (40 ms, the wait of `setMotion()`);
  - a property moved this way has no entry in the `setMotion()` of that object.

  ```js
  const fadeTo = function (opacity, ms) {                    // ms: chosen at the change (in fast, out soft)
      const seenOpacity = getComputedStyle(tip.elem).opacity;  // what is seen now, also in the middle of a motion
      if (tipMotion) tipMotion.cancel();
      tip.opacity = opacity;                                   // the real value, at once
      if (!isMotionOn() || !isFirstViewDone) return;
      tipMotion = tip.elem.animate({ opacity: [seenOpacity, String(opacity)] }, { duration: ms, easing: MOTION_EASE });
  };
  ```

  The models: `moveContent()` of `_basic/comp/accordion.js` (opens in 0.25 s, closes in 0.15 s), `slideIndicator()` of
  `_basic/comp/tabs.js`. A drag has no motion while it drags; the motion of the release is the component's own
  (`_basic/comp/sortable-list.js`). WHY not CSS classes with `@keyframes`: a time chosen at the change needs no class for
  each time, a cut motion goes on from what is seen, and it never fights the `transition` of basic.js.
- Never `setMotionNow()` in a component, a sample or a page: it is the inside of `setMotion()`. The 40 ms of
  `setMotion()`, the write-back of `dontMotion()` and the 50 ms of `withMotion()` write the transition again, so a
  time set by hand is lost or a change jumps. Never a `transition` written by hand with a forced redraw
  (`void elem.offsetHeight`) either. `test/components-test.htm` fails a `comp/` file that calls it.
- No helper file for it: each component stays alone and writes the few lines it needs in small named functions.
- A component that waits for the end of a motion started in `withMotion()` (a removal, a timer) adds its 50 ms: a
  named constant of its own (`WITH_MOTION_WAIT = 50`), because `motionController` is private to basic.js.
- A raw element that is not a basic.js object (an SVG path of a chart, a span made with `createElement`) has no
  helper: its transition may be written in its style, and the basic.js object that holds it does the waiting
  (`holder.withMotion(...)` sets the end look).
- A motion missed on a page busy longer than these waits is accepted: no flags or forced redraws for it.
- A ground that fades (the cover of a dialog, the shade of a panel) is a layer of its own that fades with `opacity`,
  not a `background-color` motion of the box that holds the moving card: WebKit (Safari, the window of Tauri on macOS)
  drew that motion twice, and the page went darker than the cover, then jumped back (Dialog, 2026-12-07).

## Performance

- Only `transform`, `opacity` and `box-shadow` change (the exceptions are above). Never `width`, `height`, `left`,
  `top`, `padding`, `font-size` (they move the layout).
- CSS transitions (`obj.setMotion(...)`) or the Web Animations of the component (above): no `requestAnimationFrame`
  loop, no `every()` timer.
- A line around a field is an **inset** box-shadow (`inset 0 0 0 1px color`): it does not move the layout and a
  group that clips its content does not cut it. Don't change `borderColor` for it: it also overwrites a
  `border-bottom` shade.

## How the code is built

- One state (`isHovered`, `isFocused`, `isPulsing`...) and one `paintMotion()` that writes the look from it;
  small getters (`getRing()`, `getIconTransform()`...) with early returns. Every event only changes the state and
  calls `paintMotion()`.
- `isMotionOn()`: `animated == 1` and the system does not ask for less motion
  (`matchMedia("(prefers-reduced-motion: reduce)")`). `paintMotion()` does nothing when it is off.
- `applyAnimated()` sets the transitions (`setMotion`) and paints; when off it writes the still look back only if
  the object was animated before (`wasAnimated`).
- Events through basic.js so `remove()` cleans them: `onHoverChange()` (never `mouseover` for a look: it stays after a tap), `listenTo(elem, "focus" / "blur" / "input")`,
  `after()` for a pulse.
- **`on()` and `onHoverChange()` make an object `clickable = 1`.** Add them before a line that sets
  `clickable = 0` (a hidden icon must not catch clicks). For the box itself: keep its clickable before the
  listeners (`stillClickable`) and write it back, so `animated: 0` changes nothing; `applyAnimated()` makes it
  clickable (the hover is felt on the whole field, not only over the text) and `removeMotion()` puts it back.
- A part that only the motion needs (Ex: a focus line that grows over a line) is made the first time `animated` is on
  (`createIn(box, ...)`), so an `animated: 0` object has no extra object.
- A color that changed at once before (Ex: the line under a field on focus) is not given a color transition: an overlay that
  moves (`scaleX`) or fades does the motion, and the old color stays still under it.
- Check in the browser: the state values (transform, opacity, box-shadow) after hover / focus / typing / hiding,
  `animated: 0` unchanged, `setAnimated(0)` back to still, and, in the kit repository, `test/components-test.htm?only=<name>`.
