# Dialog

A dialog over the page with fields and buttons: a button that asks again, a waiting button, keyboard; Dialog.confirm, alert and prompt.

- file: `_basic/comp/dialog.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`, `_basic/comp/smart-button.js`
- examples: `_basic/examples/dialog.htm`, `_basic/examples/dialog-centered.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## Dialog

`_basic/comp/dialog.js` v26.12

Params:

- `key: "0"`
- `width: 460`: the card (a number); a small screen: as wide as the screen
- `titleText: ""`
- `messageText: ""`
- `allowHtml: 0`: 1: the title and the message are HTML (only for your own texts)
- `fields: []`: [{ key, titleText, placeholder, value, required, maxLength, validate }]
- `content: null`: function (dialog) {}: objects in the body
- `buttons: []`: [{ text, type, key, iconFile, align, ask, ariaLabel, onClick }]
- `closeOnCover: 1`: a click on the cover closes it
- `closeOnEscape: 1`
- `autoOpen: 1`
- `removeOnClose: 1`: 0: close() only hides it; open() shows it again
- `useScrollBar: 1`: basic/scroll-bar.js on a long body (when it is loaded before). 0: no bar (basic.css hides the bar of the browser).
- `ariaLabel: ""`: when there is no title
- `variant: ""`: "": the buttons in a row at the bottom; "centered": the texts in the middle, the buttons one under the other
- `topIconFile: ""`: "centered": the icon at the top (a file, or an "<svg" text drawn with currentColor or LIGHT / STRONG)
- `topIconTone: ""`: "centered": "cyan", "orange", "yellow", "green", "blue": the circle and the icon in its tones; "": gray
- `scale: null`: every size multiplied (Ex: 1.5). null: basic.uiScale (1 / page.zoom on a page fitted with page.fit())
- `onOpen: function (self)`
- `onClose: function (self, reason, buttonKey)`: reason: "button", "escape", "cover", "api"
- `styleName: "ozden"`: "ozden", "ozdenDark", "light", "dark", "minimal", "minimalDark" or a name added to Dialog.styles
- `style: { cover, card, title, message, status, footer, fieldStyleName, centered, buttons, scrollBar }`: The ozden style package (default): the first dialog of smart-button-3-ozden.htm

Functions: `open()`, `close(reason = "api", buttonKey = "")`, `isOpen()`, `setBusy(busy, buttonKey = "")`, `isBusy()`, `setStatus(text, type = "info")`, `setTitleText(text)`, `setMessageText(text)`, `getValues()`, `getButton(key)`

Style packages: `ozden`, `ozdenDark`, `light`, `dark`, `minimal`, `minimalDark`

Of the component: `Dialog.confirm(params = {})`, `Dialog.alert(params = {})`, `Dialog.prompt(params = {})`

## Notes of its source

```text
Dialog - v26.12

A dialog window over the page: a title, a message, your fields (inputs) or any content, and buttons. The page under
it waits (a modal dialog: a dark cover, the keyboard stays in the dialog).

- Buttons (SmartButton, load it first): [{ text, type, key, iconFile, align, ask, ariaLabel, onClick }]
  - type: "primary" (the main action), "secondary" (Cancel), "danger" (a delete), "warning", "success", "info"
    (the tones of SmartButton: cyan, orange, yellow, green, blue), "icon" (only an icon: a white square).
  - align: "left": at the left side of the footer (Ex: the trash); the others stay at the right side.
  - ask: "Click again to delete." -> two clicks: the first one turns the button orange and shows the text in a bubble
    over it; the second one runs onClick. It forgets after 5 s. (The ask of SmartButton.)
  - onClick(dialog, button) returns false: the dialog stays open. A Promise: the button waits (its clock), the
    others are disabled, and the dialog closes when it ends (a rejected one keeps it open).
- Fields: fields: [{ key, titleText, placeholder, value, required, maxLength, validate(value) -> error text }] make
  TextField fields (_basic/comp/text-field.js, load it with _basic/comp/tooltip.js; without it a plain Input). maxLength: the most
  letters that can be typed, 0 (its default) is no limit; Dialog.prompt() takes it too. A "primary" button checks
  them first: an error is written under the message and the field gets the focus. getValues() -> { key: value }.
- content(dialog): any objects in the body (under the message).
- A long body scrolls, with the bar of basic/scroll-bar.js (v26.12) when it is loaded before, made the first time it
  scrolls (useScrollBar: 0 -> no bar).
- A plain text message (no allowHtml) keeps its "\n" as a new line.
- setStatus(text, type): a line under the content: "error" (red), "success" (green) or "info" (gray).
- Closes with a button, Escape, a click on the cover (closeOnCover) or close(). onClose(self, reason, buttonKey).
- Keyboard: Tab stays in the dialog; the first field (else the primary button) gets the focus; the focus goes back to
  the opener when it closes. More than one dialog: Escape closes the top one.
- Dialog.confirm(), Dialog.alert(), Dialog.prompt(): Promises.
- variant: "centered": the title and the message in the middle, the buttons one under the other
  (as wide as the card; the primary / danger one first, on the gray band of the footer) and an icon at the top
  (topIconFile: a file or an "<svg" text: dark in a light gray circle). The look: style.centered.
  topIconTone: "cyan", "orange", "yellow", "green" or "blue" (the tones of SmartButton) puts
  the icon in three tones of it (Dialog.ICON_TONES): a light circle, and in an "<svg" text the words LIGHT and STRONG
  are filled in with a light and a strong tone (a two-tone icon; currentColor is the strong tone). "": gray.
  CIRCLE in it is the color of the circle: a ring that cuts a part out (Ex: around the dot of a new mail).
- Motion: the cover (box.cover, a layer under the card) fades in from nothing and the card rises 50 px while it comes
  (0.2 s); it goes at once; none with reduced motion.
- Style packages: "ozden" (default), "ozdenDark" (for a dark page; Dialog.confirm / alert / prompt take styleName too),
  "light" / "dark" (the themes of the kit, the names the other components have): today "ozden" / "ozdenDark" with the
  light / dark buttons of SmartButton (no line at their bottom),
  "minimal", "minimalDark" (_designs/minimal-theme.htm: a card with a line, no shadow, the minimal buttons and fields).
  (Dialog.styles)
- The buttons: style.buttons[type] = { styleName, tone, style }: a template of SmartButton
  ("ozden"; Cancel and icon: "ozden3", a faint edge), a tone of it
  (primary: "cyan", danger: "orange"...; icon: "white") and only the keys that differ.
  Buttons that do not fit side by side (long texts, a phone) go under each other.
- Scale: scale multiplies every size of the dialog (its style, width, motion, its buttons and the bubble
  of their ask). null (default): basic.uiScale (1; a page fitted with page.fit() sets 1 / page.zoom: the dialog keeps
  its size on the screen). Dialog.confirm / alert / prompt take it too. The objects of content(dialog) are made by
  the page: dialog.scale is their scale. (The TextField fields keep their own px: TextField has no scale param yet.)

USAGE:
Dialog({
    titleText: "Publish the article?",
    messageText: "Your article will be seen by everyone on the blog.",
    fields: [{ key: "title", titleText: "ARTICLE TITLE", placeholder: "How I started to garden", required: 1 }],
    buttons: [
        { key: "delete", type: "icon", align: "left", iconFile: TRASH_ICON, ariaLabel: "Delete the draft", ask: "Click again to delete the draft.", onClick: deleteDraft },
        { key: "cancel", text: "Cancel", type: "secondary" },
        { key: "publish", text: "Publish", type: "primary", iconFile: PEN_ICON, onClick: function (dialog) { return publish(dialog.getValues()); } },
    ],
    onClose: function (self, reason, buttonKey) { },
});
if (await Dialog.confirm({ titleText: "Delete the file?", messageText: "It can not be undone.", confirmText: "Delete", danger: 1 })) { }
const name = await Dialog.prompt({ titleText: "Rename", value: "report.pdf", validate: (text) => (text.trim()) ? "" : "A name is needed." });
Dialog.alert({ titleText: "Saved", scale: 1.5 }); // every size x 1.5 (default: basic.uiScale)
```
