/* Bismillah */

/*

compare.js - Small Copies

THE COMPARE VIEW: a finished photo of the table, and its small copy, in the same place, one over the other. The line
between them shows yours at its left and the copy at its right: drag it (anywhere on the picture), or move it with
← → (Shift: a bigger step), Home and End. "Close up" (or a double click) shows it larger: each pixel of the screen is a
pixel of the photo as Rust sent it (twice the size of the copy at most), so an email copy is seen at 200%, as in the
blind test; scroll to move around. ↑ ↓ (or the buttons) go to the photo before or after it, Escape closes the view.

The pictures (backend.js, Backend.comparePicture): "copy" is the file of the copy itself, "original" is your photo made
twice the size of the copy at most, as a PNG (copies.rs: compare_picture), so nothing of its own is lost. Both are
drawn in the same box, the same size: the browser makes the copy as big as the photo, as a viewer does.

Made with the Tauri template of OzdenUI: https://bug7a.github.io/ozdenui-tauri-template/
Started Date: December 2026

*/

"use strict";

const Compare = {};

Compare.BAR_HEIGHT = 64;
Compare.HINT_HEIGHT = 40;
Compare.HANDLE_SIZE = 40;
Compare.LINE_WIDTH = 2;
Compare.STEP = 0.02; // the line moves 2% with an arrow key
Compare.BIG_STEP = 0.1; // with Shift
Compare.STAGE_COLOR = IS_DARK ? "#111110" : "#E6E7E3";
Compare.TAG_COLOR = "rgba(0, 0, 0, 0.62)";
Compare.ICONS = {
    close: lineIcon('<path d="M6 6l12 12M18 6L6 18"/>'),
    before: lineIcon('<path d="M18 15l-6-6-6 6"/>'),
    after: lineIcon('<path d="M6 9l6 6 6-6"/>'),
    closeUp: lineIcon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20M10.5 7.5v6M7.5 10.5h6"/>'),
    fit: lineIcon('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    handle: svgIcon(' fill="none" stroke="#1F1F1F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"', '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>'),
};

Compare.row = null; // the row of the table that is shown
Compare.request = 0; // WHY: the pictures of a photo that was left before they came are not shown
Compare.addresses = []; // the addresses of the pictures shown (blob: in the app: given back at the end)
Compare.split = 0.5; // the place of the line: 0 (all the copy) to 1 (all yours)
Compare.isCloseUp = 0;
Compare.isDragging = false;
Compare.size = { width: 0, height: 0 }; // the pixels of the photo as Rust sent it
Compare.opener = null; // the element that had the focus: it gets it back
Compare.isHandleFocusWaiting = false; // the line gets the keyboard when the pictures of the opened view come

Compare.isOpen = function () {
    return Boolean(Compare.layer) && Compare.layer.visible == 1;
};

Compare.canOpen = function (row) {
    return Boolean(row) && (row.state == "made" || row.state == "kept");
};

// *** VIEW: made once, the first time it is opened; opened again, it is shown

Compare.create = function () {

    // BOX: The layer over the whole window
    // WHY no createIn: it puts the container back when its function ends, and the objects below go into this box.
    // Compare.create runs at a click, after start(): the page is the container then.
    Compare.layer = startBox(0, 0, "100%", "100%", { color: PAGE_COLOR, zIndex: 100, role: "dialog", aria: { modal: "true", label: "Compare a photo with its copy" } });

        // GROUP: The top bar: what is shown, and the buttons
        HGroup({ left: 0, top: 0, width: "100%", height: Compare.BAR_HEIGHT, align: "left center", gap: GAP, padding: [SPACE, 0], color: CARD_COLOR, clipContent: 0, css: { borderBottom: "1px solid " + LINE_COLOR } });

            VGroup({ width: 1, height: "auto", grow: 1, align: "left center", gap: 2, css: { minWidth: "0px" } });
                Compare.lblName = Label({ fontSize: 16, bold: 1, textColor: TEXT_COLOR, ellipsis: 1, width: "100%" });
                Compare.lblSizes = Label({ fontSize: 13, textColor: MUTED_TEXT_COLOR, ellipsis: 1, width: "100%" });
            endGroup();

            Compare.btnBefore = SmartButton({ labelText: "", ariaLabel: "The photo before (↑)", iconFile: Compare.ICONS.before, styleName: BUTTON_STYLE_NAME, onClick: function () { Compare.step(-1); } });
            Compare.btnAfter = SmartButton({ labelText: "", ariaLabel: "The photo after (↓)", iconFile: Compare.ICONS.after, styleName: BUTTON_STYLE_NAME, onClick: function () { Compare.step(1); } });
            Compare.btnZoom = SmartButton({ labelText: "Close up", iconFile: Compare.ICONS.closeUp, styleName: BUTTON_STYLE_NAME, onClick: function () { Compare.setCloseUp(!Compare.isCloseUp); } });
            Compare.btnClose = SmartButton({ labelText: "Close", iconFile: Compare.ICONS.close, styleName: BUTTON_STYLE_NAME, onClick: Compare.close });
            [Compare.btnBefore, Compare.btnAfter, Compare.btnZoom, Compare.btnClose].forEach(function (button) { button.shrink = 0; });
            Compare.btnBefore.elem.title = "The photo before (↑)";
            Compare.btnAfter.elem.title = "The photo after (↓)";

        endGroup();

        // BOX: The stage: the picture, and over it the names of the two sides
        Compare.stage = startBox(0, Compare.BAR_HEIGHT, "100%", "calc(100% - " + (Compare.BAR_HEIGHT + Compare.HINT_HEIGHT) + "px)", { color: Compare.STAGE_COLOR });

            // BOX: What scrolls in a close up
            Compare.viewport = startBox(0, 0, "100%", "100%", { color: "transparent", cursor: "ew-resize" });
            Compare.viewport.elem.style.overflow = "hidden";
            // WHY: basic.css gives every box pointer-events: none, so a mouse went through it to nothing: no drag, no
            // double click, no wheel. The pictures and the line in it stay "none", so the mouse finds this box.
            Compare.viewport.elem.style.pointerEvents = "auto";

                // BOX: The picture: the copy, and yours over it, cut at the line
                Compare.frame = startBox(0, 0, 100, 100, { color: "transparent" });
                    Compare.imgCopy = Icon(0, 0, "100%", "100%");
                    Compare.imgOriginal = Icon(0, 0, "100%", "100%");
                    [Compare.imgCopy, Compare.imgOriginal].forEach(function (picture) {
                        picture.elem.draggable = false;
                        picture.elem.alt = "";
                    });
                    Compare.line = Box(0, 0, Compare.LINE_WIDTH, "100%", { color: "white", css: { boxShadow: "0 0 0 1px " + Black(0.35) } });
                    // BOX: The handle of the line: a slider for the keyboard and a screen reader
                    Compare.handle = startBox(0, 0, Compare.HANDLE_SIZE, Compare.HANDLE_SIZE, { color: "white", round: Compare.HANDLE_SIZE / 2, role: "slider", tabIndex: 0, cursor: "ew-resize", css: { boxShadow: "0 2px 10px " + Black(0.35) } });
                        Icon(8, 8, 24, 24);
                        that.load(Compare.ICONS.handle);
                    endBox();
                    // WHY auto: a press on the handle starts a drag too (it goes up to the viewport), and gives it the keyboard
                    Compare.handle.elem.style.pointerEvents = "auto";
                    Compare.handle.elem.setAttribute("aria-label", "The line between yours and the copy");
                    Compare.handle.elem.setAttribute("aria-valuemin", "0");
                    Compare.handle.elem.setAttribute("aria-valuemax", "100");
                endBox();

            endBox();

            Compare.tagYours = Compare.createTag("Yours", { left: 14, top: 14 });
            Compare.tagCopy = Compare.createTag("Small copy", { right: 14, top: 14 });
            Compare.lblWait = Label({ left: 0, top: 0, width: "100%", height: "100%", text: "", fontSize: 15, textColor: MUTED_TEXT_COLOR, textAlign: "center", css: { display: "flex", alignItems: "center", justifyContent: "center" } });

        endBox();

        // GROUP: How to use it
        HGroup({ left: 0, bottom: 0, width: "100%", height: Compare.HINT_HEIGHT, align: "center", gap: GAP, color: CARD_COLOR, position: "absolute", css: { borderTop: "1px solid " + LINE_COLOR } });
            Label({ text: "Drag the line, or move it with ← →  ·  Double click or Close up to look closer  ·  ↑ ↓ the photo before or after  ·  Esc closes", fontSize: 13, textColor: MUTED_TEXT_COLOR, ellipsis: 1 });
        endGroup();

    endBox();
    Compare.layer.visible = 0;

    Compare.viewport.elem.addEventListener("pointerdown", Compare.onPointerDown);
    Compare.viewport.elem.addEventListener("pointermove", Compare.onPointerMove);
    Compare.viewport.elem.addEventListener("pointerup", Compare.onPointerUp);
    Compare.viewport.elem.addEventListener("pointercancel", Compare.onPointerUp);
    Compare.viewport.elem.addEventListener("dblclick", Compare.onDoubleClick);
    Compare.viewport.elem.addEventListener("scroll", Compare.placeHandle);
    // WHY the window, before the page (capture): after a click on a button the keyboard is not in the view (a Mac
    // does not give a button the focus on a click), and Escape and the arrows must still work there
    window.addEventListener("keydown", Compare.onKey, true);
    // WHY: the keyboard stays in the view while it is open (a dialog), as Tab would go to the table under it
    Compare.layer.elem.addEventListener("focusout", function (event) {
        if (Compare.isOpen() && event.relatedTarget && !Compare.layer.elem.contains(event.relatedTarget)) Compare.layer.elem.focus({ preventScroll: true });
    });
    page.onResize(function () {
        if (Compare.isOpen()) Compare.layout(0);
    });

};

// A name over a corner of the stage
Compare.createTag = function (text, place) {
    const tag = Label(Object.assign({ text: text, fontSize: 13, bold: 1, textColor: "white", color: Compare.TAG_COLOR, padding: [10, 5], round: 14, zIndex: 2 }, place));
    tag.elem.style.pointerEvents = "none";
    return tag;
};

// *** OPEN AND CLOSE:

Compare.open = function (row) {
    if (!Compare.layer) Compare.create();
    if (!Compare.isOpen()) {
        Compare.opener = document.activeElement;
        Compare.layer.visible = 1;
        Compare.split = 0.5;
    }
    // WHY the layer first: the line is hidden until the pictures come, and a hidden object can not take the keyboard
    Compare.layer.elem.tabIndex = -1;
    Compare.layer.elem.focus({ preventScroll: true });
    Compare.isHandleFocusWaiting = true;
    Compare.show(row);
};

Compare.close = function () {
    if (!Compare.isOpen()) return;
    Compare.request++;
    Compare.layer.visible = 0;
    Compare.forgetPictures();
    Compare.row = null;
    if (Compare.opener && Compare.opener.focus) Compare.opener.focus();
};

Compare.forgetPictures = function () {
    Compare.addresses.forEach(Backend.forgetPicture);
    Compare.addresses = [];
};

// The photo of a row: the texts at once, the pictures when Rust sent them
Compare.show = function (row) {
    Compare.row = row;
    Compare.request++;
    const request = Compare.request;
    Compare.lblName.plainText = row.name;
    Compare.lblSizes.plainText = Compare.sizesText(row);
    Compare.tagCopy.plainText = "Small copy for " + Copies.target.title.toLowerCase();
    Compare.setWaiting("Reading your photo...");
    Compare.btnBefore.setEnabled(Compare.neighbor(-1) ? 1 : 0);
    Compare.btnAfter.setEnabled(Compare.neighbor(1) ? 1 : 0);

    const job = Copies.shownJob;
    const pictures = [Backend.comparePicture(job, row.index, "original"), Backend.comparePicture(job, row.index, "copy")];
    Promise.all(pictures)
        .then(function (addresses) {
            if (request != Compare.request) {
                addresses.forEach(Backend.forgetPicture);
                return null;
            }
            Compare.forgetPictures();
            Compare.addresses = addresses;
            return Promise.all([Compare.loadInto(Compare.imgOriginal, addresses[0]), Compare.loadInto(Compare.imgCopy, addresses[1])]);
        })
        .then(function (loaded) {
            if (!loaded || request != Compare.request) return;
            Compare.size = { width: Compare.imgOriginal.naturalWidth, height: Compare.imgOriginal.naturalHeight };
            Compare.setWaiting("");
            Compare.layout(0);
            if (Compare.isHandleFocusWaiting) Compare.handle.elem.focus({ preventScroll: true });
            Compare.isHandleFocusWaiting = false;
        })
        .catch(function (error) {
            if (request == Compare.request) Compare.setWaiting("This photo could not be shown: " + error);
        });
};

// A picture is loaded and ready to be drawn (WHY decode: a big PNG drawn before would show its top first)
Compare.loadInto = function (picture, address) {
    return new Promise(function (resolve, reject) {
        const element = picture.elem;
        element.onload = function () {
            const ready = element.decode ? element.decode().catch(function () {}) : Promise.resolve();
            ready.then(function () { resolve(true); });
        };
        element.onerror = function () { reject("the picture could not be read"); };
        picture.load(address);
    });
};

Compare.setWaiting = function (text) {
    Compare.lblWait.plainText = text;
    Compare.lblWait.visible = text ? 1 : 0;
    Compare.frame.visible = text ? 0 : 1;
    Compare.tagYours.visible = text ? 0 : 1;
    Compare.tagCopy.visible = text ? 0 : 1;
};

// "Yours: 4000×3000, 5.2 MB  ·  Copy: 1600×1200, 271 KB (95% smaller)"
Compare.sizesText = function (row) {
    const yours = "Yours: " + row.fromWidth + "×" + row.fromHeight + ", " + formatSize(row.before);
    const copy = "Copy: " + row.copyWidth + "×" + row.copyHeight + ", " + formatSize(row.after) + " (" + row.result.toLowerCase() + ")";
    return yours + "  ·  " + copy;
};

// The finished photo before (-1) or after (1) the one shown, in the order of the table
Compare.neighbor = function (direction) {
    const rows = Copies.rows;
    let index = rows.indexOf(Compare.row) + direction;
    while (index >= 0 && index < rows.length) {
        if (Compare.canOpen(rows[index])) return rows[index];
        index += direction;
    }
    return null;
};

Compare.step = function (direction) {
    const row = Compare.neighbor(direction);
    if (row) Compare.show(row);
};

// *** THE PICTURE AND THE LINE:

// The size of the picture: as large as the stage holds (fit), or one pixel of the screen for each pixel (close up).
// focus: { x, y } the point of the picture (0 - 1) that stays under { atX, atY } of the stage; 0: the middle.
Compare.layout = function (focus) {
    if (!Compare.size.width) return;
    const room = { width: Compare.stage.width, height: Compare.stage.height };
    const fitScale = Math.min(room.width / Compare.size.width, room.height / Compare.size.height);
    // WHY at least twice the fit: a small photo (the samples of a browser) gets bigger too
    const closeScale = Math.max(1 / (window.devicePixelRatio || 1), fitScale * 2);
    const scale = Compare.isCloseUp ? closeScale : fitScale;
    const width = Math.round(Compare.size.width * scale);
    const height = Math.round(Compare.size.height * scale);
    Compare.frame.width = width;
    Compare.frame.height = height;
    Compare.frame.left = Math.max(0, Math.round((room.width - width) / 2));
    Compare.frame.top = Math.max(0, Math.round((room.height - height) / 2));
    Compare.viewport.elem.style.overflow = Compare.isCloseUp ? "auto" : "hidden";
    const target = focus || { x: 0.5, y: 0.5, atX: room.width / 2, atY: room.height / 2 };
    Compare.viewport.elem.scrollLeft = target.x * width - target.atX;
    Compare.viewport.elem.scrollTop = target.y * height - target.atY;
    Compare.drawSplit();
};

Compare.setCloseUp = function (isCloseUp, focus) {
    Compare.isCloseUp = isCloseUp ? 1 : 0;
    Compare.btnZoom.setLabelText(Compare.isCloseUp ? "Fit" : "Close up");
    Compare.btnZoom.setIcon(Compare.isCloseUp ? Compare.ICONS.fit : Compare.ICONS.closeUp);
    // WHY the line: a close up opens where the line is, as that is where one looks
    Compare.layout(focus || { x: Compare.split, y: 0.5, atX: Compare.stage.width / 2, atY: Compare.stage.height / 2 });
};

// Yours at the left of the line (cut where the line is), the copy at its right
Compare.drawSplit = function () {
    const percent = Compare.split * 100;
    Compare.imgOriginal.elem.style.clipPath = "inset(0 " + (100 - percent) + "% 0 0)";
    Compare.line.left = Math.round(Compare.split * Compare.frame.width - Compare.LINE_WIDTH / 2);
    Compare.handle.elem.setAttribute("aria-valuenow", String(Math.round(percent)));
    Compare.handle.elem.setAttribute("aria-valuetext", Math.round(percent) + "% yours, " + Math.round(100 - percent) + "% the copy");
    Compare.placeHandle();
};

// The handle on the line, in the middle of what is seen of the picture
Compare.placeHandle = function () {
    const viewport = Compare.viewport.elem;
    const seenTop = viewport.scrollTop - Compare.frame.top;
    const middle = basic.clamp(seenTop + Compare.stage.height / 2, Compare.HANDLE_SIZE / 2, Compare.frame.height - Compare.HANDLE_SIZE / 2);
    Compare.handle.top = Math.round(middle - Compare.HANDLE_SIZE / 2);
    Compare.handle.left = Math.round(Compare.split * Compare.frame.width - Compare.HANDLE_SIZE / 2);
};

Compare.setSplit = function (split) {
    Compare.split = basic.clamp(split, 0, 1);
    Compare.drawSplit();
};

// *** EVENTS:

// The place of a pointer on the picture: 0 (its left side) to 1 (its right side)
Compare.splitAt = function (event) {
    const box = Compare.frame.elem.getBoundingClientRect();
    return (event.clientX - box.left) / box.width;
};

Compare.onPointerDown = function (event) {
    if (event.button !== 0 || !Compare.size.width) return;
    // WHY: a press on the scroll bars of a close up moves the picture, not the line
    const viewport = Compare.viewport.elem;
    const box = viewport.getBoundingClientRect();
    if (event.clientX - box.left > viewport.clientWidth || event.clientY - box.top > viewport.clientHeight) return;
    Compare.isDragging = true;
    viewport.setPointerCapture(event.pointerId);
    Compare.setSplit(Compare.splitAt(event));
    Compare.handle.elem.focus({ preventScroll: true });
    event.preventDefault();
};

Compare.onPointerMove = function (event) {
    if (Compare.isDragging) Compare.setSplit(Compare.splitAt(event));
};

Compare.onPointerUp = function (event) {
    if (!Compare.isDragging) return;
    Compare.isDragging = false;
    Compare.viewport.elem.releasePointerCapture(event.pointerId);
};

// A double click: a close up of the point clicked, or back to the whole picture
Compare.onDoubleClick = function (event) {
    const frameBox = Compare.frame.elem.getBoundingClientRect();
    const stageBox = Compare.stage.elem.getBoundingClientRect();
    const focus = {
        x: basic.clamp((event.clientX - frameBox.left) / frameBox.width, 0, 1),
        y: basic.clamp((event.clientY - frameBox.top) / frameBox.height, 0, 1),
        atX: event.clientX - stageBox.left,
        atY: event.clientY - stageBox.top,
    };
    Compare.setCloseUp(!Compare.isCloseUp, focus);
};

// The keys of the view, wherever the keyboard is in it: ← → Home End move the line, ↑ ↓ the photo, Escape closes.
// They do not go on to the page under it (Escape there stops a job, ↑ ↓ move in the table).
Compare.onKey = function (event) {
    if (!Compare.isOpen()) return;
    const step = event.shiftKey ? Compare.BIG_STEP : Compare.STEP;
    const actions = {
        ArrowLeft: function () { Compare.setSplit(Compare.split - step); },
        ArrowRight: function () { Compare.setSplit(Compare.split + step); },
        Home: function () { Compare.setSplit(0); },
        End: function () { Compare.setSplit(1); },
        ArrowUp: function () { Compare.step(-1); },
        ArrowDown: function () { Compare.step(1); },
        Escape: Compare.close,
    };
    const action = actions[event.key];
    if (!action || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    action();
};
