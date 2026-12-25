// Bismillah
//
// practice.rs - Folder Sizes
// THE PRACTICE FOLDER: a folder made for a test, where the answer is known before the app measures it. Every file is
// written here, and its size is added to the answer of its folder and of every folder above it, while it is made.
// So the answer does not come from the code of the measure (scan.rs): the test of scan.rs and the window check
// (check.rs) measure the folder and put the two answers side by side.
//
// THE RULES OF THE ANSWER (the same as the app promises):
// - bytes: the room on the disk. Windows: the length of a file (written here, so known). macOS and Linux: its blocks
//   (the system tells them for the one file that was just written, also for a sparse file).
// - files: the files with data. A link is not a file of data: it counts with its own room (a few bytes, or 0), and the
//   folder or the file it points to is not counted.
// - a file with two names (a hard link) is counted once.
// - skipped: the folders that could not be read (their content is not known, so not counted).
//
// What a system can not make (a name that is not Unicode on macOS, a link to a file on Windows without the right) is
// said in `notes`, and is not in the answer.
//
// Started Date: December 2026
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

use serde::Serialize;
use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

pub const BIG_FILE: u64 = 10_000_000;
pub const SPARSE_FILE: u64 = 50_000_000; // a length with (on macOS and Linux) almost no room on the disk
pub const MANY_FILES: u64 = 1500; // more than the 1000 rows that a view sends
pub const DEEP_LEVELS: usize = 40; // a path longer than 260 characters (the old limit of Windows)
pub const OUTSIDE_FILE: u64 = 5_000_000; // outside the practice folder: a link points to it, it is never counted

#[derive(Clone, Copy, Default, Debug, PartialEq, Serialize)]
pub struct Totals {
    pub bytes: u64,
    pub files: u64,
    pub skipped: u64,
}

/// An entry of the answer: a folder (and its totals) or a file of the practice folder itself
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Answer {
    pub is_folder: bool,
    pub totals: Totals,
}

pub struct Practice {
    pub root: PathBuf,
    outside: PathBuf,
    locked: Option<PathBuf>,
    /// "" is the practice folder; "deep/level-01" a folder in it; "big.bin" a file of the practice folder itself
    pub answers: BTreeMap<String, Answer>,
    pub notes: Vec<String>,
}

impl Practice {
    /// The answer of an entry of the practice folder itself (its children), by name
    pub fn children(&self) -> Vec<(String, Answer)> {
        self.answers
            .iter()
            .filter(|(path, _)| !path.is_empty() && !path.contains('/'))
            .map(|(path, answer)| (path.clone(), answer.clone()))
            .collect()
    }

    pub fn total(&self) -> Totals {
        self.answers[""].totals
    }

    pub fn remove(&self) {
        if let Some(locked) = &self.locked {
            unlock(locked);
        }
        let _ = fs::remove_dir_all(&self.root);
        let _ = fs::remove_dir_all(&self.outside);
    }
}

struct Builder {
    root: PathBuf,
    answers: BTreeMap<String, Answer>,
    notes: Vec<String>,
}

impl Builder {
    fn folder(&mut self, folder: &str) {
        fs::create_dir_all(self.root.join(folder)).unwrap();
        let mut path = String::new();
        for part in folder.split('/') {
            if !path.is_empty() {
                path.push('/');
            }
            path.push_str(part);
            self.answers.entry(path.clone()).or_insert(Answer {
                is_folder: true,
                totals: Totals::default(),
            });
        }
    }

    /// Writes a file of `length` bytes (real bytes, not a hole) and adds it to the answer
    fn file(&mut self, folder: &str, name: &str, length: u64) {
        let path = self.root.join(folder).join(name);
        fs::write(&path, vec![b'7'; length as usize]).unwrap();
        self.add_file(folder, name, room_of(&path, length));
    }

    fn add_file(&mut self, folder: &str, name: &str, bytes: u64) {
        self.add(folder, bytes, 1, 0);
        if folder.is_empty() {
            let totals = Totals {
                bytes,
                files: 1,
                skipped: 0,
            };
            self.answers.insert(
                name.to_string(),
                Answer {
                    is_folder: false,
                    totals,
                },
            );
        }
    }

    /// Adds to the folder and to every folder above it
    fn add(&mut self, folder: &str, bytes: u64, files: u64, skipped: u64) {
        let mut paths = vec![String::new()];
        if !folder.is_empty() {
            let mut path = String::new();
            for part in folder.split('/') {
                if !path.is_empty() {
                    path.push('/');
                }
                path.push_str(part);
                paths.push(path.clone());
            }
        }
        for path in paths {
            let totals = &mut self.answers.get_mut(&path).unwrap().totals;
            totals.bytes += bytes;
            totals.files += files;
            totals.skipped += skipped;
        }
    }
}

/// Makes the practice folder in `base` (and a folder beside it that a link points to)
pub fn make(base: &Path) -> Practice {
    let root = base.join("practice");
    let outside = base.join("practice-outside");
    let _ = fs::remove_dir_all(&root);
    let _ = fs::remove_dir_all(&outside);
    fs::create_dir_all(&outside).unwrap();
    // WHY outside: a link points here; a measure that follows links would count it
    fs::write(
        outside.join("target.bin"),
        vec![b'7'; OUTSIDE_FILE as usize],
    )
    .unwrap();

    let mut make = Builder {
        root: root.clone(),
        answers: BTreeMap::new(),
        notes: Vec::new(),
    };
    make.folder("");

    // One big file, a sparse one, an empty one, two hidden ones
    make.file("", "big.bin", BIG_FILE);
    let sparse = root.join("sparse.bin");
    fs::File::create(&sparse)
        .unwrap()
        .set_len(SPARSE_FILE)
        .unwrap();
    make.add_file("", "sparse.bin", room_of(&sparse, SPARSE_FILE));
    make.file("", "empty.txt", 0);
    make.file("", ".hidden.txt", 123);
    make.file("", "hidden-by-windows.txt", 456);
    hide_on_windows(&root.join("hidden-by-windows.txt"));

    // An empty folder, and a folder of many small files
    make.folder("empty-folder");
    make.folder("many");
    for index in 1..=MANY_FILES {
        make.file("many", &format!("file-{index:04}.txt"), index % 97 + 1);
    }

    // A deep folder: its path is longer than 260 characters
    let mut deep = String::from("deep");
    for level in 1..=DEEP_LEVELS {
        deep.push_str(&format!("/level-{level:02}"));
    }
    make.folder(&deep);
    make.file(&deep, "bottom.txt", 777);

    // Names that are not plain ASCII, and a name that is not Unicode at all
    make.folder("names");
    make.file("names", "ünïcødé ✓.txt", 11);
    make.file("names", "名前.txt", 22);
    make_not_unicode_folder(&mut make);

    // A file with two names: its data is on the disk once
    make.folder("hard");
    make.file("hard", "original.bin", 300_000);
    fs::hard_link(
        root.join("hard/original.bin"),
        root.join("hard/second-name.bin"),
    )
    .unwrap();

    // Links: to a folder outside, to a file outside, and to the practice folder itself (a loop)
    make.folder("links");
    make_link(&mut make, &outside, "to-outside-folder", true);
    make_link(
        &mut make,
        &outside.join("target.bin"),
        "to-outside-file",
        false,
    );
    make_link(&mut make, &root, "to-the-practice-folder", true);

    // A folder that can not be read
    make.folder("locked");
    let locked = root.join("locked");
    fs::write(locked.join("inside.txt"), vec![b'7'; 999]).unwrap();
    let inside_room = room_of(&locked.join("inside.txt"), 999);
    let is_locked = lock(&locked);
    if is_locked {
        // WHY: its file can not be seen, so it is not in the answer; the folder is counted as skipped
        make.add("locked", 0, 0, 1);
    } else {
        make.add_file("locked", "inside.txt", inside_room);
        make.notes
            .push("locked: this user reads every folder, so it is measured whole".to_string());
    }

    Practice {
        root,
        outside,
        locked: is_locked.then_some(locked),
        answers: make.answers,
        notes: make.notes,
    }
}

// The room of a file that was just written: its blocks on macOS and Linux, its length (known) on Windows
#[cfg(unix)]
fn room_of(path: &Path, _length: u64) -> u64 {
    use std::os::unix::fs::MetadataExt;
    fs::symlink_metadata(path).unwrap().blocks() * 512
}

#[cfg(not(unix))]
fn room_of(_path: &Path, length: u64) -> u64 {
    length
}

#[cfg(unix)]
fn make_link(make: &mut Builder, target: &Path, name: &str, _is_folder: bool) {
    let link = make.root.join("links").join(name);
    std::os::unix::fs::symlink(target, &link).unwrap();
    use std::os::unix::fs::MetadataExt;
    // A link has its own room (often 0 blocks: its target is kept in the record of the link itself)
    let room = fs::symlink_metadata(&link).unwrap().blocks() * 512;
    make.add("links", room, 0, 0);
}

// WHY a junction for a folder: a symbolic link needs the right of an administrator (or the developer mode) on Windows
#[cfg(windows)]
fn make_link(make: &mut Builder, target: &Path, name: &str, is_folder: bool) {
    let link = make.root.join("links").join(name);
    let is_made = if is_folder {
        use std::os::windows::process::CommandExt;
        std::process::Command::new("cmd")
            .arg("/C")
            .arg("mklink")
            .arg("/J")
            .arg(&link)
            .arg(target)
            .creation_flags(0x0800_0000) // no console window
            .output()
            .is_ok_and(|output| output.status.success())
    } else {
        std::os::windows::fs::symlink_file(target, &link).is_ok()
    };
    if !is_made {
        make.notes.push(format!(
            "links/{name}: Windows did not let this user make it"
        ));
    }
    // A link on Windows has no length: its room is 0 by the rule of the app
}

// A name that is not Unicode: bytes that are not UTF-8 (macOS, Linux), half of a UTF-16 pair (Windows)
#[cfg(unix)]
fn not_unicode_name() -> std::ffi::OsString {
    use std::os::unix::ffi::OsStringExt;
    std::ffi::OsString::from_vec(b"not-unicode-\xFF".to_vec())
}

#[cfg(windows)]
fn not_unicode_name() -> std::ffi::OsString {
    use std::os::windows::ffi::OsStringExt;
    let mut name: Vec<u16> = "not-unicode-".encode_utf16().collect();
    name.push(0xD800);
    std::ffi::OsString::from_wide(&name)
}

fn make_not_unicode_folder(make: &mut Builder) {
    let name = not_unicode_name();
    let folder = make.root.join("names").join(&name);
    if fs::create_dir(&folder).is_err() {
        // WHY: APFS of macOS keeps only Unicode names
        make.notes
            .push("names: this disk does not take a name that is not Unicode".to_string());
        return;
    }
    let shown = name.to_string_lossy().into_owned();
    make.folder(&format!("names/{shown}"));
    fs::write(folder.join("inside.txt"), vec![b'7'; 500]).unwrap();
    make.add_file(
        &format!("names/{shown}"),
        "inside.txt",
        room_of(&folder.join("inside.txt"), 500),
    );
}

#[cfg(unix)]
fn lock(folder: &Path) -> bool {
    use std::os::unix::fs::PermissionsExt;
    fs::set_permissions(folder, fs::Permissions::from_mode(0o000)).unwrap();
    fs::read_dir(folder).is_err()
}

#[cfg(unix)]
fn unlock(folder: &Path) {
    use std::os::unix::fs::PermissionsExt;
    let _ = fs::set_permissions(folder, fs::Permissions::from_mode(0o755));
}

// WHY Everyone (S-1-1-0) is denied to list the folder: the user is in Everyone, and a deny comes before an allow
#[cfg(windows)]
fn lock(folder: &Path) -> bool {
    let is_set = icacls(folder, &["/deny", "*S-1-1-0:(RD)"]);
    is_set && fs::read_dir(folder).is_err()
}

#[cfg(windows)]
fn unlock(folder: &Path) {
    icacls(folder, &["/remove:d", "*S-1-1-0"]);
}

#[cfg(windows)]
fn icacls(folder: &Path, args: &[&str]) -> bool {
    use std::os::windows::process::CommandExt;
    std::process::Command::new("icacls")
        .arg(folder)
        .args(args)
        .creation_flags(0x0800_0000) // no console window
        .output()
        .is_ok_and(|output| output.status.success())
}

#[cfg(windows)]
fn hide_on_windows(path: &Path) {
    use std::os::windows::process::CommandExt;
    let _ = std::process::Command::new("attrib")
        .arg("+h")
        .arg(path)
        .creation_flags(0x0800_0000)
        .output();
}

#[cfg(not(windows))]
fn hide_on_windows(_path: &Path) {}
