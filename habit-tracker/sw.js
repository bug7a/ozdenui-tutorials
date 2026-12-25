"use strict";

// The app opens with no internet: this worker keeps its files on the phone or the computer of the visitor.
// Made by node _basic/tools/build.js, with the list of the files and a version made from their content: a change of a
// file gives a new version, and nothing else does. Do not change it by hand: the next build writes it again.
//
// - It answers only for the files of its list, in its own folder. Everything else (a service, another app) goes to the
//   internet as before.
// - A new version is kept whole first. Only when every file is in, it takes over and the old one goes: old and new
//   files are never mixed. When one can not be fetched, the old version stays and the next open tries again.
// - No file in the list: the app was made to need the internet again ("basicjs_offline": false in the manifest). The
//   worker takes its files away, then itself.

const VERSION = "f283770fae21";
const FILES = [
    "LICENSE",
    "app/app-clock.js",
    "app/app-install.js",
    "app/app.js",
    "app/calendar.js",
    "app/habit-counts.js",
    "app/habit-store.js",
    "app/month-view.js",
    "app/sample-habits.js",
    "assets/icon.svg",
    "assets/icons/icon-180.png",
    "assets/icons/icon-192.png",
    "assets/icons/icon-512.png",
    "assets/icons/icon-maskable-512.png",
    "basic/LICENSE",
    "basic/basic.min.css",
    "basic/basic.min.js",
    "basic/font/open-sans/LICENSE.txt",
    "basic/font/open-sans/OpenSans-Bold.ttf",
    "basic/font/open-sans/OpenSans-Bold.woff2",
    "basic/font/open-sans/OpenSans-Regular.ttf",
    "basic/font/open-sans/OpenSans-Regular.woff2",
    "basic/offline.js",
    "basic/scroll-bar.min.js",
    "comp/components.min.js",
    "index.html",
    "manifest.webmanifest"
];

const PAGE = "index.html";
const SCOPE = self.registration.scope;
// WHY the scope in the name: the caches of a site are shared by its folders, and another app may be in one of them
const CACHE_PREFIX = "basicjs-offline " + SCOPE + " ";
const CACHE_NAME = CACHE_PREFIX + VERSION;
const KEPT = new Set(FILES);

const addressOf = (file) => new URL(encodeURI(file).replace(/\?/g, "%3F").replace(/#/g, "%23"), SCOPE).href;

const fetchFile = async function (file) {
    // WHY ?v= and "reload": the browser and the host both keep older copies, and one of them would stay in the new version
    const response = await fetch(new Request(addressOf(file) + "?v=" + VERSION, { cache: "reload" }));
    // (404 too: sw.js was sent to the host before this file, or the file was forgotten. A half version would not open.)
    if (!response.ok) throw new Error("The new version is not kept yet, " + file + ": " + response.status);
    if (!response.redirected) return response;
    // WHY a new answer: a browser opens no page from an answer that was redirected (some hosts send index.html to ./)
    return new Response(await response.blob(), { headers: response.headers });
};

const keepFiles = async function () {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(FILES.map(async function (file) {
        await cache.put(addressOf(file), await fetchFile(file));
    }));
};

const removeOldVersions = async function () {
    const names = await caches.keys();
    const old = names.filter((name) => name.startsWith(CACHE_PREFIX) && (name !== CACHE_NAME || !FILES.length));
    await Promise.all(old.map((name) => caches.delete(name)));
};

// WHY: a sound or a video asks for a part of its file, and Safari plays nothing when it gets the whole one
const partOf = async function (response, range) {
    const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(range) || [];
    if (!first && !last) return response;
    const data = await response.arrayBuffer();
    const size = data.byteLength;
    const start = first ? Number(first) : Math.max(0, size - Number(last));
    const end = (first && last) ? Math.min(Number(last), size - 1) : size - 1;
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
    return new Response(data.slice(start, end + 1), {
        status: 206,
        headers: {
            "Content-Type": response.headers.get("Content-Type") || "",
            "Content-Range": "bytes " + start + "-" + end + "/" + size,
            "Content-Length": String(end - start + 1),
        },
    });
};

const answerFrom = async function (file, request) {
    const cache = await caches.open(CACHE_NAME);
    const response = await cache.match(addressOf(file));
    if (!response) return fetch(request); // The browser may take kept files away when the disk is full
    const range = request.headers.get("Range");
    return range ? partOf(response, range) : response;
};

// The files an address may mean: "" and "docs/" are the page of that folder, "about" is about.html on some hosts
const filesOf = function (request) {
    let name = new URL(request.url).pathname.slice(new URL(SCOPE).pathname.length);
    try {
        name = decodeURIComponent(name);
    } catch (error) { } // An address with a wrong % code: it is in no list
    if (request.mode !== "navigate") return [name];
    if (!name || name.endsWith("/")) return [name + "index.html", name + "index.htm"];
    return [name, name + ".html", name + ".htm"];
};

self.addEventListener("install", function (event) {
    event.waitUntil(keepFiles().then(() => self.skipWaiting(), async function (error) {
        await caches.delete(CACHE_NAME); // no half version
        throw error;
    }));
});

self.addEventListener("activate", function (event) {
    event.waitUntil(removeOldVersions().then(() => FILES.length ? self.clients.claim() : self.registration.unregister()));
});

self.addEventListener("fetch", function (event) {
    const request = event.request;
    if (!FILES.length || request.method !== "GET" || !request.url.startsWith(SCOPE)) return;
    const file = filesOf(request).find((name) => KEPT.has(name));
    if (file) event.respondWith(answerFrom(file, request));
    // A page that is not in the list: from the internet, and with no internet the first page of the app
    else if (request.mode === "navigate") event.respondWith(fetch(request).catch(() => answerFrom(PAGE, request)));
});
