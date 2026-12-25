/* Bismillah */

/*

backend.js - Small Copies

BACKEND: the bridge between the page and the Rust side of the app (the ONLY file that calls window.__TAURI__).

- In the app (cargo tauri dev, or the built app): window.__TAURI__.core.invoke() runs a command of src-tauri/src/
  (copies.rs, theme.rs) and gives a promise of its answer. An Err of Rust rejects the promise.
  Backend.listen() gets the events that Rust sends, Backend.onDrop() the files dropped on the window.
- In a browser (node _basic/tools/serve.js, node _basic/tools/check.js): a sample job with sample photos, so the page
  can be drawn and tried without Rust. Backend.isInApp() tells which one.

Made with the Tauri template of OzdenUI: https://bug7a.github.io/ozdenui-tauri-template/
Started Date: December 2026

*/

"use strict";

const Backend = {};

Backend.isInApp = function () {
    return Boolean(window.__TAURI__);
};

// handler(payload) runs for every event of this name that Rust sends. USAGE: Backend.listen("copies-done", showDone)
Backend.listen = function (eventName, handler) {
    if (!Backend.isInApp()) {
        Backend.sampleListeners[eventName] = handler;
        return;
    }
    window.__TAURI__.event.listen(eventName, function (event) {
        handler(event.payload);
    });
};

// THE JOB (src-tauri/src/copies.rs): small copies of the photos of paths (files and folders), for a target:
// { folderName: "small for email", maxWidth: 1600, maxHeight: 1600, quality: 75 }. The answer comes at once; the
// photos come as events: "copies-plan", "copies-working", "copies-photo", "copies-done" (job: a number of the page, it
// comes back in every event of the job).
Backend.makeCopies = function (paths, target, job) {
    if (!Backend.isInApp()) return Backend.makeSampleCopies(paths, target, job);
    return window.__TAURI__.core.invoke("make_copies", { paths: paths, target: target, job: job });
};

Backend.stopCopies = function () {
    if (!Backend.isInApp()) return Backend.stopSampleCopies();
    return window.__TAURI__.core.invoke("stop_copies");
};

// The new folder in Finder (Explorer, the file manager), selected. Rust opens only a folder it made.
Backend.showFolder = function (path) {
    if (!Backend.isInApp()) return Promise.resolve(null);
    return window.__TAURI__.core.invoke("show_folder", { path: path });
};

// THE COMPARE VIEW (copies.rs: compare_picture): a picture of a finished photo of a job, side "original" (the photo,
// twice the size of its copy at most, as a PNG) or "copy" (the file of the copy as it is). The answer: an address for
// an <img>: a blob: address in the app (give it back with Backend.forgetPicture), a file of samples/ in a browser.
Backend.comparePicture = function (job, index, side) {
    if (!Backend.isInApp()) return Backend.sampleComparePicture(job, index, side);
    return window.__TAURI__.core.invoke("compare_picture", { job: job, index: index, side: side })
        .then(function (bytes) {
            // WHY a blob: the bytes come as an ArrayBuffer, without the size of a text that a data: address would have
            return URL.createObjectURL(new Blob([bytes]));
        });
};

Backend.forgetPicture = function (address) {
    if (address && address.startsWith("blob:")) URL.revokeObjectURL(address);
};

// THE DIALOGS of the system (tauri-plugin-dialog). The answer: a list of paths, or null when Cancel was pressed.
Backend.PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "heic", "heif", "tif", "tiff", "bmp"];

Backend.choosePhotos = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_DROP);
    const filters = [{ name: "Photos", extensions: Backend.PHOTO_EXTENSIONS }];
    return window.__TAURI__.dialog.open({ multiple: true, directory: false, filters: filters, title: "Choose photos" })
        .then(Backend.toList);
};

Backend.chooseFolder = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_DROP);
    return window.__TAURI__.dialog.open({ directory: true, title: "Choose a folder of photos" }).then(Backend.toList);
};

Backend.toList = function (answer) {
    if (!answer) return null;
    return Array.isArray(answer) ? answer : [answer];
};

// FILES DROPPED ON THE WINDOW: handler({ type, paths }) with type "enter", "over", "drop" or "leave".
// WHY the drag-drop event of Tauri, not the drop event of the page: only it gives the paths of the files.
Backend.onDrop = function (handler) {
    if (!Backend.isInApp()) {
        Backend.sampleListeners["drag-drop"] = handler;
        return;
    }
    window.__TAURI__.webview.getCurrentWebview().onDragDropEvent(function (event) {
        handler({ type: event.payload.type, paths: event.payload.paths || [] });
    });
};

// THE THEME (src-tauri/src/theme.rs): "system", "light" or "dark". Rust keeps the choice, so the window opens in its
// color at the next start. theme.js has the button and draws the page again.
Backend.getTheme = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.getSampleTheme());
    return window.__TAURI__.core.invoke("get_theme");
};

Backend.setTheme = function (theme) {
    if (!Backend.isInApp()) return Backend.setSampleTheme(theme);
    return window.__TAURI__.core.invoke("set_theme", { theme: theme });
};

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

// *** A SAMPLE JOB (in a browser): the events of copies.rs, a photo every SAMPLE_STEP ms

Backend.SAMPLE_STEP = 300; // ms
Backend.SAMPLE_DROP = ["/Users/you/Pictures/Holiday"];
Backend.sampleListeners = {}; // event name -> handler
Backend.sampleJob = null; // { job, timer, step, done, files }
Backend.SAMPLE_FOLDER = "samples/"; // made by src-tauri/examples/make-samples.rs from six real photos
Backend.sampleFiles = {}; // job -> index -> { original, copy }: the pictures of the compare view
// Backend.SAMPLE_PHOTOS is in ui/samples/samples.js:
// [name, bytes, width, height, { email: [bytes, width, height], web: [...], screen: [...] }], measured on the whole photos

// The sample of a target: its key in samples.js
Backend.sampleKeyOf = function (target) {
    if (target.maxWidth >= 3840) return "screen";
    return target.maxWidth >= 1920 ? "web" : "email";
};

Backend.emitSample = function (eventName, payload) {
    const handler = Backend.sampleListeners[eventName];
    if (handler) handler(payload);
};

Backend.makeSampleCopies = function (paths, target, job) {

    Backend.stopSampleCopies();
    const home = paths[0];
    const folder = home + " (" + target.folderName + ")";
    const photos = Backend.SAMPLE_PHOTOS.map(function (item, index) {
        return { index: index, name: item[0], bytes: item[1] };
    });
    const sample = { job: job, timer: null, step: 0, files: [] };
    sample.done = { job: job, folder: folder, made: 0, kept: 0, failed: 0, bytesBefore: 0, bytesAfter: 0, millis: 0, stopped: false, error: null };
    Backend.sampleJob = sample;
    Backend.sampleFiles = {};
    Backend.sampleFiles[job] = sample.files;

    setTimeout(function () {
        Backend.emitSample("copies-plan", { job: job, folder: folder, photos: photos, others: 0 });
        Backend.emitSample("copies-working", { job: job, index: 0 });
    }, 0);

    const makeNext = function () {
        const index = sample.step;
        const item = Backend.SAMPLE_PHOTOS[index];
        Backend.emitSample("copies-photo", Backend.samplePhotoEvent(job, index, item, target, sample));
        sample.step++;
        if (sample.step == Backend.SAMPLE_PHOTOS.length) {
            Backend.endSampleCopies(false);
            return;
        }
        Backend.emitSample("copies-working", { job: job, index: sample.step });
        sample.timer = setTimeout(makeNext, Backend.SAMPLE_STEP);
    };
    sample.timer = setTimeout(makeNext, Backend.SAMPLE_STEP);
    return Promise.resolve(null);

};

// The numbers of the real copy (samples.js); its pictures are the small samples of the photo and of its copy
Backend.samplePhotoEvent = function (job, index, item, target, sample) {
    const key = Backend.sampleKeyOf(target);
    const made = item[4][key];
    const stem = item[0].replace(/\.[^.]+$/, "");
    const done = sample.done;
    done.made++;
    done.bytesBefore += item[1];
    done.bytesAfter += made[0];
    const copyFile = Backend.SAMPLE_FOLDER + stem + "-" + key + ".jpg";
    sample.files[index] = { original: Backend.SAMPLE_FOLDER + stem + ".jpg", copy: copyFile };
    return { job: job, index: index, state: "made", bytes: made[0], width: made[1], height: made[2], fromWidth: item[2], fromHeight: item[3], thumb: copyFile, file: stem + ".jpg", error: null };
};

Backend.sampleComparePicture = function (job, index, side) {
    const files = (Backend.sampleFiles[job] || [])[index];
    if (!files) return Promise.reject("This photo has no copy");
    return Promise.resolve(files[side]);
};

Backend.stopSampleCopies = function () {
    if (Backend.sampleJob) Backend.endSampleCopies(true);
    return Promise.resolve(null);
};

Backend.endSampleCopies = function (isStopped) {
    const sample = Backend.sampleJob;
    clearTimeout(sample.timer);
    Backend.sampleJob = null;
    sample.done.stopped = isStopped;
    sample.done.millis = sample.step * Backend.SAMPLE_STEP;
    // (an event of the job that comes after the stop is dropped by the page: its photo is not made)
    setTimeout(function () { Backend.emitSample("copies-done", sample.done); }, 0);
};
