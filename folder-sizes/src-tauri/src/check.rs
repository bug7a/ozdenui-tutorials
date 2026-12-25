// Bismillah
//
// check.rs - Folder Sizes (from the Tauri template of OzdenUI)
// THE WINDOW CHECK: cargo run --features window-check (in src-tauri/). The app opens its real window, the script
// checks/window-check.js plays the page in it (it measures a folder made for the check, opens a folder of the measure,
// stops one), every step is printed as PASS or FAIL and the app closes: exit code 0 when nothing failed.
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
#[cfg(unix)]
use std::os::unix::fs::PermissionsExt;
use std::path::PathBuf;
use std::time::Duration;
use tauri::webview::PageLoadEvent;
use tauri::Listener;

const SCRIPT: &str = include_str!("../../checks/window-check.js");
// A folder with this name is in the check folder: a page that writes a name as HTML would make a picture of it.
// WHY not on Windows: a name can not hold < or > there
#[cfg(not(windows))]
const TAG_NAME: &str = "<img src=x onerror=window.CHECK_TAG_RAN=1>";
#[cfg(windows)]
const TAG_NAME: &str = "";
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
            let folder = make_check_folder();
            // WHY its own folder: the steps before it measure the check folder, and must not see it
            let practice = PRACTICE.get_or_init(|| crate::practice::make(&practice_base()));
            let children: Vec<_> = practice
                .children()
                .into_iter()
                .map(|(name, answer)| serde_json::json!({ "name": name, "answer": answer }))
                .collect();
            // WHY serde_json: a path of Windows has backslashes; as JSON it is a correct JavaScript text
            let facts = serde_json::json!({
                "folder": folder.display().to_string(),
                "tagName": TAG_NAME,
                "hasLockedFolder": make_locked_folder(),
                "practice": {
                    "folder": practice.root.display().to_string(),
                    "total": practice.total(),
                    "children": children,
                    "manyFiles": crate::practice::MANY_FILES,
                    "notes": practice.notes,
                },
            });
            // WHY if: the script runs once in a page. The last step chooses another theme, the page is loaded again
            // (ui/theme.js), and the script goes on there
            let script = format!("if (!window.CHECK) {{\nwindow.CHECK = {facts};\n{SCRIPT}\n}}");
            let _ = webview.eval(&script);
        })
        .build();

    builder.plugin(check)
}

// The practice folder (practice.rs), made once: the page is loaded twice (a new theme), it is measured in the first
static PRACTICE: std::sync::OnceLock<crate::practice::Practice> = std::sync::OnceLock::new();

fn practice_base() -> PathBuf {
    std::env::temp_dir().join(format!("folder-sizes-practice-{}", std::process::id()))
}

fn check_folder() -> PathBuf {
    std::env::temp_dir().join(format!("folder-sizes-check-{}", std::process::id()))
}

/// The settings of the app in the check (theme.rs), empty at its start
pub fn settings_folder() -> PathBuf {
    std::env::temp_dir().join(format!(
        "folder-sizes-check-{}-settings",
        std::process::id()
    ))
}

/// The folder the script measures: "b-folder" with a file of 200 kB (the largest), a file of 5 bytes, a hidden
/// file, the tag folder
fn make_check_folder() -> PathBuf {
    let folder = check_folder();
    fs::create_dir_all(folder.join("b-folder")).unwrap();
    fs::write(
        folder.join("b-folder").join("inside.bin"),
        vec![1u8; 200_000],
    )
    .unwrap();
    fs::write(folder.join("a-file.txt"), "hello").unwrap();
    fs::write(folder.join(".hidden-file"), "").unwrap();
    if !TAG_NAME.is_empty() {
        fs::create_dir_all(folder.join(TAG_NAME)).unwrap();
    }
    folder
}

// WHY in b-folder: the list of the check folder stays the same
#[cfg(unix)]
fn locked_folder() -> PathBuf {
    check_folder().join("b-folder").join("locked")
}

/// A folder that can not be read: "Sizes" must say so. False: there is none (Windows, or the user root, who reads all)
#[cfg(unix)]
fn make_locked_folder() -> bool {
    let folder = locked_folder();
    fs::create_dir_all(&folder).unwrap();
    fs::set_permissions(&folder, fs::Permissions::from_mode(0o000)).unwrap();
    fs::read_dir(&folder).is_err()
}

#[cfg(not(unix))]
fn make_locked_folder() -> bool {
    false
}

fn remove_check_folder() {
    // WHY: a folder that can not be read can not be deleted with the others
    #[cfg(unix)]
    let _ = fs::set_permissions(locked_folder(), fs::Permissions::from_mode(0o755));
    if let Some(practice) = PRACTICE.get() {
        practice.remove();
        let _ = fs::remove_dir_all(practice_base());
    }
    let _ = fs::remove_dir_all(check_folder());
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
