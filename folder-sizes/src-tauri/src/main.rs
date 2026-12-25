// Bismillah
//
// main.rs - Folder Sizes
// A desktop app that shows what fills a folder. The window shows ui/index.html; its code calls the commands of
// scan.rs (a measure in a thread that keeps the tree of the folder and sends events to the page). The folder dialog
// of the page comes from a plugin of Tauri (tauri-plugin-dialog). theme.rs opens the window in the color of the page.
// Made from the Tauri template of OzdenUI: https://bug7a.github.io/ozdenui-tauri-template/
//
// Started Date: December 2026
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

// WHY: no console window next to the app on Windows (the app that is built; a dev build: close_own_console)
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(feature = "window-check")]
mod check;
// The practice folder, where the answer is known (the tests of scan.rs and the window check measure it)
#[cfg(any(test, feature = "window-check"))]
mod practice;
mod scan;
mod theme;

/// A dev build opened by itself (a double click) gets a console window next to the app: it is closed. In a terminal
/// (cargo tauri dev, cargo run) nothing changes, the texts of println! and of a panic are read there.
#[cfg(all(windows, debug_assertions))]
fn close_own_console() {
    #[link(name = "kernel32")]
    extern "system" {
        fn GetConsoleProcessList(processes: *mut u32, length: u32) -> u32;
        fn FreeConsole() -> i32;
    }
    let mut processes = [0u32; 2];
    // SAFETY: the list has the room its length says. One process: the console was made for this program only.
    unsafe {
        if GetConsoleProcessList(processes.as_mut_ptr(), 2) == 1 {
            FreeConsole();
        }
    }
}

fn main() {
    #[cfg(all(windows, debug_assertions))]
    close_own_console();

    let builder = tauri::Builder::default()
        // A plugin of Tauri brings its own Rust code and its own JavaScript (window.__TAURI__.dialog in the page).
        // "cargo tauri add dialog" wrote this line, the line of Cargo.toml and "dialog:default" in capabilities/
        // (made narrower there: "dialog:allow-open", as the page only opens folders).
        .plugin(tauri_plugin_dialog::init())
        // The measure of now and its tree (scan.rs): a command gets it as State<scan::Scans>
        .manage(scan::Scans::default())
        // Once, when the app starts. The builder keeps only one .setup(...): what else your app does then goes in here.
        .setup(|app| {
            // The window of tauri.conf.json ("create": false there), in the color of its page from the first moment
            theme::open_main_window(app.handle())?;
            Ok(())
        })
        // The commands the page can call. A new one: write it with #[tauri::command], then add it here.
        .invoke_handler(tauri::generate_handler![
            scan::start_scan,
            scan::stop_scan,
            scan::folder_view,
            scan::scan_state,
            scan::move_to_recycle_bin,
            theme::get_theme,
            theme::set_theme
        ]);

    // cargo run --features window-check: the page is played in its real window, then the app closes (check.rs)
    #[cfg(feature = "window-check")]
    let builder = check::add_to(builder);

    builder
        .run(tauri::generate_context!())
        .expect("the app could not start");
}
