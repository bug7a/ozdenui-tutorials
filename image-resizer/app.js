/* Bismillah */

/*

app.js - Small Copies

THE PAGE OF THE APP: photos or a folder dropped on the window get small copies in a new folder beside them.
1. Where the copies go: three cards (an email, a web page, a big screen). The app chooses the size and the quality
   for each, and the panel under the cards tells why.
2. The drop area: drop photos or a folder, or choose them with the buttons (Cmd / Ctrl + O, Cmd / Ctrl + Shift + O).
3. The job (copies.js): every photo in a table with its size before and after; Stop (or Escape) stops it.
backend.js is the bridge to Rust (src-tauri/src/copies.rs); theme.js the light and the dark look.

Made with the Tauri template of OzdenUI: https://bug7a.github.io/ozdenui-tauri-template/
Started Date: December 2026

*/

"use strict";

// *** VARIABLES:

// THE TWO LOOKS. The window follows the system, or the theme chosen with the button at the top right (theme.js); when
// the look changes, the page is drawn again from its start, so a color is asked once, here.
const IS_DARK = Backend.isDark();
// The window opens in it, before the page is drawn: the same two colors are in src-tauri/src/theme.rs
const PAGE_COLOR = IS_DARK ? "#1A1A19" : "#F4F5F2";
const CARD_COLOR = IS_DARK ? "#242423" : "white";
const LINE_COLOR = IS_DARK ? White(0.1) : Black(0.08);
const TEXT_COLOR = IS_DARK ? White(0.92) : "#1F1F1F";
const MUTED_TEXT_COLOR = IS_DARK ? White(0.6) : Black(0.55);
const ACCENT_COLOR = IS_DARK ? "#7AA5F7" : "#2F6FED";
const ACCENT_SOFT_COLOR = IS_DARK ? "rgba(122, 165, 247, 0.14)" : "rgba(47, 111, 237, 0.07)";
const GOOD_COLOR = IS_DARK ? "#7DCB8F" : "#2E7D4F";
const BAD_COLOR = IS_DARK ? "#F08A7E" : "#C0392B";
const STYLE_NAME = IS_DARK ? "dark" : "light"; // the style package of the components
const BUTTON_STYLE_NAME = IS_DARK ? "ozdenDark" : "ozden"; // the one of SmartButton: with a line at the bottom
const MAIN_TONE = IS_DARK ? "blueDark" : "blue";
const STOP_TONE = IS_DARK ? "orangeDark" : "orange";

const SPACE = 20;
const GAP = 12;
const TOP_BAR_HEIGHT = 60;
const CARD_HEIGHT = 66;
const CARD_ICON_SIZE = 34;
const CARD_MOTION = "0.2s";
const ROW_HEIGHT = 56;
const THUMB_SIZE = 44;
const TABLE_TITLE_HEIGHT = 44;
const TABLE_INFO_HEIGHT = 52;
const MIN_NAME_WIDTH = 160;
const SIZE_UNIT = 1000; // WHY 1000: the sizes of Finder (1 KB = 1000 bytes)
const SIZE_NAMES = ["bytes", "KB", "MB", "GB", "TB"];
const TARGET_KEY = "small-copies-target"; // the last card chosen (localStorage)

// THE TARGETS: the person says only where the copies go; the size and the quality are chosen here, with the reason.
// maxWidth x maxHeight: a copy fits in it with the shape of its photo (copies.rs: fit). quality: of the JPEG, 1 - 100.
const TARGETS = [
    {
        key: "email", title: "An email", detail: "1600 px · quality 75",
        folderName: "small for email", maxWidth: 1600, maxHeight: 1600, quality: 75,
        why: "1600 px on the long side fills a phone or a laptop screen when the photo is opened there, and stays sharp. " +
            "Quality 75 looks the same to the eye and keeps a 12 MP photo at about 150 to 300 KB, so about 50 photos fit in " +
            "one email under the 25 MB limit of Gmail and Outlook.",
    },
    {
        key: "web", title: "A web page", detail: "1920 px · quality 70",
        folderName: "small for the web", maxWidth: 1920, maxHeight: 1920, quality: 70,
        why: "1920 px is wide enough for a photo across a big monitor, or in the column of an article on a sharp (Retina) " +
            "screen. Quality 70 lets the page load fast; on a screen the difference can not be seen, and a web page is " +
            "public, so leaving out the place where a photo was taken matters most here.",
    },
    {
        key: "screen", title: "A big screen", detail: "3840 × 2160 · quality 90",
        folderName: "for a big screen", maxWidth: 3840, maxHeight: 2160, quality: 90,
        why: "A 4K TV or projector is 3840 × 2160 pixels: each copy fills it pixel for pixel, and a portrait photo is 2160 px " +
            "high, the height of the screen. Quality 90, as the small faults that a phone hides show on a big screen.",
    },
];
const FOR_ALL_TEXT = "For all three: a photo is never made bigger, it is turned as the camera held it and keeps its colors. " +
    "A new copy leaves out the place (GPS) and the camera details. A photo that is already small enough is copied as it is.";

// THE TABLE: SmartTable makes only the rows that are seen, so a folder of thousands of photos is shown at once
const COLUMN = { thumb: 0, name: 1, before: 2, after: 3, pixels: 4, result: 5 };
const COLUMNS = [ // the name takes the width that is left (fitColumns)
    { name: "", dataTitle: "thumb", dataType: "string", width: 64, sortable: 0 },
    { name: "Photo", dataTitle: "name", dataType: "string", width: MIN_NAME_WIDTH, sortable: 1 },
    { name: "Before", dataTitle: "before", dataType: "integer", width: 92, sortable: 1 },
    { name: "After", dataTitle: "after", dataType: "integer", width: 92, sortable: 1 },
    { name: "Pixels", dataTitle: "pixels", dataType: "string", width: 206, sortable: 0 },
    { name: "Result", dataTitle: "result", dataType: "string", width: 144, sortable: 1 },
];
const TABLE_STYLE = { width: "100%", height: "100%" };

// The icons (24 x 24)
const ICON_COLOR = "#1F1F1F";
const svgIcon = function (attributes, body) {
    return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"' + attributes + ">" + body + "<\/svg>");
};
const lineIcon = function (paths, color = ICON_COLOR) {
    return svgIcon(' fill="none" stroke="' + color + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"', paths);
};
const ICON_PATHS = {
    email: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.9 5.8 3.9 9s-1.3 6.2-3.9 9c-2.6-2.8-3.9-5.8-3.9-9S9.4 5.8 12 3z"/>',
    screen: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    photos: '<rect x="3" y="5" width="15" height="13" rx="2"/><path d="M6 3h13a2 2 0 0 1 2 2v11"/><circle cx="8" cy="9.5" r="1.6"/><path d="M3 16l4.5-4 3.5 3 2.5-2 4.5 4"/>',
    folder: '<path d="M3 18.5V6.5A1.5 1.5 0 0 1 4.5 5h4.2l2 2.2h8.8A1.5 1.5 0 0 1 21 8.7v9.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="1.5"/>',
    show: '<path d="M3 18.5V6.5A1.5 1.5 0 0 1 4.5 5h4.2l2 2.2h8.8A1.5 1.5 0 0 1 21 8.7v9.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/><path d="M12 11v5M9.5 13.5L12 16l2.5-2.5"/>',
    again: '<path d="M12 5v14M5 12h14"/>',
    drop: '<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><path d="M4 15v3.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V15"/>',
    waiting: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="10" r="1.6"/><path d="M3 17l5-4.5 4 3.5 3-2.5 6 5"/>',
    failed: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.3v.2"/>',
};
const ICONS = {}; // the button icons (dark lines: SmartButton turns them on a dark page) and the light-dark ones
Object.keys(ICON_PATHS).forEach(function (name) {
    ICONS[name] = lineIcon(ICON_PATHS[name]);
});
const pageIcon = function (name, color) {
    return lineIcon(ICON_PATHS[name], color);
};

let chosenTarget = null; // one of TARGETS
let cards = []; // { target, box }
let lblWhy, lblForAll, dropView, jobView, dropOverlay, lblOverlay, table;
let lblJobTitle, lblJobLine, lblJobFolder, lblCompareHint, barFill, btnStop, btnShow, btnAgain;

// *** START:

const start = function () {

    page.color = PAGE_COLOR;
    Toast.setOptions({ theme: STYLE_NAME, offsetTop: TOP_BAR_HEIGHT + SPACE });
    addPageCss();

    const keptKey = basic.storage.loadOr(TARGET_KEY, TARGETS[0].key);
    chosenTarget = TARGETS.find(function (target) { return target.key == keptKey; }) || TARGETS[0];

    createTopBar();
    createContent();

    chooseTarget(chosenTarget, 0);
    window.addEventListener("keydown", onKeyDown);
    page.onResize(fitColumns);
    Backend.onDrop(onDrop);
    Copies.listen();
    Theme.listen();
    Copies.restore(Theme.takeKeptJob());

};

// The hover and the press of the cards: one CSS rule for the page
const addPageCss = function () {
    basic.addCss("small-copies-cards", [
        ".sc-card { transition: transform " + CARD_MOTION + ", border-color " + CARD_MOTION + ", background-color " + CARD_MOTION + ", box-shadow " + CARD_MOTION + "; }",
        ".sc-card:hover { transform: translateY(-1px); border-color: " + ACCENT_COLOR + " !important; box-shadow: 0 4px 14px " + Black(IS_DARK ? 0.3 : 0.07) + "; }",
        ".sc-card:active { transform: scale(0.985); }",
        ".sc-card:focus-visible { outline: 2px solid " + ACCENT_COLOR + "; outline-offset: 2px; }",
        ".sc-card[aria-disabled='true'] { opacity: 0.55; pointer-events: none !important; }",
        ".sc-drop { transition: border-color " + CARD_MOTION + ", background-color " + CARD_MOTION + "; }",
        "@media (prefers-reduced-motion: reduce) { .sc-card, .sc-drop { transition: none; } .sc-card:hover, .sc-card:active { transform: none; } }",
    ].join("\n"));
};

// *** VIEW:

const createTopBar = function () {

    // BOX: Top bar
    startBox(0, 0, "100%", TOP_BAR_HEIGHT, { color: CARD_COLOR, css: { borderBottom: "1px solid " + LINE_COLOR } });

        HGroup({ width: "100%", height: "100%", align: "left center", gap: GAP, padding: [SPACE, 0], clipContent: 0 });

            Icon({ width: 28, height: 28 });
            that.load(pageIcon("photos", ACCENT_COLOR));

            Label({ text: "Small Copies", fontSize: 18, bold: 1, textColor: TEXT_COLOR });
            that.shrink = 0;
            Label({ text: "Your photos are only read, never changed. The copies go into a new folder beside them.", fontSize: 13, textColor: MUTED_TEXT_COLOR, ellipsis: 1, css: { minWidth: "0px" } });
            that.shrink = 1;

            // BOX: The free room (pushes the theme button to the right)
            Box({ width: 1, height: 1, color: "transparent", grow: 1 });

            Theme.createButton();

        endGroup();

    endBox();

};

const createContent = function () {

    // GROUP: Everything under the top bar
    VGroup({ left: 0, top: TOP_BAR_HEIGHT, width: "100%", height: "calc(100% - " + TOP_BAR_HEIGHT + "px)", align: "left top", gap: GAP, padding: [SPACE, 16, SPACE, SPACE], position: "absolute", clipContent: 0 });

        Label({ text: "Where do the copies go?", fontSize: 14, bold: 1, textColor: MUTED_TEXT_COLOR });

        createCards();
        createWhyPanel();

        // BOX: The drop area, or the job: the room that is left
        startBox({ width: "100%", height: 100, color: "transparent", grow: 1, position: "relative", clipContent: 0, css: { minHeight: "0px" } });
            createDropView();
            createJobView();
            createDropOverlay();
        endBox();

    endGroup();

};

// THE CARDS: a choice of one (role "radiogroup"): a click, Enter or Space chooses, the arrow keys move
const createCards = function () {

    // GROUP: The three cards
    const row = HGroup({ width: "100%", height: CARD_HEIGHT, gap: GAP, align: "left center", clipContent: 0, role: "radiogroup", aria: { label: "Where the copies go" } });

        cards = TARGETS.map(function (target) {

            // GROUP: A card: its icon and two lines
            const box = HGroup({ width: 1, height: "100%", grow: 1, align: "left center", gap: 14, padding: [16, 0], color: CARD_COLOR, round: 12, border: 1, borderColor: LINE_COLOR, cursor: "pointer", role: "radio", tabIndex: -1, clipContent: 0 });
            box.elem.classList.add("sc-card");
            box.elem.setAttribute("aria-label", target.title + ": " + target.detail);

                box.icon = Icon({ width: CARD_ICON_SIZE, height: CARD_ICON_SIZE });
                box.icon.shrink = 0;

                VGroup({ hug: 1, align: "left center", gap: 2, css: { minWidth: "0px" } });
                    Label({ text: target.title, fontSize: 16, bold: 1, textColor: TEXT_COLOR, ellipsis: 1 });
                    Label({ text: target.detail, fontSize: 13, textColor: MUTED_TEXT_COLOR, ellipsis: 1 });
                endGroup();

            endGroup();

            box.on("click", function () { chooseTarget(target, 1); });
            box.elem.addEventListener("keydown", function (event) { onCardKey(event, target); });
            return { target: target, box: box };

        });

    endGroup();
    return row;

};

const createWhyPanel = function () {
    // GROUP: Why these numbers
    VGroup({ width: "100%", height: "auto", align: "left top", gap: 6, padding: [16, 12], color: ACCENT_SOFT_COLOR, round: 12 });
        lblWhy = Label({ width: "100%", fontSize: 14, textColor: TEXT_COLOR, css: { whiteSpace: "normal", lineHeight: "1.45" } });
        // WHY hidden in the job: the table needs the room, and the reason of the chosen card stays
        lblForAll = Label({ width: "100%", text: FOR_ALL_TEXT, fontSize: 13, textColor: MUTED_TEXT_COLOR, css: { whiteSpace: "normal", lineHeight: "1.45" } });
    endGroup();
};

const createDropView = function () {

    // GROUP: The drop area
    dropView = VGroup({ left: 0, top: 0, width: "100%", height: "100%", align: "center", gap: 14, padding: SPACE, color: CARD_COLOR, round: 16, position: "absolute", css: { border: "2px dashed " + (IS_DARK ? White(0.18) : Black(0.15)) } });
    dropView.elem.classList.add("sc-drop");

        Icon({ width: 56, height: 56 });
        that.load(pageIcon("drop", ACCENT_COLOR));

        Label({ text: "Drop photos or a whole folder here", fontSize: 22, bold: 1, textColor: TEXT_COLOR });
        dropView.lblHint = Label({ fontSize: 14, textColor: MUTED_TEXT_COLOR, textAlign: "center", width: "100%", css: { whiteSpace: "normal", maxWidth: "560px" } });

        HGroup({ hug: 1, gap: GAP, clipContent: 0, css: { marginTop: "6px" } });
            SmartButton({ labelText: "Choose photos...", iconFile: ICONS.photos, styleName: BUTTON_STYLE_NAME, onClick: choosePhotos });
            SmartButton({ labelText: "Choose a folder...", iconFile: ICONS.folder, styleName: BUTTON_STYLE_NAME, onClick: chooseFolder });
        endGroup();

        Label({ text: "JPEG, PNG, WebP, HEIC, TIFF and BMP. Folders inside are copied too.", fontSize: 12, textColor: MUTED_TEXT_COLOR });

    endGroup();

};

const createJobView = function () {

    // GROUP: The job: its state, its buttons and the table of the photos
    jobView = VGroup({ left: 0, top: 0, width: "100%", height: "100%", align: "left top", gap: 10, position: "absolute", clipContent: 0 });

        // GROUP: The state and the buttons
        HGroup({ width: "100%", height: "auto", align: "left center", gap: GAP, clipContent: 0 });

            lblJobTitle = Label({ fontSize: 17, bold: 1, textColor: TEXT_COLOR, ellipsis: 1, width: 1, grow: 1, css: { minWidth: "0px" } });

            btnStop = SmartButton({ labelText: "Stop", iconFile: ICONS.stop, styleName: BUTTON_STYLE_NAME, tone: STOP_TONE, onClick: Copies.stop });
            btnShow = SmartButton({ labelText: folderAppName(), iconFile: ICONS.show, styleName: BUTTON_STYLE_NAME, tone: MAIN_TONE, onClick: Copies.showFolder });
            btnAgain = SmartButton({ labelText: "New copies", iconFile: ICONS.again, styleName: BUTTON_STYLE_NAME, onClick: showDropView });
            [btnStop, btnShow, btnAgain].forEach(function (button) { button.shrink = 0; });

        endGroup();

        // BOX: The bar of the progress
        startBox({ width: "100%", height: 6, color: IS_DARK ? White(0.1) : Black(0.07), round: 3 });
            barFill = Box(0, 0, "0%", "100%", { color: ACCENT_COLOR, round: 3 });
            barFill.setMotion("width 0.25s");
        endBox();

        // GROUP: The sizes before and after, and the new folder
        VGroup({ width: "100%", height: "auto", align: "left top", gap: 3 });
            lblJobLine = Label({ fontSize: 14, textColor: TEXT_COLOR, ellipsis: 1, width: "100%" });
            HGroup({ width: "100%", height: "auto", align: "left center", gap: GAP });
                lblJobFolder = Label({ fontSize: 13, textColor: MUTED_TEXT_COLOR, ellipsis: 1, width: 1, grow: 1, selectable: 1, css: { minWidth: "0px" } });
                lblCompareHint = Label({ text: "Click a photo to compare it with yours", fontSize: 13, bold: 1, textColor: ACCENT_COLOR });
                lblCompareHint.shrink = 0;
                lblCompareHint.visible = 0;
            endGroup();
        endGroup();

        // BOX: The place of the table
        startBox({ width: "100%", height: 100, grow: 1, color: "transparent", css: { minHeight: "0px" } });
            table = SmartTable({
                left: 0,
                top: 0,
                titleDataList: COLUMNS,
                itemDataList: [],
                fitLineCount: 1,
                itemHeight: ROW_HEIGHT,
                titleHeight: TABLE_TITLE_HEIGHT,
                infoHeight: TABLE_INFO_HEIGHT,
                sortByTitleIndex: -1, // WHY -1: the order of the folder until a title is clicked
                searchTitleIndex: COLUMN.name, // the filter looks at the names
                showSearchTitleSelect: 0,
                wheelScroll: 1,
                canSelect: 1, // a click (or ↑ ↓ and Enter) on a finished photo opens the compare view
                onSelect: onRowSelect,
                noDataFoundAlert: "Looking for photos...",
                createCellView: createCellView,
                updateCellView: updateCellView,
                styleName: STYLE_NAME,
                style: TABLE_STYLE,
            });
        endBox();

    endGroup();

    jobView.visible = 0;
    fitColumns();

};

// While files are dragged over the window: what a drop will do
const createDropOverlay = function () {
    dropOverlay = VGroup({ left: 0, top: 0, width: "100%", height: "100%", align: "center", gap: 10, color: IS_DARK ? "#1F2430" : "#EEF3FD", round: 16, position: "absolute", zIndex: 10, css: { border: "2px solid " + ACCENT_COLOR } });
        Icon({ width: 56, height: 56 });
        that.load(pageIcon("drop", ACCENT_COLOR));
        lblOverlay = Label({ fontSize: 22, bold: 1, textColor: TEXT_COLOR });
    endGroup();
    dropOverlay.visible = 0;
};

// "Show in Finder" on a Mac, "Show in Explorer" on Windows
const folderAppName = function () {
    const system = navigator.userAgent;
    if (system.includes("Windows")) return "Show in Explorer";
    if (system.includes("Mac")) return "Show in Finder";
    return "Show the folder";
};

// The cells that are not only a text (once for every cell, when it is made)
const createCellView = function (cell, columnIndex) {
    if (columnIndex == COLUMN.thumb) {
        cell.label.visible = 0;
        // ICON: The copy, small
        cell.thumb = Icon({ width: THUMB_SIZE, height: THUMB_SIZE, round: 8, imageFit: "cover" });
        cell.add(cell.thumb);
    }
    // WHY css: a group gets its align when it is made; the numbers stand at the right
    if (columnIndex == COLUMN.before || columnIndex == COLUMN.after) cell.css = { justifyContent: "flex-end" };
    return cell;
};

// A cell shows the value of another row (SmartTable fills only the rows that are seen)
const updateCellView = function (cell, columnIndex, value) {
    const row = cell.containerBox.itemData;
    if (columnIndex == COLUMN.thumb) {
        const picture = value || (row.state == "failed" ? Copies.FAILED_THUMB : Copies.WAITING_THUMB);
        if (cell.thumbFile != picture) {
            cell.thumbFile = picture;
            cell.thumb.load(picture);
        }
        return;
    }
    if (columnIndex == COLUMN.before) cell.label.plainText = formatSize(value);
    if (columnIndex == COLUMN.after) cell.label.plainText = value < 0 ? "–" : formatSize(value);
    if (columnIndex == COLUMN.result) {
        cell.label.textColor = Copies.resultColorOf(row);
        cell.label.elem.style.fontWeight = row.state == "made" ? "bold" : "";
    }
};

// The name takes the width that is left (the columns of SmartTable have fixed widths)
const fitColumns = function () {
    const otherWidths = COLUMNS.reduce(function (sum, column, index) {
        return (index == COLUMN.name) ? sum : sum + column.width;
    }, 0);
    table.setTitleCellWidth(COLUMN.name, Math.max(MIN_NAME_WIDTH, table.width - otherWidths - table.getVerticalScrollWidth()));
};

// A finished photo: the compare view (compare.js). A row that waits, or that failed, has no copy to compare.
const onRowSelect = function (self, row) {
    if (Compare.canOpen(row)) Compare.open(row);
};

// *** THE TARGET:

const chooseTarget = function (target, isByHand) {
    if (Copies.isRunning() && isByHand) return;
    chosenTarget = target;
    basic.storage.save(TARGET_KEY, target.key);
    cards.forEach(function (card) {
        const isChosen = card.target == target;
        card.box.color = isChosen ? ACCENT_SOFT_COLOR : CARD_COLOR;
        card.box.borderColor = isChosen ? ACCENT_COLOR : LINE_COLOR;
        card.box.css = { boxShadow: isChosen ? "inset 0 0 0 1px " + ACCENT_COLOR : "none" };
        card.box.elem.setAttribute("aria-checked", isChosen ? "true" : "false");
        card.box.elem.tabIndex = isChosen ? 0 : -1;
        card.box.icon.load(pageIcon(card.target.key, isChosen ? ACCENT_COLOR : MUTED_TEXT_COLOR));
    });
    lblWhy.text = "<b>Why " + basic.escapeHtml(target.detail) + ":</b> " + basic.escapeHtml(target.why);
    dropView.lblHint.plainText = "Small copies for " + target.title.toLowerCase() + " go into a new folder beside yours: “Holiday” gets “Holiday (" + target.folderName + ")”. Your photos are only read.";
    lblOverlay.plainText = "Drop to make copies for " + target.title.toLowerCase();
};

// The arrow keys move the choice, Enter and Space choose (the cards are radio buttons)
const onCardKey = function (event, target) {
    const index = TARGETS.indexOf(target);
    const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key == "Enter" || event.key == " ") {
        event.preventDefault();
        chooseTarget(target, 1);
        return;
    }
    if (!moves[event.key]) return;
    event.preventDefault();
    const next = TARGETS[(index + moves[event.key] + TARGETS.length) % TARGETS.length];
    chooseTarget(next, 1);
    cards[TARGETS.indexOf(next)].box.elem.focus();
};

const setCardsEnabled = function (isEnabled) {
    cards.forEach(function (card) {
        card.box.elem.setAttribute("aria-disabled", isEnabled ? "false" : "true");
    });
};

// *** THE VIEWS:

const showDropView = function () {
    if (Copies.isRunning()) return;
    Copies.forget();
    jobView.visible = 0;
    dropView.visible = 1;
    lblForAll.visible = 1;
};

const showJobView = function () {
    dropView.visible = 0;
    jobView.visible = 1;
    lblForAll.visible = 0;
    fitColumns();
};

// *** DROPPED AND CHOSEN PHOTOS:

const onDrop = function (drop) {
    if (drop.type == "enter" || drop.type == "over") {
        lblOverlay.plainText = Copies.isRunning() ? "Wait: copies are being made" : "Drop to make copies for " + chosenTarget.title.toLowerCase();
        dropOverlay.visible = 1;
        return;
    }
    dropOverlay.visible = 0;
    if (drop.type == "drop" && drop.paths.length) startCopies(drop.paths);
};

const startCopies = function (paths) {
    if (Copies.isRunning()) {
        Toast.show({ type: "warning", titleText: "Copies are being made", messageText: "Wait for them, or press Stop, then drop the new photos." });
        return;
    }
    Copies.start(paths, chosenTarget);
};

const choosePhotos = function () {
    if (Copies.isRunning()) return;
    Backend.choosePhotos().then(function (paths) { if (paths) startCopies(paths); }).catch(showError);
};

const chooseFolder = function () {
    if (Copies.isRunning()) return;
    Backend.chooseFolder().then(function (paths) { if (paths) startCopies(paths); }).catch(showError);
};

const showError = function (error, titleText = "Something went wrong") {
    Toast.error(String(error), { titleText: titleText });
};

// Cmd + O (Ctrl + O): choose photos, with Shift: a folder. Escape: stop.
const onKeyDown = function (event) {
    if (event.key == "Escape" && Copies.isRunning()) {
        Copies.stop();
        return;
    }
    const isCommandKey = event.metaKey || event.ctrlKey;
    if (!isCommandKey || event.key.toLowerCase() != "o") return;
    event.preventDefault();
    if (event.shiftKey) chooseFolder();
    else choosePhotos();
};

// The pictures of node _basic/tools/check.js: the job with the sample photos (backend.js), and the drag over the window
window.checkViews = {
    job: function () { startCopies(Backend.SAMPLE_DROP); },
    compare: function () {
        startCopies(Backend.SAMPLE_DROP);
        setTimeout(function () { Compare.open(Copies.rows[2]); }, 2500);
    },
    closeUp: function () {
        startCopies(Backend.SAMPLE_DROP);
        setTimeout(function () { Compare.open(Copies.rows[0]); }, 2500);
        // (a timer of 3 s or more never comes in the check)
        setTimeout(function () { Compare.setSplit(0.4); Compare.setCloseUp(1); }, 2900);
    },
    web: function () { chooseTarget(TARGETS[1], 1); startCopies(Backend.SAMPLE_DROP); },
    dragging: function () { onDrop({ type: "enter", paths: [] }); },
};

// *** TEXTS:

// 1243500 -> "1.2 MB"
const formatSize = function (bytes) {
    let size = bytes;
    let unit = 0;
    while (size >= SIZE_UNIT && unit < SIZE_NAMES.length - 1) {
        size = size / SIZE_UNIT;
        unit++;
    }
    if (unit == 0) return countText(bytes, "byte");
    return size.toFixed(size < 10 ? 1 : 0) + " " + SIZE_NAMES[unit];
};

const formatMillis = function (millis) {
    if (millis < 1000) return Math.round(millis) + " ms";
    if (millis < 60000) return (millis / 1000).toFixed(1) + " s";
    return Math.floor(millis / 60000) + " min " + Math.round((millis % 60000) / 1000) + " s";
};

// 100000 -> "100,000"
const formatNumber = function (number) {
    return number.toLocaleString("en-US");
};

// countText(1, "photo") -> "1 photo", countText(3000, "photo") -> "3,000 photos"
const countText = function (count, name) {
    return formatNumber(count) + " " + name + (count == 1 ? "" : "s");
};
