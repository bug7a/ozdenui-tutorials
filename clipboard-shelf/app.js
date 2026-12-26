/* Bismillah */

/*

app.js - Copy Shelf (made with the Tauri Starter of OzdenUI)

THE SHELF: the things that were copied, newest on top, in a narrow window at the edge of the screen. Each kind has its
own look at the left of its row, so it is found without reading: a text (gray lines), a link (a blue chain), a color
(the color itself) and a picture (the picture itself). The pinned things stay on top.
Rust reads the clipboard and keeps the shelf (src-tauri/src/watch.rs, shelf.rs); backend.js is the bridge, and a new
copy comes with the event "shelf-changed". The promise of PRIVACY.md: a thing that looks like a secret comes as dots
(a lock at its left), can not be pinned, and is gone ten minutes after its copy; the pause button stops the shelf.

TRY: click a thing (it is ready to paste: it becomes the newest), the pin, the bin (Undo in the message), the search,
the pause.
The keys: Cmd / Ctrl + F the search, ↓ from the search to the list, ↑ ↓ in the list, Enter or Space uses a thing,
P pins it, Delete or Backspace throws it away. Enter in the search uses the first thing found.

*/

"use strict";

// *** VARIABLES:

// THE TWO LOOKS (the minimal look of the kit: small controls and thin lines). The window follows the system, or the
// theme chosen with the button at the top right (theme.js); when the look changes, the page is drawn again.
const IS_DARK = Backend.isDark();
// The window opens in it, before the page is drawn: the same two colors are in src-tauri/src/theme.rs
const PAGE_COLOR = IS_DARK ? "#1A1A19" : "#FBFBFA";
const TEXT_COLOR = IS_DARK ? White(0.9) : Black(0.86);
const SOFT_TEXT_COLOR = IS_DARK ? White(0.5) : Black(0.5);
const LINE_COLOR = IS_DARK ? White(0.1) : Black(0.08);
const HOVER_COLOR = IS_DARK ? White(0.06) : Black(0.04);
const PRESS_COLOR = IS_DARK ? White(0.1) : Black(0.07);
const FOCUS_COLOR = IS_DARK ? "#8DB4FF" : "#2F6FED";
const READY_COLOR = IS_DARK ? "#5FD39C" : "#178A57";
const SECRET_COLOR = IS_DARK ? "#F0B35A" : "#A8640C"; // a secret, and the line of a paused shelf
const SECRET_TILE_COLOR = IS_DARK ? "#3D2F1A" : "#FBEBD3";
const SWATCH_LINE_COLOR = IS_DARK ? White(0.16) : Black(0.1);
const STYLE_NAME = IS_DARK ? "minimalDark" : "minimal"; // the style package of the components
const BUTTON_STYLE_NAME = STYLE_NAME; // the one of SmartButton (theme.js)

const SPACE = 12; // px at the sides of the window
const HEADER_HEIGHT = 48;
const SEARCH_HEIGHT = 32;
const LIST_TOP = HEADER_HEIGHT + SEARCH_HEIGHT + 8;
const FOOTER_HEIGHT = 30;
const ROW_PADDING = [8, 7]; // px: [sides, top and bottom]
const ROW_GAP = 10;
const ROW_ROUND = 8;
const TILE_SIZE = 40;
const TILE_ROUND = 8;
const TILE_ICON_SIZE = 20;
const ACTION_SIZE = 26;
const ACTION_ICON_SIZE = 16;
const MAIN_FONT_SIZE = 13;
const INFO_FONT_SIZE = 11;
const SECRET_DOTS_SIZE = 16; // px: the dots of a secret, seen at a glance
const MAIN_LINE_COUNT = 2; // the lines of a text that are shown
const MONO_FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const FLASH_TIME = 700; // ms: a used thing lights up in its new place
const MOTION_TIME = 0.2; // s: the hover and the press of a row
const AGE_REFRESH_TIME = 30 * 1000; // ms: "2 min" becomes "3 min"
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const TOAST_SPACE = 12; // px: the message of a thing thrown away, over the bottom line

// THE ICONS (24 x 24 line icons, their color in the drawing)
const ICON_COLOR = "#1F1F1F"; // the theme button (theme.js): SmartButton turns it white in minimalDark
const svgIcon = function (body) {
    return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + body + "<\/svg>");
};
const lineIcon = function (paths, color = ICON_COLOR) {
    return svgIcon('<g fill="none" stroke="' + color + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + paths + "</g>");
};
const PIN_PATHS = '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 16v5"/>';
const ICONS = {
    pin: lineIcon(PIN_PATHS, SOFT_TEXT_COLOR),
    pinned: svgIcon('<g fill="' + FOCUS_COLOR + '" stroke="' + FOCUS_COLOR + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + PIN_PATHS + "</g>"),
    trash: lineIcon('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', SOFT_TEXT_COLOR),
    pause: lineIcon('<path d="M9 5v14M15 5v14"/>'),
    play: lineIcon('<path d="M7 5l12 7-12 7z"/>'),
    lock: lineIcon('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', SECRET_COLOR),
};

// A thing that looks like a secret: its name on the row (its text is never on the page)
const SECRET_NAMES = { key: "Key", card: "Card number", code: "Code" };

// THE KINDS: the look at the left of a row. A color and a picture show themselves.
const KINDS = {
    text: {
        name: "Text",
        tileColor: IS_DARK ? "#34342F" : "#ECECE7",
        iconFile: lineIcon('<path d="M5 6h14M5 10h14M5 14h14M5 18h9"/>', IS_DARK ? "#C9C9C2" : "#5A5A54"),
    },
    link: {
        name: "Link",
        tileColor: IS_DARK ? "#1F3358" : "#E2EBFD",
        iconFile: lineIcon('<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>', FOCUS_COLOR),
    },
    color: { name: "Color" },
    picture: { name: "Picture" },
};

let clips = []; // the last answer of Rust, newest first
let rowsById = new Map(); // id -> the row of the thing (made once, shown again)
let readyId = null; // the newest thing: the one that would be pasted
let status = { paused: false, notWatching: null }; // the last answer of Backend.getStatus()
let lblCount, btnPause, search, listBox, listGroup, lblPinned, lblRecent, lblEmpty, lblFooter;

// *** START:

const start = function () {

    page.color = PAGE_COLOR;
    Toast.setOptions({ theme: STYLE_NAME, position: "bottom-center", offsetBottom: FOOTER_HEIGHT + TOAST_SPACE });
    addRowStyles();

    createHeader();
    createSearch();
    createList();
    createFooter();

    listBox.listenTo(window, "keydown", onPageKeyDown);
    listBox.every(AGE_REFRESH_TIME, refreshAges);
    Theme.listen();

    // WHY silent: the search runs when the shelf comes (showShelf)
    search.setValue(Theme.takeSearchText(), 1);
    Backend.listen("shelf-changed", showShelf);
    Backend.listen("status-changed", showStatus);
    Backend.listen("shelf-shown", onShelfShown);
    Backend.listClips().then(showShelf).catch(showError);
    Backend.getStatus().then(showStatus).catch(showError);

};

// *** VIEW:

const createHeader = function () {

    // GROUP: The name of the app, the count, the pause and the theme buttons
    HGroup({ left: 0, top: 0, width: "100%", height: HEADER_HEIGHT, align: "left center", gap: 8, padding: [SPACE, 0], position: "absolute", clipContent: 0 });

        Label({ text: "Copy Shelf", fontSize: 15, bold: 1, textColor: TEXT_COLOR });
        lblCount = Label({ fontSize: INFO_FONT_SIZE, textColor: SOFT_TEXT_COLOR, ellipsis: 1, grow: 1, css: { minWidth: "0px" } });
        btnPause = SmartButton({ labelText: "", ariaLabel: "Pause", iconFile: ICONS.pause, styleName: BUTTON_STYLE_NAME, onClick: togglePause });
        btnPause.elem.title = "Pause: nothing you copy comes in";
        btnPause.shrink = 0;
        Theme.createButton();

    endGroup();

};

const createSearch = function () {

    // SEARCH INPUT: Filters the shelf while typing
    search = SearchInput({
        left: SPACE,
        top: HEADER_HEIGHT,
        width: "calc(100% - " + (SPACE * 2) + "px)",
        height: SEARCH_HEIGHT,
        fontSize: MAIN_FONT_SIZE,
        placeholder: "Search",
        clearOnEscape: 1,
        styleName: STYLE_NAME,
        onChange: applySearch,
        onEnter: useFirstFound,
    });
    search.listenTo(search.txtSearch.inputElement, "keydown", onSearchKeyDown);

};

const createList = function () {

    // BOX: The shelf scrolls under the search
    listBox = startBox(0, LIST_TOP, "100%", "calc(100% - " + (LIST_TOP + FOOTER_HEIGHT) + "px)", { color: "transparent", scrollY: 1 });

        // GROUP: The sections and the rows (their places: the CSS order of showShelf)
        listGroup = VGroup({ width: "100%", height: "auto", align: "left top", gap: 2, padding: [SPACE - ROW_PADDING[0], 4, SPACE - ROW_PADDING[0], SPACE], clipContent: 0 });

            lblPinned = createSectionTitle("Pinned");
            lblRecent = createSectionTitle("Recent");
            // LABEL: Nothing found
            lblEmpty = Label({ width: "100%", fontSize: MAIN_FONT_SIZE, textColor: SOFT_TEXT_COLOR, textAlign: "center", padding: [SPACE, 40], visible: 0 });

        endGroup();

    endBox();

    if (typeof ScrollBar !== "undefined") ScrollBar({ scrollableBox: listBox });

};

const createSectionTitle = function (text) {
    // LABEL: A title over the rows of a section
    return Label({ text: text.toUpperCase(), fontSize: 10, bold: 1, textColor: SOFT_TEXT_COLOR, padding: [ROW_PADDING[0], 10, ROW_PADDING[0], 4], css: { letterSpacing: "0.06em" } });
};

const createFooter = function () {

    // GROUP: The bottom line: is the shelf watching the clipboard (showStatus)
    HGroup({ left: 0, bottom: 0, width: "100%", height: FOOTER_HEIGHT, align: "left center", padding: [SPACE, 0], position: "absolute", border: [0, 1, 0, 0], borderColor: LINE_COLOR });

        lblFooter = Label({ fontSize: INFO_FONT_SIZE, textColor: SOFT_TEXT_COLOR, ellipsis: 1, css: { minWidth: "0px" } });

    endGroup();

};

// A row: the tile of its kind, its text and its info, the pin and the bin. Made once for a thing.
const createRow = function (clip) {

    let row;
    createIn(listGroup, function () {

        // GROUP: The row (a button: a click, Enter or Space makes the thing ready to paste)
        row = HGroup({ width: "100%", height: "auto", align: "left center", gap: ROW_GAP, padding: ROW_PADDING, round: ROW_ROUND, color: "transparent", role: "button", tabIndex: 0, clipContent: 0 });

            row.tile = createTile(clip);

            // GROUP: The text and the info
            VGroup({ width: 10, height: "auto", align: "left center", gap: 2, grow: 1, css: { minWidth: "0px" } });
                row.lblMain = Label({ width: "100%", fontSize: MAIN_FONT_SIZE, textColor: TEXT_COLOR, bold: clip.kind == "color" ? 1 : 0, css: mainTextCss(clip) });
                row.lblInfo = Label({ width: "100%", fontSize: INFO_FONT_SIZE, textColor: SOFT_TEXT_COLOR, ellipsis: 1 });
            endGroup();

            // GROUP: Pin and throw away (seen under the mouse and the keys; a pinned pin always)
            HGroup({ hug: 1, gap: 0, shrink: 0, clipContent: 0 });
                row.btnPin = createActionButton("Pin (P)", function () { togglePin(row.clip); });
                row.btnRemove = createActionButton("Throw away (Delete)", function () { removeClip(row.clip); });
                row.btnRemove.icon.load(ICONS.trash);
            endGroup();

        endGroup();

    });

    // WHY a class: the hover, the press and the focus of the row are one CSS rule (addRowStyles)
    row.elem.classList.add("shelf-row");
    row.on("click", function () { useClip(row.clip); });
    row.on("keydown", function (self, event) { onRowKeyDown(row, event); });
    row.clip = clip;
    rowsById.set(clip.id, row);
    return row;

};

// The left of a row: the kind at a glance (a secret: a lock)
const createTile = function (clip) {

    const kind = KINDS[clip.kind];
    const tileColor = clip.secret ? SECRET_TILE_COLOR : kind.tileColor;
    const iconFile = clip.secret ? ICONS.lock : kind.iconFile;

    // BOX: The tile
    const tile = startBox({ width: TILE_SIZE, height: TILE_SIZE, round: TILE_ROUND, color: tileColor || "transparent", shrink: 0 });

        if (clip.kind == "color") {
            tile.color = clip.text;
            tile.border = 1;
            tile.borderColor = SWATCH_LINE_COLOR;
        }

        if (clip.kind == "picture") {
            tile.border = 1;
            tile.borderColor = SWATCH_LINE_COLOR;
            // ICON: The picture itself, cut to the square
            Icon({ left: 0, top: 0, width: "100%", height: "100%", css: { objectFit: "cover" } });
            that.load(clip.picture);
        }

        if (iconFile) {
            const iconSpace = (TILE_SIZE - TILE_ICON_SIZE) / 2;
            // ICON: The sign of the kind
            Icon({ left: iconSpace, top: iconSpace, width: TILE_ICON_SIZE, height: TILE_ICON_SIZE });
            that.load(iconFile);
        }

    endBox();

    return tile;

};

// A text shows its first lines; a link, a color, a picture and a secret (its dots) one line
const mainTextCss = function (clip) {
    if (clip.secret) return { whiteSpace: "nowrap", overflow: "hidden", letterSpacing: "0.04em", fontSize: SECRET_DOTS_SIZE + "px", color: SECRET_COLOR };
    if (clip.kind == "color") return { fontFamily: MONO_FONT };
    if (clip.kind != "text") return { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" };
    return { whiteSpace: "normal", wordBreak: "break-word", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: String(MAIN_LINE_COUNT), overflow: "hidden" };
};

// A small icon button of a row. WHY not a SmartButton: there is a pair in every row; one CSS rule gives their look.
const createActionButton = function (hintText, action) {

    const actionSpace = (ACTION_SIZE - ACTION_ICON_SIZE) / 2;

    // BOX: The button
    const button = startBox({ width: ACTION_SIZE, height: ACTION_SIZE, round: 6, color: "transparent", role: "button", aria: { label: hintText } });
        // ICON: Its sign
        button.icon = Icon({ left: actionSpace, top: actionSpace, width: ACTION_ICON_SIZE, height: ACTION_ICON_SIZE });
    endBox();

    button.elem.title = hintText;
    button.elem.classList.add("shelf-action");
    button.on("click", function (self, event) {
        // WHY: the click must not reach the row (it would make the thing ready to paste)
        event.stopPropagation();
        action();
    });
    return button;

};

const addRowStyles = function () {
    const motion = "background-color " + MOTION_TIME + "s, transform " + MOTION_TIME + "s, opacity " + MOTION_TIME + "s";
    basic.addCss("shelf-rows", [
        ".shelf-row { cursor: pointer; transition: " + motion + "; outline: none; }",
        "@media (hover: hover) { .shelf-row:hover { background-color: " + HOVER_COLOR + " !important; } }",
        ".shelf-row:active { background-color: " + PRESS_COLOR + " !important; transform: scale(0.985); }",
        ".shelf-row:focus-visible { box-shadow: inset 0 0 0 2px " + FOCUS_COLOR + "; }",
        ".shelf-action { cursor: pointer; opacity: 0; transition: " + motion + "; }",
        ".shelf-row:hover .shelf-action, .shelf-row:focus-within .shelf-action, .shelf-action.is-on { opacity: 1; }",
        "@media (hover: hover) { .shelf-action:hover { background-color: " + PRESS_COLOR + " !important; } }",
        ".shelf-action:active { transform: scale(0.9); }",
    ].join("\n"));
};

// *** THE SHELF:

// The answer of Rust: the rows take their places (pinned first, then newest first), new rows are made, the rows of
// things that are not there any more go
const showShelf = function (newClips) {

    clips = newClips;
    // WHY from Rust: the clipboard may hold a thing the shelf did not take (a marked password, a copy while paused)
    const readyClip = clips.find(function (clip) { return clip.ready; });
    readyId = readyClip ? readyClip.id : null;
    const pinned = clips.filter(function (clip) { return clip.pinned; });
    const recent = clips.filter(function (clip) { return !clip.pinned; });

    let order = 0;
    lblPinned.css = { order: String(order++) };
    pinned.forEach(function (clip) { placeRow(clip, order++); });
    lblRecent.css = { order: String(order++) };
    recent.forEach(function (clip) { placeRow(clip, order++); });
    lblEmpty.css = { order: String(order) };

    removeOldRows();
    applySearch();
    showCount(pinned.length);

};

const placeRow = function (clip, order) {
    const row = rowsById.get(clip.id) || createRow(clip);
    row.clip = clip;
    row.css = { order: String(order) };
    paintRow(row);
};

const removeOldRows = function () {
    const ids = new Set(clips.map(function (clip) { return clip.id; }));
    rowsById.forEach(function (row, id) {
        if (ids.has(id)) return;
        row.remove();
        rowsById.delete(id);
    });
};

// The texts of a row and the state of its pin
const paintRow = function (row) {

    const clip = row.clip;
    const isReady = clip.id == readyId;
    row.lblMain.plainText = mainTextOf(clip);
    row.lblInfo.plainText = (isReady ? "✓ Ready to paste · " : "") + infoTextOf(clip);
    row.lblInfo.textColor = isReady ? READY_COLOR : SOFT_TEXT_COLOR;
    row.lblInfo.bold = isReady ? 1 : 0;

    // WHY no pin for a secret: a pinned thing is written down (PRIVACY.md)
    row.btnPin.visible = clip.secret ? 0 : 1;
    row.btnPin.icon.load(clip.pinned ? ICONS.pinned : ICONS.pin);
    row.btnPin.elem.classList.toggle("is-on", clip.pinned);
    row.btnPin.elem.title = clip.pinned ? "Unpin (P)" : "Pin (P)";
    row.btnPin.aria = { label: row.btnPin.elem.title, pressed: String(clip.pinned) };
    const readText = clip.secret ? SECRET_NAMES[clip.secret] + ", hidden" : KINDS[clip.kind].name + ": " + mainTextOf(clip);
    row.aria = { label: readText + (isReady ? ", ready to paste" : "") };

};

const refreshAges = function () {
    rowsById.forEach(paintRow);
};

// "14 things · 3 pinned"
const showCount = function (pinnedCount) {
    let text = countText(clips.length, "thing");
    if (pinnedCount > 0) text += " · " + pinnedCount + " pinned";
    lblCount.plainText = text;
};

// *** SEARCH:

const isFound = function (clip, searchText) {
    if (!searchText) return true;
    const words = [clip.text, KINDS[clip.kind].name, infoTextOf(clip)].join(" ").toLowerCase();
    return words.includes(searchText);
};

// The rows that match the search are shown; a section with none hides its title
const applySearch = function () {

    const searchText = search.getSearchText().trim();
    let pinnedCount = 0;
    let recentCount = 0;
    clips.forEach(function (clip) {
        const found = isFound(clip, searchText);
        rowsById.get(clip.id).visible = found ? 1 : 0;
        if (!found) return;
        if (clip.pinned) pinnedCount++;
        else recentCount++;
    });

    lblPinned.visible = pinnedCount > 0 ? 1 : 0;
    // WHY: with nothing pinned the shelf needs no titles
    lblRecent.visible = (recentCount > 0 && pinnedCount > 0) ? 1 : 0;
    showEmpty(pinnedCount + recentCount == 0, searchText);

};

const showEmpty = function (isEmpty, searchText) {
    lblEmpty.visible = isEmpty ? 1 : 0;
    if (!isEmpty) return;
    lblEmpty.plainText = searchText ? "Nothing on the shelf matches “" + searchText + "”" : "The shelf is empty. Copy something.";
};

// The rows that are seen, from the top
const foundRows = function () {
    return clips
        .filter(function (clip) { return clip.pinned; })
        .concat(clips.filter(function (clip) { return !clip.pinned; }))
        .map(function (clip) { return rowsById.get(clip.id); })
        .filter(function (row) { return row.visible == 1; });
};

const useFirstFound = function () {
    const first = foundRows()[0];
    if (first) useClip(first.clip);
};

// *** ACTIONS:

// The thing is ready to paste again: Rust puts it on the clipboard and makes it the newest, and the shelf goes away,
// so the program under it can paste at once
const useClip = function (clip) {
    Backend.useClip(clip.id)
        .then(function (newClips) {
            showShelf(newClips);
            flashRow(rowsById.get(clip.id));
            return Backend.hideWindow();
        })
        .catch(showError);
};

// Ctrl + Shift + V brought the shelf: the keys go into the search, a new search starts
const onShelfShown = function () {
    search.setValue("");
    search.focus();
    listBox.elem.scrollTop = 0;
};

const flashRow = function (row) {
    if (!row) return;
    row.elem.scrollIntoView({ block: "nearest", behavior: "smooth" });
    row.elem.animate([{ backgroundColor: Alpha(READY_COLOR, 0.18) }, { backgroundColor: "transparent" }], { duration: FLASH_TIME, easing: "ease-out" });
};

const togglePin = function (clip) {
    if (clip.secret) {
        Toast.show({ key: "secret-pin", type: "info", titleText: "A secret can not be pinned", messageText: "Pinned things are written down. It is gone in " + timeLeftText(clip) + "." });
        return;
    }
    Backend.setPinned(clip.id, !clip.pinned).then(showShelf).catch(showError);
};

// The pause button: while it is paused, nothing that is copied comes in
const togglePause = function () {
    Backend.setPaused(!status.paused).then(showStatus).catch(showError);
};

// The pause button and the bottom line tell whether the shelf takes the copies
const showStatus = function (newStatus) {
    status = newStatus;
    btnPause.setIcon(status.paused ? ICONS.play : ICONS.pause);
    btnPause.elem.title = status.paused ? "Go on: take what you copy" : "Pause: nothing you copy comes in";
    btnPause.aria = { label: status.paused ? "Go on" : "Pause", pressed: String(status.paused) };
    lblFooter.plainText = footerTextOf(status);
    lblFooter.textColor = status.paused ? SECRET_COLOR : SOFT_TEXT_COLOR;
    lblFooter.bold = status.paused ? 1 : 0;
};

const footerTextOf = function (status) {
    if (status.paused) return "Paused: nothing you copy comes in";
    if (status.notWatching) return status.notWatching;
    return "Watching your clipboard · Ctrl+Shift+V or Esc hides";
};

// Thrown away, with an Undo in the message. The keys go on from the next row.
const removeClip = function (clip) {

    const nextRow = rowBeside(rowsById.get(clip.id), 1) || rowBeside(rowsById.get(clip.id), -1);
    const hadFocus = rowsById.get(clip.id).elem.contains(document.activeElement);

    Backend.removeClip(clip.id)
        .then(function (newClips) {
            showShelf(newClips);
            if (hadFocus && nextRow) nextRow.elem.focus();
            Toast.show({
                key: "removed",
                type: "info",
                titleText: "Thrown away",
                messageText: shortTextOf(clip),
                action: { text: "Undo", onClick: function () { restoreClip(clip); } },
            });
        })
        .catch(showError);

};

const restoreClip = function (clip) {
    Backend.restoreClip(clip.id).then(showShelf).catch(showError);
};

const showError = function (error, titleText = "The shelf could not do it") {
    Toast.error(String(error), { titleText: titleText });
};

// *** KEYS:

// The row above (direction -1) or below (1) among the rows that are seen
const rowBeside = function (row, direction) {
    const rows = foundRows();
    return rows[rows.indexOf(row) + direction] || null;
};

const ROW_KEYS = {
    Enter: function (row) { useClip(row.clip); },
    " ": function (row) { useClip(row.clip); },
    p: function (row) { togglePin(row.clip); },
    P: function (row) { togglePin(row.clip); },
    Delete: function (row) { removeClip(row.clip); },
    Backspace: function (row) { removeClip(row.clip); },
    ArrowDown: function (row) { focusRow(rowBeside(row, 1)); },
    ArrowUp: function (row) {
        const rowAbove = rowBeside(row, -1);
        if (rowAbove) focusRow(rowAbove);
        else search.focus();
    },
};

const onRowKeyDown = function (row, event) {
    const action = ROW_KEYS[event.key];
    if (!action || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    action(row);
};

const focusRow = function (row) {
    if (!row) return;
    row.elem.focus();
    row.elem.scrollIntoView({ block: "nearest" });
};

const onSearchKeyDown = function (self, event) {
    if (event.key != "ArrowDown") return;
    event.preventDefault();
    focusRow(foundRows()[0]);
};

// Cmd + F (Ctrl + F): the search
// Escape: the shelf goes away (a search with a text clears it first: SearchInput, clearOnEscape)
const onPageKeyDown = function (self, event) {
    if (event.key == "Escape" && !event.defaultPrevented) {
        Backend.hideWindow().catch(showError);
        return;
    }
    const isCommandKey = event.metaKey || event.ctrlKey;
    if (!isCommandKey || event.key.toLowerCase() != "f") return;
    event.preventDefault();
    search.focus();
};

// *** TEXTS:

const mainTextOf = function (clip) {
    if (clip.kind == "link") return clip.text.replace(/^https?:\/\//, "").replace(/\/$/, "");
    if (clip.kind == "color") return clip.text.toUpperCase();
    return clip.text;
};

// "Link · 2 min", "3 lines · 22 h", "rgb(47, 111, 237) · now", "1440 × 900 · 12 min"
const infoTextOf = function (clip) {
    if (clip.secret) return kindDetailOf(clip);
    return [kindDetailOf(clip), ageText(clip.copiedAt)].join(" · ");
};

// A secret: "Key · gone in 8 min" (its text is not here: dots)
const kindDetailOf = function (clip) {
    if (clip.secret) return SECRET_NAMES[clip.secret] + " · gone in " + timeLeftText(clip);
    if (clip.kind == "link") return hostOf(clip.text);
    if (clip.kind == "color") return rgbTextOf(clip.text);
    if (clip.kind == "picture") return clip.width + " × " + clip.height;
    const lineCount = clip.text.split("\n").length;
    if (lineCount > 1) return countText(lineCount, "line");
    return countText(clip.text.length, "character");
};

const hostOf = function (url) {
    try {
        return new URL(url).host.replace(/^www\./, "");
    } catch (error) {
        return "Link";
    }
};

// "#2F6FED" -> "rgb(47, 111, 237)"
const rgbTextOf = function (hex) {
    const digits = hex.replace("#", "");
    const parts = [0, 2, 4].map(function (index) { return parseInt(digits.slice(index, index + 2), 16); });
    return "rgb(" + parts.join(", ") + ")";
};

// "now", "5 min", "3 h", "yesterday", "4 days"
const ageText = function (millis) {
    const age = Date.now() - millis;
    if (age < MINUTE) return "now";
    if (age < HOUR) return Math.floor(age / MINUTE) + " min";
    if (age < DAY) return Math.floor(age / HOUR) + " h";
    if (age < 2 * DAY) return "yesterday";
    return Math.floor(age / DAY) + " days";
};

// The ten minutes of a secret: "8 min", "1 min" (its last minute)
const timeLeftText = function (clip) {
    const left = Math.max(0, clip.expiresAt - Date.now());
    return Math.max(1, Math.ceil(left / MINUTE)) + " min";
};

// The message of a thing thrown away: one short line
const shortTextOf = function (clip) {
    const SHORT_LENGTH = 48;
    if (clip.secret) return SECRET_NAMES[clip.secret] + " (hidden)";
    const text = mainTextOf(clip).replace(/\s+/g, " ");
    return text.length > SHORT_LENGTH ? text.slice(0, SHORT_LENGTH - 1) + "…" : text;
};

// countText(1, "thing") -> "1 thing", countText(14, "thing") -> "14 things"
const countText = function (count, name) {
    return count.toLocaleString("en-US") + " " + name + (count == 1 ? "" : "s");
};

// *** THE CHECK OF THE PAGE (node _basic/tools/check.js): a picture of each verb, and what changed
const CHECK_WAIT = 300; // ms: the answer of the sample shelf has come

const textsOf = function (rows) {
    return rows.map(function (row) { return row.clip.text; }).join(" | ");
};

window.checkViews = {
    used: function () {
        const picture = clips.find(function (clip) { return clip.kind == "picture" && !clip.pinned; });
        useClip(picture);
        setTimeout(function () { console.log("the newest after the click: " + clips[0].text); }, CHECK_WAIT);
    },
    pinned: function () {
        const color = clips.find(function (clip) { return clip.kind == "color"; });
        togglePin(color);
        setTimeout(function () { console.log("pinned: " + textsOf(foundRows().filter(function (row) { return row.clip.pinned; }))); }, CHECK_WAIT);
    },
    search: function () {
        search.setValue("git");
        console.log("found: " + textsOf(foundRows()));
    },
    nothing: function () {
        search.setValue("zebra");
    },
    secretPin: function () {
        const secret = clips.find(function (clip) { return clip.secret; });
        togglePin(secret);
        Backend.setPinned(secret.id, true).then(
            function () { console.log("FAIL: the secret was pinned"); },
            function (error) { console.log("pinning the secret: " + error); },
        );
    },
    paused: function () {
        togglePause();
        setTimeout(function () { console.log("footer: " + lblFooter.elem.textContent); }, CHECK_WAIT);
    },
    removed: function () {
        const count = clips.length;
        removeClip(clips[1]);
        setTimeout(function () { console.log("things: " + count + " -> " + clips.length); }, CHECK_WAIT);
    },
};
