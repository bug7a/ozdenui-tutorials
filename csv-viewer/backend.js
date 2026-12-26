/* Bismillah */

/*

backend.js - Long Table

BACKEND: the bridge between the page and the Rust side of the app (src-tauri/src/table.rs, theme.rs).

- In the app (cargo tauri dev, or the built app): window.__TAURI__.core.invoke() runs a command of Rust and gives a
  promise of its answer. An Err of Rust rejects the promise with its text. Backend.listen() gets the events of Rust.
- In a browser (node _basic/tools/serve.js): a sample file of five million made-up rides, made row by row from the
  number of the row, and a sample count, so the page can be drawn and tried without Rust. Backend.isInApp() tells which.

A NEW COMMAND: write it in Rust (src-tauri/src/), add it to generate_handler! in main.rs, then add a function here.
A name of two words is written in two ways: first_rows in Rust is firstRows in the page (serde renames it).

Made from the Tauri Starter of OzdenUI: https://bug7a.github.io/ozdenui-tauri-template/
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const Backend = {};

Backend.isInApp = function () {
    return Boolean(window.__TAURI__);
};

// Opens a CSV file (only reads it). job: a number of the page, it comes back in the events of the count.
// The answer: { job, path, name, size, delimiter, header: [..], firstRows: [[..], ..], rows, done, millis, error }
// rows: the rows counted so far (done: the count is over; then millis is its time).
Backend.openFile = function (path, job) {
    if (!Backend.isInApp()) return Backend.openSampleFile(path, job);
    return window.__TAURI__.core.invoke("open_file", { path: path, job: job });
};
// USAGE: Backend.openFile("C:\\rides.csv", 1).then(showFile).catch(showError)

// The rows start .. start + count of the open file (row 0: the first row under the header).
// The answer: { job, start, rows: [[cell, ..], ..] } (fewer rows at the end of the file)
Backend.readRows = function (job, start, count) {
    if (!Backend.isInApp()) return Backend.readSampleRows(job, start, count);
    return window.__TAURI__.core.invoke("read_rows", { job: job, start: start, count: count });
};

// THE SEARCH (src-tauri/src/find.rs): starts at once, the found rows come with events ("find-progress"
// { find, found, bytes, size }, "find-done" { find, found, millis, error }). find: a number of the page for this search.
// column: -1 every column, 0.. one column. condition: null, or { column, kind: "over" | "under" | "between", from, to }.
Backend.findRows = function (job, find, text, column, condition) {
    if (!Backend.isInApp()) return Backend.findSampleRows(find, text, column, condition);
    return window.__TAURI__.core.invoke("find_rows", { job: job, find: find, text: text, column: column, condition: condition });
};

// The found rows start .. start + count. The answer: { find, start, rows: [{ row, cells }] } (row: in the file, from 0)
Backend.readFound = function (find, start, count) {
    if (!Backend.isInApp()) return Backend.readSampleFound(find, start, count);
    return window.__TAURI__.core.invoke("read_found", { find: find, start: start, count: count });
};

Backend.stopFind = function () {
    if (!Backend.isInApp()) return Backend.stopSampleFind();
    return window.__TAURI__.core.invoke("stop_find");
};

// handler(payload) runs for every event of this name that Rust sends: "count-progress" { job, rows, bytes, size },
// "count-done" { job, rows, millis, error }. USAGE: Backend.listen("count-done", showCountDone)
Backend.listen = function (eventName, handler) {
    if (!Backend.isInApp()) {
        Backend.sampleListeners[eventName] = handler;
        return;
    }
    window.__TAURI__.event.listen(eventName, function (event) {
        handler(event.payload);
    });
};

// A file dropped on the window: handler(path). (Tauri sends the drop as the event "tauri://drag-drop".)
Backend.onFileDrop = function (handler) {
    if (!Backend.isInApp()) return;
    window.__TAURI__.event.listen("tauri://drag-drop", function (event) {
        const paths = (event.payload && event.payload.paths) || [];
        if (paths.length > 0) handler(paths[0]);
    });
};

// The file dialog of the system (tauri-plugin-dialog). The answer: the path of the chosen file, or null (Cancel).
Backend.chooseFile = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_PATH);
    return window.__TAURI__.dialog.open({
        multiple: false,
        directory: false,
        title: "Open a CSV file",
        filters: [
            { name: "CSV files", extensions: ["csv", "tsv", "txt"] },
            { name: "All files", extensions: ["*"] },
        ],
    });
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

// *** THE SAMPLE FILE (in a browser): the rides of src-tauri/examples/make-rides.rs, made up again from the row number

Backend.SAMPLE_PATH = "C:\\Users\\you\\AppData\\Local\\Temp\\long-table\\rides.csv";
Backend.SAMPLE_ROWS = 5000000;
Backend.SAMPLE_SIZE = 383200000; // bytes
Backend.SAMPLE_COUNT_TIME = 1800; // ms: the sample count lasts this long
Backend.SAMPLE_COUNT_STEP = 120; // ms between two events
Backend.SAMPLE_HEADER = ["ride", "start", "from", "to", "bicycle", "minutes", "price", "note"];
Backend.SAMPLE_STATIONS = ["Velmora Pier", "Tarrowind Square", "Quillmere Gate", "Osbrank Market", "Fennoway Park", "Lirrabel Bridge", "Corvanne Steps", "Haskelow Yard", "Mirrowdale Hill", "Pennistrel Locks"];
Backend.SAMPLE_NOTES = ["Bell was loose", "Seat too low, raised it", "Rider said the chain \"jumped\" twice", "Returned with a flat tyre"];
Backend.SAMPLE_FIRST_START = Date.UTC(2024, 3, 1, 5, 30);
Backend.sampleListeners = {}; // event name -> handler
Backend.sampleCount = null; // { job, timer, started }

// The same number for the same row and seed (a small hash)
Backend.sampleDice = function (row, seed) {
    let value = (row * 2654435761 + seed * 40503) >>> 0;
    value = Math.imul(value ^ (value >>> 15), 2246822519) >>> 0;
    value = Math.imul(value ^ (value >>> 13), 3266489917) >>> 0;
    return (value ^ (value >>> 16)) >>> 0;
};

Backend.sampleRow = function (index) {
    const dice = function (seed, count) { return Backend.sampleDice(index, seed) % count; };
    const stations = Backend.SAMPLE_STATIONS;
    const start = new Date(Backend.SAMPLE_FIRST_START + index * 12500);
    const two = basic.twoDigitFormat;
    const startText = start.getUTCFullYear() + "-" + two(start.getUTCMonth() + 1) + "-" + two(start.getUTCDate()) + " " + two(start.getUTCHours()) + ":" + two(start.getUTCMinutes()) + ":" + two(start.getUTCSeconds());
    const minutes = 3 + dice(3, 40);
    const price = Math.min(1500, 100 + minutes * 20);
    const note = dice(5, 40) == 0 ? Backend.SAMPLE_NOTES[dice(6, Backend.SAMPLE_NOTES.length)] : "";
    const bicycle = String(1 + dice(4, 1200)).padStart(4, "0");
    return [String(index + 1), startText, stations[dice(1, stations.length)], stations[dice(2, stations.length)], bicycle, String(minutes), (price / 100).toFixed(2), note];
};

Backend.sampleRows = function (start, count) {
    const end = Math.min(Backend.SAMPLE_ROWS, start + count);
    const rows = [];
    for (let index = start; index < end; index++) rows.push(Backend.sampleRow(index));
    return rows;
};

Backend.emitSample = function (eventName, payload) {
    const handler = Backend.sampleListeners[eventName];
    if (handler) handler(payload);
};

Backend.countedSampleRows = function () {
    const count = Backend.sampleCount;
    if (!count) return Backend.SAMPLE_ROWS;
    const part = Math.min(1, (Date.now() - count.started) / Backend.SAMPLE_COUNT_TIME);
    return Math.floor(Backend.SAMPLE_ROWS * part);
};

Backend.openSampleFile = function (path, job) {
    if (Backend.sampleCount) clearInterval(Backend.sampleCount.timer);
    const count = { job: job, started: Date.now(), timer: null };
    Backend.sampleCount = count;
    count.timer = setInterval(function () {
        const rows = Backend.countedSampleRows();
        if (rows < Backend.SAMPLE_ROWS) {
            Backend.emitSample("count-progress", { job: job, rows: rows, bytes: Math.round(Backend.SAMPLE_SIZE * rows / Backend.SAMPLE_ROWS), size: Backend.SAMPLE_SIZE });
            return;
        }
        clearInterval(count.timer);
        Backend.sampleCount = null;
        Backend.emitSample("count-done", { job: job, rows: rows, millis: Backend.SAMPLE_COUNT_TIME, error: null });
    }, Backend.SAMPLE_COUNT_STEP);
    return Promise.resolve({
        job: job,
        path: path,
        name: path.split(/[\\/]/).pop(),
        size: Backend.SAMPLE_SIZE,
        delimiter: ",",
        header: Backend.SAMPLE_HEADER,
        firstRows: Backend.sampleRows(0, 200),
        rows: 0,
        done: false,
        millis: 0,
        error: null,
    });
};

Backend.readSampleRows = function (job, start, count) {
    return Promise.resolve({ job: job, start: start, rows: Backend.sampleRows(start, count) });
};

// *** A SAMPLE SEARCH (in a browser): the same test as find.rs, over the sample rows, a part at every step

Backend.SAMPLE_FIND_STEP = 100000; // rows looked at in one step
Backend.sampleFind = null; // { find, found: [row], timer }

Backend.sampleCompare = function (cell, value) {
    const number = function (text) { const it = Number(String(text).trim().replace(",", ".")); return String(text).trim() !== "" && isFinite(it) ? it : null; };
    const a = number(cell);
    const b = number(value);
    if (b !== null) return a === null ? null : Math.sign(a - b);
    return cell.trim() < value.trim() ? -1 : cell.trim() > value.trim() ? 1 : 0;
};

Backend.samplePasses = function (cells, text, column, condition) {
    const holds = function (cell) { return (cell || "").toLowerCase().includes(text); };
    const hasText = !text || (column >= 0 ? holds(cells[column]) : cells.some(holds));
    if (!hasText || !condition) return hasText;
    const cell = cells[condition.column] || "";
    const from = condition.from.trim();
    const to = condition.to.trim();
    if (condition.kind == "over") return Backend.sampleCompare(cell, from) === 1;
    if (condition.kind == "under") return Backend.sampleCompare(cell, from) === -1;
    const low = Backend.sampleCompare(to, from) === -1 ? to : from;
    const high = low === to ? from : to;
    const above = [0, 1].includes(Backend.sampleCompare(cell, low));
    const isText = !isFinite(Number(high.replace(",", ".")));
    const below = [-1, 0].includes(Backend.sampleCompare(cell, high)) || (isText && cell.trim().startsWith(high));
    return above && below;
};

Backend.findSampleRows = function (find, text, column, condition) {
    Backend.stopSampleFind();
    const run = { find: find, found: [], timer: null };
    Backend.sampleFind = run;
    const lowerText = text.toLowerCase();
    const started = Date.now();
    let next = 0;
    const step = function () {
        const end = Math.min(Backend.SAMPLE_ROWS, next + Backend.SAMPLE_FIND_STEP);
        for (let index = next; index < end; index++) {
            if (Backend.samplePasses(Backend.sampleRow(index), lowerText, column, condition)) run.found.push(index);
        }
        next = end;
        if (next < Backend.SAMPLE_ROWS) {
            Backend.emitSample("find-progress", { find: find, found: run.found.length, bytes: Math.round(Backend.SAMPLE_SIZE * next / Backend.SAMPLE_ROWS), size: Backend.SAMPLE_SIZE });
            run.timer = setTimeout(step, 0);
            return;
        }
        Backend.emitSample("find-done", { find: find, found: run.found.length, millis: Date.now() - started, error: null });
    };
    run.timer = setTimeout(step, 0);
    return Promise.resolve(null);
};

Backend.readSampleFound = function (find, start, count) {
    const run = Backend.sampleFind;
    if (!run || run.find != find) return Promise.reject("Another search runs");
    const rows = run.found.slice(start, start + count).map(function (row) { return { row: row, cells: Backend.sampleRow(row) }; });
    return Promise.resolve({ find: find, start: start, rows: rows });
};

Backend.stopSampleFind = function () {
    if (Backend.sampleFind) clearTimeout(Backend.sampleFind.timer);
    return Promise.resolve(null);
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
