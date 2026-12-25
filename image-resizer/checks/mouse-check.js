/* Bismillah */

/*

mouse-check.js - Small Copies

THE MOUSE CHECK: the compare view used as a person uses it, with a mouse, in Chrome (the page with its samples).
The mouse is real input of Chrome (DevTools: Input.dispatchMouseEvent): the browser finds the object under the pointer
itself, as it does for a hand. WHY: an event made by the code (dispatchEvent) goes to the object it is given, also
to one the mouse can not reach (pointer-events: none of basic.css), and a check of that kind passed while the line
did not move under a real mouse.

    node --experimental-websocket checks/mouse-check.js        (in the root of the project; Node 20 or newer)

It clicks a row of the table, drags the line, double clicks a close up and back, scrolls a close up with the wheel,
drags the handle and closes the view with Escape. A line for every step, PASS or FAIL; pictures in .check/mouse-*.png.
Chrome or Edge is needed (CHROME_PATH: its file). Nothing of this is in the app.

Started Date: December 2026

*/

"use strict";

const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.join(__dirname, "..", "ui");
const PICTURES = path.join(__dirname, "..", ".check");
const WINDOW = { width: 980, height: 760 }; // the first size of the window (tauri.conf.json)
const WAIT_LIMIT = 15000; // ms
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".ttf": "font/ttf" };

const lines = [];
let failed = 0;
const expect = function (isTrue, text) {
    lines.push((isTrue ? "PASS " : "FAIL ") + text);
    console.log(lines[lines.length - 1]);
    if (!isTrue) failed++;
};

const sleep = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
};

// The files of ui/, nothing else
const serve = function () {
    const server = http.createServer(function (request, answer) {
        const name = decodeURIComponent(request.url.split("?")[0]);
        const file = path.normalize(path.join(ROOT, name == "/" ? "index.html" : name));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
            answer.writeHead(404);
            answer.end();
            return;
        }
        answer.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
        fs.createReadStream(file).pipe(answer);
    });
    return new Promise(function (resolve) {
        server.listen(0, "127.0.0.1", function () { resolve(server); });
    });
};

const findChrome = function () {
    const places = [process.env.CHROME_PATH,
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/microsoft-edge"];
    ["PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"].forEach(function (name) {
        if (process.env[name]) places.push(path.join(process.env[name], "Google", "Chrome", "Application", "chrome.exe"));
    });
    return places.find(function (place) { return place && fs.existsSync(place); });
};

// Chrome with a port for DevTools; the answer: the address of the page of the app
const openChrome = async function (program, address) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), "small-copies-mouse-"));
    const chrome = spawn(program, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
        "--remote-debugging-port=0", "--user-data-dir=" + profile, "--window-size=" + WINDOW.width + "," + WINDOW.height,
        "--force-device-scale-factor=1", address], { stdio: "ignore" });
    const portFile = path.join(profile, "DevToolsActivePort");
    const started = Date.now();
    while (!fs.existsSync(portFile) && Date.now() - started < WAIT_LIMIT) await sleep(100);
    const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
    let pageAddress = null;
    while (!pageAddress && Date.now() - started < WAIT_LIMIT) {
        const list = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
        const target = list.find(function (item) { return item.type == "page" && item.url.startsWith(address); });
        pageAddress = target && target.webSocketDebuggerUrl;
        if (!pageAddress) await sleep(100);
    }
    return { chrome: chrome, profile: profile, pageAddress: pageAddress };
};

// A small client of the DevTools protocol
const connect = function (address) {
    const socket = new WebSocket(address);
    const waiting = new Map();
    let last = 0;
    socket.addEventListener("message", function (event) {
        const message = JSON.parse(event.data);
        if (!message.id || !waiting.has(message.id)) return;
        const { resolve, reject } = waiting.get(message.id);
        waiting.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
    });
    const send = function (method, params = {}) {
        last++;
        const id = last;
        socket.send(JSON.stringify({ id: id, method: method, params: params }));
        return new Promise(function (resolve, reject) { waiting.set(id, { resolve, reject }); });
    };
    return new Promise(function (resolve) {
        socket.addEventListener("open", function () { resolve({ send: send, close: function () { socket.close(); } }); });
    });
};

const run = async function () {

    const program = findChrome();
    if (!program) {
        console.log("Chrome or Edge was not found. Set CHROME_PATH to its file.");
        process.exit(2);
    }
    const server = await serve();
    const address = "http://127.0.0.1:" + server.address().port + "/";
    const browser = await openChrome(program, address);
    const devtools = await connect(browser.pageAddress);
    fs.mkdirSync(PICTURES, { recursive: true });

    // The value of a text of JavaScript in the page
    const value = async function (code) {
        const answer = await devtools.send("Runtime.evaluate", { expression: code, returnByValue: true, awaitPromise: true });
        if (answer.exceptionDetails) throw new Error(code + ": " + answer.exceptionDetails.text + " " + JSON.stringify(answer.exceptionDetails.exception && answer.exceptionDetails.exception.description));
        return answer.result.value;
    };
    const until = async function (code, text) {
        const started = Date.now();
        while (Date.now() - started < WAIT_LIMIT) {
            if (await value(code)) return true;
            await sleep(50);
        }
        expect(false, "waited " + WAIT_LIMIT / 1000 + " s for: " + text);
        return false;
    };
    // The mouse: real input of Chrome, at a point of the window
    const mouse = function (type, x, y, extra = {}) {
        return devtools.send("Input.dispatchMouseEvent", Object.assign({ type: type, x: x, y: y, button: "left", clickCount: 1 }, extra));
    };
    const click = async function (x, y, count = 1) {
        await mouse("mouseMoved", x, y, { button: "none" });
        for (let index = 1; index <= count; index++) {
            await mouse("mousePressed", x, y, { buttons: 1, clickCount: index });
            await mouse("mouseReleased", x, y, { buttons: 0, clickCount: index });
        }
    };
    const drag = async function (from, to, steps = 8) {
        await mouse("mouseMoved", from.x, from.y, { button: "none" });
        await mouse("mousePressed", from.x, from.y, { buttons: 1 });
        for (let step = 1; step <= steps; step++) {
            const x = from.x + (to.x - from.x) * step / steps;
            const y = from.y + (to.y - from.y) * step / steps;
            await mouse("mouseMoved", x, y, { buttons: 1 });
        }
        await mouse("mouseReleased", to.x, to.y, { buttons: 0 });
    };
    const picture = async function (name) {
        const shot = await devtools.send("Page.captureScreenshot", { format: "png" });
        fs.writeFileSync(path.join(PICTURES, "mouse-" + name + ".png"), Buffer.from(shot.data, "base64"));
    };
    const rectOf = function (code) {
        return value("(function () { const box = (" + code + ").getBoundingClientRect(); return { left: box.left, top: box.top, width: box.width, height: box.height }; })()");
    };

    // The errors of the page, from its first line: the page is loaded again with the catcher in it
    await devtools.send("Page.enable");
    await devtools.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__mouseCheckErrors = []; window.addEventListener('error', function (event) { window.__mouseCheckErrors.push(String(event.message)); }); window.addEventListener('unhandledrejection', function (event) { window.__mouseCheckErrors.push(String(event.reason)); });" });
    await devtools.send("Page.reload");
    await sleep(500);

    try {
        await until("typeof Copies != 'undefined' && typeof Compare != 'undefined' && Boolean(table)", "the page");

        // The sample job (a drop in a browser), then a click on the third row with the mouse
        await value("startCopies(Backend.SAMPLE_DROP), true");
        await until("Boolean(Copies.done)", "the end of the sample job");
        await sleep(300);
        const rowCell = await value("(function () { const cells = Array.from(table.elem.querySelectorAll('*')).filter(function (element) { return element.children.length == 0 && element.textContent == 'menu.jpg'; }); const box = cells[0].getBoundingClientRect(); return { x: box.left + box.width / 2, y: box.top + box.height / 2 }; })()");
        await click(rowCell.x, rowCell.y);
        await until("Compare.isOpen() && Compare.size.width > 0", "the compare view opened by a click on a row");
        expect(await value("Compare.isOpen() && Compare.row.name == 'menu.jpg'"), "a click with the mouse on a row opens its compare view");

        // Drag the line from the middle to a quarter, on the picture (not on the handle)
        const frame = await rectOf("Compare.frame.elem");
        const middleY = frame.top + frame.height * 0.3;
        await drag({ x: frame.left + frame.width * 0.5, y: middleY }, { x: frame.left + frame.width * 0.25, y: middleY });
        const afterDrag = await value("Compare.split");
        expect(Math.abs(afterDrag - 0.25) < 0.02, "a drag on the picture moves the line with the mouse: 50% → " + Math.round(afterDrag * 100) + "%");
        const lineLeft = await value("Compare.line.elem.getBoundingClientRect().left");
        expect(Math.abs(lineLeft - (frame.left + frame.width * 0.25)) < 3, "the line is drawn where the mouse let it go");
        await picture("dragged");

        // A press without a move puts the line there
        await click(frame.left + frame.width * 0.7, middleY);
        expect(Math.abs(await value("Compare.split") - 0.7) < 0.02, "a click on the picture puts the line under the mouse");

        // Drag the handle itself back to the middle (WHY from 70%: a line that does not move must not pass)
        expect(Math.abs(await value("Compare.split") - 0.7) < 0.02, "(the line is at 70% before the handle is dragged)");
        const handle = await rectOf("Compare.handle.elem");
        const handleMiddle = { x: handle.left + handle.width / 2, y: handle.top + handle.height / 2 };
        await drag(handleMiddle, { x: frame.left + frame.width * 0.5, y: handleMiddle.y });
        expect(Math.abs(await value("Compare.split") - 0.5) < 0.02, "a drag of the handle moves the line: " + Math.round(await value("Compare.split") * 100) + "%");

        // A double click: a close up of that point, then back
        const fitWidth = await value("Compare.frame.width");
        const point = { x: frame.left + frame.width * 0.3, y: frame.top + frame.height * 0.4 };
        await click(point.x, point.y, 2);
        await sleep(100);
        const closeWidth = await value("Compare.frame.width");
        expect(await value("Compare.isCloseUp == 1") && closeWidth > fitWidth, "a double click with the mouse shows a close up: " + fitWidth + " → " + closeWidth + " px");
        const under = await value("(function () { const box = Compare.frame.elem.getBoundingClientRect(); return { x: (" + point.x + " - box.left) / box.width, y: (" + point.y + " - box.top) / box.height }; })()");
        expect(Math.abs(under.x - 0.3) < 0.03 && Math.abs(under.y - 0.4) < 0.03, "the point double clicked stays under the mouse: " + Math.round(under.x * 100) + "%, " + Math.round(under.y * 100) + "%");
        await picture("close-up");

        // The wheel moves a close up
        const scrollBefore = await value("Compare.viewport.elem.scrollTop");
        await mouse("mouseWheel", point.x, point.y, { deltaX: 0, deltaY: 200, button: "none" });
        await sleep(200);
        const scrollAfter = await value("Compare.viewport.elem.scrollTop");
        expect(scrollAfter > scrollBefore, "the wheel scrolls a close up: " + Math.round(scrollBefore) + " → " + Math.round(scrollAfter) + " px");
        const handleAfterScroll = await rectOf("Compare.handle.elem");
        const stage = await rectOf("Compare.stage.elem");
        expect(handleAfterScroll.top >= stage.top && handleAfterScroll.top + handleAfterScroll.height <= stage.top + stage.height, "the handle stays in sight after a scroll");

        // A drag in a close up still moves the line
        const zoomed = await rectOf("Compare.frame.elem");
        const zoomedY = stage.top + stage.height / 2;
        const splitBefore = await value("Compare.split");
        const fromX = stage.left + stage.width * 0.2;
        const toX = stage.left + stage.width * 0.8;
        await drag({ x: fromX, y: zoomedY }, { x: toX, y: zoomedY });
        const expected = (toX - zoomed.left) / zoomed.width;
        const splitNow = await value("Compare.split");
        expect(Math.abs(splitNow - expected) < 0.01 && Math.abs(splitNow - splitBefore) > 0.05, "a drag in a close up moves the line: " + Math.round(splitBefore * 100) + "% → " + Math.round(splitNow * 100) + "%");

        await click(stage.left + stage.width / 2, zoomedY, 2);
        await sleep(100);
        expect(await value("Compare.isCloseUp == 0") && await value("Compare.frame.width") == fitWidth, "a second double click shows the whole picture again");

        // The buttons with the mouse: Close up, then the next photo
        const zoomButton = await rectOf("Compare.btnZoom.elem");
        await click(zoomButton.left + zoomButton.width / 2, zoomButton.top + zoomButton.height / 2);
        expect(await value("Compare.isCloseUp == 1"), "a click on Close up shows a close up");
        await click(zoomButton.left + zoomButton.width / 2, zoomButton.top + zoomButton.height / 2);
        const afterButton = await rectOf("Compare.btnAfter.elem");
        await click(afterButton.left + afterButton.width / 2, afterButton.top + afterButton.height / 2);
        await until("Compare.row.name == 'mountains.jpg' && Compare.size.width > 0", "the next photo");
        expect(await value("Compare.row.name == 'mountains.jpg'"), "a click on the arrow shows the next photo");

        // Escape (a key of Chrome) closes it
        await devtools.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await devtools.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        expect(await value("!Compare.isOpen()"), "Escape closes the compare view");
        const errors = await value("window.__mouseCheckErrors || []");
        expect(errors.length == 0, "no error in the page" + (errors.length ? ": " + errors.join(" | ") : ""));
    } catch (error) {
        expect(false, "the check stopped: " + error.message);
    }

    devtools.close();
    browser.chrome.kill();
    server.close();
    try { fs.rmSync(browser.profile, { recursive: true, force: true }); } catch (error) { /* Chrome may still hold it */ }
    console.log(failed == 0 ? "MOUSE CHECK: ALL PASS" : "MOUSE CHECK: " + failed + " FAILED");
    process.exit(failed == 0 ? 0 : 1);

};

run();
