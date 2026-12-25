# LineProgressBar

A progress bar drawn with vertical lines: thin, or thick with round ends; the value in a bubble with an arrow.

- file: `_basic/comp/line-progress-bar.js`
- needs: `_basic/comp/tooltip.js`
- examples: `_basic/examples/line-progress-bar.htm`

## LineProgressBar

`_basic/comp/line-progress-bar.js` v26.12

Params:

- `width: 300`
- `height: 50`
- `progress: 0`: 0 to 100
- `primaryColor: "indianred"`: the full lines
- `secondaryColor: "lightgray"`: the empty lines
- `lineWidth: 1`: px
- `lineGap: 3`: px between two lines
- `lineRound: 3`: px, or "full": the top and the bottom of a line are half circles
- `headGrow: 1`: 1: the line at the progress and its two neighbors are wider and longer; 0: every line the same
- `showValueLabel: false`: the value in a small label for a moment when it changes
- `valueBubble: 0`: 1: the value all the time in a bubble with an arrow over the last full line (_basic/comp/tooltip.js)
- `valueBubbleLook: {}`: the keys of Tooltip.BUBBLE_LOOK (its color: primaryColor)
- `animated: 0`: 1: the bubble of the value slides to a new value (box.setAnimated(0/1))
- `backgroundColor: "transparent"`

Functions: `setProgress(val)`, `setPrimaryColor(color)`, `setSecondaryColor(color)`, `setAnimated(value)`

## Notes of its source

```text
Component: LineProgressBar
Version: v26.12
Created: November 2025
Description: A progress bar component composed of vertical lines.

- The lines: lineWidth, lineGap and lineRound ("full": the top and the bottom are half
  circles). headGrow: 1 (default) makes the line at the progress and its two neighbors wider and longer; 0: every
  line is the same. primaryColor: the full lines; secondaryColor: the empty ones.
- valueBubble: 1 shows the value all the time in a bubble of _basic/comp/tooltip.js (load it first) over the last full
  line, its arrow pointing at it (valueBubbleLook: the keys of Tooltip.BUBBLE_LOOK; its color is primaryColor).
  showValueLabel: the small label that shows for a moment when the value changes.
- animated: 1 (_basic/docs/basic-js-animated-rules.md): the bubble slides to a new value in 0.25 s
  (a transform from where it is seen, so a quick row of values is one smooth way); it does not slide at the first
  view, with a scroll or a resize, nor when the system asks for reduced motion. setAnimated(0/1).
- 0% has no full line (one line was full at 0%).

USAGE:
const bar = LineProgressBar({ width: 300, height: 40, showValueLabel: true });
bar.setProgress(45); // 0 to 100
const upload = LineProgressBar({ width: 360, height: 36, lineWidth: 6, lineGap: 4, lineRound: "full", headGrow: 0,
    primaryColor: "#7BC362", secondaryColor: "#E2E1DD", valueBubble: 1 }); // thick round lines, a bubble
upload.setPrimaryColor("#52A8D0");

WHY the name: _basic/comp/progress-bar.js is the standard "ProgressBar"; this one draws lines.

Created by AI (Antigravity Gemini)
```
