// Bismillah
//
// make-samples.rs - Small Copies
// THE SAMPLES OF THE PAGE IN A BROWSER (ui/backend.js: the sample job and the compare view without Rust).
// From the photos of a folder (../photos, only read) it writes into ui/samples/:
//   <name>.jpg            the photo, SAMPLE_WIDTH px wide (it stands for the photo in the compare view)
//   <name>-<target>.jpg   its copy for email, web and screen, made with the code of the app (copies.rs), as much
//                         smaller than the sample photo as the real copy is than the photo of the compare view of the
//                         app (twice the copy at most, compare_picture): the browser shows what the app shows
//   samples.js            the real numbers, measured on the whole photos: their size and the size of each copy
//
//   cargo run --example make-samples                       (in src-tauri/: ../photos -> ../ui/samples)
//   cargo run --example make-samples -- <photos> <samples>
//
// Started Date: December 2026

#[allow(dead_code)]
#[path = "../src/copies.rs"]
mod copies;

use image::GenericImageView;
use std::fmt::Write as _;
use std::fs;
use std::path::PathBuf;

/// The width of a sample photo: small, as the samples are in the app too
const SAMPLE_WIDTH: u32 = 960;
/// The quality of a sample photo: high, it stands for the photo itself
const SAMPLE_QUALITY: u8 = 90;
/// The targets of ui/app.js (TARGETS): key, max width, max height, quality
const TARGETS: [(&str, u32, u32, u8); 3] = [
    ("email", 1600, 1600, 75),
    ("web", 1920, 1920, 70),
    ("screen", 3840, 2160, 90),
];
const PHOTO_EXTENSIONS: [&str; 4] = ["jpg", "jpeg", "png", "heic"];

fn main() {
    let arguments: Vec<String> = std::env::args().skip(1).collect();
    let photos = PathBuf::from(arguments.first().map_or("../photos", String::as_str));
    let out = PathBuf::from(arguments.get(1).map_or("../ui/samples", String::as_str));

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
    fs::create_dir_all(&out).unwrap();

    let mut script = String::from(
        "/* samples.js - Small Copies: made by src-tauri/examples/make-samples.rs, do not edit it.\n\
         The sample photos of the page in a browser (ui/samples/), with the real numbers of the whole photos:\n\
         [name, bytes, width, height, { target: [bytes, width, height] }]. */\n\n\
         \"use strict\";\n\nBackend.SAMPLE_PHOTOS = [\n",
    );
    for path in &paths {
        println!("{} ...", path.display());
        let stem = path.file_stem().unwrap_or_default().to_string_lossy();
        let name = path.file_name().unwrap_or_default().to_string_lossy();
        let bytes = fs::metadata(path).map_or(0, |it| it.len());
        let (photo, icc) = copies::read_photo(path).unwrap_or_else(|error| panic!("{error}"));
        let (width, height) = photo.dimensions();

        let sample = copies::shrink(photo.clone(), SAMPLE_WIDTH, SAMPLE_WIDTH);
        let sample_bytes = copies::encode(&sample, false, SAMPLE_QUALITY, icc.as_deref()).unwrap();
        fs::write(out.join(format!("{stem}.jpg")), sample_bytes).unwrap();

        let mut results = Vec::new();
        for (key, max_width, max_height, quality) in TARGETS {
            // The real copy: its numbers
            let copy = copies::shrink(photo.clone(), max_width, max_height);
            let copy_bytes = copies::encode(&copy, false, quality, icc.as_deref()).unwrap();
            let (copy_width, copy_height) = copy.dimensions();
            results.push(format!(
                "{key}: [{}, {copy_width}, {copy_height}]",
                copy_bytes.len()
            ));
            // Its sample: the photo of the compare view is twice the copy at most; the sample photo stands for it
            let shown = copies::shrink(photo.clone(), copy_width * 2, copy_height * 2);
            let part = SAMPLE_WIDTH as f64 / shown.width().max(shown.height()) as f64;
            let small_width = ((copy_width as f64 * part).round() as u32).max(1);
            let small_height = ((copy_height as f64 * part).round() as u32).max(1);
            let small = copies::shrink(photo.clone(), small_width, small_height);
            let small_bytes = copies::encode(&small, false, quality, icc.as_deref()).unwrap();
            fs::write(out.join(format!("{stem}-{key}.jpg")), small_bytes).unwrap();
        }
        let _ = writeln!(
            script,
            "    [\"{name}\", {bytes}, {width}, {height}, {{ {} }}],",
            results.join(", ")
        );
    }
    script.push_str("];\n");
    fs::write(out.join("samples.js"), script).unwrap();
    println!("Ready: {}", out.display());
}
