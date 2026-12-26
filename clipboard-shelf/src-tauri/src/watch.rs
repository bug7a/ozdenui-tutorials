// Bismillah
//
// watch.rs - Copy Shelf
// THE WATCH: a thread looks at the clipboard a few times a second. A new copy goes onto the shelf (Shelf::take), the
// secrets whose ten minutes are over go, and the page gets the shelf again with the event "shelf-changed".
// WHY a look and not a notice: macOS tells no program that the clipboard changed; its change count is the way.

use crate::clipboard;
use crate::shelf::{now_millis, Shelf};
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter, Manager};

const LOOK_EVERY: Duration = Duration::from_millis(300);
pub const CHANGED_EVENT: &str = "shelf-changed";

pub fn start(app: &AppHandle) {
    let reason = clipboard::can_watch().err();
    app.state::<Shelf>().set_not_watching(reason.clone());
    let app = app.clone();
    let can_read = reason.is_none();
    thread::spawn(move || {
        let mut last_seen = None;
        loop {
            let shelf = app.state::<Shelf>();
            let mut is_changed = shelf.drop_expired(now_millis());
            if can_read {
                is_changed |= look_at_the_clipboard(&shelf, &mut last_seen);
            }
            if is_changed {
                if let Ok(clips) = shelf.list() {
                    let _ = app.emit(CHANGED_EVENT, clips);
                }
            }
            thread::sleep(LOOK_EVERY);
        }
    });
}

/// True: a new copy came onto the shelf
fn look_at_the_clipboard(shelf: &Shelf, last_seen: &mut Option<isize>) -> bool {
    let count = clipboard::change_count();
    if count.is_none() || count == *last_seen {
        return false;
    }
    // The shelf put a thing back (use_clip): not a new copy
    if shelf.is_own_write(count) {
        *last_seen = count;
        return false;
    }
    // WHY seen, not read: what was copied while the shelf was paused does not come in when it goes on again.
    // The clipboard holds it now, so no row is "Ready to paste".
    if shelf.is_paused() {
        *last_seen = count;
        return shelf.forget_ready();
    }
    // None: the clipboard changed while it was read; it is read again at the next look
    let Some((read_count, copy)) = clipboard::read() else {
        return false;
    };
    *last_seen = Some(read_count);
    match copy.content {
        Some(content) => shelf.take(content, now_millis()),
        // A marked password, or a copy the shelf does not keep: it is on the clipboard, not on the shelf
        None => shelf.forget_ready(),
    }
}
