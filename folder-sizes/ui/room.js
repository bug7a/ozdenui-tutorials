/* Bismillah */

/*

room.js - Folder Sizes

MAKING ROOM: the person marks entries in the list (the box at the start of a row, or Space on the selected row); the
bar at the bottom adds up what comes back. "Move to the Recycle Bin..." shows every marked entry with its size first,
and only "Move" in that dialog moves them (src-tauri/src/scan/room.rs): to the Recycle Bin, never deleted for good,
never outside the chosen folder.

- A mark is of the measure of now: a new measure, or another folder chosen, clears the marks.
- A folder that is marked takes what is in it: the rows inside it are shown marked, and their own marks go away.
- Nothing moves while the folder is measured (the sizes are still growing).
- The page sends marks, never paths: Rust makes the paths from its own tree.

Started Date: December 2026

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const Room = {};

Room.BIN_NAME = navigator.userAgent.includes("Windows") ? "Recycle Bin" : "Trash";
Room.BAR_HEIGHT = 64;
Room.CHECK_SIZE = 18;
Room.DIALOG_WIDTH = 600;
Room.LIST_ROW_HEIGHT = 30;
Room.KEPT_KEY = "marks"; // sessionStorage: the marks of a page that is drawn again (a new theme)
Room.COLORS = {
    edge: IS_DARK ? White(0.35) : Black(0.3),
    fill: IS_DARK ? "#E8794A" : "#D9582B", // the orange of the button that moves them
    covered: IS_DARK ? White(0.2) : Black(0.15), // a row inside a marked folder
    tick: "white",
    bar: BAR_COLOR,
};
Room.TICK_ICON = svgIcon(' fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"', '<path d="M5 12.5l4.5 4.5L19 7.5"/>');
Room.BIN_ICON = lineIcon('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>');
Room.CLEAR_ICON = lineIcon('<path d="M6 6l12 12M18 6L6 18"/>');

Room.marks = new Map(); // key -> { key, folder, name, shown, bytes, isFolder, isPartial, above: [folder ids] }
Room.job = 0; // the measure of the marks
Room.bar = null;
Room.lblSum = null;
Room.btnMove = null;
Room.isMoving = false;

// *** THE MARKS:

// "d12": the folder 12; "f3:report.pdf": the file report.pdf of the folder 3
Room.keyOf = function (row, view) {
    return row.isFolder ? "d" + row.id : "f" + view.id + ":" + row.name;
};

// The folder that is shown, or a folder above it, is marked: everything in it goes with it
Room.isCovered = function (view) {
    return Boolean(view) && view.crumbs.some(function (crumb) { return Room.marks.has("d" + crumb.id); });
};

Room.isMarked = function (row, view) {
    return Room.marks.has(Room.keyOf(row, view));
};

// A row of the list, or of the map: marked by itself, or inside a marked folder
Room.isShownMarked = function (row, view) {
    return Boolean(row && view) && !row.isRest && (Room.isMarked(row, view) || Room.isCovered(view));
};

Room.toggle = function (row, view) {
    if (!row || !view || row.isRest || Room.isCovered(view)) return;
    const key = Room.keyOf(row, view);
    if (Room.marks.has(key)) {
        Room.marks.delete(key);
    } else {
        Room.job = view.job;
        const above = view.crumbs.map(function (crumb) { return crumb.id; });
        const shown = view.crumbs.slice(1).map(function (crumb) { return crumb.name; }).concat(row.name).join("/");
        Room.marks.set(key, {
            key: key,
            folder: row.isFolder ? row.id : view.id,
            name: row.isFolder ? null : row.name,
            shown: shown,
            bytes: row.size,
            isFolder: row.isFolder,
            isPartial: isPartial(row),
            above: above,
        });
        // WHY: the marks inside a folder that is marked now go with it, and are not counted twice
        if (row.isFolder) Room.dropMarksInside(row.id);
    }
    Room.update();
};

Room.dropMarksInside = function (folderId) {
    Room.marks.forEach(function (mark, key) {
        if (mark.above.includes(folderId)) Room.marks.delete(key);
    });
};

Room.clear = function () {
    Room.marks.clear();
    Room.update();
};

Room.total = function () {
    let bytes = 0;
    let isPartial = false;
    Room.marks.forEach(function (mark) {
        bytes += mark.bytes;
        isPartial = isPartial || mark.isPartial;
    });
    return { bytes: bytes, isPartial: isPartial, count: Room.marks.size };
};

// The list, the map and the bar show the marks of now
Room.update = function () {
    if (!Room.bar) return;
    const total = Room.total();
    const isShown = total.count > 0;
    if (Room.bar.visible != (isShown ? 1 : 0)) {
        Room.bar.visible = isShown ? 1 : 0;
        fitSplit();
    }
    const size = (total.isPartial ? "at least " : "") + formatSize(total.bytes);
    Room.lblSum.plainText = countText(total.count, "item") + " marked: " + size + " comes back";
    const canMove = isShown && !Scan.isRunning && !Room.isMoving;
    Room.btnMove.setEnabled(canMove ? 1 : 0);
    Room.lblHint.plainText = Scan.isRunning ? "Wait for the measure to end, or stop it, to move them." : "Nothing moves before you see the list.";
    table.refreshData();
    if (MapView.view) MapView.draw();
};

// *** THE BAR: over the status bar, while something is marked

Room.createBar = function () {

    Room.bar = HGroup({ left: 0, bottom: STATUS_BAR_HEIGHT, width: "100%", height: Room.BAR_HEIGHT, align: "left center", gap: SPACE, padding: [SPACE, 0], position: "absolute", color: Room.COLORS.bar, css: { borderTop: "1px solid " + LINE_COLOR, borderBottom: "1px solid " + LINE_COLOR } });

        // GROUP: What comes back, and what happens
        VGroup({ hug: 1, align: "left center", gap: 2, css: { minWidth: "0px" } });
            Room.lblSum = Label({ fontSize: START_TEXT_SIZE, fontWeight: "bold", textColor: TITLE_TEXT_COLOR, ellipsis: 1 });
            Room.lblHint = Label({ fontSize: STATUS_FONT_SIZE, textColor: STATUS_TEXT_COLOR, ellipsis: 1 });
        endGroup();

        Box({ width: 1, height: 1, color: "transparent", grow: 1 });

        const btnClear = SmartButton({ labelText: "Clear marks", iconFile: Room.CLEAR_ICON, styleName: BUTTON_STYLE_NAME, onClick: Room.clear });
        btnClear.shrink = 0;
        Room.btnMove = SmartButton({ labelText: "Move to the " + Room.BIN_NAME + "...", iconFile: Room.BIN_ICON, styleName: BUTTON_STYLE_NAME, tone: STOP_TONE, onClick: Room.confirm });
        Room.btnMove.shrink = 0;

    endGroup();
    Room.bar.visible = 0;

    // Space on the selected row of the list marks it (Enter opens it)
    window.addEventListener("keydown", function (event) {
        if (event.key != " " || event.target != table.elem || !table.selectedItemData) return;
        event.preventDefault();
        Room.toggle(table.selectedItemData, currentView);
    });

};

// The box at the start of a row (SmartTable makes it once for each cell, updateCell paints it)
Room.createCell = function (cell) {
    cell.label.visible = 0;
    cell.check = Box({ width: Room.CHECK_SIZE, height: Room.CHECK_SIZE, round: 5, color: "transparent", border: 2, borderColor: Room.COLORS.edge });
    cell.tick = Icon({ left: 0, top: 0, width: "100%", height: "100%" });
    cell.tick.load(Room.TICK_ICON);
    cell.check.add(cell.tick);
    cell.add(cell.check);
    cell.css = { justifyContent: "center" };
    cell.elem.setAttribute("role", "checkbox");
    // WHY stopPropagation: a click on the row opens the folder; a click on its box only marks it
    cell.on("click", function (self, event) {
        event.stopPropagation();
        Room.toggle(cell.containerBox.itemData, currentView);
    });
};

Room.updateCell = function (cell) {
    const row = cell.containerBox.itemData;
    const isCovered = Room.isCovered(currentView);
    const isMarked = Room.isShownMarked(row, currentView);
    cell.check.color = isMarked ? (isCovered ? Room.COLORS.covered : Room.COLORS.fill) : "transparent";
    cell.check.borderColor = isMarked ? "transparent" : Room.COLORS.edge;
    cell.tick.visible = isMarked ? 1 : 0;
    cell.elem.setAttribute("aria-checked", isMarked ? "true" : "false");
    cell.elem.title = isCovered ? "Inside a marked folder: it goes with it" : (isMarked ? "Marked: click to take the mark away" : "Mark it to make room");
    cell.cursor = isCovered ? "default" : "pointer";
};

// *** THE LIST BEFORE THE MOVE, and the move

Room.confirm = function () {

    const marks = Array.from(Room.marks.values()).sort(function (a, b) { return b.bytes - a.bytes; });
    const total = Room.total();
    if (!marks.length || Scan.isRunning) return;

    Room.dialog = Dialog({
        width: Room.DIALOG_WIDTH,
        titleText: "Move " + countText(marks.length, "item") + " to the " + Room.BIN_NAME + "?",
        messageText: "Nothing is deleted for good: you can put them back from the " + Room.BIN_NAME + ". The room comes back on the disk when you empty it.",
        content: function () { Room.createList(marks, total); },
        buttons: [
            { key: "cancel", text: "Cancel", type: "secondary" },
            { key: "move", text: "Move to the " + Room.BIN_NAME, type: "danger", iconFile: Room.BIN_ICON, onClick: function (dialog) { return Room.move(dialog, marks); } },
        ],
        styleName: IS_DARK ? "ozdenDark" : "ozden",
        // WHY: Cancel has the focus, so Enter does not move them by mistake
        onOpen: function (self) { self.getButton("cancel").elem.focus(); },
        onClose: function () { Room.dialog = null; },
    });

};

// Every marked entry with its size, the largest first, and the total
Room.createList = function (marks, total) {
    VGroup({ width: "100%", hug: 1, gap: 0, align: "left top" });
        marks.forEach(function (mark) {
            HGroup({ width: "100%", height: Room.LIST_ROW_HEIGHT, gap: SPACE, align: "left center", css: { borderBottom: "1px solid " + LINE_COLOR } });
                const lblName = Label({ fontSize: STATUS_FONT_SIZE + 1, textColor: TITLE_TEXT_COLOR, ellipsis: 1, grow: 1, css: { minWidth: "0px" } });
                lblName.plainText = mark.shown + (mark.isFolder ? "/" : "");
                lblName.elem.title = mark.shown;
                const lblSize = Label({ fontSize: STATUS_FONT_SIZE + 1, textColor: TITLE_TEXT_COLOR });
                lblSize.plainText = (mark.isPartial ? "≥ " : "") + formatSize(mark.bytes);
                lblSize.shrink = 0;
            endGroup();
        });
        HGroup({ width: "100%", height: Room.LIST_ROW_HEIGHT + 6, gap: SPACE, align: "left center" });
            Label({ text: "Total", fontSize: STATUS_FONT_SIZE + 1, fontWeight: "bold", textColor: TITLE_TEXT_COLOR, grow: 1 });
            const lblTotal = Label({ fontSize: STATUS_FONT_SIZE + 1, fontWeight: "bold", textColor: TITLE_TEXT_COLOR });
            lblTotal.plainText = (total.isPartial ? "at least " : "") + formatSize(total.bytes);
        endGroup();
    endGroup();
};

// The answer of Rust: what was moved leaves the list and the marks; what failed stays marked, with its reason
Room.move = function (dialog, marks) {
    Room.isMoving = true;
    Room.update();
    const job = Room.job;
    const sent = marks.map(function (mark) { return { folder: mark.folder, name: mark.name }; });
    return Backend.moveToRecycleBin(job, sent)
        .then(function (report) {
            Room.isMoving = false;
            Room.showReport(report, marks);
        })
        .catch(function (error) {
            Room.isMoving = false;
            Room.update();
            // WHY a rejected promise: the dialog stays open and says why nothing was moved
            dialog.setStatus("Nothing was moved: " + String(error), "error");
            throw error;
        });
};

Room.showReport = function (report, marks) {
    const movedPaths = new Set(report.moved.map(function (moved) { return moved.path; }));
    const movedFolders = [];
    marks.forEach(function (mark) {
        if (!movedPaths.has(mark.shown)) return;
        Room.marks.delete(mark.key);
        if (mark.isFolder) movedFolders.push(mark.folder);
    });
    Room.update();
    Room.lastReport = report;

    if (report.moved.length) {
        Toast.success("The room comes back when you empty the " + Room.BIN_NAME + ".", { titleText: countText(report.moved.length, "item") + " (" + formatSize(report.bytes) + ") moved to the " + Room.BIN_NAME });
        lblScan.plainText = "Moved to the " + Room.BIN_NAME + ": " + countText(report.moved.length, "item") + ", " + formatSize(report.bytes);
    }
    if (report.failed.length) {
        const lines = report.failed.map(function (failed) { return Room.failureInWords(failed, marks); });
        Dialog.alert({ titleText: countText(report.failed.length, "item") + " could not be moved", messageText: "They are still where they were, and still marked.\n\n" + lines.join("\n"), styleName: IS_DARK ? "ozdenDark" : "ozden" });
    }

    // The folder that is shown, or one above it, may be in the Recycle Bin now: the nearest one that is left opens
    const crumbs = currentView ? currentView.crumbs : [];
    const firstGone = crumbs.findIndex(function (crumb) { return movedFolders.includes(crumb.id); });
    openFolder(firstGone > 0 ? crumbs[firstGone - 1].id : wantedId);
};

// Why an entry could not be moved, in the words of the person: what happened, and what they can do now.
// WHY the code 0x80270037 too: the text of Windows is in the language of Windows, its code is the same in every one
Room.TOO_LARGE = ["0x80270037", "too large for the Recycle Bin"];

Room.failureInWords = function (failed, marks) {
    const isTooLarge = Room.TOO_LARGE.some(function (sign) { return failed.error.includes(sign); });
    if (!isTooLarge) return failed.path + ": " + failed.error;
    const mark = marks.find(function (one) { return one.shown == failed.path; });
    const size = mark ? " (" + formatSize(mark.bytes) + ")" : "";
    return failed.path + size + " is larger than the Recycle Bin can hold, so Windows did not take it. " +
        "It is still where it was: nothing was deleted.\n" +
        "What you can do:\n" +
        "• Make the Recycle Bin larger: right-click the Recycle Bin on the desktop, choose Properties, pick the drive " +
        "of this folder, and set a larger Custom size. Then press Move again.\n" +
        "• Or move it in smaller parts: open it here, and mark what is inside it.";
};

// *** A PAGE DRAWN AGAIN (a new theme): the marks are kept, for the same measure

Room.keep = function () {
    if (!Room.marks.size) return;
    sessionStorage.setItem(Room.KEPT_KEY, JSON.stringify({ job: Room.job, marks: Array.from(Room.marks.values()) }));
};

Room.takeKept = function (job) {
    const kept = JSON.parse(sessionStorage.getItem(Room.KEPT_KEY));
    sessionStorage.removeItem(Room.KEPT_KEY);
    if (!kept || kept.job != job) return;
    Room.job = job;
    kept.marks.forEach(function (mark) { Room.marks.set(mark.key, mark); });
    Room.update();
};
