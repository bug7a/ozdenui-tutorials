"use strict";

// Opens the project in Chrome at a phone width and a desktop width, and reports what a person would see is wrong:
// errors, files that were not found, things that leave the screen, things cut by their parent.
// It needs Node.js and Chrome or Edge: nothing to install.
//   node _basic/tools/check.js            the project
//   node _basic/tools/check.js --dist     the ready copy in dist/
//   node _basic/tools/check.js --light    a page that follows the system, on a light system (--dark: on a dark one)
// A desktop app (Tauri, src-tauri/): the pages of ui/ with their sample data, at the smallest and the first size of its
// window (src-tauri/tauri.conf.json). The Rust side is not in it.
//
// It writes a picture of each view to .check/, so a person or an AI tool can look at the page.
// An app with more than one view tells it how to open them (the name of the file is the name of the view):
//   window.checkViews = { orders: function () { App.showPage("orders"); }, settings: function () { App.showPage("settings"); } };
// What a view writes with console.log() is in the report: a height, a number, what changed after a press.
//
// It empties only its own pictures. A test of the project keeps its pictures in a folder of .check/ (Ex: .check/nights/).
//
// Every page is checked, also the ones in folders. A page that can not be checked alone says so, and the report counts
// it as skipped:
//   <meta name="basic-check" content="skip">
//
// Exit code: 0 no problem, 1 problems found, 2 could not run.

const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");
const { findFile, typeOf } = require("./serve.js");

const ROOT = path.resolve(__dirname, "..", "..");
const USE_DIST = process.argv.includes("--dist");
const SERVED_FOLDER = USE_DIST ? path.join(ROOT, "dist") : ROOT;
const PICTURES = path.join(ROOT, ".check");
const DESKTOP_SETTINGS = path.join(ROOT, "src-tauri", "tauri.conf.json");

// The window sizes to look at
const readSizes = function () {
    const SITE = { widths: [390, 1200], height: 800 };
    if (!fs.existsSync(DESKTOP_SETTINGS)) return SITE;
    // WHY not the phone: a window can not get smaller than its minWidth. 800 x 600: a window Tauri opens with no size
    const [{ width = 800, height = 600, minWidth = width } = {}] = JSON.parse(fs.readFileSync(DESKTOP_SETTINGS, "utf8")).app?.windows || [];
    return { widths: Array.from(new Set([minWidth, width])), height: height };
};

const { widths: WIDTHS, height: WINDOW_HEIGHT } = readSizes();
const SMALLEST_WINDOW = 520; // WHY: headless Chrome does not go under 500 px, so a phone width is a frame in the window.
const WAIT_FOR_PAGE_MS = 6000;
const STOP_CHROME_MS = 25000;
const MAX_BROWSERS = 4; // at once: an app of twenty views at two widths took three minutes, one after the other
const BROWSER_COUNT = Math.max(1, Math.min(MAX_BROWSERS, Math.floor(os.cpus().length / 2)));
const MAX_PROBLEMS_SHOWN = 8;
// The system of this computer, or the one that was asked for: 0 dark, 1 light (preferredColorScheme of Chrome)
const LOOK = ["--dark", "--light"].findIndex((option) => process.argv.includes(option));
const LOOK_OPTIONS = (LOOK === -1) ? [] : ["--blink-settings=preferredColorScheme=" + LOOK];
const OWN_PICTURE = /-\d+-.+\.png$/; // index-390-start.png
const MAX_FAILED_AGAIN = 2; // so many pages that do not finish alone either: it is the page, not a busy computer
const NOT_PAGE_FOLDERS = new Set(["_basic", "dist", "node_modules", "src-tauri", ".git", ".check"]);

// *** THE CODE THAT RUNS IN THE PAGE (before the scripts of the page)
const PAGE_CHECK = function () {
    const query = new URLSearchParams(location.search);
    const viewName = query.get("__view") || "";
    const report = { view: viewName, errors: [], offScreen: [], cut: [], logs: [], views: [] };
    const addOnce = (list, text) => { if (!list.includes(text)) list.push(text); };

    // WHY: what one view saves (a booking, a dark look) must not be there in the next one. Not in a frame of the page itself.
    const isCheckedPage = (window.parent === window.top);
    if (isCheckedPage) {
        localStorage.clear();
        sessionStorage.clear();
    }

    // WHY: the picture is taken some seconds after the check. What goes away by itself (a toast, the question of a
    //      SmartButton with ask) was gone by then: it looked as if the page had never shown it.
    const LONG_TIMER = 3000; // ms: a timer of the page this long or longer never comes
    const holdLongTimers = function (starterName) {
        const startTimer = window[starterName];
        window[starterName] = function (func, delay, ...args) {
            return startTimer.call(window, delay >= LONG_TIMER ? function () { } : func, delay, ...args);
        };
    };
    holdLongTimers("setTimeout");
    holdLongTimers("setInterval");

    window.addEventListener("error", function (event) {
        if (event.target && event.target !== window) return; // A file: the server sees it
        addOnce(report.errors, "Error: " + event.message);
    }, true);
    window.addEventListener("unhandledrejection", (event) => addOnce(report.errors, "Error: " + (event.reason && event.reason.message || event.reason)));
    ["error", "warn"].forEach(function (level) {
        const write = console[level];
        console[level] = function (...args) {
            addOnce(report.errors, "Console " + level + ": " + args.join(" ").slice(0, 160));
            write.apply(console, args);
        };
    });

    const toText = function (value) {
        if (typeof value === "string") return value;
        try {
            return JSON.stringify(value) || String(value);
        } catch (error) {
            return String(value); // An object of basic.js holds itself
        }
    };
    const writeLog = console.log;
    console.log = function (...args) {
        addOnce(report.logs, args.map(toText).join(" ").slice(0, 400));
        writeLog.apply(console, args);
    };

    // WHY: a Box lets the mouse through until it is clickable, and box.on() makes it so. A listener put on its element by
    //      hand never hears the mouse, and nothing says it: the keyboard works, and so does an event sent from code.
    const MOUSE_EVENT = /^(pointer|mouse|touch)|^(click|dblclick|contextmenu|wheel)$/;
    const KIT_FILE = /\/(_basic|basic|comp)\//; // WHY not these: a component turns its mouse off on purpose (a disabled button)
    const mouseListeners = [];
    const addListener = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (eventName, ...others) {
        if (this instanceof Element && MOUSE_EVENT.test(eventName)) {
            const caller = (new Error().stack || "").split("\n").slice(1).find((line) => !line.includes("/__check.js")) || "";
            const [, file = "", line = ""] = /https?:\/\/[^/]+(\/[^?#)]*?)(?:\?[^:)]*)?:(\d+):\d+/.exec(caller) || [];
            if (!KIT_FILE.test(file)) mouseListeners.push({ elem: this, eventName: eventName, place: file.slice(1) + ":" + line });
        }
        return addListener.call(this, eventName, ...others);
    };

    const checkMouseListeners = function () {
        const takesMouse = (elem) => getComputedStyle(elem).pointerEvents !== "none";
        mouseListeners.forEach(function ({ elem, eventName, place }) {
            if (!elem.isConnected || !isSeen(elem, elem.getBoundingClientRect())) return;
            if (takesMouse(elem) || Array.from(elem.querySelectorAll("*")).some(takesMouse)) return; // (the event of a child comes up to it)
            addOnce(report.errors, nameOf(elem) + " never hears \"" + eventName + "\" (" + place + "): a Box lets the mouse through. Use box.on(\"" + eventName + "\", ...), not elem.addEventListener()");
        });
    };

    // WHY: the browser says that a box has a new size (ResizeObserver) only when it draws a frame, and in the virtual time
    //      Chrome often draws none after the load. A chart whose box got 4 px lower when the font came was measured in its
    //      old size, and its labels were reported as cut. So the check says it, as the next frame would.
    const sizeWatchers = [];
    const sizeOf = function (elem) {
        const style = getComputedStyle(elem);
        return style.width + " " + style.height;
    };
    window.ResizeObserver = class extends window.ResizeObserver {
        constructor(onResize) {
            const toldSizes = new Map();
            super(function (entries, observer) {
                entries.forEach((entry) => toldSizes.set(entry.target, sizeOf(entry.target)));
                onResize.call(observer, entries, observer);
            });
            this.toldSizes = toldSizes;
            sizeWatchers.push({ observer: this, toldSizes: toldSizes, onResize: onResize });
        }
        observe(elem, options) {
            this.toldSizes.set(elem, "");
            super.observe(elem, options);
        }
        unobserve(elem) {
            this.toldSizes.delete(elem);
            super.unobserve(elem);
        }
        disconnect() {
            this.toldSizes.clear();
            super.disconnect();
        }
    };

    const toEntry = function (elem) {
        const size = { inlineSize: parseFloat(getComputedStyle(elem).width) || 0, blockSize: parseFloat(getComputedStyle(elem).height) || 0 };
        return { target: elem, contentRect: new DOMRect(0, 0, size.inlineSize, size.blockSize), contentBoxSize: [size], borderBoxSize: [size] };
    };

    const tellNewSizes = function () {
        const MAX_ROUNDS = 5; // One box that follows another: each round is a frame
        for (let round = 0; round < MAX_ROUNDS; round++) {
            let isTold = false;
            sizeWatchers.forEach(function (watcher) {
                const changed = Array.from(watcher.toldSizes.keys()).filter((elem) => elem.isConnected && sizeOf(elem) !== watcher.toldSizes.get(elem));
                if (!changed.length) return;
                isTold = true;
                changed.forEach((elem) => watcher.toldSizes.set(elem, sizeOf(elem)));
                watcher.onResize.call(watcher.observer, changed.map(toEntry), watcher.observer);
            });
            if (!isTold) return;
        }
    };

    const nameOf = function (elem) {
        const text = (elem.textContent || elem.placeholder || elem.getAttribute("aria-label") || "").trim();
        return text ? '"' + text.slice(0, 24) + '"' : "<" + elem.tagName.toLowerCase() + ">";
    };

    // WHY inert: a closed part the page keeps out of the keys and the screen readers (a page of a PageControl that is
    //     not open, beside the window) is not a thing that left the screen
    const isSeen = function (elem, rect) {
        if (rect.width < 1 || rect.height < 1) return false;
        if (elem.closest("[inert]")) return false;
        for (let item = elem; item && item.nodeType === 1; item = item.parentElement) {
            const style = getComputedStyle(item);
            if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.05) return false;
        }
        return true;
    };

    // WHY not pictures: a photo cut by a card or a picture that leaves the edge is often the design.
    const isThing = function (elem) {
        if (/^(INPUT|TEXTAREA|BUTTON|SELECT)$/.test(elem.tagName)) return true;
        if (elem.hasAttribute("role") || elem.hasAttribute("tabindex")) return true;
        const isOwnPointer = (getComputedStyle(elem).cursor === "pointer" && getComputedStyle(elem.parentElement).cursor !== "pointer");
        if (isOwnPointer) return true; // A control without a text: a toggle
        if (elem.tagName === "IMG" || elem.tagName === "CANVAS") return false;
        return elem.childElementCount === 0 && elem.textContent.trim() !== "";
    };

    const scrollsOn = function (elem, axis) {
        for (let item = elem.parentElement; item; item = item.parentElement) {
            if (/auto|scroll/.test(getComputedStyle(item)[axis])) return true;
        }
        return false;
    };

    // WHY: an input is taller than its line of text, and a field moves it a few px to center the letters (SearchInput:
    //      2 px up): the empty part above or under the text is not cut, the text is what must be seen.
    const textLineOf = function (elem, rect) {
        if (elem.tagName !== "INPUT") return rect;
        const style = getComputedStyle(elem);
        const lineHeight = Math.min(rect.height, parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.3);
        const middle = rect.top + rect.height / 2;
        return { left: rect.left, right: rect.right, top: middle - lineHeight / 2, bottom: middle + lineHeight / 2 };
    };

    // WHY: the colored text and the line numbers of a CodeEditor are a copy of its text (hidden from a screen reader) that
    //      is moved with the scroll of its <textarea>: a line out of its box is scrolled, not lost.
    const goesWithField = function (elem) {
        const copy = elem.closest('[aria-hidden="true"]');
        const editor = copy && copy.parentElement && copy.parentElement.parentElement;
        const field = editor && editor.querySelector("textarea");
        return Boolean(field) && (field.scrollHeight > field.clientHeight || field.scrollWidth > field.clientWidth);
    };

    const checkCut = function (elem, elemRect) {
        const rect = textLineOf(elem, elemRect);
        const hasEllipsis = (getComputedStyle(elem).textOverflow === "ellipsis");
        for (let item = elem.parentElement; item && item !== document.documentElement; item = item.parentElement) {
            const style = getComputedStyle(item);
            if (/auto|scroll/.test(style.overflowY + style.overflowX)) return;
            if (style.overflowX === "visible" && style.overflowY === "visible") continue;
            const box = item.getBoundingClientRect();
            if (box.width < 2 || box.height < 2) continue;
            const isOutside = (rect.right <= box.left || rect.left >= box.right || rect.bottom <= box.top || rect.top >= box.bottom);
            if (isOutside) return; // A closed part: a panel that slides, a tab that is not shown
            const isCut = (rect.left < box.left - 1 || rect.right > box.right + 1 || rect.top < box.top - 1 || rect.bottom > box.bottom + 1);
            if (isCut && !hasEllipsis) {
                addOnce(report.cut, nameOf(elem) + " is " + Math.round(elemRect.width) + " x " + Math.round(elemRect.height) + ", its parent cuts it at " + Math.round(box.width) + " x " + Math.round(box.height));
                return;
            }
        }
    };

    // WHY every object, not only texts and controls: a Toggle has none of these marks. A panel that slides is placed by
    // hand; a thing in the flow of a group that is outside the group was pushed out, and nobody can see it.
    const checkPushedOut = function (elem) {
        const parent = elem.parentElement;
        if (!parent) return;
        const parentStyle = getComputedStyle(parent);
        if (!/flex/.test(parentStyle.display) || parentStyle.overflowX === "visible" || /auto|scroll/.test(parentStyle.overflowX + parentStyle.overflowY)) return;
        if (!/static|relative/.test(getComputedStyle(elem).position)) return;
        const rect = elem.getBoundingClientRect();
        const box = parent.getBoundingClientRect();
        const wantedWidth = parseFloat(elem.style.width);
        if (wantedWidth >= 8 && rect.width < 1 && getComputedStyle(elem).display !== "none" && box.width >= 2) {
            addOnce(report.cut, nameOf(elem) + " wants " + wantedWidth + " px, but its neighbours squeezed it to 0: nobody can see it");
        }
        if (rect.width < 8 || rect.height < 8 || box.width < 2 || box.height < 2 || !isSeen(elem, rect)) return;
        if (rect.left >= box.right || rect.right <= box.left || rect.top >= box.bottom || rect.bottom <= box.top) {
            addOnce(report.cut, nameOf(elem) + " is pushed out of its group: nobody can see it (" + Math.round(rect.left) + ", " + Math.round(rect.top) + ")");
        }
    };

    // WHY: an object that gets no left and no top is made at -1000, -1000: right in a group, which places its objects
    //      itself, but in a plain Box nobody sees it. What is moved out to hide it has another number.
    const NO_PLACE = "-1000px";

    const checkNoPlace = function (elem) {
        const { left, top } = elem.style;
        if (left !== NO_PLACE || top !== NO_PLACE || getComputedStyle(elem).position !== "absolute") return;
        if (isSeen(elem, elem.getBoundingClientRect())) addOnce(report.offScreen, nameOf(elem) + " has no place in its Box: nobody can see it. Give it left and top (Ex: 0, 0)");
    };

    // WHY: Chrome takes the picture in its virtual time, where a slide (the pages of a PageControl) had moved only a
    //      few px: a motion that still runs is put at its end, so the check and the picture see where things stop.
    const finishMotions = function () {
        if (!document.getAnimations) return;
        document.getAnimations().forEach(function (animation) {
            try {
                animation.finish();
            } catch (error) { } // (an endless one, a turning clock, has no end)
        });
    };

    const checkLayout = function () {
        const screenWidth = window.innerWidth;
        const screenHeight = window.innerHeight;
        document.querySelectorAll("body *").forEach(function (elem) {
            checkPushedOut(elem);
            checkNoPlace(elem);
            if (!isThing(elem) || goesWithField(elem)) return;
            const rect = elem.getBoundingClientRect();
            if (!isSeen(elem, rect)) return;
            // WHY rect.right > 0: a thing all the way out at the left is put there to hide it.
            const isOutX = (rect.right > screenWidth + 1 || (rect.left < -1 && rect.right > 0)) && !scrollsOn(elem, "overflowX");
            const isOutY = (rect.top > screenHeight + 1) && !scrollsOn(elem, "overflowY");
            if (isOutX || isOutY) addOnce(report.offScreen, nameOf(elem) + " leaves the screen (" + Math.round(rect.left) + ", " + Math.round(rect.top) + ")");
            else checkCut(elem, rect);
        });
    };

    const send = function () {
        report.views = Object.keys(window.checkViews || {});
        const request = new XMLHttpRequest();
        request.open("POST", "/__report", false);
        request.send(JSON.stringify(report));
    };

    window.addEventListener("load", function () {
        setTimeout(async function () {
            try {
                if (viewName) await window.checkViews[viewName]();
            } catch (error) {
                addOnce(report.errors, "Error in checkViews." + viewName + ": " + error.message);
            }
            setTimeout(function () {
                tellNewSizes();
                setTimeout(function () { // What a new size starts with a timer (a chart moves its legend) is done too
                    tellNewSizes();
                    finishMotions();
                    checkLayout();
                    checkMouseListeners();
                    send();
                }, 100);
            }, 900);
        }, 900);
    });
};

const frameOf = function (pageName, width, viewName) {
    const address = "/" + encodeURI(pageName) + "?__view=" + encodeURIComponent(viewName);
    return '<!DOCTYPE html><html><body style="margin:0;background:#fff"><iframe src="' + address + '" style="display:block;width:' + width + "px;height:" + WINDOW_HEIGHT + 'px;border:0"></iframe></body></html>';
};

// *** THE SERVERS
const answerFile = function (browser, urlPath, response) {
    const file = findFile(SERVED_FOLDER, urlPath);
    if (!file) {
        if (!/favicon/.test(urlPath)) browser.missingFiles.add(urlPath);
        response.writeHead(404);
        response.end();
        return;
    }
    const type = typeOf(file);
    if (/\.html?$/i.test(file)) {
        const html = fs.readFileSync(file, "utf8").replace(/<head[^>]*>/i, (head) => head + '<script src="/__check.js"></script>');
        response.writeHead(200, { "Content-Type": type });
        response.end(html);
        return;
    }
    response.writeHead(200, { "Content-Type": type });
    fs.createReadStream(file).pipe(response);
};

const answer = function (browser, request, response) {
    const url = new URL(request.url, "http://127.0.0.1");
    if (url.pathname === "/__check.js") {
        response.writeHead(200, { "Content-Type": "text/javascript" });
        response.end("(" + PAGE_CHECK.toString() + ")();");
        return;
    }
    if (url.pathname === "/__frame") {
        response.writeHead(200, { "Content-Type": "text/html" });
        response.end(frameOf(url.searchParams.get("page"), url.searchParams.get("width"), url.searchParams.get("view") || ""));
        return;
    }
    if (url.pathname === "/__report") {
        let body = "";
        request.on("data", (part) => { body += part; });
        request.on("end", function () {
            browser.report = JSON.parse(body);
            response.writeHead(200);
            response.end();
        });
        return;
    }
    answerFile(browser, url.pathname, response);
};

// *** CHROME
// WHY a server of its own for each browser: what it was asked for (a report, a file that is not there) belongs to the
//     one view that browser has open. And a profile of its own: Chrome opens a profile only once.
const createBrowser = async function (program) {
    const browser = { program: program, profile: fs.mkdtempSync(path.join(os.tmpdir(), "basic-check-")), missingFiles: new Set(), report: null };
    browser.server = http.createServer((request, response) => answer(browser, request, response));
    await new Promise((resolve) => browser.server.listen(0, "127.0.0.1", resolve));
    browser.port = browser.server.address().port;
    return browser;
};

// WHY it may fail: on a busy computer Chrome still writes into its profile for a moment after it closed. The work is
//     done by then, and the system clears its folder of temporary files.
const removeProfile = function (folder) {
    try {
        fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch (error) { }
};

const removeBrowser = function (browser) {
    browser.server.close();
    removeProfile(browser.profile);
};

const findBrowser = function () {
    const programs = [process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA].filter(Boolean);
    const places = [
        process.env.CHROME_PATH,
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge",
        "/usr/bin/microsoft-edge-stable",
        "/snap/bin/chromium", // WHY: the Chromium of Ubuntu is a snap; it has no /usr/bin/chromium
    ];
    programs.forEach(function (folder) {
        places.push(path.join(folder, "Google", "Chrome", "Application", "chrome.exe"));
        places.push(path.join(folder, "Microsoft", "Edge", "Application", "msedge.exe"));
    });
    return places.find((place) => place && fs.existsSync(place)) || null;
};

const openInBrowser = function (browser, address, picture, width) {
    return new Promise(function (resolve) {
        const windowWidth = Math.max(width, SMALLEST_WINDOW);
        const child = spawn(browser.program, [
            "--headless=new", ...LOOK_OPTIONS, "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--no-default-browser-check",
            "--user-data-dir=" + browser.profile, "--window-size=" + windowWidth + "," + WINDOW_HEIGHT,
            "--virtual-time-budget=" + WAIT_FOR_PAGE_MS, "--screenshot=" + picture, address,
        ], { stdio: "ignore" });
        const timer = setTimeout(() => child.kill(), STOP_CHROME_MS);
        child.on("close", function () {
            clearTimeout(timer);
            resolve();
        });
        child.on("error", resolve);
    });
};

const printList = function (title, list) {
    if (!list.length) return;
    console.log("  " + title + " (" + list.length + "):");
    list.slice(0, MAX_PROBLEMS_SHOWN).forEach((item) => console.log("    - " + item));
    if (list.length > MAX_PROBLEMS_SHOWN) console.log("    ... and " + (list.length - MAX_PROBLEMS_SHOWN) + " more");
};

const checkOne = async function (browser, { pageName, width, viewName }) {
    browser.report = null;
    browser.missingFiles.clear();
    const pagePart = pageName.replace(/\.html?$/i, "").replace(/[\\/]/g, "-");
    const picture = path.join(PICTURES, pagePart + "-" + width + "-" + (viewName || "start") + ".png");
    const address = "http://127.0.0.1:" + browser.port + "/__frame?page=" + encodeURIComponent(pageName) + "&width=" + width + "&view=" + encodeURIComponent(viewName);
    await openInBrowser(browser, address, picture, width);
    const isFinished = Boolean(browser.report);
    const report = browser.report || { errors: ["The page did not finish: it may have stopped with an error."], offScreen: [], cut: [], logs: [], views: [] };
    const missing = Array.from(browser.missingFiles);
    const count = report.errors.length + report.offScreen.length + report.cut.length + missing.length;
    return { width: width, viewName: viewName, picture: picture, report: report, missing: missing, count: count, views: report.views, isFinished: isFinished };
};

const printView = function ({ width, viewName, picture, report, missing, count }) {
    console.log((count ? "PROBLEM " : "ok      ") + width + " px, " + (viewName || "start") + "   picture: .check/" + path.basename(picture));
    printList("Errors", report.errors);
    printList("Files not found", missing);
    printList("Leaves the screen", report.offScreen);
    printList("Cut by its parent", report.cut);
    printList("console.log", report.logs);
};

// Several views at once, a browser each. The results stand in the order of the views
const checkAll = async function (browsers, views) {
    const results = [];
    let next = 0;
    await Promise.all(browsers.map(async function (browser) {
        while (next < views.length) {
            const index = next++;
            results[index] = await checkOne(browser, views[index]);
        }
    }));
    await tryAgainAlone(browsers[0], views, results);
    return results;
};

// WHY: on a very busy computer a page that is right did not finish in time beside the others
const tryAgainAlone = async function (browser, views, results) {
    let failedAgain = 0;
    for (let index = 0; index < views.length && failedAgain < MAX_FAILED_AGAIN; index++) {
        if (results[index].isFinished) continue;
        results[index] = await checkOne(browser, views[index]);
        if (!results[index].isFinished) failedAgain++;
    }
};

// The start of a page tells which views it has
const checkPage = async function (browsers, pageName) {
    const starts = await checkAll(browsers, WIDTHS.map((width) => ({ pageName: pageName, width: width, viewName: "" })));
    const views = starts.flatMap((start) => start.views.map((viewName) => ({ pageName: pageName, width: start.width, viewName: viewName })));
    const results = await checkAll(browsers, views);
    return starts.flatMap(function (start) {
        const ofWidth = results.filter((result) => result.width === start.width);
        // What the page writes at every open is told once, with its start
        ofWidth.forEach(({ report }) => { report.logs = report.logs.filter((line) => !start.report.logs.includes(line)); });
        return [start].concat(ofWidth);
    });
};

// Every page of the project, also the ones in folders. The start page comes first.
const findPages = function (folder = "") {
    const pages = [];
    fs.readdirSync(path.join(SERVED_FOLDER, folder), { withFileTypes: true }).forEach(function (entry) {
        const relativePath = folder ? folder + "/" + entry.name : entry.name;
        if (entry.isDirectory()) {
            if (!NOT_PAGE_FOLDERS.has(entry.name)) pages.push(...findPages(relativePath));
        } else if (/\.html?$/i.test(entry.name)) {
            pages.push(relativePath);
        }
    });
    pages.sort((a, b) => Number(/^index\./i.test(b)) - Number(/^index\./i.test(a)));
    return pages;
};

const run = async function () {
    const program = findBrowser();
    if (!program) {
        console.log("Chrome or Edge was not found, so the page was not checked. Set CHROME_PATH to its file.");
        return 2;
    }
    if (!fs.existsSync(SERVED_FOLDER)) {
        console.log("dist/ does not exist. Run: node _basic/tools/build.js");
        return 2;
    }
    const allPages = findPages();
    const isSkipped = (pageName) => /<meta\s+name=["']basic-check["']\s+content=["']skip["']/i.test(fs.readFileSync(path.join(SERVED_FOLDER, pageName), "utf8"));
    const pages = allPages.filter((pageName) => !isSkipped(pageName));
    if (!pages.length) {
        console.log("There is no .htm page.");
        return 2;
    }
    fs.mkdirSync(PICTURES, { recursive: true });
    fs.readdirSync(PICTURES).filter((name) => OWN_PICTURE.test(name)).forEach((name) => fs.rmSync(path.join(PICTURES, name), { force: true }));
    const browsers = await Promise.all(Array.from({ length: BROWSER_COUNT }, () => createBrowser(program)));
    let problems = 0;
    for (const pageName of pages) {
        if (pages.length > 1) console.log("\n" + pageName);
        const results = await checkPage(browsers, pageName);
        results.forEach(printView);
        problems += results.reduce((sum, result) => sum + result.count, 0);
    }
    browsers.forEach(removeBrowser);
    if (allPages.length > pages.length) console.log((allPages.length - pages.length) + " page(s) skipped by their basic-check tag.");
    console.log(problems ? problems + " problem(s). Look at the pictures in .check/ too." : "No problem found. Look at the pictures in .check/ too: this check can not judge the design.");
    return problems ? 1 : 0;
};

if (require.main === module) {
    run().then((code) => process.exit(code), function (error) {
        console.error(error.message);
        process.exit(2);
    });
}

module.exports = { findBrowser: findBrowser, removeProfile: removeProfile };
