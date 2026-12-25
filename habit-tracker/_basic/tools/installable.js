"use strict";

// The part of build.js for an app that is put on the home screen of a phone and opens with no internet.
//
//   node _basic/tools/build.js --installable     once: it makes the project installable
//       manifest.webmanifest     the name, the colors and the icons of the app, read from index.htm (Chrome opens it).
//                                Change them there. What is in it already stays.
//       assets/icon.svg          the drawing of the icon: the first letter of the name, when the project has no
//                                assets/icon.svg or assets/icon.png. Put your own there and run the command again.
//       assets/icons/            the pictures phones ask for, drawn from it.
//   node _basic/tools/build.js     from then on every build also makes dist/sw.js (offline-worker.js) with the list of
//                                  the files and a new version, and adds the tags the pages need (offline-page.js).
//
// "basicjs_offline" in the manifest is the switch: true, or false for an app that was published with it and must need the
// internet again (its worker then takes itself off the phones). Without it build.js makes no worker.

const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { findFile, typeOf } = require("./serve.js");
const { findBrowser, removeProfile } = require("./check.js");

const SWITCH = "basicjs_offline";
const MANIFEST_NAME = "manifest.webmanifest";
const WORKER_NAME = "sw.js";
const PAGE_SCRIPT = "basic/offline.js";
const ICON_SOURCES = ["assets/icon.svg", "assets/icon.png"];
const LETTER_MARK = "<!-- A letter, made by build.js. Put your own drawing here. -->"; // in the icon.svg this tool made
const APPLE_ICON = "assets/icons/icon-180.png";
const ICON_COLOR = "#3D7A6B";
const SHORT_NAME_LENGTH = 12; // letters: more are cut under the icon
const STOP_CHROME_MS = 30000;
const MB = 1024 * 1024;
const MAX_KEPT_SIZE = 5 * MB; // WHY: the first visit downloads every kept file, also on the data of a phone
// What a host reads itself and may give to nobody. WHY by name: every other file must be there, or the version is not kept
const HOST_FILES = ["CNAME", "_headers", "_redirects", "_routes.json", "_worker.js", "web.config", "vercel.json", "netlify.toml",
    "firebase.json", "wrangler.toml", "wrangler.json", "wrangler.jsonc", "package.json", "package-lock.json", "robots.txt"];
const isKeptFile = function (file) {
    if (file === WORKER_NAME || HOST_FILES.includes(file) || /^sitemap[^/]*\.xml$|\.map$/.test(file)) return false;
    return !file.split("/").some((part) => part.startsWith("."));
};

const ICONS = [
    { file: "assets/icons/icon-192.png", size: 192, purpose: "any" },
    { file: "assets/icons/icon-512.png", size: 512, purpose: "any" },
    { file: "assets/icons/icon-maskable-512.png", size: 512, purpose: "maskable" }, // Android cuts it into its own shape
    { file: APPLE_ICON, size: 180, purpose: "apple" }, // iOS rounds it itself: a full square
];

const escapeText = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const withoutComments = (html) => html.replace(/<!--[\s\S]*?-->/g, "");
const hasLink = (html, rel) => new RegExp("<link\\b[^>]*\\brel=[\"']?(?:shortcut )?" + rel + "\\b", "i").test(html);
const hasMeta = (html, name) => new RegExp("<meta\\b[^>]*\\bname=[\"']?" + name + "\\b", "i").test(html);

// The manifest a page names, or the usual one
const manifestNameOf = function (html) {
    const [tag] = withoutComments(html).match(/<link\b[^>]*\brel=["']?manifest\b[^>]*>/i) || [];
    const [, name] = (tag || "").match(/\bhref=["']?([^"'\s>]+)/i) || [];
    return (!name || /^[a-z]+:|^\//i.test(name)) ? MANIFEST_NAME : name.replace(/^\.\//, "");
};

const readManifest = function (file) {
    if (!fs.existsSync(file)) return null;
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (error) {
        throw new Error(path.basename(file) + " is not right JSON: " + error.message);
    }
};

// *** --installable: THE CODE THAT RUNS IN CHROME
// The colors and the texts of the app as a visitor gets them, and the icons drawn at their sizes
const READ_AND_DRAW = async function (iconAddress, icons, iconColor, letterMark) {

    const PAGE_WAIT_MS = 1500; // for what the page draws after its load
    const DRAWING_SIZE = 512;

    const toHex = (color) => "#" + color.match(/\d+/g).slice(0, 3).map((part) => Number(part).toString(16).padStart(2, "0")).join("").toUpperCase();

    const waitForLoad = (elem) => new Promise(function (resolve, reject) {
        elem.addEventListener("load", resolve);
        elem.addEventListener("error", () => reject(new Error("The icon could not be read: " + iconAddress)));
    });

    const readApp = async function () {
        const frame = document.createElement("iframe");
        frame.style.cssText = "width:390px;height:800px;border:0";
        frame.src = "/index.htm";
        const loaded = waitForLoad(frame);
        document.body.append(frame);
        await loaded;
        await new Promise((resolve) => setTimeout(resolve, PAGE_WAIT_MS));
        const app = frame.contentDocument;
        const metaOf = (name) => app.querySelector('meta[name="' + name + '"]')?.content || "";
        // The color seen at a point: the last box over it with a full color. (Not elementFromPoint(): the boxes of
        // basic.js let the mouse through, so it does not find them.)
        const colorAt = function (y, isWholeScreen) {
            let color = "";
            app.querySelectorAll("body, body *").forEach(function (elem) {
                // WHY: the body has the color of the page, and no height (what is in it has places of its own)
                const rect = (elem === app.body) ? new DOMRect(0, 0, 390, 800) : elem.getBoundingClientRect();
                const isOver = (rect.left <= 195 && rect.right > 195 && rect.top <= y && rect.bottom > y);
                if (!isOver || (isWholeScreen && (rect.width < 380 || rect.height < 780))) return;
                const style = frame.contentWindow.getComputedStyle(elem);
                if (/^rgb\(/.test(style.backgroundColor) && style.visibility !== "hidden") color = toHex(style.backgroundColor);
            });
            return color;
        };
        const background = colorAt(400, true) || "#FFFFFF";
        return {
            name: app.title.trim(),
            description: metaOf("description"),
            lang: app.documentElement.lang,
            background: background,
            theme: metaOf("theme-color") || colorAt(4, false) || background,
        };
    };

    const createCanvas = function (size) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const pen = canvas.getContext("2d");
        pen.imageSmoothingQuality = "high";
        return { canvas: canvas, pen: pen };
    };

    // The part of the drawing with something in it, and how much of that part is full
    const measure = function (picture) {
        const { pen } = createCanvas(DRAWING_SIZE);
        const scale = DRAWING_SIZE / Math.max(picture.naturalWidth, picture.naturalHeight);
        const width = picture.naturalWidth * scale;
        const height = picture.naturalHeight * scale;
        const left = (DRAWING_SIZE - width) / 2;
        const top = (DRAWING_SIZE - height) / 2;
        pen.drawImage(picture, left, top, width, height);
        const { data } = pen.getImageData(0, 0, DRAWING_SIZE, DRAWING_SIZE);
        const box = { left: DRAWING_SIZE, top: DRAWING_SIZE, right: 0, bottom: 0 };
        let fullCount = 0;
        for (let index = 3; index < data.length; index += 4) {
            if (data[index] < 128) continue;
            const x = ((index - 3) / 4) % DRAWING_SIZE;
            const y = Math.floor((index - 3) / 4 / DRAWING_SIZE);
            fullCount++;
            box.left = Math.min(box.left, x);
            box.right = Math.max(box.right, x + 1);
            box.top = Math.min(box.top, y);
            box.bottom = Math.max(box.bottom, y + 1);
        }
        if (!fullCount) throw new Error("The icon is empty: " + iconAddress);
        const boxWidth = box.right - box.left;
        const boxHeight = box.bottom - box.top;
        const edge = pen.getImageData(Math.round(box.left + boxWidth / 2), Math.round(box.top + boxHeight * 0.03), 1, 1).data;
        return {
            place: { left: left, top: top, width: width, height: height },
            box: { left: box.left, top: box.top, width: boxWidth, height: boxHeight },
            fullness: fullCount / (boxWidth * boxHeight),
            edgeColor: "rgb(" + edge[0] + "," + edge[1] + "," + edge[2] + ")",
        };
    };

    // A full square: a phone cuts its corners itself. An icon that is a plate already (a rounded square, a circle) fills
    // it to the edge, in its own color; any other drawing stands on the background of the app.
    const drawSquare = function (pen, size, picture, drawing, background) {
        const isPlate = (drawing.fullness > 0.75 && Math.abs(drawing.box.width - drawing.box.height) < DRAWING_SIZE * 0.05);
        const share = isPlate ? 1 : 0.6; // WHY 0.6: inside the circle Android may cut
        const scale = size * share / Math.max(drawing.box.width, drawing.box.height);
        pen.fillStyle = isPlate ? drawing.edgeColor : background;
        pen.fillRect(0, 0, size, size);
        const left = size / 2 - (drawing.box.left + drawing.box.width / 2 - drawing.place.left) * scale;
        const top = size / 2 - (drawing.box.top + drawing.box.height / 2 - drawing.place.top) * scale;
        pen.drawImage(picture, left, top, drawing.place.width * scale, drawing.place.height * scale);
    };

    const drawIcons = async function (app) {
        const letter = (Array.from(app.name)[0] || "A").toUpperCase().replace(/[&<>]/g, "");
        const letterIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">\n    ' + letterMark + '\n' +
            '    <rect width="512" height="512" rx="112" fill="' + iconColor + '"/>\n' +
            '    <text x="256" y="256" dy="0.36em" text-anchor="middle" font-family="-apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif" font-size="280" font-weight="600" fill="#FFFFFF">' + letter + '</text>\n</svg>\n';
        const picture = new Image();
        const loaded = waitForLoad(picture);
        picture.src = iconAddress || "data:image/svg+xml;utf8," + encodeURIComponent(letterIcon);
        await loaded;
        const drawing = measure(picture);
        const pictures = icons.map(function (icon) {
            const { canvas, pen } = createCanvas(icon.size);
            const scale = icon.size / DRAWING_SIZE;
            const { left, top, width, height } = drawing.place;
            if (icon.purpose === "any") pen.drawImage(picture, left * scale, top * scale, width * scale, height * scale);
            else drawSquare(pen, icon.size, picture, drawing, app.background);
            return { file: icon.file, data: canvas.toDataURL("image/png").split(",")[1] };
        });
        return { pictures: pictures, letterIcon: iconAddress ? "" : letterIcon };
    };

    const send = (result) => fetch("/__result", { method: "POST", body: JSON.stringify(result) });

    try {
        const app = await readApp();
        const drawn = icons.length ? await drawIcons(app) : { pictures: [], letterIcon: "" };
        await send(Object.assign({ app: app }, drawn));
    } catch (error) {
        await send({ error: error.message });
    }
};

// *** --installable: ON THIS COMPUTER
const readBody = async function (request) {
    const parts = [];
    for await (const part of request) parts.push(part);
    return Buffer.concat(parts).toString("utf8");
};

const readAndDraw = async function (root, iconFile, icons) {
    const program = findBrowser();
    if (!program) throw new Error("--installable draws the icons in Chrome or Edge, and none was found. Set CHROME_PATH to its file.");
    let giveResult = null;
    const result = new Promise((resolve) => { giveResult = resolve; });
    const args = [iconFile ? "/" + iconFile : "", icons, ICON_COLOR, LETTER_MARK].map((value) => JSON.stringify(value)).join(", ");
    const server = http.createServer(async function (request, response) {
        const urlPath = request.url.split(/[?#]/)[0];
        if (urlPath === "/__result") {
            giveResult(JSON.parse(await readBody(request)));
            response.end();
            return;
        }
        if (urlPath === "/__draw") {
            response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
            response.end("<!DOCTYPE html><html><body><script>(" + READ_AND_DRAW.toString() + ")(" + args + ");</script></body></html>");
            return;
        }
        const file = findFile(root, urlPath);
        response.writeHead(file ? 200 : 404, { "Content-Type": file ? typeOf(file) : "text/plain" });
        if (file) fs.createReadStream(file).pipe(response);
        else response.end();
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), "basic-icons-"));
    const chrome = spawn(program, [
        "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--user-data-dir=" + profile,
        "--window-size=600,900", "--remote-debugging-port=0", // WHY the port: without one a headless Chrome closes at once
        "http://127.0.0.1:" + server.address().port + "/__draw",
    ], { stdio: "ignore" });
    const closed = new Promise((resolve) => chrome.on("close", resolve));
    chrome.on("error", (error) => giveResult({ error: error.message }));
    const timer = setTimeout(() => giveResult({ error: "Chrome did not finish drawing the icons." }), STOP_CHROME_MS);
    const drawn = await result;
    clearTimeout(timer);
    chrome.kill();
    await closed;
    server.close();
    removeProfile(profile);
    if (drawn.error) throw new Error(drawn.error);
    return drawn;
};

// The words of the name that fit under an icon
const shortNameOf = function (name) {
    if (name.length <= SHORT_NAME_LENGTH) return name;
    const words = name.split(/\s+/);
    let shortName = words.shift();
    while (words.length && (shortName + " " + words[0]).length <= SHORT_NAME_LENGTH) shortName += " " + words.shift();
    return shortName;
};

// WHY no "id": it is read from the start of the site, so "./" would be the same for every app of the site. Without it the
//     address of the app is its id.
const createManifest = function (app) {
    const manifest = { name: app.name, short_name: shortNameOf(app.name) };
    if (app.description) manifest.description = app.description;
    if (app.lang) manifest.lang = app.lang;
    return Object.assign(manifest, {
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: app.background,
        theme_color: app.theme,
        icons: ICONS.filter((icon) => icon.purpose !== "apple").map(function (icon) {
            return { src: icon.file, sizes: icon.size + "x" + icon.size, type: "image/png", purpose: icon.purpose };
        }),
    });
};

// The drawing of the user. The letter this tool made is not one: it is made again, with the name of today
const findOwnIcon = function (root) {
    return ICON_SOURCES.find(function (name) {
        const file = path.join(root, name);
        return fs.existsSync(file) && !fs.readFileSync(file).includes(LETTER_MARK);
    });
};

const makeInstallable = async function (root) {
    const page = path.join(root, "index.htm");
    if (!fs.existsSync(page)) throw new Error("--installable needs the page index.htm: the app opens with it.");
    const manifestName = manifestNameOf(fs.readFileSync(page, "utf8"));
    const manifestFile = path.join(root, manifestName);
    const old = readManifest(manifestFile) || {};
    // The user's own pictures stay as they are
    const isOwnIcons = (old.icons || []).some((icon) => !ICONS.some((made) => icon.src.replace(/^\.\//, "") === made.file));
    const iconFile = findOwnIcon(root);
    const drawn = await readAndDraw(root, iconFile, isOwnIcons ? [] : ICONS);
    if (!drawn.app.name) throw new Error("index.htm has no <title>: it is the name of the app under its icon.");

    if (drawn.letterIcon) {
        fs.mkdirSync(path.join(root, "assets"), { recursive: true });
        fs.writeFileSync(path.join(root, ICON_SOURCES[0]), drawn.letterIcon);
    }
    drawn.pictures.forEach(function (picture) {
        const file = path.join(root, picture.file);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, Buffer.from(picture.data, "base64"));
    });
    const manifest = Object.assign(createManifest(drawn.app), old, { [SWITCH]: true });
    fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 4) + "\n");

    console.log("The app is installable now: " + manifestName + " has its name (" + manifest.name + "), its colors and its icons. Change them there.");
    if (drawn.letterIcon) console.log("Its icon is a letter: put your own drawing in " + ICON_SOURCES[0] + " (or .png), then run this again.");
    else if (drawn.pictures.length) console.log("Look at the icons in assets/icons/: they were drawn from " + iconFile + ".");
};

// *** EVERY BUILD: THE FILES IN dist/
const listFiles = function (folder, base = folder) {
    return fs.readdirSync(folder, { withFileTypes: true }).flatMap(function (entry) {
        const full = path.join(folder, entry.name);
        return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full).split(path.sep).join("/")];
    }).sort();
};

// The tags a page has already stay as they are
const headTagsOf = function (html, up, manifestName, manifest, files) {
    const text = withoutComments(html);
    const picture = (manifest.icons || []).find((icon) => icon.purpose !== "maskable");
    const tags = [];
    if (!hasLink(text, "manifest")) tags.push('<link rel="manifest" href="' + up + manifestName + '">');
    if (manifest.theme_color && !hasMeta(text, "theme-color")) tags.push('<meta name="theme-color" content="' + escapeText(manifest.theme_color) + '">');
    if (picture && !hasLink(text, "icon")) tags.push('<link rel="icon" href="' + up + escapeText(picture.src.replace(/^\.\//, "")) + '">');
    if (files.includes(APPLE_ICON) && !hasLink(text, "apple-touch-icon")) tags.push('<link rel="apple-touch-icon" href="' + up + APPLE_ICON + '">');
    if (manifest.short_name && !hasMeta(text, "apple-mobile-web-app-title")) tags.push('<meta name="apple-mobile-web-app-title" content="' + escapeText(manifest.short_name) + '">');
    tags.push('<script src="' + up + PAGE_SCRIPT + '" defer></script>');
    return tags;
};

const addHeadTags = function (dist, page, manifestName, manifest, files) {
    const file = path.join(dist, page);
    const html = fs.readFileSync(file, "utf8");
    if (!/<\/head>/i.test(html)) {
        console.warn(page + " has no </head>: it does not start the offline files.");
        return;
    }
    const up = "../".repeat(page.split("/").length - 1);
    const tags = headTagsOf(html, up, manifestName, manifest, files);
    const lines = "\n    <!-- INSTALLABLE APP: added by build.js -->\n" + tags.map((tag) => "    " + tag + "\n").join("");
    fs.writeFileSync(file, html.replace(/<\/head>/i, (end) => lines + end));
};

const writeWorker = function (dist, files) {
    const template = fs.readFileSync(path.join(__dirname, "offline-worker.js"), "utf8");
    const hash = crypto.createHash("sha256").update(template);
    files.forEach(function (file) {
        hash.update(file);
        hash.update(fs.readFileSync(path.join(dist, file)));
    });
    const version = hash.digest("hex").slice(0, 12);
    fs.writeFileSync(path.join(dist, WORKER_NAME), template
        .replace("__VERSION__", version)
        .replace("__FILES__", () => JSON.stringify(files, null, 4)));
    return version;
};

const addOfflineFiles = function (dist) {
    const page = path.join(dist, "index.html");
    const manifestName = fs.existsSync(page) ? manifestNameOf(fs.readFileSync(page, "utf8")) : MANIFEST_NAME;
    const manifestFile = path.join(dist, manifestName);
    const manifest = readManifest(manifestFile);
    if (!manifest || !(SWITCH in manifest)) return;
    const isOn = Boolean(manifest[SWITCH]);
    delete manifest[SWITCH]; // It is for this tool, not for the browsers
    fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 4) + "\n");

    if (fs.existsSync(path.join(dist, WORKER_NAME))) {
        console.warn("The project has its own " + WORKER_NAME + ": it stays, and build.js adds no offline files.");
        return;
    }
    if (!isOn) {
        writeWorker(dist, []);
        console.log(WORKER_NAME + " takes the offline files off the phones that have them: publish it, and keep it on the site.");
        return;
    }
    if (!fs.existsSync(page)) throw new Error("An app that opens with no internet needs the page index.htm.");

    const manifestFolder = path.dirname(manifestFile);
    (manifest.icons || []).filter((icon) => !fs.existsSync(path.join(manifestFolder, icon.src))).forEach(function (icon) {
        console.warn("Not found: " + icon.src + " (an icon of " + manifestName + "). node _basic/tools/build.js --installable draws the icons.");
    });

    const files = listFiles(dist);
    fs.copyFileSync(path.join(__dirname, "offline-page.js"), path.join(dist, ...PAGE_SCRIPT.split("/")));
    files.filter((file) => /\.html?$/i.test(file)).forEach((file) => addHeadTags(dist, file, manifestName, manifest, files));

    const sizeOf = (file) => fs.statSync(path.join(dist, file)).size;
    const published = listFiles(dist).filter(isKeptFile);
    const kept = published.filter((file) => sizeOf(file) <= MAX_KEPT_SIZE);
    const version = writeWorker(dist, kept);
    const total = kept.reduce((sum, file) => sum + sizeOf(file), 0);
    console.log("Installable, opens with no internet: " + kept.length + " files (" + (total / MB).toFixed(1) + " MB) are kept on the phone, version " + version + ". It works on the published address (https), not on 127.0.0.1.");
    published.filter((file) => !kept.includes(file)).forEach(function (file) {
        console.log("  Over " + MAX_KEPT_SIZE / MB + " MB, it needs the internet: " + file);
    });
};

module.exports = { makeInstallable: makeInstallable, addOfflineFiles: addOfflineFiles };
