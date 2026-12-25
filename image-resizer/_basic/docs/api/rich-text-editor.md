# RichTextEditor

A simple rich text editor with a toolbar (bold, headings, lists, quote, link, undo), cleaned HTML output and a character limit.

- file: `_basic/comp/rich-text-editor.js`
- examples: `_basic/examples/rich-text-editor.htm`

## RichTextEditor

`_basic/comp/rich-text-editor.js` v26.09

Params:

- `key: "0"`
- `width: 560`
- `height: 300`
- `htmlText: ""`: Start content (HTML, it is cleaned)
- `placeholder: "Write something..."`
- `tools: ["bold", "italic", "underline", "strike", "|",…`
- `pasteAs: "clean"`: "clean": keeps the allowed formats, "text": plain text
- `maxLength: 0`: Characters of the text. 0: no limit
- `showCounter: 0`: 1: "120 / 500" (or "120 characters") at the bottom right
- `readOnly: 0`
- `enabled: 1`
- `spellCheck: 1`
- `useScrollBar: 1`: basic/scroll-bar.js for the writing area. 0: the scrollbar of the browser.
- `ariaLabel: "Text editor"`
- `texts: { bold, italic, underline, strike, h2, h3, ul, ol… }`
- `onChange: function (self)`: self.getHtmlText(), self.getText()
- `onFocus: function (self)`
- `onBlur: function (self)`
- `styleName: "light"`: "light" ("classic": its old name), "modern", "dark" or a name added to RichTextEditor.styles
- `style: { box, boxFocus, toolbar, button, separator, content, linkBar, counter, disabled, scrollBar }`: Light style package (default)

Functions: `getHtmlText()`, `setHtmlText(html)`, `getText()`, `getLength()`, `isEmpty()`, `clear()`, `insertText(text)`, `insertHtml(html)`, `runTool(name)`, `focus()`, `focusEnd()`, `setPlaceholder(text)`, `setMaxLength(maxLength)`, `setReadOnly(readOnly)`, `setEnabled(enabled)`, `refresh()`

Style packages: `light`, `modern`, `dark`, `classic`

## Notes of its source

```text
RichTextEditor - v26.09

UI COMPONENT TEMPLATE
- A simple rich text editor: a toolbar and a writing area.
- Tools: bold, italic, underline, strike, heading (h2, h3), bullet / numbered list, quote, link,
  clear formatting, undo, redo. Choose them and their order with "tools" ("|" is a separator).
- The toolbar shows the format at the cursor (Ex: B is pressed inside bold text).
- Link: the link bar opens under the toolbar (no browser prompt). Ctrl / Cmd + K opens it too.
- Keyboard: Ctrl / Cmd + B, I, U (the browser), Ctrl / Cmd + Z undo. Tab leaves the editor (accessibility).
- Paste: "clean" (default) keeps only the allowed tags (the formats of the toolbar), "text" pastes plain text.
- getHtmlText() is always cleaned: only b, strong, i, em, u, s, strike, del, h2, h3, p, div, br, ul, ol, li,
  blockquote and a (href: http, https, mailto, tel or a relative address). No scripts, styles or events.
  setHtmlText() cleans its input the same way before it is shown.
- maxLength (characters of the text, 0: no limit) and a counter at the bottom right (showCounter: 1).
- placeholder, readOnly, enabled. height: the whole editor. The writing area scrolls with
  basic/scroll-bar.js (if it is loaded).
- onChange(self) is called while the user writes. It is NOT called when the component is created or by setHtmlText().
- Everything is drawn with code (no image files needed).
- Style packages: "light" (default; the old name "classic" works too), "modern", "dark". Select with styleName. (RichTextEditor.styles)

USAGE:
const editor = RichTextEditor({
    width: 560,
    height: 300,
    placeholder: "Write the product description...",
    onChange: function (self) { println(self.getHtmlText()); },
});
editor.setHtmlText("<p>Hello <b>world</b></p>");
editor.getHtmlText();   // "<p>Hello <b>world</b></p>"
editor.getText();       // "Hello world"
editor.isEmpty();       // 0
RichTextEditor({ tools: ["bold", "italic", "|", "ul", "ol"], maxLength: 500, showCounter: 1 });
RichTextEditor({ styleName: "dark", pasteAs: "text" });
```
