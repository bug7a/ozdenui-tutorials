/* Bismillah */

/*

backend.js - Copy Shelf (made with the Tauri Starter of OzdenUI)

BACKEND: the bridge between the page and the Rust side of the app.

- In the app (cargo tauri dev, or the built app): window.__TAURI__.core.invoke() runs a command of
  src-tauri/src/ (a #[tauri::command]) and gives a promise of its answer. An Err of Rust rejects the promise.
  Backend.listen() gets the events that Rust sends (app.emit() in Rust).
- In a browser (node _basic/tools/serve.js): a sample shelf, the same as the one of the window check
  (src-tauri/src/shelf.rs), so the page can be drawn and tried without Rust. Backend.isInApp() tells which one.

Every command of the shelf answers with the whole shelf, newest first:
[{ id, kind: "text" | "link" | "color" | "picture", text, picture, width, height, copiedAt, pinned,
   secret: null | "key" | "card" | "code", expiresAt }]
The text of a secret never comes to the page: it is dots (PRIVACY.md). Rust puts it back on the clipboard by its id.

*/

"use strict";

const Backend = {};

Backend.isInApp = function () {
    return Boolean(window.__TAURI__);
};

Backend.invoke = function (command, args) {
    return window.__TAURI__.core.invoke(command, args);
};

// handler(payload) runs for every event of this name that Rust sends. USAGE: Backend.listen("shelf-changed", showShelf)
Backend.listen = function (eventName, handler) {
    if (!Backend.isInApp()) {
        Backend.sampleListeners[eventName] = handler;
        return;
    }
    window.__TAURI__.event.listen(eventName, function (event) {
        handler(event.payload);
    });
};

// *** THE SHELF (src-tauri/src/shelf.rs). A new copy, or a secret whose ten minutes are over: the event "shelf-changed"

Backend.listClips = function () {
    if (!Backend.isInApp()) return Backend.changeSampleShelf(function () {});
    return Backend.invoke("list_clips");
};
// USAGE: Backend.listClips().then(showShelf).catch(showError)

// The thing goes back on the clipboard, ready to paste, and becomes the newest
Backend.useClip = function (id) {
    if (!Backend.isInApp()) return Backend.changeSampleShelf(function (shelf) { Backend.findSample(shelf.clips, id).copiedAt = Date.now(); shelf.readyId = id; });
    return Backend.invoke("use_clip", { id: id });
};

// A secret can not be pinned: the answer is an error
Backend.setPinned = function (id, pinned) {
    if (!Backend.isInApp()) return Backend.changeSampleShelf(function (shelf) { Backend.pinSample(shelf.clips, id, pinned); });
    return Backend.invoke("set_pinned", { id: id, pinned: pinned });
};

Backend.removeClip = function (id) {
    if (!Backend.isInApp()) return Backend.changeSampleShelf(function (shelf) { Backend.moveSample(shelf.clips, shelf.removed, id); });
    return Backend.invoke("remove_clip", { id: id });
};

// Undo of removeClip(): the thing comes back in its old place
Backend.restoreClip = function (id) {
    if (!Backend.isInApp()) return Backend.changeSampleShelf(function (shelf) { Backend.moveSample(shelf.removed, shelf.clips, id); });
    return Backend.invoke("restore_clip", { id: id });
};

// { paused, notWatching: null or why the clipboard is not read }
Backend.getStatus = function () {
    if (!Backend.isInApp()) return Promise.resolve(Object.assign({}, Backend.sampleStatus));
    return Backend.invoke("get_status");
};

// Paused: nothing that is copied comes in
Backend.setPaused = function (paused) {
    if (!Backend.isInApp()) {
        Backend.sampleStatus.paused = paused;
        return Backend.getStatus();
    }
    return Backend.invoke("set_paused", { paused: paused });
};

// *** THE WINDOW (src-tauri/src/shell.rs): Escape, or a thing that was used, puts the shelf away; Ctrl + Shift + V
// brings it back (the event "shelf-shown"). The pause of the icon beside the clock comes as "status-changed".

Backend.hideWindow = function () {
    if (!Backend.isInApp()) return Promise.resolve();
    return Backend.invoke("hide_window");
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
Backend.SECRET_LIFETIME = 10 * Backend.MINUTE;
Backend.DOTS = "••••••••••••";
Backend.EXPIRY_LOOK_TIME = 1000; // ms: the sample shelf drops a secret whose ten minutes are over
Backend.sampleListeners = {}; // event name -> handler
Backend.sampleStatus = { paused: false, notWatching: "In a browser: sample things, your clipboard is not read" };

// [kind, text, picture, width, height, how long ago it was copied (ms), pinned, secret]
Backend.SAMPLES = [
    ["link", "https://github.com/bug7a/basic.js", null, 0, 0, Backend.MINUTE / 2, false, null],
    ["text", Backend.DOTS, null, 0, 0, 2 * Backend.MINUTE, false, "key"],
    ["color", "#2F6FED", null, 0, 0, 3 * Backend.MINUTE, false, null],
    ["text", "Thanks for the quick reply! I will send the signed contract on Monday morning.", null, 0, 0, 6 * Backend.MINUTE, false, null],
    ["picture", "Screenshot 14.02", "samples/screenshot.svg", 1440, 900, 12 * Backend.MINUTE, false, null],
    ["text", "TR33 0006 1005 1978 6457 8413 26", null, 0, 0, 25 * Backend.MINUTE, true, null],
    ["link", "https://www.figma.com/file/k2Lp9/Onboarding-flow?node-id=12-80", null, 0, 0, 40 * Backend.MINUTE, false, null],
    ["color", "#F2A541", null, 0, 0, 55 * Backend.MINUTE, false, null],
    ["text", "npm create basicjs@latest my-app -- --template tauri", null, 0, 0, 2 * Backend.HOUR, false, null],
    ["picture", "sunset.jpg", "samples/sunset.svg", 1200, 800, 3 * Backend.HOUR, false, null],
    ["text", "hello@example.com", null, 0, 0, 5 * Backend.HOUR, true, null],
    ["color", "#1E9E6A", null, 0, 0, 7 * Backend.HOUR, false, null],
    ["text", "Meeting notes\n- the launch moves to the 14th\n- Ayse writes the release text\n- the icons are done", null, 0, 0, 22 * Backend.HOUR, false, null],
    ["picture", "logo.png", "samples/logo.svg", 512, 512, 26 * Backend.HOUR, true, null],
    ["link", "https://tauri.app/start/", null, 0, 0, 30 * Backend.HOUR, false, null],
];

Backend.makeSampleShelf = function () {
    const now = Date.now();
    const clips = Backend.SAMPLES.map(function (sample, index) {
        const copiedAt = now - sample[5];
        return {
            id: index + 1,
            kind: sample[0],
            text: sample[1],
            picture: sample[2],
            width: sample[3],
            height: sample[4],
            copiedAt: copiedAt,
            pinned: sample[6],
            secret: sample[7],
            expiresAt: sample[7] ? copiedAt + Backend.SECRET_LIFETIME : null,
        };
    });
    // readyId: the thing on the clipboard (as if the newest sample was the last copy)
    return { clips: clips, removed: [], readyId: clips[0].id };
};

Backend.sampleShelf = Backend.makeSampleShelf();

// As Shelf::change() of shelf.rs: the change, the secrets whose time is over go, then the shelf newest first (a copy,
// as if it came from Rust)
Backend.changeSampleShelf = function (change) {
    try {
        change(Backend.sampleShelf);
    } catch (error) {
        return Promise.reject(error.message);
    }
    Backend.dropExpiredSamples();
    Backend.sampleShelf.clips.sort(function (a, b) { return b.copiedAt - a.copiedAt; });
    return Promise.resolve(Backend.sampleShelf.clips.map(function (clip) {
        return Object.assign({}, clip, { ready: clip.id == Backend.sampleShelf.readyId });
    }));
};

// True: a secret was dropped
Backend.dropExpiredSamples = function () {
    const isAlive = function (clip) { return !clip.expiresAt || clip.expiresAt > Date.now(); };
    const count = Backend.sampleShelf.clips.length + Backend.sampleShelf.removed.length;
    Backend.sampleShelf.clips = Backend.sampleShelf.clips.filter(isAlive);
    Backend.sampleShelf.removed = Backend.sampleShelf.removed.filter(isAlive);
    return Backend.sampleShelf.clips.length + Backend.sampleShelf.removed.length != count;
};

// The watch of watch.rs, in a browser: the event when a secret goes
Backend.watchSampleExpiry = function () {
    if (Backend.isInApp()) return;
    setInterval(function () {
        if (!Backend.dropExpiredSamples()) return;
        const handler = Backend.sampleListeners["shelf-changed"];
        if (handler) Backend.changeSampleShelf(function () {}).then(handler);
    }, Backend.EXPIRY_LOOK_TIME);
};

Backend.watchSampleExpiry();

Backend.findSample = function (clips, id) {
    const clip = clips.find(function (kept) { return kept.id == id; });
    if (!clip) throw new Error("The thing " + id + " is not on the shelf any more");
    return clip;
};

Backend.pinSample = function (clips, id, pinned) {
    const clip = Backend.findSample(clips, id);
    if (pinned && clip.secret) throw new Error("A secret can not be pinned: pinned things are written down");
    clip.pinned = pinned;
};

// From one list to the other: the shelf and the things thrown away (Undo)
Backend.moveSample = function (fromClips, toClips, id) {
    const clip = Backend.findSample(fromClips, id);
    fromClips.splice(fromClips.indexOf(clip), 1);
    toClips.push(clip);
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
