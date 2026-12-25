// Bismillah
//
// closing.rs - Notes
// THE APP NEVER THROWS WORDS AWAY WITHOUT ASKING: a window with notes that are not saved does not close at once.
// The page tells Rust whether it has such notes (set_unsaved). Then a close of the window (its close button, Alt + F4,
// Cmd + W) and Quit (Cmd + Q, the menu of the app on macOS) are stopped, and the page gets the event "close-asked":
// it asks the person (Save all, Don't save, Cancel) and closes the window itself (close_window) when the answer is so.
// WHY a Quit item of the app on macOS: the Quit of the system ends the app without a close request of the window
// (tao does not answer applicationShouldTerminate:), so nothing could stop it. The Dock menu and logging out still
// go that way.
//
// Started Date: December 2026

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Emitter, Manager, Window, WindowEvent};

pub const ASK_EVENT: &str = "close-asked";
// WHY the menu is compiled on every system and used only on macOS (main.rs): the builds and the checks of this
// project run on Windows too, and they type-check it there
#[cfg_attr(not(target_os = "macos"), allow(dead_code))]
const QUIT_ID: &str = "quit";

/// Does the page have notes that are not saved? (given to .manage() in main.rs)
#[derive(Default)]
pub struct Unsaved(AtomicBool);

fn has_unsaved(app: &AppHandle) -> bool {
    app.state::<Unsaved>().0.load(Ordering::SeqCst)
}

/// The page: true when a note is changed and not saved, false when all are saved (or thrown away by the person)
#[tauri::command]
pub fn set_unsaved(app: AppHandle, has_unsaved: bool) {
    app.state::<Unsaved>()
        .0
        .store(has_unsaved, Ordering::SeqCst);
}

/// The page closes the window after the person answered (Save all, Don't save). The last window: the app ends.
#[tauri::command]
pub fn close_window(app: AppHandle, window: Window) -> Result<(), String> {
    set_unsaved(app, false);
    window.close().map_err(|error| error.to_string())
}

/// The close of a window: stopped while notes are not saved, and the page asks
pub fn on_window_event(window: &Window, event: &WindowEvent) {
    let WindowEvent::CloseRequested { api, .. } = event else {
        return;
    };
    if !has_unsaved(window.app_handle()) {
        return;
    }
    api.prevent_close();
    let _ = window.emit(ASK_EVENT, ());
}

/// Quit: the same question when notes are not saved, else the app ends
#[cfg_attr(not(target_os = "macos"), allow(dead_code))]
fn quit(app: &AppHandle) {
    if has_unsaved(app) {
        let _ = app.emit(ASK_EVENT, ());
        return;
    }
    app.exit(0);
}

/// The menu of macOS: the one of the system, with the Quit of the app (Cmd + Q). Edit gives the text its keys
/// (Cmd + C, Cmd + V, Cmd + Z).
#[cfg_attr(not(target_os = "macos"), allow(dead_code))]
pub fn menu(app: &AppHandle) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    use tauri::menu::{MenuBuilder, MenuItemBuilder, SubmenuBuilder};
    let quit_item = MenuItemBuilder::with_id(QUIT_ID, "Quit Notes")
        .accelerator("CmdOrCtrl+Q")
        .build(app)?;
    let app_menu = SubmenuBuilder::new(app, "Notes")
        .about(None)
        .separator()
        .services()
        .separator()
        .hide()
        .hide_others()
        .show_all()
        .separator()
        .item(&quit_item)
        .build()?;
    let edit_menu = SubmenuBuilder::new(app, "Edit")
        .undo()
        .redo()
        .separator()
        .cut()
        .copy()
        .paste()
        .select_all()
        .build()?;
    let window_menu = SubmenuBuilder::new(app, "Window")
        .minimize()
        .maximize()
        .fullscreen()
        .separator()
        .close_window()
        .build()?;
    MenuBuilder::new(app)
        .items(&[&app_menu, &edit_menu, &window_menu])
        .build()
}

#[cfg_attr(not(target_os = "macos"), allow(dead_code))]
pub fn on_menu_event(app: &AppHandle, event: tauri::menu::MenuEvent) {
    if event.id().0 == QUIT_ID {
        quit(app);
    }
}
