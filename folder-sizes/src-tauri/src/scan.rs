// Bismillah
//
// scan.rs - Folder Sizes
// THE MEASURE OF A FOLDER: one job in a thread reads the chosen folder and every folder inside it, and keeps all it
// finds in a tree, in memory. The page asks that tree for any folder at any time (folder_view), also while the job
// runs: so a folder inside opens at once, without being measured again, and what was found stays after a Stop.
//
// The page (ui/backend.js):
//   invoke("start_scan", { path: "/Users/me/Projects", job: 1 })   starts it (one job at a time: an old one stops)
//   invoke("stop_scan")                                             stops it; the tree stays
//   invoke("folder_view", { job: 1, id: 0 })                        a folder of the tree (0: the chosen folder)
//   invoke("scan_state")                                            the job of now, for a page that is drawn again
// The events (job: the number the page gave, so it drops the events of an old job):
//   "scan-progress"  { job, files, bytes, folders }                         at most every PROGRESS_INTERVAL
//   "scan-done"      { job, files, bytes, skipped, millis, stopped, error } the end
//
// A size is the room a file takes on the disk (its blocks on macOS and Linux), not the length of its text: that is
// what fills a disk. A file with more than one name (a hard link) and a folder seen twice (a firmlink of macOS) are
// counted once. A link is not followed.
//
// Started Date: December 2026
//
// Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
// Licensed under the Apache License, Version 2.0
// SPDX-License-Identifier: Apache-2.0

use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, State};

// Making room: the marked entries go to the Recycle Bin (scan/room.rs)
mod room;

// WHY: a big folder has a million files; an event for each would flood the page (it asks for its folder at each one)
const PROGRESS_INTERVAL: Duration = Duration::from_millis(200);
// WHY: the page asks for its folder at every progress event; a folder of 100 000 files would be MBs each time.
// The largest ones are the ones that fill the disk; the rest is counted in itemCount.
const MAX_VIEW_ENTRIES: usize = 1000;
const ROOT: usize = 0;

/// Where a folder is in the measure
#[derive(Clone, Copy, PartialEq, Debug, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Step {
    Waiting,   // not read yet
    Measuring, // read, some folders in it are not done
    Done,      // it and every folder in it are read (or could not be read: skipped)
}

struct Folder {
    name: String,
    own_name: Option<std::ffi::OsString>, // only a name that is not Unicode (name has "�" in its place)
    parent: Option<usize>,
    removed: bool, // moved to the Recycle Bin (room.rs): no more in the folder above it
    bytes: u64,    // in it and in every folder in it
    files: u64,    // the same
    skipped: u64, // the folders in it that could not be read (Ex: no permission): the size is a part of the whole
    folders: Vec<usize>,
    files_here: Vec<Item>,
    pending: usize, // the folders in it that are not done
    step: Step,
}

impl Folder {
    fn new(name: String, own_name: Option<std::ffi::OsString>, parent: Option<usize>) -> Folder {
        Folder {
            name,
            own_name,
            parent,
            removed: false,
            bytes: 0,
            files: 0,
            skipped: 0,
            folders: Vec::new(),
            files_here: Vec::new(),
            pending: 0,
            step: Step::Waiting,
        }
    }
}

/// All that a job found. The thread writes it, folder_view reads it.
pub struct Tree {
    job: u32,
    root: PathBuf,
    folders: Vec<Folder>, // the index is the id of a folder; ROOT is the chosen folder
    running: bool,
}

/// A file of a folder, or a link: a link has its own room, and it is not a file of data (it is not in `files`)
struct Item {
    name: String,
    own_name: Option<std::ffi::OsString>, // only a name that is not Unicode
    bytes: u64,
    is_link: bool,
}

/// The name on the disk when the name shown is not it (a name that is not Unicode), else None (no copy kept)
fn own_name_of(name: std::ffi::OsString) -> Option<std::ffi::OsString> {
    if name.to_str().is_some() {
        None
    } else {
        Some(name)
    }
}

/// What one folder holds, read without the lock of the tree
#[derive(Default)]
struct ReadFolder {
    files: Vec<Item>,
    // WHY two names: a name that is not Unicode is shown with "�", but the folder is read with its own name
    folders: Vec<(String, std::ffi::OsString)>,
}

/// A file or a folder of a view. Its fields reach JavaScript in camelCase.
#[derive(Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    name: String,
    id: Option<usize>, // a folder: the id to open it; a file: null
    is_folder: bool,
    bytes: u64,
    files: u64,
    skipped: u64,
    step: Step,
}

/// A part of the path from the chosen folder: { name: "Projects", id: 0 }
#[derive(Serialize, Debug)]
pub struct Crumb {
    name: String,
    id: usize,
}

/// The answer of folder_view
#[derive(Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct View {
    job: u32,
    id: usize,
    path: String,
    crumbs: Vec<Crumb>, // from the chosen folder to this one
    bytes: u64,
    files: u64,
    skipped: u64,
    step: Step,
    running: bool,       // the job still runs
    entries: Vec<Entry>, // the largest first; at most MAX_VIEW_ENTRIES
    item_count: usize, // all the folders and files in it (more than entries.len() when the list is cut)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanState {
    job: u32,
    root_path: String,
    running: bool,
}

#[derive(Clone, Serialize)]
struct Progress {
    job: u32,
    files: u64,
    bytes: u64,
    folders: usize,
}

#[derive(Clone, Serialize)]
struct Done {
    job: u32,
    files: u64,
    bytes: u64,
    skipped: u64,
    millis: f64,
    stopped: bool,
    error: Option<String>, // null: the folder was read
}

impl Tree {
    fn new(job: u32, root: PathBuf) -> Tree {
        let name = name_of(&root);
        Tree {
            job,
            root,
            // WHY no own name: the chosen folder is the root path itself, never a name joined to it
            folders: vec![Folder::new(name, None, None)],
            running: true,
        }
    }

    /// The folder is read: its files and its folders go into the tree. The answer: the ids of its folders, in the
    /// order of read.folders.
    fn add_read(&mut self, id: usize, read: ReadFolder) -> Vec<usize> {
        let bytes: u64 = read.files.iter().map(|file| file.bytes).sum();
        let files = read.files.iter().filter(|file| !file.is_link).count() as u64;
        let first_id = self.folders.len();
        let count = read.folders.len();
        let ids: Vec<usize> = (first_id..first_id + count).collect();
        for (name, own_name) in read.folders {
            self.folders
                .push(Folder::new(name, own_name_of(own_name), Some(id)));
        }
        let folder = &mut self.folders[id];
        folder.files_here = read.files;
        folder.folders = ids.clone();
        folder.pending = count;
        folder.step = Step::Measuring;
        self.add_up(id, bytes, files, 0);
        if count == 0 {
            self.finish(id);
        }
        ids
    }

    /// A folder that could not be read: it is done, and every folder above it knows that its size is a part
    fn add_unreadable(&mut self, id: usize) {
        self.add_up(id, 0, 0, 1);
        self.finish(id);
    }

    // WHY one walk to the top for a whole folder (not for each file): a folder of 10 000 files is one walk
    fn add_up(&mut self, id: usize, bytes: u64, files: u64, skipped: u64) {
        let mut next = Some(id);
        while let Some(index) = next {
            let folder = &mut self.folders[index];
            folder.bytes += bytes;
            folder.files += files;
            folder.skipped += skipped;
            next = folder.parent;
        }
    }

    // A folder is done: the one above it is done too when it was the last one it waited for
    fn finish(&mut self, id: usize) {
        let mut next = Some(id);
        while let Some(index) = next {
            self.folders[index].step = Step::Done;
            next = None;
            if let Some(parent) = self.folders[index].parent {
                let above = &mut self.folders[parent];
                above.pending -= 1;
                if above.pending == 0 && above.step == Step::Measuring {
                    next = Some(parent);
                }
            }
        }
    }

    fn path_ids(&self, id: usize) -> Vec<usize> {
        let mut ids = vec![id];
        while let Some(parent) = self.folders[*ids.last().unwrap()].parent {
            ids.push(parent);
        }
        ids.reverse();
        ids
    }

    fn view(&self, id: usize, limit: usize) -> Result<View, String> {
        let folder = self
            .folders
            .get(id)
            .ok_or_else(|| format!("No folder {id} in this measure"))?;
        if self
            .path_ids(id)
            .iter()
            .any(|&part| self.folders[part].removed)
        {
            return Err(format!("{}: it was moved to the Recycle Bin", folder.name));
        }

        let mut entries: Vec<Entry> = folder
            .folders
            .iter()
            .map(|&child| {
                let inside = &self.folders[child];
                Entry {
                    name: inside.name.clone(),
                    id: Some(child),
                    is_folder: true,
                    bytes: inside.bytes,
                    files: inside.files,
                    skipped: inside.skipped,
                    step: inside.step,
                }
            })
            .chain(folder.files_here.iter().map(|file| Entry {
                name: file.name.clone(),
                id: None,
                is_folder: false,
                bytes: file.bytes,
                files: u64::from(!file.is_link),
                skipped: 0,
                step: Step::Done,
            }))
            .collect();
        // WHY the name second: rows of the same size keep their place between two views
        entries.sort_by(|a, b| b.bytes.cmp(&a.bytes).then_with(|| a.name.cmp(&b.name)));
        let item_count = entries.len();
        entries.truncate(limit);

        let ids = self.path_ids(id);
        let mut path = self.root.clone();
        for &part in &ids[1..] {
            path.push(&self.folders[part].name);
        }
        let crumbs = ids
            .iter()
            .map(|&part| Crumb {
                name: self.folders[part].name.clone(),
                id: part,
            })
            .collect();

        Ok(View {
            job: self.job,
            id,
            path: path.display().to_string(),
            crumbs,
            bytes: folder.bytes,
            files: folder.files,
            skipped: folder.skipped,
            step: folder.step,
            running: self.running,
            entries,
            item_count,
        })
    }
}

/// The job of now: kept by Tauri (.manage() in main.rs)
#[derive(Default)]
pub struct Scans {
    tree: Mutex<Option<Arc<Mutex<Tree>>>>,
    stop_flag: Mutex<Option<Arc<AtomicBool>>>,
}

/// Starts to measure a folder and answers at once: the work goes on in a thread.
/// A path that is not a folder is an Err, and the tree of the job before stays.
// WHY the page gives the job number: an event of a small folder can come before the answer of this command
#[tauri::command]
pub fn start_scan(
    app: AppHandle,
    scans: State<Scans>,
    path: String,
    job: u32,
) -> Result<(), String> {
    let root = PathBuf::from(&path);
    let metadata = fs::metadata(&root).map_err(|error| format!("{path}: {error}"))?;
    if !metadata.is_dir() {
        return Err(format!("{path}: this is not a folder"));
    }

    let stop = Arc::new(AtomicBool::new(false));
    let old_stop = scans.stop_flag.lock().unwrap().replace(stop.clone());
    if let Some(old_stop) = old_stop {
        old_stop.store(true, Ordering::SeqCst);
    }
    // WHY a new tree for each job: the thread of the old job may still write into its own tree for a moment
    let tree = Arc::new(Mutex::new(Tree::new(job, root.clone())));
    scans.tree.lock().unwrap().replace(tree.clone());

    std::thread::spawn(move || run_job(&app, job, &root, &tree, &stop));
    Ok(())
}

/// Stops the running job. Its "scan-done" event comes with stopped: true; what it found stays.
#[tauri::command]
pub fn stop_scan(scans: State<Scans>) {
    if let Some(stop) = scans.stop_flag.lock().unwrap().as_ref() {
        stop.store(true, Ordering::SeqCst);
    }
}

/// A folder of the tree of the job (id 0: the chosen folder), with the largest entries first
// WHY async: a folder of 100 000 files is sorted here, off the main thread
#[tauri::command(async)]
pub fn folder_view(scans: State<Scans>, job: u32, id: usize) -> Result<View, String> {
    let tree = scans
        .tree
        .lock()
        .unwrap()
        .clone()
        .ok_or("No folder is measured")?;
    let tree = tree.lock().unwrap();
    if tree.job != job {
        return Err(format!("The measure {job} is over"));
    }
    tree.view(id, MAX_VIEW_ENTRIES)
}

/// Moves the marked entries of the measure to the Recycle Bin (the Trash of macOS): never deleted for good, never
/// outside the chosen folder (scan/room.rs says how). An Err: nothing was moved. The tree loses what was moved, so
/// the next folder_view shows the room that is left.
// WHY async: a big folder takes seconds to recycle. WHY the lock for the whole move: no view shows half of it.
#[tauri::command(async)]
pub fn move_to_recycle_bin(
    scans: State<Scans>,
    job: u32,
    marks: Vec<room::Mark>,
) -> Result<room::RoomReport, String> {
    let tree = scans
        .tree
        .lock()
        .unwrap()
        .clone()
        .ok_or("No folder is measured")?;
    let mut tree = tree.lock().unwrap();
    if tree.job != job {
        return Err(format!("The measure {job} is over: nothing was moved"));
    }
    tree.move_marks(&marks, room::move_to_recycle_bin)
}

/// The job of now (null: none yet). WHY: a page that is drawn again (a new theme) goes on with it
#[tauri::command]
pub fn scan_state(scans: State<Scans>) -> Option<ScanState> {
    let tree = scans.tree.lock().unwrap().clone()?;
    let tree = tree.lock().unwrap();
    Some(ScanState {
        job: tree.job,
        root_path: tree.root.display().to_string(),
        running: tree.running,
    })
}

fn run_job(app: &AppHandle, job: u32, root: &Path, tree: &Mutex<Tree>, stop: &AtomicBool) {
    let started = Instant::now();
    // WHY let _ =: an event can only fail when the window is closing; the job has nothing to do then
    let result = scan(tree, root, stop, PROGRESS_INTERVAL, |progress| {
        let _ = app.emit("scan-progress", progress);
    });

    let done = {
        let mut tree = tree.lock().unwrap();
        tree.running = false;
        let top = &tree.folders[ROOT];
        Done {
            job,
            files: top.files,
            bytes: top.bytes,
            skipped: top.skipped,
            millis: started.elapsed().as_secs_f64() * 1000.0,
            stopped: stop.load(Ordering::Relaxed),
            error: result.err(),
        }
    };
    let _ = app.emit("scan-done", done);
}

/// The work of run_job, without Tauri: the tests below call it (cargo test).
/// Reads the folders one by one (the last one found first, so a folder is done soon and its size stops growing).
/// An Err: the chosen folder itself could not be read.
fn scan(
    tree: &Mutex<Tree>,
    root: &Path,
    stop: &AtomicBool,
    interval: Duration,
    mut on_progress: impl FnMut(Progress),
) -> Result<(), String> {
    let mut seen = Seen::default();
    if let Ok(metadata) = fs::metadata(root) {
        seen.is_first_time(root, &metadata);
    }
    let mut waiting = vec![(ROOT, root.to_path_buf())];
    let mut last_progress = Instant::now();

    while let Some((id, path)) = waiting.pop() {
        if stop.load(Ordering::Relaxed) {
            break;
        }
        // WHY outside the lock: reading the disk is the slow part; the page reads the tree meanwhile
        let read = read_folder(&path, &mut seen);

        let mut tree = tree.lock().unwrap();
        match read {
            Ok(read) => {
                let paths: Vec<PathBuf> = read
                    .folders
                    .iter()
                    .map(|(_, own_name)| path.join(own_name))
                    .collect();
                let ids = tree.add_read(id, read);
                waiting.extend(ids.into_iter().zip(paths));
            }
            Err(error) if id == ROOT => return Err(format!("{}: {}", root.display(), error)),
            Err(_) => tree.add_unreadable(id),
        }

        if last_progress.elapsed() >= interval {
            last_progress = Instant::now();
            let top = &tree.folders[ROOT];
            let progress = Progress {
                job: tree.job,
                files: top.files,
                bytes: top.bytes,
                folders: tree.folders.len(),
            };
            drop(tree);
            on_progress(progress);
        }
    }
    Ok(())
}

fn read_folder(path: &Path, seen: &mut Seen) -> std::io::Result<ReadFolder> {
    let mut read = ReadFolder::default();
    for item in fs::read_dir(path)? {
        // WHY break: the rest of a folder that stops in the middle (a drive taken out) can not be read either
        let Ok(item) = item else { break };
        // WHY DirEntry::metadata: it does not follow a link, so a link is counted as itself (a few bytes)
        let Ok(metadata) = item.metadata() else {
            continue;
        };
        if !seen.is_first_time(&item.path(), &metadata) {
            continue;
        }
        let own_name = item.file_name();
        let name = own_name.to_string_lossy().into_owned();
        if metadata.is_dir() {
            read.folders.push((name, own_name));
        } else {
            read.files.push(Item {
                name,
                own_name: own_name_of(own_name),
                bytes: size_on_disk(&metadata),
                is_link: metadata.file_type().is_symlink(),
            });
        }
    }
    Ok(read)
}

/// The files with more than one name and the folders seen so far (a device and a number of the disk)
#[derive(Default)]
struct Seen {
    ids: std::collections::HashSet<(u64, u64)>,
}

impl Seen {
    #[cfg(unix)]
    fn is_first_time(&mut self, _path: &Path, metadata: &fs::Metadata) -> bool {
        use std::os::unix::fs::MetadataExt;
        // WHY: most files have one name; keeping them all would take much memory for nothing
        if !metadata.is_dir() && metadata.nlink() < 2 {
            return true;
        }
        self.ids.insert((metadata.dev(), metadata.ino()))
    }

    // WHY only the files: a folder can not have two names on Windows, and a junction is not followed (it is a link)
    #[cfg(windows)]
    fn is_first_time(&mut self, path: &Path, metadata: &fs::Metadata) -> bool {
        if metadata.is_dir() || metadata.file_type().is_symlink() {
            return true;
        }
        match names_and_id(path) {
            Some((names, id)) if names > 1 => self.ids.insert(id),
            _ => true,
        }
    }
}

/// The number of names of a file and its number on the disk (the volume, the index). None: it could not be opened
/// (a file that is in use is then counted as it is).
// WHY a handle: the list of a folder on Windows does not tell the names of a file. Opened with no right to read
// (access 0), as std::fs::metadata does, and through std, which writes the long paths (over 260) for Windows.
#[cfg(windows)]
fn names_and_id(path: &Path) -> Option<(u32, (u64, u64))> {
    use std::os::windows::fs::OpenOptionsExt;
    use std::os::windows::io::AsRawHandle;
    use windows_sys::Win32::Storage::FileSystem::{
        GetFileInformationByHandle, BY_HANDLE_FILE_INFORMATION, FILE_FLAG_BACKUP_SEMANTICS,
        FILE_FLAG_OPEN_REPARSE_POINT,
    };
    let file = fs::OpenOptions::new()
        .access_mode(0)
        .custom_flags(FILE_FLAG_BACKUP_SEMANTICS | FILE_FLAG_OPEN_REPARSE_POINT)
        .open(path)
        .ok()?;
    // SAFETY: the handle is open for the whole call (file lives), and the struct is the size the call writes
    let mut info: BY_HANDLE_FILE_INFORMATION = unsafe { std::mem::zeroed() };
    let is_read = unsafe { GetFileInformationByHandle(file.as_raw_handle(), &mut info) } != 0;
    if !is_read {
        return None;
    }
    let index = (u64::from(info.nFileIndexHigh) << 32) | u64::from(info.nFileIndexLow);
    Some((
        info.nNumberOfLinks,
        (u64::from(info.dwVolumeSerialNumber), index),
    ))
}

#[cfg(unix)]
fn size_on_disk(metadata: &fs::Metadata) -> u64 {
    use std::os::unix::fs::MetadataExt;
    // WHY 512: st_blocks is in blocks of 512 bytes on macOS and Linux, whatever the block of the disk is
    metadata.blocks() * 512
}

// WHY the length on Windows: the room on its disk needs a call of Windows for each file (GetCompressedFileSize)
#[cfg(not(unix))]
fn size_on_disk(metadata: &fs::Metadata) -> u64 {
    metadata.len()
}

// The root has no name: its whole text is shown ("/", "C:\")
fn name_of(path: &Path) -> String {
    match path.file_name() {
        Some(name) => name.to_string_lossy().into_owned(),
        None => path.display().to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_folder(name: &str) -> PathBuf {
        let folder =
            std::env::temp_dir().join(format!("folder-sizes-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&folder);
        fs::create_dir_all(&folder).unwrap();
        folder
    }

    fn disk_size(path: &Path) -> u64 {
        size_on_disk(&fs::symlink_metadata(path).unwrap())
    }

    fn measure(folder: &Path) -> (Mutex<Tree>, Result<(), String>) {
        let tree = Mutex::new(Tree::new(1, folder.to_path_buf()));
        let result = scan(
            &tree,
            folder,
            &AtomicBool::new(false),
            PROGRESS_INTERVAL,
            |_| {},
        );
        (tree, result)
    }

    #[test]
    fn every_folder_gets_the_size_of_all_in_it_and_the_largest_comes_first() {
        let folder = test_folder("sizes");
        fs::create_dir_all(folder.join("big/inside")).unwrap();
        fs::create_dir_all(folder.join("empty")).unwrap();
        fs::write(folder.join("big/one.bin"), vec![1u8; 50_000]).unwrap();
        fs::write(folder.join("big/inside/two.bin"), vec![1u8; 30_000]).unwrap();
        fs::write(folder.join("small.txt"), "12345").unwrap();
        fs::write(folder.join(".hidden"), "123").unwrap();

        let (tree, result) = measure(&folder);
        assert_eq!(result, Ok(()));
        let view = tree.lock().unwrap().view(ROOT, MAX_VIEW_ENTRIES).unwrap();

        let big =
            disk_size(&folder.join("big/one.bin")) + disk_size(&folder.join("big/inside/two.bin"));
        let all = big + disk_size(&folder.join("small.txt")) + disk_size(&folder.join(".hidden"));
        assert_eq!((view.files, view.bytes, view.step), (4, all, Step::Done));
        assert_eq!(view.entries[0].name, "big");
        assert_eq!((view.entries[0].files, view.entries[0].bytes), (2, big));
        assert_eq!(view.entries.last().unwrap().name, "empty");
        assert_eq!(view.item_count, 4); // the hidden file is counted and shown
        assert!(view.entries.iter().all(|entry| entry.step == Step::Done));

        // A folder inside opens from the tree, with its path from the chosen folder
        let inside_id = view.entries[0].id.unwrap();
        let inside = tree
            .lock()
            .unwrap()
            .view(inside_id, MAX_VIEW_ENTRIES)
            .unwrap();
        let names: Vec<&str> = inside
            .crumbs
            .iter()
            .map(|crumb| crumb.name.as_str())
            .collect();
        assert_eq!(names[1..], ["big"]);
        assert_eq!(inside.path, folder.join("big").display().to_string());
        assert_eq!(inside.entries[0].name, "one.bin");

        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_stopped_measure_keeps_what_it_found() {
        let folder = test_folder("stop");
        for index in 0..5 {
            fs::create_dir_all(folder.join(format!("part-{index}/deeper"))).unwrap();
            fs::write(
                folder.join(format!("part-{index}/deeper/file.bin")),
                vec![1u8; 9000],
            )
            .unwrap();
        }

        let tree = Mutex::new(Tree::new(1, folder.clone()));
        let stop = AtomicBool::new(false);
        // WHY Duration::ZERO: a progress after every folder; the first one stops the job
        let result = scan(&tree, &folder, &stop, Duration::ZERO, |_| {
            stop.store(true, Ordering::SeqCst)
        });
        assert_eq!(result, Ok(()));
        let view = tree.lock().unwrap().view(ROOT, MAX_VIEW_ENTRIES).unwrap();
        assert_eq!(view.entries.len(), 5); // the folders found before the stop are there
        assert_eq!(view.step, Step::Measuring); // not done: its sizes are a part of the whole
        assert!(view.entries.iter().any(|entry| entry.step == Step::Waiting));

        fs::remove_dir_all(&folder).unwrap();
    }

    /// What the measure found for a path of the answer of practice.rs ("" the chosen folder, "a/b" a folder in it,
    /// "big.bin" a file of the chosen folder). None: the measure has no such entry.
    fn found(tree: &Tree, path: &str) -> Option<crate::practice::Totals> {
        let mut id = ROOT;
        let parts: Vec<&str> = path.split('/').filter(|part| !part.is_empty()).collect();
        for (index, part) in parts.iter().enumerate() {
            let folder = &tree.folders[id];
            let child = folder
                .folders
                .iter()
                .find(|&&child| tree.folders[child].name == *part);
            if let Some(&child) = child {
                id = child;
                continue;
            }
            let file = folder.files_here.iter().find(|file| file.name == *part);
            return match file {
                Some(file) if index == parts.len() - 1 => Some(crate::practice::Totals {
                    bytes: file.bytes,
                    files: u64::from(!file.is_link),
                    skipped: 0,
                }),
                _ => None,
            };
        }
        let folder = &tree.folders[id];
        Some(crate::practice::Totals {
            bytes: folder.bytes,
            files: folder.files,
            skipped: folder.skipped,
        })
    }

    fn totals_text(totals: Option<crate::practice::Totals>) -> String {
        match totals {
            Some(totals) => format!(
                "{:>11} bytes {:>5} files {} skipped",
                totals.bytes, totals.files, totals.skipped
            ),
            None => "not found".to_string(),
        }
    }

    // cargo test practice -- --nocapture: the two answers side by side
    #[test]
    fn the_practice_folder_is_measured_as_known() {
        let base = test_folder("practice");
        let practice = crate::practice::make(&base);
        let started = Instant::now();
        let (tree, result) = measure(&practice.root);
        let millis = started.elapsed().as_millis();
        let tree = tree.into_inner().unwrap();

        let mut lines = vec![format!(
            "  {:<34} {:<38} {}",
            "PATH", "THE KNOWN ANSWER", "THE APP"
        )];
        let mut wrong = Vec::new();
        for (path, answer) in &practice.answers {
            let app = found(&tree, path);
            let is_same = app == Some(answer.totals);
            let line = format!(
                "{} {:<34} {:<38} {}",
                if is_same { " " } else { "✗" },
                if path.is_empty() {
                    "(the practice folder)"
                } else {
                    path
                },
                totals_text(Some(answer.totals)),
                totals_text(app)
            );
            // WHY: the 40 levels of deep say the same; the first and the last are shown
            let is_middle_level = path.contains("/level-")
                && !path.ends_with("level-01")
                && !path.ends_with(&format!("level-{:02}", crate::practice::DEEP_LEVELS));
            if !is_same {
                wrong.push(line.clone());
            }
            if !is_middle_level || !is_same {
                lines.push(line);
            }
        }
        println!("{}", lines.join("\n"));
        println!("measured in {millis} ms");
        for note in &practice.notes {
            println!("note: {note}");
        }
        practice.remove();
        let _ = fs::remove_dir_all(&base);

        assert_eq!(result, Ok(()));
        assert!(wrong.is_empty(), "different:\n{}", wrong.join("\n"));
        // What the window check gets (check.rs): the total, and the entries of the practice folder itself
        assert_eq!(found(&tree, ""), Some(practice.total()));
        assert!(practice
            .children()
            .iter()
            .all(|(name, answer)| found(&tree, name) == Some(answer.totals)));
    }

    #[test]
    fn a_missing_folder_is_an_error() {
        let folder = test_folder("missing");
        fs::remove_dir_all(&folder).unwrap();
        let (_, result) = measure(&folder);
        assert!(result
            .unwrap_err()
            .starts_with(&format!("{}: ", folder.display())));
    }

    #[test]
    fn the_view_keeps_the_largest_entries() {
        let folder = test_folder("limit");
        for index in 0..5 {
            fs::write(
                folder.join(format!("{index}.bin")),
                vec![1u8; (index + 1) * 5000],
            )
            .unwrap();
        }
        let (tree, _) = measure(&folder);
        let view = tree.lock().unwrap().view(ROOT, 2).unwrap();
        let names: Vec<&str> = view
            .entries
            .iter()
            .map(|entry| entry.name.as_str())
            .collect();
        assert_eq!((names, view.item_count), (vec!["4.bin", "3.bin"], 5));
        assert!(tree.lock().unwrap().view(99, 2).is_err());

        fs::remove_dir_all(&folder).unwrap();
    }

    #[cfg(unix)]
    #[test]
    fn a_hard_link_is_counted_once_and_a_link_is_not_followed() {
        let folder = test_folder("links");
        fs::create_dir_all(folder.join("real")).unwrap();
        fs::write(folder.join("real/data.bin"), vec![1u8; 40_000]).unwrap();
        fs::hard_link(folder.join("real/data.bin"), folder.join("real/again.bin")).unwrap();
        std::os::unix::fs::symlink(folder.join("real"), folder.join("link")).unwrap();

        let (tree, _) = measure(&folder);
        let view = tree.lock().unwrap().view(ROOT, MAX_VIEW_ENTRIES).unwrap();
        let real = view
            .entries
            .iter()
            .find(|entry| entry.name == "real")
            .unwrap();
        assert_eq!(
            (real.files, real.bytes),
            (1, disk_size(&folder.join("real/data.bin")))
        );
        let link = view
            .entries
            .iter()
            .find(|entry| entry.name == "link")
            .unwrap();
        assert!(!link.is_folder);

        fs::remove_dir_all(&folder).unwrap();
    }

    #[cfg(unix)]
    #[test]
    fn a_folder_that_can_not_be_read_is_skipped_and_the_rest_goes_on() {
        use std::os::unix::fs::PermissionsExt;
        let folder = test_folder("locked");
        let locked = folder.join("a/locked");
        fs::create_dir_all(&locked).unwrap();
        fs::write(folder.join("a/two.txt"), "123").unwrap();
        fs::set_permissions(&locked, fs::Permissions::from_mode(0o000)).unwrap();
        // WHY: the user root reads every folder (a container), so there is nothing to skip
        let is_locked = fs::read_dir(&locked).is_err();

        let (tree, result) = measure(&folder);
        fs::set_permissions(&locked, fs::Permissions::from_mode(0o755)).unwrap();
        fs::remove_dir_all(&folder).unwrap();

        let view = tree.lock().unwrap().view(ROOT, MAX_VIEW_ENTRIES).unwrap();
        assert_eq!(result, Ok(()));
        assert_eq!(view.step, Step::Done);
        assert_eq!((view.files, view.skipped), (1, u64::from(is_locked)));
    }
}
