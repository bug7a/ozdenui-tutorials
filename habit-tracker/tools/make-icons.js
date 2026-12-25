"use strict";

// Draws the PNG icons of the home screen from assets/icons/icon.svg and icon-maskable.svg, in Chrome.
// Run it again only when an SVG changes: the PNGs are kept in the project.
//   node --experimental-websocket tools/make-icons.js   (Node 22 and newer: node tools/make-icons.js)

const fs = require("fs");
const path = require("path");
const { findChrome, startServer, startChrome, stopChrome, send, navigate } = require("./chrome.js");

const ICONS = path.join(__dirname, "..", "assets", "icons");
const SVG_SIZE = 512;
const PICTURES = [
    { svg: "icon.svg", png: "icon-180.png", size: 180, isFullBleed: 1 }, // the phone rounds it itself (iOS)
    { svg: "icon.svg", png: "icon-192.png", size: 192 },
    { svg: "icon.svg", png: "icon-512.png", size: 512 },
    { svg: "icon-maskable.svg", png: "icon-maskable-512.png", size: 512 },
];

const main = async function () {
    const program = findChrome();
    if (!program) throw new Error("Chrome or Edge was not found. Set CHROME_PATH to its file.");
    const server = await startServer({ "/": ICONS });
    const origin = "http://127.0.0.1:" + server.address().port;
    const chrome = await startChrome(program, { width: 600, height: 600 });
    try {
        await send(chrome, "Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
        for (const picture of PICTURES) {
            // WHY the full square for the iOS icon: iOS cuts its own corners, and a round one shows black corners
            const svg = picture.isFullBleed ? "icon-maskable.svg" : picture.svg;
            // The SVG is drawn at its own 512 px, and the picture is taken at the size of the icon
            await send(chrome, "Emulation.setDeviceMetricsOverride", { width: SVG_SIZE, height: SVG_SIZE, deviceScaleFactor: 1, mobile: false });
            await navigate(chrome, origin + "/" + svg, 300);
            const shot = await send(chrome, "Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: SVG_SIZE, height: SVG_SIZE, scale: picture.size / SVG_SIZE } });
            fs.writeFileSync(path.join(ICONS, picture.png), Buffer.from(shot.data, "base64"));
            console.log("made assets/icons/" + picture.png);
        }
    } finally {
        await stopChrome(chrome);
        server.close();
    }
};

main().catch(function (error) {
    console.error(error.message);
    process.exit(1);
});
