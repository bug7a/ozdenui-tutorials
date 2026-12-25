"use strict";

// Starts the worker that opens the app with no internet (sw.js), and brings a new version of the app to the screen.
// node _basic/tools/build.js puts it into every page of an installable app. Do not change it by hand.
//
// - A new version is looked for at every open, and every time the app comes back to the screen.
// - When it is ready, the page loads again: at once when nobody touched it yet, else the next time the app comes back
//   to the screen. Not while a dialog is open, and not when something was typed in the last hours.
// - An app that wants to choose the moment itself (a game, a long form):
//       window.addEventListener("newversion", function (event) {
//           event.preventDefault();          // no load by itself
//           App.showNewVersionButton();      // its button: location.reload()
//       });

(function () {

    const TYPED_TIME = 12 * 60 * 60 * 1000; // ms: WHY: a load takes away what is typed and not saved yet
    const isOnThisComputer = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    // WHY not on this computer: the worker would stay at the address of serve.js and give the old files of this project
    //     (or of the next one). In an app shell (Capacitor: localhost) the files are on the phone already.
    if (!navigator.serviceWorker || isOnThisComputer) return;

    // A page of the app in a frame (<iframe>) of another one: the outer page does the work for both. WHY it is told: it
    // does not see a touch or a letter in the frame, and its load would take away what is typed there.
    const USE_EVENTS = ["pointerdown", "keydown", "input"];
    const TOLD_EVENT = "offline-page-used";
    const findOuterPage = function () {
        try {
            return window.top.document ? window.top : window;
        } catch (error) {
            return window; // in a page of another site
        }
    };
    const outerPage = findOuterPage();
    const tellUse = function (event) {
        outerPage.dispatchEvent(new CustomEvent(TOLD_EVENT, { detail: event.type }));
    };
    USE_EVENTS.forEach((eventName) => window.addEventListener(eventName, tellUse, { capture: true, passive: true }));
    if (outerPage !== window) return;

    const workerAddress = new URL("../sw.js", document.currentScript.src).href;
    let registration = null;
    let hasWorker = Boolean(navigator.serviceWorker.controller);
    let isTouched = false;
    let typedAt = 0;
    let isNewVersionReady = false;

    const isDialogOpen = function () {
        const frames = Array.from(document.querySelectorAll("iframe")).map((frame) => frame.contentDocument).filter(Boolean);
        const dialogs = [document].concat(frames).flatMap((page) => Array.from(page.querySelectorAll("[role=dialog]")));
        return dialogs.some((dialog) => dialog.getClientRects().length > 0);
    };

    const openNewVersion = function () {
        const isTyped = (typedAt > 0 && Date.now() - typedAt < TYPED_TIME);
        if (!isTyped && !isDialogOpen()) location.reload();
    };

    const onNewWorker = function () {
        if (!hasWorker) { // The first worker of this page: no new version
            hasWorker = true;
            return;
        }
        const isLeftToUs = window.dispatchEvent(new CustomEvent("newversion", { cancelable: true }));
        if (!isLeftToUs) return;
        isNewVersionReady = true;
        if (!isTouched) openNewVersion();
    };

    const onVisibilityChange = function () {
        if (document.visibilityState !== "visible") return;
        if (isNewVersionReady) openNewVersion();
        else if (registration) registration.update().catch(function () { }); // (no internet: the next time)
    };

    window.addEventListener(TOLD_EVENT, function (event) {
        isTouched = true;
        if (event.detail === "input") typedAt = Date.now();
    });
    document.addEventListener("visibilitychange", onVisibilityChange);
    navigator.serviceWorker.addEventListener("controllerchange", onNewWorker);

    window.addEventListener("load", function () {
        // (it fails with no internet and in a private window: the page works as it is)
        navigator.serviceWorker.register(workerAddress, { updateViaCache: "none" }).catch(function () { });
        // WHY ready, not the answer of register(): with no internet register() answers late, and ready comes from the
        //     worker this phone already has
        navigator.serviceWorker.ready.then(function (readyRegistration) { registration = readyRegistration; });
    });

})();
