// Bismillah
//
// check.rs - Copy Shelf (made with the Tauri Starter of OzdenUI)
// THE WINDOW CHECK: cargo run --features window-check (in src-tauri/). The app opens its real window, the script
// checks/window-check.js plays the page in it (it uses a thing again, pins one, searches, throws one away and brings
// it back), every step is printed as PASS or FAIL and the app closes: exit code 0 when nothing failed.
// WHY: the page in a browser shows sample data; only the real window tells that the page and Rust understand each
// other, on every system. This file is not in the app that is built: the feature is off by default.
//
// Started Date: November 2026
// Webpage: https://bug7a.github.io/ozdenui-tauri-template/
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

use serde::Deserialize;
use std::fs;
use std::path::PathBuf;
use std::time::Duration;
use tauri::webview::PageLoadEvent;
use tauri::Listener;

const SCRIPT: &str = include_str!("../../checks/window-check.js");
// A thing on the shelf of the check has this text (shelf.rs): a page that writes it as HTML would make a picture of it
pub const TAG_TEXT: &str = "<img src=x onerror=window.CHECK_TAG_RAN=1>";
// WHY: a page that never answers (an error in its code) must not keep the window open
const TIME_LIMIT: Duration = Duration::from_secs(60);
// The errors of the page, kept from its first line (window-check.js reads them).
// WHY before the scripts of the page: an error while the page loads (a file that is not there or that the security
// policy stops, a mistake in a script) comes before window-check.js runs.
const PAGE_ERRORS_SCRIPT: &str = r#"
window.CHECK_PAGE_ERRORS = [];
// WHY true (the capture phase): the error of a file (a script, a picture) does not reach the window otherwise
window.addEventListener("error", function (event) {
    const file = event.target && (event.target.src || event.target.href);
    window.CHECK_PAGE_ERRORS.push(file ? "a file did not load: " + file : String(event.message));
}, true);
window.addEventListener("unhandledrejection", function (event) {
    window.CHECK_PAGE_ERRORS.push(String(event.reason));
});
// A file or a style that the content security policy of tauri.conf.json stopped
window.addEventListener("securitypolicyviolation", function (event) {
    // WHY: "eval" is the try of WindowCheck.canRunTextAsCode() itself
    if (event.blockedURI == "eval") return;
    window.CHECK_PAGE_ERRORS.push("security policy: " + event.violatedDirective + " " + event.blockedURI);
});
"#;

/// What the script sends with its "check-done" event
#[derive(Deserialize)]
struct Report {
    lines: Vec<String>, // "PASS the home folder is listed", "FAIL ..."
    failed: usize,
}

/// Adds the check to the app of main.rs: the script runs when the page is loaded, its report ends the app.
// WHY a plugin, not .setup() and .on_page_load() of the builder: the builder keeps only one of each, so a .setup() of
// main.rs (a menu, a tray, a state) would not run under the check. A plugin has its own, and its script runs in the
// page before the scripts of the page, at every load.
pub fn add_to(builder: tauri::Builder<tauri::Wry>) -> tauri::Builder<tauri::Wry> {
    let check = tauri::plugin::Builder::<tauri::Wry>::new("window-check")
        .js_init_script(PAGE_ERRORS_SCRIPT)
        .setup(|app, _api| {
            let handle = app.clone();
            app.listen("check-done", move |event| {
                end_check(&handle, event.payload())
            });
            std::thread::spawn(stop_at_the_time_limit);
            Ok(())
        })
        .on_page_load(|webview, payload| {
            let is_loaded = payload.event() == PageLoadEvent::Finished;
            // WHY main: a second window of the app (its own page) must not get the script of the check
            let is_main = webview.label() == "main";
            if !is_loaded || !is_main {
                return;
            }
            // WHY serde_json: as JSON the text of the tag is a correct JavaScript text
            let facts = serde_json::json!({ "tagText": TAG_TEXT });
            // WHY if: the script runs once in a page. The last step chooses another theme, the page is loaded again
            // (ui/theme.js), and the script goes on there
            let script = format!("if (!window.CHECK) {{\nwindow.CHECK = {facts};\n{SCRIPT}\n}}");
            let _ = webview.eval(&script);
        })
        .build();

    builder.plugin(check)
}

/// The settings of the app in the check (theme.rs), empty at its start
pub fn settings_folder() -> PathBuf {
    std::env::temp_dir().join(format!("copy-shelf-check-{}-settings", std::process::id()))
}

fn remove_check_folder() {
    let _ = fs::remove_dir_all(settings_folder());
}

fn end_check(app: &tauri::AppHandle, payload: &str) {
    remove_check_folder();

    let Ok(report) = serde_json::from_str::<Report>(payload) else {
        println!("FAIL the report of the page could not be read: {payload}");
        app.exit(1);
        return;
    };
    for line in &report.lines {
        println!("{line}");
    }
    if report.failed == 0 {
        println!("WINDOW CHECK: ALL PASS");
    } else {
        println!("WINDOW CHECK: {} FAILED", report.failed);
    }
    app.exit(if report.failed == 0 { 0 } else { 1 });
}

fn stop_at_the_time_limit() {
    std::thread::sleep(TIME_LIMIT);
    remove_check_folder();
    println!(
        "FAIL the page did not answer in {} seconds",
        TIME_LIMIT.as_secs()
    );
    println!("WINDOW CHECK: 1 FAILED");
    std::process::exit(1);
}
