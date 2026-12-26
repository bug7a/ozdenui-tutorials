// Bismillah
//
// clipboard.rs - Copy Shelf
// THE CLIPBOARD OF THE SYSTEM: what is on it now, and writing a thing back so it is ready to paste.
// WHY our own code and not tauri-plugin-clipboard-manager: the plugin gives the text or the picture only, not the types
// of a copy, and the types hold the mark of a password manager ("do not keep this", privacy.rs). Without them the
// first promise of PRIVACY.md could not be kept.
// macOS for now (NSPasteboard). Another system is not read at all (can_watch() says why), so no promise is broken there.

use crate::privacy;

/// What a copy holds, as the shelf keeps it
#[derive(Clone, Debug, PartialEq)]
pub enum Content {
    Text(String),
    Picture(Vec<u8>), // a PNG file
}

/// A copy of the clipboard: the names of its types, and its content. None: a marked copy (it was not read), or nothing
/// the shelf keeps (a file of another kind)
pub struct Copy {
    pub content: Option<Content>,
}

/// The content of a copy, read only when its types have no mark that says "do not keep it"
// WHY a function of its own: the test sees that the content of a marked copy is not even read into memory
// (the window check and the other systems read nothing, so they do not call it)
#[cfg_attr(
    any(feature = "window-check", not(target_os = "macos")),
    allow(dead_code)
)]
fn read_unless_marked(types: &[String], read: impl FnOnce() -> Option<Content>) -> Option<Content> {
    if privacy::is_marked_not_to_keep(types) {
        return None;
    }
    read()
}

// *** THE WINDOW CHECK: it never reads or writes the clipboard of the person at the computer

#[cfg(feature = "window-check")]
pub fn can_watch() -> Result<(), String> {
    Err("The window check does not read your clipboard".to_string())
}

#[cfg(feature = "window-check")]
pub fn change_count() -> Option<isize> {
    None
}

#[cfg(feature = "window-check")]
pub fn read() -> Option<(isize, Copy)> {
    None
}

#[cfg(feature = "window-check")]
pub fn write(_content: &Content, _conceal: bool) -> Result<Option<isize>, String> {
    Ok(None)
}

// *** macOS

#[cfg(all(target_os = "macos", not(feature = "window-check")))]
pub use mac::{can_watch, change_count, read, write};

#[cfg(all(target_os = "macos", not(feature = "window-check")))]
mod mac {
    use super::{read_unless_marked, Content, Copy};
    use objc2::rc::{autoreleasepool, Retained};
    use objc2::runtime::AnyObject;
    use objc2_app_kit::{
        NSBitmapImageFileType, NSBitmapImageRep, NSBitmapImageRepPropertyKey, NSPasteboard,
        NSPasteboardType, NSPasteboardTypePNG, NSPasteboardTypeString, NSPasteboardTypeTIFF,
    };
    use objc2_foundation::{NSData, NSDictionary, NSString};

    // The mark of nspasteboard.org: other clipboard tools do not keep a secret that the shelf puts back
    const CONCEALED_TYPE: &str = "org.nspasteboard.ConcealedType";

    pub fn can_watch() -> Result<(), String> {
        Ok(())
    }

    /// A number that changes with every copy, in any program
    pub fn change_count() -> Option<isize> {
        autoreleasepool(|_| Some(NSPasteboard::generalPasteboard().changeCount()))
    }

    /// The copy and its number. None: it changed while it was read (it is read again at the next look)
    pub fn read() -> Option<(isize, Copy)> {
        autoreleasepool(|_| {
            let board = NSPasteboard::generalPasteboard();
            let count = board.changeCount();
            let types = type_names(&board);
            let content = read_unless_marked(&types, || read_content(&board));
            if board.changeCount() != count {
                return None;
            }
            Some((count, Copy { content }))
        })
    }

    fn type_names(board: &NSPasteboard) -> Vec<String> {
        board
            .types()
            .map(|types| types.to_vec().iter().map(|name| name.to_string()).collect())
            .unwrap_or_default()
    }

    // A text first (a cell of a table also brings a picture of itself), else a picture
    fn read_content(board: &NSPasteboard) -> Option<Content> {
        // SAFETY: the type names are constants of AppKit
        let (string_type, png_type, tiff_type) = unsafe {
            (
                NSPasteboardTypeString,
                NSPasteboardTypePNG,
                NSPasteboardTypeTIFF,
            )
        };
        if let Some(text) = board.stringForType(string_type) {
            return Some(Content::Text(text.to_string()));
        }
        if let Some(png) = board.dataForType(png_type) {
            return Some(Content::Picture(png.to_vec()));
        }
        let tiff = board.dataForType(tiff_type)?;
        png_of(&tiff).map(Content::Picture)
    }

    // WHY: many programs copy a picture as TIFF only; the page shows PNG
    fn png_of(tiff: &NSData) -> Option<Vec<u8>> {
        let picture = NSBitmapImageRep::imageRepWithData(tiff)?;
        let properties: Retained<NSDictionary<NSBitmapImageRepPropertyKey, AnyObject>> =
            NSDictionary::new();
        // SAFETY: an empty dictionary of the type the method asks for
        let png = unsafe {
            picture.representationUsingType_properties(NSBitmapImageFileType::PNG, &properties)
        }?;
        Some(png.to_vec())
    }

    /// The thing goes back on the clipboard. conceal: with the mark of a secret, so no clipboard tool keeps it.
    /// The answer: the change count of the clipboard after it (watch.rs knows the change as the shelf's own)
    pub fn write(content: &Content, conceal: bool) -> Result<Option<isize>, String> {
        autoreleasepool(|_| {
            let board = NSPasteboard::generalPasteboard();
            board.clearContents();
            // SAFETY: the type names are constants of AppKit
            let (string_type, png_type) = unsafe { (NSPasteboardTypeString, NSPasteboardTypePNG) };
            let is_written = match content {
                Content::Text(text) => {
                    board.setString_forType(&NSString::from_str(text), string_type)
                }
                Content::Picture(png) => {
                    board.setData_forType(Some(&NSData::with_bytes(png)), png_type)
                }
            };
            if conceal {
                let concealed: Retained<NSPasteboardType> = NSString::from_str(CONCEALED_TYPE);
                board.setString_forType(&NSString::from_str(""), &concealed);
            }
            if !is_written {
                return Err("The clipboard did not take it".to_string());
            }
            Ok(Some(board.changeCount()))
        })
    }
}

// *** ANOTHER SYSTEM: not read yet

#[cfg(all(not(target_os = "macos"), not(feature = "window-check")))]
pub fn can_watch() -> Result<(), String> {
    Err("Only macOS for now: this system's clipboard is not read".to_string())
}

#[cfg(all(not(target_os = "macos"), not(feature = "window-check")))]
pub fn change_count() -> Option<isize> {
    None
}

#[cfg(all(not(target_os = "macos"), not(feature = "window-check")))]
pub fn read() -> Option<(isize, Copy)> {
    None
}

#[cfg(all(not(target_os = "macos"), not(feature = "window-check")))]
pub fn write(_content: &Content, _conceal: bool) -> Result<Option<isize>, String> {
    Err("Only macOS for now: this system's clipboard is not written".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::privacy::promise;

    // By hand, on a Mac:  cargo test reads_the_clipboard_of_this_computer -- --ignored --nocapture
    // It only reads, and prints the kind and the size of the copy, never its content.
    // WHY ignored: the clipboard of the person at the computer is not a thing for every test run
    #[test]
    #[ignore]
    #[cfg(all(target_os = "macos", not(feature = "window-check")))]
    fn reads_the_clipboard_of_this_computer() {
        assert!(can_watch().is_ok());
        assert!(change_count().is_some());
        let (_, copy) = read().expect("the clipboard changed while it was read: run it again");
        let found = match copy.content {
            Some(Content::Text(text)) => format!("a text of {} characters", text.chars().count()),
            Some(Content::Picture(png)) => format!("a picture, a PNG of {} bytes", png.len()),
            None => "a marked copy, or nothing the shelf keeps (it was not read)".to_string(),
        };
        println!("The clipboard holds {found}");
    }

    #[test]
    fn a_marked_copy_is_not_even_read() {
        promise("What a program marks as secret, like a password from a password manager, never comes onto the shelf.");
        let types = vec![
            "public.utf8-plain-text".to_string(),
            "org.nspasteboard.ConcealedType".to_string(),
        ];
        let content =
            read_unless_marked(&types, || panic!("the content of a marked copy was read"));
        assert_eq!(content, None);

        let plain = vec!["public.utf8-plain-text".to_string()];
        let content = read_unless_marked(&plain, || Some(Content::Text("hello".to_string())));
        assert_eq!(content, Some(Content::Text("hello".to_string())));
    }
}
