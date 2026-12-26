// Bismillah
//
// shelf.rs - Copy Shelf
// THE SHELF: the things that were copied, newest first. Rust keeps them; the page (ui/app.js) shows them and asks for a
// change: use one again, pin it, throw it away, put it back (Undo).
// FOR NOW: sample things, made when the app starts, and kept only while it runs. The clipboard of the system is not read
// and not written: "use" only makes a thing the newest one, as a copy would. The real clipboard comes in use_clip().
//
// Every command answers with the whole shelf, so the page always shows what Rust has.

use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::State;

const MINUTE: u64 = 60 * 1000; // ms
const HOUR: u64 = 60 * MINUTE;
// WHY a limit: a shelf that keeps everything for ever gets slow to look at; pinned things are not counted
const MAX_UNPINNED: usize = 200;

/// What a thing is: the page gives each kind its own look
#[derive(Clone, Copy, Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Text,
    Link,
    Color,
    Picture,
}

/// One copied thing. A picture: `text` is its name, `picture` the file of the page that shows it.
#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Clip {
    pub id: u32,
    pub kind: Kind,
    pub text: String,
    pub picture: Option<String>,
    pub width: u32,     // px of a picture (0: not a picture)
    pub height: u32,    // px of a picture
    pub copied_at: u64, // ms since 1970
    pub pinned: bool,
}

/// The state of the app (main.rs: .manage(Shelf::with_samples()))
pub struct Shelf {
    clips: Mutex<Vec<Clip>>,
}

fn now_millis() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|time| time.as_millis() as u64)
        .unwrap_or(0)
}

/// (kind, text, picture, width, height, how long ago it was copied, pinned)
type Sample = (
    Kind,
    &'static str,
    Option<&'static str>,
    u32,
    u32,
    u64,
    bool,
);

const SAMPLES: [Sample; 14] = [
    (Kind::Link, "https://github.com/bug7a/basic.js", None, 0, 0, MINUTE / 2, false),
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
];

impl Shelf {
    pub fn with_samples() -> Shelf {
        let now = now_millis();
        let mut clips: Vec<Clip> = SAMPLES
            .iter()
            .enumerate()
            .map(|(index, sample)| Clip {
                id: index as u32 + 1,
                kind: sample.0,
                text: sample.1.to_string(),
                picture: sample.2.map(str::to_string),
                width: sample.3,
                height: sample.4,
                copied_at: now.saturating_sub(sample.5),
                pinned: sample.6,
            })
            .collect();
        add_check_samples(&mut clips, now);
        Shelf {
            clips: Mutex::new(clips),
        }
    }

    /// Runs a change on the shelf and gives back the shelf, newest first
    fn change(
        &self,
        work: impl FnOnce(&mut Vec<Clip>) -> Result<(), String>,
    ) -> Result<Vec<Clip>, String> {
        let mut clips = self.clips.lock().map_err(|error| error.to_string())?;
        work(&mut clips)?;
        clips.sort_by_key(|clip| std::cmp::Reverse(clip.copied_at));
        drop_the_oldest(&mut clips);
        Ok(clips.clone())
    }
}

// WHY under the window check only: a thing whose text is an HTML tag proves that the page shows it as a text
#[cfg(feature = "window-check")]
fn add_check_samples(clips: &mut Vec<Clip>, now: u64) {
    clips.push(Clip {
        id: 900,
        kind: Kind::Text,
        text: crate::check::TAG_TEXT.to_string(),
        picture: None,
        width: 0,
        height: 0,
        copied_at: now.saturating_sub(40 * HOUR),
        pinned: false,
    });
}

#[cfg(not(feature = "window-check"))]
fn add_check_samples(_clips: &mut [Clip], _now: u64) {}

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

fn find(clips: &mut [Clip], id: u32) -> Result<&mut Clip, String> {
    clips
        .iter_mut()
        .find(|clip| clip.id == id)
        .ok_or(format!("The thing {id} is not on the shelf any more"))
}

/// The whole shelf, newest first
#[tauri::command]
pub fn list_clips(shelf: State<Shelf>) -> Result<Vec<Clip>, String> {
    shelf.change(|_| Ok(()))
}

/// The thing is ready to paste again: it becomes the newest one.
/// LATER: write it to the clipboard of the system here (tauri-plugin-clipboard-manager).
#[tauri::command]
pub fn use_clip(shelf: State<Shelf>, id: u32) -> Result<Vec<Clip>, String> {
    shelf.change(|clips| {
        find(clips, id)?.copied_at = now_millis();
        Ok(())
    })
}

#[tauri::command]
pub fn set_pinned(shelf: State<Shelf>, id: u32, pinned: bool) -> Result<Vec<Clip>, String> {
    shelf.change(|clips| {
        find(clips, id)?.pinned = pinned;
        Ok(())
    })
}

#[tauri::command]
pub fn remove_clip(shelf: State<Shelf>, id: u32) -> Result<Vec<Clip>, String> {
    shelf.change(|clips| {
        let count = clips.len();
        clips.retain(|clip| clip.id != id);
        if clips.len() == count {
            return Err(format!("The thing {id} is not on the shelf any more"));
        }
        Ok(())
    })
}

/// Undo of remove_clip: the thing comes back in its old place (its time is kept)
#[tauri::command]
pub fn restore_clip(shelf: State<Shelf>, clip: Clip) -> Result<Vec<Clip>, String> {
    shelf.change(|clips| {
        if !clips.iter().any(|kept| kept.id == clip.id) {
            clips.push(clip);
        }
        Ok(())
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn shelf_of(clips: Vec<Clip>) -> Shelf {
        Shelf {
            clips: Mutex::new(clips),
        }
    }

    fn clip(id: u32, copied_at: u64, pinned: bool) -> Clip {
        Clip {
            id,
            kind: Kind::Text,
            text: format!("text {id}"),
            picture: None,
            width: 0,
            height: 0,
            copied_at,
            pinned,
        }
    }

    fn ids(clips: &[Clip]) -> Vec<u32> {
        clips.iter().map(|clip| clip.id).collect()
    }

    #[test]
    fn the_shelf_is_newest_first() {
        let shelf = shelf_of(vec![
            clip(1, 10, false),
            clip(2, 30, false),
            clip(3, 20, true),
        ]);
        assert_eq!(ids(&shelf.change(|_| Ok(())).unwrap()), vec![2, 3, 1]);
    }

    #[test]
    fn a_used_thing_becomes_the_newest() {
        let shelf = shelf_of(vec![clip(1, 10, false), clip(2, 30, false)]);
        let clips = shelf
            .change(|clips| {
                find(clips, 1)?.copied_at = now_millis();
                Ok(())
            })
            .unwrap();
        assert_eq!(ids(&clips), vec![1, 2]);
    }

    #[test]
    fn a_thing_that_is_not_there_is_an_error() {
        let shelf = shelf_of(vec![clip(1, 10, false)]);
        let error = shelf
            .change(|clips| find(clips, 7).map(|_| ()))
            .unwrap_err();
        assert!(error.contains('7'));
    }

    #[test]
    fn the_oldest_unpinned_things_go_and_the_pinned_ones_stay() {
        let mut clips: Vec<Clip> = (0..MAX_UNPINNED as u32 + 5)
            .map(|id| clip(id, 1000 - id as u64, false))
            .collect();
        clips.push(clip(999, 0, true));
        let shelf = shelf_of(clips);
        let kept = shelf.change(|_| Ok(())).unwrap();
        assert_eq!(kept.len(), MAX_UNPINNED + 1);
        assert!(kept.iter().any(|clip| clip.id == 999));
    }

    #[test]
    fn the_samples_have_every_kind_and_unique_ids() {
        let clips = Shelf::with_samples().change(|_| Ok(())).unwrap();
        for kind in [Kind::Text, Kind::Link, Kind::Color, Kind::Picture] {
            assert!(clips.iter().any(|clip| clip.kind == kind));
        }
        let mut seen = ids(&clips);
        seen.sort();
        seen.dedup();
        assert_eq!(seen.len(), clips.len());
    }
}
