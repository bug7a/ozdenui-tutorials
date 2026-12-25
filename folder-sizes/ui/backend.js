/* Bismillah */

/*

backend.js - Folder Sizes

BACKEND: the bridge between the page and the Rust side of the app (src-tauri/src/scan.rs, theme.rs).

- In the app (cargo tauri dev, or the built app): window.__TAURI__.core.invoke() runs a command of Rust and gives a
  promise of its answer. An Err of Rust rejects the promise. Backend.listen() gets the events that Rust sends.
- In a browser (node _basic/tools/serve.js): a sample measure of a sample folder, so the page can be drawn and tried
  without Rust. Backend.isInApp() tells which one.

A name of two words is written in two ways: root_path in Rust is rootPath in the page (Tauri changes it).

Started Date: December 2026

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const Backend = {};

Backend.isInApp = function () {
    return Boolean(window.__TAURI__);
};

// handler(payload) runs for every event of this name that Rust sends. USAGE: Backend.listen("scan-done", showDone)
Backend.listen = function (eventName, handler) {
    if (!Backend.isInApp()) {
        Backend.sampleListeners[eventName] = handler;
        return;
    }
    window.__TAURI__.event.listen(eventName, function (event) {
        handler(event.payload);
    });
};

// Starts to measure a folder (job: a number of the page, it comes back in every event of the job). The answer comes
// at once; the measure goes on in Rust and sends "scan-progress" and "scan-done". A path that is not a folder rejects,
// and the measure before stays.
Backend.startScan = function (path, job) {
    if (!Backend.isInApp()) return Backend.startSampleScan(path, job);
    return window.__TAURI__.core.invoke("start_scan", { path: path, job: job });
};

// What was found stays: folderView still answers
Backend.stopScan = function () {
    if (!Backend.isInApp()) return Backend.stopSampleScan();
    return window.__TAURI__.core.invoke("stop_scan");
};

// A folder of the measure (id 0: the chosen folder), the largest entries first. The answer:
// { job, id, path, crumbs: [{ name, id }], bytes, files, skipped, step, running,
//   entries: [{ name, id, isFolder, bytes, files, skipped, step }], itemCount }
// step: "waiting" (not read yet), "measuring" (some folders in it are not done) or "done".
Backend.folderView = function (job, id) {
    if (!Backend.isInApp()) return Backend.sampleFolderView(job, id);
    return window.__TAURI__.core.invoke("folder_view", { job: job, id: id });
};
// USAGE: Backend.folderView(1, 0).then(showView).catch(showError)

// The measure of now, or null: { job, rootPath, running }. WHY: a page drawn again (a new theme) goes on with it
Backend.scanState = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.sampleScanState());
    return window.__TAURI__.core.invoke("scan_state");
};

// MAKING ROOM (src-tauri/src/scan/room.rs): the marks go to the Recycle Bin (the Trash of macOS), never deleted for
// good. A mark is { folder: id } (a folder of the measure) or { folder: id, name } (a file of that folder): the page
// sends no path, Rust makes the paths from its tree. The answer: { moved: [{ path, bytes, isFolder }],
// failed: [{ path, error }], bytes }. A rejected promise: nothing was moved (Ex: the measure is still running).
Backend.moveToRecycleBin = function (job, marks) {
    if (!Backend.isInApp()) return Backend.moveSampleToBin(job, marks);
    return window.__TAURI__.core.invoke("move_to_recycle_bin", { job: job, marks: marks });
};

// A plugin of Tauri (tauri-plugin-dialog): the folder dialog of the system, opened at startPath ("": its own place).
// The answer: the path of the chosen folder, or null when the dialog is closed with Cancel.
Backend.chooseFolder = function (startPath) {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_FOLDER);
    return window.__TAURI__.dialog.open({ directory: true, defaultPath: startPath || undefined });
};

// THE THEME (src-tauri/src/theme.rs): "system", "light" or "dark". Rust keeps the choice, so the window opens in its
// color at the next start, and the window takes the look at once. theme.js has the button and draws the page again.
Backend.getTheme = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.getSampleTheme());
    return window.__TAURI__.core.invoke("get_theme");
};

Backend.setTheme = function (theme) {
    if (!Backend.isInApp()) return Backend.setSampleTheme(theme);
    return window.__TAURI__.core.invoke("set_theme", { theme: theme });
};
// USAGE: Backend.setTheme("dark").then(Theme.follow)

// Is the page dark now? The page follows its window, and the window follows the system or the choice.
Backend.DARK_LOOK = window.matchMedia("(prefers-color-scheme: dark)");
Backend.isDark = function () {
    const sampleTheme = Backend.isInApp() ? "system" : Backend.getSampleTheme();
    if (sampleTheme != "system") return sampleTheme == "dark";
    return Backend.DARK_LOOK.matches;
};

// *** A SAMPLE THEME (in a browser): kept until the tab is closed

Backend.SAMPLE_THEME_KEY = "sample-theme";

Backend.getSampleTheme = function () {
    return sessionStorage.getItem(Backend.SAMPLE_THEME_KEY) || "system";
};

Backend.setSampleTheme = function (theme) {
    sessionStorage.setItem(Backend.SAMPLE_THEME_KEY, theme);
    return Promise.resolve();
};

// *** A SAMPLE MEASURE (in a browser): the answers and the events of scan.rs, made from the folder below.
// Rust reads one folder after the other; here SAMPLE_FILES_PER_STEP files are counted every SAMPLE_STEP ms.

Backend.SAMPLE_FOLDER = "/Users/you/Projects";
Backend.SAMPLE_STEP = 250; // ms
Backend.SAMPLE_FILES_PER_STEP = 4;
const GB = 1e9;
const MB = 1e6;

// [name, bytes] is a file, [name, [items]] is a folder
Backend.SAMPLE_TREE = [
    ["videos", [["trip-2026.mov", 8.4 * GB], ["interview.mp4", 2.1 * GB], ["raw", [["a001.mov", 3.2 * GB], ["a002.mov", 2.9 * GB], ["a003.mov", 1.7 * GB]]]]],
    ["photos", [["2025", [["holiday.heic", 4.1 * MB], ["sunset.heic", 3.8 * MB], ["library.photoslibrary", 1.9 * GB]]], ["2026", [["wedding.zip", 2.6 * GB], ["scan-001.tiff", 88 * MB]]]]],
    ["web-shop", [["node_modules", []], ["dist", [["bundle.js", 2.4 * MB]]], [".git", [["pack-1.pack", 410 * MB]]], ["README.md", 4 * 1024]]],
    ["backup-2025.zip", 3.4 * GB],
    ["notes", [["todo.md", 4 * 1024], ["ideas.md", 8 * 1024]]],
    ["empty-folder", []],
    [".DS_Store", 12 * 1024],
];
// WHY: a folder of many small files, as a real node_modules
(function () {
    const nodeModules = Backend.SAMPLE_TREE[2][1][0][1];
    for (let index = 1; index <= 40; index++) nodeModules.push(["package-" + index + ".js", (index * 37 % 90 + 10) * 100 * 1024]);
})();

Backend.sampleListeners = {}; // event name -> handler
Backend.sample = null; // { job, folders, files, counted, timer, running }

Backend.emitSample = function (eventName, payload) {
    const handler = Backend.sampleListeners[eventName];
    if (handler) handler(payload);
};

// The folders of the sample in the order Rust reads them, and its files in the order they are counted:
// folders[id] = { name, parent, folders: [ids], files: [index of files], first, last } (first / last: the files in it)
Backend.makeSampleTree = function () {
    const folders = [];
    const files = [];
    const addFolder = function (name, parent, items) {
        const id = folders.length;
        const folder = { name: name, parent: parent, folders: [], files: [], first: files.length, last: 0 };
        folders.push(folder);
        items.forEach(function (item) {
            if (Array.isArray(item[1])) {
                folder.folders.push(addFolder(item[0], id, item[1]));
                return;
            }
            folder.files.push(files.length);
            files.push({ name: item[0], bytes: Math.round(item[1]) });
        });
        folder.last = files.length;
        return id;
    };
    addFolder(Backend.SAMPLE_FOLDER.split("/").pop(), null, Backend.SAMPLE_TREE);
    return { folders: folders, files: files };
};

Backend.startSampleScan = function (path, job) {
    if (path != Backend.SAMPLE_FOLDER) return Promise.reject(path + ": the sample has only " + Backend.SAMPLE_FOLDER);
    Backend.stopSampleScan();
    const tree = Backend.makeSampleTree();
    const sample = { job: job, folders: tree.folders, files: tree.files, counted: 0, timer: null, running: true, started: Date.now(), removed: new Set(), removedFolders: new Set() };
    Backend.sample = sample;
    const step = function () {
        sample.counted = Math.min(sample.files.length, sample.counted + Backend.SAMPLE_FILES_PER_STEP);
        if (sample.counted == sample.files.length) {
            Backend.endSampleScan(false);
            return;
        }
        const top = Backend.sampleTotal(sample, 0);
        Backend.emitSample("scan-progress", { job: job, files: top.files, bytes: top.bytes, folders: sample.folders.length });
        sample.timer = setTimeout(step, Backend.SAMPLE_STEP);
    };
    sample.timer = setTimeout(step, Backend.SAMPLE_STEP);
    return Promise.resolve(null);
};

Backend.stopSampleScan = function () {
    if (Backend.sample && Backend.sample.running) Backend.endSampleScan(true);
    return Promise.resolve(null);
};

Backend.endSampleScan = function (isStopped) {
    const sample = Backend.sample;
    clearTimeout(sample.timer);
    sample.running = false;
    const top = Backend.sampleTotal(sample, 0);
    const done = { job: sample.job, files: top.files, bytes: top.bytes, skipped: 0, millis: Date.now() - sample.started, stopped: isStopped, error: null };
    Backend.emitSample("scan-done", done);
};

// The check of the page (window.checkViews of app.js): the sample is measured to its end at once
Backend.finishSampleScan = function () {
    if (!Backend.sample || !Backend.sample.running) return;
    Backend.sample.counted = Backend.sample.files.length;
    Backend.endSampleScan(false);
};

// The check of the page: the sample stays in its middle, still measuring (its picture is taken later)
Backend.pauseSampleScan = function () {
    if (Backend.sample) clearTimeout(Backend.sample.timer);
};

// What is counted so far in a folder of the sample, and where it is in the measure
Backend.sampleTotal = function (sample, id) {
    const folder = sample.folders[id];
    const total = { files: 0, bytes: 0, step: "waiting" };
    for (let index = folder.first; index < Math.min(folder.last, sample.counted); index++) {
        if (sample.removed.has(index)) continue;
        total.files++;
        total.bytes += sample.files[index].bytes;
    }
    // WHY folder.first <= counted: a folder is read when the files before it are counted (an empty one too)
    if (sample.counted >= folder.last) total.step = "done";
    else if (sample.counted >= folder.first && (total.files > 0 || folder.folders.length > 0)) total.step = "measuring";
    return total;
};

// The sample "moves" only in the sample: a moved file or folder is left out of the views (nothing on a disk)
Backend.moveSampleToBin = function (job, marks) {
    const sample = Backend.sample;
    if (!sample || sample.job != job) return Promise.reject("The measure " + job + " is over: nothing was moved");
    if (sample.running) return Promise.reject("The folder is still being measured: stop the measure or wait for its end");
    const report = { moved: [], failed: [], bytes: 0 };
    marks.forEach(function (mark) {
        const folder = sample.folders[mark.folder];
        const shownFolder = Backend.sampleShownPath(sample, mark.folder);
        if (mark.name === null) {
            const total = Backend.sampleTotal(sample, mark.folder);
            for (let index = folder.first; index < folder.last; index++) sample.removed.add(index);
            sample.removedFolders.add(mark.folder);
            report.moved.push({ path: shownFolder, bytes: total.bytes, isFolder: true });
            report.bytes += total.bytes;
            return;
        }
        const index = folder.files.find(function (fileIndex) { return sample.files[fileIndex].name == mark.name; });
        const file = sample.files[index];
        sample.removed.add(index);
        report.moved.push({ path: (shownFolder ? shownFolder + "/" : "") + file.name, bytes: file.bytes, isFolder: false });
        report.bytes += file.bytes;
    });
    return Promise.resolve(report);
};

Backend.sampleShownPath = function (sample, id) {
    const names = [];
    for (let next = id; sample.folders[next].parent !== null; next = sample.folders[next].parent) names.unshift(sample.folders[next].name);
    return names.join("/");
};

Backend.sampleScanState = function () {
    if (!Backend.sample) return null;
    return { job: Backend.sample.job, rootPath: Backend.SAMPLE_FOLDER, running: Backend.sample.running };
};

Backend.sampleFolderView = function (job, id) {
    const sample = Backend.sample;
    if (!sample || sample.job != job) return Promise.reject("The measure " + job + " is over");
    const folder = sample.folders[id];
    if (!folder) return Promise.reject("No folder " + id + " in this measure");

    const total = Backend.sampleTotal(sample, id);
    const entries = [];
    if (total.step != "waiting") {
        folder.folders.forEach(function (childId) {
            if (sample.removedFolders.has(childId)) return;
            const inside = Backend.sampleTotal(sample, childId);
            entries.push({ name: sample.folders[childId].name, id: childId, isFolder: true, bytes: inside.bytes, files: inside.files, skipped: 0, step: inside.step });
        });
        folder.files.forEach(function (index) {
            if (index >= sample.counted || sample.removed.has(index)) return;
            const file = sample.files[index];
            entries.push({ name: file.name, id: null, isFolder: false, bytes: file.bytes, files: 1, skipped: 0, step: "done" });
        });
    }
    entries.sort(function (a, b) { return (b.bytes - a.bytes) || a.name.localeCompare(b.name); });

    const crumbs = [];
    for (let next = id; next !== null; next = sample.folders[next].parent) crumbs.unshift({ name: sample.folders[next].name, id: next });
    const path = Backend.SAMPLE_FOLDER + crumbs.slice(1).map(function (crumb) { return "/" + crumb.name; }).join("");

    return Promise.resolve({
        job: job, id: id, path: path, crumbs: crumbs, bytes: total.bytes, files: total.files, skipped: 0, step: total.step,
        running: sample.running, entries: entries, itemCount: entries.length,
    });
};
