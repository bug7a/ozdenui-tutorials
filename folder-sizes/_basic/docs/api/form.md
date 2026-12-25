# Form

A page-wide form that checks its fields: the send button waits until every required field is valid; a message over the form after sending.

- file: `_basic/comp/form.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- examples: `_basic/examples/form.htm`

## Form

`_basic/comp/form.js` v25.07

Params:

- `minWidth: 500`
- `maxWidth: 700`
- `buttonColor: "#65A293"`
- `buttonText: "SEND"`
- `allowHtml: 0`: 1: buttonText and the texts of showMessage() are HTML (only for your own texts)
- `showDetailWarning: 1`
- `missingEntryText: "{{count}} missing entry"`
- `missingEntriesText: "{{count}} missing entries"`
- `warningText: "<b>{{name}}</b> can't be empty"`: HTML of the page; {{name}}: the title of the field, as it is written
- `errorText: "<b>{{name}}</b> is not valid"`: HTML of the page, as warningText
- `minimalButton: 0`
- `doubleInputAlwaysHorizontal: 0`
- `showPassiveButtonHint: 1`: 1: A hint is shown when the mouse is over the passive send button.
- `passiveButtonHintText: "Please fill in the missing fields to send the…`
- `hintRound: 4`: px: the round corners of the hints of the form: the list of the missing entries and the hint of the passive send button (one value, so they have the same corners)
- `onChange: function (self, input)`: the user changed an input of the form
- `onSendClick: function (self, json)`

Functions: `showMessage(messageData)`, `setPassiveButtonHintText(text)`, `addInput(input)`, `addTitle(obj)`, `addDoubleInput(input, input2)`, `refresh()`

## Notes of its source

```text
Component Template - v25.07

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:
```
