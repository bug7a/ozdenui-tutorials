// Bismillah
//
// make-icons.rs - Tauri Starter v0.1 (OzdenUI for Tauri)
// THE ICONS OF THE APP, from one drawing: a square SVG (or a PNG of 1024 px) that goes from edge to edge.
//   cargo run --example make-icons                    app-icon.svg of src-tauri/
//   cargo run --example make-icons -- my-icon.png     another drawing
// WHY not only "cargo tauri icon my-icon.svg": it makes every file from the same picture, and the systems want two.
// macOS wants room around the square (100 px of 1024 at each side); Windows and Linux draw the picture as it is, so
// with that room the icon is a fifth smaller than the ones beside it. This tool adds the room for macOS only.
// It writes the files that tauri.conf.json names into icons/. It needs the Tauri CLI (cargo install tauri-cli).
//
// Started Date: December 2026
// Webpage: https://bug7a.github.io/ozdenui-tauri-template/
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

const DRAWING: &str = "app-icon.svg";
const MAC_ICON: &str = "icon.icns";
const OTHER_ICONS: [&str; 4] = ["icon.ico", "32x32.png", "128x128.png", "128x128@2x.png"];

fn main() {
    let project = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let drawing = std::env::args_os()
        .nth(1)
        .map_or(project.join(DRAWING), PathBuf::from);
    let work = std::env::temp_dir().join(format!("make-icons-{}", std::process::id()));

    let result = make_icons(&drawing, &project.join("icons"), &work);
    let _ = fs::remove_dir_all(&work);
    if let Err(error) = result {
        eprintln!("{error}");
        std::process::exit(1);
    }
    println!(
        "{MAC_ICON} (with the room of macOS), {} are made from {}",
        OTHER_ICONS.join(", "),
        drawing.display()
    );
}

fn make_icons(drawing: &Path, icons: &Path, work: &Path) -> Result<(), String> {
    let mac_drawing = work.join("mac.svg");
    fs::create_dir_all(work).map_err(|error| format!("{}: {error}", work.display()))?;
    fs::write(&mac_drawing, with_mac_room(drawing)?)
        .map_err(|error| format!("{}: {error}", mac_drawing.display()))?;

    let (full, mac) = (work.join("full"), work.join("mac"));
    run_tauri_icon(drawing, &full)?;
    run_tauri_icon(&mac_drawing, &mac)?;

    copy(&mac, icons, MAC_ICON)?;
    OTHER_ICONS
        .iter()
        .try_for_each(|name| copy(&full, icons, name))
}

/// The drawing in the 824 px square of the macOS grid (1024 px), as an SVG
fn with_mac_room(drawing: &Path) -> Result<String, String> {
    let is_svg = drawing.extension().is_some_and(|it| it == "svg");
    let kind = if is_svg { "image/svg+xml" } else { "image/png" };
    let bytes = fs::read(drawing).map_err(|error| format!("{}: {error}", drawing.display()))?;
    // WHY every byte as %XX: no crate for base64, and a PNG and the quotes of an SVG both go through
    let data: String = bytes.iter().map(|byte| format!("%{byte:02X}")).collect();
    Ok(format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<image x="100" y="100" width="824" height="824" href="data:{kind},{data}"/>
</svg>"#
    ))
}

fn run_tauri_icon(drawing: &Path, output: &Path) -> Result<(), String> {
    let answer = Command::new("cargo")
        .args(["tauri", "icon"])
        .arg(drawing)
        .arg("--output")
        .arg(output)
        // WHY output(): it prints a line for each of its 52 files; they are shown only with an error
        .output()
        .map_err(|error| format!("cargo did not start: {error}"))?;
    if answer.status.success() {
        return Ok(());
    }
    Err(format!(
        "\"cargo tauri icon\" could not read {} (a square SVG, or a square PNG of 1024 px; the Tauri CLI: \
         cargo install tauri-cli)\n{}",
        drawing.display(),
        String::from_utf8_lossy(&answer.stderr)
    ))
}

fn copy(from: &Path, to: &Path, name: &str) -> Result<(), String> {
    fs::copy(from.join(name), to.join(name))
        .map(|_| ())
        .map_err(|error| format!("{}: {error}", to.join(name).display()))
}
