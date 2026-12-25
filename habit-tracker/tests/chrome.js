"use strict";

// A headless Chrome (or Edge), driven over its DevTools protocol, and a small file server.
// Used by nights.js and offline.js. It needs a Node.js with WebSocket
// (22 and newer, or 20 with --experimental-websocket).

const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

const CONTENT_TYPES = {
    ".htm": "text/html", ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png",
    ".svg": "image/svg+xml", ".ttf": "font/ttf", ".woff": "font/woff", ".woff2": "font/woff2", ".json": "application/json",
    ".webmanifest": "application/manifest+json", ".txt": "text/plain",
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const findChrome = function () {
    const places = [
        process.env.CHROME_PATH,
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/microsoft-edge",
    ];
    return places.find((place) => place && fs.existsSync(place)) || null;
};

// mounts: { "/url/prefix/": "/a/folder" }. The longest prefix wins; a folder address gives its index.html (or .htm).
const startServer = function (mounts, port = 0) {
    const prefixes = Object.keys(mounts).sort((a, b) => b.length - a.length);
    const server = http.createServer(function (request, response) {
        const urlPath = decodeURIComponent(new URL(request.url, "http://x").pathname);
        const prefix = prefixes.find((candidate) => urlPath.startsWith(candidate));
        let file = prefix ? path.join(mounts[prefix], urlPath.slice(prefix.length)) : "";
        if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) {
            file = [path.join(file, "index.html"), path.join(file, "index.htm")].find((candidate) => fs.existsSync(candidate)) || "";
        }
        if (!file || !file.startsWith(mounts[prefix]) || !fs.existsSync(file)) {
            response.writeHead(404);
            response.end();
            return;
        }
        response.writeHead(200, { "Content-Type": CONTENT_TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-cache" });
        fs.createReadStream(file).pipe(response);
    });
    return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
};

const send = function (chrome, method, params = {}) {
    const id = chrome.nextId++;
    chrome.socket.send(JSON.stringify({ id, method, params }));
    return new Promise(function (resolve, reject) {
        chrome.waiting.set(id, function (message) {
            if (message.error) reject(new Error(method + ": " + message.error.message));
            else resolve(message.result);
        });
    });
};

const startChrome = async function (program, size) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), "small-steps-chrome-"));
    const child = spawn(program, [
        "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--hide-scrollbars",
        "--remote-debugging-port=0", "--user-data-dir=" + profile, "--window-size=" + size.width + "," + size.height, "about:blank",
    ], { stdio: "ignore" });
    const portFile = path.join(profile, "DevToolsActivePort");
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await wait(100);
    const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
    const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
    const pageTarget = targets.find((target) => target.type === "page");
    const socket = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve) => socket.addEventListener("open", resolve));
    const chrome = { child, profile, socket, nextId: 1, waiting: new Map(), loadWaiters: [], events: [] };
    socket.addEventListener("message", function (event) {
        const message = JSON.parse(event.data);
        if (message.id && chrome.waiting.has(message.id)) {
            chrome.waiting.get(message.id)(message);
            chrome.waiting.delete(message.id);
        }
        if (message.method === "Page.loadEventFired") chrome.loadWaiters.splice(0).forEach((resolve) => resolve());
        if (message.method) chrome.events.push(message);
    });
    await send(chrome, "Page.enable");
    await send(chrome, "Runtime.enable");
    await send(chrome, "Emulation.setDeviceMetricsOverride", { width: size.width, height: size.height, deviceScaleFactor: 1, mobile: false });
    return chrome;
};

// WHY wait for the exit: Chrome still writes its profile for a moment after it is told to stop
const stopChrome = async function (chrome) {
    const exited = new Promise((resolve) => chrome.child.once("exit", resolve));
    chrome.socket.close();
    chrome.child.kill();
    await exited;
    try {
        fs.rmSync(chrome.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch (error) { } // On a busy computer a part of Chrome still writes there: it is a folder of temporary files
};

const navigate = async function (chrome, url, settleMs) {
    const loaded = new Promise((resolve) => chrome.loadWaiters.push(resolve));
    await send(chrome, "Page.navigate", { url });
    await loaded;
    await wait(settleMs);
};

const evaluate = async function (chrome, code) {
    const result = await send(chrome, "Runtime.evaluate", { expression: "(async function () { " + code + " })()", returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception ? result.exceptionDetails.exception.description : result.exceptionDetails.text);
    return result.result.value;
};

const screenshot = async function (chrome, file) {
    const shot = await send(chrome, "Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
};

module.exports = { wait, findChrome, startServer, startChrome, stopChrome, send, navigate, evaluate, screenshot };
