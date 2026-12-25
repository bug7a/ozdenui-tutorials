/* Bismillah */

/*

app.js - Notes (OzdenUI for Tauri)

THE WINDOW OF THE NOTES: the list of the notes on the left (ItemList with a search box), the Markdown text in the
middle (CodeEditor) and the same text as a finished page on the right (MarkdownView). The lines between the three
areas are two Splitters: a drag gives an area more room.

The notes are the .md files of the folder the person chose with the folder button (Rust keeps it: src-tauri/src/files.rs;
in a browser, eight samples). The list gets the first part of every note; a click reads the whole note.
Ctrl + S (Cmd + S) writes the open note back into its file; a dot in the list marks a note that is not saved yet (it
stays while the app is open, also when the look changes: theme.js). New note asks for a name and makes its file; Rust
never deletes a file and never writes a new note over one that is there (files.rs).
NO WORD IS THROWN AWAY WITHOUT ASKING: the close of the window (Rust stops it: closing.rs) and another folder ask
first: Save all, Don't save or Cancel. A save that Rust refuses (another program changed the file, or it is gone)
asks: open the text of the file, or keep mine as a new note.

TRY: the folder button (Cmd / Ctrl + O), click a note, write in the middle, Ctrl + S, search, New note
(Cmd / Ctrl + N), Cmd / Ctrl + F in the text, the theme.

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
const UNSAVED_COLOR = IS_DARK ? "#E8A25A" : "#D9822B"; // the dot of a note that is not saved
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
const DOT_SIZE = 7;
const NEW_NOTE_DIALOG_WIDTH = 400;
const ASK_DIALOG_WIDTH = 460;
const UNSAVED_NAMES_SHOWN = 5;
const SAVE_WAIT_STEP = 20; // ms: Save all waits so for a save that is on its way
const CLOSE_TEXTS = { titleText: "Save before the window closes?", messageText: "Don't save: the changes are lost." };
const FOLDER_TEXTS = { titleText: "Save before another folder opens?", messageText: "Don't save: the changes are lost when you choose another folder." };
const NOTE_NAME_MAX_LENGTH = 120;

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
    folder: lineIcon('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
};

const NOTE_EXTENSION = ".md";
const NO_FOLDER_NAME = "Notes";
const UNSAVED_TEXT = "Not saved: Ctrl + S";
const SAVING_TEXT = "Saving...";

// [{ key, name, text, isLoaded, isChanged, savedTime, modified }]: the notes of the folder, the newest first.
// key: the file name. text: the whole text when isLoaded, else its first part (from the list of Rust).
// isChanged: written in the page and not saved. savedTime: its time on the disk that Rust gave (saveNote sends it
// back). modified: the time shown in the list (the last change, also one that is not saved).
let notes = [];
let openNote = null; // the note in the editor
let hasFolder = false; // a folder is chosen (in a browser: the sample folder)
let newNoteDialog = null; // the dialog of the name of a new note
let askDialog = null; // the dialog of the app that is open (one question at a time)
let reportedUnsaved = null; // what Rust was told last (setUnsaved)
let noteList, editor, preview, lblFolderName, lblNoteTitle, lblFileName, lblNoteCount, lblCursor, lblWords, lblSource;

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
    Backend.listen("close-asked", onCloseAsked);

    // (the changed notes and the open one, when the page is drawn again in another look)
    const kept = Theme.takeKeptNotes();
    Backend.listNotes()
        .then(function (folder) { showFolder(folder, kept); })
        .catch(showError);

};

// *** VIEW:

const createSidebar = function () {

    // GROUP: The name of the folder, the count, Choose folder, New note
    HGroup({ width: "100%", height: BAR_HEIGHT, align: "left center", gap: 8, padding: [SPACE - 4, 0, 8, 0], shrink: 0, clipContent: 0 });
        lblFolderName = Label({ fontSize: 15, bold: 1, textColor: TITLE_COLOR, ellipsis: 1, css: { minWidth: "0px" } });
        lblFolderName.plainText = NO_FOLDER_NAME;
        lblNoteCount = Label({ fontSize: STATUS_FONT_SIZE, textColor: FAINT_TEXT_COLOR });
        lblNoteCount.shrink = 0;
        Box({ width: 1, height: 1, color: "transparent", grow: 1 });
        const btnFolder = SmartButton({ labelText: "", ariaLabel: "Choose the folder of the notes", iconFile: ICONS.folder, styleName: BUTTON_STYLE_NAME, onClick: chooseFolder });
        btnFolder.elem.title = "Choose the folder of the notes (Cmd + O)";
        btnFolder.shrink = 0;
        const btnNew = SmartButton({ labelText: "", ariaLabel: "New note", iconFile: ICONS.newNote, styleName: BUTTON_STYLE_NAME, onClick: createNote });
        btnNew.elem.title = "New note (Cmd + N)";
        btnNew.shrink = 0;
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
            // BOX: The dot of a note that is not saved
            row.dot = Box({ width: DOT_SIZE, height: DOT_SIZE, round: DOT_SIZE / 2, color: UNSAVED_COLOR });
            row.dot.shrink = 0;
            row.dot.elem.title = "Not saved";
            row.lblTitle = Label({ fontSize: 13, bold: 1, textColor: TITLE_COLOR, ellipsis: 1, css: { minWidth: "0px" } });
            row.lblTitle.shrink = 1;
            // LABEL: The file name, only when another note has the same title (two "Groceries")
            row.lblFile = Label({ fontSize: 11, textColor: FAINT_TEXT_COLOR, ellipsis: 1, css: { minWidth: "0px" } });
            row.lblFile.shrink = 2;
            // BOX: The free room (pushes the time to the right)
            Box({ width: 1, height: 1, color: "transparent", grow: 1 });
            row.lblTime = Label({ fontSize: 11, textColor: FAINT_TEXT_COLOR });
            row.lblTime.shrink = 0;
        endGroup();
        row.lblSnippet = Label({ width: "100%", fontSize: 12, textColor: SOFT_TEXT_COLOR, ellipsis: 1 });
    endGroup();

    fillNoteRow(row, item.note);

};

const fillNoteRow = function (row, note) {
    // WHY display: a hidden dot takes no room, so the titles of the saved notes stay at the left
    row.dot.css = { display: note.isChanged ? "block" : "none" };
    // WHY the label: a screen reader does not see the dot
    row.lblTitle.aria = { label: titleOf(note) + (note.isChanged ? ", not saved" : "") };
    row.lblTitle.plainText = titleOf(note);
    row.lblTime.plainText = formatTime(note.modified);
    row.lblSnippet.plainText = snippetOf(note.text) || "No text";
    showFileName(row, note);
};

const showFileName = function (row, note) {
    row.lblFile.plainText = note.isTitleShared ? note.name : "";
    row.lblFile.css = { display: note.isTitleShared ? "block" : "none" };
};

// Two notes with the same title show their file names in the list. Only the rows whose state changes are drawn again.
const refreshSharedTitles = function () {
    const counts = new Map();
    notes.forEach(function (note) {
        const title = titleOf(note).toLowerCase();
        counts.set(title, (counts.get(title) || 0) + 1);
    });
    notes.forEach(function (note) {
        const isShared = counts.get(titleOf(note).toLowerCase()) > 1;
        if (isShared === Boolean(note.isTitleShared)) return;
        note.isTitleShared = isShared;
        const row = noteList.getRow(note.key);
        if (row) showFileName(row, note);
    });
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
    editor.listenTo(editor.textareaElem, "input", markTyping);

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
        lblSource = Label({ fontSize: STATUS_FONT_SIZE, textColor: FAINT_TEXT_COLOR, ellipsis: 1, css: { minWidth: "0px" } });
        lblSource.shrink = 0;
    endGroup();

};

// *** NOTES:

// The answer of Backend.listNotes() or chooseNotesFolder(): null is "no folder is chosen yet".
// kept: { changed, openKey } of theme.js: the notes written in the page before it was drawn again
const showFolder = function (folder, kept = null) {

    if (!folder) {
        showNoFolder();
        return;
    }
    hasFolder = true;
    lblFolderName.plainText = folder.name;
    lblFolderName.elem.title = folder.path;

    const listed = folder.notes.map(fromNoteFile);
    showNotes(withChangedNotes(listed, kept), kept ? kept.openKey : "");
    showNoteCount(folder.total);

};

// A note of the list of Rust: its first part until it is opened
const fromNoteFile = function (file) {
    return { key: file.name, name: file.name, text: file.head, isLoaded: file.isWhole, isChanged: false, savedTime: file.modified, modified: file.modified };
};

// The notes written in the page take the place of the ones read from the folder; a new note comes as it is
const withChangedNotes = function (listed, kept) {
    if (!kept) return listed;
    kept.changed.forEach(function (changed) {
        // WHY: a save that was on its way when the page was drawn again: its answer went with the old page
        changed.isSaving = false;
        const index = listed.findIndex(function (note) { return note.key == changed.key; });
        if (index == -1) listed.push(changed);
        else listed[index] = changed;
    });
    return listed;
};

const showNoFolder = function () {
    hasFolder = false;
    lblFolderName.plainText = NO_FOLDER_NAME;
    lblFolderName.elem.title = "";
    showNotes([]);
    showNoteCount(0);
    showEmpty("Choose the folder of your notes", "Choose the folder of your notes with the folder button at the top of the list. The app reads the .md files in it, and nothing else.");
};

// The notes, the newest first. openKey: the note to open (else the first one)
const showNotes = function (folderNotes, openKey = "") {

    notes = folderNotes;
    notes.sort(function (a, b) { return b.modified - a.modified; });
    noteList.setItems(notes.map(toListItem));
    refreshSharedTitles();

    const firstNote = notes.find(function (note) { return note.key == openKey; }) || notes[0];
    if (firstNote) noteList.select(firstNote.key);
    else showEmpty("No notes in this folder", "This folder has no .md files.");
    reportUnsaved();

};

// No note in the editor: a title in the bar, a text on the page
const showEmpty = function (titleText, pageText) {
    openNote = null;
    editor.setValue("", 1);
    editor.setReadOnly(1);
    // WHY hidden: its "Write here" would ask for a text that can not be written
    editor.hide();
    preview.clear();
    preview.setEmptyText(pageText);
    lblNoteTitle.plainText = titleText;
    lblFileName.plainText = "";
    lblWords.plainText = "";
    lblCursor.plainText = "";
    showSaveState();
};

const toListItem = function (note) {
    return { key: note.key, text: titleOf(note), searchText: note.text, note: note };
};

const noteOf = function (key) {
    return notes.find(function (note) { return note.key == key; });
};

// A click on a note: a note that is not read whole yet is read first (Backend.readNote)
const showNote = function (note) {

    openNote = note;
    if (note.isLoaded) {
        drawNote(note);
        return;
    }

    // WHY read only and empty: no letter is written into a text that is not there yet
    editor.setReadOnly(1);
    editor.setValue("", 1);
    preview.clear();
    showNoteTitle();
    Backend.readNote(note.name)
        .then(function (answer) {
            note.text = answer.text;
            note.savedTime = answer.modified;
            note.isLoaded = true;
            refreshNoteRow(note);
            // WHY: another note may have been clicked while this one was read
            if (openNote == note) drawNote(note);
        })
        .catch(function (error) {
            if (openNote == note) showEmpty(titleOf(note), "This note could not be opened.");
            showError(error, "The note could not be opened");
        });

};

const drawNote = function (note) {

    editor.show();
    editor.setReadOnly(0);
    // WHY silent: the text is not changed by the person, so the note keeps its time
    editor.setValue(note.text, 1);
    editor.scrollToLine(1);
    preview.setMarkdownText(note.text);
    preview.scrollToTop();
    showNoteTitle();
    showWordCount();
    showSaveState();
    lblCursor.plainText = "";

};

// The right end of the status bar: is the open note saved?
const showSaveState = function () {
    if (!openNote) {
        lblSource.plainText = "";
        return;
    }
    if (openNote.isSaving) lblSource.plainText = SAVING_TEXT;
    else if (openNote.isChanged) lblSource.plainText = UNSAVED_TEXT;
    else lblSource.plainText = "Saved " + formatTime(openNote.savedTime);
};

const showNoteTitle = function () {
    lblNoteTitle.plainText = titleOf(openNote);
    lblFileName.plainText = openNote.name;
};

// "24", or "10,000 of 12,500" when Rust sent only the newest ones
const showNoteCount = function (total = notes.length) {
    const count = notes.length.toLocaleString("en-US");
    lblNoteCount.plainText = (total > notes.length) ? count + " of " + total.toLocaleString("en-US") : count;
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
    // (its title may be the one of another note now, or not any more)
    refreshSharedTitles();
    reportUnsaved();
};

// The list stays the newest first: a changed note goes to its top (the open one stays selected)
const moveNoteToTop = function (note) {
    if (notes[0] == note || !notes.includes(note)) return;
    notes.splice(notes.indexOf(note), 1);
    notes.unshift(note);
    const item = noteList.getItem(note.key);
    // WHY silent: the note stays open in the editor; it only changes its place
    noteList.removeItem(note.key, 1);
    noteList.addItem(item, 0);
    if (note == openNote) noteList.select(note.key, 1);
};

// New note: a dialog asks for its name; Rust makes its file only when no file has that name (else the dialog says so
// and stays open)
const createNote = function () {

    if (!hasFolder) {
        showError("Choose the folder of your notes first, with the folder button.", "No folder");
        return;
    }
    askNoteName({
        titleText: "New note",
        messageText: "The note is a new .md file in " + lblFolderName.elem.textContent + ".",
        value: "",
        textOf: function (fileName) { return "# " + fileName.slice(0, -NOTE_EXTENSION.length) + "\n\n"; },
        onCreated: showNewNote,
    });

};

// The dialog of the name of a new note.
// options: { titleText, messageText, value, textOf(fileName): its first text, onCreated(saved, text) }
const askNoteName = function (options) {
    // WHY: Ctrl + N again while a dialog is open
    if (isAsking()) return;
    newNoteDialog = Dialog({
        width: NEW_NOTE_DIALOG_WIDTH,
        titleText: options.titleText,
        messageText: options.messageText,
        fields: [{ key: "name", titleText: "NAME", placeholder: "Shopping list", value: options.value, required: 1, maxLength: NOTE_NAME_MAX_LENGTH, validate: checkNoteName }],
        buttons: [
            { key: "cancel", text: "Cancel", type: "secondary" },
            { key: "create", text: "Create", type: "primary", onClick: function (dialog) { return createNoteFile(dialog, options); } },
        ],
        styleName: STYLE_NAME,
    });
    askDialog = newNoteDialog;
};

// One question at a time: a dialog of the app is open
const isAsking = function () {
    return Boolean(askDialog) && askDialog.isOpen();
};

// "Shopping list" -> "Shopping list.md" (a name that ends with .md stays as it is)
const fileNameOf = function (typedName) {
    const name = typedName.trim();
    return name.toLowerCase().endsWith(NOTE_EXTENSION) ? name : name + NOTE_EXTENSION;
};

// The field of the dialog: "" or what is wrong (Rust checks the name again, and the place of the file)
const checkNoteName = function (typedName) {
    const name = typedName.trim();
    if (!name) return "A name is needed.";
    if (/[\/\\:]/.test(name)) return "A name can not have / \\ or : in it.";
    if (name.startsWith(".")) return "A name can not start with a dot.";
    return "";
};

// The button Create of the dialog: a Promise. false: the dialog stays open and shows the error.
const createNoteFile = function (dialog, options) {
    const name = fileNameOf(dialog.getValues().name);
    const text = options.textOf(name);
    return Backend.createNote(name, text)
        .then(function (saved) { options.onCreated(saved, text); })
        .catch(function (error) {
            dialog.setStatus(String(error), "error");
            return false;
        });
};

// The new note on the top of the list, opened, the cursor under its title
const showNewNote = function (saved, text) {

    const note = { key: saved.name, name: saved.name, text: text, isLoaded: true, isChanged: false, savedTime: saved.modified, modified: saved.modified };
    notes.unshift(note);

    // WHY: a search that hides the new note would open a note the person does not see
    noteList.search("");
    noteList.addItem(toListItem(note), 0);
    refreshSharedTitles();
    noteList.select(note.key);
    showNoteCount();
    editor.focusEditor();
    editor.goToLine(text.split("\n").length);

};

// *** SAVING:

// (the last letters may still wait for the changeDelay of the editor)
const takeTyping = function () {
    if (openNote && openNote.isLoaded && editor.getValue() != openNote.text) onTextChange(editor);
};

const unsavedNotes = function () {
    return notes.filter(function (note) { return note.isChanged; });
};

// Rust keeps the window open while the page has words that are not saved (closing.rs)
const reportUnsaved = function () {
    const hasTyping = Boolean(openNote) && openNote.isLoaded && editor.getValue() != openNote.text;
    const hasUnsaved = hasTyping || unsavedNotes().length > 0;
    if (hasUnsaved === reportedUnsaved) return;
    reportedUnsaved = hasUnsaved;
    Backend.setUnsaved(hasUnsaved).catch(showError);
};

// WHY at the first letter: the change of the editor comes after its changeDelay; a close in that time loses no letter
const markTyping = function () {
    if (!openNote || reportedUnsaved === true) return;
    reportedUnsaved = true;
    Backend.setUnsaved(true).catch(showError);
};

// The note into its file. The answer (a Promise): "saved", "changedOnDisk" or "missing" (nothing was written).
// A text written while it is saved stays "not saved".
const saveNote = function (note) {
    const text = note.text;
    note.isSaving = true;
    if (openNote == note) showSaveState();
    return Backend.saveNote(note.name, text, note.savedTime)
        .then(function (answer) {
            if (answer.status == "saved") {
                note.savedTime = answer.modified;
                if (note.text == text) note.isChanged = false;
            }
            return answer.status;
        })
        .finally(function () {
            note.isSaving = false;
            refreshNoteRow(note);
            if (openNote == note) showSaveState();
        });
};

// Ctrl + S: the open note. A save that is refused asks what happens to the text (showRefused).
const saveOpenNote = function () {
    if (!openNote || isAsking()) return;
    takeTyping();
    const note = openNote;
    if (!note.isChanged || note.isSaving) return;
    saveNote(note)
        .then(function (status) {
            if (status != "saved") showRefused(note, status);
        })
        .catch(function (error) {
            showError(error, "The note was not saved");
        });
};

// Every note that is not saved, one after the other. The answer: the refused ones [{ note, status }]
const saveAllNotes = async function () {
    takeTyping();
    const refused = [];
    for (const note of unsavedNotes()) {
        // WHY: a save of Ctrl + S on its way ends first; its answer is the one that counts
        while (note.isSaving) await basic.sleep(SAVE_WAIT_STEP);
        if (!note.isChanged) continue;
        const status = await saveNote(note);
        if (status != "saved") refused.push({ note: note, status: status });
    }
    return refused;
};

// *** NEVER LOSE WORDS WITHOUT ASKING:

// Before the words of the notes that are not saved could go (the window closes, another folder opens): Save all,
// Don't save or Cancel. goOn runs after Save all (when every note was saved) and after Don't save.
// texts: { titleText, messageText }
const askToSaveAll = function (texts, goOn) {

    takeTyping();
    const unsaved = unsavedNotes();
    if (unsaved.length == 0) {
        goOn();
        return;
    }
    if (isAsking()) return;

    let next = null; // what runs when the dialog is closed (Cancel, Escape: nothing)
    const saveAll = function (dialog) {
        return saveAllNotes()
            .then(function (refused) {
                const first = refused[0];
                next = first ? function () { showRefused(first.note, first.status); } : goOn;
            })
            .catch(function (error) {
                dialog.setStatus(String(error), "error");
                return false;
            });
    };

    askDialog = Dialog({
        width: ASK_DIALOG_WIDTH,
        titleText: texts.titleText,
        messageText: unsavedListText(unsaved) + "\n" + texts.messageText,
        buttons: [
            { key: "dontSave", text: "Don't save", type: "danger", align: "left", onClick: function () { next = goOn; } },
            { key: "cancel", text: "Cancel", type: "secondary" },
            { key: "saveAll", text: "Save all", type: "primary", onClick: saveAll },
        ],
        onClose: function () { if (next) next(); },
        styleName: STYLE_NAME,
    });

};

// "2 notes are not saved: Groceries, Ideas." (at most UNSAVED_NAMES_SHOWN titles)
const unsavedListText = function (unsaved) {
    const titles = unsaved.slice(0, UNSAVED_NAMES_SHOWN).map(titleOf);
    const more = unsaved.length - titles.length;
    const list = titles.join(", ") + (more > 0 ? " and " + more + " more" : "");
    const count = unsaved.length == 1 ? "1 note is" : unsaved.length + " notes are";
    return count + " not saved: " + list + ".";
};

// Rust stopped the close of the window (closing.rs: close-asked)
const onCloseAsked = function () {
    askToSaveAll(CLOSE_TEXTS, closeWindow);
};

const closeWindow = function () {
    reportedUnsaved = false;
    Backend.closeWindow().catch(showError);
};

// A save was refused: nothing was written. The person chooses: the text of the file, or theirs as a new note.
// status: "changedOnDisk" (another program changed the file) or "missing" (the file is not there any more)
const showRefused = function (note, status) {

    if (isAsking()) return;
    const isMissing = status == "missing";
    let next = null;
    const buttons = [
        { key: "later", text: "Not now", type: "secondary" },
        { key: "keepMine", text: "Keep mine as a new note", type: "primary", onClick: function () { next = function () { keepAsNewNote(note, isMissing); }; } },
    ];
    // WHY ask: the text of the person in this note goes, so the button asks for a second click
    if (!isMissing) buttons.unshift({ key: "openFile", text: "Open the text of the file", type: "danger", align: "left", ask: "Your text of this note is lost. Click again.", onClick: function (dialog) { return openFileText(note, dialog); } });

    const changedText = "Another program changed " + note.name + " after you opened it, so your text was not written into it. Which text do you keep?";
    const missingText = "The file " + note.name + " is not there any more (deleted or renamed by another program), so your text was not saved. Keep it as a new note?";
    askDialog = Dialog({
        width: ASK_DIALOG_WIDTH,
        titleText: isMissing ? "The file of this note is gone" : "This note was changed on the disk",
        messageText: isMissing ? missingText : changedText,
        buttons: buttons,
        onClose: function () { if (next) next(); },
        styleName: STYLE_NAME,
    });

};

// The text of the file in place of the one of the person (after the second click of the button)
const openFileText = function (note, dialog) {
    return Backend.readNote(note.name)
        .then(function (answer) {
            takeFileText(note, answer);
            if (openNote == note) drawNote(note);
            else noteList.select(note.key);
        })
        .catch(function (error) {
            dialog.setStatus(String(error), "error");
            return false;
        });
};

const takeFileText = function (note, answer) {
    note.text = answer.text;
    note.savedTime = answer.modified;
    note.modified = answer.modified;
    note.isChanged = false;
    refreshNoteRow(note);
};

// The text of the person as a new note (a dialog asks its name). The note of the file: the text of its file, or out
// of the list when its file is gone (no file is deleted: it is not there)
const keepAsNewNote = function (note, isMissing) {
    const stem = note.name.slice(0, -NOTE_EXTENSION.length);
    const myText = note.text;
    askNoteName({
        titleText: "Keep your text as a new note",
        messageText: "Your text of " + note.name + " goes into a new .md file." + (isMissing ? "" : " The note " + note.name + " then shows the text of its file."),
        value: isMissing ? stem : stem + " (mine)",
        textOf: function () { return myText; },
        onCreated: function (saved, text) {
            if (isMissing) removeNoteFromList(note);
            showNewNote(saved, text);
            if (!isMissing) reloadNote(note);
        },
    });
};

const reloadNote = function (note) {
    Backend.readNote(note.name)
        .then(function (answer) { takeFileText(note, answer); })
        .catch(function (error) { showError(error, "The note could not be read again"); });
};

const removeNoteFromList = function (note) {
    notes.splice(notes.indexOf(note), 1);
    noteList.removeItem(note.key, 1);
    refreshSharedTitles();
    showNoteCount();
    reportUnsaved();
};

// The folder dialog of the system, after the question of the notes that are not saved. Cancel changes nothing.
const chooseFolder = function () {
    if (isAsking()) return;
    askToSaveAll(FOLDER_TEXTS, openFolderDialog);
};

const openFolderDialog = function () {
    Backend.chooseNotesFolder()
        .then(function (folder) {
            if (folder) showFolder(folder);
        })
        .catch(function (error) {
            showError(error, "The folder could not be opened");
        });
};

// *** EVENTS:

const onNoteSelect = function (self, selectedItems) {
    const item = selectedItems[0];
    if (!item) return;
    // WHY: the last letters of the open note still wait for the changeDelay of the editor; they stay in their note
    const oldNote = openNote;
    const typedText = editor.getValue();
    const hasTyping = Boolean(oldNote) && oldNote.isLoaded && typedText != oldNote.text;
    if (hasTyping) {
        oldNote.text = typedText;
        oldNote.isChanged = true;
        oldNote.modified = Date.now();
        refreshNoteRow(oldNote);
    }
    showNote(noteOf(item.key));
    // WHY later: the list is in the middle of its own change of the selection
    if (hasTyping) noteList.after(0, function () { moveNoteToTop(oldNote); });
};

const onTextChange = function (self) {
    // WHY the same text: a change of the editor that comes late (after takeTyping, or after another note was opened)
    if (!openNote || self.value == openNote.text) return;
    openNote.text = self.value;
    openNote.isChanged = true;
    openNote.modified = Date.now();
    preview.setMarkdownText(openNote.text);
    // WHY: a new text changes the height of the page; it stays at the part the text shows
    followTextScroll();
    moveNoteToTop(openNote);
    refreshNoteRow(openNote);
    showNoteTitle();
    showWordCount();
    showSaveState();
};

const showCursor = function (self) {
    lblCursor.plainText = "Line " + self.cursorLine + ", column " + self.cursorColumn;
};

// WHY a toast: the window of the app is not a browser; a link opens in the browser of the system with a plugin
// (tauri-plugin-opener), the next step of the app
const onLinkClick = function (self, address) {
    Toast.show({ type: "info", titleText: "Links open in the browser in a next version", messageText: address });
};

// Ctrl + S (Cmd + S): save. Ctrl + N (Cmd + N): a new note. Ctrl + O (Cmd + O): the folder dialog.
const KEY_ACTIONS = { s: saveOpenNote, n: createNote, o: chooseFolder };

const onKeyDown = function (event) {
    const isCommandKey = event.metaKey || event.ctrlKey;
    if (!isCommandKey) return;
    // WHY lower case: with Caps Lock or Shift the key is "S"
    const action = KEY_ACTIONS[event.key.toLowerCase()];
    if (!action) return;
    event.preventDefault();
    action();
};

const showError = function (error, titleText = "The notes could not be opened") {
    Toast.error(String(error), { titleText: titleText });
};

// *** TEXTS:

// The first heading of the text ("# Lentil soup" -> "Lentil soup"), else the name of the file without ".md"
// WHY kept on the note: the list asks the title of every note at each change (refreshSharedTitles)
const titleOf = function (note) {
    if (note.titleOfText === note.text) return note.title;
    const heading = note.text.split("\n").find(function (line) { return /^#{1,6}\s+\S/.test(line); });
    note.title = heading ? heading.replace(/^#{1,6}\s+/, "").trim() : note.name.replace(/\.md$/i, "");
    note.titleOfText = note.text;
    return note.title;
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
    // Two changed notes, then Ctrl + S on the open one: only the other keeps its dot
    saved: async function () {
        noteList.select("groceries.md");
        editor.setValue(openNote.text + "\n- [ ] Pomegranates");
        await basic.sleep(EDIT_DELAY * 3);
        noteList.select("lentil-soup.md");
        editor.setValue(openNote.text + "\n\nWith a little cumin.");
        await basic.sleep(EDIT_DELAY * 3);
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "s", ctrlKey: true }));
        await basic.sleep(EDIT_DELAY * 2);
    },
    // The close of the window with two notes that are not saved
    askClose: async function () {
        noteList.select("groceries.md");
        editor.setValue(openNote.text + "\n- [ ] Pomegranates");
        noteList.select("ideas.md");
        editor.setValue(openNote.text + "\n- A new idea");
        await basic.sleep(EDIT_DELAY * 3);
        onCloseAsked();
        await basic.sleep(EDIT_DELAY * 3);
    },
    // Another program changed the open note: Ctrl + S asks which text stays
    refused: async function () {
        noteList.select("groceries.md");
        editor.setValue(openNote.text + "\n- [ ] Pomegranates");
        await basic.sleep(EDIT_DELAY * 3);
        Backend.changeSampleFile("groceries.md", "# Groceries\n\nWritten by another program.");
        saveOpenNote();
        await basic.sleep(EDIT_DELAY * 3);
    },
    // Keep mine after a refused save: two notes called Groceries, told apart by their file names
    keptMine: async function () {
        await window.checkViews.refused();
        askDialog.getButton("keepMine").elem.click();
        await basic.sleep(EDIT_DELAY * 3);
        newNoteDialog.getButton("create").elem.click();
        await basic.sleep(EDIT_DELAY * 3);
    },
    // A name that a note has already: the dialog says so and stays open
    nameTaken: async function () {
        createNote();
        await basic.sleep(EDIT_DELAY * 3);
        const input = newNoteDialog.elem.querySelector("input");
        input.value = "Groceries";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        newNoteDialog.getButton("create").elem.click();
        await basic.sleep(EDIT_DELAY * 3);
    },
    noFolder: function () {
        showFolder(null);
    },
    // A folder chosen after the empty state: the editor comes back
    chosenAfterNoFolder: async function () {
        showFolder(null);
        await basic.sleep(EDIT_DELAY);
        showFolder(Backend.sampleFolder());
    },
    code: function () {
        noteList.select("shell-snippets.md");
    },
};
