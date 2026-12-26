# MarkdownView

A text written in Markdown, drawn on the page: a report, the answer of an AI. Headings, lists, tables, pictures, code with colors and a button that copies it. A text is never read as HTML. A text that comes piece by piece. Beside a CodeEditor it scrolls with the text. Light, dark and minimal themes.

- file: `_basic/comp/markdown-view.js`
- needs: `_basic/comp/code-editor.js`
- examples: `_basic/examples/markdown-view.htm`, `_basic/examples/markdown-view-2.htm`, `_basic/examples/gallery-styled.htm`, `_basic/examples/media-view.htm`

## MarkdownView

`_basic/comp/markdown-view.js` v26.11

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: "100%"`: A number or "100%": the text scrolls inside it. "auto": it grows with its text.
- `markdownText: ""`: The text. setMarkdownText(), appendText()
- `emptyText: ""`: Shown when there is no text
- `autoScroll: 1`: 1: with appendText() the view follows the end, until the reader scrolls up
- `remotePictures: 0`: 1: a picture with an http address is drawn, not a link (See the note at the top)
- `pictureAddress: null`: function (address): the address a picture is drawn from. "": its description. null (or no answer): as it is written. setPictureAddress()
- `useScrollBar: 1`: basic/scroll-bar.js (when it is loaded), with a height that is not "auto". 0: the scrollbar of the browser
- `ariaLabel: "Document"`
- `copyText: "Copy"`: The button of a code
- `copiedText: "Copied"`
- `onLinkClick: null`: function (self, address) {}: a link comes to you, not to the browser. null: it opens in a new tab.
- `styleName: "light"`: "light", "dark" or a name added to MarkdownView.styles
- `style: { box, page, text, heading, link, inlineCode, quote, table, line, check, code, codeStyleName, empty, focus, scrollBar }`: Light style package (default)

Functions: `setMarkdownText(text)`, `appendText(text)`, `getMarkdownText()`, `clear()`, `setEmptyText(text)`, `setAutoScroll(value)`, `getHeadings()`, `scrollToHeading(id)`, `scrollToLine(line, place = 0)`, `followEditor(editor)`, `scrollToTop()`, `scrollToEnd()`, `setPictureAddress(pictureAddress)`, `setTheme(styleName)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

Of the component: `MarkdownView.parse(text, options = {})`

## Notes of its source

```text
MarkdownView - v26.11

UI COMPONENT
- A text written in Markdown, drawn on the page: a report, the notes of a program, the answer of an AI.
- Headings, lists (in lists, with numbers, with check marks), quotes, code, tables, lines, links, pictures, **bold**, *italic*,
  ~~deleted~~, `code`.
- A text is never read as HTML: "<b>" is shown as it is, and a link or a picture with an address like "javascript:..." stays
  a text. No script of a text runs. A picture with a remote address stays a link: a browser loads a picture by itself, so its
  server would learn that the text was opened, and its address can carry data (the answer of an AI). A text you trust:
  remotePictures: 1. A picture of the page and a data: address are always drawn.
- pictureAddress(address): the page gives the address a picture is drawn from, before these rules: a file next to the
  document in an address of its own (a desktop app: its asset address). "": the description stays as a text. null or
  undefined: the rules above. The page answers for the address it gives (it is not checked).
- A text that comes piece by piece: appendText(). Only the blocks that changed are drawn again, and the view follows the end
  until the reader scrolls up.
- Code: a button copies it. _basic/comp/code-editor.js, when it is loaded, gives it colors: "python", "javascript", "go", "ruby",
  "json", "html", "css", "sql", "bash" (and "py", "js", "rb", "sh"...).
- height: a number or "100%": the text scrolls inside it (basic/scroll-bar.js when it is loaded). "auto": it grows with its text.
- A click on a link: onLinkClick when it is given, else a new tab. A link to "#a-heading" goes to that heading of the text.
- Beside an editor: followEditor(editor) keeps the part of the text that the CodeEditor shows on the page too, line by line
  (a heading, a table and a code are not as high on the page as in the text), while it scrolls and while the text changes.
- Style packages: "light" (default), "dark", "minimal", "minimalDark". Select with styleName (MarkdownView.styles), or later with setTheme().

USAGE:
const view = MarkdownView({
    height: 400,
    markdownText: "# A report\n\nSome **bold** words and a [link](https://example.com).",
    onLinkClick: function (self, address) { println(address); },
});
view.setMarkdownText("# Another text");
view.appendText("\n\nThe next words");
view.getMarkdownText();
view.getHeadings();                     // [{ id: "another-text", level: 1, text: "Another text" }]
view.scrollToHeading("another-text");
view.scrollToLine(120);                 // the part made of line 120 of the text (from 1)
view.followEditor(editor);              // a CodeEditor with the same text: the page scrolls with it. null: no more
// The pictures written next to the document, from an address of the page; the others as always
MarkdownView({ markdownText: "![A plant](plant.png)", pictureAddress: function (address) { return ownPictures[address]; } });
view.setTheme("dark");

MarkdownView.parse("# Hi").title;       // "Hi": the text without a view
```
