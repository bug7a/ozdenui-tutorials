// Bismillah
//
// main.rs - Copy Shelf (made with the Tauri Starter of OzdenUI)
// A narrow window at the edge of the screen that keeps the things that were copied. The window shows ui/index.html;
// its code calls the commands of shelf.rs (the things on the shelf). theme.rs opens the window in the color of the
// page, and edge.rs puts it at the right edge of the screen.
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
mod edge;
mod shelf;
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
        // The things on the shelf: a command gets them as State<shelf::Shelf>
        .manage(shelf::Shelf::with_samples())
        // Once, when the app starts. The builder keeps only one .setup(...): what else your app does then goes in here.
        .setup(|app| {
            // The window of tauri.conf.json ("create": false there), in the color of its page from the first moment
            theme::open_main_window(app.handle())?;
            edge::stand_at_the_right_edge(app.handle());
            Ok(())
        })
        // The commands the page can call. A new one: write it with #[tauri::command], then add it here.
        .invoke_handler(tauri::generate_handler![
            shelf::list_clips,
            shelf::use_clip,
            shelf::set_pinned,
            shelf::remove_clip,
            shelf::restore_clip,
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
