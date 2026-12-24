/* Bismillah */

/*

app.js - Notes (OzdenUI for Tauri)

THE WINDOW OF THE NOTES: the list of the notes on the left (ItemList with a search box), the Markdown text in the
middle (CodeEditor) and the same text as a finished page on the right (MarkdownView). The lines between the three
areas are two Splitters: a drag gives an area more room.

The notes come from Backend.listNotes() (backend.js): for now eight samples, kept only in the page. A change of a text
stays while the app is open (also when the look changes: theme.js), and nothing is written to a file.

TRY: click a note, write in the middle, search, New note (Cmd / Ctrl + N), Cmd / Ctrl + F in the text, the theme.

Started Date: December 2026

*/

"use strict";

// *** VARIABLES:

// THE TWO LOOKS. The window follows the system, or the theme chosen with the button at the top right (theme.js); when the
// look changes, the page is drawn again from its start, so a color is asked once, here.
const IS_DARK = Backend.isDark();
// The window opens in it, before the page is drawn: the same two colors are in src-tauri/src/theme.rs
const PAGE_COLOR = IS_DARK ? "#1A1A19" : "#FFFFFF";
const SIDEBAR_COLOR = IS_DARK ? "#212120" : "#F6F6F4";
const LINE_COLOR = IS_DARK ? White(0.12) : Black(0.09);
const TITLE_COLOR = IS_DARK ? White(0.9) : Black(0.86);
const SOFT_TEXT_COLOR = IS_DARK ? White(0.55) : Black(0.52);
const FAINT_TEXT_COLOR = IS_DARK ? White(0.42) : Black(0.4);
// The minimal look of the kit: small controls and thin lines, for an app people work in
const STYLE_NAME = IS_DARK ? "minimalDark" : "minimal"; // the style package of the components
const BUTTON_STYLE_NAME = STYLE_NAME; // the one of SmartButton (theme.js uses it too)

const SIDEBAR_WIDTH = 280;
const MIN_SIDEBAR_WIDTH = 220;
const MIN_WRITING_WIDTH = 560; // the text and the page together
const MIN_AREA_WIDTH = 260; // the text, or the page
const SPACE = 16;
const BAR_HEIGHT = 48; // the bar over the list and the one over the text
const STATUS_BAR_HEIGHT = 30;
const STATUS_FONT_SIZE = 12;
const EDITOR_PADDING = [24, 20];
const EDITOR_FONT_SIZE = 14;
const EDITOR_LINE_HEIGHT = 23;
const EDIT_DELAY = 120; // ms: the page follows the text when the typing rests
const ROW_PADDING = [10, 9];
const ROW_GAP = 3;

// The icons (24 x 24): line icons, SmartButton makes them light on the dark page
const ICON_COLOR = "#1F1F1F";
const svgIcon = function (attributes, body) {
    return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"' + attributes + ">" + body + "<\/svg>");
};
const lineIcon = function (paths) {
    return svgIcon(' fill="none" stroke="' + ICON_COLOR + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"', paths);
};
const ICONS = {
    newNote: lineIcon('<path d="M12 5v14M5 12h14"/>'),
};

const NEW_NOTE_TEXT = "# Untitled\n\n";
const SAMPLE_SOURCE_TEXT = "Sample notes: nothing is saved yet";

let notes = []; // [{ key, name, text, modified }]: the notes of the folder, the newest first
let openNote = null; // the note in the editor
let newNoteCount = 0;
let noteList, editor, preview, lblNoteTitle, lblFileName, lblNoteCount, lblCursor, lblWords;

// *** START:

const start = function () {

    page.color = PAGE_COLOR;
    Toast.setOptions({ theme: STYLE_NAME });

    // SPLITTER: The list | the text and the page
    const mainSplit = Splitter({ firstSize: SIDEBAR_WIDTH, minFirst: MIN_SIDEBAR_WIDTH, minSecond: MIN_WRITING_WIDTH, styleName: STYLE_NAME, ariaLabel: "Change the width of the list" });
    mainSplit.first.color = SIDEBAR_COLOR;
    createIn(mainSplit.first, createSidebar);
    createIn(mainSplit.second, createWritingArea);

    window.addEventListener("keydown", onKeyDown);
    Theme.listen();

    const keptNotes = Theme.takeKeptNotes();
    if (keptNotes) {
        showNotes(keptNotes.notes, keptNotes.openKey);
        return;
    }
    Backend.listNotes().then(showNotes).catch(showError);

};

// *** VIEW:

const createSidebar = function () {

    // GROUP: The name of the folder, the count, New note
    HGroup({ width: "100%", height: BAR_HEIGHT, align: "left center", gap: 8, padding: [SPACE - 4, 0, 8, 0], shrink: 0, clipContent: 0 });
        Label({ text: "Notes", fontSize: 15, bold: 1, textColor: TITLE_COLOR });
        lblNoteCount = Label({ fontSize: STATUS_FONT_SIZE, textColor: FAINT_TEXT_COLOR });
        Box({ width: 1, height: 1, color: "transparent", grow: 1 });
        const btnNew = SmartButton({ labelText: "", ariaLabel: "New note", iconFile: ICONS.newNote, styleName: BUTTON_STYLE_NAME, onClick: createNote });
        btnNew.elem.title = "New note (Cmd + N)";
    endGroup();

    // ITEM LIST: The notes, with a search box over them
    noteList = ItemList({
        width: "100%",
        height: "calc(100% - " + BAR_HEIGHT + "px)",
        items: [],
        showSearch: 1,
        searchParams: { placeholder: "Search notes" },
        emptyText: "No notes",
        noResultText: "No note has these words",
        ariaLabel: "Notes",
        createItemView: createNoteRow,
        onChange: onNoteSelect,
        styleName: STYLE_NAME,
        style: {
            box: { border: 0, padding: [6, 4] },
            row: { height: "auto", padding: ROW_PADDING },
            check: { visible: 0 },
        },
    });

};

// A row of the list: the title and the time of the note, under them its first words
const createNoteRow = function (item, row) {

    // GROUP: Title, time, first words
    VGroup({ width: "100%", height: "auto", align: "left top", gap: ROW_GAP });
        HGroup({ width: "100%", height: "auto", align: "left center", gap: 8 });
            row.lblTitle = Label({ fontSize: 13, bold: 1, textColor: TITLE_COLOR, ellipsis: 1, grow: 1, css: { minWidth: "0px" } });
            row.lblTime = Label({ fontSize: 11, textColor: FAINT_TEXT_COLOR });
            row.lblTime.shrink = 0;
        endGroup();
        row.lblSnippet = Label({ width: "100%", fontSize: 12, textColor: SOFT_TEXT_COLOR, ellipsis: 1 });
    endGroup();

    fillNoteRow(row, item.note);

};

const fillNoteRow = function (row, note) {
    row.lblTitle.plainText = titleOf(note);
    row.lblTime.plainText = formatTime(note.modified);
    row.lblSnippet.plainText = snippetOf(note.text) || "No text";
};

const createWritingArea = function () {

    // GROUP: The bar over the text: the title of the note, its file, the theme
    HGroup({ width: "100%", height: BAR_HEIGHT, align: "left center", gap: 10, padding: [SPACE, 0, 10, 0], shrink: 0, clipContent: 0, border: [0, 0, 0, 1], borderColor: LINE_COLOR });
        lblNoteTitle = Label({ fontSize: 15, bold: 1, textColor: TITLE_COLOR, ellipsis: 1, css: { minWidth: "0px" } });
        lblFileName = Label({ fontSize: STATUS_FONT_SIZE, textColor: FAINT_TEXT_COLOR, ellipsis: 1, css: { minWidth: "0px" } });
        Box({ width: 1, height: 1, color: "transparent", grow: 1 });
        Theme.createButton();
    endGroup();

    // BOX: The place of the text and the page
    const writingPlace = Box({ width: "100%", height: "calc(100% - " + (BAR_HEIGHT + STATUS_BAR_HEIGHT) + "px)", color: "transparent" });
    createIn(writingPlace, createTextAndPage);

    createStatusBar();

};

const createTextAndPage = function () {

    // SPLITTER: The text | the finished page
    const textSplit = Splitter({ firstSize: "50%", minFirst: MIN_AREA_WIDTH, minSecond: MIN_AREA_WIDTH, styleName: STYLE_NAME, ariaLabel: "Change the widths of the text and the page" });

    createIn(textSplit.first, function () {
        // GROUP: Room around the text
        VGroup({ padding: EDITOR_PADDING });
            // CODE EDITOR: The Markdown text (wrapped lines: a note is read as a text, not as code)
            editor = CodeEditor({
                width: "100%",
                height: "100%",
                language: "markdown",
                wrapLines: 1,
                showLineNumbers: 0,
                placeholder: "Write here",
                changeDelay: EDIT_DELAY,
                ariaLabel: "The text of the note",
                onChange: onTextChange,
                onCursorChange: showCursor,
                styleName: STYLE_NAME,
                style: {
                    box: { border: 0, color: "transparent" },
                    text: { fontFamily: "opensans", fontSize: EDITOR_FONT_SIZE, lineHeight: EDITOR_LINE_HEIGHT },
                },
            });
        endGroup();
    });

    createIn(textSplit.second, function () {
        // MARKDOWN VIEW: The same text as a finished page
        preview = MarkdownView({
            width: "100%",
            height: "100%",
            emptyText: "The page of the note is drawn here",
            ariaLabel: "The finished page",
            onLinkClick: onLinkClick,
            styleName: STYLE_NAME,
        });
    });

    // WHY the textarea: the text of CodeEditor scrolls in it (textareaElem); it has no scroll event of its own
    editor.listenTo(editor.textareaElem, "scroll", followTextScroll);

};

// The page shows the part of the note that the text shows: it is scrolled as far down as the text, in parts of its height
const followTextScroll = function () {
    const text = editor.textareaElem;
    const pageArea = preview.scrollArea.elem;
    const textRoom = text.scrollHeight - text.clientHeight;
    const pageRoom = pageArea.scrollHeight - pageArea.clientHeight;
    if (textRoom <= 0 || pageRoom <= 0) return;
    pageArea.scrollTop = Math.round(pageRoom * text.scrollTop / textRoom);
};

const createStatusBar = function () {

    // GROUP: Status bar: where the cursor is, how many words, where the notes come from
    HGroup({ width: "100%", height: STATUS_BAR_HEIGHT, align: "left center", gap: SPACE, padding: [SPACE, 0], shrink: 0, border: [0, 1, 0, 0], borderColor: LINE_COLOR });
        lblWords = Label({ fontSize: STATUS_FONT_SIZE, textColor: FAINT_TEXT_COLOR });
        lblCursor = Label({ fontSize: STATUS_FONT_SIZE, textColor: FAINT_TEXT_COLOR });
        Box({ width: 1, height: 1, color: "transparent", grow: 1 });
        Label({ fontSize: STATUS_FONT_SIZE, textColor: FAINT_TEXT_COLOR, text: SAMPLE_SOURCE_TEXT, ellipsis: 1, css: { minWidth: "0px" } });
    endGroup();

};

// *** NOTES:

// The notes of the folder (Backend.listNotes()), the newest first. openKey: the note to open (else the first one)
const showNotes = function (folderNotes, openKey = "") {

    notes = folderNotes.map(function (note) {
        return { key: note.key || note.name, name: note.name, text: note.text, modified: note.modified };
    });
    notes.sort(function (a, b) { return b.modified - a.modified; });

    noteList.setItems(notes.map(toListItem));
    showNoteCount();

    const firstNote = notes.find(function (note) { return note.key == openKey; }) || notes[0];
    if (firstNote) noteList.select(firstNote.key);

};

const toListItem = function (note) {
    return { key: note.key, text: titleOf(note), searchText: note.text, note: note };
};

const noteOf = function (key) {
    return notes.find(function (note) { return note.key == key; });
};

const showNote = function (note) {

    openNote = note;
    // WHY silent: the text is not changed by the person, so the note keeps its time
    editor.setValue(note.text, 1);
    editor.scrollToLine(1);
    preview.setMarkdownText(note.text);
    preview.scrollToTop();
    showNoteTitle();
    showWordCount();
    lblCursor.plainText = "";

};

const showNoteTitle = function () {
    lblNoteTitle.plainText = titleOf(openNote);
    lblFileName.plainText = openNote.name;
};

const showNoteCount = function () {
    lblNoteCount.plainText = String(notes.length);
};

const showWordCount = function () {
    lblWords.plainText = countText(wordCountOf(openNote.text), "word");
};

// The row of the note shows its new title, time and first words (its search finds the new text)
const refreshNoteRow = function (note) {
    const row = noteList.getRow(note.key);
    if (row) fillNoteRow(row, note);
    const item = noteList.getItem(note.key);
    if (item) item.searchText = note.text;
};

// The list stays the newest first: a changed note goes to its top, and stays selected
const moveNoteToTop = function (note) {
    if (notes[0] == note) return;
    notes.splice(notes.indexOf(note), 1);
    notes.unshift(note);
    const item = noteList.getItem(note.key);
    // WHY silent: the note stays open in the editor; it only changes its place
    noteList.removeItem(note.key, 1);
    noteList.addItem(item, 0);
    noteList.select(note.key, 1);
};

// A note that is not in the folder yet: on the top of the list, opened, the cursor under its title
const createNote = function () {

    newNoteCount++;
    const name = newNoteCount == 1 ? "untitled.md" : "untitled-" + newNoteCount + ".md";
    const note = { key: name, name: name, text: NEW_NOTE_TEXT, modified: Date.now() };
    notes.unshift(note);

    // WHY: a search that hides the new note would open a note the person does not see
    noteList.search("");
    noteList.addItem(toListItem(note), 0);
    noteList.select(note.key);
    showNoteCount();
    editor.focusEditor();
    editor.goToLine(NEW_NOTE_TEXT.split("\n").length);

};

// *** EVENTS:

const onNoteSelect = function (self, selectedItems) {
    const item = selectedItems[0];
    if (!item) return;
    showNote(noteOf(item.key));
};

const onTextChange = function (self) {
    if (!openNote) return;
    openNote.text = self.value;
    openNote.modified = Date.now();
    preview.setMarkdownText(openNote.text);
    // WHY: a new text changes the height of the page; it stays at the part the text shows
    followTextScroll();
    moveNoteToTop(openNote);
    refreshNoteRow(openNote);
    showNoteTitle();
    showWordCount();
};

const showCursor = function (self) {
    lblCursor.plainText = "Line " + self.cursorLine + ", column " + self.cursorColumn;
};

// WHY a toast: the window of the app is not a browser; a link opens in the browser of the system with a plugin
// (tauri-plugin-opener), the next step of the app
const onLinkClick = function (self, address) {
    Toast.show({ type: "info", titleText: "Links open in the browser in a next version", messageText: address });
};

// Cmd + N (Ctrl + N): a new note
const KEY_ACTIONS = { n: createNote };

const onKeyDown = function (event) {
    const isCommandKey = event.metaKey || event.ctrlKey;
    if (!isCommandKey) return;
    const action = KEY_ACTIONS[event.key];
    if (!action) return;
    event.preventDefault();
    action();
};

const showError = function (error, titleText = "The notes could not be opened") {
    Toast.error(String(error), { titleText: titleText });
};

// *** TEXTS:

// The first heading of the text ("# Lentil soup" -> "Lentil soup"), else the name of the file without ".md"
const titleOf = function (note) {
    const heading = note.text.split("\n").find(function (line) { return /^#{1,6}\s+\S/.test(line); });
    if (heading) return heading.replace(/^#{1,6}\s+/, "").trim();
    return note.name.replace(/\.md$/i, "");
};

// The first line that is not a heading, a row of a table, a fence of code or a line, without the marks of Markdown
const snippetOf = function (text) {
    const line = text.split("\n").find(function (textLine) {
        const trimmed = textLine.trim();
        return trimmed && !/^(#|```|\||---)/.test(trimmed);
    });
    if (!line) return "";
    return line
        .replace(/^\s*([-*+]|\d+\.)\s+(\[[ xX]\]\s+)?/, "")
        .replace(/^\s*>\s?/, "")
        .replace(/[*_~`|]/g, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .trim();
};

// The words of a text: the runs of letters and numbers (the marks of Markdown are not words)
const wordCountOf = function (text) {
    return (text.match(/[\p{L}\p{N}]+/gu) || []).length;
};

// Today: "14:05". Another day: "22 Dec". Another year: "22 Dec 2025".
const formatTime = function (millis) {
    const date = new Date(millis);
    const today = new Date();
    if (date.toDateString() == today.toDateString()) {
        return basic.twoDigitFormat(date.getHours()) + ":" + basic.twoDigitFormat(date.getMinutes());
    }
    const options = { day: "numeric", month: "short" };
    if (date.getFullYear() != today.getFullYear()) options.year = "numeric";
    return date.toLocaleDateString("en-GB", options);
};

// countText(1, "word") -> "1 word", countText(3000, "word") -> "3,000 words"
const countText = function (count, name) {
    return count.toLocaleString("en-US") + " " + name + (count == 1 ? "" : "s");
};

// *** THE VIEWS OF THE PAGE CHECK (node _basic/tools/check.js draws a picture of each one)

window.checkViews = {
    edited: async function () {
        noteList.select("reading-list.md");
        editor.setValue("# Books to read in 2027\n\nA new line, written *now*.\n\n" + openNote.text.split("\n").slice(2).join("\n"));
        await basic.sleep(EDIT_DELAY * 3);
    },
    scrolled: async function () {
        noteList.select("trip-to-izmir.md");
        const parts = [];
        for (let i = 1; i <= 30; i++) parts.push("## Part " + i + "\n\nA long note: the page follows the text.");
        editor.setValue("# A long note\n\n" + parts.join("\n\n"));
        await basic.sleep(EDIT_DELAY * 3);
        editor.scrollToLine(60);
        await basic.sleep(EDIT_DELAY);
    },
    search: function () {
        noteList.search("soup");
    },
    newNote: function () {
        createNote();
    },
    code: function () {
        noteList.select("shell-snippets.md");
    },
};
