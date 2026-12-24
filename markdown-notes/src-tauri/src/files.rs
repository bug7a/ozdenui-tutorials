// Bismillah
//
// files.rs - Tauri Starter v0.1 (OzdenUI for Tauri)
// THE FIRST EXAMPLE: the page asks, Rust answers. The command that reads a folder. The page calls it in
// ui/backend.js:
//   window.__TAURI__.core.invoke("list_folder", { path: "", showHidden: false })
// (the arguments are camelCase in JavaScript and snake_case here: Tauri matches them)
//
// Started Date: November 2026
// Webpage: https://bug7a.github.io/ozdenui-tauri-template/
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{Instant, UNIX_EPOCH};
use tauri::Manager;

// WHY: the answer of a folder of 100 000 entries is about 15 MB; the page shows them in a SmartTable, which draws
// only the rows that are seen, so the limit is for the size of the answer, not for the table
const MAX_ENTRIES: usize = 100_000;

/// A file or a folder of the list. Its fields reach JavaScript in camelCase (isFolder).
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    name: String,
    path: String,
    is_folder: bool,
    size: u64,     // bytes (0 for a folder)
    modified: u64, // milliseconds since 1970, like a JavaScript Date (0: unknown)
}

/// A part of the path, for the breadcrumbs of the page: { name: "Documents", path: "/Users/me/Documents" }
#[derive(Serialize)]
pub struct Crumb {
    name: String,
    path: String,
}

/// The answer of list_folder
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Folder {
    path: String,
    parent: Option<String>, // null at the root
    crumbs: Vec<Crumb>,     // from the root to this folder
    entries: Vec<Entry>,    // the folders first, then by name; at most MAX_ENTRIES
    total: usize,           // all the entries (more than entries.len() when the list is cut)
    millis: f64,            // the time Rust took
}

/// Reads a folder. An empty path is the home folder of the user.
/// An Err reaches JavaScript as a rejected promise with its text.
// WHY async: Tauri runs it off the main thread, so a slow folder does not stop the window
#[tauri::command(async)]
pub fn list_folder(
    app: tauri::AppHandle,
    path: String,
    show_hidden: bool,
) -> Result<Folder, String> {
    let folder = if path.is_empty() {
        app.path().home_dir().map_err(|error| error.to_string())?
    } else {
        PathBuf::from(path)
    };
    read_folder(&folder, show_hidden)
}

/// The work of list_folder, without Tauri: the tests below call it (cargo test)
pub fn read_folder(folder: &Path, show_hidden: bool) -> Result<Folder, String> {
    let started = Instant::now();
    let items = fs::read_dir(folder).map_err(|error| format!("{}: {}", folder.display(), error))?;

    let mut entries: Vec<Entry> = items
        .filter_map(|item| item.ok())
        .filter(|item| show_hidden || !is_hidden(item))
        .map(|item| to_entry(&item))
        .collect();
    entries.sort_by_cached_key(|entry| (!entry.is_folder, entry.name.to_lowercase()));
    let total = entries.len();
    entries.truncate(MAX_ENTRIES);

    Ok(Folder {
        path: folder.display().to_string(),
        parent: folder.parent().map(|parent| parent.display().to_string()),
        crumbs: to_crumbs(folder),
        entries,
        total,
        millis: started.elapsed().as_secs_f64() * 1000.0,
    })
}

// A name that starts with a dot is hidden (the rule of macOS and Linux, kept on Windows for .git and the like)
fn is_hidden(item: &fs::DirEntry) -> bool {
    item.file_name().to_string_lossy().starts_with('.') || has_hidden_attribute(item)
}

// Windows marks a hidden file with an attribute (AppData, ntuser.dat in the home folder)
#[cfg(windows)]
fn has_hidden_attribute(item: &fs::DirEntry) -> bool {
    use std::os::windows::fs::MetadataExt;
    const FILE_ATTRIBUTE_HIDDEN: u32 = 0x2;
    item.metadata()
        .is_ok_and(|metadata| metadata.file_attributes() & FILE_ATTRIBUTE_HIDDEN != 0)
}

#[cfg(not(windows))]
fn has_hidden_attribute(_item: &fs::DirEntry) -> bool {
    false
}

fn to_entry(item: &fs::DirEntry) -> Entry {
    let path = item.path();
    // WHY item.metadata(): it reads the file in its folder, without the whole path again (about 10% faster).
    // It does not follow a link: a link is read again, so a link to a folder is a folder (a broken link is a file).
    let mut metadata = item.metadata().ok();
    if metadata
        .as_ref()
        .is_some_and(|meta| meta.file_type().is_symlink())
    {
        metadata = fs::metadata(&path).ok().or(metadata);
    }
    let is_folder = metadata.as_ref().is_some_and(|meta| meta.is_dir());
    let size = match &metadata {
        Some(meta) if !is_folder => meta.len(),
        _ => 0,
    };

    Entry {
        name: name_of(&path),
        path: path.display().to_string(),
        is_folder,
        size,
        modified: metadata.as_ref().map_or(0, modified_millis),
    }
}

fn modified_millis(metadata: &fs::Metadata) -> u64 {
    metadata
        .modified()
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map_or(0, |duration| duration.as_millis() as u64)
}

// The root has no name: its whole text is shown ("/", "C:\")
fn name_of(path: &Path) -> String {
    match path.file_name() {
        Some(name) => name.to_string_lossy().into_owned(),
        None => path.display().to_string(),
    }
}

fn to_crumbs(folder: &Path) -> Vec<Crumb> {
    let mut crumbs: Vec<Crumb> = folder
        .ancestors()
        .map(|ancestor| Crumb {
            name: name_of(ancestor),
            path: ancestor.display().to_string(),
        })
        .collect();
    crumbs.reverse();
    crumbs
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lists_the_folders_first_and_hides_the_dot_files() {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-test-{}", std::process::id()));
        fs::create_dir_all(folder.join("b-folder")).unwrap();
        fs::write(folder.join("a-file.txt"), "hello").unwrap();
        fs::write(folder.join(".hidden"), "").unwrap();

        let shown = read_folder(&folder, false).unwrap();
        let names: Vec<&str> = shown
            .entries
            .iter()
            .map(|entry| entry.name.as_str())
            .collect();
        assert_eq!(names, ["b-folder", "a-file.txt"]);
        assert!(shown.entries[0].is_folder);
        assert_eq!(shown.entries[1].size, 5);
        assert_eq!(read_folder(&folder, true).unwrap().total, 3);

        fs::remove_dir_all(&folder).unwrap();
    }

    #[cfg(windows)]
    #[test]
    fn a_file_with_the_hidden_attribute_of_windows_is_hidden() {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-attribute-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        fs::write(folder.join("seen.txt"), "").unwrap();
        fs::write(folder.join("unseen.txt"), "").unwrap();
        let attrib = std::process::Command::new("attrib")
            .arg("+h")
            .arg(folder.join("unseen.txt"))
            .status()
            .unwrap();
        assert!(attrib.success());

        assert_eq!(read_folder(&folder, false).unwrap().total, 1);
        assert_eq!(read_folder(&folder, true).unwrap().total, 2);

        fs::remove_dir_all(&folder).unwrap();
    }

    #[cfg(unix)]
    #[test]
    fn a_link_to_a_folder_is_a_folder_and_a_broken_link_is_a_file() {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-links-{}", std::process::id()));
        fs::create_dir_all(folder.join("real-folder")).unwrap();
        std::os::unix::fs::symlink(folder.join("real-folder"), folder.join("link")).unwrap();
        std::os::unix::fs::symlink(folder.join("missing"), folder.join("broken")).unwrap();

        let shown = read_folder(&folder, false).unwrap();
        let kinds: Vec<(&str, bool)> = shown
            .entries
            .iter()
            .map(|entry| (entry.name.as_str(), entry.is_folder))
            .collect();
        assert_eq!(
            kinds,
            [("link", true), ("real-folder", true), ("broken", false)]
        );

        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_missing_folder_is_an_error() {
        let error = read_folder(Path::new("/no/such/folder"), false)
            .err()
            .unwrap();
        assert!(error.starts_with("/no/such/folder: "));
    }

    #[test]
    fn the_crumbs_go_from_the_root_to_the_folder() {
        let crumbs = to_crumbs(Path::new("/Users/me"));
        let names: Vec<&str> = crumbs.iter().map(|crumb| crumb.name.as_str()).collect();
        assert_eq!(names, ["/", "Users", "me"]);
        assert_eq!(crumbs[1].path, "/Users");
    }
}
