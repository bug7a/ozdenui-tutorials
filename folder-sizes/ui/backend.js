/* Bismillah */

/*

backend.js - Tauri Starter v0.1 (OzdenUI for Tauri)

BACKEND: the bridge between the page and the Rust side of the app.

- In the app (cargo tauri dev, or the built app): window.__TAURI__.core.invoke() runs a command of
  src-tauri/src/ (a #[tauri::command]) and gives a promise of its answer. An Err of Rust rejects the promise.
  window.__TAURI__.event.listen() gets the events that Rust sends (app.emit() in Rust): Backend.listen().
- In a browser (a web server, as Live Server of VS Code): sample folders and a sample measure, so the page can be drawn and
  tried without Rust. Backend.isInApp() tells which one.

A NEW COMMAND: write it in Rust (src-tauri/src/), add it to generate_handler! in main.rs, then add a function here:
Backend.readNote = function (path) {
    return window.__TAURI__.core.invoke("read_note", { path: path });
};
A name of two words is written in two ways: show_hidden in Rust is showHidden in the page (Tauri changes it).

Started Date: November 2026
Webpage: https://bug7a.github.io/ozdenui-tauri-template/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const Backend = {};

Backend.isInApp = function () {
    return Boolean(window.__TAURI__);
};

// The entries of a folder (path "": the home folder). The answer:
// { path, parent, crumbs: [{ name, path }], entries: [{ name, path, isFolder, size, modified }], total, millis }
Backend.listFolder = function (path, showHidden) {
    if (!Backend.isInApp()) return Backend.listSampleFolder(path, showHidden);
    return window.__TAURI__.core.invoke("list_folder", { path: path, showHidden: showHidden });
};
// USAGE: Backend.listFolder("", false).then(showFolder).catch(showError)

// handler(payload) runs for every event of this name that Rust sends. USAGE: Backend.listen("measure-done", showDone)
Backend.listen = function (eventName, handler) {
    if (!Backend.isInApp()) {
        Backend.sampleListeners[eventName] = handler;
        return;
    }
    window.__TAURI__.event.listen(eventName, function (event) {
        handler(event.payload);
    });
};

// THE SECOND EXAMPLE (sizes.js): starts to measure the folders inside a folder. The answer comes at once, the
// sizes come as events (job: a number of the page, it comes back in every event of the job).
Backend.measureFolder = function (path, job) {
    if (!Backend.isInApp()) return Backend.measureSampleFolders(path, job);
    return window.__TAURI__.core.invoke("measure_folder", { path: path, job: job });
};

Backend.stopMeasure = function () {
    if (!Backend.isInApp()) return Backend.stopSampleMeasure();
    return window.__TAURI__.core.invoke("stop_measure");
};

// THE THIRD EXAMPLE: a plugin of Tauri (tauri-plugin-dialog). The folder dialog of the system, opened at startPath.
// The answer: the path of the chosen folder, or null when the dialog is closed with Cancel.
// WHY no command of ours: the plugin brings its own Rust code and its own JavaScript (window.__TAURI__.dialog).
// It was added with "cargo tauri add dialog" in src-tauri/ (Cargo.toml, main.rs, capabilities/default.json).
Backend.chooseFolder = function (startPath) {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_CHOSEN_FOLDER);
    return window.__TAURI__.dialog.open({ directory: true, defaultPath: startPath });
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

// *** SAMPLE FOLDERS (in a browser): the same answer as Rust, made from the list below

Backend.SAMPLE_HOME = "/Users/you";
Backend.SAMPLE_CHOSEN_FOLDER = "/Users/you/Documents/Invoices"; // the answer of the folder dialog in a browser
Backend.SAMPLE_TIME = new Date(2026, 10, 2, 9, 30).getTime(); // the "modified" time of the first entry
Backend.SAMPLE_TIME_STEP = 26 * 60 * 60 * 1000; // ms: each next entry is a day and two hours older

// path -> its entries: [name, isFolder, size]. A folder that is not here is empty.
Backend.SAMPLE_FOLDERS = {
    "/": [["Applications", 1], ["Library", 1], ["System", 1], ["Users", 1]],
    "/Users": [["Shared", 1], ["you", 1]],
    "/Users/you": [["Desktop", 1], ["Documents", 1], ["Downloads", 1], ["Pictures", 1], [".zshrc", 0, 1180], ["notes.txt", 0, 2410], ["todo.md", 0, 860]],
    "/Users/you/Documents": [["Invoices", 1], ["budget-2026.xlsx", 0, 48210], ["letter.docx", 0, 18840], ["report.pdf", 0, 1243500]],
    "/Users/you/Documents/Invoices": [["invoice-001.pdf", 0, 84200], ["invoice-002.pdf", 0, 91350]],
    "/Users/you/Pictures": [["holiday.jpg", 0, 3420800], ["sunset.png", 0, 2104300]],
};

Backend.listSampleFolder = function (path, showHidden) {

    const folderPath = path || Backend.SAMPLE_HOME;
    const sampleEntries = Backend.SAMPLE_FOLDERS[folderPath] || [];

    const entries = sampleEntries
        .filter(function (item) { return showHidden || !item[0].startsWith("."); })
        .map(function (item, index) {
            return {
                name: item[0],
                path: Backend.joinPath(folderPath, item[0]),
                isFolder: Boolean(item[1]),
                size: item[2] || 0,
                modified: Backend.SAMPLE_TIME - index * Backend.SAMPLE_TIME_STEP,
            };
        });

    return Promise.resolve({
        path: folderPath,
        parent: Backend.parentOf(folderPath),
        crumbs: Backend.crumbsOf(folderPath),
        entries: entries,
        total: entries.length,
        millis: 0,
    });

};

Backend.joinPath = function (folderPath, name) {
    if (folderPath == "/") return "/" + name;
    return folderPath + "/" + name;
};

// "/Users/you" -> "/Users"; the root has no parent
Backend.parentOf = function (folderPath) {
    if (folderPath == "/") return null;
    return folderPath.slice(0, folderPath.lastIndexOf("/")) || "/";
};

// "/Users/you" -> [{ name: "/", path: "/" }, { name: "Users", path: "/Users" }, { name: "you", path: "/Users/you" }]
Backend.crumbsOf = function (folderPath) {
    const crumbs = [{ name: "/", path: "/" }];
    folderPath.split("/").filter(Boolean).forEach(function (name) {
        const parentPath = crumbs[crumbs.length - 1].path;
        crumbs.push({ name: name, path: Backend.joinPath(parentPath, name) });
    });
    return crumbs;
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

// *** A SAMPLE MEASURE (in a browser): the events of sizes.rs, a folder every SAMPLE_MEASURE_STEP ms

Backend.SAMPLE_MEASURE_STEP = 400; // ms
Backend.sampleListeners = {}; // event name -> handler
Backend.sampleMeasure = null; // { job, files, bytes, timer, steps }

Backend.emitSample = function (eventName, payload) {
    const handler = Backend.sampleListeners[eventName];
    if (handler) handler(payload);
};

// The files in a sample folder and in every folder inside it (the hidden ones too, as sizes.rs counts them)
Backend.countSampleFiles = function (path) {
    const total = { files: 0, bytes: 0 };
    (Backend.SAMPLE_FOLDERS[path] || []).forEach(function (item) {
        const isFolder = Boolean(item[1]);
        const inside = isFolder ? Backend.countSampleFiles(Backend.joinPath(path, item[0])) : { files: 1, bytes: item[2] };
        total.files += inside.files;
        total.bytes += inside.bytes;
    });
    return total;
};

Backend.measureSampleFolders = function (path, job) {

    Backend.stopSampleMeasure();
    const items = Backend.SAMPLE_FOLDERS[path] || [];
    const folderPaths = items
        .filter(function (item) { return item[1]; })
        .map(function (item) { return Backend.joinPath(path, item[0]); });
    const ownFiles = items.filter(function (item) { return !item[1]; });
    const ownBytes = ownFiles.reduce(function (sum, item) { return sum + item[2]; }, 0);
    const measure = { job: job, files: ownFiles.length, bytes: ownBytes, timer: null, steps: 0 };
    Backend.sampleMeasure = measure;

    const measureNext = function () {
        if (measure.steps == folderPaths.length) {
            Backend.endSampleMeasure(false);
            return;
        }
        const inside = Backend.countSampleFiles(folderPaths[measure.steps]);
        measure.files += inside.files;
        measure.bytes += inside.bytes;
        Backend.emitSample("measure-progress", { job: job, files: measure.files, bytes: measure.bytes });
        Backend.emitSample("measure-folder", { job: job, path: folderPaths[measure.steps], files: inside.files, bytes: inside.bytes, skipped: 0 });
        measure.steps++;
        measure.timer = setTimeout(measureNext, Backend.SAMPLE_MEASURE_STEP);
    };

    measure.timer = setTimeout(measureNext, Backend.SAMPLE_MEASURE_STEP);
    return Promise.resolve(null);

};

Backend.stopSampleMeasure = function () {
    if (Backend.sampleMeasure) Backend.endSampleMeasure(true);
    return Promise.resolve(null);
};

Backend.endSampleMeasure = function (isStopped) {
    const measure = Backend.sampleMeasure;
    clearTimeout(measure.timer);
    Backend.sampleMeasure = null;
    const millis = measure.steps * Backend.SAMPLE_MEASURE_STEP;
    Backend.emitSample("measure-done", { job: measure.job, files: measure.files, bytes: measure.bytes, skipped: 0, millis: millis, stopped: isStopped, error: null });
};
