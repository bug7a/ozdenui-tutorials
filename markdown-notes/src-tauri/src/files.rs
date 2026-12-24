// Bismillah
//
// files.rs - Notes
// THE FOLDER OF THE NOTES: the person chooses it in the folder dialog of the system, Rust keeps it, and the page reads
// the .md files that are right in it. Nothing else.
// WHY the page never names a folder or a path: it asks for "the notes" and for a note by its file name, and Rust
// checks the name. So the page can read only the notes of the folder the person chose, also a page that goes wrong.
//   list_notes()            the notes of the kept folder (null: no folder is chosen yet)
//   choose_notes_folder()   the folder dialog; the chosen folder is kept and listed (null: Cancel)
//   read_note(name)         the whole text of a note of the folder
// What is a note: a file (not a folder, not a link) right in the folder (not in a folder inside it), whose name ends
// with .md and does not start with a dot (._name.md: the files macOS writes next to a file on some drives).
//
// Started Date: December 2026

use serde::Serialize;
use std::fs;
use std::io::Read;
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
pub fn read_note(app: AppHandle, name: String) -> Result<String, String> {
    let folder = kept_folder(&app).ok_or("No folder of notes is chosen")?;
    read_note_in(&folder, &name)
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
pub fn read_note_in(folder: &Path, name: &str) -> Result<String, String> {
    if !is_note_name(name) {
        return Err(format!("{name}: not a note of the folder"));
    }
    let path = folder.join(name);
    // WHY symlink_metadata: it does not follow a link, so a link to a file elsewhere is not read
    let meta = fs::symlink_metadata(&path).map_err(|error| format!("{name}: {error}"))?;
    if !meta.is_file() {
        return Err(format!("{name}: not a note of the folder"));
    }
    if meta.len() > MAX_NOTE_BYTES {
        return Err(format!(
            "{name}: the note is larger than {} MB",
            MAX_NOTE_BYTES / 1024 / 1024
        ));
    }
    let bytes = fs::read(&path).map_err(|error| format!("{name}: {error}"))?;
    Ok(text_of(bytes, false))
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
        assert_eq!(read_note_in(&folder, "b-note.md").unwrap(), "# B");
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
        assert_eq!(read_note_in(&folder, "long.md").unwrap(), text);

        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_missing_folder_is_an_error() {
        assert!(read_notes_folder(Path::new("/no/such/folder")).is_err());
    }
}
