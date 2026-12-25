// Bismillah
//
// room.rs - Folder Sizes (a part of scan.rs)
// MAKING ROOM: the entries the person marked are moved to the Recycle Bin (the Trash of macOS), never deleted for good,
// and nothing outside the chosen folder can be touched.
//
// How it keeps that promise:
// - The page sends no path. It sends marks of the measure: { folder: id } (a folder) or { folder: id, name } (a file
//   in a folder). Rust finds them in its tree, and makes their paths itself from the chosen folder and the names it
//   read there. A name that is not in the tree is refused, so "../" or a path from the page can not come in.
// - The chosen folder itself is never moved, only what is in it. A mark inside a marked folder goes with that folder.
// - Nothing moves while the measure runs (the tree is still growing), or for a measure that is not the one of now.
// - Right before each move the disk is looked at again: every folder between the chosen folder and the entry must
//   still be a real folder (not a link that now points somewhere else), and the folder of the entry must be inside
//   the chosen folder after its links are resolved.
// - The move is the one of the system, through the trash crate: on Windows RecycleItem (an item that can not be
//   recycled stays where it is, with an error), on macOS NSFileManager trashItemAtURL, on Linux the freedesktop
//   Trash. None of them deletes for good. An entry that is still there after a move is said as an error.
//
// Started Date: December 2026
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

use super::{Step, Tree, ROOT};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs;
use std::path::{Component, Path, PathBuf};

/// A mark of the page: a folder of the measure (name: null), or a file of a folder (name: its name in the tree)
#[derive(Deserialize, Debug, Clone, PartialEq, Eq, Hash)]
pub struct Mark {
    pub folder: usize,
    pub name: Option<String>,
}

#[derive(Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Moved {
    path: String, // from the chosen folder: "videos/raw"
    bytes: u64,
    is_folder: bool,
}

#[derive(Serialize, Debug)]
pub struct Failed {
    path: String,
    error: String,
}

/// The answer of move_to_recycle_bin
#[derive(Serialize, Debug, Default)]
#[serde(rename_all = "camelCase")]
pub struct RoomReport {
    pub moved: Vec<Moved>,
    pub failed: Vec<Failed>,
    pub bytes: u64, // the room of what was moved (it comes back when the Recycle Bin is emptied)
}

/// A mark that was found in the tree
struct Target {
    mark: Mark,
    ids: Vec<usize>, // from the chosen folder to the folder of the mark
    path: PathBuf,
    shown: String,
    bytes: u64,
    files: u64,
    skipped: u64,
}

impl Tree {
    /// Moves the marks with `move_one` (the Recycle Bin of the system in the app; a test can give its own).
    /// An Err: nothing was moved (the marks or the measure are not right). Else each mark is moved or failed.
    pub(super) fn move_marks(
        &mut self,
        marks: &[Mark],
        mut move_one: impl FnMut(&Path) -> Result<(), String>,
    ) -> Result<RoomReport, String> {
        let targets = self.targets(marks)?;
        let mut report = RoomReport::default();
        for target in targets {
            let result = check_inside(&self.root, &target.path).and_then(|_| {
                move_one(&target.path)?;
                // WHY: a move that answered Ok but left the entry would be counted as room that did not come back
                match fs::symlink_metadata(&target.path) {
                    Ok(_) => Err("it is still there after the move".to_string()),
                    Err(_) => Ok(()),
                }
            });
            match result {
                Ok(()) => {
                    report.bytes += target.bytes;
                    report.moved.push(Moved {
                        path: target.shown.clone(),
                        bytes: target.bytes,
                        is_folder: target.mark.name.is_none(),
                    });
                    self.take_out(&target);
                }
                Err(error) => report.failed.push(Failed {
                    path: target.shown.clone(),
                    error,
                }),
            }
        }
        Ok(report)
    }

    fn targets(&self, marks: &[Mark]) -> Result<Vec<Target>, String> {
        if self.running {
            return Err(
                "The folder is still being measured: stop the measure or wait for its end"
                    .to_string(),
            );
        }
        let marked_folders: HashSet<usize> = marks
            .iter()
            .filter(|mark| mark.name.is_none())
            .map(|mark| mark.folder)
            .collect();
        let mut taken = HashSet::new();
        let mut targets = Vec::new();

        for mark in marks {
            let folder = self
                .folders
                .get(mark.folder)
                .ok_or_else(|| format!("No folder {} in this measure", mark.folder))?;
            let ids = self.path_ids(mark.folder);
            if ids.iter().any(|&id| self.folders[id].removed) {
                return Err(format!(
                    "{}: it was already moved to the Recycle Bin",
                    folder.name
                ));
            }
            // WHY: a mark inside a marked folder goes with that folder (moved and counted once)
            let above = if mark.name.is_none() {
                &ids[..ids.len() - 1]
            } else {
                &ids[..]
            };
            if above.iter().any(|id| marked_folders.contains(id)) || !taken.insert(mark.clone()) {
                continue;
            }

            let folder_path = self.disk_path(&ids);
            let shown_folder = self.shown_path(&ids);
            let target = match &mark.name {
                None if mark.folder == ROOT => {
                    return Err(
                        "The chosen folder itself is never moved, only what is in it".to_string(),
                    )
                }
                None => Target {
                    mark: mark.clone(),
                    ids: ids.clone(),
                    path: folder_path,
                    shown: shown_folder,
                    bytes: folder.bytes,
                    files: folder.files,
                    skipped: folder.skipped,
                },
                Some(name) => {
                    let item = folder
                        .files_here
                        .iter()
                        .find(|item| &item.name == name)
                        .ok_or_else(|| {
                            format!("{name}: it is not in this folder of the measure")
                        })?;
                    let own_name = item.own_name.clone().unwrap_or_else(|| name.into());
                    Target {
                        mark: mark.clone(),
                        ids: ids.clone(),
                        path: folder_path.join(own_name),
                        shown: join_shown(&shown_folder, name),
                        bytes: item.bytes,
                        files: u64::from(!item.is_link),
                        skipped: 0,
                    }
                }
            };
            targets.push(target);
        }
        Ok(targets)
    }

    // The path on the disk: the chosen folder, and the own names of the folders from it
    fn disk_path(&self, ids: &[usize]) -> PathBuf {
        let mut path = self.root.clone();
        for &id in &ids[1..] {
            let folder = &self.folders[id];
            match &folder.own_name {
                Some(own_name) => path.push(own_name),
                None => path.push(&folder.name),
            }
        }
        path
    }

    // The path shown to the person, from the chosen folder: "videos/raw"
    fn shown_path(&self, ids: &[usize]) -> String {
        let names: Vec<&str> = ids[1..]
            .iter()
            .map(|&id| self.folders[id].name.as_str())
            .collect();
        names.join("/")
    }

    // The entry is no more in the folder of the measure: its folder and every folder above it get smaller
    fn take_out(&mut self, target: &Target) {
        let folder_id = *target.ids.last().unwrap();
        let start = match &target.mark.name {
            Some(name) => {
                self.folders[folder_id]
                    .files_here
                    .retain(|item| &item.name != name);
                folder_id
            }
            None => {
                let parent = self.folders[folder_id].parent.unwrap();
                self.folders[parent]
                    .folders
                    .retain(|&child| child != folder_id);
                self.folders[folder_id].removed = true;
                // WHY: a folder a stop left half measured was the one the folder above it waited for
                if self.folders[folder_id].step != Step::Done {
                    let above = &mut self.folders[parent];
                    above.pending = above.pending.saturating_sub(1);
                    if above.pending == 0 && above.step == Step::Measuring {
                        self.finish(parent);
                    }
                }
                parent
            }
        };
        let mut next = Some(start);
        while let Some(index) = next {
            let folder = &mut self.folders[index];
            folder.bytes = folder.bytes.saturating_sub(target.bytes);
            folder.files = folder.files.saturating_sub(target.files);
            folder.skipped = folder.skipped.saturating_sub(target.skipped);
            next = folder.parent;
        }
    }
}

fn join_shown(folder: &str, name: &str) -> String {
    if folder.is_empty() {
        name.to_string()
    } else {
        format!("{folder}/{name}")
    }
}

/// The disk, right before the move: the entry is inside the chosen folder, through real folders only
fn check_inside(root: &Path, path: &Path) -> Result<(), String> {
    let relative = path
        .strip_prefix(root)
        .map_err(|_| "it is not in the chosen folder".to_string())?;
    let parts: Vec<Component> = relative.components().collect();
    if parts.is_empty()
        || parts
            .iter()
            .any(|part| !matches!(part, Component::Normal(_)))
    {
        return Err("it is not a plain path in the chosen folder".to_string());
    }
    let mut folder = root.to_path_buf();
    for part in &parts[..parts.len() - 1] {
        folder.push(part);
        let metadata = fs::symlink_metadata(&folder).map_err(|error| error.to_string())?;
        if metadata.file_type().is_symlink() || !metadata.is_dir() {
            return Err(format!(
                "{} is not a folder any more (a link or a file is there now)",
                folder.display()
            ));
        }
    }
    let real_root = fs::canonicalize(root).map_err(|error| error.to_string())?;
    let real_folder =
        fs::canonicalize(path.parent().unwrap()).map_err(|error| error.to_string())?;
    if !real_folder.starts_with(&real_root) {
        return Err("its folder is outside the chosen folder".to_string());
    }
    fs::symlink_metadata(path)
        .map(|_| ())
        .map_err(|_| "it is not there any more".to_string())
}

/// The Recycle Bin of the system (the Trash of macOS)
pub(super) fn move_to_recycle_bin(path: &Path) -> Result<(), String> {
    #[allow(unused_mut)]
    let mut context = trash::TrashContext::default();
    // WHY NSFileManager: the default way asks Finder, which needs the right to control Finder (a question of macOS)
    #[cfg(target_os = "macos")]
    {
        use trash::macos::{DeleteMethod, TrashContextExtMacos};
        context.set_delete_method(DeleteMethod::NsFileManager);
    }
    context.delete(path).map_err(|error| error.to_string())
}

#[cfg(test)]
mod tests {
    use super::super::{scan, PROGRESS_INTERVAL};
    use super::*;
    use std::sync::atomic::AtomicBool;
    use std::sync::Mutex;

    // A practice folder of its own for each test (practice.rs), measured
    fn measured_practice(name: &str) -> (PathBuf, crate::practice::Practice, Tree) {
        let base =
            std::env::temp_dir().join(format!("folder-sizes-room-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&base);
        fs::create_dir_all(&base).unwrap();
        let practice = crate::practice::make(&base);
        let tree = Mutex::new(Tree::new(1, practice.root.clone()));
        scan(
            &tree,
            &practice.root,
            &AtomicBool::new(false),
            PROGRESS_INTERVAL,
            |_| {},
        )
        .unwrap();
        let mut tree = tree.into_inner().unwrap();
        tree.running = false;
        (base, practice, tree)
    }

    fn clean(base: &Path, practice: &crate::practice::Practice) {
        practice.remove();
        let _ = fs::remove_dir_all(base);
    }

    fn folder_id(tree: &Tree, parent: usize, name: &str) -> usize {
        *tree.folders[parent]
            .folders
            .iter()
            .find(|&&id| tree.folders[id].name == name)
            .unwrap()
    }

    fn folder_mark(folder: usize) -> Mark {
        Mark { folder, name: None }
    }

    fn file_mark(folder: usize, name: &str) -> Mark {
        Mark {
            folder,
            name: Some(name.to_string()),
        }
    }

    // A mover that moves nothing: it writes down what it was asked to move
    fn recorder(asked: &mut Vec<PathBuf>) -> impl FnMut(&Path) -> Result<(), String> + '_ {
        |path: &Path| {
            asked.push(path.to_path_buf());
            Err("the recorder of the test moves nothing".to_string())
        }
    }

    // THE REAL MOVE, on the practice folder only: what comes back is what was marked, and nothing else changes
    #[test]
    fn the_marked_entries_go_to_the_recycle_bin_and_their_room_adds_up() {
        let (base, practice, mut tree) = measured_practice("move");
        let many = folder_id(&tree, ROOT, "many");
        let links = folder_id(&tree, ROOT, "links");
        let marks = vec![
            file_mark(ROOT, "big.bin"),
            folder_mark(many),
            file_mark(links, "to-outside-folder"), // a link: the link goes, the folder it points to stays
        ];
        let known =
            practice.answers["big.bin"].totals.bytes + practice.answers["many"].totals.bytes;
        let total_before = tree.folders[ROOT].bytes;

        let report = tree.move_marks(&marks, move_to_recycle_bin).unwrap();
        println!(
            "moved {} ({} bytes), failed {:?}",
            report.moved.len(),
            report.bytes,
            report.failed
        );

        let outside_is_whole = fs::metadata(
            practice
                .root
                .with_file_name("practice-outside")
                .join("target.bin"),
        )
        .is_ok();
        let gone = ["big.bin", "many", "links/to-outside-folder"]
            .iter()
            .all(|path| fs::symlink_metadata(practice.root.join(path)).is_err());
        let others_stay = [
            "sparse.bin",
            "hard/original.bin",
            "names",
            "links/to-outside-file",
        ]
        .iter()
        .all(|path| fs::symlink_metadata(practice.root.join(path)).is_ok());
        let root_after = tree.folders[ROOT].bytes;
        let view_of_many = tree.view(many, 10).map(|_| ());
        let in_the_bin = names_in_the_bin(&base);
        clean(&base, &practice);

        // Not deleted for good: they are in the Recycle Bin, with the practice folder as their place
        // (macOS: the trash crate can not list the Trash, so only Windows and Linux look)
        if let Some(names) = in_the_bin {
            println!("in the Recycle Bin from the practice folder: {names:?}");
            for name in ["big.bin", "many", "to-outside-folder"] {
                assert!(
                    names.iter().any(|found| found == name),
                    "{name} is not in the Recycle Bin"
                );
            }
        }

        assert!(report.failed.is_empty(), "{:?}", report.failed);
        assert_eq!((report.moved.len(), report.bytes), (3, known));
        assert!(gone && others_stay && outside_is_whole);
        assert_eq!(root_after, total_before - known);
        assert!(view_of_many.is_err());
    }

    #[test]
    fn nothing_is_moved_for_a_mark_that_is_not_right() {
        let (base, practice, mut tree) = measured_practice("refuse");
        let mut asked = Vec::new();
        let refused = [
            vec![folder_mark(ROOT)],   // the chosen folder itself
            vec![folder_mark(99_999)], // not a folder of the measure
            vec![file_mark(ROOT, "../practice-outside/target.bin")], // a path from the page
            vec![file_mark(ROOT, "no-such-file.txt")],
            vec![file_mark(ROOT, "big.bin"), folder_mark(ROOT)], // one wrong mark: none of them
        ];
        let errors: Vec<bool> = refused
            .iter()
            .map(|marks| tree.move_marks(marks, recorder(&mut asked)).is_err())
            .collect();
        tree.running = true;
        let while_measuring = tree.move_marks(&[file_mark(ROOT, "big.bin")], recorder(&mut asked));
        let big_stays = fs::metadata(practice.root.join("big.bin")).is_ok();
        clean(&base, &practice);

        assert!(errors.iter().all(|&is_error| is_error), "{errors:?}");
        assert!(while_measuring.unwrap_err().contains("measured"));
        assert!(asked.is_empty(), "asked to move: {asked:?}");
        assert!(big_stays);
    }

    #[test]
    fn a_mark_inside_a_marked_folder_goes_with_that_folder() {
        let (base, practice, mut tree) = measured_practice("inside");
        let many = folder_id(&tree, ROOT, "many");
        let mut asked = Vec::new();
        let marks = [
            file_mark(many, "file-0001.txt"),
            folder_mark(many),
            folder_mark(many),
        ];
        let report = tree.move_marks(&marks, recorder(&mut asked)).unwrap();
        clean(&base, &practice);

        assert_eq!(asked, [practice.root.join("many")]);
        assert_eq!(report.failed.len(), 1);
    }

    // A folder of the measure that became a link (to a folder outside) before the move: nothing in it is moved
    #[test]
    fn a_folder_that_became_a_link_is_not_followed() {
        let (base, practice, mut tree) = measured_practice("swap");
        let hard = folder_id(&tree, ROOT, "hard");
        let outside = practice.root.with_file_name("practice-outside");
        fs::write(
            outside.join("original.bin"),
            "a file outside, with the same name",
        )
        .unwrap();
        fs::rename(practice.root.join("hard"), practice.root.join("hard-away")).unwrap();
        let is_linked = make_folder_link(&outside, &practice.root.join("hard"));

        let mut asked = Vec::new();
        let report = tree
            .move_marks(&[file_mark(hard, "original.bin")], recorder(&mut asked))
            .unwrap();
        let outside_stays = fs::metadata(outside.join("original.bin")).is_ok();
        let _ = remove_folder_link(&practice.root.join("hard"));
        clean(&base, &practice);

        assert!(is_linked, "the test could not make the link");
        assert!(asked.is_empty(), "asked to move: {asked:?}");
        assert!(
            report.failed[0].error.contains("not a folder any more"),
            "{:?}",
            report.failed
        );
        assert!(outside_stays);
    }

    // The names in the Recycle Bin whose place was in `base` (the folder of this test only)
    #[cfg(any(windows, target_os = "linux"))]
    fn names_in_the_bin(base: &Path) -> Option<Vec<String>> {
        let base_name = base.file_name().unwrap().to_string_lossy().into_owned();
        let items = trash::os_limited::list().ok()?;
        let names = items
            .into_iter()
            .filter(|item| item.original_parent.to_string_lossy().contains(&base_name))
            .map(|item| Path::new(&item.name).to_string_lossy().into_owned())
            .collect();
        Some(names)
    }

    #[cfg(target_os = "macos")]
    fn names_in_the_bin(_base: &Path) -> Option<Vec<String>> {
        None
    }

    #[cfg(unix)]
    fn make_folder_link(target: &Path, link: &Path) -> bool {
        std::os::unix::fs::symlink(target, link).is_ok()
    }

    #[cfg(unix)]
    fn remove_folder_link(link: &Path) -> std::io::Result<()> {
        fs::remove_file(link)
    }

    #[cfg(windows)]
    fn make_folder_link(target: &Path, link: &Path) -> bool {
        use std::os::windows::process::CommandExt;
        std::process::Command::new("cmd")
            .arg("/C")
            .arg("mklink")
            .arg("/J")
            .arg(link)
            .arg(target)
            .creation_flags(0x0800_0000)
            .output()
            .is_ok_and(|output| output.status.success())
    }

    // WHY remove_dir: a junction is taken away as a folder, and what it points to stays
    #[cfg(windows)]
    fn remove_folder_link(link: &Path) -> std::io::Result<()> {
        fs::remove_dir(link)
    }
}
