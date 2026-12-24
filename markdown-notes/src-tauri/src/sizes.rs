// Bismillah
//
// sizes.rs - Tauri Starter v0.1 (OzdenUI for Tauri)
// THE SECOND EXAMPLE: a long job in Rust that tells the page how it goes, with events.
// The page starts it (ui/sizes.js):
//   window.__TAURI__.core.invoke("measure_folder", { path: "/Users/me", job: 1 })
// and listens to its events (job: the number the page gave, so it knows the events of its last job):
//   "measure-progress"  { job, files, bytes }                   at most every PROGRESS_INTERVAL
//   "measure-folder"    { job, path, files, bytes, skipped }    a folder inside is measured (its row shows its size)
//   "measure-done"      { job, files, bytes, skipped, millis, stopped, error }  the end
// skipped: the folders in it that could not be read (Ex: no permission), so the size is a part of the whole.
// error: a text when the folder itself could not be read, else null.
// invoke("stop_measure") stops it.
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
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, State};

// WHY: a big folder has a million files; an event for each would flood the page
const PROGRESS_INTERVAL: Duration = Duration::from_millis(100);

/// The running job: kept by Tauri (.manage() in main.rs), every command can read it
#[derive(Default)]
pub struct Measure {
    stop_flag: Mutex<Option<Arc<AtomicBool>>>, // the stop flag of the running job
}

/// What is counted so far
#[derive(Clone, Copy, Default)]
struct Total {
    files: u64,
    bytes: u64,
    skipped: u64, // the folders that could not be read
}

#[derive(Clone, Serialize)]
struct Progress {
    job: u32,
    files: u64,
    bytes: u64,
}

#[derive(Clone, Serialize)]
struct FolderSize {
    job: u32,
    path: String,
    files: u64,
    bytes: u64,
    skipped: u64,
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

/// Starts to measure a folder and answers at once: the work goes on in a thread.
/// One job at a time: a job that is still running is stopped.
// WHY the page gives the job number: an event of a small folder can come before the answer of this command
#[tauri::command]
pub fn measure_folder(app: AppHandle, measure: State<Measure>, path: String, job: u32) {
    let stop = Arc::new(AtomicBool::new(false));

    let old_stop = measure.stop_flag.lock().unwrap().replace(stop.clone());
    if let Some(old_stop) = old_stop {
        old_stop.store(true, Ordering::SeqCst);
    }

    std::thread::spawn(move || run_job(&app, job, &PathBuf::from(path), &stop));
}

/// Stops the running job. Its "measure-done" event comes with stopped: true.
#[tauri::command]
pub fn stop_measure(measure: State<Measure>) {
    if let Some(stop) = measure.stop_flag.lock().unwrap().as_ref() {
        stop.store(true, Ordering::SeqCst);
    }
}

fn run_job(app: &AppHandle, job: u32, folder: &Path, stop: &AtomicBool) {
    let started = Instant::now();
    let mut total = Total::default();
    let mut last_progress = Instant::now();
    // WHY let _ =: an event can only fail when the window is closing; the job has nothing to do then
    let mut report = |total: &Total| {
        if last_progress.elapsed() < PROGRESS_INTERVAL {
            return;
        }
        last_progress = Instant::now();
        let progress = Progress {
            job,
            files: total.files,
            bytes: total.bytes,
        };
        let _ = app.emit("measure-progress", progress);
    };

    let send_folder = |path: &Path, inside: &Total| {
        let folder_size = FolderSize {
            job,
            path: path.display().to_string(),
            files: inside.files,
            bytes: inside.bytes,
            skipped: inside.skipped,
        };
        let _ = app.emit("measure-folder", folder_size);
    };

    let result = measure_inside(folder, &mut total, stop, &mut report, send_folder);

    let done = Done {
        job,
        files: total.files,
        bytes: total.bytes,
        skipped: total.skipped,
        millis: started.elapsed().as_secs_f64() * 1000.0,
        stopped: stop.load(Ordering::Relaxed),
        error: result.err(),
    };
    let _ = app.emit("measure-done", done);
}

/// The work of run_job, without Tauri: the tests below call it (cargo test).
/// Adds a folder to the total; on_folder gets each folder inside with what is in it. An Err: the folder can not be read.
// WHY one by one: the page shows the size of every folder inside as soon as it is known
fn measure_inside(
    folder: &Path,
    total: &mut Total,
    stop: &AtomicBool,
    report: &mut impl FnMut(&Total),
    mut on_folder: impl FnMut(&Path, &Total),
) -> Result<(), String> {
    let items = fs::read_dir(folder).map_err(|error| format!("{}: {}", folder.display(), error))?;
    for item in items {
        if stop.load(Ordering::Relaxed) {
            break;
        }
        let item = item.map_err(|error| format!("{}: {}", folder.display(), error))?;
        let Ok(kind) = item.file_type() else { continue };
        if !kind.is_dir() {
            add_file(&item, total);
            continue;
        }
        let before = *total;
        add_folder(&item.path(), total, stop, report);
        if stop.load(Ordering::Relaxed) {
            break;
        }
        let inside = Total {
            files: total.files - before.files,
            bytes: total.bytes - before.bytes,
            skipped: total.skipped - before.skipped,
        };
        on_folder(&item.path(), &inside);
    }
    Ok(())
}

/// Adds the files of a folder and of every folder in it. A link is counted as a file, not followed.
/// A folder that can not be read is counted in total.skipped, and the rest goes on.
fn add_folder(
    folder: &Path,
    total: &mut Total,
    stop: &AtomicBool,
    report: &mut impl FnMut(&Total),
) {
    let mut folders = vec![folder.to_path_buf()];
    while let Some(next) = folders.pop() {
        if stop.load(Ordering::Relaxed) {
            return;
        }
        let Ok(items) = fs::read_dir(&next) else {
            total.skipped += 1;
            continue;
        };
        for item in items {
            // WHY break: the rest of a folder that stops in the middle (a drive taken out) can not be read either
            let Ok(item) = item else {
                total.skipped += 1;
                break;
            };
            match item.file_type() {
                Ok(kind) if kind.is_dir() => folders.push(item.path()),
                Ok(_) => add_file(&item, total),
                Err(_) => {}
            }
        }
        report(total);
    }
}

fn add_file(item: &fs::DirEntry, total: &mut Total) {
    // WHY DirEntry::metadata: it does not follow a link, so a link is not counted twice
    if let Ok(metadata) = item.metadata() {
        total.files += 1;
        total.bytes += metadata.len();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_the_files_of_every_folder_inside() {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-sizes-{}", std::process::id()));
        fs::create_dir_all(folder.join("a/b")).unwrap();
        fs::write(folder.join("one.txt"), "12345").unwrap();
        fs::write(folder.join("a/two.txt"), "123").unwrap();
        fs::write(folder.join("a/b/three.txt"), "12").unwrap();

        let mut total = Total::default();
        let mut reports = 0;
        add_folder(&folder, &mut total, &AtomicBool::new(false), &mut |_| {
            reports += 1
        });
        assert_eq!(total.files, 3);
        assert_eq!(total.bytes, 10);
        assert_eq!(reports, 3); // one for each folder

        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn an_empty_folder_is_measured_and_a_missing_one_is_an_error() {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-empty-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        let measure = |folder: &Path| {
            let mut total = Total::default();
            let go_on = AtomicBool::new(false);
            measure_inside(folder, &mut total, &go_on, &mut |_| {}, |_, _| {}).map(|_| total.files)
        };
        assert_eq!(measure(&folder), Ok(0));

        fs::remove_dir_all(&folder).unwrap();
        let error = measure(&folder).unwrap_err();
        assert!(error.starts_with(&format!("{}: ", folder.display())));
    }

    #[cfg(unix)]
    #[test]
    fn a_folder_that_can_not_be_read_is_counted_as_skipped() {
        use std::os::unix::fs::PermissionsExt;
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-locked-{}", std::process::id()));
        let locked = folder.join("a/locked");
        fs::create_dir_all(&locked).unwrap();
        fs::write(folder.join("a/two.txt"), "123").unwrap();
        fs::set_permissions(&locked, fs::Permissions::from_mode(0o000)).unwrap();
        // WHY: the user root reads every folder (a container), so there is nothing to skip
        let is_locked = fs::read_dir(&locked).is_err();

        let mut total = Total::default();
        let mut inside = Vec::new();
        let result = measure_inside(
            &folder,
            &mut total,
            &AtomicBool::new(false),
            &mut |_| {},
            |_, size| inside.push((size.files, size.bytes, size.skipped)),
        );
        fs::set_permissions(&locked, fs::Permissions::from_mode(0o755)).unwrap();
        fs::remove_dir_all(&folder).unwrap();

        let skipped = if is_locked { 1 } else { 0 };
        assert_eq!(result, Ok(()));
        assert_eq!(inside, [(1, 3, skipped)]);
        assert_eq!(total.skipped, skipped);
    }

    #[test]
    fn a_stopped_job_counts_nothing_more() {
        let mut total = Total::default();
        add_folder(
            Path::new("/"),
            &mut total,
            &AtomicBool::new(true),
            &mut |_| {},
        );
        assert_eq!(total.files, 0);
    }
}
