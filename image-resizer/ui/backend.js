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
Backend.sampleJob = null; // { job, timer, step, done }

// [name, bytes, width, height]: what the sample folder has
Backend.SAMPLE_PHOTOS = [
    ["IMG_0412.HEIC", 2861000, 4032, 3024], ["IMG_0413.HEIC", 3104000, 3024, 4032], ["IMG_0418.jpg", 5240000, 4032, 3024],
    ["Beach/DSC_1021.jpg", 9876000, 6000, 4000], ["Beach/DSC_1022.jpg", 10230000, 6000, 4000],
    ["Beach/DSC_1030.jpg", 8410000, 4000, 6000], ["Beach/sunset panorama.jpg", 14650000, 12000, 3000],
    ["Market/IMG_0450.jpg", 4380000, 4032, 3024], ["Market/IMG_0451.jpg", 4120000, 4032, 3024],
    ["Market/spices.png", 18200000, 4032, 3024], ["Market/IMG_0462.jpg", 4990000, 3024, 4032],
    ["map screenshot.png", 912000, 1280, 960], ["old scan.tif", 31400000, 5100, 3300], ["camera/DSC_2001.NEF", 25100000, 0, 0],
];
Backend.SAMPLE_COLORS = [["#F2B25C", "#D9534F"], ["#6FB7E9", "#2F6FED"], ["#8FD19E", "#2E8B57"], ["#F7D774", "#E07A5F"]];

Backend.emitSample = function (eventName, payload) {
    const handler = Backend.sampleListeners[eventName];
    if (handler) handler(payload);
};

// The size inside the target, never bigger (fit of copies.rs)
Backend.fitSample = function (width, height, target) {
    const scale = Math.min(target.maxWidth / width, target.maxHeight / height);
    if (scale >= 1) return [width, height];
    return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
};

// A small picture of a sample photo: a sky, a sun and a hill in two colors
Backend.sampleThumb = function (index) {
    const canvas = document.createElement("canvas");
    canvas.width = 88;
    canvas.height = 88;
    const pen = canvas.getContext("2d");
    const colors = Backend.SAMPLE_COLORS[index % Backend.SAMPLE_COLORS.length];
    const sky = pen.createLinearGradient(0, 0, 0, 88);
    sky.addColorStop(0, colors[0]);
    sky.addColorStop(1, colors[1]);
    pen.fillStyle = sky;
    pen.fillRect(0, 0, 88, 88);
    pen.fillStyle = "rgba(255, 255, 255, 0.85)";
    pen.beginPath();
    pen.arc(26 + (index * 13) % 40, 30, 10, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "rgba(0, 0, 0, 0.28)";
    pen.beginPath();
    pen.moveTo(0, 88);
    pen.quadraticCurveTo(44, 40 + (index * 7) % 20, 88, 70);
    pen.lineTo(88, 88);
    pen.fill();
    return canvas.toDataURL("image/jpeg", 0.8);
};

Backend.makeSampleCopies = function (paths, target, job) {

    Backend.stopSampleCopies();
    const home = paths[0];
    const folder = home + " (" + target.folderName + ")";
    const photos = Backend.SAMPLE_PHOTOS.map(function (item, index) {
        return { index: index, name: item[0], bytes: item[1] };
    });
    const sample = { job: job, timer: null, step: 0 };
    sample.done = { job: job, folder: folder, made: 0, kept: 0, failed: 0, bytesBefore: 0, bytesAfter: 0, millis: 0, stopped: false, error: null };
    Backend.sampleJob = sample;

    setTimeout(function () {
        Backend.emitSample("copies-plan", { job: job, folder: folder, photos: photos, others: 3 });
        Backend.emitSample("copies-working", { job: job, index: 0 });
    }, 0);

    const makeNext = function () {
        const index = sample.step;
        const item = Backend.SAMPLE_PHOTOS[index];
        Backend.emitSample("copies-photo", Backend.samplePhotoEvent(job, index, item, target, sample.done));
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

Backend.samplePhotoEvent = function (job, index, item, target, done) {
    const name = item[0];
    const file = name.split("/").pop();
    if (!item[2]) {
        done.failed++;
        return { job: job, index: index, state: "failed", bytes: 0, width: 0, height: 0, fromWidth: 0, fromHeight: 0, thumb: "", file: "", error: "A raw file of a camera (NEF) can not be read: export it as a JPEG first" };
    }
    const size = Backend.fitSample(item[2], item[3], target);
    const pixelShare = (size[0] * size[1]) / (item[2] * item[3]);
    // About what a JPEG of this quality weighs: 0.3 bytes a pixel at 75, more at a higher quality, more for a busy photo
    const detail = 0.75 + (index * 37 % 50) / 100;
    const bytes = Math.round(size[0] * size[1] * (0.08 + target.quality * target.quality / 25000) * detail);
    const isKept = pixelShare == 1 && bytes >= item[1];
    const newBytes = isKept ? item[1] : bytes;
    if (isKept) done.kept++;
    else done.made++;
    done.bytesBefore += item[1];
    done.bytesAfter += newBytes;
    const newFile = isKept ? file : file.replace(/\.[^.]+$/, ".jpg");
    return { job: job, index: index, state: isKept ? "kept" : "made", bytes: newBytes, width: size[0], height: size[1], fromWidth: item[2], fromHeight: item[3], thumb: Backend.sampleThumb(index), file: newFile, error: null };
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
