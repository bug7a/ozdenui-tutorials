// Bismillah
//
// theme.rs - Tauri Starter v0.1 (OzdenUI for Tauri)
// THE LOOK OF THE WINDOW: opens the main window in the color of its page, and keeps the theme a person chose.
// WHY: the window is on the screen before its page is drawn (up to a few seconds at a cold start), and a window with no
// color of its own is white: an app with a dark page flashed at every start. So the window of tauri.conf.json has
// "create": false, and open_main_window() makes it with its theme and its color.
// WHY the choice is kept here and not in the page (localStorage): only Rust can read it before the window is made.
//
// The page asks its look with matchMedia("(prefers-color-scheme: dark)"): it follows the theme of the window. Its button
// (ui/theme.js) calls set_theme, and draws the page again when the look changed.
//
// Started Date: December 2026
// Webpage: https://bug7a.github.io/ozdenui-tauri-template/
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::window::Color;
use tauri::{AppHandle, Theme, WebviewWindow, WebviewWindowBuilder, WindowEvent};

// The colors of the page (PAGE_COLOR of ui/app.js) in its light and its dark look. Change them there and here: cargo
// test (tests/project.rs) says when the page does not have the one its window opens in.
const LIGHT_GROUND: &str = "#FFFFFF";
const DARK_GROUND: &str = "#1A1A19";
// The file of the choice, in the settings folder of the app
const CHOICE_FILE: &str = "theme";

/// What a person can choose. In the page and in the file: "system", "light", "dark"
#[derive(Clone, Copy, Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Choice {
    System,
    Light,
    Dark,
}

impl Choice {
    fn name(self) -> &'static str {
        match self {
            Choice::System => "system",
            Choice::Light => "light",
            Choice::Dark => "dark",
        }
    }

    fn from_name(name: &str) -> Option<Choice> {
        [Choice::System, Choice::Light, Choice::Dark]
            .into_iter()
            .find(|choice| choice.name() == name.trim())
    }

    /// None: the window follows the system
    fn window_theme(self) -> Option<Theme> {
        match self {
            Choice::System => None,
            Choice::Light => Some(Theme::Light),
            Choice::Dark => Some(Theme::Dark),
        }
    }

    fn from_window_theme(theme: Option<Theme>) -> Choice {
        match theme {
            None => Choice::System,
            Some(Theme::Dark) => Choice::Dark,
            Some(_) => Choice::Light,
        }
    }
}

fn ground_of(theme: Theme) -> Option<Color> {
    let ground = if theme == Theme::Dark {
        DARK_GROUND
    } else {
        LIGHT_GROUND
    };
    ground.parse().ok()
}

// (files.rs keeps the folder of the notes here too)
#[cfg(not(feature = "window-check"))]
pub(crate) fn settings_folder(app: &AppHandle) -> Result<PathBuf, String> {
    use tauri::Manager;
    app.path()
        .app_config_dir()
        .map_err(|error| error.to_string())
}

// WHY another folder: the window check must not read or change the choice of the person
#[cfg(feature = "window-check")]
fn settings_folder(_app: &AppHandle) -> Result<PathBuf, String> {
    Ok(crate::check::settings_folder())
}

/// The choice of the last run. None: nothing was chosen yet
fn kept_choice(app: &AppHandle) -> Option<Choice> {
    let file = settings_folder(app).ok()?.join(CHOICE_FILE);
    Choice::from_name(&fs::read_to_string(file).ok()?)
}

fn keep_choice(app: &AppHandle, choice: Choice) -> Result<(), String> {
    let folder = settings_folder(app)?;
    let file = folder.join(CHOICE_FILE);
    fs::create_dir_all(&folder)
        .and_then(|_| fs::write(&file, choice.name()))
        .map_err(|error| format!("{}: {error}", file.display()))
}

/// The choice of the person, else the "theme" of the window in tauri.conf.json (not written there: the system)
fn current_choice(app: &AppHandle) -> Choice {
    let of_config = app.config().app.windows.first().and_then(|it| it.theme);
    kept_choice(app).unwrap_or(Choice::from_window_theme(of_config))
}

/// Makes the first window of tauri.conf.json ("create": false there) in the color of its page
pub fn open_main_window(app: &AppHandle) -> tauri::Result<()> {
    let Some(config) = app.config().app.windows.first() else {
        return Ok(());
    };
    let theme = current_choice(app).window_theme();
    let builder = WebviewWindowBuilder::from_config(app, config)?.theme(theme);

    if let Some(ground) = theme.and_then(ground_of) {
        let window = builder.background_color(ground).build()?;
        follow_the_look(&window);
        return Ok(());
    }

    // WHY hidden first: only a window that is made knows the look of the system
    let window = builder.visible(false).build()?;
    window.set_background_color(ground_of(window.theme()?))?;
    follow_the_look(&window);
    if config.visible {
        window.show()?;
        window.set_focus()?;
    }
    Ok(())
}

/// The system changes its look while the app is open: the window keeps the color of its page, which is drawn again
fn follow_the_look(window: &WebviewWindow) {
    let painted = window.clone();
    window.on_window_event(move |event| {
        if let WindowEvent::ThemeChanged(look) = event {
            let _ = painted.set_background_color(ground_of(*look));
        }
    });
}

/// The choice, for a settings page: "system", "light" or "dark"
#[tauri::command]
pub fn get_theme(app: AppHandle) -> Choice {
    current_choice(&app)
}

/// Keeps the choice for the next start and gives the window its look now. The page draws itself again after it.
#[tauri::command]
pub fn set_theme(app: AppHandle, window: WebviewWindow, theme: Choice) -> Result<(), String> {
    keep_choice(&app, theme)?;
    window
        .set_theme(theme.window_theme())
        .and_then(|_| window.theme())
        .and_then(|look| window.set_background_color(ground_of(look)))
        .map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_choice_is_read_back_as_it_was_kept() {
        for choice in [Choice::System, Choice::Light, Choice::Dark] {
            assert_eq!(Choice::from_name(choice.name()), Some(choice));
            assert_eq!(Choice::from_window_theme(choice.window_theme()), choice);
        }
        // An empty file or a word nobody knows: the theme of tauri.conf.json is taken
        assert_eq!(Choice::from_name(""), None);
        assert_eq!(Choice::from_name("blue"), None);
    }

    #[test]
    fn the_window_has_a_color_in_both_looks() {
        assert_eq!(ground_of(Theme::Light), Some(Color(0xFF, 0xFF, 0xFF, 0xFF)));
        assert_eq!(ground_of(Theme::Dark), Some(Color(0x1A, 0x1A, 0x19, 0xFF)));
    }
}
