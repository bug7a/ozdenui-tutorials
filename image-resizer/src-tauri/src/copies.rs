// Bismillah
//
// copies.rs - Small Copies
// THE JOB OF THE APP: small copies of photos, in a new folder beside the folder of the photos.
// The page starts it (ui/copies.js):
//   invoke("make_copies", { paths: ["/Users/me/Holiday"], target: { folderName, maxWidth, maxHeight, quality }, job: 1 })
// and listens to its events (job: the number the page gave, so it knows the events of its last job):
//   "copies-plan"     { job, folder, photos: [{ index, name, bytes }], others }   the photos that were found
//   "copies-working"  { job, index }                                           a photo is being made
//   "copies-photo"    { job, index, state, bytes, width, height, fromWidth, fromHeight, thumb, file, error }
//                      state: "made" (a new small copy), "kept" (already small: copied as it is), "failed"
//   "copies-done"     { job, folder, made, kept, failed, bytesBefore, bytesAfter, millis, stopped, error }
// invoke("stop_copies") stops it: the photo that is being made is finished, the others are not started.
// invoke("compare_picture", { job, index, side }) gives the compare view of the page a photo ("original") or its copy
// ("copy") of a job, as bytes: only the photos of the jobs of this app (Copies.pictures), never another path.
//
// THE PHOTOS OF THE USER ARE ONLY READ. Every file this job writes is inside the new folder, which is made here
// (create_dir: it fails when a folder of that name is there, so nothing is ever written over). A copy is written
// under a hidden name first and gets its name when it is whole: a quit in the middle leaves no broken photo.
//
// Started Date: December 2026

use base64::Engine;
use image::codecs::jpeg::JpegEncoder;
use image::codecs::png::{CompressionType, FilterType as PngFilter, PngEncoder};
use image::imageops::FilterType;
use image::{
    DynamicImage, ExtendedColorType, GenericImageView, ImageDecoder, ImageEncoder, ImageReader,
};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Instant;
use tauri::{AppHandle, Emitter, Manager, State};

/// The files that are read as photos (the case of the letters does not count)
const PHOTO_EXTENSIONS: [&str; 7] = ["jpg", "jpeg", "png", "webp", "tif", "tiff", "bmp"];
/// The photos of an iPhone: read by sips of macOS, which the system has
const HEIC_EXTENSIONS: [&str; 2] = ["heic", "heif"];
/// The files of a camera that are photos, but not ones this app can read: they get a row with the reason
const RAW_EXTENSIONS: [&str; 9] = [
    "dng", "cr2", "cr3", "nef", "arw", "raf", "orf", "rw2", "srw",
];
/// The size of the little picture of a row in the page (2x of the 44 px it is drawn in)
const THUMB_SIZE: u32 = 88;
const THUMB_QUALITY: u8 = 70;
/// WHY at most 4: each worker holds a whole photo in memory (a 48 MP photo is about 600 MB while it is made smaller)
const MAX_WORKERS: usize = 4;
/// The jobs whose photos can still be compared with their copies
const KEPT_JOBS: usize = 8;
/// The photo of the compare view is made at most this many times the size of its copy: the zoom of the page shows
/// the copy at 2 screen pixels for each of its pixels, and the photo as sharp as the screen can show it there
const COMPARE_ZOOM: u32 = 2;

/// Where the copies go: chosen in the page (ui/copies.js, TARGETS), checked here
#[derive(Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Target {
    folder_name: String, // "small for email": the new folder is "Holiday (small for email)"
    max_width: u32, // a copy fits in max_width x max_height, and is never made bigger than its photo
    max_height: u32,
    quality: u8, // the JPEG quality, 1 - 100
}

impl Target {
    fn check(&self) -> Result<(), String> {
        let is_plain_name = !self.folder_name.is_empty()
            && self.folder_name.len() <= 40
            && self
                .folder_name
                .chars()
                .all(|letter| letter.is_alphanumeric() || letter == ' ');
        if !is_plain_name {
            return Err(format!(
                "\"{}\" can not be a part of a folder name",
                self.folder_name
            ));
        }
        let sizes = [self.max_width, self.max_height];
        if sizes.iter().any(|size| !(100..=20_000).contains(size)) {
            return Err(format!(
                "{} x {} px is not a size for a photo",
                self.max_width, self.max_height
            ));
        }
        if !(30..=100).contains(&self.quality) {
            return Err(format!("{} is not a JPEG quality (30 - 100)", self.quality));
        }
        Ok(())
    }
}

/// The running job and the folders it made: kept by Tauri (.manage() in main.rs)
#[derive(Default)]
pub struct Copies {
    stop_flag: Mutex<Option<Arc<AtomicBool>>>,
    made_folders: Mutex<Vec<PathBuf>>, // show_folder opens only these
    // job -> its photos and their copies, in the order of the plan: compare_picture shows only these
    pictures: Mutex<BTreeMap<u32, Vec<Pair>>>,
}

/// A photo of a job and its copy (None: not made yet, or not made)
struct Pair {
    source: PathBuf,
    copy: Option<PathBuf>,
}

impl Copies {
    fn remember(&self, job: u32, photos: &[Photo]) {
        let pairs = photos
            .iter()
            .map(|photo| Pair {
                source: photo.source.clone(),
                copy: None,
            })
            .collect();
        let mut pictures = self.pictures.lock().unwrap();
        pictures.insert(job, pairs);
        // WHY: the page shows one job; a few more are kept for a page drawn again (theme.js)
        while pictures.len() > KEPT_JOBS {
            pictures.pop_first();
        }
    }

    fn set_copy(&self, job: u32, index: usize, copy: Option<PathBuf>) {
        let mut pictures = self.pictures.lock().unwrap();
        if let Some(pair) = pictures
            .get_mut(&job)
            .and_then(|pairs| pairs.get_mut(index))
        {
            pair.copy = copy;
        }
    }

    /// The photo and the copy of a row of the page, when the copy was made
    fn pair_of(&self, job: u32, index: usize) -> Result<(PathBuf, PathBuf), String> {
        let pictures = self.pictures.lock().unwrap();
        let pair = pictures
            .get(&job)
            .and_then(|pairs| pairs.get(index))
            .ok_or(format!(
                "photo {index} of job {job}: not a photo of Small Copies"
            ))?;
        let copy = pair.copy.clone().ok_or("This photo has no copy")?;
        Ok((pair.source.clone(), copy))
    }
}

/// A photo that was found, and where its copy goes
#[derive(Debug)]
struct Photo {
    source: PathBuf,
    name: String,       // the path under the dropped folder: "Day 2/IMG_0012.jpg"
    copy_stem: PathBuf, // the copy without its extension (it is .jpg or .png, known when the photo is read)
    bytes: u64,
    unreadable: Option<String>, // a file of a camera: why it can not be read
}

#[derive(Debug)]
struct Plan {
    folder: PathBuf, // the new folder: not made yet
    photos: Vec<Photo>,
    others: u64, // the files that are not photos: left out
}

#[derive(Clone, Serialize)]
struct PlanPhoto {
    index: usize,
    name: String,
    bytes: u64,
}

#[derive(Clone, Serialize)]
struct PlanEvent {
    job: u32,
    folder: String,
    photos: Vec<PlanPhoto>,
    others: u64,
}

#[derive(Clone, Serialize)]
struct WorkingEvent {
    job: u32,
    index: usize,
}

#[derive(Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
struct PhotoEvent {
    job: u32,
    index: usize,
    state: &'static str,
    bytes: u64,
    width: u32,
    height: u32,
    from_width: u32,
    from_height: u32,
    thumb: String, // a data: address of a small picture of the copy
    file: String,  // the name of the copy in the new folder
    error: Option<String>,
    #[serde(skip)]
    copy_path: Option<PathBuf>, // the whole path of the copy (for compare_picture, not sent)
}

#[derive(Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
struct DoneEvent {
    job: u32,
    folder: String,
    made: u64,
    kept: u64,
    failed: u64,
    bytes_before: u64,
    bytes_after: u64,
    millis: f64,
    stopped: bool,
    error: Option<String>,
}

/// Starts to make the copies and answers at once: the work goes on in a thread. A job that runs is stopped.
#[tauri::command]
pub fn make_copies(
    app: AppHandle,
    copies: State<Copies>,
    paths: Vec<String>,
    target: Target,
    job: u32,
) -> Result<(), String> {
    target.check()?;
    let stop = Arc::new(AtomicBool::new(false));
    let old_stop = copies.stop_flag.lock().unwrap().replace(stop.clone());
    if let Some(old_stop) = old_stop {
        old_stop.store(true, Ordering::SeqCst);
    }
    let paths: Vec<PathBuf> = paths.into_iter().map(PathBuf::from).collect();
    std::thread::spawn(move || run_job(&app, job, &paths, &target, &stop));
    Ok(())
}

/// Stops the running job. Its "copies-done" comes with stopped: true.
#[tauri::command]
pub fn stop_copies(copies: State<Copies>) {
    if let Some(stop) = copies.stop_flag.lock().unwrap().as_ref() {
        stop.store(true, Ordering::SeqCst);
    }
}

/// Opens a folder this app made in Finder (Explorer, the file manager), with the folder selected.
/// WHY only those: the page must not be a way to open any path of the computer.
#[tauri::command]
pub fn show_folder(copies: State<Copies>, path: String) -> Result<(), String> {
    let folder = PathBuf::from(&path);
    if !copies.made_folders.lock().unwrap().contains(&folder) {
        return Err(format!("{path}: not a folder of Small Copies"));
    }
    tauri_plugin_opener::reveal_item_in_dir(&folder).map_err(|error| format!("{path}: {error}"))
}

/// A picture of the compare view of the page (ui/compare.js), as bytes (an ArrayBuffer in the page):
/// side "copy": the file of the copy itself, as it is in the new folder (the page shows what was made, nothing more);
/// side "original": the photo, turned as the camera held it, made COMPARE_ZOOM times the size of the copy (never
/// bigger than it is), as a PNG: no loss of its own is added to the photo the copy is compared with.
// WHY async: reading and resizing a big photo takes a part of a second, the window must not wait
#[tauri::command(async)]
pub fn compare_picture(
    copies: State<'_, Copies>,
    job: u32,
    index: usize,
    side: String,
) -> Result<tauri::ipc::Response, String> {
    let (source, copy) = copies.pair_of(job, index)?;
    compare_bytes(&source, &copy, &side).map(tauri::ipc::Response::new)
}

/// The work of compare_picture without Tauri (the tests)
fn compare_bytes(source: &Path, copy: &Path, side: &str) -> Result<Vec<u8>, String> {
    let text = |path: &Path, error: &dyn std::fmt::Display| format!("{}: {error}", path.display());
    match side {
        "copy" => fs::read(copy).map_err(|error| text(copy, &error)),
        "original" => {
            let (copy_width, copy_height) =
                image::image_dimensions(copy).map_err(|error| text(copy, &error))?;
            let (picture, _) = read_photo(source)?;
            let shown = shrink(
                picture,
                copy_width * COMPARE_ZOOM,
                copy_height * COMPARE_ZOOM,
            );
            png_of(&shown)
        }
        _ => Err(format!("\"{side}\" is not a side (original, copy)")),
    }
}

/// A PNG made fast (the page reads it once): RGBA when the picture has transparency, else RGB
fn png_of(picture: &DynamicImage) -> Result<Vec<u8>, String> {
    let mut bytes = Vec::new();
    let encoder =
        PngEncoder::new_with_quality(&mut bytes, CompressionType::Fast, PngFilter::Adaptive);
    let (width, height) = picture.dimensions();
    let result = if has_transparency(picture) {
        let pixels = picture.to_rgba8();
        encoder.write_image(pixels.as_raw(), width, height, ExtendedColorType::Rgba8)
    } else {
        let pixels = picture.to_rgb8();
        encoder.write_image(pixels.as_raw(), width, height, ExtendedColorType::Rgb8)
    };
    result.map_err(|error| error.to_string())?;
    Ok(bytes)
}

fn run_job(app: &AppHandle, job: u32, paths: &[PathBuf], target: &Target, stop: &AtomicBool) {
    let started = Instant::now();
    let mut done = DoneEvent {
        job,
        ..Default::default()
    };

    let result = plan_copies(paths, &target.folder_name).and_then(|plan| {
        done.folder = plan.folder.display().to_string();
        let photos = plan
            .photos
            .iter()
            .enumerate()
            .map(|(index, photo)| PlanPhoto {
                index,
                name: photo.name.clone(),
                bytes: photo.bytes,
            })
            .collect();
        let _ = app.emit(
            "copies-plan",
            PlanEvent {
                job,
                folder: done.folder.clone(),
                photos,
                others: plan.others,
            },
        );
        if plan.photos.is_empty() {
            return Err("No photos were found (JPEG, PNG, WebP, TIFF, BMP or HEIC)".to_string());
        }
        let folder = make_new_folder(&plan.folder)?;
        // WHY: the folder may have got a number (" 2") when one of its name was made a moment ago
        done.folder = folder.display().to_string();
        let copies = app.state::<Copies>();
        copies.made_folders.lock().unwrap().push(folder.clone());
        let photos = with_folder(plan.photos, &plan.folder, &folder);
        copies.remember(job, &photos);
        make_all(&photos, target, stop, &mut done, |event| {
            let _ = match event {
                Progress::Working(index) => app.emit("copies-working", WorkingEvent { job, index }),
                Progress::Photo(photo) => {
                    let state = app.state::<Copies>();
                    state.set_copy(job, photo.index, photo.copy_path.clone());
                    app.emit("copies-photo", photo)
                }
            };
        });
        // WHY remove_dir: it removes only an empty folder (a job stopped before its first copy)
        if fs::remove_dir(&folder).is_ok() {
            done.folder = String::new();
        }
        Ok(())
    });

    done.error = result.err();
    done.millis = started.elapsed().as_secs_f64() * 1000.0;
    done.stopped = stop.load(Ordering::Relaxed);
    let _ = app.emit("copies-done", done);
}

/// The copies go into this folder in place of the planned one (a number was added to its name)
fn with_folder(photos: Vec<Photo>, planned: &Path, folder: &Path) -> Vec<Photo> {
    photos
        .into_iter()
        .map(|mut photo| {
            if let Ok(rest) = photo.copy_stem.strip_prefix(planned) {
                photo.copy_stem = folder.join(rest);
            }
            photo
        })
        .collect()
}

enum Progress {
    Working(usize),
    Photo(PhotoEvent),
}

/// Makes the copies in a few threads; on_progress gets every step. The work of run_job without Tauri (the tests).
fn make_all(
    photos: &[Photo],
    target: &Target,
    stop: &AtomicBool,
    done: &mut DoneEvent,
    on_progress: impl Fn(Progress) + Sync,
) {
    let next = AtomicUsize::new(0);
    let totals = Mutex::new(std::mem::take(done));
    let cores = std::thread::available_parallelism().map_or(1, |count| count.get());
    let workers = (cores / 2).clamp(1, MAX_WORKERS).min(photos.len());

    std::thread::scope(|scope| {
        for _ in 0..workers {
            scope.spawn(|| loop {
                if stop.load(Ordering::Relaxed) {
                    return;
                }
                let index = next.fetch_add(1, Ordering::SeqCst);
                let Some(photo) = photos.get(index) else {
                    return;
                };
                on_progress(Progress::Working(index));
                let mut event = make_copy(photo, target);
                event.index = index;
                event.job = totals.lock().unwrap().job;
                {
                    let mut totals = totals.lock().unwrap();
                    match event.state {
                        "made" => totals.made += 1,
                        "kept" => totals.kept += 1,
                        _ => totals.failed += 1,
                    }
                    if event.error.is_none() {
                        totals.bytes_before += photo.bytes;
                        totals.bytes_after += event.bytes;
                    }
                }
                on_progress(Progress::Photo(event));
            });
        }
    });
    *done = totals.into_inner().unwrap();
}

// *** THE PLAN: which photos, and where their copies go

/// One folder dropped: the new folder is beside it ("Holiday" -> "Holiday (small for email)") and has its folders.
/// Photos (and folders) dropped: the new folder is beside the folder they are in.
fn plan_copies(paths: &[PathBuf], folder_name: &str) -> Result<Plan, String> {
    let first = paths.first().ok_or("Nothing was dropped")?;
    for path in paths {
        fs::symlink_metadata(path).map_err(|error| format!("{}: {error}", path.display()))?;
    }
    let is_one_folder = paths.len() == 1 && first.is_dir();
    let home = if is_one_folder {
        first.clone()
    } else {
        first
            .parent()
            .ok_or("A photo must be in a folder")?
            .to_path_buf()
    };
    let (Some(beside), Some(home_name)) = (home.parent(), home.file_name()) else {
        return Err(format!(
            "{}: the top of a drive has no place beside it; put the photos into a folder first",
            home.display()
        ));
    };
    let folder = free_folder_name(
        beside,
        &format!("{} ({folder_name})", home_name.to_string_lossy()),
    );

    let mut plan = Plan {
        folder: folder.clone(),
        photos: Vec::new(),
        others: 0,
    };
    let mut taken = HashSet::new();
    if is_one_folder {
        add_folder(&home, Path::new(""), &mut plan, &mut taken);
    } else {
        for path in paths {
            let name = PathBuf::from(path.file_name().unwrap_or_default());
            if path.is_dir() {
                add_folder(path, &name, &mut plan, &mut taken);
            } else {
                add_file(path, &name, &mut plan, &mut taken);
            }
        }
    }
    Ok(plan)
}

/// "Holiday (small for email)", or "Holiday (small for email) 2" when that one is there
fn free_folder_name(beside: &Path, name: &str) -> PathBuf {
    let mut number = 1;
    loop {
        let candidate = if number == 1 {
            name.to_string()
        } else {
            format!("{name} {number}")
        };
        let path = beside.join(candidate);
        // WHY symlink_metadata: a broken link with this name is there too
        if fs::symlink_metadata(&path).is_err() {
            return path;
        }
        number += 1;
    }
}

/// The new folder, made now. WHY create_dir: it fails when the folder is there, so no file of it is written over
fn make_new_folder(planned: &Path) -> Result<PathBuf, String> {
    let (Some(beside), Some(name)) = (planned.parent(), planned.file_name()) else {
        return Err(format!("{}: not a folder", planned.display()));
    };
    let name = name.to_string_lossy().to_string();
    let mut folder = planned.to_path_buf();
    for _ in 0..1000 {
        match fs::create_dir(&folder) {
            Ok(()) => return Ok(folder),
            Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => {
                folder = free_folder_name(beside, &name);
            }
            Err(error) => {
                return Err(format!(
                    "The new folder could not be made in {}: {error}",
                    beside.display()
                ))
            }
        }
    }
    Err(format!("{}: no free name", planned.display()))
}

/// WHY: a folder of copies made before (dropped with its parent) is not copied again
fn is_folder_of_copies(name: &str) -> bool {
    let name = name.trim_end_matches(|letter: char| letter.is_ascii_digit() || letter == ' ');
    name.ends_with(')') && (name.contains(" (small for ") || name.contains(" (for a "))
}

fn add_folder(folder: &Path, relative: &Path, plan: &mut Plan, taken: &mut HashSet<String>) {
    let Ok(items) = fs::read_dir(folder) else {
        plan.others += 1;
        return;
    };
    let mut items: Vec<_> = items.flatten().collect();
    // WHY: the rows of the page in the order of Finder, not of the disk
    items.sort_by_key(|item| item.file_name().to_string_lossy().to_lowercase());
    for item in items {
        let name = item.file_name().to_string_lossy().to_string();
        // WHY: hidden files (.DS_Store) and links (DirEntry::file_type does not follow them) are left out
        let Ok(kind) = item.file_type() else { continue };
        if name.starts_with('.') || kind.is_symlink() {
            continue;
        }
        if kind.is_dir() {
            if !is_folder_of_copies(&name) {
                add_folder(&item.path(), &relative.join(&name), plan, taken);
            }
        } else if kind.is_file() {
            add_file(&item.path(), &relative.join(&name), plan, taken);
        }
    }
}

fn extension_of(path: &Path) -> String {
    path.extension()
        .map(|it| it.to_string_lossy().to_lowercase())
        .unwrap_or_default()
}

fn add_file(path: &Path, relative: &Path, plan: &mut Plan, taken: &mut HashSet<String>) {
    let extension = extension_of(path);
    let is_raw = RAW_EXTENSIONS.contains(&extension.as_str());
    let is_photo = PHOTO_EXTENSIONS.contains(&extension.as_str())
        || HEIC_EXTENSIONS.contains(&extension.as_str());
    if !is_photo && !is_raw {
        plan.others += 1;
        return;
    }
    let unreadable = if is_raw {
        Some(format!(
            "A raw file of a camera ({}) can not be read: export it as a JPEG first",
            extension.to_uppercase()
        ))
    } else if HEIC_EXTENSIONS.contains(&extension.as_str()) && !cfg!(target_os = "macos") {
        Some("HEIC photos can be read only on a Mac: export it as a JPEG first".to_string())
    } else {
        None
    };
    plan.photos.push(Photo {
        source: path.to_path_buf(),
        name: relative.to_string_lossy().to_string(),
        copy_stem: plan.folder.join(free_stem(relative, taken)),
        bytes: fs::metadata(path).map_or(0, |it| it.len()),
        unreadable,
    });
}

/// "Day 2/IMG_1" without an extension, free in the new folder: a.jpg and a.png get "a" and "a (2)"
fn free_stem(relative: &Path, taken: &mut HashSet<String>) -> PathBuf {
    let stem = relative
        .file_stem()
        .unwrap_or_default()
        .to_string_lossy()
        .to_string();
    let parent = relative.parent().unwrap_or(Path::new(""));
    let mut number = 1;
    loop {
        let name = if number == 1 {
            stem.clone()
        } else {
            format!("{stem} ({number})")
        };
        let candidate = parent.join(&name);
        // WHY lower case: "A.jpg" and "a.jpg" are one file on macOS and Windows
        if taken.insert(candidate.to_string_lossy().to_lowercase()) {
            return candidate;
        }
        number += 1;
    }
}

// *** ONE COPY

/// Reads the photo, makes it fit the target and writes it into the new folder
fn make_copy(photo: &Photo, target: &Target) -> PhotoEvent {
    let mut event = PhotoEvent {
        state: "failed",
        ..Default::default()
    };
    if let Some(reason) = &photo.unreadable {
        event.error = Some(reason.clone());
        return event;
    }
    if let Err(error) = try_make_copy(photo, target, &mut event) {
        event.state = "failed";
        event.error = Some(error);
    }
    event
}

fn try_make_copy(photo: &Photo, target: &Target, event: &mut PhotoEvent) -> Result<(), String> {
    let (picture, icc) = read_photo(&photo.source)?;
    let (width, height) = picture.dimensions();
    let (new_width, new_height) = fit(width, height, target.max_width, target.max_height);
    event.from_width = width;
    event.from_height = height;

    let small = shrink(picture, target.max_width, target.max_height);
    let keeps_transparency = has_transparency(&small);
    let encoded = encode(&small, keeps_transparency, target.quality, icc.as_deref())?;

    let is_same_size = (new_width, new_height) == (width, height);
    if is_same_size && encoded.len() as u64 >= photo.bytes {
        // Already small: a new copy would be bigger, so the photo is copied as it is
        let copy = with_extension(&photo.copy_stem, &extension_of(&photo.source));
        write_whole(
            &copy,
            &fs::read(&photo.source).map_err(|error| error.to_string())?,
        )?;
        event.state = "kept";
        event.bytes = photo.bytes;
        event.file = file_name_of(&copy);
        event.copy_path = Some(copy);
    } else {
        let copy = with_extension(
            &photo.copy_stem,
            if keeps_transparency { "png" } else { "jpg" },
        );
        write_whole(&copy, &encoded)?;
        event.state = "made";
        event.bytes = encoded.len() as u64;
        event.file = file_name_of(&copy);
        event.copy_path = Some(copy);
    }
    event.width = new_width;
    event.height = new_height;
    event.thumb = thumb_of(&small, keeps_transparency);
    Ok(())
}

fn file_name_of(path: &Path) -> String {
    path.file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .to_string()
}

fn with_extension(stem: &Path, extension: &str) -> PathBuf {
    let mut name = stem.as_os_str().to_owned();
    name.push(".");
    name.push(extension);
    PathBuf::from(name)
}

/// The photo made to fit max_width x max_height (a smaller one is given back as it is).
/// pub(crate): examples/blind-test.rs makes its copies with it, so the test shows what the app makes.
pub(crate) fn shrink(picture: DynamicImage, max_width: u32, max_height: u32) -> DynamicImage {
    let (width, height) = picture.dimensions();
    let (new_width, new_height) = fit(width, height, max_width, max_height);
    if (new_width, new_height) == (width, height) {
        return picture;
    }
    // WHY Lanczos3: the sharpest of the filters for a photo made many times smaller
    picture.resize_exact(new_width, new_height, FilterType::Lanczos3)
}

/// The size inside max_width x max_height with the shape of the photo; a smaller photo keeps its size
fn fit(width: u32, height: u32, max_width: u32, max_height: u32) -> (u32, u32) {
    let scale = (max_width as f64 / width as f64).min(max_height as f64 / height as f64);
    if scale >= 1.0 {
        return (width, height);
    }
    let side = |size: u32| ((size as f64 * scale).round() as u32).max(1);
    (side(width), side(height))
}

/// The photo turned as the camera held it (the orientation of EXIF), and its color profile
pub(crate) fn read_photo(path: &Path) -> Result<(DynamicImage, Option<Vec<u8>>), String> {
    if HEIC_EXTENSIONS.contains(&extension_of(path).as_str()) {
        return read_heic(path);
    }
    let text = |error: image::ImageError| error.to_string();
    let reader = ImageReader::open(path).map_err(|error| error.to_string())?;
    // WHY guessed: a photo whose extension is not its kind (a PNG named .jpg) is still read
    let mut decoder = reader
        .with_guessed_format()
        .map_err(|error| error.to_string())?
        .into_decoder()
        .map_err(text)?;
    let orientation = decoder.orientation().map_err(text)?;
    let icc = decoder.icc_profile().ok().flatten();
    let mut picture = DynamicImage::from_decoder(decoder).map_err(text)?;
    picture.apply_orientation(orientation);
    Ok((picture, icc))
}

/// HEIC (iPhone): sips of macOS writes a JPEG of best quality into the temporary folder, which is read, then deleted
#[cfg(target_os = "macos")]
fn read_heic(path: &Path) -> Result<(DynamicImage, Option<Vec<u8>>), String> {
    static NUMBER: AtomicUsize = AtomicUsize::new(0);
    let number = NUMBER.fetch_add(1, Ordering::SeqCst);
    let temporary =
        std::env::temp_dir().join(format!("small-copies-{}-{number}.jpg", std::process::id()));
    let output = std::process::Command::new("/usr/bin/sips")
        .args(["-s", "format", "jpeg", "-s", "formatOptions", "best"])
        .arg(path)
        .arg("--out")
        .arg(&temporary)
        .output()
        .map_err(|error| format!("sips: {error}"))?;
    let result = if output.status.success() {
        read_photo(&temporary)
    } else {
        Err("This HEIC photo could not be read".to_string())
    };
    let _ = fs::remove_file(&temporary);
    result
}

#[cfg(not(target_os = "macos"))]
fn read_heic(_path: &Path) -> Result<(DynamicImage, Option<Vec<u8>>), String> {
    Err("HEIC photos can be read only on a Mac".to_string())
}

/// A pixel that is not opaque: the copy is a PNG, else the transparent parts would be black in a JPEG
fn has_transparency(picture: &DynamicImage) -> bool {
    if !picture.color().has_alpha() {
        return false;
    }
    picture.to_rgba8().pixels().any(|pixel| pixel.0[3] < 255)
}

/// A JPEG (the quality of the target) with the color profile of the photo, or a PNG that keeps transparency.
/// WHY nothing else of the photo: the place (GPS), the camera and the time are left out of the copy.
pub(crate) fn encode(
    picture: &DynamicImage,
    as_png: bool,
    quality: u8,
    icc: Option<&[u8]>,
) -> Result<Vec<u8>, String> {
    let mut bytes = Vec::new();
    let (width, height) = picture.dimensions();
    if as_png {
        let pixels = picture.to_rgba8();
        let mut encoder =
            PngEncoder::new_with_quality(&mut bytes, CompressionType::Best, PngFilter::Adaptive);
        if let Some(icc) = icc {
            let _ = encoder.set_icc_profile(icc.to_vec());
        }
        encoder
            .write_image(pixels.as_raw(), width, height, ExtendedColorType::Rgba8)
            .map_err(|error| error.to_string())?;
    } else {
        let pixels = picture.to_rgb8();
        let mut encoder = JpegEncoder::new_with_quality(&mut bytes, quality);
        if let Some(icc) = icc {
            let _ = encoder.set_icc_profile(icc.to_vec());
        }
        encoder
            .write_image(pixels.as_raw(), width, height, ExtendedColorType::Rgb8)
            .map_err(|error| error.to_string())?;
    }
    Ok(bytes)
}

/// Writes under a hidden name, then gives the file its name: there is never a half photo with the name of a copy
fn write_whole(path: &Path, bytes: &[u8]) -> Result<(), String> {
    let folder = path.parent().ok_or("no folder")?;
    fs::create_dir_all(folder).map_err(|error| format!("{}: {error}", folder.display()))?;
    let partial = folder.join(format!(".{}.part", file_name_of(path)));
    let text = |error: std::io::Error| format!("{}: {error}", path.display());
    fs::write(&partial, bytes).map_err(text)?;
    // WHY a check: the name was free when it was planned; a file put there since is not written over
    if fs::symlink_metadata(path).is_ok() {
        let _ = fs::remove_file(&partial);
        return Err(format!(
            "{}: a file with this name is there",
            path.display()
        ));
    }
    fs::rename(&partial, path).map_err(text)
}

/// The little square picture of a row: the middle of the copy
fn thumb_of(picture: &DynamicImage, as_png: bool) -> String {
    let thumb = picture.resize_to_fill(THUMB_SIZE, THUMB_SIZE, FilterType::Triangle);
    let Ok(bytes) = encode(&thumb, as_png, THUMB_QUALITY, None) else {
        return String::new();
    };
    let kind = if as_png { "png" } else { "jpeg" };
    format!(
        "data:image/{kind};base64,{}",
        base64::engine::general_purpose::STANDARD.encode(bytes)
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{Rgb, RgbImage, Rgba, RgbaImage};

    fn email() -> Target {
        Target {
            folder_name: "small for email".into(),
            max_width: 1600,
            max_height: 1600,
            quality: 75,
        }
    }

    fn test_folder(name: &str) -> PathBuf {
        let folder =
            std::env::temp_dir().join(format!("small-copies-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&folder);
        fs::create_dir_all(&folder).unwrap();
        folder
    }

    /// A photo with some detail, so its JPEG is not tiny
    fn write_photo(path: &Path, width: u32, height: u32) {
        let picture = RgbImage::from_fn(width, height, |x, y| {
            Rgb([
                (x * 7 % 256) as u8,
                (y * 5 % 256) as u8,
                ((x ^ y) % 256) as u8,
            ])
        });
        picture.save(path).unwrap();
    }

    fn run(paths: &[PathBuf], target: &Target) -> (Plan, Vec<PhotoEvent>, DoneEvent) {
        let plan = plan_copies(paths, &target.folder_name).unwrap();
        let folder = make_new_folder(&plan.folder).unwrap();
        let photos = with_folder(plan.photos, &plan.folder, &folder);
        let events = Mutex::new(Vec::new());
        let mut done = DoneEvent::default();
        make_all(
            &photos,
            target,
            &AtomicBool::new(false),
            &mut done,
            |progress| {
                if let Progress::Photo(event) = progress {
                    events.lock().unwrap().push(event);
                }
            },
        );
        let mut events = events.into_inner().unwrap();
        events.sort_by_key(|event| event.index);
        (
            Plan {
                folder,
                photos,
                others: plan.others,
            },
            events,
            done,
        )
    }

    #[test]
    fn a_size_fits_the_target_and_a_photo_is_never_made_bigger() {
        assert_eq!(fit(4032, 3024, 1600, 1600), (1600, 1200));
        assert_eq!(fit(3024, 4032, 1600, 1600), (1200, 1600));
        assert_eq!(fit(6000, 4000, 3840, 2160), (3240, 2160));
        assert_eq!(fit(4000, 6000, 3840, 2160), (1440, 2160));
        assert_eq!(fit(800, 600, 1600, 1600), (800, 600));
    }

    #[test]
    fn a_folder_of_copies_is_known_by_its_name() {
        assert!(is_folder_of_copies("Holiday (small for email)"));
        assert!(is_folder_of_copies("Holiday (small for the web) 3"));
        assert!(is_folder_of_copies("Holiday (for a big screen)"));
        assert!(!is_folder_of_copies("Holiday (2024)"));
    }

    #[test]
    fn the_new_folder_is_beside_and_the_photos_are_only_read() {
        let root = test_folder("beside");
        let holiday = root.join("Holiday");
        fs::create_dir_all(holiday.join("Day 2")).unwrap();
        write_photo(&holiday.join("big.jpg"), 3200, 2400);
        write_photo(&holiday.join("big.png"), 400, 300); // the same name: its copy gets "big (2)"
        write_photo(&holiday.join("Day 2/small.jpg"), 640, 480);
        fs::write(holiday.join("notes.txt"), "not a photo").unwrap();
        fs::write(holiday.join("raw.nef"), "a camera file").unwrap();
        fs::create_dir_all(root.join("Holiday (small for email)")).unwrap(); // made before: the new one is " 2"
        let before: Vec<_> = ["big.jpg", "big.png", "Day 2/small.jpg"]
            .iter()
            .map(|name| fs::read(holiday.join(name)).unwrap())
            .collect();

        let (plan, events, done) = run(std::slice::from_ref(&holiday), &email());

        assert_eq!(plan.folder, root.join("Holiday (small for email) 2"));
        assert_eq!(plan.others, 1);
        let names: Vec<_> = plan
            .photos
            .iter()
            .map(|photo| photo.name.as_str())
            .collect();
        assert_eq!(
            names,
            [
                "big.jpg",
                "big.png",
                &format!("Day 2{}small.jpg", std::path::MAIN_SEPARATOR),
                "raw.nef"
            ]
        );
        assert_eq!(
            (events[0].state, events[0].width, events[0].height),
            ("made", 1600, 1200)
        );
        assert!(
            events[0].bytes < plan.photos[0].bytes
                && events[0].thumb.starts_with("data:image/jpeg;base64,")
        );
        assert_eq!(events[1].file, "big (2).jpg");
        assert_eq!((events[2].width, events[2].height), (640, 480));
        assert_eq!(events[3].state, "failed");
        assert_eq!((done.made + done.kept, done.failed), (3, 1));
        assert!(
            plan.folder.join("big.jpg").is_file()
                && plan.folder.join("Day 2").join(&events[2].file).is_file()
        );

        let after: Vec<_> = ["big.jpg", "big.png", "Day 2/small.jpg"]
            .iter()
            .map(|name| fs::read(holiday.join(name)).unwrap())
            .collect();
        assert!(before == after, "a photo of the user was changed");
        let in_holiday: Vec<_> = fs::read_dir(&holiday)
            .unwrap()
            .flatten()
            .map(|item| item.file_name())
            .collect();
        assert_eq!(
            in_holiday.len(),
            5,
            "a file was written into the folder of the user"
        );
        fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn dropped_photos_go_beside_their_folder_and_transparency_is_kept() {
        let root = test_folder("files");
        let shots = root.join("Shots");
        fs::create_dir_all(&shots).unwrap();
        let logo = RgbaImage::from_fn(2400, 1200, |x, _| {
            Rgba([200, 30, 30, if x < 1200 { 0 } else { 255 }])
        });
        logo.save(shots.join("logo.png")).unwrap();

        let (plan, events, _) = run(&[shots.join("logo.png")], &email());

        assert_eq!(plan.folder, root.join("Shots (small for email)"));
        assert_eq!(
            (events[0].file.as_str(), events[0].width, events[0].height),
            ("logo.png", 1600, 800)
        );
        let copy = image::open(plan.folder.join("logo.png")).unwrap();
        assert_eq!(copy.to_rgba8().get_pixel(10, 10).0[3], 0);
        fs::remove_dir_all(&root).unwrap();
    }

    // A HEIC photo (iPhone) is read through sips of macOS, and its copy is a JPEG of the target size
    #[cfg(target_os = "macos")]
    #[test]
    fn a_heic_photo_is_copied_on_a_mac() {
        let root = test_folder("heic");
        let source = root.join("source.jpg");
        write_photo(&source, 2400, 1800);
        // WHY in a folder of root: the new folder is beside the folder of the photo, so it is in root too
        fs::create_dir_all(root.join("Phone")).unwrap();
        let heic = root.join("Phone").join("IMG_0001.HEIC");
        let made = std::process::Command::new("/usr/bin/sips")
            .args(["-s", "format", "heic"])
            .arg(&source)
            .arg("--out")
            .arg(&heic)
            .output()
            .unwrap();
        fs::remove_file(&source).unwrap();
        if !made.status.success() {
            // (a Mac without a HEIC encoder: nothing to try)
            fs::remove_dir_all(&root).unwrap();
            return;
        }
        let (plan, events, _) = run(std::slice::from_ref(&heic), &email());
        assert_eq!(events[0].error, None);
        assert_eq!(
            (events[0].state, events[0].width, events[0].height),
            ("made", 1600, 1200)
        );
        assert!(plan.folder.join("IMG_0001.jpg").is_file());
        fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn the_compare_view_gets_the_copy_as_it_is_and_the_photo_at_twice_its_size() {
        let root = test_folder("compare");
        let shots = root.join("Shots");
        fs::create_dir_all(&shots).unwrap();
        write_photo(&shots.join("big.jpg"), 4000, 3000);
        write_photo(&shots.join("small.jpg"), 640, 480);
        let (plan, events, _) = run(&[shots.join("big.jpg"), shots.join("small.jpg")], &email());
        let big_copy = plan.folder.join(&events[0].file);
        let small_copy = plan.folder.join(&events[1].file);

        let copy = compare_bytes(&shots.join("big.jpg"), &big_copy, "copy").unwrap();
        assert_eq!(
            copy,
            fs::read(&big_copy).unwrap(),
            "the copy is sent as its file"
        );
        let original = compare_bytes(&shots.join("big.jpg"), &big_copy, "original").unwrap();
        let shown =
            image::load_from_memory_with_format(&original, image::ImageFormat::Png).unwrap();
        assert_eq!(shown.dimensions(), (3200, 2400));
        // A photo smaller than twice its copy is sent at its own size, never bigger
        let original = compare_bytes(&shots.join("small.jpg"), &small_copy, "original").unwrap();
        assert_eq!(
            image::load_from_memory(&original).unwrap().dimensions(),
            (640, 480)
        );
        assert!(compare_bytes(&shots.join("big.jpg"), &big_copy, "other").is_err());

        // Only the photos of a job of the app, once their copy is made
        let copies = Copies::default();
        copies.remember(7, &plan.photos);
        assert_eq!(
            copies.pair_of(7, 0),
            Err("This photo has no copy".to_string())
        );
        copies.set_copy(7, 0, Some(big_copy.clone()));
        assert_eq!(copies.pair_of(7, 0), Ok((shots.join("big.jpg"), big_copy)));
        assert!(copies.pair_of(8, 0).is_err() && copies.pair_of(7, 5).is_err());
        fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn a_stopped_job_makes_nothing_more_and_a_bad_target_is_refused() {
        let root = test_folder("stop");
        write_photo(&root.join("a.jpg"), 300, 200);
        let plan = plan_copies(&[root.join("a.jpg")], "small for email").unwrap();
        let mut done = DoneEvent::default();
        make_all(
            &plan.photos,
            &email(),
            &AtomicBool::new(true),
            &mut done,
            |_| {},
        );
        assert_eq!(done.made + done.kept + done.failed, 0);
        fs::remove_dir_all(&root).unwrap();

        let mut bad = email();
        bad.folder_name = "../x".into();
        assert!(bad.check().is_err());
        bad = email();
        bad.quality = 5;
        assert!(bad.check().is_err());
        assert!(email().check().is_ok());
    }
}
