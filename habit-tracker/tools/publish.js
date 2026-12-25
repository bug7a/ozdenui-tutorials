"use strict";

// Makes the site to publish, in dist/: the build of the kit, then the offline worker of the app.
//   node tools/publish.js
//
// 1. node _basic/tools/build.js --no-check (the pages, the library, the components, the files of the project).
// 2. Takes out of dist/ what is only for making the app: tools/ and tests/.
// 3. Writes dist/sw.js from tools/sw-template.js: the list of every file of dist/, and a version made from their
//    content. A new version for every change of a file, so a phone never keeps an old one; the same version when
//    nothing changed, so publishing again makes no phone fetch anything.
// 4. Checks dist/ in Chrome (node _basic/tools/check.js --dist).
//
// Publish the files inside dist/ into the folder of the app on the site (Ex: /apps/small-steps/), all of them,
// with sw.js. The app may live in any folder: every path in it is relative.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const NOT_PUBLISHED = ["tools", "tests"];
const NOT_CACHED = new Set([".nojekyll", "sw.js"]);
const WORKER = "sw.js";

const listFiles = function (folder, base = folder) {
    return fs.readdirSync(folder, { withFileTypes: true }).flatMap(function (entry) {
        const file = path.join(folder, entry.name);
        if (entry.isDirectory()) return listFiles(file, base);
        return [path.relative(base, file).split(path.sep).join("/")];
    }).sort();
};

// The worker of a folder: its files, and a version made from them
const writeServiceWorker = function (folder) {
    // WHY no hidden files (.gitkeep): some hosts do not serve them, and one file that can not be fetched keeps the
    //     whole version from being kept offline
    const files = listFiles(folder).filter((file) => !NOT_CACHED.has(file) && !path.basename(file).startsWith("."));
    const hash = crypto.createHash("sha256");
    files.forEach(function (file) {
        hash.update(file);
        hash.update(fs.readFileSync(path.join(folder, file)));
    });
    const version = hash.digest("hex").slice(0, 12);
    const template = fs.readFileSync(path.join(__dirname, "sw-template.js"), "utf8");
    const worker = template.replace("__VERSION__", version).replace("__FILES__", JSON.stringify(files, null, 4));
    fs.writeFileSync(path.join(folder, WORKER), worker);
    return { version, files };
};

const runNode = function (args) {
    const result = spawnSync(process.execPath, args, { stdio: "inherit", cwd: ROOT });
    if (result.status !== 0) process.exit(result.status || 1);
};

const publish = function () {
    runNode([path.join(ROOT, "_basic", "tools", "build.js"), "--no-check"]);
    NOT_PUBLISHED.forEach((name) => fs.rmSync(path.join(DIST, name), { recursive: true, force: true }));
    const { version, files } = writeServiceWorker(DIST);
    console.log("dist/sw.js: version " + version + ", " + files.length + " files kept for offline use.");
    if (!process.argv.includes("--no-check")) runNode([path.join(ROOT, "_basic", "tools", "check.js"), "--dist"]);
};

if (require.main === module) publish();

module.exports = { writeServiceWorker, listFiles };
