"use strict";

// Makes the ready copy of the project in dist/. It needs only Node.js: no install and no internet.
//   node _basic/tools/build.js
//   node _basic/tools/build.js --installable     once: the app can be put on the home screen of a phone and opens with no
//                                                internet. Every build after it keeps it so (installable.js).
//
// - The pages load basic/basic.min.js and comp/components.min.js (only the components they use, in the same order).
//   A kit without the minified files (no _basic/min/) gives its sources: basic/basic.js and comp/components.js.
// - dist/ does not need _basic/: everything it uses is copied, and the paths are rewritten.
// - The page index.htm becomes index.html: servers and app tools look for that name.
// - dist/ is made from scratch every time, so do not change files in it.
// - What must not be published (tests, a sample photo) is named in .distignore, at the root of the project: one name or
//   path on a line. "tests/" or "*.psd": that name in any folder; "assets/board.jpg": that file; "#": a note.
// - Hidden files (.env, .git) are never copied. (Only .well-known/ and .htaccess: a host reads them.)
// - At the end it checks dist/ in Chrome, when there is one (check.js). --no-check: it does not.

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { makeInstallable, addOfflineFiles } = require("./installable.js");

const ROOT = path.resolve(__dirname, "..", "..");
const BASIC = path.join(ROOT, "_basic");
const DIST = path.join(ROOT, "dist");
const NOT_COPIED = new Set(["_basic", "dist", "node_modules", "_starter.txt"]);
const HIDDEN_BUT_COPIED = new Set([".well-known", ".htaccess"]);
const IGNORE_FILE = ".distignore";
const TEXT_FILE = /\.(js|mjs|css|htm|html|json|svg|webmanifest)$/i;
const MARK_FILE = ".nojekyll"; // WHY: GitHub Pages does not publish some folders without it. It also marks a folder made here.
const HAS_MINIFIED = fs.existsSync(path.join(BASIC, "min"));
const BUNDLE_NAME = HAS_MINIFIED ? "comp/components.min.js" : "comp/components.js";
const SCRIPT_TAG = /[ \t]*<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>\s*<\/script>[ \t]*\r?\n?/gi;
const LIBRARY_FILES = HAS_MINIFIED ? {
    "_basic/basic/basic.js": "basic/basic.min.js",
    "_basic/basic/basic.css": "basic/basic.min.css",
    "_basic/basic/scroll-bar.js": "basic/scroll-bar.min.js",
} : {
    "_basic/basic/basic.js": "basic/basic.js",
    "_basic/basic/basic.css": "basic/basic.css",
    "_basic/basic/scroll-bar.js": "basic/scroll-bar.js",
};

const toDiskPath = (publishedPath) => path.join(...publishedPath.split("/"));

// A line of .distignore: a name without a folder is that name everywhere, a path is that one file or folder
const toIgnoreRule = function (line) {
    const wanted = line.replace(/\/$/, "").normalize("NFC");
    const pattern = wanted.replace(/^\.?\//, "").replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*+/g, "[^/]*");
    return { line: line, isPath: wanted.includes("/"), pattern: new RegExp("^" + pattern + "$"), isUsed: false };
};

const readIgnoreRules = function () {
    const file = path.join(ROOT, IGNORE_FILE);
    if (!fs.existsSync(file)) return [];
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/).map((line) => line.trim());
    return lines.filter((line) => line && !line.startsWith("#")).map(toIgnoreRule);
};

const ignoreRules = readIgnoreRules();

const isIgnored = function (file) {
    const relativePath = path.relative(ROOT, file).split(path.sep).join("/").normalize("NFC");
    const name = path.posix.basename(relativePath);
    const rules = ignoreRules.filter((rule) => rule.pattern.test(rule.isPath ? relativePath : name));
    rules.forEach((rule) => { rule.isUsed = true; });
    return rules.length > 0;
};

const isCopied = function (file) {
    const name = path.basename(file);
    if (NOT_COPIED.has(name) || isIgnored(file)) return false;
    // WHY: .env holds the passwords of a project, and dist/ is for everybody
    return !name.startsWith(".") || HIDDEN_BUT_COPIED.has(name);
};

const copyInto = function (from, to) {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.cpSync(from, to, { recursive: true, filter: isCopied });
};

const clearDist = function () {
    if (!fs.existsSync(DIST)) return;
    const isEmpty = (fs.readdirSync(DIST).length === 0);
    if (!isEmpty && !fs.existsSync(path.join(DIST, MARK_FILE))) {
        throw new Error("dist/ has files that this tool did not make. Move them, then run it again.");
    }
    fs.rmSync(DIST, { recursive: true, force: true });
};

const componentFile = function (name) {
    return HAS_MINIFIED ? path.join(BASIC, "min", name + ".min.js") : path.join(BASIC, "comp", name + ".js");
};

// "_basic/comp/x.js", "../_basic/comp/x.js" (a page in a folder) -> { up: "../", name: "x" }, other files -> null
const componentOf = function (src) {
    const match = src.match(/^((?:\.\.\/)*)_basic\/comp\/([^/]+)\.js$/);
    if (!match) return null;
    return fs.existsSync(componentFile(match[2])) ? { up: match[1], name: match[2] } : null;
};

// The script tags of the components become one tag, at the place of the first one
const usePublishedFiles = function (html, components) {
    let isBundleWritten = false;
    const withScripts = html.replace(SCRIPT_TAG, function (tag, src) {
        const component = componentOf(src);
        if (!component) return tag;
        if (!components.includes(component.name)) components.push(component.name);
        if (isBundleWritten) return "";
        isBundleWritten = true;
        return tag.replace(src, component.up + BUNDLE_NAME);
    });
    return Object.keys(LIBRARY_FILES).reduce(function (text, source) {
        return text.split(source).join(LIBRARY_FILES[source]);
    }, withScripts);
};

// WHY: the notes of a source name files as an example ("load _basic/comp/x.js first"): the page does not load them.
const withoutNotes = function (text) {
    return text.replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, "").replace(/^[ \t]*\/\/.*$/gm, "");
};

// The paths inside _basic/ that a text names. A path that ends with "/" is a folder.
const collectBasicPaths = function (text, found) {
    if (/["'`](?:\.\.\/)*_basic\/["'`]/.test(text)) found.add("_basic/comp/"); // A path made in code: every folder of pictures
    (text.match(/_basic\/(?:basic|comp|assets)\/[^"'`)\s,;?#]*/g) || []).forEach((item) => found.add(item));
};

const rewriteBasicPaths = function (text) {
    return text
        .replace(/(["'`])((?:\.\.\/)*)_basic\/(["'`])/g, "$1$2$3") // const LIB_PATH = "../_basic/": the code adds "comp/..."
        .replace(/_basic\/assets\//g, "basic-assets/")
        .replace(/_basic\/(basic|comp)\//g, "$1/")
        .replace(/(["'`/])index\.htm(?=["'`?#])/g, "$1index.html");
};

const copyBasicPath = function (basicPath) {
    const from = path.join(ROOT, toDiskPath(basicPath));
    if (basicPath === "_basic/comp/") {
        // WHY: A template gives the folder and adds the file in code: only the folders of the pictures are needed.
        fs.readdirSync(from, { withFileTypes: true }).filter((entry) => entry.isDirectory()).forEach(function (entry) {
            copyBasicPath("_basic/comp/" + entry.name);
        });
        return;
    }
    if (!fs.existsSync(from)) {
        console.warn("Not found: " + basicPath);
        return;
    }
    copyInto(from, path.join(DIST, toDiskPath(rewriteBasicPaths(basicPath))));
};

const walkFiles = function (folder, onFile) {
    fs.readdirSync(folder, { withFileTypes: true }).forEach(function (entry) {
        const full = path.join(folder, entry.name);
        if (entry.isDirectory()) walkFiles(full, onFile);
        else onFile(full);
    });
};

const build = function () {

    clearDist();
    fs.mkdirSync(DIST, { recursive: true });

    // The files of the project
    fs.readdirSync(ROOT).forEach(function (name) {
        if (/\.md$/i.test(name) || !isCopied(path.join(ROOT, name))) return;
        copyInto(path.join(ROOT, name), path.join(DIST, name));
    });

    // The pages: their tags first, so the list of the components is known
    const components = [];
    const pages = [];
    walkFiles(DIST, function (file) {
        if (!/\.html?$/i.test(file)) return;
        fs.writeFileSync(file, usePublishedFiles(fs.readFileSync(file, "utf8"), components));
        pages.push(file);
    });
    if (!pages.length) throw new Error("There is no .htm page in the project.");
    ignoreRules.filter((rule) => !rule.isUsed).forEach((rule) => console.warn(IGNORE_FILE + ": nothing is named " + rule.line));

    // The library
    Object.values(LIBRARY_FILES).concat("basic/LICENSE", "basic/font").forEach(function (name) {
        copyBasicPath("_basic/" + name);
    });

    // The components, in the order the pages load them
    const bundle = components.map(function (name) {
        return fs.readFileSync(componentFile(name), "utf8").trim();
    }).join("\n");
    if (components.length) {
        const bundleFile = path.join(DIST, toDiskPath(BUNDLE_NAME));
        fs.mkdirSync(path.dirname(bundleFile), { recursive: true });
        fs.writeFileSync(bundleFile, bundle);
    }

    // Every file of _basic/ that the copy names, then the paths
    const basicPaths = new Set();
    walkFiles(DIST, function (file) {
        if (TEXT_FILE.test(file)) collectBasicPaths(withoutNotes(fs.readFileSync(file, "utf8")), basicPaths);
    });
    basicPaths.forEach(copyBasicPath);
    walkFiles(DIST, function (file) {
        if (!TEXT_FILE.test(file) || file.endsWith(".min.js") && file.includes("chart-")) return;
        const text = fs.readFileSync(file, "utf8");
        const rewritten = rewriteBasicPaths(text);
        if (rewritten !== text) fs.writeFileSync(file, rewritten);
    });

    const indexPage = path.join(DIST, "index.htm");
    if (fs.existsSync(indexPage)) fs.renameSync(indexPage, path.join(DIST, "index.html"));
    fs.writeFileSync(path.join(DIST, MARK_FILE), "");
    addOfflineFiles(DIST);

    console.log("dist/ is ready: " + pages.length + " page(s), " + components.length + " component(s).");
    console.log("Publish the files inside dist/. To see it: node _basic/tools/serve.js --dist");

};

const run = async function () {
    if (process.argv.includes("--installable")) await makeInstallable(ROOT);
    build();
    if (process.argv.includes("--no-check")) return;
    spawnSync(process.execPath, [path.join(__dirname, "check.js"), "--dist"], { stdio: "inherit" });
};

run().catch(function (error) {
    console.error(error.message);
    process.exit(1);
});
