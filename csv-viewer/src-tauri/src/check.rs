// check.rs - Long Table (from the Tauri Starter of OzdenUI)
// THE WINDOW CHECK: cargo run --features window-check (in src-tauri/). The app opens its real window, the script
// checks/window-check.js plays the page in it, every step is printed as PASS or FAIL and the app closes: exit code 0
// when nothing failed. It opens:
//   - a CSV file made for the check: quoted cells with commas, quotes and line breaks, a cell that is an HTML tag,
//     CHECK_ROWS rows (more than one block of the page and many offsets of table.rs)
//   - the rides of examples/make-rides.rs in the temp folder, when they are there (five million rows)
// and at the end tells whether the files are the same as before: Long Table must never change a file.
// WHY: the page in a browser shows sample data; only the real window tells that the page and Rust understand each
// other, on every system. This file is not in the app that is built: the feature is off by default.
//
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

use serde::Deserialize;
use std::fs;
use std::path::PathBuf;
use std::sync::OnceLock;
use std::time::{Duration, SystemTime};
use tauri::webview::PageLoadEvent;
use tauri::Listener;

const SCRIPT: &str = include_str!("../../checks/window-check.js");
const CHECK_ROWS: u64 = 70_000;
// A cell of the check file: a page that writes a cell as HTML would make a picture of it
const TAG_TEXT: &str = "<img src=x onerror=window.CHECK_TAG_RAN=1>";
// WHY: a page that never answers (an error in its code) must not keep the window open. The count of five million
// rows in a debug build takes some seconds.
const TIME_LIMIT: Duration = Duration::from_secs(150);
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
    lines: Vec<String>, // "PASS the first rows are shown", "FAIL ..."
    failed: usize,
}

/// The files of the check, as they were before the app opened them
struct Before {
    check_file: Vec<u8>,
    rides: Option<(u64, Option<SystemTime>)>,
}

static BEFORE: OnceLock<Before> = OnceLock::new();

/// Adds the check to the app of main.rs: the script runs when the page is loaded, its report ends the app.
// WHY a plugin, not .setup() and .on_page_load() of the builder: the builder keeps only one of each, so a .setup() of
// main.rs (a menu, a tray, a state) would not run under the check. A plugin has its own, and its script runs in the
// page before the scripts of the page, at every load.
pub fn add_to(builder: tauri::Builder<tauri::Wry>) -> tauri::Builder<tauri::Wry> {
    let check = tauri::plugin::Builder::<tauri::Wry>::new("window-check")
        .js_init_script(PAGE_ERRORS_SCRIPT)
        .setup(|app, _api| {
            let check_file = make_check_file();
            let _ = BEFORE.set(Before {
                check_file: fs::read(check_file).unwrap(),
                rides: rides_state(),
            });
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
            let rides = rides_path();
            // WHY serde_json: a path of Windows has backslashes; as JSON it is a correct JavaScript text
            let facts = serde_json::json!({
                "folder": check_folder().display().to_string(),
                "file": check_file_path().display().to_string(),
                "rows": CHECK_ROWS,
                "tagText": TAG_TEXT,
                "odd": check_folder().join("odd.csv").display().to_string(),
                "six": check_folder().join("six.csv").display().to_string(),
                "old": check_folder().join("old.csv").display().to_string(),
                "rides": if rides.is_file() { Some(rides.display().to_string()) } else { None },
            });
            // WHY if: the script runs once in a page. The last step chooses another theme, the page is loaded again
            // (ui/theme.js), and the script goes on there
            let script = format!("if (!window.CHECK) {{\nwindow.CHECK = {facts};\n{SCRIPT}\n}}");
            let _ = webview.eval(&script);
        })
        .build();

    builder.plugin(check)
}

fn check_folder() -> PathBuf {
    std::env::temp_dir().join(format!("long-table-check-{}", std::process::id()))
}

fn check_file_path() -> PathBuf {
    check_folder().join("check.csv")
}

/// The rides of examples/make-rides.rs
fn rides_path() -> PathBuf {
    std::env::temp_dir().join("long-table").join("rides.csv")
}

fn rides_state() -> Option<(u64, Option<SystemTime>)> {
    let meta = fs::metadata(rides_path()).ok()?;
    Some((meta.len(), meta.modified().ok()))
}

/// The settings of the app in the check (theme.rs), empty at its start
pub fn settings_folder() -> PathBuf {
    std::env::temp_dir().join(format!("long-table-check-{}-settings", std::process::id()))
}

/// Row n (0, 1, ...): n+1;"name, n";"a ""quoted"" word";<the tag> and, every 1000 rows, a cell of two lines.
/// The header: n;name;words;tag (semicolons, as a spreadsheet of Europe writes them), a byte order mark, \r\n.
/// The files people make:
/// odd.csv: 5,000 rides; row 1,000 has a quote inside its note (26"), row 3,000 a quote that never closes, row 4,000
///          a cell less. six.csv: six rides (its count ends before the page has its answer). old.csv: Windows-1252.
fn make_files_of_people() {
    let mut odd = String::from("ride,note,bicycle\r\n");
    for row in 1..=5000 {
        match row {
            1000 => odd.push_str("1000,New tyre 26\" wide,0417\r\n"),
            3000 => odd.push_str("3000,\"Never closed,0417\r\n"),
            4000 => odd.push_str("4000,0417\r\n"),
            _ => odd.push_str(&format!("{row},\"note, {row}\",0417\r\n")),
        }
    }
    fs::write(check_folder().join("odd.csv"), odd).unwrap();
    let six: String = (1..=6).map(|row| format!("{row},ride {row}\r\n")).collect();
    fs::write(
        check_folder().join("six.csv"),
        format!("ride,note\r\n{six}"),
    )
    .unwrap();
    fs::write(
        check_folder().join("old.csv"),
        b"name;price\r\nCaf\xE9;3\r\n",
    )
    .unwrap();
}

fn make_check_file() -> PathBuf {
    let mut text = String::from("\u{FEFF}n;name;words;tag\r\n");
    for row in 0..CHECK_ROWS {
        let words = if row % 1000 == 999 {
            "two\nlines".to_string()
        } else {
            "a \"\"quoted\"\" word".to_string()
        };
        text.push_str(&format!(
            "{};\"name, {row}\";\"{words}\";{TAG_TEXT}\r\n",
            row + 1
        ));
    }
    let path = check_file_path();
    fs::create_dir_all(check_folder()).unwrap();
    fs::write(&path, text).unwrap();
    make_files_of_people();
    path
}

fn remove_check_folder() {
    let _ = fs::remove_dir_all(check_folder());
    let _ = fs::remove_dir_all(settings_folder());
}

/// Long Table must never change a file: the bytes of the check file and the size and time of the rides are the same
fn files_are_not_changed() -> (bool, String) {
    let Some(before) = BEFORE.get() else {
        return (false, "the files of the check were not made".to_string());
    };
    let is_same = fs::read(check_file_path()).ok().as_ref() == Some(&before.check_file);
    let are_rides_same = before.rides.is_none() || rides_state() == before.rides;
    let rides_text = if before.rides.is_some() {
        " and of the rides"
    } else {
        ""
    };
    (
        is_same && are_rides_same,
        format!(
            "the files are not changed (the bytes of check.csv, the size and the time{rides_text})"
        ),
    )
}

fn end_check(app: &tauri::AppHandle, payload: &str) {
    let (is_same, same_text) = files_are_not_changed();
    remove_check_folder();

    let Ok(report) = serde_json::from_str::<Report>(payload) else {
        println!("FAIL the report of the page could not be read: {payload}");
        app.exit(1);
        return;
    };
    for line in &report.lines {
        println!("{line}");
    }
    println!("{} {same_text}", if is_same { "PASS" } else { "FAIL" });
    let failed = report.failed + usize::from(!is_same);
    if failed == 0 {
        println!("WINDOW CHECK: ALL PASS");
    } else {
        println!("WINDOW CHECK: {failed} FAILED");
    }
    app.exit(if failed == 0 { 0 } else { 1 });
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
