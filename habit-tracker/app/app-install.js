"use strict";

// What the app does itself for its place on the home screen. The rest is the work of the kit: every
// node _basic/tools/build.js writes the offline files and brings a new version to the phones ("basicjs_offline" in
// manifest.webmanifest is the switch).

const AppInstall = {

    // WHY: a browser may clear the data of a site it thinks is not used; this asks it to keep the days.
    //      The answer is not shown: a phone that says no still keeps them as long as it can.
    askToKeepDays: function () {
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
    },

    // WHY: the first versions kept their offline files with a worker of their own, in caches named
    //      "small-steps <folder> <version>". The worker of the kit deletes only its own, so they would stay on the phone.
    removeFilesOfFirstVersions: function () {
        if (!window.caches) return;
        const prefix = "small-steps " + new URL("./", location.href).href + " ";
        caches.keys().then(function (names) {
            names.filter((name) => name.startsWith(prefix)).forEach((name) => caches.delete(name));
        }).catch(function () { }); // (a browser that keeps nothing for this page)
    },

};

AppInstall.askToKeepDays();
AppInstall.removeFilesOfFirstVersions();
