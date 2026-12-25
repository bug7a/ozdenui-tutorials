// Bismillah
//
// files.rs - Notes
// THE FOLDER OF THE NOTES: the person chooses it in the folder dialog of the system, Rust keeps it, and the page reads
// the .md files that are right in it. Nothing else.
// WHY the page never names a folder or a path: it asks for "the notes" and for a note by its file name, and Rust
// checks the name. So the page can read only the notes of the folder the person chose, also a page that goes wrong.
//   list_notes()            the notes of the kept folder (null: no folder is chosen yet)
//   choose_notes_folder()   the folder dialog; the chosen folder is kept and listed (null: Cancel)
//   read_note(name)         the whole text of a note of the folder, and its time on the disk
//   save_note(name, text, modified)   writes the text into the note; only when the file is still the one the page read
//   create_note(name, text) a new note; only when no file has its name
// What is a note: a file (not a folder, not a link) right in the folder (not in a folder inside it), whose name ends
// with .md and does not start with a dot (._name.md: the files macOS writes next to a file on some drives).
// THE RULES OF WRITING: the app never deletes or renames a file, and never makes a file in place of one that is there.
// save_note writes only into a note that is there (it does not make one), and not into a note that another program
// changed after the page read it (its time on the disk is not the one the page knows): that change would be lost.
// create_note makes the file only when its name is free (create_new: the system checks it in the same step).
//
// Started Date: December 2026

use serde::Serialize;
use std::fs;
use std::io::{ErrorKind, Read, Write};
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;
use tauri::{AppHandle, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

// The file of the chosen folder, in the settings folder of the app (next to the theme)
pub const FOLDER_FILE: &str = "notes-folder";
const NOTE_EXTENSION: &str = "md";
// WHY a limit: the page gets the first part of every note at once (its title, its first words, its search)
const MAX_NOTES: usize = 10_000;
const HEAD_BYTES: u64 = 4096;
// WHY: a note is a text; a file of more is not opened in the editor
const MAX_NOTE_BYTES: u64 = 8 * 1024 * 1024;

/// A note of the list. Its fields reach JavaScript in camelCase (isWhole).
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NoteFile {
    name: String,   // "groceries.md": the page reads the note with it
    modified: u64,  // milliseconds since 1970, like a JavaScript Date (0: unknown)
    head: String,   // the first HEAD_BYTES of the text
    is_whole: bool, // the head is the whole text
}

/// The answer of read_note
#[derive(Debug, Serialize)]
pub struct NoteText {
    pub text: String,
    pub modified: u64, // its time on the disk: save_note gets it back
}

/// The answer of save_note. In the page: { status: "saved", name, modified }, { status: "changedOnDisk" } or
/// { status: "missing" }. WHY not an Err: the page lets the person choose what happens to the text (open the text of
/// the file, or keep it as a new note), so it must know which one it is.
#[derive(Debug, PartialEq, Serialize)]
#[serde(tag = "status", rename_all = "camelCase")]
pub enum SaveAnswer {
    Saved { name: String, modified: u64 },
    // another program changed the file after the page read it: nothing was written
    ChangedOnDisk,
    // the file is not there any more (deleted or renamed by another program): nothing was made in its place
    Missing,
}

/// The answer of create_note
#[derive(Debug, Serialize)]
pub struct SavedNote {
    pub name: String,
    pub modified: u64, // the new time on the disk: the next save_note gets it back
}

/// The answer of list_notes and choose_notes_folder
#[derive(Serialize)]
pub struct NotesFolder {
    name: String,         // the name of the folder
    path: String,         // shown to the person, never sent back
    notes: Vec<NoteFile>, // the newest first; at most MAX_NOTES
    total: usize,         // all the notes (more than notes.len() when the list is cut)
}

#[cfg(not(feature = "window-check"))]
fn settings_folder(app: &AppHandle) -> Result<PathBuf, String> {
    crate::theme::settings_folder(app)
}

// WHY another folder: the window check must not read or change the folder of the person
#[cfg(feature = "window-check")]
fn settings_folder(_app: &AppHandle) -> Result<PathBuf, String> {
    Ok(crate::check::settings_folder())
}

/// The folder chosen at a last run. None: nothing was chosen yet
fn kept_folder(app: &AppHandle) -> Option<PathBuf> {
    let file = settings_folder(app).ok()?.join(FOLDER_FILE);
    let text = fs::read_to_string(file).ok()?;
    let path = text.trim();
    (!path.is_empty()).then(|| PathBuf::from(path))
}

fn keep_folder(app: &AppHandle, folder: &Path) -> Result<(), String> {
    let settings = settings_folder(app)?;
    let file = settings.join(FOLDER_FILE);
    fs::create_dir_all(&settings)
        .and_then(|_| fs::write(&file, folder.to_string_lossy().as_bytes()))
        .map_err(|error| format!("{}: {error}", file.display()))
}

/// The notes of the kept folder. None: no folder is chosen yet.
// WHY async: Tauri runs it off the main thread, so a big folder does not stop the window
#[tauri::command(async)]
pub fn list_notes(app: AppHandle) -> Result<Option<NotesFolder>, String> {
    match kept_folder(&app) {
        Some(folder) => read_notes_folder(&folder).map(Some),
        None => Ok(None),
    }
}

/// The folder dialog of the system, over the window. A folder that is chosen is kept and listed. None: Cancel
// WHY async: the dialog waits for the person, the window must not
#[tauri::command(async)]
pub fn choose_notes_folder(
    app: AppHandle,
    window: WebviewWindow,
) -> Result<Option<NotesFolder>, String> {
    let mut dialog = app
        .dialog()
        .file()
        .set_title("The folder of your notes")
        .set_parent(&window);
    if let Some(folder) = kept_folder(&app) {
        dialog = dialog.set_directory(folder);
    }
    let Some(chosen) = dialog.blocking_pick_folder() else {
        return Ok(None);
    };
    let folder = chosen.into_path().map_err(|error| error.to_string())?;
    // WHY read first: a folder that can not be read is not kept, and the last one stays
    let notes = read_notes_folder(&folder)?;
    keep_folder(&app, &folder)?;
    Ok(Some(notes))
}

/// The whole text of a note of the kept folder, by its file name ("groceries.md")
#[tauri::command(async)]
pub fn read_note(app: AppHandle, name: String) -> Result<NoteText, String> {
    read_note_in(&folder_of_notes(&app)?, &name)
}

/// Writes the text into the note. modified: its time on the disk when the page read it (read_note, list_notes) or
/// saved it the last time (save_note)
#[tauri::command(async)]
pub fn save_note(
    app: AppHandle,
    name: String,
    text: String,
    modified: u64,
) -> Result<SaveAnswer, String> {
    save_note_in(&folder_of_notes(&app)?, &name, &text, modified)
}

/// A new note in the folder, with its first text
#[tauri::command(async)]
pub fn create_note(app: AppHandle, name: String, text: String) -> Result<SavedNote, String> {
    create_note_in(&folder_of_notes(&app)?, &name, &text)
}

fn folder_of_notes(app: &AppHandle) -> Result<PathBuf, String> {
    kept_folder(app).ok_or_else(|| "No folder of notes is chosen".to_string())
}

/// The work of list_notes, without Tauri: the tests below call it (cargo test)
pub fn read_notes_folder(folder: &Path) -> Result<NotesFolder, String> {
    let items = fs::read_dir(folder).map_err(|error| format!("{}: {error}", folder.display()))?;

    let mut found: Vec<(String, u64)> = items
        .filter_map(|item| item.ok())
        .filter_map(|item| note_name_and_time(&item))
        .collect();
    found.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    let total = found.len();
    found.truncate(MAX_NOTES);

    let notes = found
        .into_iter()
        .filter_map(|(name, modified)| read_head(&folder.join(&name), name, modified))
        .collect();

    Ok(NotesFolder {
        name: folder.file_name().map_or_else(
            || folder.display().to_string(),
            |name| name.to_string_lossy().into_owned(),
        ),
        path: folder.display().to_string(),
        notes,
        total,
    })
}

/// The name and the time of a note of the folder; None for everything that is not a note
fn note_name_and_time(item: &fs::DirEntry) -> Option<(String, u64)> {
    // WHY into_string: a name that is not Unicode can not go to the page and come back the same
    let name = item.file_name().into_string().ok()?;
    // WHY file_type of the entry: it does not follow a link, so a link to a file elsewhere is not a note
    let is_file = item.file_type().ok()?.is_file();
    if !is_file || !is_note_name(&name) {
        return None;
    }
    let modified = item
        .metadata()
        .ok()
        .map_or(0, |meta| modified_millis(&meta));
    Some((name, modified))
}

/// "groceries.md" yes; "../a.md", "inside/a.md", ".hidden.md", "a.txt", "a.md:stream" (Windows) no
fn is_note_name(name: &str) -> bool {
    let path = Path::new(name);
    let is_one_name = path.file_name().is_some_and(|own| own == name)
        && !name.contains(['/', '\\', ':'])
        && !name.starts_with('.');
    let is_markdown = path
        .extension()
        .is_some_and(|extension| extension.eq_ignore_ascii_case(NOTE_EXTENSION));
    is_one_name && is_markdown
}

fn read_head(path: &Path, name: String, modified: u64) -> Option<NoteFile> {
    let file = fs::File::open(path).ok()?;
    let size = file.metadata().ok()?.len();
    let mut bytes = Vec::new();
    file.take(HEAD_BYTES).read_to_end(&mut bytes).ok()?;
    let is_whole = size <= HEAD_BYTES;
    Some(NoteFile {
        name,
        modified,
        head: text_of(bytes, !is_whole),
        is_whole,
    })
}

/// The text of the bytes of a file. isCut: a letter of more than one byte may be cut at the end; it is left out.
fn text_of(mut bytes: Vec<u8>, is_cut: bool) -> String {
    if is_cut {
        if let Err(error) = std::str::from_utf8(&bytes) {
            // WHY error_len None: the bytes end in the middle of a letter (not a wrong byte inside the text)
            if error.error_len().is_none() {
                bytes.truncate(error.valid_up_to());
            }
        }
    }
    String::from_utf8_lossy(&bytes).into_owned()
}

/// The work of read_note: the name must be a note right in the folder
pub fn read_note_in(folder: &Path, name: &str) -> Result<NoteText, String> {
    let (path, meta) = note_in(folder, name)?;
    if meta.len() > MAX_NOTE_BYTES {
        return Err(too_large(name));
    }
    let bytes = fs::read(&path).map_err(|error| format!("{name}: {error}"))?;
    Ok(NoteText {
        text: text_of(bytes, false),
        modified: modified_millis(&meta),
    })
}

/// The path of a note that is there right in the folder, and what the system knows of it
fn note_in(folder: &Path, name: &str) -> Result<(PathBuf, fs::Metadata), String> {
    if !is_note_name(name) {
        return Err(format!("{name}: not a note of the folder"));
    }
    let path = folder.join(name);
    // WHY symlink_metadata: it does not follow a link, so a link to a file elsewhere is not read or written
    let meta = fs::symlink_metadata(&path).map_err(|error| format!("{name}: {error}"))?;
    if !meta.is_file() {
        return Err(format!("{name}: not a note of the folder"));
    }
    Ok((path, meta))
}

fn too_large(name: &str) -> String {
    format!(
        "{name}: the note is larger than {} MB",
        MAX_NOTE_BYTES / 1024 / 1024
    )
}

/// The work of save_note: into the note that is there, when nobody changed it after `modified`
pub fn save_note_in(
    folder: &Path,
    name: &str,
    text: &str,
    modified: u64,
) -> Result<SaveAnswer, String> {
    if text.len() as u64 > MAX_NOTE_BYTES {
        return Err(too_large(name));
    }
    if !is_note_name(name) {
        return Err(format!("{name}: not a note of the folder"));
    }
    let path = folder.join(name);
    // WHY symlink_metadata: it does not follow a link, so a link to a file elsewhere is not written
    let meta = match fs::symlink_metadata(&path) {
        Ok(meta) => meta,
        Err(error) if error.kind() == ErrorKind::NotFound => return Ok(SaveAnswer::Missing),
        Err(error) => return Err(format!("{name}: {error}")),
    };
    if !meta.is_file() {
        return Err(format!("{name}: not a note of the folder"));
    }
    if modified_millis(&meta) != modified {
        return Ok(SaveAnswer::ChangedOnDisk);
    }
    // WHY no create(true): a note that is not there any more is not made again in its place
    let file = fs::OpenOptions::new()
        .write(true)
        .truncate(true)
        .open(&path)
        .map_err(|error| format!("{name}: {error}"))?;
    let saved = write_text(file, name, text)?;
    Ok(SaveAnswer::Saved {
        name: saved.name,
        modified: saved.modified,
    })
}

/// The work of create_note: only when no file has the name (the system checks it in the same step as it makes it)
pub fn create_note_in(folder: &Path, name: &str, text: &str) -> Result<SavedNote, String> {
    if !is_new_note_name(name) {
        return Err(format!("{name}: this name can not be the name of a note"));
    }
    let opened = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(folder.join(name));
    let file = opened.map_err(|error| match error.kind() {
        ErrorKind::AlreadyExists => format!("{name}: a note with this name is there already"),
        _ => format!("{name}: {error}"),
    })?;
    write_text(file, name, text)
}

fn write_text(mut file: fs::File, name: &str, text: &str) -> Result<SavedNote, String> {
    let written = file
        .write_all(text.as_bytes())
        .and_then(|_| file.sync_all())
        .and_then(|_| file.metadata());
    let meta = written.map_err(|error| format!("{name}: {error}"))?;
    Ok(SavedNote {
        name: name.to_string(),
        modified: modified_millis(&meta),
    })
}

// The names Windows keeps for its devices ("con.md" is not a file there)
const DEVICE_NAMES: [&str; 22] = [
    "con", "prn", "aux", "nul", "com1", "com2", "com3", "com4", "com5", "com6", "com7", "com8",
    "com9", "lpt1", "lpt2", "lpt3", "lpt4", "lpt5", "lpt6", "lpt7", "lpt8", "lpt9",
];

/// The name of a new note: a note name that every system can hold ("What?.md" is a note on macOS, not on Windows)
fn is_new_note_name(name: &str) -> bool {
    // WHY first: a note name ends with ".md", so the stem is cut between two letters
    if !is_note_name(name) {
        return false;
    }
    let stem = &name[..name.len() - (NOTE_EXTENSION.len() + 1)];
    let has_bad_letter = name
        .chars()
        .any(|letter| letter.is_control() || "<>\"|?*".contains(letter));
    let is_device = DEVICE_NAMES.contains(&stem.to_lowercase().as_str());
    let has_bad_end = stem.ends_with(' ') || stem.ends_with('.') || stem.trim().is_empty();
    !has_bad_letter && !is_device && !has_bad_end
}

fn modified_millis(metadata: &fs::Metadata) -> u64 {
    metadata
        .modified()
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map_or(0, |duration| duration.as_millis() as u64)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_folder(name: &str) -> PathBuf {
        let folder = std::env::temp_dir().join(format!("notes-test-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&folder);
        fs::create_dir_all(folder.join("inside")).unwrap();
        fs::write(folder.join("b-note.md"), "# B").unwrap();
        fs::write(folder.join("a-note.MD"), "# A").unwrap();
        fs::write(folder.join("other.txt"), "not a note").unwrap();
        fs::write(folder.join(".hidden.md"), "# Hidden").unwrap();
        fs::write(folder.join("inside").join("deep.md"), "# Deep").unwrap();
        folder
    }

    fn names_of(folder: &NotesFolder) -> Vec<&str> {
        let mut names: Vec<&str> = folder.notes.iter().map(|note| note.name.as_str()).collect();
        names.sort();
        names
    }

    #[test]
    fn lists_only_the_md_files_right_in_the_folder() {
        let folder = test_folder("list");
        let listed = read_notes_folder(&folder).unwrap();
        assert_eq!(names_of(&listed), ["a-note.MD", "b-note.md"]);
        assert_eq!(listed.total, 2);
        assert!(listed.notes.iter().all(|note| note.is_whole));
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn reads_a_note_of_the_folder_and_nothing_else() {
        let folder = test_folder("read");
        assert_eq!(read_note_in(&folder, "b-note.md").unwrap().text, "# B");
        for name in [
            "other.txt",
            "../b-note.md",
            "inside/deep.md",
            "inside\\deep.md",
            ".hidden.md",
            "",
            "..",
            "/etc/hosts.md",
            "b-note.md:stream",
            "inside",
        ] {
            assert!(read_note_in(&folder, name).is_err(), "{name} was read");
        }
        assert!(read_note_in(&folder, "missing.md").is_err());
        fs::remove_dir_all(&folder).unwrap();
    }

    #[cfg(unix)]
    #[test]
    fn a_link_to_a_file_elsewhere_is_not_a_note() {
        let folder = test_folder("link");
        let outside = folder.with_extension("outside.md");
        fs::write(&outside, "# Secret").unwrap();
        std::os::unix::fs::symlink(&outside, folder.join("link.md")).unwrap();

        assert_eq!(
            names_of(&read_notes_folder(&folder).unwrap()),
            ["a-note.MD", "b-note.md"]
        );
        assert!(read_note_in(&folder, "link.md").is_err());

        fs::remove_file(&outside).unwrap();
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_long_note_comes_with_its_head_cut_between_two_letters() {
        let folder = test_folder("long");
        // WHY €: three bytes, so HEAD_BYTES falls in the middle of a letter
        let text = format!("# Long\n\n{}", "€".repeat(3000));
        fs::write(folder.join("long.md"), &text).unwrap();

        let listed = read_notes_folder(&folder).unwrap();
        let long = listed
            .notes
            .iter()
            .find(|note| note.name == "long.md")
            .unwrap();
        assert!(!long.is_whole);
        assert!(text.starts_with(&long.head) && !long.head.contains('\u{FFFD}'));
        assert!(long.head.len() as u64 > HEAD_BYTES - 4);
        assert_eq!(read_note_in(&folder, "long.md").unwrap().text, text);

        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn saves_a_note_that_nobody_else_changed() {
        let folder = test_folder("save");
        let read = read_note_in(&folder, "b-note.md").unwrap();
        let saved = save_note_in(&folder, "b-note.md", "# B, saved", read.modified).unwrap();
        assert_eq!(
            fs::read_to_string(folder.join("b-note.md")).unwrap(),
            "# B, saved"
        );
        let SaveAnswer::Saved { modified, .. } = saved else {
            panic!("not saved: {saved:?}");
        };
        // a second save with the time of the first one
        let again = save_note_in(&folder, "b-note.md", "# B, twice", modified).unwrap();
        assert!(matches!(again, SaveAnswer::Saved { .. }));
        assert_eq!(
            read_note_in(&folder, "b-note.md").unwrap().text,
            "# B, twice"
        );
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn does_not_save_over_a_change_of_another_program() {
        let folder = test_folder("conflict");
        let read = read_note_in(&folder, "b-note.md").unwrap();
        // another program writes the note a moment later
        std::thread::sleep(std::time::Duration::from_millis(20));
        fs::write(folder.join("b-note.md"), "# B, by another program").unwrap();

        let answer = save_note_in(&folder, "b-note.md", "# B, mine", read.modified).unwrap();
        assert_eq!(answer, SaveAnswer::ChangedOnDisk);
        assert_eq!(
            read_note_in(&folder, "b-note.md").unwrap().text,
            "# B, by another program"
        );
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn saves_nothing_that_is_not_a_note_and_makes_no_file() {
        let folder = test_folder("save-refused");
        // a note whose file is not there any more: nothing is made in its place
        assert_eq!(
            save_note_in(&folder, "missing.md", "x", 0).unwrap(),
            SaveAnswer::Missing
        );
        for name in [
            "other.txt",
            "../b-note.md",
            "inside/deep.md",
            ".hidden.md",
            "inside",
        ] {
            assert!(
                save_note_in(&folder, name, "x", 0).is_err(),
                "{name} was saved"
            );
        }
        assert!(!folder.join("missing.md").exists());
        assert_eq!(
            fs::read_to_string(folder.join("other.txt")).unwrap(),
            "not a note"
        );
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_new_note_never_takes_the_place_of_a_file() {
        let folder = test_folder("create");
        let made = create_note_in(&folder, "Shopping list.md", "# Shopping list\n\n").unwrap();
        assert_eq!(made.name, "Shopping list.md");
        assert_eq!(
            read_note_in(&folder, "Shopping list.md").unwrap().text,
            "# Shopping list\n\n"
        );

        let error = create_note_in(&folder, "b-note.md", "# Mine").unwrap_err();
        assert!(error.contains("there already"), "{error}");
        assert_eq!(read_note_in(&folder, "b-note.md").unwrap().text, "# B");
        // the system checks the name: on macOS and Windows also in other letters
        if create_note_in(&folder, "B-NOTE.md", "# Mine").is_err() {
            assert_eq!(read_note_in(&folder, "b-note.md").unwrap().text, "# B");
        }
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_new_note_has_a_name_every_system_can_hold() {
        let folder = test_folder("names");
        for name in [
            "What?.md",
            "con.md",
            "a:b.md",
            "dot..md",
            "space .md",
            " .md",
            "../up.md",
            "x.txt",
            "€.md€",
        ] {
            assert!(
                create_note_in(&folder, name, "x").is_err(),
                "{name} was made"
            );
        }
        assert!(is_new_note_name("Şehir notları.md"));
        assert!(is_new_note_name("2026-12-25 meeting.MD"));
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_missing_folder_is_an_error() {
        assert!(read_notes_folder(Path::new("/no/such/folder")).is_err());
    }
}
