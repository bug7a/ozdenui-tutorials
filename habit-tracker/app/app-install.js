"use strict";

// The app on the home screen: the offline files (sw.js, made by tools/publish.js) and the way to a new version.
//
// - sw.js lives next to index.html, so it works only for this folder: the other apps of the site keep their own.
// - A new version is looked for at every open and every time the app comes back to the screen. When it is ready,
//   the page loads again by itself, at once, or after the dialog that is open now closes (what is typed in it stays).
//   The days are saved at every tap, so a new load loses none.
// - In the project folder (node _basic/tools/serve.js) there is no sw.js: nothing is registered, nothing is kept.

const AppInstall = {

    UPDATE_WAIT_MS: 1000,

    registration: null,
    isReloadWaiting: 0,

    start: function () {
        AppInstall.askToKeepDays();
        if (!("serviceWorker" in navigator)) return;
        // WHY: the first worker of a page takes it over too, and that is no new version: no new load then
        const hadWorker = Boolean(navigator.serviceWorker.controller);
        navigator.serviceWorker.addEventListener("controllerchange", function () {
            if (hadWorker) AppInstall.reloadWhenSafe();
        });
        navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(function () {
            // No internet now, no sw.js here (the project folder) or no service workers: the page works as it is.
        });
        // WHY ready, not the answer of register(): opened again soon after an open with no internet, register() had not
        //     answered a second later (tests/offline.js, scene 3), and a new version could not be looked for; ready
        //     comes from the worker this phone already has, online or not
        navigator.serviceWorker.ready.then(function (registration) {
            AppInstall.registration = registration;
        });
        document.addEventListener("visibilitychange", AppInstall.lookForUpdate);
    },

    lookForUpdate: function () {
        if (document.visibilityState !== "visible" || !AppInstall.registration) return;
        AppInstall.registration.update().catch(function () { });
    },

    isDialogOpen: function () {
        return document.querySelector("[role=dialog]") !== null;
    },

    reloadWhenSafe: function () {
        if (AppInstall.isReloadWaiting) return;
        AppInstall.isReloadWaiting = 1;
        const tryReload = function () {
            if (AppInstall.isDialogOpen()) {
                setTimeout(tryReload, AppInstall.UPDATE_WAIT_MS);
                return;
            }
            window.location.reload();
        };
        tryReload();
    },

    // WHY: a browser may clear the data of a site it thinks is not used; this asks it to keep the days.
    //      The answer is not shown: a phone that says no still keeps them as long as it can.
    askToKeepDays: function () {
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { });
    },

};

AppInstall.start();
