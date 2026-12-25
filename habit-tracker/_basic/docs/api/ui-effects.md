# UIEffects

Press, hover and attention effects for any basic.js object: ripple, lift, tilt, spotlight and more.

- file: `_basic/comp/ui-effects.js`
- examples: `_basic/examples/ui-effects.htm`

(A helper: it has no list of params. Its functions are in the notes.)

## Notes of its source

```text
UIEffects - v26.12

Button, hover and attention effects for basic.js objects (Button, Box, groups, Label, Input, Icon).
- No CSS file. The effects set the styles of the object and use the Web Animations API.
- press(obj, type): hover + press effects and a pointer cursor. For a Button, a Box (a card that is a button),
  a Label...
- hover(obj, type): a hover effect only, to show that the pointer is over the object.
- Several effects can be used together: press(btn, ["lift", "ripple"]). Their transform, filter and
  box-shadow values are combined, so they do not overwrite each other.
- play(obj, name) plays an animation one time, loop(obj, name) repeats it until stop().
- press(), hover(), focusGroup() and loop() return a function that removes the effect: off() / stop().
- button() is the same function as press() and attention() is the same as loop(). They stay for the old code.
- Hover effects do not run for touch (no sticky hover on phones). Press effects do.
- A disabled button (btn.enabled = 0) has no effects.
- play() and loop() do nothing when the user prefers reduced motion (UIEffects.reduceMotion).

PRESS TYPES (press and hover):
default, press, lift, glow, ripple, shine, push, fill, ring, jelly, pop
HOVER TYPES (hover and press):
brighten, darken, grow, fade, color, border, underline, tilt, spotlight (and lift, glow, ring, shine)
ANIMATIONS (play and loop):
shake, jelly, pop, bounce, tada, heartbeat, wiggle, flash, pulse, breathe, glow

USAGE:
UIEffects.press(btn);                                       // The first effect of UIEffects: brightness + press.
UIEffects.press(btn, "ripple", { color: White(0.5) });
UIEffects.press(btn, ["lift", "ripple"]);
UIEffects.press(card, "lift");                              // A Box as a button.
UIEffects.hover(card, "ring", { color: "#4A90E2" });
UIEffects.hover(lblLink, "underline", { color: "#4A90E2" });
UIEffects.hover(card, "tilt", { angle: 10 });
const off = UIEffects.hover(box, "grow"); off();            // Removes the effect.
UIEffects.focusGroup([card1, card2, card3]);                // Dims the others while one is hovered.
UIEffects.play(txtPassword, "shake");                       // One time. Returns the Animation (or null).
const stop = UIEffects.loop(btnNew, "pulse"); stop();       // Repeats until stop().

NOTES:
- The effects move their own properties (Web Animations: from what is seen to the new value), not with the
  transition of the object, so setMotion() of the object does not change them. A property that the object's own
  motion names (or "all") is moved by that motion; one under a running play() or loop() changes at once. Nothing
  moves when the user prefers reduced motion.
- Set elem.style.boxShadow / transform / filter before the effect is added. The effect keeps those values
  and adds its own to them.
- A shadow, lift or ring outside the object is clipped by a parent box that clips its content (the default
  of a Box). Give the parent some padding or clipContent: 0.
- ripple, shine and spotlight add a <span> into the object for a short time (not on Icon and Input).
- Add your own type: UIEffects.types.myType = function (obj, o, fx) { return { motion: [...], render: function (st) {} }; };
  (fx.play(name) in render: a play() after the motion of that change.)
```
