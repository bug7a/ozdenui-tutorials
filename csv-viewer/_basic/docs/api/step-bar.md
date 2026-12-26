# StepBar

The steps of a job in a row: a cart, an address, a payment. A step that is behind has a check mark and can be clicked to go back, the step of now is filled. For a history of what happened: TimeLine. Light, dark and minimal looks.

- file: `_basic/comp/step-bar.js`
- examples: `_basic/examples/step-bar.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## StepBar

`_basic/comp/step-bar.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: "auto"`
- `steps: []`: [STEP]: a text or { key, text, description }
- `currentStep: 0`: The step of now, from 0. steps.length: every step is done.
- `canGoBack: 1`: 1: a step that is behind can be clicked (onStepClick)
- `showTitles: 1`
- `ariaLabel: "Steps"`
- `onStepClick: function (self, index)`: A step that is behind was chosen. setStep() goes there.
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to StepBar.styles
- `style: { circle, title, note, line, colors, focus }`: Light style package (default)

Functions: `setStep(index)`, `next()`, `previous()`, `getStep()`, `setSteps(steps)`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## Notes of its source

```text
StepBar - v26.11

UI COMPONENT
- The steps of a job in a row: a cart, an address, a payment, done. A step that is behind has a check mark, the step of
  now is filled, the next ones are empty; a line joins them.
- A step: a text, or { key, text, description }. Plain texts (never HTML). style.title and style.note are their look.
- canGoBack: 1: a click (or Enter) on a step that is behind calls onStepClick(self, index); the page decides to go
  back with setStep(index). A step that is not reached yet can not be clicked.
- A narrow screen: the titles get thinner and wrap; showTitles: 0 leaves only the circles.
- For a history of what happened (it grows with new items): TimeLine.
- Style packages: "light" (default), "dark", "minimal", "minimalDark". Select with styleName (StepBar.styles), or later
  with setTheme().

USAGE:
const steps = StepBar({
    width: "100%",
    steps: ["Cart", "Address", { text: "Payment", description: "Card or cash" }, "Done"],
    currentStep: 1,
    onStepClick: function (self, index) { self.setStep(index); },
});
steps.next();
steps.previous();
steps.setStep(3);
steps.setSteps(["One", "Two"]);
```
