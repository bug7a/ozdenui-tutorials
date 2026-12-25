/* Bismillah */

/*

window-check.js - Small Copies (from the Tauri template of OzdenUI)

THE WINDOW CHECK: this script plays the page in the real window of the app and tells Rust what it saw.
Run it in src-tauri/:  cargo run --features window-check
Rust (src-tauri/src/check.rs) makes a check folder: window.CHECK.folder ("Holiday": big.jpg of 3200 x 2400, logo.png
with transparency, small.jpg of 640 x 480, notes.txt, Day 2/inside.jpg and, not on Windows, a folder whose name is an
HTML tag (window.CHECK.tagName) with tag.jpg in it) and window.CHECK.manyFolder (CHECK.manyPhotos photos, for Stop).
It runs this script when the page is loaded, prints its lines, checks that no file of those folders was changed, added
or removed, and closes the app. The exit code is 0 when no line failed.

A CHECK OF YOUR OWN: add a step to WindowCheck.run() below. A step waits for what the page shows
(await WindowCheck.until(...)) and says what it saw (WindowCheck.expect(...)).
It must not open a dialog of the system (or Finder): that waits for a person.
The last step chooses another theme, so the page is loaded again and this script runs a second time: the lines of the
first run come with it (WindowCheck.KEPT_KEY), and WindowCheck.runInNewLook() looks at the new page.

Started Date: December 2026
Webpage: https://bug7a.github.io/ozdenui-tauri-template/

*/

"use strict";

const WindowCheck = {};

WindowCheck.WAIT_LIMIT = 30000; // ms: the longest wait for one step (a job of photos in a debug build)
WindowCheck.WAIT_STEP = 50; // ms
WindowCheck.KEPT_KEY = "window-check"; // sessionStorage: { lines, failed, theme, rowCount } for the page in its other look
WindowCheck.kept = {}; // what a step leaves for the second run
WindowCheck.lines = [];
WindowCheck.failed = 0;
// WHY from check.rs: it keeps the errors of the page from its first line, also the ones while the page loaded
WindowCheck.pageErrors = window.CHECK_PAGE_ERRORS || [];

// USAGE: WindowCheck.expect(names.length == 2, "the folder has two entries")
WindowCheck.expect = function (isTrue, text) {
    WindowCheck.lines.push((isTrue ? "PASS " : "FAIL ") + text);
    if (!isTrue) WindowCheck.failed++;
};

// Waits until isReady() is true. A step that never comes is a FAIL line, and the check goes on.
WindowCheck.until = function (isReady, text) {
    return new Promise(function (resolve) {
        const started = Date.now();
        const look = function () {
            if (isReady()) return resolve(true);
            if (Date.now() - started > WindowCheck.WAIT_LIMIT) {
                WindowCheck.expect(false, "waited " + (WindowCheck.WAIT_LIMIT / 1000) + " s for: " + text);
                return resolve(false);
            }
            setTimeout(look, WindowCheck.WAIT_STEP);
        };
        look();
    });
};

// A style that the code of the page makes (basic.js and the components do) must pass the security policy
WindowCheck.isCodeStyleApplied = function () {
    const style = document.createElement("style");
    style.textContent = ".window-check-probe { width: 7px; }";
    const probe = document.createElement("div");
    probe.className = "window-check-probe";
    document.head.appendChild(style);
    document.body.appendChild(probe);
    const isApplied = getComputedStyle(probe).width == "7px";
    style.remove();
    probe.remove();
    return isApplied;
};

const runText = function () {
    try {
        return new Function("return 1")() == 1;
    } catch (error) {
        return false;
    }
};

// The security policy lets no text run as code (no 'unsafe-eval'): where it does, the policy is off
// WHY in a timer: in WebView2 (Windows) a text given by Rust may still run as code until the first wait of the script
WindowCheck.canRunTextAsCode = function () {
    return new Promise(function (resolve) {
        setTimeout(function () { resolve(runText()); }, 0);
    });
};

// WHY getAttribute: an icon that has no file yet (a row that is not filled) is not a broken picture
WindowCheck.pictures = function () {
    return Array.from(document.images).filter(function (image) {
        return Boolean(image.getAttribute("src"));
    });
};

WindowCheck.brokenPictureCount = function () {
    return WindowCheck.pictures().filter(function (image) {
        return image.complete && image.naturalWidth == 0;
    }).length;
};

WindowCheck.rowOf = function (name) {
    return Copies.rows.find(function (row) { return row.name == name || row.name.endsWith("/" + name) || row.name.endsWith("\\" + name); });
};

WindowCheck.tableShows = function (text) {
    return table.elem.textContent.includes(text);
};

// Starts a job as a drop on the window does, and waits for its end
WindowCheck.copy = async function (paths, target, text) {
    chooseTarget(target, 1);
    onDrop({ type: "drop", paths: paths });
    await WindowCheck.until(function () { return !Copies.isRunning() && Boolean(Copies.done); }, text);
    return Copies.done || {};
};

WindowCheck.endsWith = function (path, name) {
    return path.endsWith("/" + name) || path.endsWith("\\" + name);
};

WindowCheck.run = async function () {

    const folder = CHECK.folder;
    const email = TARGETS[0];

    // The page in the app
    WindowCheck.expect(Backend.isInApp(), "the page runs in the app (window.__TAURI__)");
    WindowCheck.expect(!await WindowCheck.canRunTextAsCode(), "the security policy is on (a text does not run as code)");
    WindowCheck.expect(WindowCheck.isCodeStyleApplied(), "a style made by the code is applied (style-src of the security policy)");
    WindowCheck.expect(dropView.visible == 1 && jobView.visible == 0, "the page starts with the drop area");
    const webview = window.__TAURI__.webview.getCurrentWebview();
    WindowCheck.expect(typeof webview.onDragDropEvent == "function", "the window gives the dropped files (onDragDropEvent)");

    // THE JOB: a folder dropped, copies for an email
    const done = await WindowCheck.copy([folder], email, "the copies of the folder");
    const photoCount = CHECK.tagName ? 5 : 4;
    WindowCheck.expect(!done.error && !done.stopped, "the job ends without an error: " + (done.error || "no error"));
    WindowCheck.expect(Copies.rows.length == photoCount && Copies.counts.others == 1, "every photo has a row, the text file is left out: " + Copies.rows.length + " rows, " + Copies.counts.others + " other");
    WindowCheck.expect(done.made + done.kept == photoCount && done.failed == 0, "every photo is copied: " + done.made + " made, " + done.kept + " kept, " + done.failed + " failed");
    WindowCheck.expect(WindowCheck.endsWith(done.folder, "Holiday (small for email)"), "the new folder is beside the folder: " + done.folder);

    const big = WindowCheck.rowOf("big.jpg");
    WindowCheck.expect(big && big.pixels == "3200×2400 → 1600×1200" && big.after > 0 && big.after < big.before, "a big photo fits 1600 px and is smaller: " + (big && big.pixels + ", " + formatSize(big.before) + " → " + formatSize(big.after)));
    WindowCheck.expect(big && big.thumb.startsWith("data:image/jpeg;base64,"), "a row shows the small picture of its copy");
    const small = WindowCheck.rowOf("small.jpg");
    WindowCheck.expect(small && small.pixels == "640×480, the same", "a small photo is never made bigger: " + (small && small.pixels));
    const logo = WindowCheck.rowOf("logo.png");
    WindowCheck.expect(logo && logo.state == "made" && logo.pixels.endsWith("1600×800"), "a PNG with transparency is copied: " + (logo && logo.pixels));
    WindowCheck.expect(Boolean(WindowCheck.rowOf("inside.jpg")), "a photo of a folder inside is copied too");

    await WindowCheck.until(function () { return WindowCheck.tableShows("big.jpg"); }, "the rows of the table");
    WindowCheck.expect(WindowCheck.tableShows("big.jpg") && WindowCheck.tableShows("smaller"), "the table shows the photos and their sizes");
    WindowCheck.expect(lblJobTitle.elem.textContent.startsWith("Done: " + photoCount + " copies for an email"), "the title tells the end: " + lblJobTitle.elem.textContent);
    WindowCheck.expect(btnShow.visible == 1 && btnAgain.visible == 1 && btnStop.visible == 0, "after the job: Show in Finder and New copies, no Stop");
    WindowCheck.expect(WindowCheck.brokenPictureCount() == 0, "the small pictures are drawn (img-src of the security policy): " + WindowCheck.pictures().length + " pictures");

    // THE COMPARE VIEW: a click on a finished row shows yours and its copy in the same place
    onRowSelect(table, big);
    await WindowCheck.until(function () { return Compare.isOpen() && Compare.size.width > 0; }, "the two pictures of the compare view");
    const copyPicture = Compare.imgCopy.elem;
    WindowCheck.expect(Compare.size.width == 3200 && Compare.size.height == 2400, "the compare view shows yours at twice the size of the copy: " + Compare.size.width + "×" + Compare.size.height);
    WindowCheck.expect(copyPicture.naturalWidth == 1600 && copyPicture.naturalHeight == 1200, "the compare view shows the copy file itself: " + copyPicture.naturalWidth + "×" + copyPicture.naturalHeight);
    WindowCheck.expect(Compare.frame.width > 0 && Compare.imgOriginal.elem.style.clipPath.includes("50%"), "yours and the copy are in the same place, cut at the line in the middle");
    WindowCheck.expect(document.activeElement == Compare.handle.elem && Compare.handle.elem.getAttribute("role") == "slider", "the line has the keyboard (a slider)");
    Compare.handle.elem.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", shiftKey: true, bubbles: true }));
    WindowCheck.expect(Compare.handle.elem.getAttribute("aria-valuenow") == "40", "Shift + ← moves the line: " + Compare.handle.elem.getAttribute("aria-valuenow") + "%");

    // THE MOUSE: the window itself says what is under a point (elementFromPoint: the hit test of a real mouse, so
    // pointer-events: none of basic.css counts), and the press goes to that. WHY: the drag once passed here with
    // events sent to an object a mouse could not reach. checks/mouse-check.js drives a real mouse in Chrome.
    const frameBox = Compare.frame.elem.getBoundingClientRect();
    const pointAt = function (x, y) {
        return { x: frameBox.left + frameBox.width * x, y: frameBox.top + frameBox.height * y };
    };
    const press = function (type, point, buttons) {
        const target = document.elementFromPoint(point.x, point.y);
        target.dispatchEvent(new PointerEvent(type, { clientX: point.x, clientY: point.y, button: 0, buttons: buttons, pointerId: 1, isPrimary: true, pointerType: "mouse", bubbles: true, cancelable: true }));
        return target;
    };
    const hit = press("pointerdown", pointAt(0.5, 0.3), 1);
    WindowCheck.expect(Compare.viewport.elem.contains(hit), "the mouse finds the picture under it (not through it): " + (hit && hit.className));
    press("pointermove", pointAt(0.35, 0.3), 1);
    press("pointermove", pointAt(0.25, 0.3), 1);
    press("pointerup", pointAt(0.25, 0.3), 0);
    WindowCheck.expect(Math.abs(Compare.split - 0.25) < 0.02, "a drag on the picture moves the line: " + Math.round(Compare.split * 100) + "%");
    const handleBox = Compare.handle.elem.getBoundingClientRect();
    const handleHit = document.elementFromPoint(handleBox.left + handleBox.width / 2, handleBox.top + handleBox.height / 2);
    WindowCheck.expect(Compare.handle.elem.contains(handleHit), "the mouse finds the handle of the line");
    const doubleAt = pointAt(0.6, 0.5);
    document.elementFromPoint(doubleAt.x, doubleAt.y).dispatchEvent(new MouseEvent("dblclick", { clientX: doubleAt.x, clientY: doubleAt.y, bubbles: true }));
    WindowCheck.expect(Compare.isCloseUp == 1, "a double click on the picture shows a close up");
    const stageBox = Compare.stage.elem.getBoundingClientRect();
    const wheelHit = document.elementFromPoint(stageBox.left + stageBox.width / 2, stageBox.top + stageBox.height / 2);
    WindowCheck.expect(Compare.viewport.elem.contains(wheelHit) && getComputedStyle(Compare.viewport.elem).overflow == "auto", "the wheel finds the close up, and it can scroll");
    Compare.setCloseUp(0);
    Compare.setSplit(0.4);
    const fitWidth = Compare.frame.width;
    Compare.btnZoom.press();
    WindowCheck.expect(Compare.isCloseUp == 1 && Compare.frame.width > fitWidth, "Close up shows it larger: " + fitWidth + " → " + Compare.frame.width + " px");
    Compare.btnZoom.press();
    const before = Compare.row;
    Compare.layer.elem.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    WindowCheck.expect(Compare.row != before && Compare.canOpen(Compare.row), "↓ shows the next finished photo: " + (Compare.row && Compare.row.name));
    Compare.layer.elem.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    WindowCheck.expect(!Compare.isOpen(), "Escape closes the compare view");
    const notOfTheApp = await Backend.comparePicture(999, 0, "original").then(function () { return ""; }, String);
    WindowCheck.expect(notOfTheApp.includes("not a photo of Small Copies"), "Rust shows only the photos of a job of the app: " + notOfTheApp);

    // A name is a text, never HTML
    if (CHECK.tagName) {
        WindowCheck.expect(Copies.rows.some(function (row) { return row.name.startsWith(CHECK.tagName); }), "a folder with a tag in its name is copied");
        WindowCheck.expect(!document.querySelector('img[src="x"]') && !window.CHECK_TAG_RAN, "a name with a tag in it does not become HTML");
    }

    // The same folder again: a new folder, nothing written over
    const again = await WindowCheck.copy([folder], email, "the copies made again");
    WindowCheck.expect(WindowCheck.endsWith(again.folder, "Holiday (small for email) 2"), "copies made again go into a new folder: " + again.folder);

    // Photos dropped (not a folder): the new folder is beside the folder they are in; for a big screen (3840 x 2160:
    // a 4:3 photo is as high as the screen)
    const screen = await WindowCheck.copy([folder + "/big.jpg"], TARGETS[2], "the copy of one photo");
    const screenBig = WindowCheck.rowOf("big.jpg");
    WindowCheck.expect(WindowCheck.endsWith(screen.folder, "Holiday (for a big screen)") && screenBig && screenBig.pixels == "3200×2400 → 2880×2160", "a dropped photo for a big screen: " + screen.folder + ", " + (screenBig && screenBig.pixels));

    // STOP: the photos being made are finished, the others are not started
    chooseTarget(email, 1);
    onDrop({ type: "drop", paths: [CHECK.manyFolder] });
    WindowCheck.expect(Copies.isRunning() && btnStop.visible == 1, "while copies are made: the Stop button");
    WindowCheck.expect(cards[1].box.elem.getAttribute("aria-disabled") == "true", "while copies are made: the target can not be changed");
    await WindowCheck.until(function () { return Copies.counts && Copies.counts.ended >= 1; }, "the first photo of the big job");
    btnStop.press();
    await WindowCheck.until(function () { return !Copies.isRunning(); }, "the end of the stopped job");
    const stopped = Copies.done || {};
    const notMade = Copies.rows.filter(function (row) { return row.result == "Not made (stopped)"; }).length;
    WindowCheck.expect(stopped.stopped && stopped.made + stopped.kept < CHECK.manyPhotos && notMade > 0, "Stop stops the job: " + (stopped.made + stopped.kept) + " of " + CHECK.manyPhotos + " made, " + notMade + " not made");
    WindowCheck.expect(lblJobTitle.elem.textContent.startsWith("Stopped:"), "the title tells the stop: " + lblJobTitle.elem.textContent);

    // A folder that is not there: an error with a text, no folder made
    const missing = await WindowCheck.copy([folder + "-missing"], email, "the job of a missing folder");
    WindowCheck.expect(String(missing.error).includes("-missing") && !missing.folder, "a folder that is not there is an error: " + missing.error);

    // Rust refuses a target that is not a plain name, and opens only the folders it made
    const badTarget = await Backend.makeCopies([folder], { folderName: "../out", maxWidth: 1600, maxHeight: 1600, quality: 75 }, 999).then(function () { return ""; }, String);
    WindowCheck.expect(badTarget.includes("../out"), "a target with a path in its name is refused: " + badTarget);
    const otherFolder = await Backend.showFolder(folder).then(function () { return ""; }, String);
    WindowCheck.expect(otherFolder.includes("not a folder of Small Copies"), "Show in Finder opens only a folder the app made: " + otherFolder);

    const dialog = window.__TAURI__.dialog;
    WindowCheck.expect(Boolean(dialog) && typeof dialog.open == "function", "the dialog plugin is in the page (Choose photos..., Choose a folder...)");

    // The last job before the other look: the email copies, so the page has a table to bring back
    await WindowCheck.copy([folder], email, "the copies before the other look");

    // The theme (theme.rs): nothing is chosen yet, so the window has the look of the system
    const firstTheme = await Backend.getTheme();
    WindowCheck.expect(firstTheme == "system" && page.color == PAGE_COLOR, "the window follows the system until a theme is chosen: " + (IS_DARK ? "dark" : "light"));

    WindowCheck.expectNoPageError("no error in the page");
    await WindowCheck.chooseOtherLook();

};

WindowCheck.expectNoPageError = function (text) {
    WindowCheck.expect(WindowCheck.pageErrors.length == 0, text + (WindowCheck.pageErrors.length ? ": " + WindowCheck.pageErrors.join(" | ") : ""));
};

// The menu of the theme button: the page is loaded again in the other look, and this page ends
WindowCheck.chooseOtherLook = async function () {
    const theme = IS_DARK ? "light" : "dark";
    Object.assign(WindowCheck.kept, { lines: WindowCheck.lines, failed: WindowCheck.failed, theme: theme, rowCount: Copies.rows.length, folder: Copies.folder });
    sessionStorage.setItem(WindowCheck.KEPT_KEY, JSON.stringify(WindowCheck.kept));
    Theme.openMenu();
    await WindowCheck.until(function () { return Theme.menu.isOpen(); }, "the menu of the theme");
    Theme.menu.clickItem(Theme.CHOICES.findIndex(function (choice) { return choice.key == theme; }));
    // (a page that is not loaded again gets a FAIL line here)
    await WindowCheck.until(function () { return false; }, "the page in the look " + theme);
};

// The second run: the page after a theme was chosen
WindowCheck.runInNewLook = async function (kept) {
    WindowCheck.lines = kept.lines;
    WindowCheck.failed = kept.failed;
    const isDrawn = IS_DARK == (kept.theme == "dark") && page.color == PAGE_COLOR;
    WindowCheck.expect(isDrawn && await Backend.getTheme() == kept.theme, "a chosen theme is kept, and the page is drawn in it: " + kept.theme);
    WindowCheck.expect(jobView.visible == 1 && Copies.rows.length == kept.rowCount && Copies.folder == kept.folder, "the table of the last job comes back in the new look: " + Copies.rows.length + " rows");
    showDropView();
    WindowCheck.expect(dropView.visible == 1, "New copies shows the drop area again");
    WindowCheck.expectNoPageError("no error in the page in its other look");
};

WindowCheck.start = function () {
    const kept = JSON.parse(sessionStorage.getItem(WindowCheck.KEPT_KEY));
    sessionStorage.removeItem(WindowCheck.KEPT_KEY);
    return kept ? WindowCheck.runInNewLook(kept) : WindowCheck.run();
};

WindowCheck.start()
    .catch(function (error) {
        // WHY the errors of the page too: a mistake in a script shows here first as a name that is missing
        const pageErrors = WindowCheck.pageErrors.length ? " (errors of the page: " + WindowCheck.pageErrors.join(" | ") + ")" : "";
        WindowCheck.expect(false, "the check stopped: " + error + pageErrors);
    })
    .then(function () {
        window.__TAURI__.event.emit("check-done", { lines: WindowCheck.lines, failed: WindowCheck.failed });
    });
