# CodeEditor

A text editor for code: line numbers, colors for Python, JavaScript, TypeScript, Go, Ruby, Rust, Java, C / C++, PHP, JSON, HTML, XML, CSS, SQL, YAML, TOML, Markdown and Bash, indent keys, find and replace, code completion (your items, the columns of a table after a dot, the keywords), wrapped lines in any font for a text (wrapLines), and a file of 100000 lines stays fast. Light, dark and minimal themes.

- file: `_basic/comp/code-editor.js`
- uses when loaded: `_basic/comp/tooltip.js` (the names of the buttons of the find bar in a bubble)
- examples: `_basic/examples/code-editor.htm`, `_basic/examples/code-editor-2.htm`, `_basic/examples/code-editor-3-sql-completion.htm`, `_basic/examples/code-editor-4-wrapped-text.htm`, `_basic/examples/code-editor-5-over-the-code.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`, `_basic/examples/media-view.htm`

## CodeEditor

`_basic/comp/code-editor.js` v26.12

Params:

- `key: "0"`: Your name for this object: read it in a callback (self.key)
- `left: 0`
- `top: 0`
- `width: "100%"`
- `height: 320`
- `value: ""`: The text
- `language: "text"`: A name of CodeEditor.languages
- `tabSize: 4`: The spaces of one level
- `readOnly: 0`
- `showLineNumbers: 1`
- `wrapLines: 0`: 1: a long line goes on in the next row (0: the view scrolls sideways)
- `placeholder: ""`
- `ownUndo: 0`: 1: the editor keeps its own undo (for a page that opens and closes iframes: WebKit forgets the undo then)
- `changeDelay: 0`: ms: onChange waits for the typing to rest
- `ariaLabel: "Code"`
- `completionItems: []`: Code completion: [{ text, insertText, kind, description, parent }] (Ex: the tables and the columns of a database)
- `completeKeywords: 1`: The keywords of the language are in the list too, after the items
- `completeWhileTyping: 1`: The list opens by itself while typing. 0: only with Ctrl + Space
- `minCompletionLetters: 2`: The letters of a word that open it while typing
- `searchable: 1`: Ctrl (macOS: Cmd) + F opens the bar of find and replace. 0: the key is left to the page
- `findTexts: { find, replace, matchCase, wholeWord, previous,… }`: The texts of the bar of find and replace
- `onChange: function (self)`: self.value changed. (Not at create time, not with silent: 1)
- `onCursorChange: function (self)`: self.cursorLine, self.cursorColumn (from 1)
- `styleName: "light"`: "light", "dark", "minimal", "minimalDark" or a name added to CodeEditor.styles
- `style: { box, text, gutter, activeLine, selection, placeholder, scrollBar, completionList, completionRow, completionActive, completionMatch, completionNote, findBar, findField, findButton, findCount, found, renameMark, kinds }`: Light style package (default)

Functions: `getPlaceOf(lineNumber, column = 1)`, `getPositionAt(clientX, clientY)`, `createOverCode(makeObjects)`, `setValue(value, silent = 0)`, `getValue()`, `flushChange()`, `insertText(text)`, `undo()`, `redo()`, `startRename(places, length, onEnd = null)`, `endRename()`, `isRenaming()`, `getSelectedText()`, `setLanguage(language)`, `setReadOnly(value)`, `setShowLineNumbers(value)`, `setWrapLines(value)`, `getTopLine()`, `scrollToLine(lineNumber)`, `getReadingPlace()`, `setTabSize(size)`, `goToLine(lineNumber)`, `focusEditor()`, `setTheme(styleName)`, `setTextSize(fontSize, lineHeight = Math.round(fontSize * LINE_HEIGHT_OF_FONT)`, `setCompletionItems(items)`, `openCompletion()`, `closeCompletion()`, `isCompletionOpen()`, `openFind(withReplace = 0)`, `closeFind()`, `isFindOpen()`, `setFindText(text)`, `findNext()`, `findPrevious()`, `replaceFound(text = null)`, `replaceAllFound(text = null)`, `setSearchable(value)`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

Of the component: `CodeEditor.colorHtml(text, language = "text", styleName = "light")`

## Notes of its source

```text
CodeEditor - v26.12

UI COMPONENT
- A text editor for code: line numbers, colors by language, the line of the cursor. A long line does not wrap: the
  view scrolls sideways.
- wrapLines: 1: a long line goes on in the next row, under one number (a text to read and write: a note, a log). With
  it the font can be any font (style.text.fontFamily), its letters need not be of one width. Every line is measured
  once at each width of the editor: made for a text of up to some thousand long lines.
- Languages: "python", "javascript", "go", "ruby", "json", "html", "css", "sql", "bash", "text",
  "typescript", "rust", "markdown", "yaml", "toml", "xml", "c", "cpp", "java" and "php". CodeEditor.languages
  takes your own.
- The typing is the <textarea> of the browser: selection, copy, paste, undo and the input of every language work as
  they do everywhere. The colors are drawn behind it, only for the lines that are seen, so a file of 100000 lines stays
  fast.
- Keys: Tab and Shift + Tab indent (also many lines), Enter keeps the indent of its line (one more after ":" in Python,
  after "{", "[" or "(" in the others), Backspace in the indent goes back one level, Ctrl (or Cmd) + / comments the
  lines out (a caret alone stays at its letter). Undo takes all of them back. Escape, then Tab leaves the editor (for a keyboard user).
- ownUndo: 1: the editor keeps its own undo, not the browser. For a page that opens or closes an <iframe> while the person
  writes (a page that runs beside its code): Safari and the windows of macOS apps (WebKit) forget the undo of the whole page
  then. Typed letters go back word by word. undo() and redo() are for the buttons of a page, with ownUndo or without it.
- startRename(places, length, onEnd) (with ownUndo: 1): a name that stands in several places is written once (Ex: the name
  in a code the page has just added). It is selected in the first of the places, each letter goes to the others too, and
  all of it is one step of undo. Only the letters, the numbers, _ and $ are taken. Enter, Tab, Escape, a click outside the
  name or a change in another place ends it; a name left empty gets its old word back. Its look: renameMark.
- changeDelay (ms): onChange waits for the typing to rest (for a big text sent to another place). It comes at once when the
  editor is left (a click on another file). Before a save by a key: flushChange(). setValue(text, 1) forgets a waiting one.
- Code completion (v26.12): a list under the line of the caret (over it when there is no room under it).
  completionItems: [{ text, insertText, kind, description, parent }]: text goes in place of the word; kind ("table",
  "column", "function"...) and description are faint at its side; an item with a parent is offered only right after
  "parent." (the columns of a table; "parent". and `parent`. too), never for a plain word. insertText: written in place
  of text, which is still what the list shows and the typed letters find (Ex: { text: "Users", insertText: '"Users"' },
  a name that needs quotes; the quotes typed already are not doubled). The keywords of the language come after the items
  (completeKeywords: 0: not them). It opens by itself after minCompletionLetters letters of a word and right after a
  "." (completeWhileTyping: 0: only with Ctrl + Space); Ctrl + Space opens it any time (no letters: all of the place).
  The typed letters narrow it: the items that start with them first, then the ones that hold them. Up and Down choose,
  Enter or Tab put the item in place of the whole word, in the case of the item (one step of undo); Escape, a click
  outside, the caret out of the word, the wheel or setValue close it. An item that is already the word as it is leaves
  Enter and Tab their own work. In a language that ignores case (sql), a keyword takes the case of the typed letters:
  "SEL" gives "SELECT". A read only editor has no list. The focus stays in the editor (aria-activedescendant).
  The list is made on the page the first time it opens (over a Dialog that holds the editor) and goes with the editor.
  Its look: the keys completionList, completionRow, completionActive, completionMatch, completionNote of the style.
- Find and replace (searchable: 1): Ctrl + F (macOS: Cmd + F) opens a bar over the code with the selected word in it;
  with the row of replace: Ctrl + H (macOS: Option + Cmd + F). Every found text is marked and the bar says which one is
  selected and how many there are. Enter, F3 or Ctrl (Cmd) + G: the next one, with Shift the one before; Escape closes
  the bar, the found text stays selected. Buttons: match case, whole word. Without match case i, ı, İ and I are one
  letter ("istanbul" finds "İstanbul"). In the field of replace Enter changes the selected one and goes on, Ctrl (Cmd) +
  Enter changes all. Replace all is one step of undo; when it changes more than one line, the steps before it are
  forgotten (a browser needs seconds to insert many lines, so the text is written as a new value). A read only editor
  has no replace. The texts of the bar: findTexts. With _basic/comp/tooltip.js on the page its buttons show their names in a
  bubble. The bar is made the first time it opens. Its look: findBar, findField, findButton, findCount, found.
- The objects of a page over the code (a mark on a number, a note under a line): createOverCode(function) makes them on a
  layer that goes with the scroll. getPlaceOf(line, column) says where a letter is on that layer, getPositionAt(x, y)
  which letter is under the mouse. They take no room: the code goes on behind them. The page removes them itself.
- Style packages: "light" (default), "dark", "minimal", "minimalDark" (the minimal theme, _designs/minimal-theme.htm).
  Select with styleName (CodeEditor.styles), or later with setTheme(). The size of the code: style.text.fontSize and
  lineHeight, or later with setTextSize().
- CodeEditor.colorHtml(text, language, styleName): the same colors without an editor, as HTML for a Label (its parts
  escaped): a short code that is only read and must wrap (an editor keeps a long line on one line and has a height of
  its own). The text without a kind takes the color of the Label.

USAGE:
const editor = CodeEditor({
    width: 600, height: 400,
    language: "python",
    value: "def hello():\n    print('Hello')\n",
    onChange: function (self) { println(self.value.length); },
    onCursorChange: function (self) { println(self.cursorLine + ":" + self.cursorColumn); },
});
editor.setValue("x = 1\n");        // onChange is called; setValue(text, 1): silent. Undo starts again.
editor.getValue();                 // the text now (self.value too)
editor.flushChange();              // with changeDelay: a waiting onChange comes now
editor.insertText("print(x)");     // at the cursor; undo takes it back
editor.undo();                     // as Ctrl + Z. editor.redo()
editor.startRename([{ line: 8, column: 5 }, { line: 1, column: 5 }], "btnName".length); // the first one is written in; endRename(), isRenaming()
editor.getSelectedText();
editor.setLanguage("javascript");
editor.setReadOnly(1);
editor.setShowLineNumbers(0);
editor.setWrapLines(1);            // a long line goes on in the next row
editor.setTabSize(2);
editor.goToLine(120);              // the cursor goes there too
editor.scrollToLine(120);          // only the view (editor.getTopLine(): the line at its top)
markdownView.followEditor(editor); // the finished page of a Markdown text scrolls with the text (_basic/comp/markdown-view.js)
editor.focusEditor();
editor.setTextSize(16);            // 16 px, a line of 25 px; setTextSize(16, 28): its height too
editor.openFind();                 // as Ctrl + F; openFind(1): with the row of replace. closeFind(), isFindOpen()
editor.setFindText("total");       // findNext(), findPrevious(), replaceFound(), replaceAllFound() (how many it changed)
editor.setTheme("dark");
const place = editor.getPlaceOf(3, 5); // { left, top, height } of the letter at line 3, column 5 (from 1)
editor.createOverCode(function () { return Box({ left: place.left, top: place.top, width: 40, height: place.height, color: Black(0.1) }); });
editor.getPositionAt(event.clientX, event.clientY); // { line, column } of the letter under the mouse, or null
CodeEditor({ styleName: "dark", placeholder: "Write here", changeDelay: 150 });
CodeEditor({ language: "text", wrapLines: 1, style: { text: { fontFamily: "opensans", fontSize: 20, lineHeight: 30 } } });

CODE COMPLETION:
const sqlEditor = CodeEditor({ language: "sql", completionItems: [
    { text: "customers", kind: "table" },
    { text: "email", kind: "column", description: "varchar(120)", parent: "customers" }, // after "customers."
    { text: "COUNT", kind: "function" },
] });
sqlEditor.setCompletionItems(items);  // a new list (the open list follows it)
sqlEditor.openCompletion();           // as Ctrl + Space. closeCompletion(), isCompletionOpen()

A NEW LANGUAGE:
CodeEditor.languages.toml = { lineComment: "#", strings: ['"""', '"', "'"], multiLineStrings: ['"""'], keywords: ["true", "false"], propertyWords: 1 };
Its keys: lineComment, blockComment: [start, end], strings (the longest first), multiLineStrings, keywords, builtins,
ignoreCase: 1, callWords: 1 (a word before "(" is a function), propertyWords: 1 (a word before ":" is a property),
propertyStrings: 1 (a string before ":" is a property), decorators: "@", variables: "$", indentAfter: ":" (the letters
at the end of a line that open one more level). tokenize: function (text, state): your own, instead of all of them:
returns { parts: [[kind, text], ...], state }. kind: "keyword", "string", "number", "comment", "builtin", "function",
"property", "tag", "attribute", "variable", "" (plain). state goes to the next line.
```
