"use strict";

// The app on a site, in Chrome: in its folder next to another app, with no internet, and through new versions.
// It builds the versions itself, in a temporary folder (node _basic/tools/build.js makes the offline files). Every step
// says what should be seen, then what was.
//
// RUN (in the project folder): node --experimental-websocket tests/offline.js   (Node 22 and newer: node tests/offline.js)

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { wait, findChrome, startServer, startChrome, stopChrome, send, navigate, evaluate, screenshot } = require("./chrome.js");

const PROJECT = path.join(__dirname, "..");
const PICTURES = path.join(PROJECT, ".check", "offline");
const PHONE = { width: 390, height: 844 };
const SETTLE_MS = 900;
const APP_PATH = "/apps/small-steps/";
const OTHER_PATH = "/apps/other/";
const OTHER_KEY = "other-app-days";
const OTHER_CACHE = "other-app v1";
const HOST = "small-steps.localhost"; // WHY: on 127.0.0.1 the kit keeps no offline files; Chrome opens this name on this computer too
const OWN_CACHE = "basicjs-offline "; // the caches the worker of the kit makes begin so
const FIRST_CACHE = "small-steps "; // those of the first versions
const OWN_KEYS = ["small-steps", "small-steps-test-copy"];

// *** RESULTS

const results = { seen: 0, surprises: [] };
let scene = "";

const startScene = function (title) {
    scene = title;
    console.log("\n=== " + title);
};

const see = function (what, expected, actual) {
    const isSame = JSON.stringify(expected) === JSON.stringify(actual);
    results.seen++;
    console.log((isSame ? "  ok        " : "  SURPRISE  ") + what);
    console.log("            expected: " + JSON.stringify(expected));
    if (!isSame) {
        console.log("            saw:      " + JSON.stringify(actual));
        results.surprises.push(scene + ": " + what);
    }
};

// *** THE SITE: versions of the app, and another app next to it

const WORK = fs.mkdtempSync(path.join(os.tmpdir(), "small-steps-site-"));

// A new version: the project built with one line more in app.js. "missing" leaves one file out after the build.
const SOURCE = path.join(WORK, "project");

const copyProject = function () {
    const NOT_NEEDED = new Set(["dist", ".check", ".git", "node_modules"]);
    fs.cpSync(PROJECT, SOURCE, { recursive: true, filter: (file) => !NOT_NEEDED.has(path.basename(file)) });
};

const makeVersion = function (name, options = {}) {
    const code = fs.readFileSync(path.join(PROJECT, "app", "app.js"), "utf8");
    const mark = (name === "v1") ? "" : "\nwindow.SMALL_STEPS_TEST_BUILD = " + JSON.stringify(name) + ";\n";
    fs.writeFileSync(path.join(SOURCE, "app", "app.js"), code + mark);
    execFileSync(process.execPath, [path.join(SOURCE, "_basic", "tools", "build.js"), "--no-check"]);
    const folder = path.join(WORK, name);
    fs.cpSync(path.join(SOURCE, "dist"), folder, { recursive: true });
    if (options.missing) fs.rmSync(path.join(folder, options.missing));
    const worker = fs.readFileSync(path.join(folder, "sw.js"), "utf8");
    return {
        folder: folder,
        version: worker.match(/const VERSION = "(.+)"/)[1],
        files: JSON.parse(worker.match(/const FILES = (\[[^\]]*\])/)[1]),
    };
};

const makeOtherApp = function () {
    const folder = path.join(WORK, "other");
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, "index.html"), `<!DOCTYPE html><html><body>Other app<script>
        if (!localStorage.getItem(${JSON.stringify(OTHER_KEY)})) localStorage.setItem(${JSON.stringify(OTHER_KEY)}, "keep me");
        navigator.serviceWorker.register("sw.js");
    </script></body></html>`);
    fs.writeFileSync(path.join(folder, "sw.js"), `
        self.addEventListener("install", (e) => e.waitUntil(caches.open(${JSON.stringify(OTHER_CACHE)}).then((c) => c.put("${OTHER_PATH}data", new Response("other data")))));
        self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
    `);
    return folder;
};

// *** WHAT A PERSON DOES

let chrome = null;
let server = null;
let port = 0;
const mounts = {};

const origin = () => "http://" + HOST + ":" + port;
const run = (code) => evaluate(chrome, code);
const open = (address) => navigate(chrome, origin() + address, SETTLE_MS);
const picture = (name) => screenshot(chrome, path.join(PICTURES, name + ".png"));

const goOffline = async function () {
    await new Promise((resolve) => server.close(resolve));
    server.closeAllConnections && server.closeAllConnections();
};

const goOnline = async function () {
    server = await startServer(mounts, port);
};

const publishVersion = function (version) {
    mounts[APP_PATH] = version.folder;
};

const waitFor = async function (code, ms = 8000) {
    for (let waited = 0; waited < ms; waited += 250) {
        try {
            if (await run(code)) return true;
        } catch (error) {
            // a page that loads again throws for a moment
        }
        await wait(250);
    }
    return false;
};

const ourCaches = () => run(`return (await caches.keys()).filter((name) => name.startsWith(${JSON.stringify(OWN_CACHE)}));`);
const buildOfPage = () => run(`return window.SMALL_STEPS_TEST_BUILD || "v1";`);
const savedDays = () => run(`const saved = JSON.parse(localStorage.getItem("small-steps") || '{"habits":[]}'); return saved.habits.map((h) => h.name + ": " + h.days.join(","));`);
const tapToday = (name) => run(`
    const card = App.cards.find((c) => c.lblName.elem.textContent === ${JSON.stringify(name)});
    card.dayCells.find((d) => d.day.key === App.todayKey).elem.click();
`);
const tapDayBefore = (name) => run(`
    const card = App.cards.find((c) => c.lblName.elem.textContent === ${JSON.stringify(name)});
    const index = card.dayCells.findIndex((d) => d.day.key === App.todayKey);
    if (index > 0) card.dayCells[index - 1].elem.click();
    return index > 0;
`);
const otherAppIsWhole = () => run(`
    const cache = await caches.open(${JSON.stringify(OTHER_CACHE)});
    const entry = await cache.match("${OTHER_PATH}data");
    return [localStorage.getItem(${JSON.stringify(OTHER_KEY)}), entry ? await entry.text() : null];
`);
const keysOfOurApp = () => run(`return Object.keys(localStorage).filter((key) => key !== ${JSON.stringify(OTHER_KEY)}).sort();`);

// *** THE SCENES

const sceneInstall = async function (v1) {
    startScene("1. First open, online: the app in its folder, next to another app");
    await open(OTHER_PATH);
    await waitFor(`return (await caches.keys()).includes(${JSON.stringify(OTHER_CACHE)});`);
    see("the other app has its days and its offline file", ["keep me", "other data"], await otherAppIsWhole());

    await run(`await caches.open(${JSON.stringify(FIRST_CACHE + origin() + APP_PATH)} + " 61625c70cb43");`);
    await open(APP_PATH);
    const isControlled = await waitFor(`return Boolean(navigator.serviceWorker.controller);`);
    see("the worker of the app runs the page", true, isControlled);
    see("its scope is only the folder of the app", origin() + APP_PATH, await run(`return (await navigator.serviceWorker.getRegistration()).scope;`));
    see("one cache of its own, named with its folder and version", [OWN_CACHE + origin() + APP_PATH + " " + v1.version], await ourCaches());
    see("the offline files a first version left on the phone are gone", true, await waitFor(`return !(await caches.keys()).some((n) => n.startsWith(${JSON.stringify(FIRST_CACHE)}));`));
    see("every file of the version is in it", v1.files.length, await run(`return (await (await caches.open((await caches.keys()).find((n) => n.startsWith(${JSON.stringify(OWN_CACHE)})))).keys()).length;`));

    const manifest = await send(chrome, "Page.getAppManifest");
    const parsed = JSON.parse(manifest.data || "{}");
    see("the manifest is read with no errors", [], (manifest.errors || []).map((e) => e.message));
    see("it opens with no browser around it, under its own name", ["standalone", "Small steps"], [parsed.display, parsed.name]);
    let installErrors = null;
    try {
        installErrors = (await send(chrome, "Page.getInstallabilityErrors")).installabilityErrors.map((e) => e.errorId);
    } catch (error) {
        installErrors = "not asked: " + error.message;
    }
    see("Chrome finds nothing that keeps it from the home screen", [], installErrors);
    const iconStatus = await run(`return Promise.all(["assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon-maskable-512.png", "assets/icons/icon-180.png"].map(async (f) => (await fetch(f)).status));`);
    see("its icons are there", [200, 200, 200, 200], iconStatus);
    see("the other app was not touched", ["keep me", "other data"], await otherAppIsWhole());
};

const sceneOffline = async function () {
    startScene("2. No internet: the site can not be reached at all");
    await run(`HabitStore.add("Read"); App.showThisWeek();`);
    await open(APP_PATH);
    await tapToday("Read");
    const before = await savedDays();
    await goOffline();
    const isOffline = await run(`try { await fetch("/nothing-here", { cache: "no-store" }); return false; } catch (e) { return true; }`);
    see("the site is really gone", true, isOffline);

    await open(APP_PATH);
    see("the app opens", true, await run(`return typeof App !== "undefined" && App.cards.length === 1;`));
    see("with its day", before, await savedDays());
    see("and its own font (the text is not drawn in a stand-in)", true, await run(`await document.fonts.ready; return document.fonts.check("16px opensans");`));
    const hasYesterday = await tapDayBefore("Read");
    if (hasYesterday) see("a tap with no internet is saved", 2, (await savedDays())[0].split(",").length);
    await picture("2-offline");

    await open(APP_PATH + "?now=2027-01-04T08:00");
    see("a test day opens with no internet too", true, await run(`return AppClock.isTest === 1 && App.lblRange.elem.textContent === "4 – 10 January";`));
    await goOnline();
};

const sceneUpdateWhileOpen = async function (v2) {
    startScene("3. A new version while the app is open, with a dialog in the middle of a rename");
    await open(APP_PATH);
    // WHY right after scene 2: an open soon after one with no internet is where register() did not answer in time
    see("opened right after an open with no internet: it can look for a new version", true, await waitFor(`return Boolean(await navigator.serviceWorker.ready);`, 1000));
    const daysBefore = await savedDays();
    await run(`window.stillThisLoad = 1; App.cards[0].nameRow.elem.click();`);
    await wait(400);
    await run(`const input = document.activeElement; input.value = "Read 20 pages"; input.dispatchEvent(new Event("input", { bubbles: true }));`);
    publishVersion(v2);
    await run(`await (await navigator.serviceWorker.ready).update();`);
    const isNewWorkerIn = await waitFor(`return (await caches.keys()).some((n) => n.endsWith(${JSON.stringify(v2.version)}));`);
    see("the new version is fetched and kept", true, isNewWorkerIn);
    await wait(3000);
    see("but the page does not load again while the dialog is open: the typed name stays", [1, "Read 20 pages"], await run(`return [window.stillThisLoad, document.activeElement.value];`));
    await run(`[...document.querySelectorAll("[role=button]")].reverse().find((b) => b.textContent.trim() === "Save").click();`);
    await wait(SETTLE_MS);
    see("after Save it is still the page of the same open: it does not load again under the finger", 1, await run(`return window.stillThisLoad;`));
    await open(APP_PATH);
    see("the next open is the new version", "v2", await buildOfPage());
    see("the rename was saved", ["Read 20 pages"], await run(`return App.cards.map((c) => c.lblName.elem.textContent);`));
    see("no day was lost", daysBefore.map((line) => line.replace(/^Read:/, "Read 20 pages:")), await savedDays());
    see("only the new cache of the app is left", [OWN_CACHE + origin() + APP_PATH + " " + v2.version], await ourCaches());
    see("the other app is still whole", ["keep me", "other data"], await otherAppIsWhole());
};

const sceneUpdateWhileClosed = async function (v3) {
    startScene("4. A new version while the app is closed: it is opened from the home screen later");
    await open("/");
    publishVersion(v3);
    const daysBefore = await savedDays();
    await open(APP_PATH);
    await run(`window.firstLoad = window.SMALL_STEPS_TEST_BUILD || "v1";`);
    const firstLoad = await run(`return window.firstLoad;`);
    const isNew = await waitFor(`return window.SMALL_STEPS_TEST_BUILD === "v3";`, 10000);
    see("the old version opens first (" + firstLoad + "), then in a moment the new one, by itself", true, isNew);
    see("no day was lost", daysBefore, await savedDays());
    see("only the cache of v3 is left", [OWN_CACHE + origin() + APP_PATH + " " + v3.version], await ourCaches());
};

const sceneBrokenPublish = async function (v3, v4) {
    startScene("5. A version published with a file missing on the server");
    publishVersion(v4);
    await run(`await (await navigator.serviceWorker.ready).update().catch(() => {});`);
    await wait(3000);
    await open(APP_PATH);
    await wait(2000);
    see("the app stays on the last whole version, v3", "v3", await buildOfPage());
    see("its cache is still the only one", [OWN_CACHE + origin() + APP_PATH + " " + v3.version], await ourCaches());
    await goOffline();
    await open(APP_PATH);
    see("and it still opens with no internet", [true, "v3"], [await run(`return typeof App !== "undefined" && App.cards.length > 0;`), await buildOfPage()]);
    await goOnline();
};

const sceneNeighbours = async function (lastWholeVersion) {
    startScene("6. The other app, after all of it");
    await open(OTHER_PATH);
    see("its days and its offline file are whole", ["keep me", "other data"], await otherAppIsWhole());
    see("its page is not run by the worker of this app", true, await run(`const c = navigator.serviceWorker.controller; return !c || !c.scriptURL.includes(${JSON.stringify(APP_PATH)});`));
    see("in the storage the site shares, this app wrote no key but its own (" + OWN_KEYS.join(", ") + ")", [], (await keysOfOurApp()).filter((k) => !OWN_KEYS.includes(k)));
    // WHY the wait: every open tries the broken version again, and its half cache stands for a moment until it is deleted
    const wantedNames = [OTHER_CACHE, OWN_CACHE + origin() + APP_PATH + " " + lastWholeVersion].sort();
    await wait(1000);
    await waitFor(`return (await caches.keys()).length === ${wantedNames.length};`, 5000);
    see("the cache names: the other app's and the last whole version of this one", wantedNames, (await run(`return await caches.keys();`)).sort());
};

const sceneStorageFull = async function () {
    startScene("7. The phone refuses to save (its storage is full)");
    await open(APP_PATH);
    const daysBefore = await savedDays();
    await run(`window.realSetItem = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException("full", "QuotaExceededError"); };`);
    await tapToday("Read 20 pages"); // renamed in scene 3
    await wait(500);
    see("a dialog says it was not saved", "Not saved", await run(`const dialog = [...document.querySelectorAll("[role=dialog]")].pop(); return dialog ? dialog.querySelector("*").textContent.match(/Not saved/) && "Not saved" : null;`));
    see("and nothing else changed in the saved days", daysBefore, await savedDays());
    await picture("7-not-saved");
    await run(`Storage.prototype.setItem = window.realSetItem;`);
};

// *** RUN

const main = async function () {
    if (typeof WebSocket === "undefined") {
        console.log("This Node.js has no WebSocket: run node --experimental-websocket tests/offline.js");
        return 2;
    }
    const program = findChrome();
    if (!program) {
        console.log("Chrome or Edge was not found. Set CHROME_PATH to its file.");
        return 2;
    }
    fs.mkdirSync(PICTURES, { recursive: true });
    copyProject();
    const v1 = makeVersion("v1");
    const v2 = makeVersion("v2");
    const v3 = makeVersion("v3");
    const v4 = makeVersion("v4", { missing: "comp/components.min.js" });
    mounts[APP_PATH] = v1.folder;
    mounts[OTHER_PATH] = makeOtherApp();
    mounts["/"] = path.join(WORK, "root");
    fs.mkdirSync(mounts["/"], { recursive: true });
    fs.writeFileSync(path.join(mounts["/"], "index.html"), "<!DOCTYPE html><title>The site</title>");
    server = await startServer(mounts);
    port = server.address().port;
    chrome = await startChrome(program, PHONE);
    try {
        for (const runScene of [() => sceneInstall(v1), sceneOffline, () => sceneUpdateWhileOpen(v2), () => sceneUpdateWhileClosed(v3), () => sceneBrokenPublish(v3, v4), () => sceneNeighbours(v3.version), sceneStorageFull]) {
            try {
                await runScene();
            } catch (error) {
                see("the scene runs to its end", "no error", error.message);
                if (!server.listening) await goOnline();
            }
        }
    } finally {
        await stopChrome(chrome);
        if (server.listening) server.close();
        fs.rmSync(WORK, { recursive: true, force: true });
    }
    console.log("\n" + results.seen + " things looked at, " + results.surprises.length + " surprise(s).");
    results.surprises.forEach((surprise) => console.log("  - " + surprise));
    return results.surprises.length ? 1 : 0;
};

main().then((code) => process.exit(code), function (error) {
    console.error(error);
    process.exit(2);
});
