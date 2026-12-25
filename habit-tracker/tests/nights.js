"use strict";

// The nights that could break a streak, lived in a real Chrome on test days (?now= in the address).
// Every step writes down what should be seen before it looks, then what was seen.
// At the end: the real days must be exactly what they were before the first test day.
//
// RUN (in the project folder): node --experimental-websocket tests/nights.js
// (Node 22 and newer: node tests/nights.js.) It needs Chrome or Edge. Pictures: .check/nights/

const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");

const PROJECT = path.join(__dirname, "..");
const PICTURES = path.join(PROJECT, ".check", "nights");
const PHONE = { width: 390, height: 844 };
const CROSS_MIDNIGHT_MS = 6000; // the test clocks start 4 s before midnight
const SETTLE_MS = 700;
const REAL_KEY = "small-steps";
const TEST_KEY = "small-steps-test-copy";
const HOME_ZONE = "Europe/Istanbul";

const CONTENT_TYPES = { ".htm": "text/html", ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".woff": "font/woff", ".woff2": "font/woff2", ".json": "application/json" };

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

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// *** A SERVER FOR THE PROJECT FOLDER

const startServer = function () {
    const server = http.createServer(function (request, response) {
        const urlPath = decodeURIComponent(new URL(request.url, "http://x").pathname);
        const file = path.join(PROJECT, urlPath === "/" ? "index.htm" : urlPath);
        if (!file.startsWith(PROJECT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
            response.writeHead(404);
            response.end();
            return;
        }
        response.writeHead(200, { "Content-Type": CONTENT_TYPES[path.extname(file)] || "application/octet-stream" });
        fs.createReadStream(file).pipe(response);
    });
    return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
};

// *** CHROME, DRIVEN OVER ITS DEVTOOLS PROTOCOL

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

const startChrome = async function (program) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), "small-steps-nights-"));
    const child = spawn(program, [
        "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--hide-scrollbars",
        "--remote-debugging-port=0", "--user-data-dir=" + profile, "--window-size=" + PHONE.width + "," + PHONE.height, "about:blank",
    ], { stdio: "ignore" });
    const portFile = path.join(profile, "DevToolsActivePort");
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await wait(100);
    const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
    const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
    const pageTarget = targets.find((target) => target.type === "page");
    const socket = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve) => socket.addEventListener("open", resolve));
    const chrome = { child, profile, socket, nextId: 1, waiting: new Map(), loadWaiters: [] };
    socket.addEventListener("message", function (event) {
        const message = JSON.parse(event.data);
        if (message.id && chrome.waiting.has(message.id)) {
            chrome.waiting.get(message.id)(message);
            chrome.waiting.delete(message.id);
        }
        if (message.method === "Page.loadEventFired") chrome.loadWaiters.splice(0).forEach((resolve) => resolve());
    });
    await send(chrome, "Page.enable");
    await send(chrome, "Runtime.enable");
    await send(chrome, "Emulation.setDeviceMetricsOverride", { width: PHONE.width, height: PHONE.height, deviceScaleFactor: 1, mobile: false });
    return chrome;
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

// WHY wait for the exit: Chrome still writes its profile for a moment after it is told to stop
const stopChrome = async function (chrome) {
    const exited = new Promise((resolve) => chrome.child.once("exit", resolve));
    chrome.socket.close();
    chrome.child.kill();
    await exited;
    fs.rmSync(chrome.profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
};

// *** WHAT A PERSON DOES

let chrome = null;
let origin = "";

const setZone = (timezoneId) => send(chrome, "Emulation.setTimezoneOverride", { timezoneId });

const openApp = async function (search = "") {
    const loaded = new Promise((resolve) => chrome.loadWaiters.push(resolve));
    await send(chrome, "Page.navigate", { url: origin + "/index.htm" + search });
    await loaded;
    await wait(SETTLE_MS);
};

const run = async function (code) {
    const result = await send(chrome, "Runtime.evaluate", { expression: "(function () { " + code + " })()", returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception ? result.exceptionDetails.exception.description : result.exceptionDetails.text);
    return result.result.value;
};

const picture = async function (name) {
    const shot = await send(chrome, "Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(PICTURES, name + ".png"), Buffer.from(shot.data, "base64"));
};

// What the screen says: the week, and for every card its streak and its marks.
const readScreen = function () {
    return run(`
        const card = (c) => ({
            name: c.lblName.elem.textContent,
            streak: c.lblStreak.elem.textContent + " " + c.lblStreakUnit.elem.textContent,
            today: c.lblToday.elem.textContent,
            marked: c.dayCells.filter((d) => d.elem.getAttribute("aria-pressed") === "true").map((d) => d.day.key),
            ring: c.dayCells.filter((d) => d.borderColor !== "transparent").map((d) => d.day.key),
            open: c.dayCells.filter((d) => d.elem.getAttribute("aria-disabled") !== "true").map((d) => d.day.key),
            yesterday: c.yesterdayRow.visible ? c.lblYesterday.elem.textContent + " / " + c.btnYesterday.elem.textContent.trim() : "",
        });
        return {
            band: App.lblTestTime ? App.lblTestTime.elem.textContent : "",
            range: App.lblRange.elem.textContent,
            week: App.lblWeek.elem.textContent + " · " + App.lblWeekPercent.elem.textContent,
            cards: App.cards.map(card),
            cardCount: App.list.elem.querySelectorAll(":scope > *").length,
        };
    `);
};

const cardOf = (screen, name) => screen.cards.find((card) => card.name === name);

const tapDay = (name, dayKey) => run(`
    const card = App.cards.find((c) => c.lblName.elem.textContent === ${JSON.stringify(name)});
    card.dayCells.find((d) => d.day.key === ${JSON.stringify(dayKey)}).elem.click();
`);

const storageOf = (key) => run(`return localStorage.getItem(${JSON.stringify(key)});`);

// The test copy of a scene, written straight into its own key (never into the real one)
const setTestCopy = (habits) => run(`localStorage.setItem(${JSON.stringify(TEST_KEY)}, ${JSON.stringify(JSON.stringify({ habits }))});`);

const savedDaysOf = async function (key, name) {
    const saved = JSON.parse(await storageOf(key));
    return saved.habits.find((habit) => habit.name === name).days;
};

const pressButton = (text) => run(`
    const button = [...document.querySelectorAll("[role=button]")].reverse().find((b) => b.textContent.trim() === ${JSON.stringify(text)});
    button.click();
`);

const typeIn = (text) => run(`
    const input = document.activeElement;
    input.value = ${JSON.stringify(text)};
    input.dispatchEvent(new Event("input", { bubbles: true }));
`);

const openEditOf = (name) => run(`
    App.cards.find((c) => c.lblName.elem.textContent === ${JSON.stringify(name)}).nameRow.elem.click();
`);

const openMonthOf = (name) => run(`
    App.cards.find((c) => c.lblName.elem.textContent === ${JSON.stringify(name)}).streakBox.elem.click();
`);

// What the month in the open dialog says
const readMonth = () => run(`
    const dialog = [...document.querySelectorAll("[role=dialog]")].pop();
    if (!dialog) return null;
    const days = [...dialog.querySelectorAll("[aria-label]")].filter((d) => /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \\d/.test(d.getAttribute("aria-label")));
    const ringed = days.filter((d) => d.style.borderColor && d.style.borderColor !== "transparent").map((d) => d.getAttribute("aria-label"));
    const label = [...dialog.querySelectorAll("*")].find((e) => /^[A-Z][a-z]+ \\d{4}$/.test(e.textContent.trim()) && e.children.length === 0);
    return { month: label ? label.textContent : "", today: ringed, done: days.filter((d) => /done$/.test(d.getAttribute("aria-label"))).length };
`);

const dialogCount = () => run(`return document.querySelectorAll("[role=dialog]").length;`);

// *** THE SCENES

const REAL_HABITS = [
    { id: "real01", name: "Read", days: ["2027-01-02", "2027-01-03"] },
    { id: "real02", name: "Walk", days: ["2027-01-03"] },
];

const sceneIsolation = async function () {
    startScene("0. A test day never touches the real days");
    await setZone(HOME_ZONE);
    await openApp();
    await run(`localStorage.clear(); localStorage.setItem(${JSON.stringify(REAL_KEY)}, ${JSON.stringify(JSON.stringify({ habits: REAL_HABITS }))});`);
    const realBefore = await storageOf(REAL_KEY);

    await openApp("?now=2027-01-04T08:00");
    let screen = await readScreen();
    see("the band says it is a test day, on Monday 4 January at 08:00 (seconds left out)", "Test day · Monday, 4 January 2027, 08:00", screen.band.slice(0, -3));
    see("the week of the test day", "4 – 10 January", screen.range);
    see("Read: 2 in a row (Sat, Sun), today still open", ["2 days in a row", "Today is still open"], [cardOf(screen, "Read").streak, cardOf(screen, "Read").today]);
    see("the week has nothing to count yet on Monday morning", "Nothing to count yet this week · –", screen.week);
    await tapDay("Read", "2027-01-04");
    screen = await readScreen();
    see("a tap on Monday: Read 3 in a row, done today", ["3 days in a row", "Done today"], [cardOf(screen, "Read").streak, cardOf(screen, "Read").today]);
    see("the week: 1 of 1", "1 of 1 done this week · 100%", screen.week);
    see("the mark went to the test copy", ["2027-01-02", "2027-01-03", "2027-01-04"], await savedDaysOf(TEST_KEY, "Read"));
    see("the real days are as they were", realBefore, await storageOf(REAL_KEY));
    await picture("0-test-day");

    await openApp("?now=2027-01-04T08:00");
    see("opened again: the test copy keeps the Monday mark", ["2027-01-04"], (cardOf(await readScreen(), "Read").marked));
    await pressButton("Start over");
    await wait(SETTLE_MS);
    see("Start over: the test copy is the real days again", [], cardOf(await readScreen(), "Read").marked);

    await openApp("?now=tomorrow");
    screen = await readScreen();
    see("a test day that can not be read: the band says so", "Not a test day: “tomorrow”", screen.band);
    // WHY not the streaks: on the real day (December 2026 when this was written) these January days have not come
    see("and the real days are shown, read from the real key", [REAL_KEY, ["Read", "Walk"]], [await run(`return HabitStore.storageKey();`), screen.cards.map((card) => card.name)]);
    await pressButton("Back to the real day");
    await wait(SETTLE_MS * 2);
    see("Back to the real day: the address has no test day", "", await run(`return window.location.search;`));
    return realBefore;
};

const sceneMidnight = async function () {
    startScene("1. Midnight while the app is open (Wednesday to Thursday)");
    await setZone(HOME_ZONE);
    await openApp("?now=2027-01-06T23:59:56");
    await setTestCopy([
        { id: "t1", name: "Read", days: ["2027-01-04", "2027-01-05", "2027-01-06"] },
        { id: "t2", name: "Walk", days: ["2027-01-04", "2027-01-05"] },
    ]);
    await openApp("?now=2027-01-06T23:59:56");
    let screen = await readScreen();
    see("before: Read 3, done today; Walk 2, today still open", ["3 days in a row Done today", "2 days in a row Today is still open"], screen.cards.map((c) => c.streak + " " + c.today));
    see("before: the ring is on Wednesday", ["2027-01-06"], cardOf(screen, "Read").ring);
    see("before: 5 of 5 (Mon, Tue for both, and Read today)", "5 of 5 done this week · 100%", screen.week);
    await wait(CROSS_MIDNIGHT_MS);
    screen = await readScreen();
    see("after: the ring moves to Thursday", ["2027-01-07"], cardOf(screen, "Read").ring);
    see("after: Thursday can be tapped, Friday not yet", true, cardOf(screen, "Read").open.includes("2027-01-07") && !cardOf(screen, "Read").open.includes("2027-01-08"));
    see("after: Read still 3 (today is not over); Walk 0 (Wednesday was forgotten)", ["3 days in a row Today is still open", "0 days in a row Today is still open"], screen.cards.map((c) => c.streak + " " + c.today));
    see("after: 5 of 6 (Wednesday of Walk counts now)", "5 of 6 done this week · 83%", screen.week);
    see("after: the same week", "4 – 10 January", screen.range);
    await picture("1-after-midnight");
};

const sceneMidnightDialogs = async function () {
    startScene("1b. Midnight while a dialog is open: rename, remove, the month");
    await setZone(HOME_ZONE);
    await openApp("?now=2027-01-06T23:59:56");
    await setTestCopy([
        { id: "t1", name: "Read", days: ["2027-01-05", "2027-01-06"] },
        { id: "t2", name: "Walk", days: ["2027-01-05"] },
    ]);

    await openApp("?now=2027-01-06T23:59:56");
    await openEditOf("Walk");
    await wait(CROSS_MIDNIGHT_MS);
    await typeIn("Walk 40 minutes");
    await pressButton("Save");
    await wait(SETTLE_MS);
    let screen = await readScreen();
    see("renamed over midnight: the card shows the new name", ["Read", "Walk 40 minutes"], screen.cards.map((c) => c.name));
    see("renamed over midnight: the new name is saved", "Walk 40 minutes", JSON.parse(await storageOf(TEST_KEY)).habits[1].name);

    await openApp("?now=2027-01-06T23:59:56");
    await openEditOf("Walk 40 minutes");
    await wait(CROSS_MIDNIGHT_MS);
    await pressButton("Remove");
    await wait(600);
    await pressButton("Remove");
    await wait(SETTLE_MS);
    screen = await readScreen();
    see("removed over midnight: only Read stays on the screen", ["Read"], screen.cards.map((c) => c.name));
    see("removed over midnight: one card on the screen", 1, screen.cardCount);
    see("removed over midnight: only Read stays saved", ["Read"], JSON.parse(await storageOf(TEST_KEY)).habits.map((h) => h.name));

    await openApp("?now=2027-01-06T23:59:56");
    await openMonthOf("Read");
    await wait(SETTLE_MS);
    see("the month before midnight: today is Wed 6", ["Wed 6, done"], (await readMonth()).today);
    await wait(CROSS_MIDNIGHT_MS);
    see("the month after midnight: today is Thu 7", ["Thu 7"], (await readMonth()).today);
    await picture("1b-month-after-midnight");
};

const sceneSundayToMonday = async function () {
    startScene("2. Sunday to Monday: a new week begins while the app is open");
    await setZone(HOME_ZONE);
    await openApp("?now=2027-01-10T23:59:56");
    await setTestCopy([{ id: "t1", name: "Read", days: ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10"] }]);
    await openApp("?now=2027-01-10T23:59:56");
    let screen = await readScreen();
    see("before: the whole week done, 7 in a row", ["4 – 10 January", "7 of 7 done this week · 100%", "7 days in a row Done today"], [screen.range, screen.week, screen.cards[0].streak + " " + screen.cards[0].today]);
    await wait(CROSS_MIDNIGHT_MS);
    screen = await readScreen();
    see("after: the next week, Monday 11 with the ring", ["11 – 17 January", ["2027-01-11"]], [screen.range, screen.cards[0].ring]);
    see("after: no marks in the new week", [], screen.cards[0].marked);
    see("after: the streak stands, 7, today still open", "7 days in a row Today is still open", screen.cards[0].streak + " " + screen.cards[0].today);
    see("after: nothing to count yet this week", "Nothing to count yet this week · –", screen.week);
    await tapDay("Read", "2027-01-11");
    screen = await readScreen();
    see("a tap on Monday: 8 in a row, 1 of 1", ["8 days in a row", "1 of 1 done this week · 100%"], [screen.cards[0].streak, screen.week]);
    await picture("2-new-week");
};

const sceneNewYear = async function () {
    startScene("3. New Year: 31 December to 1 January");
    await setZone(HOME_ZONE);
    await openApp("?now=2026-12-31T23:59:56");
    await setTestCopy([{ id: "t1", name: "Read", days: ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"] }]);
    await openApp("?now=2026-12-31T23:59:56");
    let screen = await readScreen();
    see("before: the week runs over the new year", "28 December – 3 January", screen.range);
    see("before: 4 in a row, 4 of 4", ["4 days in a row", "4 of 4 done this week · 100%"], [screen.cards[0].streak, screen.week]);
    await wait(CROSS_MIDNIGHT_MS);
    screen = await readScreen();
    see("after: the ring on Friday 1 January 2027, the same week", ["2027-01-01", "28 December – 3 January"], [screen.cards[0].ring[0], screen.range]);
    see("after: 4 in a row stands, 4 of 4", ["4 days in a row Today is still open", "4 of 4 done this week · 100%"], [screen.cards[0].streak + " " + screen.cards[0].today, screen.week]);
    await tapDay("Read", "2027-01-01");
    screen = await readScreen();
    see("a tap on 1 January: 5 in a row, saved as 2027-01-01", ["5 days in a row", true], [screen.cards[0].streak, (await savedDaysOf(TEST_KEY, "Read")).includes("2027-01-01")]);
    await openMonthOf("Read");
    await wait(SETTLE_MS);
    let month = await readMonth();
    see("the month opens on January 2027 with 1 mark", ["January 2027", 1], [month.month, month.done]);
    await pressButton("‹");
    await wait(SETTLE_MS);
    month = await readMonth();
    see("one back: December 2026 with 4 marks", ["December 2026", 4], [month.month, month.done]);
    await picture("3-new-year-month");
};

const sceneFlightWest = async function () {
    startScene("4. A flight west, Istanbul to New York, with the app open");
    await setZone(HOME_ZONE);
    await openApp("?now=2027-01-05T01:00");
    await setTestCopy([{ id: "t1", name: "Read", days: ["2027-01-04"] }]);
    await openApp("?now=2027-01-05T01:00");
    await tapDay("Read", "2027-01-05");
    let screen = await readScreen();
    see("in Istanbul at 01:00 Tuesday: Tuesday marked, 2 in a row", ["2 days in a row", "Done today"], [screen.cards[0].streak, screen.cards[0].today]);
    await setZone("America/New_York");
    await wait(1500);
    screen = await readScreen();
    see("landed: in New York it is Monday again, 17:00, the ring goes back to Monday", ["2027-01-04"], screen.cards[0].ring);
    see("landed: Monday is done today, 1 in a row", "1 day in a row Done today", screen.cards[0].streak + " " + screen.cards[0].today);
    see("landed: Tuesday's mark is kept (it was made), on a day that has not come here", ["2027-01-04", "2027-01-05"], screen.cards[0].marked);
    see("landed: Tuesday's mark can be taken back if it was a mistake", true, screen.cards[0].open.includes("2027-01-05"));
    await picture("4-landed-new-york");
    await tapDay("Read", "2027-01-05");
    screen = await readScreen();
    see("a tap on Tuesday takes its mark back", ["2027-01-04"], screen.cards[0].marked);
    see("and a day still to come can not be marked", false, (await (async () => { await tapDay("Read", "2027-01-06"); return (await readScreen()).cards[0].marked.includes("2027-01-06"); })()));
};

const sceneFlightEast = async function () {
    startScene("5. A flight east, New York to Tokyo: Monday evening is lost on the plane");
    await setZone("America/New_York");
    await openApp("?now=2027-01-04T20:00");
    await setTestCopy([{ id: "t1", name: "Read", days: ["2027-01-01", "2027-01-02", "2027-01-03"] }]);
    await openApp("?now=2027-01-04T20:00");
    let screen = await readScreen();
    see("in New York, Monday 20:00, not read yet: 3 in a row stands", "3 days in a row Today is still open", screen.cards[0].streak + " " + screen.cards[0].today);
    await setZone("Asia/Tokyo");
    await wait(1500);
    screen = await readScreen();
    see("landed: in Tokyo it is Tuesday 10:00, the ring on Tuesday", ["2027-01-05"], screen.cards[0].ring);
    see("landed: Monday passed with no mark, so the streak ends", "0 days in a row Today is still open", screen.cards[0].streak + " " + screen.cards[0].today);
    see("landed: Monday is still in the week and can be marked", true, screen.cards[0].open.includes("2027-01-04"));
    await tapDay("Read", "2027-01-04");
    screen = await readScreen();
    see("Monday marked late: 4 in a row again, today still open", "4 days in a row Today is still open", screen.cards[0].streak + " " + screen.cards[0].today);
    await picture("5-landed-tokyo");
};

// WHY the night is looked for: the time zone data of Chrome and of Node differ (Havana, Asunción changed their rules),
//     so a night written here by hand may have no jump in the Chrome that runs the test.
const findMissingMidnight = async function (zones) {
    for (const zone of zones) {
        await setZone(zone);
        const night = await run(`
            for (let day = 0; day < 366; day++) {
                const midnight = new Date(2027, 0, 1 + day);
                if (midnight.getHours() !== 0) {
                    const before = new Date(midnight.getFullYear(), midnight.getMonth(), midnight.getDate() - 1);
                    return { dayBefore: [before.getFullYear(), before.getMonth() + 1, before.getDate()], date: midnight.toDateString() };
                }
            }
            return null;
        `);
        if (night) return Object.assign(night, { zone });
    }
    return null;
};

const sceneSummerTime = async function () {
    startScene("6. A summer time night where midnight does not exist");
    await openApp();
    const night = await findMissingMidnight(["America/Santiago", "Asia/Beirut", "America/Havana"]);
    see("this Chrome has a zone where a midnight is skipped", true, night !== null);
    if (!night) return;
    const pad = (n) => String(n).padStart(2, "0");
    const dayBeforeKey = night.dayBefore[0] + "-" + pad(night.dayBefore[1]) + "-" + pad(night.dayBefore[2]);
    const dayKey = await run(`return CalendarWeek.shiftDay(${JSON.stringify(dayBeforeKey)}, 1);`);
    const twoBefore = await run(`return [CalendarWeek.shiftDay(${JSON.stringify(dayBeforeKey)}, -2), CalendarWeek.shiftDay(${JSON.stringify(dayBeforeKey)}, -1)];`);
    console.log("            the night: " + night.zone + ", " + dayBeforeKey + " 23:59:56, then " + night.date + " starts at 01:00");
    await openApp("?now=" + dayBeforeKey + "T23:59:56");
    await setTestCopy([{ id: "t1", name: "Read", days: twoBefore.concat([dayBeforeKey]) }]);
    await openApp("?now=" + dayBeforeKey + "T23:59:56");
    await wait(CROSS_MIDNIGHT_MS);
    const screen = await readScreen();
    see("after: the new day, and the clock jumped from 23:59 to 01:00", "01:00", screen.band.slice(-8, -3));
    see("after: the ring on the new day, 3 in a row stands", [[dayKey], "3 days in a row Today is still open"], [screen.cards[0].ring, screen.cards[0].streak + " " + screen.cards[0].today]);
    await tapDay("Read", dayKey);
    see("a tap on the new day: 4 in a row", "4 days in a row", (await readScreen()).cards[0].streak);
};

// 25 days in a row up to Saturday 9 January 2027
const DAYS_UP_TO_SATURDAY = Array.from({ length: 25 }, (_, i) => {
    const date = new Date(2027, 0, 9 - 24 + i);
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
});

const pressYesterday = (name) => run(`
    App.cards.find((c) => c.lblName.elem.textContent === ${JSON.stringify(name)}).btnYesterday.elem.click();
`);

const sceneForgotSunday = async function () {
    startScene("7. Monday morning: read on Sunday night, went to bed without marking it");
    await setZone(HOME_ZONE);
    await openApp("?now=2027-01-11T08:00");
    await setTestCopy([
        { id: "t1", name: "Read", days: DAYS_UP_TO_SATURDAY },
        { id: "t2", name: "Walk", days: ["2027-01-07"] },
        { id: "t3", name: "Stretch", days: DAYS_UP_TO_SATURDAY.concat(["2027-01-10"]) },
    ]);
    await openApp("?now=2027-01-11T08:00");
    let screen = await readScreen();
    see("Read: 25 days up to Saturday and Sunday forgotten, so 0", "0 days in a row", cardOf(screen, "Read").streak);
    see("Read: asks about Sunday", "Sunday is not marked. / I did it", cardOf(screen, "Read").yesterday);
    see("Walk: no streak hangs on Sunday (Saturday not done), so no question", "", cardOf(screen, "Walk").yesterday);
    see("Stretch: Sunday is marked already, so no question", ["", "26 days in a row"], [cardOf(screen, "Stretch").yesterday, cardOf(screen, "Stretch").streak]);
    await picture("7-monday-asks");
    await pressYesterday("Read");
    screen = await readScreen();
    see("I did it: Read 26 in a row, today still open", "26 days in a row Today is still open", cardOf(screen, "Read").streak + " " + cardOf(screen, "Read").today);
    see("I did it: Sunday is saved in the test copy", true, (await savedDaysOf(TEST_KEY, "Read")).includes("2027-01-10"));
    see("I did it: the line stays, to take it back", "Sunday is marked. / Take back", cardOf(screen, "Read").yesterday);
    see("I did it: the week does not count Sunday (it is last week)", "Nothing to count yet this week · –", screen.week);
    await picture("7-monday-marked");
    await pressYesterday("Read");
    screen = await readScreen();
    see("Take back: 0 again, and the question again", ["0 days in a row", "Sunday is not marked. / I did it"], [cardOf(screen, "Read").streak, cardOf(screen, "Read").yesterday]);
    await pressYesterday("Read");
    await tapDay("Read", "2027-01-11");
    screen = await readScreen();
    see("Sunday and then Monday marked: 27 in a row, done today", "27 days in a row Done today", cardOf(screen, "Read").streak + " " + cardOf(screen, "Read").today);

    await openApp("?now=2027-01-12T08:00");
    screen = await readScreen();
    see("Tuesday: yesterday is in the week, so no line", "", cardOf(screen, "Read").yesterday);

    await setTestCopy([{ id: "t1", name: "Read", days: DAYS_UP_TO_SATURDAY }]);
    await openApp("?now=2027-01-10T23:59:56");
    see("Sunday night, not marked yet: 25 stands, no line (Sunday is on the screen)", ["25 days in a row Today is still open", ""], [cardOf(await readScreen(), "Read").streak + " " + cardOf(await readScreen(), "Read").today, cardOf(await readScreen(), "Read").yesterday]);
    await wait(CROSS_MIDNIGHT_MS);
    screen = await readScreen();
    see("midnight into Monday with the app open: 0, and the question comes", ["0 days in a row", "Sunday is not marked. / I did it"], [cardOf(screen, "Read").streak, cardOf(screen, "Read").yesterday]);
};

// *** RUN

const main = async function () {
    if (typeof WebSocket === "undefined") {
        console.log("This Node.js has no WebSocket: run node --experimental-websocket tests/nights.js");
        return 2;
    }
    const program = findChrome();
    if (!program) {
        console.log("Chrome or Edge was not found. Set CHROME_PATH to its file.");
        return 2;
    }
    fs.mkdirSync(PICTURES, { recursive: true });
    const server = await startServer();
    origin = "http://127.0.0.1:" + server.address().port;
    chrome = await startChrome(program);
    try {
        const realBefore = await sceneIsolation();
        for (const runScene of [sceneMidnight, sceneMidnightDialogs, sceneSundayToMonday, sceneNewYear, sceneFlightWest, sceneFlightEast, sceneSummerTime, sceneForgotSunday]) {
            try {
                await runScene();
            } catch (error) {
                see("the scene runs to its end", "no error", error.message);
            }
        }
        startScene("At the end");
        see("the real days are exactly as before the first test day", realBefore, await storageOf(REAL_KEY));
    } finally {
        await stopChrome(chrome);
        server.close();
    }
    console.log("\n" + results.seen + " things looked at, " + results.surprises.length + " surprise(s).");
    results.surprises.forEach((surprise) => console.log("  - " + surprise));
    return results.surprises.length ? 1 : 0;
};

main().then((code) => process.exit(code), function (error) {
    console.error(error);
    process.exit(2);
});
