// main.rs - Long Table (made with OzdenUI for Tauri)
// A desktop app that opens very large CSV files: the first rows at once, any row with a scroll, and the file is never
// changed. The window shows ui/index.html; table.rs opens, counts and reads the file; the file dialog of the page comes
// from a plugin of Tauri (tauri-plugin-dialog). theme.rs opens the window in the color of the page.
//
// Made from the Tauri Starter of OzdenUI: https://bug7a.github.io/ozdenui-tauri-template/
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

// WHY: no console window next to the app on Windows (the app that is built; a dev build: close_own_console)
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(feature = "window-check")]
mod check;
mod csv;
mod find;
mod table;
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
        // The file dialog of the "Open..." button (window.__TAURI__.dialog in the page). capabilities/default.json
        // allows only its "open" dialog.
        .plugin(tauri_plugin_dialog::init())
        // The open file: a command gets it as State<table::Tables>
        .manage(table::Tables::default())
        // Once, when the app starts. The builder keeps only one .setup(...): what else your app does then goes in here.
        .setup(|app| {
            // The window of tauri.conf.json ("create": false there), in the color of its page from the first moment
            theme::open_main_window(app.handle())?;
            Ok(())
        })
        // The commands the page can call. A new one: write it with #[tauri::command], then add it here.
        .invoke_handler(tauri::generate_handler![
            table::open_file,
            table::read_rows,
            find::find_rows,
            find::read_found,
            find::stop_find,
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
