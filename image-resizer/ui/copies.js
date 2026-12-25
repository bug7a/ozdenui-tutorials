/* Bismillah */

/*

copies.js - Small Copies

THE JOB: Rust makes the copies in threads (src-tauri/src/copies.rs) and tells the page about every photo with events:
"copies-plan" gives the table its rows (every photo, "Waiting"), "copies-working" marks the photos being made,
"copies-photo" fills a row (its small picture, its size after, its pixels), "copies-done" ends it.
Stop (or Escape) stops the job: the photos being made are finished, the others are not started.

Made with the Tauri template of OzdenUI: https://bug7a.github.io/ozdenui-tauri-template/
Started Date: December 2026

*/

"use strict";

const Copies = {};

Copies.WAITING_THUMB = pageIcon("waiting", IS_DARK ? White(0.3) : Black(0.22));
Copies.FAILED_THUMB = pageIcon("failed", BAD_COLOR);
Copies.KEPT_KEY = "small-copies-job"; // sessionStorage: the job, while the page is drawn again in another look

Copies.lastJob = 0;
Copies.job = 0; // the number of the running job (0: none). WHY: an event of an old job is not shown
Copies.shownJob = 0; // the job of the rows of the table (the compare view asks Rust for its photos)
Copies.target = null; // the target of the job that is shown
Copies.folder = ""; // the new folder ("": not made)
Copies.rows = []; // the rows of the table, in the order of the plan
Copies.counts = null; // { total, ended, made, kept, failed, before, after, others }
Copies.done = null; // the "copies-done" event of the job that is shown
Copies.started = 0; // Date.now() at the start
Copies.isRefreshWaiting = false;

Copies.isRunning = function () {
    return Copies.job != 0;
};

// The events of Rust: listened to once, when the page starts
Copies.listen = function () {
    Backend.listen("copies-plan", Copies.showPlan);
    Backend.listen("copies-working", Copies.showWorking);
    Backend.listen("copies-photo", Copies.showPhoto);
    Backend.listen("copies-done", Copies.showDone);
};

// USAGE: Copies.start(["/Users/me/Pictures/Holiday"], TARGETS[0])
Copies.start = function (paths, target) {
    Copies.lastJob++;
    Copies.job = Copies.lastJob;
    Copies.shownJob = Copies.job;
    Copies.target = target;
    lblCompareHint.visible = 0;
    Copies.folder = "";
    Copies.done = null;
    Copies.started = Date.now();
    Copies.counts = { total: 0, ended: 0, made: 0, kept: 0, failed: 0, before: 0, after: 0, others: 0 };
    Copies.setRows([]);
    Copies.showRunning(1);
    showJobView();
    lblJobTitle.plainText = "Looking for photos...";
    lblJobLine.plainText = paths.length == 1 ? paths[0] : countText(paths.length, "item") + " dropped";
    lblJobFolder.plainText = "";
    const job = Copies.job;
    const settings = { folderName: target.folderName, maxWidth: target.maxWidth, maxHeight: target.maxHeight, quality: target.quality };
    Backend.makeCopies(paths, settings, job).catch(function (error) {
        // WHY: a job that did not start sends no "copies-done", which would end it
        if (job == Copies.job) Copies.showDone({ job: job, folder: "", made: 0, kept: 0, failed: 0, bytesBefore: 0, bytesAfter: 0, millis: 0, stopped: false, error: String(error) });
    });
};

Copies.stop = function () {
    if (!Copies.isRunning()) return;
    btnStop.setEnabled(0);
    lblJobTitle.plainText = "Stopping: the photos being made are finished...";
    Backend.stopCopies().catch(showError);
};

Copies.showFolder = function () {
    if (Copies.folder) Backend.showFolder(Copies.folder).catch(showError);
};

Copies.setRows = function (rows) {
    Copies.rows = rows;
    table.searchKeyword = "";
    table.searchInput.setValue("", 1);
    table.setItemDataList(rows);
};

// WHY at most once a frame: many photos can end in one frame, and a table drawn for each would slow the page
Copies.refresh = function () {
    if (Copies.isRefreshWaiting) return;
    Copies.isRefreshWaiting = true;
    requestAnimationFrame(function () {
        Copies.isRefreshWaiting = false;
        table.refreshData();
        Copies.showCounts();
    });
};

// *** THE EVENTS OF RUST:

// { job, folder, photos: [{ index, name, bytes }], others }: every photo that will be made
Copies.showPlan = function (plan) {
    if (plan.job != Copies.job) return;
    Copies.folder = plan.folder;
    Copies.counts.total = plan.photos.length;
    Copies.counts.others = plan.others;
    Copies.setRows(plan.photos.map(function (photo) {
        return { index: photo.index, thumb: "", name: photo.name, before: photo.bytes, after: -1, pixels: "", result: "Waiting", state: "waiting" };
    }));
    lblJobFolder.plainText = plan.photos.length ? "Into the new folder: " + plan.folder : "";
    Copies.showCounts();
};

// { job, index }: a photo is being made
Copies.showWorking = function (working) {
    const row = working.job == Copies.job && Copies.rows[working.index];
    if (!row) return;
    row.state = "working";
    row.result = "Making...";
    Copies.refresh();
};

// { job, index, state, bytes, width, height, fromWidth, fromHeight, thumb, file, error }
Copies.showPhoto = function (photo) {
    const row = photo.job == Copies.job && Copies.rows[photo.index];
    if (!row) return;
    const counts = Copies.counts;
    counts.ended++;
    counts[photo.state]++;
    row.state = photo.state;
    row.thumb = photo.thumb;
    if (photo.state == "failed") {
        row.result = photo.error || "Could not be read";
        row.pixels = "";
    } else {
        counts.before += row.before;
        counts.after += photo.bytes;
        row.after = photo.bytes;
        row.pixels = pixelsText(photo);
        row.result = photo.state == "kept" ? "Already small: copied" : savedText(row.before, photo.bytes);
        row.copyWidth = photo.width;
        row.copyHeight = photo.height;
        row.fromWidth = photo.fromWidth;
        row.fromHeight = photo.fromHeight;
        lblCompareHint.visible = 1;
    }
    Copies.refresh();
};

// { job, folder, made, kept, failed, bytesBefore, bytesAfter, millis, stopped, error }: the end
Copies.showDone = function (done) {
    if (done.job != Copies.job) return;
    Copies.job = 0;
    Copies.done = done;
    Copies.folder = done.folder;
    // The photos that were not started: they stay as they were, and no copy of them is made
    Copies.rows.forEach(function (row) {
        if (row.state != "waiting" && row.state != "working") return;
        row.state = "skipped";
        row.result = "Not made (stopped)";
    });
    Copies.showRunning(0);
    table.refreshData();
    Copies.showCounts();
    if (done.error && !Copies.rows.length) table.noDataFoundAlert = "No photos here";
    // WHY: the look of the system changed while the job ran (theme.js waited for the end)
    Theme.follow();
};

// *** THE TEXTS OF THE JOB:

Copies.showCounts = function () {
    const counts = Copies.counts;
    const done = Copies.done;
    const forText = " for " + Copies.target.title.toLowerCase();
    const totalText = counts.before ? formatSize(counts.before) + " → " + formatSize(counts.after) + " (" + savedText(counts.before, counts.after).toLowerCase() + ")" : "";
    const parts = [];
    if (totalText) parts.push(totalText);
    if (counts.kept) parts.push(countText(counts.kept, "photo") + " already small");
    if (counts.failed) parts.push(counts.failed + " could not be read");
    if (counts.others) parts.push(countText(counts.others, "other file") + " left out");

    let title = "Making copies" + forText + ": " + formatNumber(counts.ended) + " of " + countText(counts.total, "photo");
    if (done && done.error) {
        title = "No copies were made";
        parts.unshift(done.error);
    } else if (done && done.stopped) {
        title = "Stopped: " + formatNumber(counts.made + counts.kept) + " of " + countText(counts.total, "photo") + " copied" + forText;
    } else if (done) {
        const copyCount = counts.made + counts.kept;
        title = "Done: " + formatNumber(copyCount) + (copyCount == 1 ? " copy" : " copies") + forText + " in " + formatMillis(done.millis);
    }
    lblJobTitle.plainText = title;
    lblJobLine.plainText = parts.join(" · ");
    barFill.width = (counts.total ? Math.round(100 * counts.ended / counts.total) : (done ? 100 : 0)) + "%";
    if (done) lblJobFolder.plainText = Copies.folder ? "In the new folder: " + Copies.folder : (counts.total ? "No folder was made: no copy was made." : "");
};

Copies.showRunning = function (isRunning) {
    btnStop.visible = isRunning;
    btnStop.setEnabled(1);
    btnShow.visible = !isRunning && Boolean(Copies.folder);
    btnAgain.visible = !isRunning;
    setCardsEnabled(!isRunning);
    barFill.color = isRunning ? ACCENT_COLOR : GOOD_COLOR;
};

Copies.resultColorOf = function (row) {
    if (row.state == "made") return GOOD_COLOR;
    if (row.state == "failed") return BAD_COLOR;
    if (row.state == "working") return ACCENT_COLOR;
    return MUTED_TEXT_COLOR;
};

// "4032×3024 → 1600×1200", or "800×600, the same"
const pixelsText = function (photo) {
    const from = photo.fromWidth + "×" + photo.fromHeight;
    if (photo.fromWidth == photo.width && photo.fromHeight == photo.height) return from + ", the same";
    return from + " → " + photo.width + "×" + photo.height;
};

// "92% smaller"
const savedText = function (before, after) {
    if (!before || after >= before) return "Same size";
    const percent = Math.round(100 * (1 - after / before));
    return (percent == 0 ? "<1" : percent) + "% smaller";
};

// *** THE PAGE DRAWN AGAIN (theme.js): the job that is shown comes back in the new look

Copies.keep = function () {
    if (!Copies.done) return;
    const kept = { job: Copies.shownJob, lastJob: Copies.lastJob, targetKey: Copies.target.key, folder: Copies.folder, rows: Copies.rows, counts: Copies.counts, done: Copies.done };
    try {
        sessionStorage.setItem(Copies.KEPT_KEY, JSON.stringify(kept));
    } catch (error) {
        // WHY: thousands of small pictures may not fit in sessionStorage; the rows come back without them
        kept.rows = kept.rows.map(function (row) { return Object.assign({}, row, { thumb: "" }); });
        sessionStorage.setItem(Copies.KEPT_KEY, JSON.stringify(kept));
    }
};

Copies.forget = function () {
    sessionStorage.removeItem(Copies.KEPT_KEY);
};

Copies.restore = function (kept) {
    if (!kept) return;
    Copies.target = TARGETS.find(function (target) { return target.key == kept.targetKey; }) || chosenTarget;
    // WHY: Rust still knows the photos of this job, and the next job must get a new number
    Copies.shownJob = kept.job;
    Copies.lastJob = kept.lastJob;
    lblCompareHint.visible = kept.rows.some(function (row) { return Compare.canOpen(row); });
    Copies.folder = kept.folder;
    Copies.counts = kept.counts;
    Copies.done = kept.done;
    Copies.setRows(kept.rows);
    showJobView();
    Copies.showRunning(0);
    Copies.showCounts();
};
