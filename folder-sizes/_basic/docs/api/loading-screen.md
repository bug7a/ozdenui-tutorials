# LoadingScreen

Full cover splash and loading screen with an icon, a title, a spinner and progress.

- file: `_basic/comp/loading-screen.js`
- needs: `_basic/comp/smart-button.js`
- examples: `_basic/examples/loading-screen.htm`, `_basic/examples/minimal-theme.htm`

## LoadingScreen

`_basic/comp/loading-screen.js` v26.12

Params:

- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: "100%"`
- `styleName: "light"`: "light", "dark", "ozden", "ozdenDark", "minimal", "minimalDark" or a name added to LoadingScreen.styles
- `iconFile: ""`: An image file (Ex: the app icon)
- `iconSvg: ""`: Or an SVG text (works with no file, also offline)
- `titleText: ""`
- `allowHtml: 0`: 1: titleText and messageText are HTML, only for your own texts (Ex: "Please wait.<br>It takes a few seconds.")
- `messageText: ""`
- `spinnerType: "clock"`: "clock" (the default wait, the user), "ring", "dots", "none"
- `progress: -1`: 0 - 1: a progress bar is shown. -1: no progress bar
- `opened: 1`: 0: created closed, open() shows it
- `minDuration: 600`: ms. A close() before this time waits. (No short flash on a fast load)
- `fadeDuration: 0.35`: seconds
- `removeOnClose: 0`: 1: The object is removed after it is closed (a splash screen that is used once)
- `onClose: function (self)`: After the fade out
- `style: { box, layout, icon, title, message, spinner, dots, clock, progress }`

Functions: `open()`, `close()`, `setTitleText(text)`, `setMessageText(text)`, `setProgress(value)`

Style packages: `light`, `ozden`, `ozdenDark`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
LoadingScreen - v26.12

UI COMPONENT
- A full cover that is shown while an app or a page is getting ready (a splash / loading screen).
  It covers its container (the page by default) and fades out when close() is called.
- Parts (all optional): an icon (an image file or an SVG text), a title, a message, a spinner
  ("ring", "dots" or "clock") and a progress bar (setProgress(0 - 1)).
- spinnerType "clock": the clock of the waiting views
  (a white face, a dark edge and dark hands) with moving hands: the minute hand turns fast, the hour hand 12 times
  slower. Always 30 px: the hour hand 2 px, the minute hand (the long one) 2 px in indianred, and an
  indianred dot (4 px) in the middle over the place where the hands meet. Drawn as SVG in px (no file);
  style.clock. The hands stand still with prefers-reduced-motion.
  THE DEFAULT WAIT: spinnerType is "clock" by default. Its two looks are LoadingScreen.clocks
  "ozden" (a white face, dark lines: the default) and "ozdenDark" (a dark face, light lines, a yellow minute hand); the style packages
  "ozden" and "ozdenDark" are the screens made for them.
- NEEDS _basic/comp/smart-button.js, loaded first: the clock and the dots are the drawings of SmartButton
  (SmartButton.clocks, createClockSvg, createDots): one drawing for the whole suite.
- minDuration: the screen stays at least this long, so a fast load does not show a short flash.
- The cover takes the clicks, so nothing under it can be clicked while it is open.
- Style packages: "light" (default), "dark", "ozden", "ozdenDark", "minimal", "minimalDark". Select with styleName.
  (LoadingScreen.styles) The minimal packages wait with the ring of the minimal SmartButton.
- NOTE: The methods are open() / close(), not show() / hide(): those are basic.js methods of every
  object (they only change "visible").

USAGE:
const loading = LoadingScreen({ styleName: "dark", iconFile: "icon/icon-192.png", titleText: "My App" });
loading.close();                                   // Fades out (after minDuration).
loading.open();                                    // Shows it again.
loading.setMessageText("Loading the data...");
loading.setProgress(0.4);                          // A progress bar under the spinner. -1 hides it.
LoadingScreen({ spinnerType: "dots", removeOnClose: 1, onClose: (self) => println("ready") });
LoadingScreen({ spinnerType: "clock", messageText: "Saving..." });   // The moving clock
```
