# PeriodBar

A month switcher: this month and the months before it in a white capsule, with round buttons and sliding months. For a mobile app with a 600 px design (page.fit(600, 800)): on a normal page its sizes are too big.

- file: `_basic/comp/period-bar.js`
- examples: `_basic/examples/period-bar.htm`

## PeriodBar

`_basic/comp/period-bar.js` v26.12

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `width: 600`
- `height: 160`
- `monthCount: 12`: This month and the months before it. (Only at create time)
- `language: "en"`: "en", "tr" or a key added to PeriodBar.TEXTS (Only at create time)
- `value: null`: The index of the selected month: 0 the oldest, monthCount - 1 this month. null: this month
- `ariaLabel: ""`: "": the name of the bar in the language ("Month")
- `onChange: function (self)`: self.value, self.previousValue, self.getSelectedDate()
- `style: { pill, title, name, button, focus, motion }`

Functions: `setValue(value, silent = 0)`, `selectNext(silent = 0)`, `selectPrevious(silent = 0)`, `getSelectedDate()`, `setVisible(isVisible)`, `focus()`

## Notes of its source

```text
PeriodBar - v26.12

UI COMPONENT
- A month switcher: a white capsule with the selected month in its middle (a small title over a big name) and a
  round button with a chevron at each side.
- The months are this month and the months before it (monthCount):
  "TODAY" / "1 November" (this month, with the day of today), "LAST MONTH" / "October", "2 MONTHS AGO" / "September"...
  A month of another year gets its year: "December 2025".
- language: "en" or "tr" (PeriodBar.TEXTS: the titles, the month names of basic.js, the aria labels).
  Another language: PeriodBar.TEXTS.de = { today: "HEUTE", ... } (the keys of PeriodBar.TEXTS.en).
- value is the index of the selected month: 0 is the oldest one, monthCount - 1 is this month (the default).
- MOTIONS: the new month comes in from the side it goes to (the next one from the right), growing and
  fading in, while the old one leaves to the other side, shrinking and fading out (0.2 s). setVisible(0 / 1): the bar
  goes up / drops in from above, with a fade (0.3 s). Only transform and opacity move. No motion at the first view;
  none when the system asks for reduced motion. (style.motion: the times; 0 -> no motion)
- KEYBOARD AND ACCESSIBILITY: Left / Right arrows when the bar has the focus (Tab reaches it; a ring around the capsule,
  only for the keyboard). The buttons have the role "button", aria labels ("Previous month") and aria-disabled at the
  first / last month. The month in the capsule is read by a screen reader when it changes (aria-live).
- THE SIZES are px of a 600 px design (the page is fitted with page.fit(600, 800)).
  The capsule follows the size of the box (style.pill.space from its edges).
- onChange is NOT called when the component is created or when the value is set with silent: 1.
- NEEDS basic.js v26.10.23 (role, aria, tabIndex, basic.addCss, basic.isOn).

USAGE:
const periodBar = PeriodBar({
    monthCount: 12,
    language: "en",
    onChange: function (self) {
        const date = self.getSelectedDate(); // { year: 2026, month: 10 }
        showSpending(date.year, date.month);
    },
});
periodBar.selectPrevious();          // one month back (onChange is called)
periodBar.selectNext();
periodBar.setValue(0);               // the oldest month
periodBar.setValue(11, 1);           // silent: onChange is not called
periodBar.getSelectedDate();         // { year, month (1-12) }
periodBar.setVisible(0);             // it goes up (setVisible(1): it drops in)
PeriodBar({ language: "tr", monthCount: 24 });
```
