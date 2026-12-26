/* Bismillah */

/*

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
  has no replace. The texts of the bar: findTexts. With comp/tooltip.js on the page its buttons show their names in a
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
markdownView.followEditor(editor); // the finished page of a Markdown text scrolls with the text (comp/markdown-view.js)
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

Started Date: November 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// Default values:
const CodeEditorDefaults = {
    key: "0", // Your name for this object: read it in a callback (self.key)
    left: 0,
    top: 0,
    width: "100%",
    height: 320,
    value: "", // The text
    language: "text", // A name of CodeEditor.languages
    tabSize: 4, // The spaces of one level
    readOnly: 0,
    showLineNumbers: 1,
    wrapLines: 0, // 1: a long line goes on in the next row (0: the view scrolls sideways)
    placeholder: "",
    ownUndo: 0, // 1: the editor keeps its own undo (for a page that opens and closes iframes: WebKit forgets the undo then)
    changeDelay: 0, // ms: onChange waits for the typing to rest
    ariaLabel: "Code",
    completionItems: [], // Code completion: [{ text, insertText, kind, description, parent }] (Ex: the tables and the columns of a database)
    completeKeywords: 1, // The keywords of the language are in the list too, after the items
    completeWhileTyping: 1, // The list opens by itself while typing. 0: only with Ctrl + Space
    minCompletionLetters: 2, // The letters of a word that open it while typing
    searchable: 1, // Ctrl (macOS: Cmd) + F opens the bar of find and replace. 0: the key is left to the page
    findTexts: { // The texts of the bar of find and replace
        find: "Find",
        replace: "Replace with",
        matchCase: "Match case",
        wholeWord: "Whole word",
        previous: "Previous",
        next: "Next",
        showReplace: "Replace",
        close: "Close",
        replaceOne: "Replace",
        replaceAll: "Replace all",
        count: "{index} / {count}",
        none: "No results",
        replaced: "{count} replaced",
    },
    onChange: function (self) { }, // self.value changed. (Not at create time, not with silent: 1)
    onCursorChange: function (self) { }, // self.cursorLine, self.cursorColumn (from 1)
    styleName: "light", // "light", "dark", "minimal", "minimalDark" or a name added to CodeEditor.styles
    style: { // Light style package (default)
        box: { color: "white", border: 1, borderColor: Black(0.14), round: 8 },
        text: {
            fontSize: 13,
            lineHeight: 20,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
            color: "#2B2B2A",
            caretColor: "#111111",
            paddingX: 10,
            paddingY: 8,
        },
        gutter: { color: "#F6F6F4", lineColor: Black(0.08), textColor: Black(0.38), activeTextColor: Black(0.8), space: 1, fontSize: 0 }, // space: letters at each side; fontSize: of the numbers (0: as the code)
        activeLine: { color: "rgba(91, 186, 193, 0.1)" },
        selection: { color: "rgba(91, 186, 193, 0.35)" },
        placeholder: { color: Black(0.4) },
        // inset: the clear room at each side of the thumb, or [toward the text, toward the edge] (hoverInset: under the
        // mouse); gripColor: three lines on the thumb under the mouse ("": none)
        scrollBar: { color: Black(0.22), hoverColor: Black(0.4), size: 10, inset: 2, hoverInset: 2, gripColor: "" },
        // The list of code completion (on the page, under the line of the caret)
        completionList: {
            color: "white",
            border: 1,
            borderColor: Black(0.12),
            round: 8,
            padding: 4,
            shadow: "0px 8px 24px " + Black(0.14),
            minWidth: 220,
            maxWidth: 440,
            visibleRows: 8, // More rows scroll
            zIndex: 1000, // At least; over a Dialog or a SidePanel that holds the editor
        },
        completionRow: {
            height: 28,
            fontSize: 13, // The text of an item is in the font of the code
            textColor: "#2B2B2A",
            color: "transparent",
            round: 5,
            padding: 8, // Left and right space
            gap: 10, // Between the text, the description and the kind
            border: 0, // px: an edge around every row (its color: borderColor, completionActive.borderColor). 0: none
            borderColor: "transparent",
        },
        completionActive: { color: "rgba(91, 186, 193, 0.22)", borderColor: "transparent" }, // The row that Enter puts in
        completionMatch: { textColor: "#00717A", bold: 1 }, // The typed letters in an item
        completionNote: { fontSize: 12, textColor: Black(0.55) }, // The kind and the description of an item
        // Find and replace: the bar over the code
        findBar: { color: "#F6F6F4", lineColor: Black(0.08), rowHeight: 38, padding: 7, gap: 3 },
        findField: { height: 26, fontSize: 13, color: "white", textColor: "#2B2B2A", placeholderColor: Black(0.45), border: 1,
            borderColor: Black(0.16), focusBorderColor: "#3D7A80", round: 5, padding: 7, minWidth: 70 },
        // onColor: a button that is pressed in (match case); hintStyleName: the bubble of its name (Tooltip.looks)
        findButton: { size: 26, iconSize: 16, fontSize: 12, textColor: "#2B2B2A", padding: 9, border: 1, borderColor: "transparent",
            round: 5, hoverColor: Black(0.07), onColor: "rgba(91, 186, 193, 0.28)", onBorderColor: "transparent", ringColor: "#3D7A80",
            hintStyleName: "minimal" },
        findCount: { fontSize: 12, textColor: Black(0.6), emptyTextColor: "#B4371F", minWidth: 44, space: 5 }, // space: to the buttons
        found: { color: "rgba(255, 196, 0, 0.32)", activeColor: "rgba(255, 145, 0, 0.6)", round: 2 }, // activeColor: the selected one
        renameMark: { color: "rgba(91, 186, 193, 0.2)", border: 1, borderColor: "#3D7A80", round: 2 }, // startRename: around every place of the name
        // The colors of the code
        kinds: {
            keyword: "#8A2F8E",
            string: "#1F7A3D",
            number: "#A85A00",
            comment: "#7A7F87",
            builtin: "#00717A",
            function: "#2467B8",
            property: "#2467B8",
            tag: "#A32A4B",
            attribute: "#A85A00",
            variable: "#00717A",
        },
    },
};

const CodeEditor = function (params = {}) {

    // Merge style package: params.style > CodeEditor.styles[styleName] > CodeEditorDefaults.style (light)
    let pageStyle = params.style; // WHY: setTheme() puts it over another package.
    basic.applyStylePackage(params, CodeEditor.styles, CodeEditorDefaults);

    // Merge params:
    mergeIntoIfMissing(params, CodeEditorDefaults);

    // BOX: Component container
    const box = startObject(params);

    // *** PRIVATE VARIABLES:
    let _s = box.style;
    const BUFFER_LINES = 25; // Lines drawn over and under the ones that are seen: a small scroll draws nothing
    const MAX_COLORED_LETTERS = 2000; // A longer line is colored up to here (a minified file)
    const MIN_GUTTER_DIGITS = 2;
    const CARET_MARGIN_LINES = 2; // goToLine() keeps this many lines around the line
    const LINE_HEIGHT_OF_FONT = 1.55; // setTextSize() with no height of a line
    let lines = [""];
    let lineStates = [null]; // lineStates[i]: the state of the tokenizer at the start of line i
    let validStateCount = 1; // The states up to here are right
    let drawnFirstLine = -1; // The lines of the code layer now
    let drawnLastLine = -1;
    let cancelChange = null; // The waiting onChange (changeDelay)
    let canLeaveWithTab = 0; // 1: Escape was pressed: the next Tab leaves the editor
    let isCodeEdit = 0; // 1: a key of the editor or a completion changes the text (it is not typing)
    // Wrapped lines (wrapLines). Without it every line is one row and these are not used.
    let lineRows = [0]; // lineRows[i]: the rows of line i. 0: not measured yet
    let rowStarts = [0, 1]; // rowStarts[i]: the rows over line i. The last one: all the rows
    let measuredWidth = ""; // The room of the text when the lines were measured
    let measureElem = null; // The lines are measured in it, out of sight
    let topLine = 1; // The line at the top of the view (from 1): it stays there at a new width
    // Code completion
    const COMPLETION_LINE_SPACE = 2; // px between the line of the caret and the list
    const PAGE_SIDE_SPACE = 8; // px between the list and the sides of the page
    let completionEntries = []; // The items, ready to be matched
    let completionPlace = null; // The word of the open list: { wordStart, wordEnd, typed, parent }
    let completionMatches = []; // The rows: [{ entry, shownText, insertText, matchStart }]
    let completionRowList = [];
    let activeCompletionIndex = -1;
    let isCompletionOpen = 0;
    let isOpenedByShortcut = 0;
    let removeOpenEvents = []; // The removers of the events of an open list
    let completionBarWatch = null; // ScrollBar.whenNeeded() of the rows
    // Find and replace
    const FIND_REFRESH_DELAY = 150; // ms after the last typed letter: the found texts are counted again
    const MAX_CHOSEN_FIND_LETTERS = 200; // A longer selection does not go into the find field
    const MAX_WHOLE_CHANGES = 5; // WHY few: each one holds the whole text twice
    let isFindOpen = 0;
    let isReplaceShown = 0;
    let isMatchCase = 0;
    let isWholeWord = 0;
    let findPattern = null;
    let foundPlaces = []; // The places of the found text in the whole text
    let findNote = ""; // Shown in place of the count ("12 replaced")
    let cancelFindRefresh = null;
    let wholeChanges = []; // The changes of the whole text (replace all): [{ before, after, cursor }]
    let undoneChange = null; // The last one of them that was taken back
    // The undo of the editor itself (ownUndo: 1)
    const MAX_OWN_CHANGES = 500;
    const TYPING_REST = 1500; // ms without a letter: the next one is another step
    let ownChanges = []; // [{ place, removed, added, kind, time }]: only the part that changed
    let undoneOwnChanges = [];
    let isTakingBack = 0;
    let textBeforeComposing = null; // An input method writes a letter in more than one change: they are one step
    // The name that is written in several places (startRename): { places, main, word, firstWord, text, textBefore, change,
    // marks, onEnd }. places: where it starts in the whole text, in their order; main: the one that is written in
    let renaming = null;

    // *** PUBLIC VARIABLES:
    box.cursorLine = 1; // Read only (from 1)
    box.cursorColumn = 1;
    box.completionList = null; // The list of code completion, on the page (made the first time it opens)
    box.completionRows = null; // Its rows (role listbox; they scroll)
    box.findText = ""; // The text of the find field (setFindText)
    box.findBar = null; // The bar of find and replace (made the first time it opens)
    box.foundLayer = null; // The marks of the found texts, under the code
    box.findHint = null; // The bubble of a button of the bar
    box.overLayer = null; // The objects of the page over the code (made at the first createOverCode())
    // NOTE: Default values are also public variables. (box.value, box.language, box.readOnly...)

    // *** PRIVATE FUNCTIONS:

    // The style of a package, with the style of the page over it. (setTheme)
    const styleOfPackage = function (styleName) {
        const fresh = { styleName: styleName, style: pageStyle };
        basic.applyStylePackage(fresh, CodeEditor.styles, CodeEditorDefaults);
        mergeIntoIfMissing(fresh, CodeEditorDefaults);
        return fresh.style;
    };

    const languageDefinition = function () {
        return CodeEditor.languages[box.language] || CodeEditor.languages.text;
    };

    const textarea = function () {
        return box.textareaElem;
    };

    // WHY up to the line: a change only moves the states after it, and only the lines that are seen ask for them.
    const makeStatesUpTo = function (lineIndex) {
        const definition = languageDefinition();
        for (let i = validStateCount; i <= lineIndex && i < lines.length; i++) {
            const previousText = lines[i - 1].slice(0, MAX_COLORED_LETTERS);
            lineStates[i] = CodeEditor.tokenizeLine(previousText, lineStates[i - 1], definition).state;
            validStateCount = i + 1;
        }
    };

    const lineHtml = function (lineIndex) {
        const text = lines[lineIndex];
        const colored = text.slice(0, MAX_COLORED_LETTERS);
        const result = CodeEditor.tokenizeLine(colored, lineStates[lineIndex], languageDefinition());
        const html = result.parts.map(CodeEditor.partHtml).join("");
        return html + basic.escapeHtml(text.slice(MAX_COLORED_LETTERS));
    };

    const lineHeight = function () {
        return _s.text.lineHeight;
    };

    // *** WRAPPED LINES:

    const isWrapped = function () {
        return (box.wrapLines == 1);
    };

    // The rows over a line, and the rows of a line
    const rowOfLine = function (lineIndex) {
        return (isWrapped()) ? rowStarts[lineIndex] : lineIndex;
    };

    const rowCountOfLine = function (lineIndex) {
        return (isWrapped()) ? rowStarts[lineIndex + 1] - rowStarts[lineIndex] : 1;
    };

    const lineOfRow = function (row) {
        if (!isWrapped()) return row;
        let first = 0;
        let last = lines.length - 1;
        while (first < last) {
            const middle = Math.ceil((first + last) / 2);
            if (rowStarts[middle] <= row) first = middle;
            else last = middle - 1;
        }
        return first;
    };

    const forgetLineRows = function () {
        lineRows = new Array(lines.length).fill(0);
    };

    // A changed text: only the lines between the same start and the same end are measured again.
    const keepLineRows = function (newLines, firstChanged) {
        const mostSame = Math.min(lines.length, newLines.length) - firstChanged;
        let sameAtEnd = 0;
        while (sameAtEnd < mostSame && lines[lines.length - 1 - sameAtEnd] === newLines[newLines.length - 1 - sameAtEnd]) sameAtEnd++;
        const changed = new Array(newLines.length - firstChanged - sameAtEnd).fill(0);
        lineRows = lineRows.slice(0, firstChanged).concat(changed, lineRows.slice(lineRows.length - sameAtEnd));
    };

    const createMeasureElem = function () {
        measureElem = document.createElement("div");
        measureElem.className = "code-editor-layer code-editor-wrapped";
        measureElem.setAttribute("aria-hidden", "true");
        Object.assign(measureElem.style, { position: "absolute", left: "0", top: "0", visibility: "hidden" });
        box.codeArea.elem.appendChild(measureElem);
    };

    // The room of the text, as in the textarea: without its bar and its padding.
    // WHY calc and the computed width: the area can be a part of a pixel wide and offsetWidth is rounded: a word could
    //     go to another row than in the textarea.
    const fitTextRoom = function () {
        const elem = textarea();
        const barWidth = elem.offsetWidth - elem.clientWidth;
        const roomCss = "calc(100% - " + (2 * _s.text.paddingX + barWidth) + "px)";
        const width = roomCss + getComputedStyle(box.codeArea.elem).width;
        if (width === measuredWidth) return;
        measuredWidth = width;
        box.codeLayer.css.width = roomCss;
        measureElem.style.width = roomCss;
        forgetLineRows();
    };

    const measureWaitingLines = function () {
        const waiting = [];
        const copies = document.createDocumentFragment();
        lineRows.forEach(function (rows, lineIndex) {
            if (rows > 0) return;
            const copy = document.createElement("div");
            copy.textContent = lines[lineIndex];
            copies.appendChild(copy);
            waiting.push({ lineIndex: lineIndex, copy: copy });
        });
        measureElem.style.tabSize = box.tabSize;
        measureElem.appendChild(copies);
        waiting.forEach(function (line) {
            lineRows[line.lineIndex] = Math.max(1, Math.round(line.copy.offsetHeight / lineHeight())); // an empty line: 0 px
        });
        measureElem.textContent = "";
    };

    // Returns 1 when the rows changed: a new text, a new width or a new font
    const refreshLineRows = function () {
        if (!isWrapped()) return 0;
        const isSeen = (textarea().clientWidth > 0); // WHY: a hidden editor has no width; its new lines are measured when it is shown
        if (!measureElem) createMeasureElem();
        if (isSeen) fitTextRoom();
        if (!lineRows.includes(0)) return 0;
        if (isSeen) measureWaitingLines();
        rowStarts = [0];
        lineRows.forEach(function (rows, lineIndex) { rowStarts.push(rowStarts[lineIndex] + Math.max(1, rows)); });
        return 1;
    };

    // Where a place of a line is seen, from the start of the text: { left, top }
    const positionInLine = function (line, column) {
        const text = lines[line.index];
        if (!isWrapped()) return { left: measureCodeWidth(text.slice(0, column)), top: line.index * lineHeight() };
        const rest = document.createElement("span"); // WHY the rest: a word goes to the next row as a whole
        rest.textContent = text.slice(column) || "\u200b";
        measureElem.append(text.slice(0, column), rest);
        const row = rowOfLine(line.index) + Math.round(rest.offsetTop / lineHeight());
        const left = rest.offsetLeft;
        measureElem.textContent = "";
        return { left: left, top: row * lineHeight() };
    };

    const applyWrapLines = function () {
        textarea().wrap = (isWrapped()) ? "soft" : "off";
        [textarea(), box.codeLayer.elem].forEach(function (elem) { elem.classList.toggle("code-editor-wrapped", isWrapped()); });
        measuredWidth = "";
        forgetLineRows();
        if (!isWrapped()) box.codeLayer.css.width = "auto";
    };

    // CONTENT: the lines that are seen and the ones around them. force: also when they are the same lines.
    const drawVisibleLines = function (force) {
        const elem = textarea();
        const isMoved = refreshLineRows();
        const firstRow = Math.floor(elem.scrollTop / lineHeight());
        const seenCount = Math.ceil(elem.clientHeight / lineHeight()) + 1;
        const firstSeen = lineOfRow(firstRow);
        const lastSeen = Math.min(lines.length - 1, lineOfRow(firstRow + seenCount));
        const isInDrawnLines = (firstSeen >= drawnFirstLine && lastSeen <= drawnLastLine);

        if (force || isMoved || !isInDrawnLines) {
            drawnFirstLine = Math.max(0, firstSeen - BUFFER_LINES);
            drawnLastLine = Math.min(lines.length - 1, lastSeen + BUFFER_LINES);
            makeStatesUpTo(drawnLastLine);
            drawCode();
            drawGutter();
            drawFoundMarks();
        }
        placeLayers();
    };

    const drawCode = function () {
        const parts = [];
        for (let i = drawnFirstLine; i <= drawnLastLine; i++) parts.push(lineHtml(i));
        box.codeLayer.text = parts.join("\n");
    };

    const drawGutter = function () {
        const numbers = [];
        for (let i = drawnFirstLine; i <= drawnLastLine; i++) {
            const isActive = (i + 1 === box.cursorLine);
            const number = (isActive) ? '<span class="code-editor-active-number">' + (i + 1) + "</span>" : String(i + 1);
            numbers.push(number + "\n".repeat(rowCountOfLine(i) - 1));
        }
        const text = numbers.join("\n");
        // WHY line-height 0 in a span: the rows keep the height of the code, and smaller numbers stand on its base line
        box.gutterLayer.text = _s.gutter.fontSize ?
            '<span style="font-size: ' + _s.gutter.fontSize + 'px; line-height: 0">' + text + "</span>" : text;
    };

    // LAYOUT: the layers follow the scroll of the textarea
    const placeLayers = function () {
        const elem = textarea();
        const top = _s.text.paddingY + rowOfLine(drawnFirstLine) * lineHeight() - elem.scrollTop;
        const left = _s.text.paddingX - elem.scrollLeft;
        box.codeLayer.css.transform = "translate(" + left + "px, " + top + "px)";
        box.gutterLayer.css.transform = "translateY(" + top + "px)";
        box.activeLine.top = _s.text.paddingY + rowOfLine(box.cursorLine - 1) * lineHeight() - elem.scrollTop;
        box.activeLine.height = rowCountOfLine(box.cursorLine - 1) * lineHeight();
        placeFoundLayer();
        placeOverLayer();
    };

    // WHY the padding is in it: a place of getPlaceOf() is counted from the first letter of the code
    const placeOverLayer = function () {
        if (!box.overLayer) return;
        const elem = textarea();
        const left = _s.text.paddingX - elem.scrollLeft;
        const top = _s.text.paddingY - elem.scrollTop;
        box.overLayer.css.transform = "translate(" + left + "px, " + top + "px)";
    };

    const createOverLayer = function () {
        // BOX: Clips the layer at the edges of the code (the numbers stay uncovered)
        const clipBox = Box({ left: 0, top: 0, width: "100%", height: "100%", color: "transparent" });
        box.overLayer = createIn(clipBox, function () {
            return Box({ left: 0, top: 0, width: "100%", height: "100%", color: "transparent", clipContent: 0 });
        });
    };

    // LAYOUT: the gutter is as wide as the number of the last line
    const refreshGutterWidth = function () {
        const digits = Math.max(MIN_GUTTER_DIGITS, String(lines.length).length);
        // (in letters of the code: smaller numbers take less room)
        const digitSize = _s.gutter.fontSize ? _s.gutter.fontSize / _s.text.fontSize : 1;
        const letters = digits * digitSize + 2 * _s.gutter.space;
        const width = (box.showLineNumbers == 1) ? "calc(" + letters + "ch + 1px)" : "0px";
        box.gutter.visible = (box.showLineNumbers == 1) ? 1 : 0;
        box.gutter.css.width = width;
        box.gutterLayer.css.right = _s.gutter.space + "ch";
        box.codeArea.css.left = width;
        box.codeArea.css.width = "calc(100% - " + width + ")";
    };

    // The state of a changed text: the states before the first changed line stay.
    const readValue = function () {
        // WHY once: a big textarea makes its value again at every read (about 100 ms for 100000 lines in WebKit).
        const value = textarea().value;
        const newLines = value.split("\n");
        let firstChanged = 0;
        const shorter = Math.min(lines.length, newLines.length);
        while (firstChanged < shorter && lines[firstChanged] === newLines[firstChanged]) firstChanged++;
        if (isWrapped()) keepLineRows(newLines, firstChanged);
        lines = newLines;
        lineStates.length = Math.min(lineStates.length, lines.length);
        validStateCount = Math.min(validStateCount, firstChanged + 1, lines.length);
        box.value = value;
    };

    // The line and the column of the cursor, and what shows them
    const readCursor = function () {
        const cursor = textarea().selectionStart;
        let line = 1;
        let lineStart = 0;
        let lineBreak = box.value.indexOf("\n");
        while (lineBreak >= 0 && lineBreak < cursor) {
            line++;
            lineStart = lineBreak + 1;
            lineBreak = box.value.indexOf("\n", lineStart);
        }
        const column = cursor - lineStart + 1;
        const isSame = (line === box.cursorLine && column === box.cursorColumn);
        const isOtherLine = (line !== box.cursorLine);
        box.cursorLine = line;
        box.cursorColumn = column;
        if (isOtherLine) drawGutter();
        placeLayers();
        drawFoundMarks();
        if (!isSame) box.onCursorChange(box);
    };

    const forgetWaitingChange = function () {
        if (cancelChange) cancelChange();
        cancelChange = null;
    };

    const tellChange = function () {
        forgetWaitingChange();
        if (box.changeDelay <= 0) {
            box.onChange(box);
            return;
        }
        cancelChange = box.after(box.changeDelay, function () {
            cancelChange = null;
            box.onChange(box);
        });
    };

    const onInput = function (self, event) {
        if (renaming) writeOtherPlaces(event);
        if (box.ownUndo == 1) keepChange(box.value, event);
        readValue();
        refreshGutterWidth();
        drawVisibleLines(1);
        readCursor();
        drawRenameMarks();
        refreshFoundSoon();
        tellChange();
    };

    // WHY execCommand: the only way that stays in the undo of the textarea (setRangeText and value do not).
    const insertAtSelection = function (text) {
        const elem = textarea();
        elem.focus();
        isCodeEdit = 1;
        let isDone = false;
        try {
            isDone = (text === "") ? document.execCommand("delete") : document.execCommand("insertText", false, text);
        } finally {
            isCodeEdit = 0;
        }
        if (!isDone) {
            elem.setRangeText(text, elem.selectionStart, elem.selectionEnd, "end");
            onInput();
        }
    };

    // The start and the end of the whole lines of the selection, as places in the text
    const selectedLineRange = function () {
        const elem = textarea();
        const value = elem.value;
        const start = value.lastIndexOf("\n", elem.selectionStart - 1) + 1;
        // WHY: A selection that ends at the start of a line does not take that line.
        const lastPlace = (elem.selectionEnd > elem.selectionStart && value[elem.selectionEnd - 1] === "\n") ? elem.selectionEnd - 1 : elem.selectionEnd;
        let end = value.indexOf("\n", lastPlace);
        if (end < 0) end = value.length;
        return { start: start, end: end };
    };

    // Changes the line of a caret alone with one step of undo; the caret stays at its letter. changeLine puts letters in
    // at one place of the line or takes some out.
    // WHY not the whole line, selected: the next typed letter took the place of the line, also after an undo
    const changeLineOfCaret = function (changeLine) {
        const elem = textarea();
        const caret = elem.selectionStart;
        const range = selectedLineRange();
        const oldLine = elem.value.slice(range.start, range.end);
        const newLine = changeLine(oldLine);
        const added = newLine.length - oldLine.length;
        if (added === 0) return;
        let column = 0; // where the two lines begin to differ
        while (column < oldLine.length && oldLine[column] === newLine[column]) column++;
        const place = range.start + column;
        elem.setSelectionRange(place, place + Math.max(0, -added));
        insertAtSelection(newLine.slice(column, column + Math.max(0, added)));
        const newCaret = (caret < place) ? caret : Math.max(place, caret + added);
        elem.setSelectionRange(newCaret, newCaret);
    };

    // Changes the whole lines of the selection with one step of undo, and selects them.
    const changeSelectedLines = function (changeLine) {
        const elem = textarea();
        if (elem.selectionStart === elem.selectionEnd) {
            changeLineOfCaret(changeLine);
            return;
        }
        const range = selectedLineRange();
        const oldLines = elem.value.slice(range.start, range.end).split("\n");
        const newText = oldLines.map(changeLine).join("\n");
        elem.setSelectionRange(range.start, range.end);
        insertAtSelection(newText);
        elem.setSelectionRange(range.start, range.start + newText.length);
    };

    const indentOne = function () {
        return " ".repeat(box.tabSize);
    };

    const isManyLines = function () {
        const elem = textarea();
        return elem.value.slice(elem.selectionStart, elem.selectionEnd).includes("\n");
    };

    const onTabKey = function () {
        if (isManyLines()) {
            changeSelectedLines(function (line) { return (line.length > 0) ? indentOne() + line : line; });
            return;
        }
        const elem = textarea();
        const lineStart = elem.value.lastIndexOf("\n", elem.selectionStart - 1) + 1;
        const column = elem.selectionStart - lineStart;
        insertAtSelection(" ".repeat(box.tabSize - (column % box.tabSize)));
    };

    const onShiftTabKey = function () {
        changeSelectedLines(function (line) {
            const spaces = line.match(/^ */)[0].length;
            return line.slice(Math.min(spaces, box.tabSize));
        });
    };

    const onEnterKey = function () {
        const elem = textarea();
        const lineStart = elem.value.lastIndexOf("\n", elem.selectionStart - 1) + 1;
        const beforeCursor = elem.value.slice(lineStart, elem.selectionStart);
        const indent = beforeCursor.match(/^[ \t]*/)[0];
        const opensLevel = (languageDefinition().indentAfter || "").includes(beforeCursor.trimEnd().slice(-1) || " ");
        insertAtSelection("\n" + indent + ((opensLevel) ? indentOne() : ""));
    };

    // In the indent, Backspace goes back to the level before. Returns 1 when it did.
    const onBackspaceKey = function () {
        const elem = textarea();
        if (elem.selectionStart !== elem.selectionEnd) return 0;
        const lineStart = elem.value.lastIndexOf("\n", elem.selectionStart - 1) + 1;
        const beforeCursor = elem.value.slice(lineStart, elem.selectionStart);
        if (beforeCursor.length === 0 || beforeCursor.trim().length > 0) return 0;
        const count = ((beforeCursor.length - 1) % box.tabSize) + 1;
        elem.setSelectionRange(elem.selectionStart - count, elem.selectionStart);
        insertAtSelection("");
        return 1;
    };

    const toggleLineComment = function () {
        const mark = languageDefinition().lineComment;
        if (!mark) return;
        const elem = textarea();
        const range = selectedLineRange();
        const oldLines = elem.value.slice(range.start, range.end).split("\n");
        const isCommented = oldLines.every(function (line) { return line.trim() === "" || line.trimStart().startsWith(mark); });
        changeSelectedLines(function (line) {
            if (line.trim() === "") return line;
            if (!isCommented) return line.replace(/^(\s*)/, "$1" + mark + " ");
            return line.replace(new RegExp("^(\\s*)" + CodeEditor.escapeRegExp(mark) + " ?"), "$1");
        });
    };

    // *** CODE COMPLETION:

    // The word at the caret: { wordStart, wordEnd, typed, parent }. typed: its letters before the caret; parent: the
    // word before a "." in front of it, or null. null: a selection.
    const findCompletionPlace = function () {
        const elem = textarea();
        if (elem.selectionStart !== elem.selectionEnd) return null;
        const value = box.value; // WHY not elem.value: WebKit makes a big value again at every read
        const caret = elem.selectionStart;
        const isLetter = function (at) {
            return at >= 0 && at < value.length && CodeEditor.COMPLETION_LETTER.test(value[at]);
        };
        let wordStart = caret;
        while (isLetter(wordStart - 1)) wordStart--;
        let wordEnd = caret;
        while (isLetter(wordEnd)) wordEnd++;
        const place = { wordStart: wordStart, wordEnd: wordEnd, typed: value.slice(wordStart, caret), parent: null };
        if (value[wordStart - 1] !== ".") return place;
        const quotedParent = CodeEditor.quotedNameBefore(value, wordStart - 1);
        if (quotedParent !== null) {
            place.parent = quotedParent;
            return place;
        }
        let parentStart = wordStart - 1;
        while (isLetter(parentStart - 1)) parentStart--;
        place.parent = value.slice(parentStart, wordStart - 1);
        return place;
    };

    // While typing: the letters after "parent.", or a word (not a number) of minCompletionLetters letters
    const canOpenWhileTyping = function (place) {
        if (place.parent !== null) return 1;
        const isNumber = /^\p{N}/u.test(place.typed);
        return (!isNumber && place.typed.length >= Math.max(1, box.minCompletionLetters)) ? 1 : 0;
    };

    // After "parent.": the items of that parent. Else: the items with no parent, then the keywords of the language.
    const findCompletionCandidates = function (place) {
        if (place.parent !== null) {
            const parent = place.parent.toLowerCase();
            if (parent === "") return [];
            return completionEntries.filter(function (entry) { return entry.lowerParent === parent; });
        }
        const plain = completionEntries.filter(function (entry) { return entry.lowerParent === ""; });
        if (box.completeKeywords != 1) return plain;
        // WHY not an item with its own insertText: `order` (a table) is not the keyword of ORDER BY, so both are offered
        const sameAsWritten = plain.filter(function (entry) { return entry.insertText === entry.text; });
        const givenTexts = new Set(sameAsWritten.map(function (entry) { return entry.lowerText; }));
        const keywords = CodeEditor.keywordEntriesOf(languageDefinition()).filter(function (entry) {
            return !givenTexts.has(entry.lowerText);
        });
        return plain.concat(keywords);
    };

    // WHY: a language that ignores case writes its keywords in small letters; "SEL" is meant as "SELECT".
    const shownTextOf = function (entry, typed) {
        if (!entry.isKeyword || !languageDefinition().ignoreCase) return entry.text;
        const isUpperCase = (typed !== typed.toLowerCase() && typed === typed.toUpperCase());
        return (isUpperCase) ? entry.text.toUpperCase() : entry.text;
    };

    // The part of the text a row is written over: the word, with the quotes of its insertText that stand around it
    // ("my ta| for "my table": from the first quote)
    const completionRangeOf = function (place, match) {
        const range = { start: place.wordStart, end: place.wordEnd };
        const text = match.entry.text;
        const quoteMark = match.insertText[0];
        if (match.insertText === text || !CodeEditor.NAME_QUOTES.includes(quoteMark)) return range;
        const nameStart = range.start - match.matchStart;
        const typedBefore = box.value.slice(Math.max(0, nameStart), range.start);
        const isNameBefore = (typedBefore.toLowerCase() === text.slice(0, match.matchStart).toLowerCase());
        if (!isNameBefore || box.value[nameStart - 1] !== quoteMark) return range;
        range.start = nameStart - 1;
        if (box.value[range.end] === quoteMark) range.end++;
        return range;
    };

    // The rows of a place: the items whose quote is typed already, the ones that are the typed word, then the ones that
    // start with it, then the ones that hold it (each in the order of the items).
    // [{ entry, shownText, insertText, matchStart }]
    const findCompletionMatches = function (place) {
        const typed = place.typed.toLowerCase();
        const inQuotes = [];
        const sameWord = [];
        const startsWith = [];
        const holds = [];
        findCompletionCandidates(place).forEach(function (entry) {
            const matchStart = entry.lowerText.indexOf(typed);
            if (matchStart < 0) return;
            const shownText = shownTextOf(entry, place.typed);
            const insertText = (entry.isKeyword) ? shownText : entry.insertText;
            const match = { entry: entry, shownText: shownText, insertText: insertText, matchStart: matchStart };
            if (completionRangeOf(place, match).start < place.wordStart) inQuotes.push(match);
            else if (matchStart > 0) holds.push(match);
            // WHY a whole keyword first: Enter after "ORDER" is a new line, not the name `order`
            else if (entry.lowerText === typed && entry.isKeyword) sameWord.unshift(match);
            else if (entry.lowerText === typed) sameWord.push(match);
            else startsWith.push(match);
        });
        return inQuotes.concat(sameWord, startsWith, holds).slice(0, CodeEditor.MAX_COMPLETION_ROWS);
    };

    // The list, made the first time it opens (an editor that never opens it makes nothing): on the page, over all.
    const createCompletionList = function () {
        const look = _s.completionList;
        const listId = "code-editor-completion-" + (++CodeEditor.completionListCount);
        basic.addCss("code-editor-completion", CodeEditor.COMPLETION_CSS);

        box.completionList = createIn(page, function () {
            // GROUP: The list
            const list = VGroup({
                width: "auto",
                height: "auto",
                align: "left top",
                gap: 0,
                stretch: 1,
                color: look.color,
                border: look.border,
                borderColor: look.borderColor,
                round: look.round,
                padding: look.padding,
            });
            list.boxShadow = look.shadow;
            list.css.position = "fixed";

                // GROUP: The rows (they scroll)
                box.completionRows = VGroup({ width: "auto", height: "auto", align: "left top", gap: 0, stretch: 1 });
                box.completionRows.css.overscrollBehavior = "contain";
                box.completionRows.scrollY = 1;
                box.completionRows.elem.id = listId;
                box.completionRows.role = "listbox";
                box.completionRows.aria = { label: CodeEditor.COMPLETION_LIST_LABEL };
                endGroup();

            endGroup();
            return list;
        });

        const variables = {
            "--code-editor-completion-gap": _s.completionRow.gap + "px",
            "--code-editor-completion-match": _s.completionMatch.textColor,
            "--code-editor-completion-match-weight": (basic.isOn(_s.completionMatch.bold)) ? "bold" : "normal",
            "--code-editor-completion-note": _s.completionNote.textColor,
            "--code-editor-completion-note-size": _s.completionNote.fontSize + "px",
        };
        Object.keys(variables).forEach(function (name) { box.completionList.elem.style.setProperty(name, variables[name]); });

        // SCROLL BAR: made the first time the rows scroll (basic.css hides the bar of the browser)
        if (typeof ScrollBar !== "undefined" && ScrollBar.whenNeeded) {
            const barLook = {
                bar_color: _s.scrollBar.color,
                bar_mouseOverColor: _s.scrollBar.hoverColor,
                bar_opacity: 1, // WHY: the colors of the package have their own alpha
                bar_mouseOverOpacity: 1,
                showDots: 0,
            };
            const hasGrip = Boolean(_s.scrollBar.gripColor); // (the bar of the minimal look: easy to grab)
            if (hasGrip) {
                Object.assign(barLook, {
                    bar_width: CodeEditor.thumbThickness(_s.scrollBar.size, _s.scrollBar.inset),
                    bar_mouseOverWidth: CodeEditor.thumbThickness(_s.scrollBar.size, _s.scrollBar.hoverInset),
                    bar_wideHitArea: 1,
                    showGrip: 1,
                    bar_gripColor: _s.scrollBar.gripColor,
                });
            }
            completionBarWatch = ScrollBar.whenNeeded(box.completionRows, { params: barLook });
        }

        textarea().setAttribute("aria-controls", listId);
        textarea().setAttribute("aria-autocomplete", "list");
        textarea().setAttribute("aria-expanded", "false");
        // WHY: a press on a row keeps the focus (and the caret) in the editor
        box.completionList.on("mousedown", function (self, event) { event.preventDefault(); });
        box.completionList.visible = 0;
        box.own(box.completionList); // WHY: it is on the page, not in the box: it goes with the editor
    };

    // A new look (setTheme): the list is made again in it the next time it opens.
    const removeCompletionList = function () {
        if (!box.completionList) return;
        closeCompletion();
        box.completionList.remove();
        box.completionList = null;
        box.completionRows = null;
        completionRowList = [];
        completionBarWatch = null;
    };

    const drawCompletionRows = function () {
        const look = _s.completionRow;
        const typedLength = completionPlace.typed.length;
        completionRowList.forEach(function (row) { row.remove(); });
        completionRowList = [];
        activeCompletionIndex = -1;

        createIn(box.completionRows, function () {
            completionMatches.forEach(function (match, index) {
                // LABEL: One item: its text, its description and its kind
                const row = Label({
                    width: "auto",
                    height: look.height,
                    padding: [look.padding, 0],
                    fontSize: look.fontSize,
                    textColor: look.textColor,
                    color: look.color,
                    round: look.round,
                    shrink: 0,
                });
                if (look.border) row.props({ border: look.border, borderColor: look.borderColor });
                row.fontFamily = _s.text.fontFamily;
                // WHY text and not plainText: the HTML has its parts in spans; every text in it is escaped.
                row.text = CodeEditor.completionRowHtml(match, typedLength);
                row.elem.classList.add("code-editor-completion-row");
                row.elem.id = box.completionRows.elem.id + "-" + index;
                row.role = "option";
                row.aria = { selected: "false" };
                row.cursor = "pointer";
                row.on("mousemove", function () { setActiveCompletion(index, 1); });
                row.on("click", function () { acceptCompletion(index); });
                completionRowList.push(row);
            });
        });
        box.completionRows.elem.scrollTop = 0;
    };

    const paintCompletionRow = function (row, isActive) {
        const look = (isActive) ? _s.completionActive : _s.completionRow;
        row.color = look.color;
        if (_s.completionRow.border) row.borderColor = look.borderColor;
        row.aria = { selected: (isActive) ? "true" : "false" };
    };

    // isByMouse: the row under the mouse is not scrolled into view (the list would move under it)
    const setActiveCompletion = function (index, isByMouse) {
        if (index === activeCompletionIndex) return;
        const oldRow = completionRowList[activeCompletionIndex];
        if (oldRow) paintCompletionRow(oldRow, 0);
        activeCompletionIndex = index;
        const row = completionRowList[index];
        paintCompletionRow(row, 1);
        textarea().setAttribute("aria-activedescendant", row.elem.id);
        if (!isByMouse) keepCompletionRowSeen(row);
    };

    const keepCompletionRowSeen = function (row) {
        const rows = box.completionRows.elem;
        const top = row.elem.offsetTop;
        const bottom = top + row.elem.offsetHeight;
        if (top < rows.scrollTop) rows.scrollTop = top;
        else if (bottom > rows.scrollTop + rows.clientHeight) rows.scrollTop = bottom - rows.clientHeight;
    };

    // Up and Down go round; Page Up and Page Down stop at the ends.
    const moveActiveCompletion = function (step) {
        const count = completionRowList.length;
        const isOneRow = (Math.abs(step) === 1);
        const index = activeCompletionIndex + step;
        setActiveCompletion((isOneRow) ? (index + count) % count : basic.clamp(index, 0, count - 1), 0);
    };

    // The line of a place in the text: { index, start } (start: the place of its first letter)
    const lineOfPlace = function (place) {
        let start = 0;
        for (let i = 0; i < lines.length - 1; i++) {
            const nextStart = start + lines[i].length + 1;
            if (place < nextStart) return { index: i, start: start };
            start = nextStart;
        }
        return { index: lines.length - 1, start: start };
    };

    // The width of the text of a line in the font of the code; a tab goes to its next stop, as in the textarea.
    const measureCodeWidth = function (text) {
        let expanded = "";
        for (const letter of text) {
            expanded += (letter === "\t") ? " ".repeat(box.tabSize - (expanded.length % box.tabSize)) : letter;
        }
        if (!CodeEditor.measureContext) CodeEditor.measureContext = document.createElement("canvas").getContext("2d");
        CodeEditor.measureContext.font = _s.text.fontSize + "px " + _s.text.fontFamily;
        return CodeEditor.measureContext.measureText(expanded).width;
    };

    const isCompletionLineSeen = function () {
        const elem = textarea();
        const line = lineOfPlace(completionPlace.wordStart);
        const top = _s.text.paddingY + positionInLine(line, completionPlace.wordStart - line.start).top - elem.scrollTop;
        return (top >= 0 && top + lineHeight() <= elem.clientHeight);
    };

    // Under the line of the caret, the texts of the rows under the word; over the line when there is no room under it
    // (and more over it). With no room at both, fewer rows are seen.
    const placeCompletionList = function () {
        const elem = textarea();
        const list = box.completionList;
        const look = _s.completionList;
        const widestList = page.width - 2 * PAGE_SIDE_SPACE;
        list.css.minWidth = Math.min(look.minWidth, widestList) + "px";
        list.css.maxWidth = Math.min(look.maxWidth, widestList) + "px";
        box.completionRows.css.maxHeight = (look.visibleRows * _s.completionRow.height) + "px";
        list.left = 0; // WHY: measured where the side of the page does not narrow it
        list.top = 0;

        const rect = elem.getBoundingClientRect();
        const line = lineOfPlace(completionPlace.wordStart);
        const word = positionInLine(line, completionPlace.wordStart - line.start);
        const wordLeft = withPageZoom(rect.left) + _s.text.paddingX + word.left - elem.scrollLeft;
        const lineTop = withPageZoom(rect.top) + _s.text.paddingY + word.top - elem.scrollTop;
        const lineBottom = lineTop + lineHeight();
        const roomBelow = page.height - PAGE_SIDE_SPACE - lineBottom - COMPLETION_LINE_SPACE;
        const roomAbove = lineTop - COMPLETION_LINE_SPACE - PAGE_SIDE_SPACE;
        let listHeight = list.elem.offsetHeight;
        const opensAbove = (listHeight > roomBelow && roomAbove > roomBelow);
        const room = (opensAbove) ? roomAbove : roomBelow;
        if (listHeight > room) {
            const edges = listHeight - box.completionRows.elem.offsetHeight;
            box.completionRows.css.maxHeight = Math.max(_s.completionRow.height, room - edges) + "px";
            listHeight = list.elem.offsetHeight;
        }

        const textInset = look.border + look.padding + _s.completionRow.border + _s.completionRow.padding;
        const rightmost = page.width - list.elem.offsetWidth - PAGE_SIDE_SPACE;
        list.left = Math.max(PAGE_SIDE_SPACE, Math.min(wordLeft - textInset, rightmost));
        list.top = (opensAbove) ? lineTop - COMPLETION_LINE_SPACE - listHeight : lineBottom + COMPLETION_LINE_SPACE;
        if (completionBarWatch) completionBarWatch.check();
    };

    const onPointerDownWhileOpen = function (self, event) {
        if (box.completionList.elem.contains(event.target)) return;
        closeCompletion();
    };

    // WHY the editor does not close it while its line is seen: typing at its edge moves the text, the list follows.
    const onScrollWhileOpen = function (self, event) {
        if (event.target === box.completionRows.elem) return;
        if (event.target === textarea() && isCompletionLineSeen()) {
            placeCompletionList();
            return;
        }
        closeCompletion();
    };

    const showCompletionList = function () {
        isCompletionOpen = 1;
        // WHY over the layer of the editor: in a Dialog or a SidePanel the list must be over it
        box.completionList.zIndex = basic.zIndexAbove(box, _s.completionList.zIndex);
        box.completionList.visible = 1;
        textarea().setAttribute("aria-expanded", "true");
        // WHY capture: an object that stops the event must still close the list
        removeOpenEvents = [
            box.listenTo(document, "pointerdown", onPointerDownWhileOpen, true),
            box.listenTo(document, "scroll", onScrollWhileOpen, true),
            box.listenTo(textarea(), "wheel", closeCompletion, { passive: true }),
            box.onPageResize(closeCompletion),
        ];
    };

    const closeCompletion = function () {
        if (!isCompletionOpen) return;
        isCompletionOpen = 0;
        activeCompletionIndex = -1;
        removeOpenEvents.forEach(function (removeEvent) { removeEvent(); });
        removeOpenEvents = [];
        box.completionList.visible = 0;
        textarea().setAttribute("aria-expanded", "false");
        textarea().removeAttribute("aria-activedescendant");
    };

    // The rows of completionPlace: the list opens (or follows it), or closes when no item matches.
    const showCompletionMatches = function () {
        completionMatches = findCompletionMatches(completionPlace);
        if (completionMatches.length === 0) {
            closeCompletion();
            return;
        }
        if (!box.completionList) createCompletionList();
        drawCompletionRows();
        if (!isCompletionOpen) showCompletionList();
        setActiveCompletion(0, 0);
        placeCompletionList();
    };

    // isByShortcut: 0: by typing (it needs the letters of canOpenWhileTyping)
    const openCompletion = function (isByShortcut) {
        if (box.readOnly == 1) return;
        const place = findCompletionPlace();
        if (!place) return;
        if (!isByShortcut && !canOpenWhileTyping(place)) return;
        completionPlace = place;
        isOpenedByShortcut = (isByShortcut) ? 1 : 0;
        showCompletionMatches();
    };

    // After a change of the text or of the caret: the open list follows its word, or closes when the caret left it
    // (a list opened by typing also when its word was deleted).
    const refreshCompletion = function () {
        if (!isCompletionOpen) return;
        const place = findCompletionPlace();
        const isSameWord = (place && place.wordStart === completionPlace.wordStart);
        const isWordDeleted = (place && !isOpenedByShortcut && place.parent === null && place.typed === "");
        if (!isSameWord || isWordDeleted) {
            closeCompletion();
            return;
        }
        if (place.typed === completionPlace.typed && place.wordEnd === completionPlace.wordEnd) return;
        completionPlace = place;
        showCompletionMatches();
    };

    // A typed letter (or ".") opens the list (completeWhileTyping); an open list follows the word.
    const onCompletionInput = function (event) {
        refreshCompletion();
        const isTypedLetter = (event.inputType === "insertText" && typeof event.data === "string" && event.data.length === 1);
        if (isCompletionOpen || isCodeEdit || !isTypedLetter || box.completeWhileTyping != 1) return;
        openCompletion(0);
    };

    const acceptCompletion = function (index) {
        const match = completionMatches[index];
        if (!match) return;
        const range = completionRangeOf(completionPlace, match);
        closeCompletion();
        textarea().setSelectionRange(range.start, range.end);
        insertAtSelection(match.insertText); // WHY: execCommand: one step of undo, as the other keys
    };

    const isActiveCompletionTheWord = function () {
        const match = completionMatches[activeCompletionIndex];
        if (!match) return false;
        const range = completionRangeOf(completionPlace, match);
        return match.insertText === box.value.slice(range.start, range.end);
    };

    // Ctrl + Space (Cmd + Space is the search of macOS)
    const isCompletionShortcut = function (event) {
        return event.ctrlKey && !event.metaKey && !event.altKey && (event.key === " " || event.code === "Space");
    };

    // The keys of an open list. Returns 1 when the key was its own.
    const onCompletionKey = function (event) {
        if (!isCompletionOpen || event.isComposing) return 0;
        const isPlain = !(event.ctrlKey || event.metaKey || event.altKey || event.shiftKey);
        const pageStep = _s.completionList.visibleRows;
        const moves = { ArrowDown: 1, ArrowUp: -1, PageDown: pageStep, PageUp: -pageStep };

        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation(); // WHY: it closes the list only, not a Dialog around the editor
            closeCompletion();
            return 1;
        }
        if (isCompletionShortcut(event)) {
            event.preventDefault();
            return 1;
        }
        if (isPlain && moves[event.key]) {
            event.preventDefault();
            moveActiveCompletion(moves[event.key]);
            return 1;
        }
        if (event.key !== "Enter" && event.key !== "Tab") return 0;
        // WHY: Shift, Ctrl or Cmd + Enter is another key (a page runs its query with it); an item that is already the
        //      word would change nothing. Their keys do their own work.
        if (!isPlain || isActiveCompletionTheWord()) {
            closeCompletion();
            return 0;
        }
        event.preventDefault();
        acceptCompletion(activeCompletionIndex);
        return 1;
    };

    // *** FIND AND REPLACE:

    // The text of the find field as a pattern.
    // WHY the four letters: without the case, "istanbul" must find "İstanbul" and "ISTANBUL" too; for a browser the
    //     letters i of Turkish are not the same letter.
    const makeFindPattern = function () {
        if (box.findText === "") return null;
        const text = CodeEditor.escapeRegExp(box.findText);
        if (isMatchCase) return new RegExp(text, "gu");
        return new RegExp(text.replace(/[iıİI]/g, "[iıİI]"), "giu");
    };

    const isWordAt = function (text, start) {
        const end = start + box.findText.length;
        const isLetter = function (at) { return at >= 0 && at < text.length && CodeEditor.WORD_LETTER.test(text[at]); };
        return !isLetter(start - 1) && !isLetter(end);
    };

    // The places of the found text in a text, from its start
    const findPlacesIn = function (text) {
        const places = [];
        if (!findPattern) return places;
        findPattern.lastIndex = 0;
        let match = findPattern.exec(text);
        while (match) {
            if (!isWholeWord || isWordAt(text, match.index)) places.push(match.index);
            match = findPattern.exec(text);
        }
        return places;
    };

    // The first found place at or after a place of the text (its index; foundPlaces.length: none)
    const firstFoundFrom = function (place) {
        let first = 0;
        let last = foundPlaces.length;
        while (first < last) {
            const middle = Math.floor((first + last) / 2);
            if (foundPlaces[middle] < place) first = middle + 1;
            else last = middle;
        }
        return first;
    };

    // The found place that is selected now, or -1
    const selectedFoundIndex = function () {
        const elem = textarea();
        if (elem.selectionEnd - elem.selectionStart !== box.findText.length) return -1;
        const index = firstFoundFrom(elem.selectionStart);
        return (foundPlaces[index] === elem.selectionStart) ? index : -1;
    };

    // One line with its found parts marked; activeColumn: the one that is selected
    const foundLineHtml = function (text, activeColumn) {
        let html = "";
        let end = 0;
        findPlacesIn(text).forEach(function (column) {
            const next = column + box.findText.length;
            const className = (column === activeColumn) ? "code-editor-found code-editor-found-active" : "code-editor-found";
            html += basic.escapeHtml(text.slice(end, column));
            html += '<span class="' + className + '">' + basic.escapeHtml(text.slice(column, next)) + "</span>";
            end = next;
        });
        return html + basic.escapeHtml(text.slice(end));
    };

    // CONTENT: the marks, in a layer of the same text under the code. WHY by line: they need no count of the whole text.
    const drawFoundMarks = function () {
        if (!isFindOpen) return;
        const selected = selectedFoundIndex();
        const selectedPlace = (selected < 0) ? -1 : foundPlaces[selected];
        let lineStart = 0;
        for (let i = 0; i < drawnFirstLine; i++) lineStart += lines[i].length + 1;
        const parts = [];
        for (let i = drawnFirstLine; i <= drawnLastLine; i++) {
            parts.push(foundLineHtml(lines[i], (selected < 0) ? -1 : selectedPlace - lineStart));
            lineStart += lines[i].length + 1;
        }
        box.foundLayer.text = parts.join("\n");
        paintFindCount(selected);
    };

    // LAYOUT: WHY a copy of the look of the code: the marks lie under it only when both break and place their lines as one
    const placeFoundLayer = function () {
        if (!isFindOpen) return;
        const codeCss = box.codeLayer.elem.style;
        const foundCss = box.foundLayer.elem.style;
        ["fontFamily", "fontSize", "lineHeight", "tabSize", "width", "transform"].forEach(function (name) { foundCss[name] = codeCss[name]; });
        box.foundLayer.elem.classList.toggle("code-editor-wrapped", isWrapped());
    };

    const paintFindCount = function (selected) {
        const texts = box.findTexts;
        const hasNothing = (box.findText !== "" && foundPlaces.length === 0);
        const total = CodeEditor.fillText((selected < 0) ? "{count}" : texts.count, { index: selected + 1, count: foundPlaces.length });
        const text = (hasNothing) ? texts.none : total;
        box.lblFindCount.plainText = findNote || ((box.findText === "") ? "" : text);
        box.lblFindCount.textColor = (hasNothing && !findNote) ? _s.findCount.emptyTextColor : _s.findCount.textColor;
    };

    // Everything of a new search or a new text
    const refreshFound = function () {
        if (cancelFindRefresh) cancelFindRefresh();
        cancelFindRefresh = null;
        findPattern = makeFindPattern();
        foundPlaces = findPlacesIn(box.value);
        drawFoundMarks();
    };

    // WHY a wait: in a big text the whole of it is read again
    const refreshFoundSoon = function () {
        if (!isFindOpen) return;
        findNote = "";
        if (cancelFindRefresh) cancelFindRefresh();
        cancelFindRefresh = box.after(FIND_REFRESH_DELAY, refreshFound);
    };

    // Selects a found place and shows it. The focus stays where it is (the find field).
    const showFound = function (index) {
        const start = foundPlaces[index];
        const length = box.findText.length;
        closeCompletion();
        textarea().setSelectionRange(start, start + length);
        readCursor();
        const line = lineOfPlace(start);
        const from = positionInLine(line, start - line.start);
        const to = positionInLine(line, start - line.start + length);
        showRowAt(from.top);
        if (!isWrapped()) showColumns(from.left, to.left);
        drawVisibleLines(0);
    };

    // step: 1: the next one from the cursor, -1: the one before it. After the last one the first one comes.
    const stepFound = function (step) {
        if (!isFindOpen) return;
        findNote = "";
        if (cancelFindRefresh) refreshFound();
        const count = foundPlaces.length;
        if (count === 0) {
            drawFoundMarks();
            return;
        }
        const elem = textarea();
        const index = (step > 0) ? firstFoundFrom(elem.selectionEnd) : firstFoundFrom(elem.selectionStart) - 1;
        showFound((index + count) % count);
    };

    const onFindInput = function () {
        box.findText = box.findField.text;
        findNote = "";
        refreshFound();
        // WHY from the start of the selection: the found text grows with the typed letters and stays at its place
        if (foundPlaces.length > 0) showFound(firstFoundFrom(textarea().selectionStart) % foundPlaces.length);
    };

    // *** THE UNDO OF THE EDITOR ITSELF (ownUndo: 1):

    // before: the text before this change
    const keepChange = function (before, event) {
        if (isTakingBack) return;
        if (renaming) {
            if (!event || !event.isComposing) keepRename();
            return;
        }
        if (event && event.isComposing) {
            if (textBeforeComposing === null) textBeforeComposing = before;
            return;
        }
        const change = CodeEditor.findChange((textBeforeComposing === null) ? before : textBeforeComposing, textarea().value);
        textBeforeComposing = null;
        if (!change) return;
        change.kind = kindOfChange(change);
        change.time = Date.now();
        undoneOwnChanges = [];
        if (joinLastChange(change)) return;
        pushOwnChange(change);
    };

    const pushOwnChange = function (change) {
        ownChanges.push(change);
        if (ownChanges.length > MAX_OWN_CHANGES) ownChanges.shift();
    };

    // "typed" and "erased": one letter at a time, which can go on in the same step
    const kindOfChange = function (change) {
        if (isCodeEdit) return "";
        if (change.removed === "" && change.added.length === 1) return "typed";
        return (change.added === "" && change.removed.length === 1) ? "erased" : "";
    };

    const joinLastChange = function (change) {
        const last = ownChanges[ownChanges.length - 1];
        if (!last || change.kind === "" || last.kind !== change.kind || change.time - last.time > TYPING_REST) return false;
        if (change.kind === "typed") {
            const isNewWord = /\s$/.test(last.added) && /\S/.test(change.added);
            if (isNewWord || change.place !== last.place + last.added.length) return false;
            last.added += change.added;
        } else {
            const isBackspace = (change.place === last.place - 1);
            if (!isBackspace && change.place !== last.place) return false; // (the same place: the Delete key)
            last.removed = isBackspace ? change.removed + last.removed : last.removed + change.removed;
            last.place = change.place;
        }
        last.time = change.time;
        return true;
    };

    // isBack: 1: undo, 0: redo
    const stepOwnChange = function (isBack) {
        const isNameEmpty = (renaming !== null && renaming.word === "");
        finishRename();
        if (isNameEmpty) return; // (the old word is back: that was the step)
        const change = (isBack ? ownChanges : undoneOwnChanges).pop();
        if (!change) return;
        (isBack ? undoneOwnChanges : ownChanges).push(change);
        change.kind = ""; // WHY: the next letter begins a step of its own
        const old = isBack ? change.added : change.removed;
        const text = isBack ? change.removed : change.added;
        const cursor = change.place + text.length;
        closeCompletion();
        isTakingBack = 1;
        writeWholeText(box.value.slice(0, change.place) + text + box.value.slice(change.place + old.length), cursor);
        isTakingBack = 0;
        showPlace(cursor);
    };

    // Where a letter stands in the whole text (line and column from 1)
    const placeOfLetter = function (lineNumber, column) {
        return lines.slice(0, lineNumber - 1).reduce(function (sum, line) { return sum + line.length + 1; }, 0) + column - 1;
    };

    // The letter at a place of the whole text comes into the view
    const showPlace = function (place) {
        const line = lineOfPlace(place);
        const at = positionInLine(line, place - line.start);
        showRowAt(at.top);
        if (!isWrapped()) showColumns(at.left, at.left);
        drawVisibleLines(0);
    };

    const onBeforeInput = function (self, event) {
        const isOfName = CodeEditor.NAME_LETTERS.test(event.data || "");
        if (renaming && !isOfName) {
            event.preventDefault();
            return;
        }
        // A menu of the browser or of the system asks for it
        const isBack = (event.inputType === "historyUndo");
        if (box.ownUndo != 1 || (!isBack && event.inputType !== "historyRedo")) return;
        event.preventDefault();
        stepOwnChange(isBack);
    };

    // A text as a change that has its own step of undo.
    // WHY not insertText: a browser needs seconds to insert many lines (WebKit about 10 ms for each line).
    const changeWholeText = function (text, cursor) {
        if (box.ownUndo != 1) {
            wholeChanges.push({ before: box.value, after: text, cursor: textarea().selectionStart });
            if (wholeChanges.length > MAX_WHOLE_CHANGES) wholeChanges.shift();
            undoneChange = null;
        }
        writeWholeText(text, cursor);
    };

    const writeWholeText = function (text, cursor) {
        writeTextarea(text, cursor);
        onInput();
    };

    // WHY the scroll written again: a new value takes the textarea to its start
    const writeTextarea = function (text, cursor) {
        const elem = textarea();
        const top = elem.scrollTop;
        const left = elem.scrollLeft;
        elem.value = text;
        elem.setSelectionRange(cursor, cursor);
        elem.scrollTop = top;
        elem.scrollLeft = left;
    };

    // *** ONE NAME IN SEVERAL PLACES (startRename):

    // What was written in one place goes to the others. A change outside the name ends the renaming.
    const writeOtherPlaces = function (event) {
        if (isTakingBack || (event && event.isComposing)) return;
        const { places, main, word, text } = renaming;
        const elem = textarea();
        const value = elem.value;
        const start = places[main];
        const end = start + word.length + value.length - text.length;
        const isInName = (end >= start && value.slice(0, start) === text.slice(0, start) && value.slice(end) === text.slice(start + word.length));
        if (!isInName) {
            forgetRename();
            return;
        }
        const newWord = value.slice(start, end);
        const caretInName = elem.selectionStart - start;
        let written = "";
        let from = 0;
        renaming.places = places.map(function (place) {
            written += text.slice(from, place);
            from = place + word.length;
            const newPlace = written.length;
            written += newWord;
            return newPlace;
        });
        written += text.slice(from);
        renaming.word = newWord;
        renaming.text = written;
        if (written !== value) writeTextarea(written, renaming.places[main] + caretInName);
    };

    // The whole name is one step of undo, however many letters it has
    const keepRename = function () {
        dropRenameChange();
        undoneOwnChanges = [];
        const change = CodeEditor.findChange(renaming.textBefore, textarea().value);
        if (!change) return;
        change.kind = "";
        change.time = Date.now();
        renaming.change = change;
        pushOwnChange(change);
    };

    const dropRenameChange = function () {
        if (renaming.change && ownChanges[ownChanges.length - 1] === renaming.change) ownChanges.pop();
        renaming.change = null;
    };

    const drawRenameMarks = function () {
        if (!renaming) return;
        renaming.marks.forEach(function (mark) { mark.remove(); });
        renaming.marks = renaming.places.map(drawRenameMark);
    };

    const drawRenameMark = function (place) {
        const line = lineOfPlace(place);
        const column = place - line.start + 1;
        const from = box.getPlaceOf(line.index + 1, column);
        const to = box.getPlaceOf(line.index + 1, column + renaming.word.length);
        const ROOM = 2; // px at each side of the name
        return box.createOverCode(function () {
            return Box({ left: from.left - ROOM, top: from.top, width: Math.max(0, to.left - from.left) + 2 * ROOM, height: from.height, ..._s.renameMark });
        });
    };

    const isCaretInName = function () {
        const start = renaming.places[renaming.main];
        const elem = textarea();
        return (elem.selectionStart >= start && elem.selectionEnd <= start + renaming.word.length);
    };

    const forgetRename = function () {
        if (!renaming) return;
        const { marks, onEnd } = renaming;
        renaming = null;
        marks.forEach(function (mark) { mark.remove(); });
        if (onEnd) onEnd(box);
    };

    // WHY the old word for an empty name: the code would have a hole in every place, and its step of undo goes with it
    const finishRename = function () {
        if (!renaming) return;
        if (renaming.word === "") {
            const { places, firstWord, textBefore } = renaming;
            const caret = textarea().selectionStart;
            const placesBefore = places.filter(function (place) { return place < caret || place === places[renaming.main]; }).length;
            dropRenameChange();
            renaming.word = firstWord;
            isTakingBack = 1;
            writeWholeText(textBefore, Math.min(textBefore.length, caret + placesBefore * firstWord.length));
            isTakingBack = 0;
        }
        forgetRename();
    };

    // Returns true when the key was for the renaming
    const onRenameKey = function (event) {
        if (!renaming || event.isComposing || !["Enter", "Tab", "Escape"].includes(event.key)) return false;
        event.preventDefault();
        const isEmpty = (renaming.word === "");
        finishRename();
        if (!isEmpty) textarea().setSelectionRange(textarea().selectionEnd, textarea().selectionEnd);
        return true;
    };

    // Ctrl (Cmd) + Z right after such a change, and the same key with Shift (Ctrl + Y) right after that. Returns 1 when
    // it was one: every other undo is the one of the browser.
    const onUndoKey = function (event) {
        if (!(event.ctrlKey || event.metaKey) || event.altKey) return 0;
        const key = event.key.toLowerCase();
        if (key !== "z" && key !== "y") return 0;
        const isBack = (key === "z" && !event.shiftKey);
        if (box.ownUndo != 1) return isBack ? undoWholeChange() : redoWholeChange();
        stepOwnChange(isBack);
        return 1;
    };

    const undoWholeChange = function () {
        const last = wholeChanges[wholeChanges.length - 1];
        if (!last || box.value !== last.after) return 0;
        undoneChange = wholeChanges.pop();
        writeWholeText(last.before, last.cursor);
        return 1;
    };

    const redoWholeChange = function () {
        const change = undoneChange;
        if (!change || box.value !== change.before) return 0;
        wholeChanges.push(change);
        undoneChange = null;
        writeWholeText(change.after, Math.min(change.cursor, change.after.length));
        return 1;
    };

    // The selected found text; the next one is selected after it. With none selected it only goes to the next one.
    const replaceSelectedFound = function () {
        if (!isFindOpen || box.readOnly == 1) return;
        if (cancelFindRefresh) refreshFound();
        if (selectedFoundIndex() >= 0) {
            const focused = document.activeElement;
            insertAtSelection(box.replaceField.text);
            if (box.findBar.elem.contains(focused)) focused.focus({ preventScroll: true });
            refreshFound();
        }
        stepFound(1);
    };

    // Returns how many were replaced.
    const replaceEveryFound = function () {
        if (!isFindOpen || box.readOnly == 1) return 0;
        refreshFound();
        const count = foundPlaces.length;
        if (count === 0) return 0;
        const oldText = box.value;
        const newPart = box.replaceField.text;
        const length = box.findText.length;
        const first = foundPlaces[0];
        const last = foundPlaces[count - 1] + length;
        let changed = "";
        let end = first;
        foundPlaces.forEach(function (place) {
            changed += oldText.slice(end, place) + newPart;
            end = place + length;
        });
        if (oldText.slice(first, last).includes("\n")) {
            changeWholeText(oldText.slice(0, first) + changed + oldText.slice(last), first);
        } else {
            textarea().setSelectionRange(first, last);
            insertAtSelection(changed);
        }
        textarea().focus({ preventScroll: true }); // (undo takes it back from here)
        findNote = CodeEditor.fillText(box.findTexts.replaced, { count: count });
        refreshFound();
        return count;
    };

    // *** THE BAR OF FIND AND REPLACE, made the first time it opens:

    const paintFindButton = function (button) {
        const look = _s.findButton;
        const restColor = (button.isPressedIn) ? look.onColor : "transparent";
        button.color = (button.isMouseOver) ? look.hoverColor : restColor;
        button.borderColor = (button.isPressedIn) ? look.onBorderColor : look.borderColor;
    };

    // name: read by a screen reader, and shown as a hint when the button has no text of its own
    const createFindButton = function (name, content, hasIcon, onClick) {
        const look = _s.findButton;
        const button = Button({
            width: "auto",
            height: look.size,
            fontSize: look.fontSize,
            textColor: look.textColor,
            color: "transparent",
            border: look.border,
            borderColor: look.borderColor,
            round: look.round,
            shrink: 0,
            css: { minWidth: look.size + "px", padding: (hasIcon) ? "0" : "0 " + look.padding + "px", display: "flex",
                alignItems: "center", justifyContent: "center", boxSizing: "border-box", whiteSpace: "nowrap" },
        });
        button.minimal = 1;
        if (hasIcon) button.text = CodeEditor.findIcon(content, look.iconSize);
        else button.plainText = content;
        button.aria = { label: name };
        button.setFocusRing(look.ringColor);
        button.onHoverChange(function (self, isOver) {
            button.isMouseOver = isOver;
            paintFindButton(button);
            if (name !== content) showFindHint(button, name, isOver);
        });
        button.on("click", onClick);
        return button;
    };

    const hideFindHint = function () {
        if (box.findHint) box.findHint.remove();
        box.findHint = null;
    };

    const showFindHint = function (button, name, isOver) {
        hideFindHint();
        if (typeof Tooltip === "undefined") {
            // WHY the property of the element: basic.js has no prop for the title of the browser
            button.elem.title = name;
            return;
        }
        if (!isOver) return;
        box.findHint = Tooltip.show(button, name, Tooltip.looks[_s.findButton.hintStyleName] || {}, "bottom");
        box.own(box.findHint);
    };

    // A button that stays pressed in: match case, whole word, the row of replace
    const pressIn = function (button, isOn) {
        button.isPressedIn = isOn;
        button.aria = { pressed: (isOn) ? "true" : "false" };
        paintFindButton(button);
    };

    const createFindField = function (name) {
        const look = _s.findField;
        const field = Input({
            width: 1,
            grow: 1,
            height: look.height,
            fontSize: look.fontSize,
            textColor: look.textColor,
            color: look.color,
            border: look.border,
            borderColor: look.borderColor,
            round: look.round,
            placeholder: name,
            css: { minWidth: look.minWidth + "px" },
        });
        const input = field.inputElement;
        input.classList.add("code-editor-find-field");
        input.spellcheck = false;
        input.setAttribute("autocomplete", "off");
        input.setAttribute("autocorrect", "off");
        input.setAttribute("autocapitalize", "off");
        input.setAttribute("aria-label", name);
        box.listenTo(input, "focus", function () { field.borderColor = look.focusBorderColor; });
        box.listenTo(input, "blur", function () { field.borderColor = look.borderColor; });
        return field;
    };

    const startFindRow = function () {
        const look = _s.findBar;
        return HGroup({ width: "100%", height: look.rowHeight, align: "left center", gap: look.gap, padding: [look.padding, 0], clipContent: 0, shrink: 0 });
    };

    const createFindBar = function () {
        const texts = box.findTexts;
        const variables = {
            "--code-editor-found": _s.found.color,
            "--code-editor-found-active": _s.found.activeColor,
            "--code-editor-found-round": _s.found.round + "px",
            "--code-editor-find-placeholder": _s.findField.placeholderColor,
            "--code-editor-find-padding": _s.findField.padding + "px",
        };
        basic.addCss("code-editor-find", CodeEditor.FIND_CSS);
        Object.keys(variables).forEach(function (name) { box.elem.style.setProperty(name, variables[name]); });

        // LABEL: The marks of the found texts (under the code)
        box.foundLayer = createIn(box.codeArea, function () { return Label({ left: 0, top: 0, textColor: "transparent" }); });
        box.foundLayer.elem.classList.add("code-editor-layer");
        box.foundLayer.aria = { hidden: "true" };
        box.codeArea.elem.insertBefore(box.foundLayer.elem, box.codeLayer.elem);

        box.findBar = createIn(box, function () {
            // GROUP: The bar, over the code
            const bar = VGroup({ left: 0, top: 0, width: "100%", height: "auto", align: "left top", gap: 0, color: _s.findBar.color,
                clipContent: 0, css: { boxSizing: "border-box", borderBottom: "1px solid " + _s.findBar.lineColor } });

                // GROUP: Find
                startFindRow();
                    box.findField = createFindField(texts.find);
                    box.lblFindCount = Label({ width: "auto", fontSize: _s.findCount.fontSize, textColor: _s.findCount.textColor, shrink: 0,
                        textAlign: "right", css: { minWidth: _s.findCount.minWidth + "px", marginRight: _s.findCount.space + "px", whiteSpace: "nowrap" } });
                    box.lblFindCount.aria = { live: "polite" };
                    box.btnMatchCase = createFindButton(texts.matchCase, "matchCase", 1, function () { setFindOption("matchCase", !isMatchCase); });
                    box.btnWholeWord = createFindButton(texts.wholeWord, "wholeWord", 1, function () { setFindOption("wholeWord", !isWholeWord); });
                    box.btnFindPrevious = createFindButton(texts.previous, "previous", 1, function () { stepFound(-1); });
                    box.btnFindNext = createFindButton(texts.next, "next", 1, function () { stepFound(1); });
                    box.btnShowReplace = createFindButton(texts.showReplace, "replace", 1, function () { showReplaceRow(!isReplaceShown); });
                    box.btnCloseFind = createFindButton(texts.close, "close", 1, closeFindBar);
                endGroup();

                // GROUP: Replace
                box.replaceRow = startFindRow();
                    box.replaceField = createFindField(texts.replace);
                    box.btnReplace = createFindButton(texts.replaceOne, texts.replaceOne, 0, replaceSelectedFound);
                    box.btnReplaceAll = createFindButton(texts.replaceAll, texts.replaceAll, 0, replaceEveryFound);
                endGroup();

            endGroup();
            return bar;
        });
        // WHY first in the box: the Tab key goes from the bar to the code under it
        box.elem.insertBefore(box.findBar.elem, box.elem.firstChild);
        // WHY: a press on a button keeps the focus in the field (typing goes on)
        box.findBar.on("mousedown", function (self, event) { if (event.target.tagName !== "INPUT") event.preventDefault(); });
        box.listenTo(box.findField.inputElement, "input", onFindInput);
        box.listenTo(box.findBar.elem, "keydown", onFindBarKey);
        box.findField.text = box.findText;
        pressIn(box.btnMatchCase, isMatchCase);
        pressIn(box.btnWholeWord, isWholeWord);
    };

    // A new look (setTheme): the bar is made again in it.
    const remakeFindBar = function () {
        if (!box.findBar) return;
        const wasOpen = isFindOpen;
        const newPart = box.replaceField.text;
        isFindOpen = 0;
        hideFindHint();
        box.findBar.remove();
        box.foundLayer.remove();
        box.findBar = null;
        box.foundLayer = null;
        placeFindBar();
        if (!wasOpen) return;
        createFindBar();
        box.replaceField.text = newPart;
        showFindBar();
    };

    // LAYOUT: the code stands under the bar
    const placeFindBar = function () {
        const rowCount = (isReplaceShown) ? 2 : 1;
        const height = (isFindOpen) ? rowCount * _s.findBar.rowHeight + 1 : 0; // (+ its line)
        [box.gutter, box.codeArea].forEach(function (part) {
            part.top = height;
            part.height = (height > 0) ? "calc(100% - " + height + "px)" : "100%";
        });
        drawVisibleLines(1);
    };

    const showReplaceRow = function (isShown) {
        isReplaceShown = (isShown && box.readOnly != 1) ? 1 : 0;
        box.replaceRow.visible = isReplaceShown;
        box.btnShowReplace.visible = (box.readOnly == 1) ? 0 : 1;
        pressIn(box.btnShowReplace, isReplaceShown);
        placeFindBar();
    };

    const showFindBar = function () {
        isFindOpen = 1;
        box.findBar.visible = 1;
        box.foundLayer.visible = 1;
        showReplaceRow(isReplaceShown);
        refreshFound();
    };

    const openFindBar = function (withReplace) {
        const chosen = box.getSelectedText();
        const canFindChosen = (chosen !== "" && !chosen.includes("\n") && chosen.length <= MAX_CHOSEN_FIND_LETTERS);
        closeCompletion();
        if (!box.findBar) createFindBar();
        if (withReplace) isReplaceShown = 1;
        if (canFindChosen) {
            box.findText = chosen;
            box.findField.text = chosen;
        }
        findNote = "";
        showFindBar();
        box.findField.inputElement.focus({ preventScroll: true });
        box.findField.inputElement.select();
    };

    const closeFindBar = function () {
        if (!isFindOpen) return;
        const hasFocus = box.findBar.elem.contains(document.activeElement);
        if (cancelFindRefresh) cancelFindRefresh();
        cancelFindRefresh = null;
        isFindOpen = 0;
        hideFindHint();
        box.findBar.visible = 0;
        box.foundLayer.visible = 0;
        placeFindBar();
        if (hasFocus) box.focusEditor(); // (the found text stays selected)
    };

    const setFindOption = function (name, isOn) {
        if (name === "matchCase") isMatchCase = (isOn) ? 1 : 0;
        else isWholeWord = (isOn) ? 1 : 0;
        if (!box.findBar) return;
        pressIn(box.btnMatchCase, isMatchCase);
        pressIn(box.btnWholeWord, isWholeWord);
        findNote = "";
        refreshFound();
    };

    // The keys in the two fields. The buttons keep Enter and Space.
    const onFindBarKey = function (self, event) {
        if (event.key !== "Enter" || event.isComposing || event.target.tagName !== "INPUT") return;
        event.preventDefault();
        const isReplaceField = (event.target === box.replaceField.inputElement);
        if (!isReplaceField) stepFound((event.shiftKey) ? -1 : 1);
        else if (event.ctrlKey || event.metaKey) replaceEveryFound();
        else replaceSelectedFound();
    };

    // The work of a key of find, or null. Ctrl (macOS: Cmd) + F, with replace: Ctrl + H (macOS: Option + Cmd + F);
    // F3 or Ctrl (Cmd) + G: the next one, with Shift the one before; Escape closes the bar.
    const findWorkOfKey = function (event) {
        if (event.key === "Escape") return (isFindOpen) ? closeFindBar : null;
        const step = function () {
            if (isFindOpen) stepFound((event.shiftKey) ? -1 : 1);
            else openFindBar(0);
        };
        if (event.key === "F3") return step;
        // WHY not Ctrl on macOS: there Ctrl + F and Ctrl + H are keys of every text field (go right, delete a letter)
        const isCommand = (CodeEditor.IS_MAC) ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
        if (!isCommand) return null;
        // WHY code: with Option a key of macOS gives another letter
        const letter = (event.altKey && event.code === "KeyF") ? "f" : event.key.toLowerCase();
        if (letter === "g" && !event.altKey) return step;
        if (letter === "h" && !CodeEditor.IS_MAC && !event.altKey) return function () { openFindBar(1); };
        if (letter !== "f" || event.shiftKey || (event.altKey && !CodeEditor.IS_MAC)) return null;
        return function () { openFindBar(event.altKey); };
    };

    const onFindKey = function (self, event) {
        if (box.searchable != 1 || event.isComposing || !event.key) return; // (an autofill has no key)
        const work = findWorkOfKey(event);
        if (!work) return;
        event.preventDefault();
        event.stopPropagation(); // WHY: the page around it must not close or search with the same key
        work();
    };

    const onKeyDown = function (event) {
        if (onRenameKey(event)) return;
        if (onCompletionKey(event)) return; // WHY first: the keys of an open list are its own (Escape does not leave)
        const isTab = (event.key === "Tab");
        const isCommentKey = (event.key === "/" && (event.ctrlKey || event.metaKey));
        if (event.key === "Escape") canLeaveWithTab = 1;
        else if (!isTab) canLeaveWithTab = 0;

        if (isTab && canLeaveWithTab) {
            canLeaveWithTab = 0;
            return; // WHY: The Tab of the browser: a keyboard user can leave the editor.
        }
        if (box.readOnly == 1) return;

        if (onUndoKey(event)) {
            event.preventDefault();
        } else if (isTab) {
            event.preventDefault();
            if (event.shiftKey) onShiftTabKey();
            else onTabKey();
        } else if (event.key === "Enter" && !event.isComposing) {
            event.preventDefault();
            onEnterKey();
        } else if (event.key === "Backspace" && !event.isComposing) {
            if (onBackspaceKey()) event.preventDefault();
        } else if (isCommentKey) {
            event.preventDefault();
            toggleLineComment();
        } else if (isCompletionShortcut(event)) {
            event.preventDefault();
            openCompletion(1);
        }
    };

    // LOOK: everything that comes from the style (the first drawing and setTheme)
    const applyLook = function () {
        const text = _s.text;
        const fontCss = { fontFamily: text.fontFamily, fontSize: text.fontSize + "px", lineHeight: text.lineHeight + "px" };
        box.props(_s.box);
        box.gutter.color = _s.gutter.color;
        // WHY the font of the code on these two: their widths are written in ch, the width of a letter of their own font.
        box.gutter.css = { ...fontCss, borderRight: "1px solid " + _s.gutter.lineColor };
        box.codeArea.css = fontCss;
        box.gutterLayer.css = { ...fontCss, color: _s.gutter.textColor };
        box.codeLayer.css = { ...fontCss, color: text.color, tabSize: box.tabSize };
        box.activeLine.color = _s.activeLine.color;
        Object.assign(textarea().style, fontCss, {
            padding: text.paddingY + "px " + text.paddingX + "px",
            caretColor: text.caretColor,
            tabSize: box.tabSize,
        });
        const variables = { "--code-editor-selection": _s.selection.color, "--code-editor-placeholder": _s.placeholder.color,
            "--code-editor-active-number": _s.gutter.activeTextColor, ...CodeEditor.barVariables(_s.scrollBar) };
        Object.keys(_s.kinds).forEach(function (kind) { variables["--code-editor-" + kind] = _s.kinds[kind]; });
        Object.keys(variables).forEach(function (name) { box.elem.style.setProperty(name, variables[name]); });
        refreshGutterWidth();
        forgetLineRows(); // the font can be another one
        drawVisibleLines(1);
    };

    // Everything of a new text
    const showValue = function () {
        lines = [""];
        lineRows = [0];
        lineStates = [null];
        validStateCount = 1;
        readValue();
        textarea().scrollTop = 0;
        textarea().scrollLeft = 0;
        box.cursorLine = 1;
        box.cursorColumn = 1;
        refreshGutterWidth();
        drawVisibleLines(1);
        wholeChanges = [];
        undoneChange = null;
        ownChanges = [];
        undoneOwnChanges = [];
        textBeforeComposing = null;
        if (isFindOpen) refreshFound();
    };

    // LAYOUT: a row that is not seen comes to the middle of the view
    const showRowAt = function (top) {
        const elem = textarea();
        const margin = CARET_MARGIN_LINES * lineHeight();
        const isSeen = (top - margin >= elem.scrollTop && top + lineHeight() + margin <= elem.scrollTop + elem.clientHeight);
        if (!isSeen) elem.scrollTop = Math.max(0, top - elem.clientHeight / 2);
    };

    // The same for a part of a long line, from its left side to its right side
    const showColumns = function (left, right) {
        const elem = textarea();
        const room = elem.clientWidth - 2 * _s.text.paddingX;
        const isSeen = (left >= elem.scrollLeft && right <= elem.scrollLeft + room);
        if (isSeen) return;
        elem.scrollLeft = (right <= room) ? 0 : Math.max(0, left - room / 2);
    };

    // *** PUBLIC FUNCTIONS:

    // The place of a letter (line and column from 1), counted from the first letter of the code: { left, top, height }.
    // The column after the last letter is the end of the line.
    box.getPlaceOf = function (lineNumber, column = 1) {
        const index = basic.clamp(Math.round(lineNumber), 1, lines.length) - 1;
        const letters = basic.clamp(Math.round(column), 1, lines[index].length + 1) - 1;
        refreshLineRows();
        const place = positionInLine({ index: index }, letters);
        return { left: place.left, top: place.top, height: lineHeight() };
    };
    // USAGE: editor.getPlaceOf(3, 5).left

    // The letter at a place of the window (clientX, clientY of a mouse event): { line, column }, or null: no letter there.
    box.getPositionAt = function (clientX, clientY) {
        const elem = textarea();
        const area = elem.getBoundingClientRect();
        const scale = (area.width / elem.offsetWidth) || 1; // (a page with a zoom)
        const x = (clientX - area.left) / scale;
        const y = (clientY - area.top) / scale;
        if (x < 0 || y < 0 || x > elem.clientWidth || y > elem.clientHeight) return null;
        const left = x + elem.scrollLeft - _s.text.paddingX;
        const row = Math.floor((y + elem.scrollTop - _s.text.paddingY) / lineHeight());
        refreshLineRows();
        const rowCount = (isWrapped()) ? rowStarts[lines.length] : lines.length;
        if (left < 0 || row < 0 || row >= rowCount) return null;
        const index = lineOfRow(row);
        // The last letter that starts at or before the place
        let first = 0;
        let last = lines[index].length;
        while (first < last) {
            const middle = Math.ceil((first + last) / 2);
            const place = positionInLine({ index: index }, middle);
            const placeRow = Math.round(place.top / lineHeight());
            if (placeRow < row || (placeRow === row && place.left <= left)) first = middle;
            else last = middle - 1;
        }
        return (first < lines[index].length) ? { line: index + 1, column: first + 1 } : null;
    };
    // USAGE: const letter = editor.getPositionAt(event.clientX, event.clientY)

    // Makes objects of the page over the code: they go with its scroll. Returns what the function returns.
    // A clickable object takes the mouse; the others leave it to the code.
    box.createOverCode = function (makeObjects) {
        if (!box.overLayer) createIn(box.codeArea, createOverLayer);
        placeOverLayer();
        return createIn(box.overLayer, makeObjects);
    };
    // USAGE: editor.createOverCode(function () { return Box({ left: 0, top: 40, width: 60, height: 20 }); })

    // silent: 1 -> onChange is not called. NOTE: The undo of the browser starts again with a new text.
    box.setValue = function (value, silent = 0) {
        const text = (value === null || value === undefined) ? "" : String(value);
        if (text === textarea().value) return; // the same text: nothing to draw, no onChange
        closeCompletion();
        forgetRename();
        textarea().value = text;
        showValue();
        // WHY: a waiting onChange would tell the new text of the page as a text that was written.
        if (silent) forgetWaitingChange();
        else tellChange();
    };
    // USAGE: get: editor.value (or editor.getValue()), set: editor.setValue("x = 1\n")

    box.getValue = function () {
        return textarea().value;
    };

    // With changeDelay: an onChange that waits comes now (before a save, or before another text is put into the editor).
    box.flushChange = function () {
        if (!cancelChange) return;
        forgetWaitingChange();
        box.onChange(box);
    };
    // USAGE: editor.flushChange()

    // At the cursor, over the selected text. Undo takes it back.
    box.insertText = function (text) {
        insertAtSelection(String(text));
    };
    // USAGE: editor.insertText("print(x)")

    // The focus goes to the code. NOTE: without ownUndo a WebKit window of an app does it a moment later.
    box.undo = function () {
        textarea().focus({ preventScroll: true });
        if (box.readOnly == 1) return;
        if (box.ownUndo == 1) stepOwnChange(1);
        else if (!undoWholeChange()) document.execCommand("undo");
    };
    // USAGE: SmartButton({ labelText: "Undo", onClick: function () { editor.undo(); } })

    box.redo = function () {
        textarea().focus({ preventScroll: true });
        if (box.readOnly == 1) return;
        if (box.ownUndo == 1) stepOwnChange(0);
        else if (!redoWholeChange()) document.execCommand("redo");
    };

    // One name in several places is written once: places: [{ line, column }] where it stands (from 1), the first one is
    // written in; length: of the name. onEnd(self): it is over. It needs ownUndo: 1. Returns 1 when it has begun.
    box.startRename = function (places, length, onEnd = null) {
        finishRename();
        if (box.ownUndo != 1 || box.readOnly == 1 || places.length === 0) return 0;
        closeCompletion();
        const starts = places.map(function (place) { return placeOfLetter(place.line, place.column); });
        const text = textarea().value;
        const word = text.slice(starts[0], starts[0] + length);
        const isSameWord = starts.every(function (start) { return text.slice(start, start + length) === word; });
        if (!isSameWord || !word) return 0;
        const inOrder = starts.slice().sort(function (a, b) { return a - b; });
        textarea().focus({ preventScroll: true });
        textarea().setSelectionRange(starts[0], starts[0] + length);
        renaming = { places: inOrder, main: inOrder.indexOf(starts[0]), word: word, firstWord: word, text: text, textBefore: text, change: null, marks: [], onEnd: onEnd };
        showPlace(starts[0]);
        readCursor();
        drawRenameMarks();
        return 1;
    };
    // USAGE: editor.startRename([{ line: 8, column: 5 }, { line: 1, column: 5 }], "btnName".length)

    box.endRename = function () {
        finishRename();
    };

    box.isRenaming = function () {
        return renaming !== null;
    };

    box.getSelectedText = function () {
        const elem = textarea();
        return elem.value.slice(elem.selectionStart, elem.selectionEnd);
    };

    box.setLanguage = function (language) {
        closeCompletion();
        box.language = language;
        validStateCount = 1;
        drawVisibleLines(1);
    };
    // USAGE: editor.setLanguage("python")

    box.setReadOnly = function (value) {
        box.readOnly = basic.isOn(value) ? 1 : 0;
        textarea().readOnly = (box.readOnly == 1);
        if (box.readOnly == 1) closeCompletion();
        if (box.findBar) showReplaceRow(isReplaceShown);
    };
    // USAGE: editor.setReadOnly(1)

    box.setShowLineNumbers = function (value) {
        box.showLineNumbers = basic.isOn(value) ? 1 : 0;
        refreshGutterWidth();
        drawVisibleLines(0);
    };
    // USAGE: editor.setShowLineNumbers(0)

    // The line at the top of the view stays there.
    box.setWrapLines = function (value) {
        const line = box.getTopLine();
        closeCompletion();
        box.wrapLines = basic.isOn(value) ? 1 : 0;
        applyWrapLines();
        drawVisibleLines(1);
        textarea().scrollLeft = 0;
        box.scrollToLine(line);
    };
    // USAGE: editor.setWrapLines(1)

    // The line at the top of the view (from 1), and a line put there. The cursor stays where it is.
    box.getTopLine = function () {
        return Math.min(lines.length, lineOfRow(Math.floor(textarea().scrollTop / lineHeight())) + 1);
    };

    box.scrollToLine = function (lineNumber) {
        const line = basic.clamp(Math.round(lineNumber), 1, lines.length);
        textarea().scrollTop = rowOfLine(line - 1) * lineHeight();
        drawVisibleLines(0);
    };
    // USAGE: other.scrollToLine(editor.getTopLine())

    // The line that is read now, for a second view that goes with this one: { line, place }.
    // place: where it stands in the view, 0 (the top of the text is seen) to 1 (its end is seen). line: from 1, with its part (3.5).
    // WHY not the top line: at the end of a text the last line is read, and it is not at the top.
    box.getReadingPlace = function () {
        const elem = textarea();
        const room = elem.scrollHeight - elem.clientHeight;
        const place = (room > 0) ? basic.clamp(elem.scrollTop / room, 0, 1) : 0;
        refreshLineRows();
        const rowCount = (isWrapped()) ? rowStarts[lines.length] : lines.length;
        const row = (elem.scrollTop + place * elem.clientHeight - _s.text.paddingY) / lineHeight();
        if (row <= 0) return { line: 1, place: place };
        if (row >= rowCount) return { line: lines.length + 1, place: place };
        const index = lineOfRow(Math.floor(row));
        return { line: index + 1 + (row - rowOfLine(index)) / rowCountOfLine(index), place: place };
    };
    // USAGE: view.scrollToLine(editor.getReadingPlace().line, editor.getReadingPlace().place)

    box.setTabSize = function (size) {
        box.tabSize = size;
        textarea().style.tabSize = size;
        box.codeLayer.css.tabSize = size;
        forgetLineRows();
        drawVisibleLines(0);
    };
    // USAGE: editor.setTabSize(2)

    // Puts the cursor at the start of a line (from 1) and shows it.
    box.goToLine = function (lineNumber) {
        const elem = textarea();
        const line = basic.clamp(Math.round(lineNumber), 1, lines.length);
        let place = 0;
        for (let i = 0; i < line - 1; i++) place += lines[i].length + 1;
        elem.focus({ preventScroll: true });
        elem.setSelectionRange(place, place);
        showRowAt(rowOfLine(line - 1) * lineHeight());
        drawVisibleLines(0);
        readCursor();
    };
    // USAGE: editor.goToLine(120)

    box.focusEditor = function () {
        textarea().focus({ preventScroll: true });
    };
    // USAGE: editor.focusEditor()

    // Another style package while it is on the page. A style given by the page stays over it.
    box.setTheme = function (styleName) {
        box.styleName = styleName;
        _s = styleOfPackage(styleName);
        box.style = _s;
        applyLook();
        drawRenameMarks();
        removeCompletionList();
        remakeFindBar();
    };
    // USAGE: editor.setTheme("dark")

    // Another size of the code while it is on the page (a setting of the person); it stays with another style package.
    // The line at the top of the view stays there; line numbers with a size of their own change in the same proportion.
    box.setTextSize = function (fontSize, lineHeight = Math.round(fontSize * LINE_HEIGHT_OF_FONT)) {
        const topLine = box.getTopLine();
        const numberSize = Math.round(_s.gutter.fontSize * fontSize / _s.text.fontSize);
        pageStyle = {
            ...pageStyle,
            text: { ...(pageStyle && pageStyle.text), fontSize: fontSize, lineHeight: lineHeight },
            gutter: { ...(pageStyle && pageStyle.gutter), fontSize: numberSize },
        };
        box.setTheme(box.styleName);
        box.scrollToLine(topLine);
    };
    // USAGE: editor.setTextSize(16)

    // Code completion: a new list of items (a text is an item too). An open list follows it.
    box.setCompletionItems = function (items) {
        box.completionItems = (items || []).slice();
        completionEntries = box.completionItems.map(CodeEditor.createCompletionEntry).filter(function (entry) {
            return entry.text !== "";
        });
        if (isCompletionOpen) showCompletionMatches();
    };
    // USAGE: editor.setCompletionItems([{ text: "customers", kind: "table" }, { text: "email", kind: "column", parent: "customers" }])

    // Opens the list of the word at the caret, as Ctrl + Space (Ex: a button of a toolbar).
    box.openCompletion = function () {
        box.focusEditor();
        openCompletion(1);
    };
    // USAGE: editor.openCompletion()

    box.closeCompletion = function () {
        closeCompletion();
    };

    box.isCompletionOpen = function () {
        return isCompletionOpen;
    };

    // The bar of find and replace, as Ctrl (Cmd) + F. withReplace: 1: its second row too
    box.openFind = function (withReplace = 0) {
        openFindBar(basic.isOn(withReplace));
    };
    // USAGE: editor.openFind()

    box.closeFind = function () {
        closeFindBar();
    };

    box.isFindOpen = function () {
        return isFindOpen;
    };

    // Opens the bar when it is closed. The first found text from the cursor is selected.
    box.setFindText = function (text) {
        if (!isFindOpen) openFindBar(0);
        box.findField.text = text;
        onFindInput();
    };
    // USAGE: editor.setFindText("total")

    box.findNext = function () {
        stepFound(1);
    };

    box.findPrevious = function () {
        stepFound(-1);
    };

    // The selected found text gets the text of the field of replace; the next one is selected.
    box.replaceFound = function (text = null) {
        if (isFindOpen && text !== null) box.replaceField.text = text;
        replaceSelectedFound();
    };
    // USAGE: editor.replaceFound("sum")

    // Returns how many were changed. One step of undo takes them back.
    box.replaceAllFound = function (text = null) {
        if (isFindOpen && text !== null) box.replaceField.text = text;
        return replaceEveryFound();
    };
    // USAGE: editor.replaceAllFound("sum")

    // 0: the keys of find are left to the page
    box.setSearchable = function (value) {
        box.searchable = basic.isOn(value) ? 1 : 0;
        if (box.searchable != 1) closeFindBar();
    };
    // USAGE: editor.setSearchable(0)

    // *** OBJECT VIEW:

    basic.addCss("code-editor",
        ".code-editor-textarea { position: absolute; left: 0; top: 0; width: 100%; height: 100%; margin: 0; border: 0; outline: none;" +
        " resize: none; box-sizing: border-box; background: transparent; color: transparent; -webkit-text-fill-color: transparent;" +
        " white-space: pre; overflow: auto; pointer-events: auto; user-select: text; -webkit-user-select: text; font-variant-ligatures: none; }" +
        ".code-editor-textarea::selection { background: var(--code-editor-selection); }" +
        ".code-editor-textarea::placeholder { color: var(--code-editor-placeholder); -webkit-text-fill-color: var(--code-editor-placeholder); }" +
        ".code-editor-textarea::-webkit-scrollbar { width: var(--code-editor-bar-size); height: var(--code-editor-bar-size); }" +
        ".code-editor-textarea::-webkit-scrollbar-thumb { background-color: var(--code-editor-bar); border: 0 solid transparent;" +
        " background-clip: padding-box; background-repeat: no-repeat; background-position: center; }" +
        ".code-editor-textarea::-webkit-scrollbar-thumb:hover, .code-editor-textarea::-webkit-scrollbar-thumb:active { background-color: var(--code-editor-bar-hover); }" +
        ".code-editor-textarea::-webkit-scrollbar-track:vertical { margin: var(--code-editor-bar-ends-v); }" +
        ".code-editor-textarea::-webkit-scrollbar-thumb:vertical { border-width: var(--code-editor-bar-border-v); border-radius: var(--code-editor-bar-round-v); }" +
        ".code-editor-textarea::-webkit-scrollbar-thumb:vertical:hover, .code-editor-textarea::-webkit-scrollbar-thumb:vertical:active { border-width: var(--code-editor-bar-hover-border-v); border-radius: var(--code-editor-bar-hover-round-v); background-image: var(--code-editor-bar-grip-v); }" +
        ".code-editor-textarea::-webkit-scrollbar-track:horizontal { margin: var(--code-editor-bar-ends-h); }" +
        ".code-editor-textarea::-webkit-scrollbar-thumb:horizontal { border-width: var(--code-editor-bar-border-h); border-radius: var(--code-editor-bar-round-h); }" +
        ".code-editor-textarea::-webkit-scrollbar-thumb:horizontal:hover, .code-editor-textarea::-webkit-scrollbar-thumb:horizontal:active { border-width: var(--code-editor-bar-hover-border-h); border-radius: var(--code-editor-bar-hover-round-h); background-image: var(--code-editor-bar-grip-h); }" +
        ".code-editor-textarea::-webkit-scrollbar-corner { background: transparent; }" +
        ".code-editor-layer { white-space: pre; font-variant-ligatures: none; overflow: visible; width: max-content; }" +
        ".code-editor-wrapped { white-space: pre-wrap; overflow-wrap: break-word; }" +
        // WHY scroll: a bar that comes with a longer text would make the room narrower and move the rows again
        ".code-editor-textarea.code-editor-wrapped { overflow: hidden scroll; }" +
        ".code-editor-active-number { color: var(--code-editor-active-number); }" +
        CodeEditor.KIND_NAMES.map(function (kind) { return ".code-editor-" + kind + " { color: var(--code-editor-" + kind + "); }"; }).join("")
    );

    // BOX: The line numbers
    box.gutter = startBox({ left: 0, top: 0, height: "100%", css: { boxSizing: "border-box" } });

        // LABEL: The numbers that are seen
        box.gutterLayer = Label({ top: 0, textAlign: "right" });
        box.gutterLayer.elem.classList.add("code-editor-layer");
        box.gutterLayer.css.left = "auto";
        box.gutterLayer.aria = { hidden: "true" };

    endBox();

    // BOX: The code
    box.codeArea = startBox({ top: 0, height: "100%", color: "transparent" });

        // BOX: The line of the cursor
        box.activeLine = Box({ left: 0, width: "100%" });

        // LABEL: The colored code that is seen (behind the textarea)
        box.codeLayer = Label({ left: 0, top: 0 });
        box.codeLayer.elem.classList.add("code-editor-layer");
        box.codeLayer.aria = { hidden: "true" };

    endBox();

    // TEXTAREA: The typing. A raw element: basic.js has no object of more lines. Its text is transparent, over the colors.
    box.textareaElem = document.createElement("textarea");
    box.textareaElem.classList.add("code-editor-textarea");
    box.textareaElem.spellcheck = false;
    box.textareaElem.setAttribute("autocomplete", "off");
    box.textareaElem.setAttribute("autocorrect", "off");
    box.textareaElem.setAttribute("autocapitalize", "off");
    box.textareaElem.setAttribute("aria-label", box.ariaLabel);
    box.textareaElem.placeholder = box.placeholder;
    box.textareaElem.readOnly = (box.readOnly == 1);
    box.textareaElem.value = (box.value === null || box.value === undefined) ? "" : String(box.value);
    box.codeArea.elem.appendChild(box.textareaElem);

    // *** OBJECT INIT CODE:

    box.listenTo(textarea(), "input", onInput);
    box.listenTo(textarea(), "beforeinput", onBeforeInput);
    box.listenTo(textarea(), "compositionend", function () {
        if (renaming) onInput();
        else if (textBeforeComposing !== null) keepChange(textBeforeComposing);
    });
    box.listenTo(textarea(), "input", function (self, event) { onCompletionInput(event); }); // after onInput: it reads the new text
    box.listenTo(textarea(), "scroll", function () {
        drawVisibleLines(0);
        topLine = box.getTopLine();
    });
    box.listenTo(textarea(), "keydown", function (self, event) { onKeyDown(event); });
    box.listenTo(box.elem, "keydown", onFindKey); // WHY after onKeyDown: Escape closes an open completion list first
    box.listenTo(textarea(), "keyup", readCursor);
    box.listenTo(textarea(), "mouseup", readCursor);
    box.listenTo(textarea(), "focus", readCursor);
    box.listenTo(textarea(), "blur", function () {
        closeCompletion();
        finishRename();
        // WHY: a click on another file comes after it, and its text would take the place of the last letters.
        if (!box.isRemoved) box.flushChange(); // (an editor that is removed is left too)
    });
    box.listenTo(document, "selectionchange", function () {
        if (document.activeElement !== textarea()) return;
        if (renaming && !isCaretInName()) finishRename();
        readCursor();
        refreshCompletion();
    });
    // WHY: The first drawing has no height when the box is not on the page yet; a new height shows more lines.
    box.onResize(function () {
        const widthBefore = measuredWidth;
        drawVisibleLines(0);
        // WHY topLine and not the scroll now: the browser may already have shortened it to the new height of the text
        if (isWrapped() && widthBefore !== "" && widthBefore !== measuredWidth) box.scrollToLine(topLine);
    });
    // WHY: a font that comes after the first drawing has letters of other widths
    box.listenTo(document.fonts, "loadingdone", function () {
        forgetLineRows();
        drawVisibleLines(0);
    });

    applyWrapLines();
    readValue();
    applyLook();
    box.setCompletionItems(params.completionItems); // WHY: a copy: the default [] is not shared between editors

    return endObject(box);

};

// *** STATIC VARIABLES AND FUNCTIONS:

CodeEditor.KIND_NAMES = ["keyword", "string", "number", "comment", "builtin", "function", "property", "tag", "attribute", "variable"];

// *** COLORED HTML (no editor):

// A code text as HTML in the colors of its language and of the package styleName, every part escaped.
// USAGE: Label({ width: 400, text: CodeEditor.colorHtml(sqlText, "sql", "minimalDark"), css: { whiteSpace: "pre-wrap" } });
CodeEditor.colorHtml = function (text, language = "text", styleName = "light") {
    const definition = CodeEditor.languages[language] || CodeEditor.languages.text;
    const kinds = CodeEditor.kindsOf(styleName);
    let state = null;
    return String(text).split("\n").map(function (line) {
        const colored = line.slice(0, CodeEditor.MAX_COLORED_LETTERS);
        const result = CodeEditor.tokenizeLine(colored, state, definition);
        state = result.state;
        const html = result.parts.map(function (part) { return CodeEditor.coloredPartHtml(part, kinds); }).join("");
        return html + basic.escapeHtml(line.slice(CodeEditor.MAX_COLORED_LETTERS));
    }).join("\n");
};
CodeEditor.MAX_COLORED_LETTERS = 2000; // A longer line is colored up to here

// The colors of the kinds of a package: the ones of light, the package's own over them (a package has only its changes)
CodeEditor.kindsOf = function (styleName) {
    const stylePackage = CodeEditor.styles[styleName] || {};
    const style = stylePackage.style || stylePackage;
    return Object.assign({}, CodeEditorDefaults.style.kinds, style.kinds);
};

// [kind, text] as HTML with its color on the span. WHY not a class: the CSS of the classes comes with an editor
CodeEditor.coloredPartHtml = function (part, kinds) {
    const text = basic.escapeHtml(part[1]);
    const color = (part[0]) ? kinds[part[0]] : "";
    if (!color) return text;
    return '<span style="color: ' + basic.escapeHtml(color) + '">' + text + "</span>";
};

// *** CODE COMPLETION:

CodeEditor.COMPLETION_LETTER = /[\p{L}\p{N}_$]/u; // The letters of a word that is completed
CodeEditor.NAME_QUOTES = ['"', "`"]; // The quotes around a name of SQL (one in the name is written twice)
CodeEditor.MAX_COMPLETION_ROWS = 200; // WHY: a list of thousands of names: the typed letters find the others
CodeEditor.COMPLETION_LIST_LABEL = "Suggestions"; // Read by a screen reader
CodeEditor.completionListCount = 0; // For the ids of the lists (aria-activedescendant)
CodeEditor.measureContext = null; // A canvas that measures the text before the word

CodeEditor.COMPLETION_CSS =
    ".basic_label.code-editor-completion-row { display: flex; align-items: center; gap: var(--code-editor-completion-gap); white-space: pre; font-variant-ligatures: none; }" +
    ".code-editor-completion-row > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }" +
    ".code-editor-completion-text { flex: 0 1 auto; }" +
    ".code-editor-completion-match { color: var(--code-editor-completion-match); font-weight: var(--code-editor-completion-match-weight); }" +
    // WHY 100: when the row is too narrow, the description gets shorter first
    ".code-editor-completion-note { flex: 0 100 auto; font-family: opensans; font-size: var(--code-editor-completion-note-size); color: var(--code-editor-completion-note); }" +
    ".code-editor-completion-kind { flex: 0 0 auto; margin-left: auto; }";

// An item of completionItems, ready to be matched. A text is an item too: "SELECT" -> { text: "SELECT" }.
CodeEditor.createCompletionEntry = function (item) {
    const isText = (typeof item === "string" || typeof item === "number");
    const fields = (isText) ? { text: item } : (item || {});
    const text = String(fields.text ?? "");
    const parent = String(fields.parent ?? "");
    return {
        text: text,
        insertText: String(fields.insertText || text),
        kind: String(fields.kind ?? ""),
        description: String(fields.description ?? ""),
        parent: parent,
        lowerText: text.toLowerCase(),
        lowerParent: parent.toLowerCase(),
        isKeyword: 0,
    };
};

// The name in quotes that ends right before end ("my table" of `"my table".`), or null when there is none
CodeEditor.quotedNameBefore = function (text, end) {
    const quoteMark = text[end - 1];
    if (!CodeEditor.NAME_QUOTES.includes(quoteMark)) return null;
    const lineStart = text.lastIndexOf("\n", end - 1) + 1;
    let start = end - 2;
    while (start >= lineStart) {
        const isQuote = (text[start] === quoteMark);
        const isTwice = (isQuote && start > lineStart && text[start - 1] === quoteMark);
        if (isQuote && !isTwice) return text.slice(start + 1, end - 1).replaceAll(quoteMark + quoteMark, quoteMark);
        start -= (isTwice) ? 2 : 1;
    }
    return null;
};

// The keywords of a language as items, kind "keyword" (made once for a language).
CodeEditor.keywordEntriesOf = function (definition) {
    if (definition.completionKeywordEntries) return definition.completionKeywordEntries;
    definition.completionKeywordEntries = (definition.keywords || []).map(function (word) {
        const entry = CodeEditor.createCompletionEntry({ text: word, kind: "keyword" });
        entry.isKeyword = 1;
        return entry;
    });
    return definition.completionKeywordEntries;
};

// One row of the list as HTML: its text (the typed letters marked), its description and its kind. Every text escaped.
CodeEditor.completionRowHtml = function (match, typedLength) {
    const text = match.shownText;
    const end = match.matchStart + typedLength;
    // WHY the same length: a letter that is two in small letters ("İ") would move the mark
    const canMark = (typedLength > 0 && match.entry.lowerText.length === text.length);
    let textHtml = basic.escapeHtml(text);
    if (canMark) {
        const marked = '<span class="code-editor-completion-match">' + basic.escapeHtml(text.slice(match.matchStart, end)) + "</span>";
        textHtml = basic.escapeHtml(text.slice(0, match.matchStart)) + marked + basic.escapeHtml(text.slice(end));
    }
    const parts = ['<span class="code-editor-completion-text">' + textHtml + "</span>"];
    if (match.entry.description) {
        parts.push('<span class="code-editor-completion-note">' + basic.escapeHtml(match.entry.description) + "</span>");
    }
    if (match.entry.kind) {
        parts.push('<span class="code-editor-completion-note code-editor-completion-kind">' + basic.escapeHtml(match.entry.kind) + "</span>");
    }
    return parts.join("");
};

// *** FIND AND REPLACE:

CodeEditor.IS_MAC = /mac/i.test(navigator.platform);

CodeEditor.FIND_CSS =
    ".code-editor-found { background: var(--code-editor-found); border-radius: var(--code-editor-found-round); }" +
    ".code-editor-found-active { background: var(--code-editor-found-active); }" +
    // WHY the classes of basic.css too: over the padding (another one while typing) and the shade it gives a field
    ".basic_textbox.code-editor-find-field, .basic_textbox.basic_textbox-own-border.code-editor-find-field:focus" +
    " { padding: 0 var(--code-editor-find-padding); background-image: none; }" +
    ".code-editor-find-field::placeholder { color: var(--code-editor-find-placeholder); }" +
    ".code-editor-find-letters { font-size: 12px; line-height: 13px; }" +
    ".code-editor-find-word { font-size: 11px; line-height: 10px; padding: 0 2px; border: 1px solid currentColor; border-top: 0; }";

// The pictures of the buttons (in the color of their text). WHY letters for two of them: "Aa" is what every editor shows.
CodeEditor.FIND_ICONS = {
    previous: '<path d="M4 10l4-4 4 4"/>',
    next: '<path d="M4 6l4 4 4-4"/>',
    replace: '<path d="M3 5.5h9.5M10 3l2.5 2.5L10 8M13 10.5H3.5M6 8l-2.5 2.5L6 13"/>',
    close: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>',
};
CodeEditor.findIcon = function (name, size) {
    if (name === "matchCase") return '<span class="code-editor-find-letters">Aa</span>';
    if (name === "wholeWord") return '<span class="code-editor-find-letters code-editor-find-word">ab</span>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="' + size + '" height="' + size + '" fill="none"' +
        ' stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" style="display: block">' +
        CodeEditor.FIND_ICONS[name] + "</svg>";
};

// "{index} / {count}" with its values
CodeEditor.fillText = function (text, values) {
    return Object.keys(values).reduce(function (filled, name) { return filled.split("{" + name + "}").join(values[name]); }, text);
};

// The part that differs: { place, removed, added }, or null: the same text
CodeEditor.findChange = function (before, after) {
    if (before === after) return null;
    const shorter = Math.min(before.length, after.length);
    let place = 0;
    while (place < shorter && before[place] === after[place]) place++;
    let same = 0; // the letters that are alike at the end
    while (same < shorter - place && before[before.length - 1 - same] === after[after.length - 1 - same]) same++;
    return { place: place, removed: before.slice(place, before.length - same), added: after.slice(place, after.length - same) };
};

// The letters a name can have (startRename)
CodeEditor.NAME_LETTERS = /^[\p{L}\p{N}_$]*$/u;

CodeEditor.escapeRegExp = function (text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// [kind, text] as HTML
CodeEditor.partHtml = function (part) {
    const text = basic.escapeHtml(part[1]);
    return (part[0]) ? '<span class="code-editor-' + part[0] + '">' + text + "</span>" : text;
};

CodeEditor.NUMBER = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*(\.\d*)?([eE][+-]?\d+)?|\.\d+([eE][+-]?\d+)?)/;
// WHY the letters of every language: "şif" is one word, not "ş" and the keyword "if".
CodeEditor.WORD = /^[\p{L}_][\p{L}\p{N}_]*/u;
CodeEditor.WORD_LETTER = /[\p{L}\p{N}_]/u;

// The text from a place to the end of a string, with the letters after a backslash skipped. -1: it does not end here.
CodeEditor.findStringEnd = function (text, from, mark) {
    let index = from;
    while (index < text.length) {
        if (text[index] === "\\") {
            index += 2;
        } else if (text.startsWith(mark, index)) {
            return index + mark.length;
        } else {
            index++;
        }
    }
    return -1;
};

// The kind of a word by its place
CodeEditor.kindOfWord = function (word, restOfLine, definition) {
    const lookedUp = (definition.ignoreCase) ? word.toLowerCase() : word;
    if (definition.keywordSet.has(lookedUp)) return "keyword";
    if (definition.builtinSet.has(lookedUp)) return "builtin";
    if (definition.callWords && /^\s*\(/.test(restOfLine)) return "function";
    if (definition.propertyWords && /^\s*:/.test(restOfLine)) return "property";
    return "";
};

// WHY sets, made once: the words are looked up for every word of every line that is drawn.
CodeEditor.prepareDefinition = function (definition) {
    if (definition.keywordSet) return;
    definition.keywordSet = new Set(definition.keywords || []);
    definition.builtinSet = new Set(definition.builtins || []);
};

// One line: { parts: [[kind, text], ...], state }. state: the end mark of what is still open at the end of the line.
CodeEditor.tokenizeLine = function (text, state, definition) {
    if (definition.tokenize) return definition.tokenize(text, state);
    CodeEditor.prepareDefinition(definition);

    const parts = [];
    const add = function (kind, value) {
        if (value.length === 0) return;
        const last = parts[parts.length - 1];
        if (last && last[0] === kind) last[1] += value;
        else parts.push([kind, value]);
    };
    let index = 0;
    let openState = state;

    // WHAT IS STILL OPEN from the lines before (a comment, a string of many lines)
    if (openState) {
        const isString = (definition.multiLineStrings || []).includes(openState);
        const end = (isString) ? CodeEditor.findStringEnd(text, 0, openState) : text.indexOf(openState);
        const kind = (isString) ? "string" : "comment";
        if (end < 0) {
            add(kind, text);
            return { parts: parts, state: openState };
        }
        const stop = (isString) ? end : end + openState.length;
        add(kind, text.slice(0, stop));
        index = stop;
        openState = null;
    }

    const lineComment = definition.lineComment;
    const blockComment = definition.blockComment;
    const strings = definition.strings || [];
    const multiLine = definition.multiLineStrings || [];

    while (index < text.length) {
        const rest = text.slice(index);
        const letter = text[index];

        if (lineComment && rest.startsWith(lineComment)) {
            add("comment", rest);
            break;
        }

        if (blockComment && rest.startsWith(blockComment[0])) {
            const end = text.indexOf(blockComment[1], index + blockComment[0].length);
            if (end < 0) {
                add("comment", rest);
                openState = blockComment[1];
                break;
            }
            add("comment", text.slice(index, end + blockComment[1].length));
            index = end + blockComment[1].length;
            continue;
        }

        const stringMark = strings.find(function (mark) { return rest.startsWith(mark); });
        if (stringMark) {
            const end = CodeEditor.findStringEnd(text, index + stringMark.length, stringMark);
            if (end < 0) {
                add("string", rest);
                if (multiLine.includes(stringMark)) openState = stringMark;
                break;
            }
            const isProperty = (definition.propertyStrings && /^\s*:/.test(text.slice(end)));
            add((isProperty) ? "property" : "string", text.slice(index, end));
            index = end;
            continue;
        }

        const isAfterWord = (index > 0 && CodeEditor.WORD_LETTER.test(text[index - 1]));
        const numberMatch = (isAfterWord) ? null : CodeEditor.NUMBER.exec(rest);
        if (numberMatch) {
            add("number", numberMatch[0]);
            index += numberMatch[0].length;
            continue;
        }

        if (definition.decorators && letter === definition.decorators) {
            const decorator = CodeEditor.WORD.exec(rest.slice(1));
            if (decorator) {
                add("function", letter + decorator[0]);
                index += 1 + decorator[0].length;
                continue;
            }
        }

        if (definition.variables && letter === definition.variables) {
            const variable = CodeEditor.WORD.exec(rest.slice(1));
            if (variable) {
                add("variable", letter + variable[0]);
                index += 1 + variable[0].length;
                continue;
            }
        }

        const wordMatch = CodeEditor.WORD.exec(rest);
        if (wordMatch) {
            const word = wordMatch[0];
            add(CodeEditor.kindOfWord(word, rest.slice(word.length), definition), word);
            index += word.length;
            continue;
        }

        add("", letter);
        index++;
    }

    return { parts: parts, state: openState };
};

// HTML has tags instead of words. state: "-->" (a comment), "tag" (the attributes of a tag go on)
CodeEditor.tokenizeHtml = function (text, state) {
    const parts = [];
    let index = 0;
    let openState = state;

    const readTagInside = function () {
        while (index < text.length) {
            const rest = text.slice(index);
            const closing = /^\/?>/.exec(rest);
            if (closing) {
                parts.push(["tag", closing[0]]);
                index += closing[0].length;
                openState = null;
                return;
            }
            const attribute = /^[A-Za-z_:@][\w:.-]*/.exec(rest);
            const quoted = /^("[^"]*"?|'[^']*'?)/.exec(rest);
            if (attribute) {
                parts.push(["attribute", attribute[0]]);
                index += attribute[0].length;
            } else if (quoted) {
                parts.push(["string", quoted[0]]);
                index += quoted[0].length;
            } else {
                parts.push(["", text[index]]);
                index++;
            }
        }
        openState = "tag";
    };

    if (openState === "-->") {
        const end = text.indexOf("-->");
        if (end < 0) return { parts: [["comment", text]], state: "-->" };
        parts.push(["comment", text.slice(0, end + 3)]);
        index = end + 3;
        openState = null;
    } else if (openState === "tag") {
        readTagInside();
    }

    while (index < text.length) {
        const rest = text.slice(index);
        if (rest.startsWith("<!--")) {
            const end = text.indexOf("-->", index + 4);
            if (end < 0) {
                parts.push(["comment", rest]);
                return { parts: parts, state: "-->" };
            }
            parts.push(["comment", text.slice(index, end + 3)]);
            index = end + 3;
            continue;
        }
        const opening = /^<\/?[A-Za-z!][\w:-]*/.exec(rest);
        if (opening) {
            parts.push(["tag", opening[0]]);
            index += opening[0].length;
            readTagInside();
            continue;
        }
        const nextTag = rest.indexOf("<", 1);
        const stop = (nextTag < 0) ? text.length : index + nextTag;
        parts.push(["", text.slice(index, stop)]);
        index = stop;
    }

    return { parts: parts, state: openState };
};

// Ruby has its own parts: :symbols, font_size: values, @variables, #{} in a string, %w[] lists, heredocs and
// =begin comments. state: "=end" (a =begin comment), "<<~END" or "<<END" (a heredoc and the word that ends it;
// "~": that word may be indented), "%]" (a %w[ list and its closing letter).
CodeEditor.RUBY_CLOSERS = { "[": "]", "(": ")", "{": "}", "<": ">" };
CodeEditor.RUBY_HEREDOC = /^<<([~-]?)(["'`]?)([A-Za-z_]\w*)\2/;
CodeEditor.RUBY_PERCENT = /^%([wWiIqQ]?)([[({<|!\/])/;
CodeEditor.RUBY_SYMBOL = /^:[\p{L}_][\p{L}\p{N}_]*[?!]?/u;
CodeEditor.RUBY_VARIABLE = /^(@@?|\$)[\p{L}_][\p{L}\p{N}_]*/u;

CodeEditor.tokenizeRuby = function (text, state) {
    const definition = CodeEditor.languages.ruby;
    CodeEditor.prepareDefinition(definition);
    const parts = [];
    const add = function (kind, value) {
        if (value.length === 0) return;
        const last = parts[parts.length - 1];
        if (last && last[0] === kind) last[1] += value;
        else parts.push([kind, value]);
    };
    let index = 0;
    let openState = state;
    let heredocState = null; // WHY: the text of a heredoc starts on the next line, the rest of this line is code
    let previousWord = "";

    // A "..." or `...` string: the code in #{} is colored as code. Returns the index after it, -1: it goes on.
    const readInterpolated = function (from, mark) {
        let start = from;
        let at = from + 1;
        while (at < text.length) {
            if (text[at] === "\\") {
                at += 2;
                continue;
            }
            if (text[at] === mark) {
                add("string", text.slice(start, at + 1));
                return at + 1;
            }
            const close = (text.startsWith("#{", at)) ? CodeEditor.findRubyBraceEnd(text, at + 2) : -1;
            if (close < 0) {
                at++;
                continue;
            }
            add("string", text.slice(start, at));
            add("variable", "#{");
            CodeEditor.tokenizeRuby(text.slice(at + 2, close), null).parts.forEach(function (part) { add(part[0], part[1]); });
            add("variable", "}");
            at = close + 1;
            start = at;
        }
        add("string", text.slice(start));
        return -1;
    };

    // WHAT IS STILL OPEN from the lines before
    if (openState === "=end") {
        add("comment", text);
        return { parts: parts, state: (/^=end\b/.test(text)) ? null : "=end" };
    }
    if (openState && openState.startsWith("<<")) {
        const isIndented = (openState[2] === "~");
        const endWord = openState.slice((isIndented) ? 3 : 2);
        const isEnd = ((isIndented) ? text.trim() : text) === endWord;
        add("string", text);
        return { parts: parts, state: (isEnd) ? null : openState };
    }
    if (openState && openState.startsWith("%")) {
        const end = CodeEditor.findStringEnd(text, 0, openState[1]);
        if (end < 0) {
            add("string", text);
            return { parts: parts, state: openState };
        }
        add("string", text.slice(0, end));
        index = end;
        openState = null;
    }
    if (/^=begin\b/.test(text)) {
        add("comment", text);
        return { parts: parts, state: "=end" };
    }

    while (index < text.length) {
        const rest = text.slice(index);
        const letter = text[index];
        const before = text.slice(0, index).trimEnd();
        const isAfterValue = /[\p{L}\p{N}_)\]}]$/u.test(before); // WHY: "a %(b)" is a remainder after a value

        if (letter === "#") {
            add("comment", rest);
            break;
        }

        if (letter === '"' || letter === "`") {
            const end = readInterpolated(index, letter);
            if (end < 0) break;
            index = end;
            continue;
        }

        if (letter === "'") {
            const end = CodeEditor.findStringEnd(text, index + 1, "'");
            const stop = (end < 0) ? text.length : end;
            add("string", text.slice(index, stop));
            index = stop;
            continue;
        }

        const percent = CodeEditor.RUBY_PERCENT.exec(rest);
        if (percent && (percent[1] || !isAfterValue)) {
            const closer = CodeEditor.RUBY_CLOSERS[percent[2]] || percent[2];
            const end = CodeEditor.findStringEnd(text, index + percent[0].length, closer);
            if (end < 0) {
                add("string", rest);
                openState = "%" + closer;
                break;
            }
            add("string", text.slice(index, end));
            index = end;
            continue;
        }

        const heredoc = CodeEditor.RUBY_HEREDOC.exec(rest);
        const isHeredoc = heredoc && (heredoc[1] || /^[A-Z_]+$/.test(heredoc[3])); // WHY: "list <<item" appends
        if (isHeredoc) {
            add("string", heredoc[0]);
            if (!heredocState) heredocState = "<<" + ((heredoc[1]) ? "~" : "") + heredoc[3];
            index += heredoc[0].length;
            continue;
        }

        if (rest.startsWith("::")) {
            add("", "::");
            index += 2;
            continue;
        }

        const isAfterWord = (index > 0 && CodeEditor.WORD_LETTER.test(text[index - 1]));
        const symbol = (isAfterWord) ? null : CodeEditor.RUBY_SYMBOL.exec(rest); // WHY: "puts :name", not "a:b"
        if (symbol) {
            add("property", symbol[0]);
            index += symbol[0].length;
            continue;
        }

        const variable = CodeEditor.RUBY_VARIABLE.exec(rest);
        if (variable) {
            add("variable", variable[0]);
            index += variable[0].length;
            continue;
        }

        const numberMatch = (isAfterWord) ? null : CodeEditor.NUMBER.exec(rest);
        if (numberMatch) {
            add("number", numberMatch[0]);
            index += numberMatch[0].length;
            continue;
        }

        const wordMatch = CodeEditor.WORD.exec(rest);
        if (wordMatch) {
            const mark = /^[?!](?!=)/.exec(rest.slice(wordMatch[0].length)); // empty?, save!
            const word = wordMatch[0] + ((mark) ? mark[0] : "");
            const after = rest.slice(word.length);
            const kind = CodeEditor.kindOfRubyWord(word, after, previousWord, definition);
            const value = (kind === "property") ? word + ":" : word;
            add(kind, value);
            index += value.length;
            previousWord = word;
            continue;
        }

        add("", letter);
        index++;
    }

    return { parts: parts, state: openState || heredocState };
};

// The index of the "}" that closes a #{ (from: after it). -1: not on this line.
CodeEditor.findRubyBraceEnd = function (text, from) {
    let depth = 1;
    for (let at = from; at < text.length; at++) {
        if (text[at] === "{") depth++;
        if (text[at] === "}") depth--;
        if (depth === 0) return at;
    }
    return -1;
};

// The kind of a Ruby word: font_size: is a named value, the word after def a function, a capital a constant.
CodeEditor.kindOfRubyWord = function (word, restOfLine, previousWord, definition) {
    if (/^:(?!:)/.test(restOfLine)) return "property";
    if (definition.keywordSet.has(word)) return "keyword";
    if (definition.builtinSet.has(word)) return "builtin";
    if (previousWord === "def" || /^\(/.test(restOfLine)) return "function";
    if (/^\p{Lu}/u.test(word)) return "builtin";
    return "";
};

// *** LANGUAGES:
CodeEditor.languages = {

    text: {
        tokenize: function (line) { return { parts: [["", line]], state: null }; },
    },

    python: {
        lineComment: "#",
        strings: ['"""', "'''", '"', "'"],
        multiLineStrings: ['"""', "'''"],
        keywords: ["False", "None", "True", "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try", "while", "with", "yield"],
        builtins: ["abs", "all", "any", "bool", "bytes", "dict", "dir", "enumerate", "filter", "float", "format", "getattr", "hasattr", "input", "int", "isinstance", "iter", "len", "list", "map", "max", "min", "next", "object", "open", "print", "range", "repr", "reversed", "round", "set", "setattr", "sorted", "str", "sum", "super", "tuple", "type", "zip", "self", "cls"],
        callWords: 1,
        decorators: "@",
        indentAfter: ":",
    },

    javascript: {
        lineComment: "//",
        blockComment: ["/*", "*/"],
        strings: ['"', "'", "`"],
        multiLineStrings: ["`"],
        keywords: ["async", "await", "break", "case", "catch", "class", "const", "continue", "default", "delete", "do", "else", "export", "extends", "false", "finally", "for", "function", "if", "import", "in", "instanceof", "let", "new", "null", "of", "return", "static", "super", "switch", "this", "throw", "true", "try", "typeof", "undefined", "var", "void", "while", "yield"],
        builtins: ["Array", "Boolean", "Date", "Error", "JSON", "Map", "Math", "Number", "Object", "Promise", "RegExp", "Set", "String", "console", "document", "window"],
        callWords: 1,
        indentAfter: "{[(",
    },

    go: {
        lineComment: "//",
        blockComment: ["/*", "*/"],
        strings: ['"', "'", "`"],
        multiLineStrings: ["`"],
        keywords: ["break", "case", "chan", "const", "continue", "default", "defer", "else", "fallthrough", "false", "for", "func", "go", "goto", "if", "import", "interface", "iota", "map", "nil", "package", "range", "return", "select", "struct", "switch", "true", "type", "var"],
        builtins: ["any", "append", "bool", "byte", "cap", "clear", "close", "complex", "copy", "delete", "error", "float32", "float64", "int", "int8", "int16", "int32", "int64", "len", "make", "max", "min", "new", "panic", "print", "println", "recover", "rune", "string", "uint", "uint8", "uint16", "uint32", "uint64", "uintptr"],
        callWords: 1,
        indentAfter: "{[(",
    },

    ruby: {
        tokenize: CodeEditor.tokenizeRuby,
        lineComment: "#", // WHY: Ctrl + / comments the lines out with it
        keywords: ["BEGIN", "END", "__FILE__", "__LINE__", "__method__", "alias", "and", "attr_accessor", "attr_reader", "attr_writer", "begin", "break", "case", "class", "def", "defined?", "do", "else", "elsif", "end", "ensure", "extend", "false", "for", "if", "in", "include", "lambda", "loop", "module", "next", "nil", "not", "or", "prepend", "private", "proc", "protected", "public", "raise", "redo", "require", "require_relative", "rescue", "retry", "return", "self", "super", "then", "true", "undef", "unless", "until", "when", "while", "yield"],
        builtins: ["Array", "Float", "Hash", "Integer", "String", "format", "gets", "print", "printf", "puts", "rand", "sleep", "sprintf"],
        indentAfter: "{[(|",
    },

    json: {
        strings: ['"'],
        keywords: ["true", "false", "null"],
        propertyStrings: 1,
        indentAfter: "{[",
    },

    css: {
        blockComment: ["/*", "*/"],
        strings: ['"', "'"],
        propertyWords: 1,
        variables: "#", // #fff, #title
        indentAfter: "{",
    },

    sql: {
        lineComment: "--",
        blockComment: ["/*", "*/"],
        strings: ["'", '"'],
        ignoreCase: 1,
        keywords: ["add", "all", "alter", "and", "as", "asc", "begin", "between", "by", "case", "commit", "create", "delete", "desc", "distinct", "drop", "else", "end", "exists", "from", "group", "having", "in", "index", "inner", "insert", "into", "is", "join", "key", "left", "like", "limit", "not", "null", "offset", "on", "or", "order", "outer", "primary", "right", "rollback", "select", "set", "start", "table", "then", "transaction", "union", "unique", "update", "values", "view", "when", "where"],
        builtins: ["avg", "count", "max", "min", "sum", "coalesce", "lower", "upper", "integer", "text", "real", "varchar", "boolean", "date"],
        callWords: 1,
        indentAfter: "(",
    },

    bash: {
        lineComment: "#",
        strings: ['"', "'"],
        keywords: ["case", "do", "done", "elif", "else", "esac", "exit", "export", "fi", "for", "function", "if", "in", "local", "return", "set", "then", "until", "while"],
        builtins: ["cat", "cd", "chmod", "cp", "echo", "find", "grep", "ls", "mkdir", "mv", "pwd", "read", "rm", "sed", "sudo", "touch"],
        variables: "$",
        indentAfter: "{(",
    },

    html: {
        tokenize: CodeEditor.tokenizeHtml,
    },

};

// Keep every original character so the colored layer aligns with the editor.
CodeEditor.languages.typescript = {
    ...CodeEditor.languages.javascript,
    keywords: CodeEditor.languages.javascript.keywords.concat("interface type enum namespace declare implements public private abstract keyof readonly as satisfies".split(" ")),
    builtins: CodeEditor.languages.javascript.builtins.concat("any string number boolean void never unknown".split(" ")),
};
CodeEditor.languages.xml = { tokenize: CodeEditor.tokenizeHtml };
CodeEditor.languages.markdown = {
    tokenize: function (line, state) {
        if (/^\s*(```|~~~)/.test(line)) return { parts: [["keyword", line]], state: state ? null : "code" };
        if (state) return { parts: [["string", line]], state };
        const marker = /^(\s*(?:#{1,6}|>|[-+*]|\d+\.)\s+)(.*)$/.exec(line);
        if (marker) return { parts: [["keyword", marker[1]], ["builtin", marker[2]]], state: null };
        const tokens = line.split(/(`[^`]*`|\*\*[^*]+\*\*)/g);
        return { parts: tokens.map((word, i) => [i % 2 ? "string" : "", word]), state: null };
    },
};
CodeEditor.languages.yaml = {
    lineComment: "#", strings: ['"', "'"], keywords: ["true", "false", "null", "yes", "no"], propertyWords: 1, indentAfter: ":",
};
CodeEditor.languages.toml = {
    lineComment: "#", strings: ['"""', '"', "'"], multiLineStrings: ['"""'], keywords: ["true", "false"],
};
CodeEditor.braceLanguage = function (words) {
    return {
        lineComment: "//", blockComment: ["/*", "*/"], strings: ['"', "'"], callWords: 1, indentAfter: "{[(",
        keywords: "if else while for return break continue true false static const ".concat(words).split(" "),
    };
};
CodeEditor.languages.rust = CodeEditor.braceLanguage("as async await crate dyn enum extern fn impl in let loop match mod move mut pub ref self struct super trait type unsafe use where");
CodeEditor.languages.c = CodeEditor.braceLanguage("auto case char default do double enum float goto int long register short signed sizeof struct switch typedef union unsigned void volatile");
CodeEditor.languages.cpp = CodeEditor.braceLanguage(CodeEditor.languages.c.keywords.join(" ") + " bool class constexpr delete namespace new nullptr private protected public template this throw try catch using virtual");
CodeEditor.languages.java = CodeEditor.braceLanguage("abstract boolean byte case catch char class default do double enum extends final float implements import instanceof int interface long new null package private protected public short super switch this throw throws try void");
CodeEditor.languages.php = CodeEditor.braceLanguage("array as case catch class default do echo elseif extends foreach function include namespace new null private protected public require switch throw try use var");
CodeEditor.languages.php.variables = "$";

// *** STYLE PACKAGES:
// USAGE: CodeEditor({ styleName: "dark" })
// USAGE: CodeEditor({ styleName: "dark", style: { kinds: { keyword: "tomato" } } }) // Change only some keys.
// NOTE: A new package needs only the keys that differ from the default (light) style.
// USAGE: CodeEditor.styles.myStyle = { box: { color: "#FFFDF5" } };
CodeEditor.styles = {

    // White, a soft gray for the numbers.
    light: CodeEditorDefaults.style,

    // For a dark window.
    dark: {
        box: { color: "#1C1C1B", borderColor: White(0.1) },
        text: { color: "#E6E6E3", caretColor: "#FFFFFF" },
        gutter: { color: "#232322", lineColor: White(0.08), textColor: White(0.38), activeTextColor: White(0.85) },
        activeLine: { color: White(0.05) },
        selection: { color: "rgba(111, 198, 205, 0.35)" },
        placeholder: { color: White(0.42) },
        scrollBar: { color: White(0.22), hoverColor: White(0.4) },
        completionList: { color: "#232322", borderColor: White(0.12), shadow: "0px 8px 24px rgba(0, 0, 0, 0.5)" },
        completionRow: { textColor: "#E6E6E3" },
        completionActive: { color: "rgba(111, 198, 205, 0.22)" },
        completionMatch: { textColor: "#6FC6CD" },
        completionNote: { textColor: White(0.55) },
        findBar: { color: "#232322", lineColor: White(0.08) },
        findField: { color: "#1C1C1B", textColor: "#E6E6E3", placeholderColor: White(0.45), borderColor: White(0.16), focusBorderColor: "#6FC6CD" },
        findButton: { textColor: "#E6E6E3", hoverColor: White(0.1), onColor: "rgba(111, 198, 205, 0.28)", ringColor: "#6FC6CD", hintStyleName: "minimalDark" },
        findCount: { textColor: White(0.6), emptyTextColor: "#F0907C" },
        found: { color: "rgba(255, 205, 80, 0.26)", activeColor: "rgba(255, 160, 50, 0.6)" },
        renameMark: { color: "rgba(111, 198, 205, 0.2)", borderColor: "#6FC6CD" },
        kinds: {
            keyword: "#D7A2E8",
            string: "#8FD694",
            number: "#F0B56A",
            comment: "#8D939B",
            builtin: "#6FC6CD",
            function: "#8CC4EE",
            property: "#8CC4EE",
            tag: "#F08FA8",
            attribute: "#F0B56A",
            variable: "#6FC6CD",
        },
    },

};

// The minimal theme (_designs/minimal-theme.htm): on the ground of the window with a thin line around it; the numbers
// with no fill of their own, after a thin line, the number of the cursor's line in the color of the text; a faint fill
// for the line of the cursor, the selection a soft tint of the focus color, the caret in the ink, a thin bar.
// The code keeps the colors of light (minimal: a darker comment) and dark (minimalDark). The list of code completion is
// the minimal ContextMenu: on the ground of the window with a line and no shadow, 28 px rows with a 13 px text, a line
// around the chosen row, the typed letters in the ink and bold. minimalDark: the same on a dark window.
CodeEditor.MINIMAL_SELECTION_ALPHA = 0.28; // WHY: the selection is drawn over the code: the code stays readable under it
// The bar of the minimal look is the one of ScrollArea ("minimal"): a thumb of 3 px, 2 px from the edge, in a strip of
// 12 px that all takes the mouse; under it the thumb is 10 px with three lines in the color of the ground.
CodeEditor.MINIMAL_SCROLL_BAR_SIZE = 12;
CodeEditor.MINIMAL_SCROLL_BAR_INSET = [7, 2];
CodeEditor.MINIMAL_SCROLL_BAR_HOVER_INSET = [0, 2];

// The CSS of a thumb in its strip (the names of the variables of the bar): its borders are the clear room around it.
// inset: the room at both sides, or [toward the text, toward the edge of the box]: the thumb stands at the edge then, its
// ends stay away from the ends of the strip and its corners are round, as the bar of ScrollBar.
CodeEditor.thumbCss = function (size, inset, isVertical) {
    if (!Array.isArray(inset)) return { border: inset + "px", round: "6px", ends: "0px" };
    const MAX_ROUND = 3;
    const ENDS_ROOM = 6; // px from an end of the strip to the thumb
    const [inner, outer] = inset;
    const round = Math.min(MAX_ROUND, (size - inner - outer) / 2);
    const px = (...values) => values.map((value) => value + "px").join(" ");
    const endsRoom = px(ENDS_ROOM - outer);
    // WHY the border added to each corner: a corner of the fill is the one of the border box less the border beside it
    const nearText = px(round + inner);
    const nearEdge = px(round + outer);
    if (isVertical) {
        return {
            border: px(outer, outer, outer, inner),
            round: [nearText, nearEdge, nearEdge, nearText].join(" ") + " / " + nearEdge,
            ends: endsRoom + " 0px",
        };
    }
    return {
        border: px(inner, outer, outer, outer),
        round: nearEdge + " / " + [nearText, nearText, nearEdge, nearEdge].join(" "),
        ends: "0px " + endsRoom,
    };
};

// The thickness of a thumb: the strip less the room at its sides.
CodeEditor.thumbThickness = function (size, inset) {
    return Array.isArray(inset) ? size - inset[0] - inset[1] : size - inset * 2;
};

// The variables of the bar: { "--code-editor-bar-border-v": "2px"... }
CodeEditor.barVariables = function (bar) {
    const variables = {
        "--code-editor-bar": bar.color,
        "--code-editor-bar-hover": bar.hoverColor,
        "--code-editor-bar-size": bar.size + "px",
    };
    [1, 0].forEach(function (isVertical) {
        const axis = isVertical ? "v" : "h";
        const thumb = CodeEditor.thumbCss(bar.size, bar.inset, isVertical);
        const hoverThumb = CodeEditor.thumbCss(bar.size, bar.hoverInset, isVertical);
        variables["--code-editor-bar-border-" + axis] = thumb.border;
        variables["--code-editor-bar-round-" + axis] = thumb.round;
        variables["--code-editor-bar-ends-" + axis] = thumb.ends;
        variables["--code-editor-bar-hover-border-" + axis] = hoverThumb.border;
        variables["--code-editor-bar-hover-round-" + axis] = hoverThumb.round;
        variables["--code-editor-bar-grip-" + axis] = CodeEditor.gripImage(bar.gripColor, CodeEditor.thumbThickness(bar.size, bar.hoverInset), isVertical);
    });
    return variables;
};

// The three lines of a thumb under the mouse, as a CSS image: across a vertical bar (≡) or a horizontal one (|||).
// The size follows the thumb under the mouse, as the grip of ScrollBar (lines of half its thickness, 1 px, 2 px apart).
CodeEditor.gripImage = function (color, thumbThickness, isVertical) {
    if (!color) return "none";
    const LINE_COUNT = 3;
    const LINE_GAP = 2;
    const lineLength = Math.max(3, Math.round(thumbThickness * 0.5));
    const span = LINE_COUNT + (LINE_COUNT - 1) * LINE_GAP;
    const width = isVertical ? lineLength : span;
    const height = isVertical ? span : lineLength;
    let lines = "";
    for (let i = 0; i < LINE_COUNT; i++) {
        const along = i * (1 + LINE_GAP);
        const x = isVertical ? 0 : along;
        const y = isVertical ? along : 0;
        const lineWidth = isVertical ? lineLength : 1;
        const lineHeight = isVertical ? 1 : lineLength;
        lines += '<rect x="' + x + '" y="' + y + '" width="' + lineWidth + '" height="' + lineHeight + '" fill="' + color + '"/>';
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '">' + lines + '</svg>';
    return 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
};
CodeEditor.createMinimalStyle = function (colors) {
    return {
        box: { color: "transparent", border: 1, borderColor: colors.line, round: 4 },
        text: { color: colors.text, caretColor: colors.ink },
        gutter: { color: "transparent", lineColor: colors.line, textColor: colors.faintText, activeTextColor: colors.text },
        activeLine: { color: colors.hover },
        selection: { color: Alpha(colors.focus, CodeEditor.MINIMAL_SELECTION_ALPHA) },
        placeholder: { color: colors.faintText },
        scrollBar: { color: colors.scrollBar, hoverColor: colors.scrollBarHover, size: CodeEditor.MINIMAL_SCROLL_BAR_SIZE,
            inset: CodeEditor.MINIMAL_SCROLL_BAR_INSET, hoverInset: CodeEditor.MINIMAL_SCROLL_BAR_HOVER_INSET, gripColor: colors.ground },
        completionList: { color: colors.ground, border: 1, borderColor: colors.line, round: 4, padding: 4, shadow: "none" },
        completionRow: { height: 28, fontSize: 13, textColor: colors.text, color: "transparent", round: 3, padding: 8, gap: 8, border: 1, borderColor: "transparent" },
        completionActive: { color: "transparent", borderColor: colors.lineHover },
        completionMatch: { textColor: colors.ink, bold: 1 },
        completionNote: { fontSize: 12, textColor: colors.faintText },
        findBar: { color: "transparent", lineColor: colors.line },
        findField: { color: "transparent", textColor: colors.text, placeholderColor: colors.faintText, borderColor: colors.line, focusBorderColor: colors.ink, round: 3 },
        findButton: { textColor: colors.text, round: 3, hoverColor: colors.hover, onColor: colors.hover, onBorderColor: colors.lineHover,
            ringColor: colors.focus, hintStyleName: colors.minimalName },
        findCount: { textColor: colors.faintText, emptyTextColor: colors.danger },
        found: { color: colors.found, activeColor: colors.foundActive },
        renameMark: { color: Alpha(colors.focus, 0.14), borderColor: colors.focus },
        kinds: colors.kinds,
    };
};
CodeEditor.MINIMAL_COLORS = {
    ground: "#FFFFFF", text: Black(0.85), faintText: Black(0.54), line: Black(0.2), lineHover: Black(0.45), hover: Black(0.05),
    ink: "#1F1F1F", focus: "#3D8BD9", scrollBar: Alpha("#373836", 0.4), scrollBarHover: Alpha("#373836", 0.9),
    danger: "#C24A36", found: "rgba(255, 196, 0, 0.3)", foundActive: "rgba(255, 145, 0, 0.55)", minimalName: "minimal",
    kinds: { comment: "#686D75" }, // WHY: the comment of light is 4.0:1 on white; this one is 4.5:1 on the line of the cursor too
};
CodeEditor.styles.minimal = CodeEditor.createMinimalStyle(CodeEditor.MINIMAL_COLORS);
CodeEditor.MINIMAL_DARK_COLORS = {
    ground: "#1A1A19", text: White(0.88), faintText: White(0.48), line: White(0.18), lineHover: White(0.42), hover: White(0.07),
    ink: "#EDEDEB", focus: "#7FB6DE", scrollBar: Alpha("#CFCFCD", 0.4), scrollBarHover: Alpha("#CFCFCD", 0.9),
    danger: "#FF9F93", found: "rgba(255, 205, 80, 0.24)", foundActive: "rgba(255, 160, 50, 0.55)", minimalName: "minimalDark",
    kinds: CodeEditor.styles.dark.kinds,
};
CodeEditor.styles.minimalDark = CodeEditor.createMinimalStyle(CodeEditor.MINIMAL_DARK_COLORS);
