/* Bismillah */

/*

scan.js - Folder Sizes

THE MEASURE: Rust reads the chosen folder and every folder in it, in a thread (src-tauri/src/scan.rs), and keeps all
it finds. The page listens to its events: at every "scan-progress" the folder that is shown is asked again (its rows
grow and change places), and the status bar counts the files; "scan-done" ends it. "Stop" stops the job, and what it
found stays: the folders still open, their sizes are shown as "≥ 1.2 GB".

Started Date: December 2026

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const Scan = {};

Scan.STOP_ICON = lineIcon('<rect x="7" y="7" width="10" height="10" rx="1.5"/>');
Scan.AGAIN_ICON = lineIcon('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>');

Scan.lastJob = 0;
Scan.job = 0; // the job whose folders are shown (0: none yet). WHY: an event of an old job is not shown
Scan.isRunning = false;
Scan.rootPath = ""; // the chosen folder
Scan.doneOf = {}; // job -> its "scan-done": a small folder can end before the answer of start_scan
Scan.button = null;

// SMART BUTTON: "Stop" while Rust measures, "Measure again" after it (in the top bar; hidden before the first folder)
Scan.createButton = function () {
    Scan.button = SmartButton({ labelText: "Stop", iconFile: Scan.STOP_ICON, styleName: BUTTON_STYLE_NAME, onClick: Scan.onClick });
    Scan.button.visible = 0;
};

// The events of Rust: listened to once, when the page starts
Scan.listen = function () {
    Backend.listen("scan-progress", Scan.showProgress);
    Backend.listen("scan-done", Scan.showDone);
};

Scan.onClick = function () {
    if (Scan.isRunning) {
        Backend.stopScan();
        return;
    }
    Scan.start(Scan.rootPath);
};

// Measures a folder. A path that can not be measured is an error, and the folder that is shown stays.
Scan.start = function (path) {
    Scan.lastJob++;
    const job = Scan.lastJob;
    Backend.startScan(path, job)
        .then(function () {
            Scan.job = job;
            Scan.rootPath = path;
            Scan.isRunning = true;
            // WHY: a mark is of a measure; the folders of the new one have other ids
            Room.clear();
            Scan.showRunning();
            lblScan.plainText = "Measuring...";
            openFolder(0);
            if (Scan.doneOf[job]) Scan.showDone(Scan.doneOf[job]);
        })
        .catch(function (error) {
            showError(error, "The folder could not be measured");
        });
};

// The page is drawn again (a new theme): it goes on with the measure of Rust, in the folder that was shown
Scan.goOn = function (shownId) {
    Backend.scanState()
        .then(function (state) {
            if (!state) return;
            Scan.lastJob = Math.max(Scan.lastJob, state.job);
            Scan.job = state.job;
            Scan.rootPath = state.rootPath;
            Scan.isRunning = state.running;
            Scan.showRunning();
            Room.takeKept(state.job);
            openFolder(shownId);
            if (state.running) lblScan.plainText = "Measuring...";
            else Scan.showTotalOfRoot();
        })
        .catch(showError);
};

// After a page is drawn again the text of the end is not known: the totals of the chosen folder say it
Scan.showTotalOfRoot = function () {
    const job = Scan.job;
    Backend.folderView(job, 0).then(function (view) {
        if (job != Scan.job) return;
        const total = formatSize(view.bytes) + " in " + countText(view.files, "file");
        lblScan.plainText = (view.step == "done" ? "Measured: " : "Stopped: ") + total;
    });
};

// *** THE EVENTS OF RUST:

// { job, files, bytes, folders }: what is counted so far
Scan.showProgress = function (progress) {
    if (progress.job != Scan.job) return;
    lblScan.plainText = "Measuring: " + countText(progress.files, "file") + ", " + formatSize(progress.bytes) + "...";
    refreshFolder();
};

// { job, files, bytes, skipped, millis, stopped, error }: the end (error: the folder itself could not be read)
Scan.showDone = function (done) {
    Scan.doneOf[done.job] = done;
    if (done.job != Scan.job) return;
    delete Scan.doneOf[done.job];
    Scan.isRunning = false;
    Scan.showRunning();
    if (done.error) {
        lblScan.plainText = "Not measured";
        showError(done.error, "The folder could not be measured");
        return;
    }
    const total = formatSize(done.bytes) + " in " + countText(done.files, "file") + " (" + formatDuration(done.millis) + ")";
    const measuredBy = Backend.isInApp() ? "Measured: " : "Measured (sample data): ";
    const skipped = done.skipped ? ", " + countText(done.skipped, "folder") + " could not be read" : "";
    lblScan.plainText = (done.stopped ? "Stopped: " : measuredBy) + total + skipped;
    // WHY: the last sizes, and "≥" on the folders a stop left half measured
    refreshFolder();
};

Scan.showRunning = function () {
    Scan.button.visible = Scan.job ? 1 : 0;
    Scan.button.setLabelText(Scan.isRunning ? "Stop" : "Measure again");
    Scan.button.setIcon(Scan.isRunning ? Scan.STOP_ICON : Scan.AGAIN_ICON);
    Scan.button.setTone(Scan.isRunning ? STOP_TONE : "");
    // WHY: nothing moves while the folder is measured
    Room.update();
};
