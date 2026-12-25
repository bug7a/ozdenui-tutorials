// Bismillah
//
// main.rs - Tauri Starter v0.1 (OzdenUI for Tauri)
// Notes: Markdown files in one folder. The window shows ui/index.html; its code calls the commands of this program:
// files.rs (the folder of the notes, chosen in the dialog of tauri-plugin-dialog, and its .md files) and theme.rs
// (the light and the dark look; it opens the window in the color of the page).
//
// Started Date: November 2026
// Webpage: https://bug7a.github.io/ozdenui-tauri-template/
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

// WHY: no console window next to the app on Windows (the app that is built; a dev build: close_own_console)
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(feature = "window-check")]
mod check;
mod closing;
mod files;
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
        // The folder dialog of the system. WHY only Rust opens it (files.rs): capabilities/ gives the page no
        // permission of the plugin, so the page can not choose a folder, only ask for the dialog that a person answers.
        .plugin(tauri_plugin_dialog::init())
        // A window with notes that are not saved asks before it closes (closing.rs)
        .manage(closing::Unsaved::default())
        .on_window_event(closing::on_window_event)
        // Once, when the app starts. The builder keeps only one .setup(...): what else your app does then goes in here.
        .setup(|app| {
            // The window of tauri.conf.json ("create": false there), in the color of its page from the first moment
            theme::open_main_window(app.handle())?;
            Ok(())
        })
        // The commands the page can call. A new one: write it with #[tauri::command], then add it here.
        .invoke_handler(tauri::generate_handler![
            files::list_notes,
            files::choose_notes_folder,
            files::read_note,
            files::save_note,
            files::create_note,
            closing::set_unsaved,
            closing::close_window,
            theme::get_theme,
            theme::set_theme
        ]);

    // WHY on macOS only: its menu has a Quit (Cmd + Q) that must ask too; Windows and Linux have no menu here
    #[cfg(target_os = "macos")]
    let builder = builder
        .menu(closing::menu)
        .on_menu_event(closing::on_menu_event);

    // cargo run --features window-check: the page is played in its real window, then the app closes (check.rs)
    #[cfg(feature = "window-check")]
    let builder = check::add_to(builder);

    builder
        .run(tauri::generate_context!())
        .expect("the app could not start");
}
