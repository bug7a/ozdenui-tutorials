/* Bismillah */

/*

window-check.js - Copy Shelf (made with the Tauri Starter of OzdenUI)

THE WINDOW CHECK: this script plays the page in the real window of the app and tells Rust what it saw.
Run it in src-tauri/:  cargo run --features window-check
It reads and writes the real clipboard of the build computer, which holds a sample text (never run it where the
clipboard holds your own things). Rust (src-tauri/src/check.rs) puts one more thing on the shelf: a text that is an
HTML tag (window.CHECK.tagText). It
runs this script when the page is loaded, prints its lines and closes the app. The exit code is 0 when no line failed.
The errors of the page are kept by check.rs from its first line (window.CHECK_PAGE_ERRORS), also the ones of its load.

A CHECK OF YOUR OWN: add a step to WindowCheck.run() below. A step waits for what the page shows
(await WindowCheck.until(...)) and says what it saw (WindowCheck.expect(...)).
It must not open a dialog of the system: that waits for a person.
The last step chooses another theme, so the page is loaded again and this script runs a second time: the lines of the
first run come with it (WindowCheck.KEPT_KEY), and WindowCheck.runInNewLook() looks at the new page.

*/

"use strict";

const WindowCheck = {};

WindowCheck.WAIT_LIMIT = 10000; // ms: the longest wait for one step
WindowCheck.WAIT_STEP = 50; // ms
WindowCheck.KEPT_KEY = "window-check"; // sessionStorage: { lines, failed, theme, searchText } for the page in its other look
WindowCheck.SAMPLE_COUNT = 16; // the samples of shelf.rs, with a key and the tag text of the check
WindowCheck.kept = {};
WindowCheck.lines = [];
WindowCheck.failed = 0;
// WHY from check.rs: it keeps the errors of the page from its first line, also the ones while the page loaded
WindowCheck.pageErrors = window.CHECK_PAGE_ERRORS || [];

// USAGE: WindowCheck.expect(clips.length == 2, "the shelf has two things")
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

WindowCheck.clipOf = function (id) {
    return clips.find(function (clip) { return clip.id == id; });
};

// The samples of shelf.rs have the first numbers; a copy of the clipboard comes after them
WindowCheck.isSample = function (clip) {
    return clip.id <= WindowCheck.SAMPLE_COUNT;
};

WindowCheck.firstOfKind = function (kind) {
    return clips.find(function (clip) { return clip.kind == kind && !clip.pinned; });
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
// WHY in a timer: Rust gives this script to the window as a text (webview.eval), and in WebView2 (Windows) a text may
// still run as code until the first wait of the script is over.
WindowCheck.canRunTextAsCode = function () {
    return new Promise(function (resolve) {
        setTimeout(function () { resolve(runText()); }, 0);
    });
};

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

// The pictures of the samples (ui/samples/) are loaded
WindowCheck.arePicturesLoaded = function () {
    return WindowCheck.pictures().every(function (image) { return image.complete; });
};

// The Undo button of the message of a thing thrown away
WindowCheck.undoButton = function () {
    return Array.from(document.querySelectorAll("button, [role=button]")).find(function (element) {
        return element.textContent.trim() == "Undo";
    });
};

WindowCheck.pressKey = function (row, key) {
    row.elem.dispatchEvent(new KeyboardEvent("keydown", { key: key, bubbles: true }));
};

WindowCheck.run = async function () {

    // The page in the app, and the shelf of Rust
    WindowCheck.expect(Backend.isInApp(), "the page runs in the app (window.__TAURI__)");
    await WindowCheck.until(function () { return clips.length > 0; }, "the shelf");
    const sampleCount = clips.filter(WindowCheck.isSample).length;
    WindowCheck.expect(sampleCount == WindowCheck.SAMPLE_COUNT, "Rust gives the sample shelf: " + sampleCount + " things");

    // THE REAL CLIPBOARD (clipboard.rs): the one of the build computer holds a sample text, and the watch takes it
    const watchStatus = await Backend.getStatus();
    WindowCheck.expect(!watchStatus.notWatching, "the clipboard of this system is read: " + (watchStatus.notWatching || "yes"));
    await WindowCheck.until(function () { return clips.some(function (clip) { return !WindowCheck.isSample(clip); }); }, "the copy on the clipboard");
    const copied = clips.find(function (clip) { return !WindowCheck.isSample(clip); });
    WindowCheck.expect(Boolean(copied) && copied.ready && clips[0].id == copied.id, "the copy on the clipboard comes in on top, ready to paste: a " + (copied ? copied.kind : "nothing"));
    const isNewestFirst = clips.every(function (clip, index) { return index == 0 || clips[index - 1].copiedAt >= clip.copiedAt; });
    WindowCheck.expect(isNewestFirst, "the shelf is newest first");
    const kinds = ["text", "link", "color", "picture"].filter(function (kind) { return Boolean(WindowCheck.firstOfKind(kind)); });
    WindowCheck.expect(kinds.length == 4, "the shelf has texts, links, colors and pictures");

    // The content security policy of tauri.conf.json (app.security.csp): it is on, and the page works with it
    WindowCheck.expect(!await WindowCheck.canRunTextAsCode(), "the security policy is on (a text does not run as code)");
    WindowCheck.expect(WindowCheck.isCodeStyleApplied(), "a style made by the code is applied (style-src of the security policy)");
    await WindowCheck.until(WindowCheck.arePicturesLoaded, "the pictures");
    WindowCheck.expect(WindowCheck.pictures().length > 0 && WindowCheck.brokenPictureCount() == 0, "the pictures and the icons are drawn: " + WindowCheck.pictures().length + " pictures, " + WindowCheck.brokenPictureCount() + " broken");

    // A text is a text, never HTML
    const tagRow = rowsById.get(clips.find(function (clip) { return clip.text == CHECK.tagText; }).id);
    WindowCheck.expect(tagRow.lblMain.elem.textContent == CHECK.tagText, "a copied text with a tag in it is shown as it is written");
    WindowCheck.expect(!document.querySelector('img[src="x"]') && !window.CHECK_TAG_RAN, "a copied text with a tag in it does not become HTML");

    // PRIVACY.md: a thing that looks like a secret comes as dots, and can not be pinned
    const secret = clips.find(function (clip) { return clip.secret; });
    const secretRow = rowsById.get(secret.id);
    WindowCheck.expect(secret.secret == "key" && /^•+$/.test(secret.text) && Boolean(secret.expiresAt), "the sample key comes from Rust as dots, with its end time");
    WindowCheck.expect(secretRow.btnPin.visible == 0 && secretRow.lblInfo.elem.textContent.startsWith("Key · gone in"), "its row has no pin and says when it is gone: " + secretRow.lblInfo.elem.textContent);
    const pinError = await Backend.setPinned(secret.id, true).then(function () { return ""; }, String);
    WindowCheck.expect(pinError.includes("can not be pinned"), "Rust does not pin a secret: " + pinError);

    // Pause: Rust keeps the state, the bottom line says it
    btnPause.elem.click();
    await WindowCheck.until(function () { return status.paused; }, "the pause");
    WindowCheck.expect((await Backend.getStatus()).paused && lblFooter.elem.textContent.startsWith("Paused"), "the pause button pauses the shelf: " + lblFooter.elem.textContent);
    btnPause.elem.click();
    await WindowCheck.until(function () { return !status.paused; }, "the shelf goes on");

    // Use: a click puts a thing on the clipboard (of the build computer), makes it the newest and puts the shelf away.
    // WHY a stand-in for hideWindow: a hidden window would stop the check; shell.rs hides it
    let hideCount = 0;
    Backend.hideWindow = function () {
        hideCount++;
        return Promise.resolve();
    };
    // WHY a text: a sample picture is a file of the page, not a PNG of a copy, so it can not be pasted
    const used = clips.find(function (clip) { return WindowCheck.isSample(clip) && clip.kind == "text" && !clip.secret && !clip.pinned; });
    const countBeforeUse = clips.length;
    rowsById.get(used.id).elem.click();
    await WindowCheck.until(function () { return clips[0].id == used.id && hideCount == 1; }, "the used text on top");
    WindowCheck.expect(clips[0].id == used.id && readyId == used.id, "a click makes the thing the newest: " + used.text);
    WindowCheck.expect(rowsById.get(used.id).lblInfo.elem.textContent.startsWith("✓ Ready to paste"), "its row says it is ready to paste");
    WindowCheck.expect(hideCount == 1, "a click puts the shelf away, so the program under it can paste");
    // WHY a wait: the watch looks every 300 ms; the change the shelf made itself must not come in again
    await new Promise(function (resolve) { setTimeout(resolve, 1000); });
    WindowCheck.expect(clips.length == countBeforeUse && clips[0].id == used.id && readyId == used.id, "the thing the shelf put on the clipboard does not come in a second time");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    WindowCheck.expect(hideCount == 2, "Escape puts the shelf away");
    const pictureError = await Backend.useClip(WindowCheck.firstOfKind("picture").id).then(function () { return ""; }, String);
    WindowCheck.expect(pictureError.includes("sample picture"), "a sample picture is not pasted, with a text that says why: " + pictureError);

    // Pin: the pin button of a row, and the P key
    const color = WindowCheck.firstOfKind("color");
    rowsById.get(color.id).btnPin.elem.click();
    await WindowCheck.until(function () { return WindowCheck.clipOf(color.id).pinned; }, "the pinned color");
    const pinnedRows = foundRows().filter(function (row) { return row.clip.pinned; });
    WindowCheck.expect(pinnedRows.includes(rowsById.get(color.id)) && clips[0].id == used.id, "the pin keeps the thing on top, and does not use it");
    WindowCheck.pressKey(rowsById.get(color.id), "p");
    await WindowCheck.until(function () { return !WindowCheck.clipOf(color.id).pinned; }, "the color unpinned with P");
    WindowCheck.expect(!WindowCheck.clipOf(color.id).pinned, "P unpins it again");

    // Search
    search.setValue("figma");
    WindowCheck.expect(foundRows().length == 1 && foundRows()[0].clip.kind == "link", "the search finds the Figma link only");
    search.setValue("zebra");
    WindowCheck.expect(foundRows().length == 0 && lblEmpty.visible == 1, "a search with no thing says so");
    search.setValue("");
    WindowCheck.expect(foundRows().length == clips.length, "an empty search shows the whole shelf");

    // Throw away, then Undo
    const link = WindowCheck.firstOfKind("link");
    const count = clips.length;
    rowsById.get(link.id).btnRemove.elem.click();
    await WindowCheck.until(function () { return !WindowCheck.clipOf(link.id); }, "the link thrown away");
    WindowCheck.expect(clips.length == count - 1 && !rowsById.has(link.id), "the bin throws the thing away");
    await WindowCheck.until(function () { return Boolean(WindowCheck.undoButton()); }, "the Undo of the message");
    WindowCheck.undoButton().click();
    await WindowCheck.until(function () { return Boolean(WindowCheck.clipOf(link.id)); }, "the link back");
    WindowCheck.expect(clips.length == count && WindowCheck.clipOf(link.id).copiedAt == link.copiedAt, "Undo brings it back in its old place");

    const missingError = await Backend.useClip(99999).then(function () { return ""; }, String);
    WindowCheck.expect(missingError.includes("99999"), "a thing that is not there is an error with a text: " + missingError);

    // The window: narrow, over the other programs
    const appWindow = window.__TAURI__.window.getCurrentWindow();
    WindowCheck.expect(await appWindow.isAlwaysOnTop(), "the window stays over the other programs");
    WindowCheck.expect(page.width <= 560, "the window is narrow: " + page.width + " px");

    // The theme (theme.rs): nothing is chosen yet, so the window has the look of the system
    const firstTheme = await Backend.getTheme();
    WindowCheck.expect(firstTheme == "system" && page.color == PAGE_COLOR, "the window follows the system until a theme is chosen: " + (IS_DARK ? "dark" : "light"));
    const themeError = await Backend.setTheme("blue").then(function () { return ""; }, String);
    WindowCheck.expect(themeError.includes("blue") && await Backend.getTheme() == "system", "a theme that is not there is an error: " + themeError);

    WindowCheck.expectNoPageError("no error in the page");
    search.setValue("png");
    await WindowCheck.chooseOtherLook();

};

WindowCheck.expectNoPageError = function (text) {
    WindowCheck.expect(WindowCheck.pageErrors.length == 0, text + (WindowCheck.pageErrors.length ? ": " + WindowCheck.pageErrors.join(" | ") : ""));
};

// The menu of the theme button: the page is loaded again in the other look, and this page ends
WindowCheck.chooseOtherLook = async function () {
    const theme = IS_DARK ? "light" : "dark";
    Object.assign(WindowCheck.kept, { lines: WindowCheck.lines, failed: WindowCheck.failed, theme: theme, searchText: search.getValue(), readyId: readyId });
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
    await WindowCheck.until(function () { return clips.length > 0; }, "the shelf in the new look");
    WindowCheck.expect(readyId == kept.readyId, "the shelf of Rust is the same after the page is drawn again");
    WindowCheck.expect(search.getValue() == kept.searchText && foundRows().length == 1, "the search comes back: " + kept.searchText);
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
