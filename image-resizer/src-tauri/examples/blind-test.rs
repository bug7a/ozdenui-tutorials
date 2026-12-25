// Bismillah
//
// blind-test.rs - Small Copies
// A BLIND TEST OF THE QUALITY: one picture to judge with the eyes, not with numbers.
// For each photo of a folder (../photos, only read) it makes the copies with the code of the app (copies.rs: the same
// reading, resizing and JPEG encoder), finds the part where the email copy loses the most against the original, and
// shows that part five times in a row: the original, the copy for a big screen, for a web page, for an email, and a
// copy far too small. The order of each row is mixed, each tile has only a letter.
//
//   cargo run --example blind-test                       (in src-tauri/: ../photos -> ../blind-test)
//   cargo run --example blind-test -- <photos> <out>
//
// It writes <out>/blind-test.png (the picture) and <out>/key.txt (which letter is which: do not open it before you
// have judged). The photos are never written to, and nothing of this is in the app.
//
// THE SCALE: every tile shows the same part of the scene at the same size: two screen pixels for each pixel of the
// email copy (as an email photo zoomed in to 200%). The others are made to that size with the same Lanczos3 filter.
//
// Started Date: December 2026

#[allow(dead_code)]
#[path = "../src/copies.rs"]
mod copies;

use ab_glyph::{Font, FontRef, PxScale, ScaleFont};
use image::imageops::FilterType;
use image::{DynamicImage, GenericImage, GenericImageView, GrayImage, Rgb, RgbImage};
use std::fmt::Write as _;
use std::fs;
use std::path::{Path, PathBuf};

const FONT_BOLD: &[u8] = include_bytes!("../../ui/basic/font/open-sans/OpenSans-Bold.ttf");
const FONT_REGULAR: &[u8] = include_bytes!("../../ui/basic/font/open-sans/OpenSans-Regular.ttf");

const TILE: u32 = 340; // px of a tile on the sheet
const GAP: u32 = 16;
const MARGIN: u32 = 40;
const ROW_TITLE: u32 = 44;
const ROW_LETTER: u32 = 58;
const ROW_GAP: u32 = 26;
const HEADER: u32 = 150;
const ZOOM: f64 = 2.0; // screen px for each px of the email copy
const LETTERS: [&str; 5] = ["A", "B", "C", "D", "E"];
const PAPER: Rgb<u8> = Rgb([246, 246, 243]);
const INK: Rgb<u8> = Rgb([30, 30, 30]);
const MUTED: Rgb<u8> = Rgb([110, 110, 105]);

/// A version of a photo: None is the original; else max width, max height, JPEG quality
struct Version {
    name: &'static str,
    target: Option<(u32, u32, u8)>,
}

const VERSIONS: [Version; 5] = [
    Version {
        name: "your original",
        target: None,
    },
    Version {
        name: "the app, for a big screen (3840 x 2160, quality 90)",
        target: Some((3840, 2160, 90)),
    },
    Version {
        name: "the app, for a web page (1920 px, quality 70)",
        target: Some((1920, 1920, 70)),
    },
    Version {
        name: "the app, for an email (1600 px, quality 75)",
        target: Some((1600, 1600, 75)),
    },
    Version {
        name: "far too small (640 px, quality 50)",
        target: Some((640, 640, 50)),
    },
];
const EMAIL: usize = 3;
const PHOTO_EXTENSIONS: [&str; 7] = ["jpg", "jpeg", "png", "webp", "tif", "tiff", "heic"];
const TITLE: &str = "Blind test: Small Copies";
const INTRO: [&str; 2] = [
    "Each row: the same part of one photo, five times. Your original, three copies of the app, and one far too small.",
    "The order of every row is mixed. Which ones can you tell apart, and which ones look the same?",
];
const KEY_TITLE: &str = "THE KEY OF THE BLIND TEST (do not read it before you have judged)\n\n";

fn main() {
    let arguments: Vec<String> = std::env::args().skip(1).collect();
    let photos = PathBuf::from(arguments.first().map_or("../photos", String::as_str));
    let out = PathBuf::from(arguments.get(1).map_or("../blind-test", String::as_str));

    let mut paths: Vec<PathBuf> = fs::read_dir(&photos)
        .unwrap_or_else(|error| panic!("{}: {error}", photos.display()))
        .flatten()
        .map(|item| item.path())
        .filter(|path| {
            let extension = path
                .extension()
                .map(|it| it.to_string_lossy().to_lowercase())
                .unwrap_or_default();
            PHOTO_EXTENSIONS.contains(&extension.as_str())
        })
        .collect();
    paths.sort();
    assert!(!paths.is_empty(), "{}: no photos", photos.display());

    let width = MARGIN * 2 + TILE * 5 + GAP * 4;
    let row_height = ROW_TITLE + TILE + ROW_LETTER + ROW_GAP;
    let height = HEADER + row_height * paths.len() as u32 + MARGIN;
    let mut sheet = RgbImage::from_pixel(width, height, PAPER);
    let bold = FontRef::try_from_slice(FONT_BOLD).unwrap();
    let regular = FontRef::try_from_slice(FONT_REGULAR).unwrap();

    let title = Text {
        font: &bold,
        size: 34.0,
        color: INK,
    };
    title.write(&mut sheet, MARGIN, MARGIN - 6, TITLE);
    let intro = Text {
        font: &regular,
        size: 20.0,
        color: MUTED,
    };
    intro.write(&mut sheet, MARGIN, MARGIN + 44, INTRO[0]);
    intro.write(&mut sheet, MARGIN, MARGIN + 72, INTRO[1]);
    let row_title = Text {
        font: &bold,
        size: 24.0,
        color: INK,
    };

    let mut random = Random::from_time();
    let mut key = String::from(KEY_TITLE);
    for (row, path) in paths.iter().enumerate() {
        println!("{} ...", path.display());
        let top = HEADER + row_height * row as u32;
        let stem = path.file_stem().unwrap_or_default();
        let name = stem.to_string_lossy().to_string();
        let tiles = tiles_of(path, &mut key, &name);
        let mut order: Vec<usize> = (0..VERSIONS.len()).collect();
        random.shuffle(&mut order);

        row_title.write(&mut sheet, MARGIN, top, &format!("{}. {name}", row + 1));
        for (place, &version) in order.iter().enumerate() {
            let left = MARGIN + place as u32 * (TILE + GAP);
            let tile_top = top + ROW_TITLE;
            sheet.copy_from(&tiles[version], left, tile_top).unwrap();
            let letter = LETTERS[place];
            let letter_left = left + (TILE - title.width(letter)) / 2;
            title.write(&mut sheet, letter_left, tile_top + TILE + 8, letter);
            let _ = writeln!(key, "  {}{letter}: {}", row + 1, VERSIONS[version].name);
        }
        key.push('\n');
    }

    fs::create_dir_all(&out).unwrap();
    sheet.save(out.join("blind-test.png")).unwrap();
    fs::write(out.join("key.txt"), key).unwrap();
    println!("Ready: {}", out.join("blind-test.png").display());
}

/// The five tiles of a photo, in the order of VERSIONS; the key gets the sizes of the copies
fn tiles_of(path: &Path, key: &mut String, name: &str) -> Vec<RgbImage> {
    let (original, icc) = copies::read_photo(path).unwrap_or_else(|error| panic!("{error}"));
    let (width, height) = original.dimensions();
    let bytes_before = fs::metadata(path).map_or(0, |it| it.len());

    // Every version, read back from its JPEG as a person would open it
    let pictures: Vec<DynamicImage> = VERSIONS
        .iter()
        .map(|version| match version.target {
            None => original.clone(),
            Some((max_width, max_height, quality)) => {
                let small = copies::shrink(original.clone(), max_width, max_height);
                let bytes = copies::encode(&small, false, quality, icc.as_deref()).unwrap();
                let (copy_width, copy_height) = small.dimensions();
                let kilobytes = bytes.len() / 1000;
                let what = version.name;
                let _ = writeln!(
                    key,
                    "  ({name}: {what}: {copy_width} x {copy_height}, {kilobytes} KB)"
                );
                image::load_from_memory(&bytes).unwrap()
            }
        })
        .collect();
    let kilobytes = bytes_before / 1000;
    let _ = writeln!(
        key,
        "  ({name}: your original: {width} x {height}, {kilobytes} KB)"
    );

    // The scene at the scale of the sheet: two px for each px of the email copy
    let scale = ZOOM * pictures[EMAIL].width() as f64 / width as f64;
    let sheet_width = ((width as f64 * scale).round() as u32).max(TILE);
    let sheet_height = ((height as f64 * scale).round() as u32).max(TILE);
    let at_sheet_scale: Vec<RgbImage> = pictures
        .iter()
        .map(|picture| {
            picture
                .resize_exact(sheet_width, sheet_height, FilterType::Lanczos3)
                .to_rgb8()
        })
        .collect();

    let (left, top) = where_it_suffers(&at_sheet_scale[0], &at_sheet_scale[EMAIL]);
    at_sheet_scale
        .iter()
        .map(|picture| picture.view(left, top, TILE, TILE).to_image())
        .collect()
}

/// The tile where the email copy differs most from the original (the sum of the differences of brightness)
fn where_it_suffers(original: &RgbImage, copy: &RgbImage) -> (u32, u32) {
    let (width, height) = original.dimensions();
    let luma =
        |picture: &RgbImage| -> GrayImage { DynamicImage::ImageRgb8(picture.clone()).to_luma8() };
    let (original, copy) = (luma(original), luma(copy));

    // A table of sums: the sum of any rectangle in four reads
    let columns = width as usize + 1;
    let mut sums = vec![0u64; columns * (height as usize + 1)];
    for y in 0..height as usize {
        let mut row = 0u64;
        for x in 0..width as usize {
            let a = original.get_pixel(x as u32, y as u32).0[0] as i32;
            let b = copy.get_pixel(x as u32, y as u32).0[0] as i32;
            row += (a - b).unsigned_abs() as u64;
            sums[(y + 1) * columns + x + 1] = sums[y * columns + x + 1] + row;
        }
    }
    let sum_of = |left: usize, top: usize, size: usize| {
        sums[(top + size) * columns + left + size] + sums[top * columns + left]
            - sums[top * columns + left + size]
            - sums[(top + size) * columns + left]
    };

    let size = TILE as usize;
    let step = size / 8;
    let mut best = (0u64, 0usize, 0usize);
    let mut top = 0;
    while top + size <= height as usize {
        let mut left = 0;
        while left + size <= width as usize {
            let sum = sum_of(left, top, size);
            if sum > best.0 {
                best = (sum, left, top);
            }
            left += step;
        }
        top += step;
    }
    (best.1 as u32, best.2 as u32)
}

/// A font, a size and a color: the look of a text on the sheet
struct Text<'a> {
    font: &'a FontRef<'a>,
    size: f32,
    color: Rgb<u8>,
}

impl Text<'_> {
    fn width(&self, text: &str) -> u32 {
        let scaled = self.font.as_scaled(PxScale::from(self.size));
        let advances = text
            .chars()
            .map(|letter| scaled.h_advance(self.font.glyph_id(letter)));
        advances.sum::<f32>().ceil() as u32
    }

    /// Writes a line of text; top is the top of its line
    fn write(&self, sheet: &mut RgbImage, left: u32, top: u32, text: &str) {
        let scaled = self.font.as_scaled(PxScale::from(self.size));
        let mut x = left as f32;
        let baseline = top as f32 + scaled.ascent();
        let mut previous = None;
        for letter in text.chars() {
            let id = self.font.glyph_id(letter);
            if let Some(previous) = previous {
                x += scaled.kern(previous, id);
            }
            let position = ab_glyph::point(x, baseline);
            let glyph = id.with_scale_and_position(PxScale::from(self.size), position);
            if let Some(outline) = self.font.outline_glyph(glyph) {
                let bounds = outline.px_bounds();
                outline.draw(|gx, gy, coverage| {
                    let px = bounds.min.x as i32 + gx as i32;
                    let py = bounds.min.y as i32 + gy as i32;
                    let (width, height) = (sheet.width() as i32, sheet.height() as i32);
                    if px < 0 || py < 0 || px >= width || py >= height {
                        return;
                    }
                    let pixel = sheet.get_pixel_mut(px as u32, py as u32);
                    for channel in 0..3 {
                        let ground = pixel.0[channel] as f32;
                        let ink = self.color.0[channel] as f32;
                        pixel.0[channel] = (ground + (ink - ground) * coverage).round() as u8;
                    }
                });
            }
            x += scaled.h_advance(id);
            previous = Some(id);
        }
    }
}

/// A small random generator (xorshift), seeded by the clock: a new order at every run
struct Random(u64);

impl Random {
    fn from_time() -> Random {
        let since = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH);
        let nanos = since.map_or(1, |it| it.as_nanos() as u64);
        Random(nanos | 1)
    }

    fn next(&mut self) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0
    }

    fn shuffle(&mut self, items: &mut [usize]) {
        for index in (1..items.len()).rev() {
            let other = (self.next() % (index as u64 + 1)) as usize;
            items.swap(index, other);
        }
    }
}
