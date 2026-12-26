// Bismillah
//
// shell.rs - Copy Shelf
// HOW THE SHELF COMES AND GOES:
// - Ctrl + Shift + V, from any program, brings it (in front, the search ready to type); the same keys put it away.
//   Escape and a click on a thing put it away too (ui/app.js calls hide_window): the thing is ready to paste at once.
// - Closing the window only hides it. The icon beside the clock (the tray) shows it, pauses it and quits the app.
// The pause is one state for the page and the menu of the icon: set_paused() tells both (the event "status-changed").

use crate::shelf::{Shelf, Status};
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, State, WebviewWindow, WindowEvent, Wry};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

const WINDOW: &str = "main";
pub const SHOWN_EVENT: &str = "shelf-shown";
pub const STATUS_EVENT: &str = "status-changed";
const SHOW_ITEM: &str = "show";
const PAUSE_ITEM: &str = "pause";
const QUIT_ITEM: &str = "quit";

/// The check mark of "Pause" in the menu of the icon
struct PauseItem(CheckMenuItem<Wry>);

/// The shortcut, the icon and the close of the window. What fails is said, and the app goes on without it.
pub fn start(app: &AppHandle) {
    if let Err(error) = add_shortcut(app) {
        eprintln!("Ctrl + Shift + V could not be taken (another program may have it): {error}");
    }
    match add_tray_icon(app) {
        Ok(()) => hide_on_close(app),
        // WHY: without the icon, a hidden window could not come back from the menu; closing it quits
        Err(error) => eprintln!("The icon beside the clock could not be made: {error}"),
    }
}

fn add_shortcut(app: &AppHandle) -> Result<(), String> {
    let keys = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyV);
    app.plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_handler(move |app, pressed, event| {
                if pressed == &keys && event.state() == ShortcutState::Pressed {
                    toggle(app);
                }
            })
            .build(),
    )
    .map_err(|error| error.to_string())?;
    app.global_shortcut()
        .register(keys)
        .map_err(|error| error.to_string())
}

fn add_tray_icon(app: &AppHandle) -> tauri::Result<()> {
    let show_item = MenuItem::with_id(
        app,
        SHOW_ITEM,
        "Show the shelf (Ctrl+Shift+V)",
        true,
        None::<&str>,
    )?;
    let pause_item = CheckMenuItem::with_id(app, PAUSE_ITEM, "Pause", true, false, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, QUIT_ITEM, "Quit Copy Shelf", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&show_item, &pause_item, &separator, &quit_item])?;
    app.manage(PauseItem(pause_item));

    let mut icon = TrayIconBuilder::with_id(WINDOW)
        .tooltip("Copy Shelf")
        .menu(&menu)
        // WHY: a left click shows the shelf, the right click opens the menu (as the icons beside the clock do)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            SHOW_ITEM => show(app),
            PAUSE_ITEM => toggle_pause(app),
            QUIT_ITEM => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show(tray.app_handle());
            }
        });
    if let Some(picture) = app.default_window_icon() {
        icon = icon.icon(picture.clone());
    }
    icon.build(app)?;
    Ok(())
}

fn hide_on_close(app: &AppHandle) {
    let Some(window) = app.get_webview_window(WINDOW) else {
        return;
    };
    let hidden = window.clone();
    window.on_window_event(move |event| {
        if let WindowEvent::CloseRequested { api, .. } = event {
            api.prevent_close();
            let _ = hidden.hide();
        }
    });
}

/// Ctrl + Shift + V: the shelf in front, or away when it is in front already
fn toggle(app: &AppHandle) {
    let Some(window) = app.get_webview_window(WINDOW) else {
        return;
    };
    let is_in_front = window.is_visible().unwrap_or(false) && window.is_focused().unwrap_or(false);
    if is_in_front {
        let _ = window.hide();
        return;
    }
    show(app);
}

fn show(app: &AppHandle) {
    let Some(window) = app.get_webview_window(WINDOW) else {
        return;
    };
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
    // The page puts the keys into the search
    let _ = app.emit(SHOWN_EVENT, ());
}

fn toggle_pause(app: &AppHandle) {
    let shelf = app.state::<Shelf>();
    let paused = shelf.status().map(|status| status.paused).unwrap_or(false);
    if let Ok(status) = shelf.set_paused(!paused) {
        tell_the_pause(app, &status);
    }
}

/// The page and the menu of the icon show the same pause
fn tell_the_pause(app: &AppHandle, status: &Status) {
    if let Some(item) = app.try_state::<PauseItem>() {
        let _ = item.0.set_checked(status.paused);
    }
    let _ = app.emit(STATUS_EVENT, status);
}

/// Escape, or a thing that was used: the shelf goes away, and the program under it has the keys again
#[tauri::command]
pub fn hide_window(window: WebviewWindow) -> Result<(), String> {
    window.hide().map_err(|error| error.to_string())
}

/// The pause button of the page (the menu of the icon: toggle_pause)
#[tauri::command]
pub fn set_paused(app: AppHandle, shelf: State<Shelf>, paused: bool) -> Result<Status, String> {
    let status = shelf.set_paused(paused)?;
    tell_the_pause(&app, &status);
    Ok(status)
}
