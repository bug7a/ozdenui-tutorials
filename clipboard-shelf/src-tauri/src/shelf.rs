// Bismillah
//
// shelf.rs - Copy Shelf
// THE SHELF: the things that were copied, newest first. watch.rs brings the copies (take()), the page asks for a change:
// use one again, pin it, throw it away, put it back (Undo), pause.
// The promise of PRIVACY.md is kept here:
// - Everything is in memory. Only the pinned things are written, to one file (pins.json), and a secret can not be pinned.
// - A text that looks like a secret (privacy.rs) goes to the page as dots, and is dropped ten minutes after its copy.
// - While the shelf is paused, take() takes nothing.
// Every command answers with the whole shelf, as the page sees it (ClipView).

use crate::clipboard::{self, Content};
use crate::privacy::{self, Secret, DOTS, SECRET_LIFETIME};
use base64::Engine;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::{Mutex, MutexGuard};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::State;

#[cfg(any(test, feature = "window-check"))]
const MINUTE: u64 = 60 * 1000; // ms
#[cfg(any(test, feature = "window-check"))]
const HOUR: u64 = 60 * MINUTE;
// WHY a limit: a shelf that keeps everything for ever gets slow to look at; pinned things are not counted
const MAX_UNPINNED: usize = 200;
const MAX_REMOVED: usize = 20; // the things that Undo can bring back
const MAX_TEXT_LENGTH: usize = 1_000_000; // a longer copy (a whole log file) does not come in
const PICTURE_START: &str = "data:image/png;base64,";

/// What a thing is: the page gives each kind its own look
#[derive(Clone, Copy, Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Text,
    Link,
    Color,
    Picture,
}

/// One copied thing, as the shelf keeps it (and as pins.json keeps a pinned one)
#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Clip {
    pub id: u32,
    pub kind: Kind,
    pub text: String,            // a picture: its name
    pub picture: Option<String>, // a picture: a data: address of its PNG (a sample: a file of the page)
    pub width: u32,
    pub height: u32,
    pub copied_at: u64, // ms since 1970
    pub pinned: bool,
    #[serde(default)]
    pub secret: Option<Secret>, // it looks like a secret: dots on the page, dropped at expires_at
    #[serde(default)]
    pub expires_at: Option<u64>,
}

/// A thing as the page sees it: the text of a secret never goes there
#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipView {
    pub id: u32,
    pub kind: Kind,
    pub text: String,
    pub picture: Option<String>,
    pub width: u32,
    pub height: u32,
    pub copied_at: u64,
    pub pinned: bool,
    pub secret: Option<Secret>,
    pub expires_at: Option<u64>,
    pub ready: bool, // it is on the clipboard now: a paste pastes it
}

impl Clip {
    fn view(&self, ready_id: Option<u32>) -> ClipView {
        let text = if self.secret.is_some() {
            DOTS.to_string()
        } else {
            self.text.clone()
        };
        ClipView {
            id: self.id,
            kind: self.kind,
            text,
            picture: self.picture.clone(),
            width: self.width,
            height: self.height,
            copied_at: self.copied_at,
            pinned: self.pinned,
            secret: self.secret,
            expires_at: self.expires_at,
            ready: ready_id == Some(self.id),
        }
    }

    fn is_expired(&self, now: u64) -> bool {
        self.expires_at.is_some_and(|time| time <= now)
    }

    fn content(&self) -> Result<Content, String> {
        let Some(picture) = &self.picture else {
            return Ok(Content::Text(self.text.clone()));
        };
        let encoded = picture
            .strip_prefix(PICTURE_START)
            .ok_or("A sample picture can not be pasted")?;
        let png = base64::engine::general_purpose::STANDARD
            .decode(encoded)
            .map_err(|error| error.to_string())?;
        Ok(Content::Picture(png))
    }
}

/// Is the shelf watching the clipboard? For the line at the bottom of the page
#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub paused: bool,
    pub not_watching: Option<String>, // why the clipboard is not read (another system, the window check)
}

struct Things {
    clips: Vec<Clip>,
    removed: Vec<Clip>,
    next_id: u32,
    paused: bool,
    not_watching: Option<String>,
    pins_file: Option<PathBuf>, // None: nothing is written (a test)
    // The thing on the clipboard now. None: the clipboard holds what the shelf did not take (a marked password, a
    // copy made while paused), so no row may say "Ready to paste"
    ready_id: Option<u32>,
    own_write: Option<isize>, // the change count of the clipboard after the shelf wrote to it (use_clip)
}

/// The state of the app (main.rs: app.manage(Shelf::open(...)))
pub struct Shelf {
    things: Mutex<Things>,
}

pub fn now_millis() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|time| time.as_millis() as u64)
        .unwrap_or(0)
}

impl Shelf {
    /// The shelf of a new start: only the pinned things of pins.json (a missing or broken file: none)
    pub fn open(pins_file: Option<PathBuf>) -> Shelf {
        let clips = pins_file.as_ref().map(read_pins).unwrap_or_default();
        let next_id = clips.iter().map(|clip| clip.id).max().unwrap_or(0) + 1;
        Shelf {
            things: Mutex::new(Things {
                clips,
                removed: Vec::new(),
                next_id,
                paused: false,
                not_watching: None,
                pins_file,
                ready_id: None,
                own_write: None,
            }),
        }
    }

    fn lock(&self) -> Result<MutexGuard<'_, Things>, String> {
        self.things.lock().map_err(|error| error.to_string())
    }

    /// Runs a change and gives back the shelf of the page. pins.json is written when the pinned things changed.
    fn change(
        &self,
        work: impl FnOnce(&mut Things) -> Result<(), String>,
    ) -> Result<Vec<ClipView>, String> {
        let mut things = self.lock()?;
        let pins_before = pinned_of(&things.clips);
        work(&mut things)?;
        drop_expired(&mut things, now_millis());
        things
            .clips
            .sort_by_key(|clip| std::cmp::Reverse(clip.copied_at));
        drop_the_oldest(&mut things.clips);
        if pinned_of(&things.clips) != pins_before {
            if let Some(file) = &things.pins_file {
                write_pins(file, &things.clips)?;
            }
        }
        let ready_id = things.ready_id;
        Ok(things
            .clips
            .iter()
            .map(|clip| clip.view(ready_id))
            .collect())
    }

    pub fn list(&self) -> Result<Vec<ClipView>, String> {
        self.change(|_| Ok(()))
    }

    /// A new copy comes onto the shelf. False: nothing changed (paused, too long, or the newest thing already)
    pub fn take(&self, content: Content, now: u64) -> bool {
        let Ok(mut things) = self.lock() else {
            return false;
        };
        if things.paused {
            return false;
        }
        let Some(mut clip) = clip_of(content, now) else {
            return false;
        };
        // The same thing again (also the one the shelf just put back): it becomes the newest, it is not added twice
        if let Some(same) = things.clips.iter_mut().find(|kept| {
            kept.kind == clip.kind && kept.text == clip.text && kept.picture == clip.picture
        }) {
            same.copied_at = now;
            same.expires_at = clip.expires_at;
            things.ready_id = Some(same.id);
            return true;
        }
        clip.id = things.next_id;
        things.next_id += 1;
        things.ready_id = Some(clip.id);
        things.clips.push(clip);
        true
    }

    /// The change of the clipboard was the shelf's own (use_clip)
    pub fn is_own_write(&self, count: Option<isize>) -> bool {
        count.is_some() && self.lock().is_ok_and(|things| things.own_write == count)
    }

    /// The clipboard changed to a copy the shelf did not take. True: a row said "Ready to paste" and must not any more
    pub fn forget_ready(&self) -> bool {
        let Ok(mut things) = self.lock() else {
            return false;
        };
        things.ready_id.take().is_some()
    }

    /// Drops the secrets whose ten minutes are over. True: something was dropped
    pub fn drop_expired(&self, now: u64) -> bool {
        self.lock()
            .map(|mut things| drop_expired(&mut things, now))
            .unwrap_or(false)
    }

    pub fn is_paused(&self) -> bool {
        self.lock().map(|things| things.paused).unwrap_or(true)
    }

    pub fn set_not_watching(&self, reason: Option<String>) {
        if let Ok(mut things) = self.lock() {
            things.not_watching = reason;
        }
    }

    pub fn status(&self) -> Result<Status, String> {
        let things = self.lock()?;
        Ok(Status {
            paused: things.paused,
            not_watching: things.not_watching.clone(),
        })
    }

    /// The samples of the window check (and the tests): every kind, a thing that looks like a key, a pinned thing
    #[cfg(any(test, feature = "window-check"))]
    pub fn add_samples(&self, now: u64) {
        let Ok(mut things) = self.lock() else {
            return;
        };
        for sample in SAMPLES {
            let (kind, text, picture, width, height, age, pinned) = sample;
            let secret = privacy::looks_secret(text);
            let copied_at = now.saturating_sub(age);
            let id = things.next_id;
            things.next_id += 1;
            things.clips.push(Clip {
                id,
                kind,
                text: text.to_string(),
                picture: picture.map(str::to_string),
                width,
                height,
                copied_at,
                pinned,
                secret,
                expires_at: secret.map(|_| copied_at + SECRET_LIFETIME),
            });
        }
        // As if the newest sample was the last copy
        things.ready_id = things
            .clips
            .iter()
            .max_by_key(|clip| clip.copied_at)
            .map(|clip| clip.id);
    }
}

/// (kind, text, picture, width, height, how long ago it was copied, pinned)
#[cfg(any(test, feature = "window-check"))]
type Sample = (
    Kind,
    &'static str,
    Option<&'static str>,
    u32,
    u32,
    u64,
    bool,
);

#[cfg(any(test, feature = "window-check"))]
const SAMPLES: [Sample; 16] = [
    (Kind::Link, "https://github.com/bug7a/basic.js", None, 0, 0, MINUTE / 2, false),
    (Kind::Text, "Qx7vR2mK9pL4tW8zN3bH6cJ1dF5gS0aY", None, 0, 0, 2 * MINUTE, false),
    (Kind::Color, "#2F6FED", None, 0, 0, 3 * MINUTE, false),
    (Kind::Text, "Thanks for the quick reply! I will send the signed contract on Monday morning.", None, 0, 0, 6 * MINUTE, false),
    (Kind::Picture, "Screenshot 14.02", Some("samples/screenshot.svg"), 1440, 900, 12 * MINUTE, false),
    (Kind::Text, "TR33 0006 1005 1978 6457 8413 26", None, 0, 0, 25 * MINUTE, true),
    (Kind::Link, "https://www.figma.com/file/k2Lp9/Onboarding-flow?node-id=12-80", None, 0, 0, 40 * MINUTE, false),
    (Kind::Color, "#F2A541", None, 0, 0, 55 * MINUTE, false),
    (Kind::Text, "npm create basicjs@latest my-app -- --template tauri", None, 0, 0, 2 * HOUR, false),
    (Kind::Picture, "sunset.jpg", Some("samples/sunset.svg"), 1200, 800, 3 * HOUR, false),
    (Kind::Text, "hello@example.com", None, 0, 0, 5 * HOUR, true),
    (Kind::Color, "#1E9E6A", None, 0, 0, 7 * HOUR, false),
    (Kind::Text, "Meeting notes\n- the launch moves to the 14th\n- Ayse writes the release text\n- the icons are done", None, 0, 0, 22 * HOUR, false),
    (Kind::Picture, "logo.png", Some("samples/logo.svg"), 512, 512, 26 * HOUR, true),
    (Kind::Link, "https://tauri.app/start/", None, 0, 0, 30 * HOUR, false),
    // WHY under the window check only: a text that is an HTML tag proves that the page shows it as a text
    (Kind::Text, CHECK_TAG_TEXT, None, 0, 0, 40 * HOUR, false),
];

#[cfg(feature = "window-check")]
const CHECK_TAG_TEXT: &str = crate::check::TAG_TEXT;
#[cfg(all(test, not(feature = "window-check")))]
const CHECK_TAG_TEXT: &str = "<b>a tag</b>";

/// A copy as a thing of the shelf (its id is given by take())
fn clip_of(content: Content, now: u64) -> Option<Clip> {
    let (kind, text, picture, width, height) = match content {
        Content::Text(text) => {
            if text.trim().is_empty() || text.len() > MAX_TEXT_LENGTH {
                return None;
            }
            (kind_of(&text), text, None, 0, 0)
        }
        Content::Picture(png) => {
            let (width, height) = png_size(&png)?;
            let picture =
                PICTURE_START.to_string() + &base64::engine::general_purpose::STANDARD.encode(&png);
            (
                Kind::Picture,
                "Picture".to_string(),
                Some(picture),
                width,
                height,
            )
        }
    };
    let secret = if kind == Kind::Picture {
        None
    } else {
        privacy::looks_secret(&text)
    };
    Some(Clip {
        id: 0,
        kind,
        text,
        picture,
        width,
        height,
        copied_at: now,
        pinned: false,
        secret,
        expires_at: secret.map(|_| now + SECRET_LIFETIME),
    })
}

/// A link (one address), a color (#2F6FED, rgb(...)), else a text
pub fn kind_of(text: &str) -> Kind {
    let text = text.trim();
    let is_one_word = !text.contains(char::is_whitespace);
    if is_one_word && (text.starts_with("https://") || text.starts_with("http://")) {
        return Kind::Link;
    }
    let hex = text.strip_prefix('#').unwrap_or("");
    let is_hex_color =
        [3, 6, 8].contains(&hex.len()) && hex.chars().all(|letter| letter.is_ascii_hexdigit());
    let is_rgb_color =
        (text.starts_with("rgb(") || text.starts_with("rgba(")) && text.ends_with(')');
    if is_hex_color || is_rgb_color {
        return Kind::Color;
    }
    Kind::Text
}

/// The width and the height in the head of a PNG file (None: not a PNG)
fn png_size(png: &[u8]) -> Option<(u32, u32)> {
    const SIGNATURE: [u8; 8] = [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
    if png.len() < 24 || png[..8] != SIGNATURE {
        return None;
    }
    let number = |start: usize| {
        u32::from_be_bytes([png[start], png[start + 1], png[start + 2], png[start + 3]])
    };
    Some((number(16), number(20)))
}

fn drop_expired(things: &mut Things, now: u64) -> bool {
    let count = things.clips.len() + things.removed.len();
    things.clips.retain(|clip| !clip.is_expired(now));
    things.removed.retain(|clip| !clip.is_expired(now));
    things.clips.len() + things.removed.len() != count
}

/// The shelf is sorted newest first: the unpinned things after MAX_UNPINNED go
fn drop_the_oldest(clips: &mut Vec<Clip>) {
    let mut unpinned = 0;
    clips.retain(|clip| {
        if clip.pinned {
            return true;
        }
        unpinned += 1;
        unpinned <= MAX_UNPINNED
    });
}

fn pinned_of(clips: &[Clip]) -> Vec<Clip> {
    clips
        .iter()
        .filter(|clip| clip.pinned && clip.secret.is_none())
        .cloned()
        .collect()
}

// *** pins.json: the only file of the shelf

fn read_pins(file: &PathBuf) -> Vec<Clip> {
    let Ok(text) = fs::read_to_string(file) else {
        return Vec::new();
    };
    let clips: Vec<Clip> = serde_json::from_str(&text).unwrap_or_default();
    pinned_of(&clips)
}

fn write_pins(file: &PathBuf, clips: &[Clip]) -> Result<(), String> {
    let text =
        serde_json::to_string_pretty(&pinned_of(clips)).map_err(|error| error.to_string())?;
    // WHY a new file, then its name: a crash while writing leaves the old pins whole
    let new_file = file.with_extension("json.new");
    let folder = file.parent().ok_or("pins.json has no folder")?;
    fs::create_dir_all(folder)
        .and_then(|_| fs::write(&new_file, text))
        .and_then(|_| fs::rename(&new_file, file))
        .map_err(|error| format!("The pins could not be saved ({}): {error}", file.display()))
}

fn find(clips: &mut [Clip], id: u32) -> Result<&mut Clip, String> {
    clips
        .iter_mut()
        .find(|clip| clip.id == id)
        .ok_or(format!("The thing {id} is not on the shelf any more"))
}

// *** THE COMMANDS

/// The whole shelf, newest first
#[tauri::command]
pub fn list_clips(shelf: State<Shelf>) -> Result<Vec<ClipView>, String> {
    shelf.list()
}

/// The thing goes back on the clipboard, ready to paste, and becomes the newest.
/// A secret goes with the mark of a secret: no clipboard tool keeps it (it keeps its ten minutes here).
#[tauri::command]
pub fn use_clip(shelf: State<Shelf>, id: u32) -> Result<Vec<ClipView>, String> {
    shelf.change(|things| {
        let clip = find(&mut things.clips, id)?;
        let written_count = clipboard::write(&clip.content()?, clip.secret.is_some())?;
        clip.copied_at = now_millis();
        things.ready_id = Some(id);
        // WHY: watch.rs sees this change of the clipboard; it is not a new copy (a secret goes back marked, and a
        // marked copy would take away the "Ready to paste" of its own row)
        things.own_write = written_count;
        Ok(())
    })
}

#[tauri::command]
pub fn set_pinned(shelf: State<Shelf>, id: u32, pinned: bool) -> Result<Vec<ClipView>, String> {
    shelf.pin(id, pinned)
}

impl Shelf {
    /// A pinned thing is written down (pins.json), so a secret can not be pinned
    pub fn pin(&self, id: u32, pinned: bool) -> Result<Vec<ClipView>, String> {
        self.change(|things| {
            let clip = find(&mut things.clips, id)?;
            if pinned && clip.secret.is_some() {
                return Err(
                    "A secret can not be pinned: pinned things are written down".to_string()
                );
            }
            clip.pinned = pinned;
            Ok(())
        })
    }
}

#[tauri::command]
pub fn remove_clip(shelf: State<Shelf>, id: u32) -> Result<Vec<ClipView>, String> {
    shelf.change(|things| {
        let index = things
            .clips
            .iter()
            .position(|clip| clip.id == id)
            .ok_or(format!("The thing {id} is not on the shelf any more"))?;
        let clip = things.clips.remove(index);
        things.removed.push(clip);
        let extra = things.removed.len().saturating_sub(MAX_REMOVED);
        things.removed.drain(..extra);
        Ok(())
    })
}

/// Undo of remove_clip: the thing comes back in its old place (its time is kept)
#[tauri::command]
pub fn restore_clip(shelf: State<Shelf>, id: u32) -> Result<Vec<ClipView>, String> {
    shelf.change(|things| {
        let index = things
            .removed
            .iter()
            .position(|clip| clip.id == id)
            .ok_or(format!("The thing {id} can not come back any more"))?;
        let clip = things.removed.remove(index);
        things.clips.push(clip);
        Ok(())
    })
}

#[tauri::command]
pub fn get_status(shelf: State<Shelf>) -> Result<Status, String> {
    shelf.status()
}

impl Shelf {
    /// Paused: nothing that is copied comes in (watch.rs), also not when it goes on again.
    /// The command is in shell.rs: the menu of the tray icon shows the pause too.
    pub fn set_paused(&self, paused: bool) -> Result<Status, String> {
        self.lock()?.paused = paused;
        self.status()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::privacy::promise;

    fn text(words: &str) -> Content {
        Content::Text(words.to_string())
    }

    fn texts(shelf: &Shelf) -> Vec<String> {
        shelf
            .list()
            .unwrap()
            .into_iter()
            .map(|clip| clip.text)
            .collect()
    }

    fn pins_file(name: &str) -> PathBuf {
        let folder =
            std::env::temp_dir().join(format!("copy-shelf-test-{}-{name}", std::process::id()));
        let _ = fs::remove_dir_all(&folder);
        folder.join("pins.json")
    }

    // A test of the commands without a window: the work of the command on the shelf
    #[test]
    fn only_the_thing_on_the_clipboard_is_ready_to_paste() {
        let shelf = Shelf::open(None);
        let now = now_millis();
        shelf.take(text("first"), now);
        shelf.take(text("second"), now + 1);
        let ready = |shelf: &Shelf| -> Vec<String> {
            let views = shelf.list().unwrap();
            views
                .into_iter()
                .filter(|view| view.ready)
                .map(|view| view.text)
                .collect()
        };
        assert_eq!(ready(&shelf), vec!["second"]);
        // A marked password, or a copy while paused: on the clipboard, not on the shelf
        assert!(shelf.forget_ready());
        assert!(ready(&shelf).is_empty());
        shelf.take(text("first"), now + 2);
        assert_eq!(ready(&shelf), vec!["first"]);
    }

    #[test]
    fn a_secret_is_shown_as_dots_and_is_gone_after_ten_minutes() {
        promise("What only looks like a secret, a key, a card number or a code, is shown as dots and is gone after ten minutes.");
        let shelf = Shelf::open(None);
        let now = now_millis();
        assert!(shelf.take(text("Qx7vR2mK9pL4tW8zN3bH6cJ1dF5gS0aY"), now));
        assert!(shelf.take(text("4111 1111 1111 1111"), now));
        assert!(shelf.take(text("482913"), now));

        let views = shelf.list().unwrap();
        assert_eq!(views.len(), 3);
        for view in &views {
            assert_eq!(view.text, DOTS);
            assert!(view.secret.is_some());
            assert_eq!(view.expires_at, Some(now + SECRET_LIFETIME));
        }
        let page_text = serde_json::to_string(&views).unwrap();
        assert!(
            !page_text.contains("Qx7vR2mK")
                && !page_text.contains("4111")
                && !page_text.contains("482913")
        );

        assert!(!shelf.drop_expired(now + SECRET_LIFETIME - 1));
        assert!(shelf.drop_expired(now + SECRET_LIFETIME));
        assert!(texts(&shelf).is_empty());
    }

    #[test]
    fn a_secret_thrown_away_is_gone_after_ten_minutes_too() {
        let shelf = Shelf::open(None);
        let now = now_millis();
        shelf.take(text("482913"), now);
        let id = shelf.list().unwrap()[0].id;
        shelf
            .change(|things| {
                let clip = things.clips.remove(0);
                things.removed.push(clip);
                Ok(())
            })
            .unwrap();
        assert!(shelf.drop_expired(now + SECRET_LIFETIME));
        assert!(shelf
            .lock()
            .unwrap()
            .removed
            .iter()
            .all(|clip| clip.id != id));
    }

    #[test]
    fn only_what_is_pinned_is_written_down_and_a_secret_can_not_be_pinned() {
        promise("Everything stays in memory and is gone when you quit; only what you pin is written down, and a secret can not be pinned.");
        let file = pins_file("pins");
        let shelf = Shelf::open(Some(file.clone()));
        let now = now_millis();
        shelf.take(text("kept in memory only"), now);
        shelf.take(text("pinned and written"), now + 1);
        shelf.take(text("Qx7vR2mK9pL4tW8zN3bH6cJ1dF5gS0aY"), now + 2);
        assert!(!file.exists(), "nothing is written before a pin");

        let views = shelf.list().unwrap();
        let id_of = |words: &str| views.iter().find(|view| view.text == words).unwrap().id;
        let secret_id = views.iter().find(|view| view.secret.is_some()).unwrap().id;
        shelf.pin(id_of("pinned and written"), true).unwrap();
        assert!(shelf.pin(secret_id, true).is_err());

        let written = fs::read_to_string(&file).unwrap();
        assert!(written.contains("pinned and written"));
        assert!(!written.contains("kept in memory only") && !written.contains("Qx7vR2mK"));

        // The app quits and starts again: only the pinned thing is there
        let next_start = Shelf::open(Some(file.clone()));
        assert_eq!(texts(&next_start), vec!["pinned and written"]);
        let _ = fs::remove_dir_all(file.parent().unwrap());
    }

    #[test]
    fn a_paused_shelf_takes_nothing() {
        promise("You can pause it: while it is paused, nothing you copy comes in.");
        let shelf = Shelf::open(None);
        shelf.lock().unwrap().paused = true;
        assert!(!shelf.take(text("copied while paused"), now_millis()));
        assert!(texts(&shelf).is_empty());

        shelf.lock().unwrap().paused = false;
        assert!(shelf.take(text("copied after the pause"), now_millis()));
        assert_eq!(texts(&shelf), vec!["copied after the pause"]);
    }

    #[test]
    fn a_secret_that_does_not_look_like_one_is_kept_as_text() {
        promise("What it can not promise: a secret that no program marks and that does not look like one is kept like any other text.");
        let shelf = Shelf::open(None);
        shelf.take(text("hunter2"), now_millis());
        shelf.take(text("my dog Rex, born 2019"), now_millis() + 1);
        let views = shelf.list().unwrap();
        assert!(views
            .iter()
            .all(|view| view.secret.is_none() && view.expires_at.is_none()));
        assert_eq!(texts(&shelf), vec!["my dog Rex, born 2019", "hunter2"]);
    }

    #[test]
    fn the_same_copy_again_becomes_the_newest_and_is_not_added_twice() {
        let shelf = Shelf::open(None);
        let now = now_millis();
        shelf.take(text("first"), now);
        shelf.take(text("second"), now + 1);
        shelf.take(text("first"), now + 2);
        assert_eq!(texts(&shelf), vec!["first", "second"]);
    }

    #[test]
    fn a_copy_gets_its_kind() {
        assert_eq!(kind_of("https://tauri.app/start/"), Kind::Link);
        assert_eq!(kind_of("#2F6FED"), Kind::Color);
        assert_eq!(kind_of("rgb(47, 111, 237)"), Kind::Color);
        assert_eq!(kind_of("see https://tauri.app"), Kind::Text);
        assert_eq!(kind_of("#hashtag"), Kind::Text);
    }

    #[test]
    fn a_picture_keeps_its_size_and_goes_back_as_it_came() {
        let mut png = vec![
            0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, b'I', b'H', b'D', b'R',
        ];
        png.extend(640u32.to_be_bytes());
        png.extend(480u32.to_be_bytes());
        let clip = clip_of(Content::Picture(png.clone()), now_millis()).unwrap();
        assert_eq!(
            (clip.kind, clip.width, clip.height),
            (Kind::Picture, 640, 480)
        );
        assert_eq!(clip.content().unwrap(), Content::Picture(png));
        assert!(clip_of(Content::Picture(vec![1, 2, 3]), now_millis()).is_none());
    }

    #[test]
    fn the_oldest_unpinned_things_go_and_the_pinned_ones_stay() {
        let shelf = Shelf::open(None);
        let now = now_millis();
        shelf.take(text("pinned"), now);
        let id = shelf.list().unwrap()[0].id;
        shelf.pin(id, true).unwrap();
        for index in 0..MAX_UNPINNED + 5 {
            shelf.take(text(&format!("thing {index}")), now + 1 + index as u64);
        }
        let views = shelf.list().unwrap();
        assert_eq!(views.len(), MAX_UNPINNED + 1);
        assert!(views.iter().any(|view| view.id == id));
    }

    #[test]
    fn the_samples_have_every_kind_and_a_key_in_dots() {
        let shelf = Shelf::open(None);
        shelf.add_samples(now_millis());
        let views = shelf.list().unwrap();
        for kind in [Kind::Text, Kind::Link, Kind::Color, Kind::Picture] {
            assert!(views.iter().any(|view| view.kind == kind));
        }
        let secrets: Vec<_> = views.iter().filter(|view| view.secret.is_some()).collect();
        assert_eq!(secrets.len(), 1);
        assert_eq!(secrets[0].text, DOTS);
    }
}
