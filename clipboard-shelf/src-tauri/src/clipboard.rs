// Bismillah
//
// clipboard.rs - Copy Shelf
// THE CLIPBOARD OF THE SYSTEM: what is on it now, and writing a thing back so it is ready to paste.
// WHY our own code and not tauri-plugin-clipboard-manager: the plugin gives the text or the picture only, not the types
// of a copy, and the types hold the mark of a password manager ("do not keep this", privacy.rs). Without them the
// first promise of PRIVACY.md could not be kept.
// Windows (the clipboard functions of user32) and macOS (NSPasteboard). Another system (Linux) is not read at all
// (can_watch() says why), so no promise is broken there.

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
// (Linux reads nothing, so it does not call it)
#[cfg_attr(not(any(target_os = "macos", windows)), allow(dead_code))]
fn read_unless_marked(types: &[String], read: impl FnOnce() -> Option<Content>) -> Option<Content> {
    if privacy::is_marked_not_to_keep(types) {
        return None;
    }
    read()
}

// WHY no stand-in for the window check: it runs on the build computer, whose clipboard holds a sample text, and it
// plays the real reader and writer there

// *** macOS

#[cfg(target_os = "macos")]
pub use mac::{can_watch, change_count, read, write};

#[cfg(target_os = "macos")]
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

// *** WINDOWS

#[cfg(windows)]
pub use win::{can_watch, change_count, read, write};

#[cfg(windows)]
mod win {
    use super::{dib, read_unless_marked, Content, Copy};
    use std::ffi::c_void;
    use std::thread;
    use std::time::Duration;

    type Handle = *mut c_void;

    const CF_UNICODETEXT: u32 = 13;
    const CF_DIB: u32 = 8;
    const GMEM_MOVEABLE: u32 = 0x0002;
    const OPEN_TRIES: u32 = 10; // another program may hold the clipboard for a moment
    const OPEN_WAIT: Duration = Duration::from_millis(10);
    const NAME_LENGTH: usize = 256;
    const PNG_FORMAT: &str = "PNG"; // the format of browsers, Office and the Snipping Tool: a PNG file as it is
                                    // The marks a program puts on its copy (KeePass, Bitwarden, 1Password...): privacy.rs knows them by these names
    const EXCLUDE_FORMAT: &str = "ExcludeClipboardContentFromMonitorProcessing";
    const HISTORY_FORMAT: &str = "CanIncludeInClipboardHistory"; // its DWORD 0: "do not keep this"
    const CLOUD_FORMAT: &str = "CanUploadToCloudClipboard";

    #[link(name = "user32")]
    extern "system" {
        fn OpenClipboard(owner: Handle) -> i32;
        fn CloseClipboard() -> i32;
        fn EmptyClipboard() -> i32;
        fn GetClipboardSequenceNumber() -> u32;
        fn EnumClipboardFormats(format: u32) -> u32;
        fn GetClipboardFormatNameW(format: u32, name: *mut u16, length: i32) -> i32;
        fn RegisterClipboardFormatW(name: *const u16) -> u32;
        fn GetClipboardData(format: u32) -> Handle;
        fn SetClipboardData(format: u32, memory: Handle) -> Handle;
    }

    #[link(name = "kernel32")]
    extern "system" {
        fn GlobalAlloc(flags: u32, bytes: usize) -> Handle;
        fn GlobalFree(memory: Handle) -> Handle;
        fn GlobalLock(memory: Handle) -> *mut c_void;
        fn GlobalUnlock(memory: Handle) -> i32;
        fn GlobalSize(memory: Handle) -> usize;
    }

    /// The clipboard is open while this lives: one program at a time may open it
    struct Opened;

    impl Opened {
        fn new() -> Option<Opened> {
            for _ in 0..OPEN_TRIES {
                // SAFETY: no owner window, as clipboard tools do: EmptyClipboard + SetClipboardData work with it
                if unsafe { OpenClipboard(std::ptr::null_mut()) } != 0 {
                    return Some(Opened);
                }
                thread::sleep(OPEN_WAIT);
            }
            None
        }
    }

    impl Drop for Opened {
        fn drop(&mut self) {
            // SAFETY: the clipboard was opened by Opened::new()
            unsafe { CloseClipboard() };
        }
    }

    fn format_of(name: &str) -> u32 {
        let wide: Vec<u16> = name.encode_utf16().chain(std::iter::once(0)).collect();
        // SAFETY: a text that ends with 0; the same name gives the same number in every program
        unsafe { RegisterClipboardFormatW(wide.as_ptr()) }
    }

    pub fn can_watch() -> Result<(), String> {
        Ok(())
    }

    /// A number that changes with every copy, in any program
    pub fn change_count() -> Option<isize> {
        // SAFETY: no argument, it only reads a number
        Some(unsafe { GetClipboardSequenceNumber() } as isize)
    }

    /// The copy and its number. None: the clipboard is held by another program, or it changed while it was read (it is
    /// read again at the next look)
    pub fn read() -> Option<(isize, Copy)> {
        let count = change_count()?;
        let content = {
            let _opened = Opened::new()?;
            let types = type_names();
            read_unless_marked(&types, read_content)
        };
        if change_count()? != count {
            return None;
        }
        Some((count, Copy { content }))
    }

    /// The names of the registered formats of the copy. A DWORD 0 of CanIncludeInClipboardHistory adds its mark "=0".
    fn type_names() -> Vec<String> {
        let mut names = Vec::new();
        let mut format = 0;
        loop {
            // SAFETY: the clipboard is open (read)
            format = unsafe { EnumClipboardFormats(format) };
            if format == 0 {
                return names;
            }
            let Some(name) = name_of(format) else {
                continue;
            };
            if name == HISTORY_FORMAT && dword_of(format) == Some(0) {
                names.push(format!("{HISTORY_FORMAT}=0"));
            }
            names.push(name);
        }
    }

    /// None: a format of the system (CF_TEXT...), which has no name
    fn name_of(format: u32) -> Option<String> {
        let mut buffer = [0u16; NAME_LENGTH];
        // SAFETY: the buffer has the room its length says
        let length =
            unsafe { GetClipboardFormatNameW(format, buffer.as_mut_ptr(), NAME_LENGTH as i32) };
        if length <= 0 {
            return None;
        }
        Some(String::from_utf16_lossy(&buffer[..length as usize]))
    }

    /// The bytes of a format of the copy (None: the copy does not have it)
    fn bytes_of(format: u32) -> Option<Vec<u8>> {
        // SAFETY: the clipboard is open; the memory belongs to it, it is only read between Lock and Unlock
        unsafe {
            let memory = GetClipboardData(format);
            if memory.is_null() {
                return None;
            }
            let start = GlobalLock(memory) as *const u8;
            if start.is_null() {
                return None;
            }
            let bytes = std::slice::from_raw_parts(start, GlobalSize(memory)).to_vec();
            GlobalUnlock(memory);
            Some(bytes)
        }
    }

    fn dword_of(format: u32) -> Option<u32> {
        let bytes = bytes_of(format)?;
        let first: [u8; 4] = bytes.get(..4)?.try_into().ok()?;
        Some(u32::from_le_bytes(first))
    }

    // A text first (a cell of a table also brings a picture of itself), else a picture: its PNG, else its bitmap
    fn read_content() -> Option<Content> {
        if let Some(bytes) = bytes_of(CF_UNICODETEXT) {
            let units: Vec<u16> = bytes
                .as_chunks::<2>()
                .0
                .iter()
                .map(|pair| u16::from_le_bytes(*pair))
                .take_while(|unit| *unit != 0)
                .collect();
            return Some(Content::Text(String::from_utf16_lossy(&units)));
        }
        if let Some(png) = bytes_of(format_of(PNG_FORMAT)) {
            return Some(Content::Picture(png));
        }
        let bitmap = bytes_of(CF_DIB)?;
        dib::to_png(&bitmap).map(Content::Picture)
    }

    /// The thing goes back on the clipboard. conceal: with the marks of a secret, so no clipboard tool (and not the
    /// clipboard history of Windows, Win + V) keeps it. The answer: the number of the clipboard after it (watch.rs)
    pub fn write(content: &Content, conceal: bool) -> Result<Option<isize>, String> {
        let opened = Opened::new().ok_or("Another program holds the clipboard: try again")?;
        // SAFETY: the clipboard is open
        unsafe { EmptyClipboard() };
        let is_written = match content {
            Content::Text(text) => {
                let bytes: Vec<u8> = text
                    .encode_utf16()
                    .chain(std::iter::once(0))
                    .flat_map(u16::to_le_bytes)
                    .collect();
                put(CF_UNICODETEXT, &bytes)
            }
            Content::Picture(png) => {
                let is_png_written = put(format_of(PNG_FORMAT), png);
                // WHY a bitmap too: Paint and older programs paste only the bitmap of Windows
                let is_bitmap_written =
                    dib::from_png(png).is_some_and(|bitmap| put(CF_DIB, &bitmap));
                is_png_written || is_bitmap_written
            }
        };
        if conceal {
            put(format_of(EXCLUDE_FORMAT), &0u32.to_le_bytes());
            put(format_of(HISTORY_FORMAT), &0u32.to_le_bytes());
            put(format_of(CLOUD_FORMAT), &0u32.to_le_bytes());
        }
        drop(opened);
        if !is_written {
            return Err("The clipboard did not take it".to_string());
        }
        Ok(change_count())
    }

    /// A format of the copy that is being written. The clipboard keeps the memory; on a failure it is freed here.
    fn put(format: u32, bytes: &[u8]) -> bool {
        // SAFETY: the clipboard is open; the memory has the room for the bytes
        unsafe {
            let memory = GlobalAlloc(GMEM_MOVEABLE, bytes.len().max(1));
            if memory.is_null() {
                return false;
            }
            let start = GlobalLock(memory) as *mut u8;
            if start.is_null() {
                GlobalFree(memory);
                return false;
            }
            std::ptr::copy_nonoverlapping(bytes.as_ptr(), start, bytes.len());
            GlobalUnlock(memory);
            if SetClipboardData(format, memory).is_null() {
                GlobalFree(memory);
                return false;
            }
            true
        }
    }
}

// *** THE BITMAP OF WINDOWS (CF_DIB) and PNG. WHY not only in Windows: the tests of every system check it.
#[cfg(any(windows, test))]
mod dib {
    const HEADER_SIZE: usize = 40; // BITMAPINFOHEADER
    const BI_RGB: u32 = 0;
    const BI_BITFIELDS: u32 = 3;
    const MASKS_SIZE: usize = 12; // the three color masks after the header of a BI_BITFIELDS bitmap

    fn number(bytes: &[u8], at: usize) -> Option<u32> {
        Some(u32::from_le_bytes(bytes.get(at..at + 4)?.try_into().ok()?))
    }

    fn short(bytes: &[u8], at: usize) -> Option<u16> {
        Some(u16::from_le_bytes(bytes.get(at..at + 2)?.try_into().ok()?))
    }

    /// A bitmap of 24 or 32 bits as (width, height, RGBA from the top row). Another bitmap: None
    pub fn to_rgba(dib: &[u8]) -> Option<(u32, u32, Vec<u8>)> {
        let header_size = number(dib, 0)? as usize;
        let width = number(dib, 4)? as i32;
        let height = number(dib, 8)? as i32;
        let bits = short(dib, 14)? as usize;
        let compression = number(dib, 16)?;
        let colors_used = number(dib, 32)? as usize;
        let is_known =
            (bits == 24 || bits == 32) && (compression == BI_RGB || compression == BI_BITFIELDS);
        if width <= 0 || height == 0 || !is_known {
            return None;
        }
        let has_masks = compression == BI_BITFIELDS && header_size == HEADER_SIZE;
        let start = header_size + if has_masks { MASKS_SIZE } else { 0 } + colors_used * 4;
        let (width, rows, pixel_size) = (width as usize, height.unsigned_abs() as usize, bits / 8);
        let stride = (width * pixel_size + 3) & !3; // every row is a multiple of 4 bytes
        let pixels = dib.get(start..start + stride * rows)?;
        let mut rgba = Vec::with_capacity(width * rows * 4);
        for row in 0..rows {
            // WHY: a positive height is a bitmap from its bottom row up
            let source_row = if height > 0 { rows - 1 - row } else { row };
            let line = &pixels[source_row * stride..][..width * pixel_size];
            for pixel in line.chunks_exact(pixel_size) {
                let alpha = if pixel_size == 4 { pixel[3] } else { u8::MAX };
                rgba.extend([pixel[2], pixel[1], pixel[0], alpha]);
            }
        }
        // WHY: most programs leave the fourth byte of a 32-bit bitmap at 0; it is not a transparent picture
        if rgba.as_chunks::<4>().0.iter().all(|pixel| pixel[3] == 0) {
            rgba.as_chunks_mut::<4>()
                .0
                .iter_mut()
                .for_each(|pixel| pixel[3] = u8::MAX);
        }
        Some((width as u32, rows as u32, rgba))
    }

    /// A 32-bit bitmap from its bottom row up, as Windows makes them
    pub fn from_rgba(width: u32, height: u32, rgba: &[u8]) -> Vec<u8> {
        let row_size = width as usize * 4;
        let mut dib = Vec::with_capacity(HEADER_SIZE + rgba.len());
        dib.extend((HEADER_SIZE as u32).to_le_bytes());
        dib.extend((width as i32).to_le_bytes());
        dib.extend((height as i32).to_le_bytes());
        dib.extend(1u16.to_le_bytes()); // planes
        dib.extend(32u16.to_le_bytes()); // bits
        dib.extend(BI_RGB.to_le_bytes());
        dib.extend((rgba.len() as u32).to_le_bytes());
        dib.extend([0u8; 16]); // the resolution and the colors: not used
        for row in rgba.chunks_exact(row_size).rev() {
            for pixel in row.as_chunks::<4>().0 {
                dib.extend([pixel[2], pixel[1], pixel[0], pixel[3]]);
            }
        }
        dib
    }

    pub fn to_png(dib: &[u8]) -> Option<Vec<u8>> {
        let (width, height, rgba) = to_rgba(dib)?;
        let mut png = Vec::new();
        {
            let mut encoder = png::Encoder::new(&mut png, width, height);
            encoder.set_color(png::ColorType::Rgba);
            encoder.set_depth(png::BitDepth::Eight);
            let mut writer = encoder.write_header().ok()?;
            writer.write_image_data(&rgba).ok()?;
        }
        Some(png)
    }

    pub fn from_png(png: &[u8]) -> Option<Vec<u8>> {
        let mut decoder = png::Decoder::new(std::io::Cursor::new(png));
        // WHY: every PNG becomes 8 bits a sample, a palette becomes its colors
        decoder.set_transformations(png::Transformations::normalize_to_color8());
        let mut reader = decoder.read_info().ok()?;
        let (width, height) = (reader.info().width, reader.info().height);
        // WHY 8 bytes a pixel: room for any kind of picture (16-bit RGBA is the largest)
        let mut buffer = vec![0u8; width as usize * height as usize * 8];
        let frame = reader.next_frame(&mut buffer).ok()?;
        let samples = &buffer[..frame.buffer_size()];
        let rgba: Vec<u8> = match frame.color_type {
            png::ColorType::Rgba => samples.to_vec(),
            png::ColorType::Rgb => samples
                .as_chunks::<3>()
                .0
                .iter()
                .flat_map(|pixel| [pixel[0], pixel[1], pixel[2], u8::MAX])
                .collect(),
            png::ColorType::GrayscaleAlpha => samples
                .as_chunks::<2>()
                .0
                .iter()
                .flat_map(|pixel| [pixel[0], pixel[0], pixel[0], pixel[1]])
                .collect(),
            png::ColorType::Grayscale => samples
                .iter()
                .flat_map(|&gray| [gray, gray, gray, u8::MAX])
                .collect(),
            png::ColorType::Indexed => return None,
        };
        Some(from_rgba(width, height, &rgba))
    }
}

// *** ANOTHER SYSTEM (Linux): not read yet

#[cfg(not(any(target_os = "macos", windows)))]
pub fn can_watch() -> Result<(), String> {
    Err("Only Windows and macOS for now: this system's clipboard is not read".to_string())
}

#[cfg(not(any(target_os = "macos", windows)))]
pub fn change_count() -> Option<isize> {
    None
}

#[cfg(not(any(target_os = "macos", windows)))]
pub fn read() -> Option<(isize, Copy)> {
    None
}

#[cfg(not(any(target_os = "macos", windows)))]
pub fn write(_content: &Content, _conceal: bool) -> Result<Option<isize>, String> {
    Err("Only Windows and macOS for now: this system's clipboard is not written".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::privacy::promise;

    #[test]
    fn a_marked_copy_is_not_even_read() {
        promise("What a program marks as secret, like a password from a password manager, never comes onto the shelf.");
        let marks = [
            "org.nspasteboard.ConcealedType",               // macOS
            "ExcludeClipboardContentFromMonitorProcessing", // Windows
            "CanIncludeInClipboardHistory=0",               // Windows: its DWORD 0
            "Clipboard Viewer Ignore",                      // Windows: KeePass
        ];
        for mark in marks {
            let types = vec!["CF_UNICODETEXT".to_string(), mark.to_string()];
            let content = read_unless_marked(&types, || {
                panic!("the content of a copy marked {mark} was read")
            });
            assert_eq!(content, None);
        }

        let plain = vec![
            "public.utf8-plain-text".to_string(),
            "CanIncludeInClipboardHistory".to_string(),
        ];
        let content = read_unless_marked(&plain, || Some(Content::Text("hello".to_string())));
        assert_eq!(content, Some(Content::Text("hello".to_string())));
    }

    // A red, a green, a blue and a half white pixel: 2 x 2
    const PIXELS: [u8; 16] = [
        255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 128,
    ];

    #[test]
    fn a_windows_bitmap_and_a_png_go_both_ways() {
        let bitmap = dib::from_rgba(2, 2, &PIXELS);
        assert_eq!(dib::to_rgba(&bitmap), Some((2, 2, PIXELS.to_vec())));

        let png = dib::to_png(&bitmap).unwrap();
        assert_eq!(&png[1..4], b"PNG");
        assert_eq!(dib::from_png(&png), Some(bitmap));
    }

    #[test]
    fn a_bitmap_of_24_bits_from_the_top_row_is_read() {
        // A 1 x 2 bitmap, top row first (a negative height): blue over red, each row 4 bytes
        let mut bitmap = dib::from_rgba(1, 2, &PIXELS[..8])[..40].to_vec();
        bitmap[8..12].copy_from_slice(&(-2i32).to_le_bytes());
        bitmap[14..16].copy_from_slice(&24u16.to_le_bytes());
        bitmap.extend([255, 0, 0, 0, 0, 0, 255, 0]);
        let (width, height, rgba) = dib::to_rgba(&bitmap).unwrap();
        assert_eq!((width, height), (1, 2));
        assert_eq!(rgba, vec![0, 0, 255, 255, 255, 0, 0, 255]);
    }
}
