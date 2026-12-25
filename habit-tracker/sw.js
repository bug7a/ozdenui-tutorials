"use strict";

// The offline worker of Small steps. tools/publish.js writes it into dist/sw.js with the list of the files and a
// version made from their content: every change to a file gives a new version, and nothing else does.
//
// - Its scope is the folder of the app: it answers only the requests of that folder.
// - Its caches are named "small-steps <folder> <version>". It deletes only the old caches with its own name and
//   folder: the caches of the other apps of the site, and of a copy of this app in another folder, stay.
// - A new version is kept whole first. Only when every file is in, it takes over and the old cache goes; if one file
//   can not be fetched, the old version stays, whole, and the next open tries again. A phone is never left half new.
// - The files come from the cache, so it opens with no internet. One version at a time: never old and new mixed.

const APP_NAME = "small-steps";
const VERSION = "61625c70cb43";
const FILES = [
    "app/app-clock.js",
    "app/app-install.js",
    "app/app.js",
    "app/calendar.js",
    "app/habit-counts.js",
    "app/habit-store.js",
    "app/month-view.js",
    "app/sample-habits.js",
    "assets/icons/icon-180.png",
    "assets/icons/icon-192.png",
    "assets/icons/icon-512.png",
    "assets/icons/icon-maskable-512.png",
    "assets/icons/icon-maskable.svg",
    "assets/icons/icon.svg",
    "basic/LICENSE",
    "basic/basic.min.css",
    "basic/basic.min.js",
    "basic/font/open-sans/LICENSE.txt",
    "basic/font/open-sans/OpenSans-Bold.ttf",
    "basic/font/open-sans/OpenSans-Bold.woff2",
    "basic/font/open-sans/OpenSans-Regular.ttf",
    "basic/font/open-sans/OpenSans-Regular.woff2",
    "basic/scroll-bar.min.js",
    "comp/components.min.js",
    "index.html",
    "manifest.webmanifest"
];

const SCOPE = self.registration.scope;
const CACHE_PREFIX = APP_NAME + " " + SCOPE + " ";
const CACHE_NAME = CACHE_PREFIX + VERSION;
const PAGE = "index.html";

self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME)
            // WHY cache "reload": the files of the new version, not the ones the browser keeps from before
            .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" }))))
            .then(() => self.skipWaiting())
            // WHY: a version that could not be fetched whole leaves no half cache behind
            .catch((error) => caches.delete(CACHE_NAME).then(() => { throw error; }))
    );
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys()
            .then((names) => Promise.all(names
                .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
                .map((name) => caches.delete(name))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", function (event) {
    const request = event.request;
    if (request.method !== "GET" || !request.url.startsWith(SCOPE)) return;
    const cached = request.mode === "navigate"
        // WHY the page for every open: the address may carry ?now= (a test day) or be the bare folder
        ? caches.open(CACHE_NAME).then((cache) => cache.match(PAGE))
        : caches.open(CACHE_NAME).then((cache) => cache.match(request, { ignoreSearch: true }));
    event.respondWith(cached.then((response) => response || fetch(request)));
});
