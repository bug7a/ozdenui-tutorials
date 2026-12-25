// Bismillah
//
// check.rs - Small Copies (from the Tauri template of OzdenUI)
// THE WINDOW CHECK: cargo run --features window-check (in src-tauri/). The app opens its real window, the script
// checks/window-check.js plays the page in it (it makes copies of a folder of photos made for the check, makes them
// again, stops a job, drops a folder that is not there), every step is printed as PASS or FAIL and the app closes:
// exit code 0 when nothing failed. At the end Rust compares the photos of the check folder with what they were:
// the app must never change, add or remove a file there.
// WHY: the page in a browser shows sample data; only the real window tells that the page and Rust understand each
// other, on every system. This file is not in the app that is built: the feature is off by default.
//
// Started Date: December 2026
// Webpage: https://bug7a.github.io/ozdenui-tauri-template/

use image::{Rgb, RgbImage, Rgba, RgbaImage};
use serde::Deserialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::OnceLock;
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
// The photos of the folder that is stopped: enough that a stop comes before the last one
const MANY_PHOTOS: u32 = 24;
// WHY: a page that never answers (an error in its code) must not keep the window open
const TIME_LIMIT: Duration = Duration::from_secs(120);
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

/// The files of the user's folders of the check, with their bytes, when they were made
static ORIGINALS: OnceLock<Vec<(PathBuf, Vec<u8>)>> = OnceLock::new();

/// What the script sends with its "check-done" event
#[derive(Deserialize)]
struct Report {
    lines: Vec<String>, // "PASS the copies are made", "FAIL ..."
    failed: usize,
}

/// Adds the check to the app of main.rs: the script runs when the page is loaded, its report ends the app.
// WHY a plugin, not .setup() and .on_page_load() of the builder: the builder keeps only one of each, so a .setup() of
// main.rs would not run under the check. A plugin has its own, and its script runs in the page before the scripts of
// the page, at every load.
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
            make_check_folder();
            // WHY serde_json: a path of Windows has backslashes; as JSON it is a correct JavaScript text
            let facts = serde_json::json!({
                "folder": holiday_folder().display().to_string(),
                "manyFolder": many_folder().display().to_string(),
                "manyPhotos": MANY_PHOTOS,
                "tagName": TAG_NAME,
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
    std::env::temp_dir().join(format!("small-copies-check-{}", std::process::id()))
}

fn holiday_folder() -> PathBuf {
    check_folder().join("Holiday")
}

fn many_folder() -> PathBuf {
    check_folder().join("Many")
}

/// The settings of the app in the check (theme.rs), empty at its start
pub fn settings_folder() -> PathBuf {
    std::env::temp_dir().join(format!(
        "small-copies-check-{}-settings",
        std::process::id()
    ))
}

/// A photo with some detail, so that its copy is smaller than it
fn photo(width: u32, height: u32) -> RgbImage {
    RgbImage::from_fn(width, height, |x, y| {
        Rgb([
            (x * 7 % 256) as u8,
            (y * 5 % 256) as u8,
            ((x ^ y) % 256) as u8,
        ])
    })
}

/// Holiday: big.jpg (3200 x 2400), logo.png (with transparency), small.jpg (640 x 480), notes.txt, Day 2/inside.jpg,
/// and a folder whose name is an HTML tag. Many: MANY_PHOTOS photos for the stop.
/// WHY once: the page is loaded twice (the theme), and the second load must find the same folder
fn make_check_folder() {
    ORIGINALS.get_or_init(|| {
        let holiday = holiday_folder();
        fs::create_dir_all(holiday.join("Day 2")).unwrap();
        photo(3200, 2400).save(holiday.join("big.jpg")).unwrap();
        let logo = RgbaImage::from_fn(2000, 1000, |x, _| {
            Rgba([30, 90, 200, if x < 1000 { 0 } else { 255 }])
        });
        logo.save(holiday.join("logo.png")).unwrap();
        photo(640, 480).save(holiday.join("small.jpg")).unwrap();
        fs::write(holiday.join("notes.txt"), "not a photo").unwrap();
        photo(2400, 1800)
            .save(holiday.join("Day 2").join("inside.jpg"))
            .unwrap();
        if !TAG_NAME.is_empty() {
            fs::create_dir_all(holiday.join(TAG_NAME)).unwrap();
            photo(400, 300)
                .save(holiday.join(TAG_NAME).join("tag.jpg"))
                .unwrap();
        }
        let many = many_folder();
        fs::create_dir_all(&many).unwrap();
        for number in 0..MANY_PHOTOS {
            photo(3000, 2000)
                .save(many.join(format!("photo {number:02}.jpg")))
                .unwrap();
        }
        let mut originals = Vec::new();
        files_of(&holiday, &mut originals);
        files_of(&many, &mut originals);
        originals
    });
}

/// Every file of a folder and of the folders in it, with its bytes, in the order of the names
fn files_of(folder: &Path, files: &mut Vec<(PathBuf, Vec<u8>)>) {
    let mut items: Vec<_> = fs::read_dir(folder)
        .unwrap()
        .flatten()
        .map(|item| item.path())
        .collect();
    items.sort();
    for path in items {
        if path.is_dir() {
            files_of(&path, files);
        } else {
            let bytes = fs::read(&path).unwrap();
            files.push((path, bytes));
        }
    }
}

/// The folders of the user are as they were made: no file changed, added or removed
fn originals_are_untouched() -> Result<usize, String> {
    let originals = ORIGINALS.get().ok_or("the check folder was not made")?;
    let mut now = Vec::new();
    files_of(&holiday_folder(), &mut now);
    files_of(&many_folder(), &mut now);
    if now.len() != originals.len() {
        return Err(format!(
            "{} files were made, now there are {}",
            originals.len(),
            now.len()
        ));
    }
    for ((path, bytes), (path_now, bytes_now)) in originals.iter().zip(&now) {
        if path != path_now || bytes != bytes_now {
            return Err(format!("{} changed", path.display()));
        }
    }
    Ok(originals.len())
}

fn remove_check_folder() {
    let _ = fs::remove_dir_all(check_folder());
    let _ = fs::remove_dir_all(settings_folder());
}

fn end_check(app: &tauri::AppHandle, payload: &str) {
    let untouched = originals_are_untouched();
    remove_check_folder();

    let Ok(mut report) = serde_json::from_str::<Report>(payload) else {
        println!("FAIL the report of the page could not be read: {payload}");
        app.exit(1);
        return;
    };
    match untouched {
        Ok(count) => report.lines.push(format!("PASS the {count} files of the user's folders are as they were (none changed, added or removed)")),
        Err(error) => {
            report.lines.push(format!("FAIL a file of the user's folders: {error}"));
            report.failed += 1;
        }
    }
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
