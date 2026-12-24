// Bismillah
//
// check.rs - Notes
// THE WINDOW CHECK: cargo run --features window-check (in src-tauri/). The app opens its real window, the script
// checks/window-check.js plays the page in it (the notes of a folder made for the check), every step is printed as
// PASS or FAIL and the app closes: exit code 0 when nothing failed.
// WHY: the page in a browser shows sample data; only the real window tells that the page and Rust understand each
// other, on every system. This file is not in the app that is built: the feature is off by default.
//
// Started Date: November 2026

use serde::Deserialize;
use std::fs;
use std::path::PathBuf;
use std::time::Duration;
use tauri::webview::PageLoadEvent;
use tauri::Listener;

const SCRIPT: &str = include_str!("../../checks/window-check.js");
// A note with this name is in the check folder: a page that writes a name as HTML would make a picture of it.
// WHY not on Windows: a name can not hold < or > there
#[cfg(not(windows))]
const TAG_NAME: &str = "<img src=x onerror=window.CHECK_TAG_RAN=1>.md";
#[cfg(windows)]
const TAG_NAME: &str = "";
// The note that is longer than the part the list gets of it (files.rs: HEAD_BYTES)
const LONG_NOTE_REPEAT: usize = 3000;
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
    lines: Vec<String>, // "PASS the notes are listed", "FAIL ..."
    failed: usize,
}

/// Adds the check to the app of main.rs: the script runs when the page is loaded, its report ends the app.
// WHY a plugin, not .setup() and .on_page_load() of the builder: the builder keeps only one of each, so a .setup() of
// main.rs (a menu, a tray, a state) would not run under the check. A plugin has its own, and its script runs in the
// page before the scripts of the page, at every load.
pub fn add_to(builder: tauri::Builder<tauri::Wry>) -> tauri::Builder<tauri::Wry> {
    // WHY before the window: the page asks for the notes of the kept folder as it starts
    make_check_folder();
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
            // WHY serde_json: a path of Windows has backslashes; as JSON it is a correct JavaScript text
            let facts = serde_json::json!({
                "folderName": check_folder().file_name().unwrap().to_string_lossy(),
                "tagName": TAG_NAME,
                "outsideName": outside_note().file_name().unwrap().to_string_lossy(),
                "hasLink": cfg!(unix),
                "longRepeat": LONG_NOTE_REPEAT,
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
    std::env::temp_dir().join(format!("notes-check-{}", std::process::id()))
}

/// A note next to the check folder: the page must not be able to read it
fn outside_note() -> PathBuf {
    std::env::temp_dir().join(format!("notes-check-{}-outside.md", std::process::id()))
}

/// The settings of the app in the check (theme.rs, files.rs), with the check folder as the kept folder of the notes
pub fn settings_folder() -> PathBuf {
    std::env::temp_dir().join(format!("notes-check-{}-settings", std::process::id()))
}

/// The notes: three of them (and the tag note), and the files that are not notes
fn make_check_folder() {
    let folder = check_folder();
    fs::create_dir_all(folder.join("inside")).unwrap();
    fs::write(folder.join("b-note.md"), "# B note\n\nThe text of B.").unwrap();
    fs::write(folder.join("a-note.MD"), "# A note\n\nThe text of A.").unwrap();
    let long_text = format!("# Long note\n\n{}", "€".repeat(LONG_NOTE_REPEAT));
    fs::write(folder.join("long.md"), long_text).unwrap();
    fs::write(folder.join("other.txt"), "not a note").unwrap();
    fs::write(folder.join(".hidden.md"), "# Hidden").unwrap();
    fs::write(folder.join("inside").join("deep.md"), "# Deep").unwrap();
    fs::write(outside_note(), "# Outside").unwrap();
    #[cfg(unix)]
    std::os::unix::fs::symlink(outside_note(), folder.join("link.md")).unwrap();
    if !TAG_NAME.is_empty() {
        fs::write(folder.join(TAG_NAME), "A note with a tag in its name.").unwrap();
    }

    let settings = settings_folder();
    fs::create_dir_all(&settings).unwrap();
    let kept = folder.to_string_lossy().into_owned();
    fs::write(settings.join(crate::files::FOLDER_FILE), kept).unwrap();
}

fn remove_check_folder() {
    let _ = fs::remove_dir_all(check_folder());
    let _ = fs::remove_file(outside_note());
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
