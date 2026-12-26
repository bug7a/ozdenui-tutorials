"use strict";

// Serves the project on this computer, so its pages can be opened in a browser. It needs only Node.js.
//   node _basic/tools/serve.js            the project
//   node _basic/tools/serve.js --dist     the ready copy in dist/
//   node _basic/tools/serve.js --port 8080
//
// WHY: pages that read files do not work from file://. Only this computer can reach it (127.0.0.1). Ctrl + C stops it.

const fs = require("fs");
const http = require("http");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const FIRST_PORT = 3000;
const TYPES = { ".htm": "text/html", ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".ttf": "font/ttf", ".woff2": "font/woff2" };

const typeOf = (file) => TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";

// The file an address names inside the folder; null: there is none, or it is outside the folder
const findFile = function (folder, urlPath) {
    let file = "";
    try {
        file = path.join(folder, decodeURIComponent(urlPath));
    } catch (error) {
        return null; // An address with a wrong % code
    }
    const isInside = (file === folder || file.startsWith(folder + path.sep));
    if (!isInside || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return null;
    return file;
};

const findPage = function (folder, urlPath) {
    if (!urlPath.endsWith("/")) return findFile(folder, urlPath);
    return findFile(folder, urlPath + "index.htm") || findFile(folder, urlPath + "index.html");
};

const readPort = function () {
    const index = process.argv.indexOf("--port");
    return (index === -1) ? 0 : Number(process.argv[index + 1]);
};

const serve = function () {
    const folder = process.argv.includes("--dist") ? path.join(ROOT, "dist") : ROOT;
    if (!fs.existsSync(folder)) {
        console.log("dist/ does not exist. Run: node _basic/tools/build.js");
        process.exit(2);
    }
    const server = http.createServer(function (request, response) {
        const urlPath = request.url.split(/[?#]/)[0];
        const file = findPage(folder, urlPath);
        if (!file) {
            response.writeHead(404, { "Content-Type": "text/plain" });
            response.end("Not found: " + urlPath);
            return;
        }
        // WHY no-cache: a page that was just changed must come new at the next reload
        const type = typeOf(file);
        response.writeHead(200, { "Content-Type": type.startsWith("text/") ? type + "; charset=utf-8" : type, "Cache-Control": "no-cache" });
        fs.createReadStream(file).pipe(response);
    });

    const askedPort = readPort();
    let port = askedPort || FIRST_PORT;
    server.on("error", function (error) {
        if (error.code !== "EADDRINUSE" || askedPort) {
            console.error(error.message);
            process.exit(1);
        }
        port += 1; // Another program has it: the next one
        server.listen(port, "127.0.0.1");
    });
    // The page of a desktop app (Tauri) is in ui/
    const firstPage = (!findPage(folder, "/") && findPage(folder, "/ui/")) ? "ui/" : "";
    server.on("listening", () => console.log("Open http://127.0.0.1:" + port + "/" + firstPage + " (Ctrl + C stops it)"));
    server.listen(port, "127.0.0.1");
};

if (require.main === module) serve();

module.exports = { findFile: findFile, typeOf: typeOf };
