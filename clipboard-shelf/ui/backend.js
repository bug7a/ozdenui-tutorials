/* Bismillah */

/*

backend.js - Copy Shelf (made with the Tauri Starter of OzdenUI)

BACKEND: the bridge between the page and the Rust side of the app.

- In the app (cargo tauri dev, or the built app): window.__TAURI__.core.invoke() runs a command of
  src-tauri/src/ (a #[tauri::command]) and gives a promise of its answer. An Err of Rust rejects the promise.
- In a browser (node _basic/tools/serve.js): a sample shelf, the same as the one of src-tauri/src/shelf.rs, so the page
  can be drawn and tried without Rust. Backend.isInApp() tells which one.

Every command of the shelf answers with the whole shelf, newest first:
[{ id, kind: "text" | "link" | "color" | "picture", text, picture, width, height, copiedAt, pinned }]

A NEW COMMAND: write it in Rust (src-tauri/src/), add it to generate_handler! in main.rs, then add a function here:
Backend.readNote = function (path) {
    return window.__TAURI__.core.invoke("read_note", { path: path });
};

*/

"use strict";

const Backend = {};

Backend.isInApp = function () {
    return Boolean(window.__TAURI__);
};

Backend.invoke = function (command, args) {
    return window.__TAURI__.core.invoke(command, args);
};

// *** THE SHELF (src-tauri/src/shelf.rs)

Backend.listClips = function () {
    if (!Backend.isInApp()) return Backend.changeSampleShelf(function () {});
    return Backend.invoke("list_clips");
};
// USAGE: Backend.listClips().then(showShelf).catch(showError)

// The thing is ready to paste again: it becomes the newest. FOR NOW the clipboard of the system is not written.
Backend.useClip = function (id) {
    if (!Backend.isInApp()) return Backend.changeSampleShelf(function (clips) { Backend.findSample(clips, id).copiedAt = Date.now(); });
    return Backend.invoke("use_clip", { id: id });
};

Backend.setPinned = function (id, pinned) {
    if (!Backend.isInApp()) return Backend.changeSampleShelf(function (clips) { Backend.findSample(clips, id).pinned = pinned; });
    return Backend.invoke("set_pinned", { id: id, pinned: pinned });
};

Backend.removeClip = function (id) {
    if (!Backend.isInApp()) return Backend.changeSampleShelf(function (clips) { Backend.removeSample(clips, id); });
    return Backend.invoke("remove_clip", { id: id });
};

// Undo of removeClip(): the thing comes back in its old place
Backend.restoreClip = function (clip) {
    if (!Backend.isInApp()) return Backend.changeSampleShelf(function (clips) { Backend.restoreSample(clips, clip); });
    return Backend.invoke("restore_clip", { clip: clip });
};

// *** THE THEME (src-tauri/src/theme.rs): "system", "light" or "dark". Rust keeps the choice, so the window opens in
// its color at the next start. theme.js has the button and draws the page again.

Backend.getTheme = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.getSampleTheme());
    return Backend.invoke("get_theme");
};

Backend.setTheme = function (theme) {
    if (!Backend.isInApp()) return Backend.setSampleTheme(theme);
    return Backend.invoke("set_theme", { theme: theme });
};
// USAGE: Backend.setTheme("dark").then(Theme.follow)

// Is the page dark now? The page follows its window, and the window follows the system or the choice.
Backend.DARK_LOOK = window.matchMedia("(prefers-color-scheme: dark)");
Backend.isDark = function () {
    const sampleTheme = Backend.isInApp() ? "system" : Backend.getSampleTheme();
    if (sampleTheme != "system") return sampleTheme == "dark";
    return Backend.DARK_LOOK.matches;
};

// *** A SAMPLE SHELF (in a browser): the samples of shelf.rs, kept until the page is loaded again

Backend.MINUTE = 60 * 1000;
Backend.HOUR = 60 * Backend.MINUTE;

// [kind, text, picture, width, height, how long ago it was copied (ms), pinned]
Backend.SAMPLES = [
    ["link", "https://github.com/bug7a/basic.js", null, 0, 0, Backend.MINUTE / 2, false],
    ["color", "#2F6FED", null, 0, 0, 3 * Backend.MINUTE, false],
    ["text", "Thanks for the quick reply! I will send the signed contract on Monday morning.", null, 0, 0, 6 * Backend.MINUTE, false],
    ["picture", "Screenshot 14.02", "samples/screenshot.svg", 1440, 900, 12 * Backend.MINUTE, false],
    ["text", "TR33 0006 1005 1978 6457 8413 26", null, 0, 0, 25 * Backend.MINUTE, true],
    ["link", "https://www.figma.com/file/k2Lp9/Onboarding-flow?node-id=12-80", null, 0, 0, 40 * Backend.MINUTE, false],
    ["color", "#F2A541", null, 0, 0, 55 * Backend.MINUTE, false],
    ["text", "npm create basicjs@latest my-app -- --template tauri", null, 0, 0, 2 * Backend.HOUR, false],
    ["picture", "sunset.jpg", "samples/sunset.svg", 1200, 800, 3 * Backend.HOUR, false],
    ["text", "hello@example.com", null, 0, 0, 5 * Backend.HOUR, true],
    ["color", "#1E9E6A", null, 0, 0, 7 * Backend.HOUR, false],
    ["text", "Meeting notes\n- the launch moves to the 14th\n- Ayse writes the release text\n- the icons are done", null, 0, 0, 22 * Backend.HOUR, false],
    ["picture", "logo.png", "samples/logo.svg", 512, 512, 26 * Backend.HOUR, true],
    ["link", "https://tauri.app/start/", null, 0, 0, 30 * Backend.HOUR, false],
];

Backend.makeSampleShelf = function () {
    const now = Date.now();
    return Backend.SAMPLES.map(function (sample, index) {
        return {
            id: index + 1,
            kind: sample[0],
            text: sample[1],
            picture: sample[2],
            width: sample[3],
            height: sample[4],
            copiedAt: now - sample[5],
            pinned: sample[6],
        };
    });
};

Backend.sampleShelf = Backend.makeSampleShelf();

// As Shelf::change() of shelf.rs: the change, then the shelf newest first (a copy, as if it came from Rust)
Backend.changeSampleShelf = function (change) {
    try {
        change(Backend.sampleShelf);
    } catch (error) {
        return Promise.reject(error.message);
    }
    Backend.sampleShelf.sort(function (a, b) { return b.copiedAt - a.copiedAt; });
    return Promise.resolve(Backend.sampleShelf.map(function (clip) { return Object.assign({}, clip); }));
};

Backend.findSample = function (clips, id) {
    const clip = clips.find(function (kept) { return kept.id == id; });
    if (!clip) throw new Error("The thing " + id + " is not on the shelf any more");
    return clip;
};

Backend.removeSample = function (clips, id) {
    const index = clips.indexOf(Backend.findSample(clips, id));
    clips.splice(index, 1);
};

Backend.restoreSample = function (clips, clip) {
    const isThere = clips.some(function (kept) { return kept.id == clip.id; });
    if (!isThere) clips.push(Object.assign({}, clip));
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
