// Bismillah
//
// main.rs - Small Copies
// A desktop app: photos dropped on its window get small copies in a new folder beside them, for an email, a web page
// or a big screen. The window shows ui/index.html; copies.rs makes the copies in threads and tells the page about every
// photo with events. The dialogs to choose photos come from tauri-plugin-dialog, "Show in Finder" from
// tauri-plugin-opener (called in Rust only). theme.rs opens the window in the color of the page.
//
// Made with the Tauri template of OzdenUI: https://bug7a.github.io/ozdenui-tauri-template/
// Started Date: December 2026

// WHY: no console window next to the app on Windows (the app that is built; a dev build: close_own_console)
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(feature = "window-check")]
mod check;
mod copies;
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
        // "Show in Finder": called by copies::show_folder only, so the page has no permission of it (capabilities/)
        .plugin(tauri_plugin_opener::init())
        // The dialogs "Choose photos..." and "Choose a folder..." (window.__TAURI__.dialog in the page):
        // "dialog:allow-open" in capabilities/, the only dialog the page opens
        .plugin(tauri_plugin_dialog::init())
        // The running job and the folders it made: a command gets it as State<copies::Copies>
        .manage(copies::Copies::default())
        // Once, when the app starts. The builder keeps only one .setup(...): what else your app does then goes in here.
        .setup(|app| {
            // The window of tauri.conf.json ("create": false there), in the color of its page from the first moment
            theme::open_main_window(app.handle())?;
            Ok(())
        })
        // The commands the page can call. A new one: write it with #[tauri::command], then add it here.
        .invoke_handler(tauri::generate_handler![
            copies::make_copies,
            copies::stop_copies,
            copies::show_folder,
            copies::compare_picture,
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
