// make-rides.rs - the big test file of Long Table
//
// Writes five million made-up bicycle rides into the temp folder of the computer (never into the project):
//   Windows: %TEMP%\long-table\rides.csv     macOS / Linux: $TMPDIR/long-table/rides.csv (or /tmp)
// Run it in src-tauri/:
//   cargo run --release --example make-rides             (5,000,000 rides, about 450 MB, a few seconds)
//   cargo run --release --example make-rides -- 20000    (fewer rides, to try something fast)
//
// Everything in the file is made up: the stations are invented words, no real place, no person, no brand, no e-mail.
// The same file comes out at every run (a fixed seed). Bicycle 0417 is lost: after its last ride (LOST_LAST_ROW, the
// row printed at the end) it never rides again.

use std::fs;
use std::io::{BufWriter, Write};
use std::time::Instant;

const DEFAULT_RIDES: u64 = 5_000_000;
const LOST_BICYCLE: u32 = 417;
// The data row of the last ride of bicycle 0417 (row 1 is the first ride under the header line)
const LOST_LAST_ROW: u64 = 4_812_377;
const BICYCLES: u32 = 1200;
// The first number of the dice: "LongTabl" in ASCII
const SEED: u64 = 0x4C6F_6E67_5461_626C;
// 2024-04-01 05:30:00, in seconds of the civil calendar from 1970-01-01 (no time zone: a plain local time)
const FIRST_START: i64 = 1_711_949_400;
const MAX_GAP_SECONDS: u64 = 25; // between two rides: about 12 s, so five million rides last about two years

const STATIONS: [&str; 30] = [
    "Velmora Pier",
    "Tarrowind Square",
    "Quillmere Gate",
    "Osbrank Market",
    "Fennoway Park",
    "Lirrabel Bridge",
    "Corvanne Steps",
    "Haskelow Yard",
    "Mirrowdale Hill",
    "Pennistrel Locks",
    "Strovanne Terrace",
    "Ulberin Corner",
    "Wendrasko Quay",
    "Yarrowick Hall",
    "Zellamont Garden",
    "Brovanthe Square",
    "Calloquay Pier",
    "Dremmerly Gate",
    "Elsaborn Market",
    "Grisdane Park",
    "Velmora Old Mill",
    "Tarrowind Library",
    "Quillmere Tram Depot",
    "Osbrank Clock Tower",
    "Fennoway Fountain",
    "Lirrabel Harbour",
    "Corvanne Glasshouse",
    "Haskelow Rope Walk",
    "Mirrowdale Salt Store",
    "Pennistrel Bell Yard",
];

// A few rides have a note. Some have a comma or quotes, so the file has quoted fields as a real export does.
const NOTES: [&str; 10] = [
    "Bell was loose",
    "Seat too low, raised it",
    "Rider said the chain \"jumped\" twice",
    "Basket bent; still usable",
    "Returned with a flat tyre",
    "Front light did not turn on",
    "Docked on the second try",
    "Rain, short ride",
    "Brakes squeak",
    "Left at the dock next to it, moved back",
];
const LOST_NOTE: &str = "Not docked at the end, lock open; bicycle not found";

/// A small random number maker (splitmix64): the same numbers at every run
struct Dice(u64);

impl Dice {
    fn next(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    fn below(&mut self, count: u64) -> u64 {
        self.next() % count
    }
}

/// 1711949400 -> "2024-04-01 05:30:00" (the days of the civil calendar, from H. Hinnant's algorithm)
fn date_time_text(seconds: i64) -> String {
    let days = seconds.div_euclid(86_400);
    let in_day = seconds.rem_euclid(86_400);
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let day_of_era = z.rem_euclid(146_097);
    let year_of_era =
        (day_of_era - day_of_era / 1460 + day_of_era / 36_524 - day_of_era / 146_096) / 365;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let month_index = (5 * day_of_year + 2) / 153;
    let day = day_of_year - (153 * month_index + 2) / 5 + 1;
    let month = if month_index < 10 {
        month_index + 3
    } else {
        month_index - 9
    };
    let year = year_of_era + era * 400 + i64::from(month <= 2);
    format!(
        "{year:04}-{month:02}-{day:02} {:02}:{:02}:{:02}",
        in_day / 3600,
        in_day % 3600 / 60,
        in_day % 60
    )
}

/// A text with a comma, a quote or a line break goes between quotes, its quotes doubled (RFC 4180)
fn csv_field(text: &str) -> String {
    if text.contains([',', '"', '\n', '\r']) {
        format!("\"{}\"", text.replace('"', "\"\""))
    } else {
        text.to_string()
    }
}

/// Most rides are short; a few are long
fn ride_minutes(dice: &mut Dice) -> u64 {
    match dice.below(100) {
        0..=69 => 3 + dice.below(15),
        70..=94 => 18 + dice.below(30),
        _ => 48 + dice.below(120),
    }
}

/// 1.00 to unlock, then 0.20 a minute, at most 15.00 (in cents)
fn price_cents(minutes: u64) -> u64 {
    (100 + minutes * 20).min(1500)
}

fn main() {
    let rides: u64 = match std::env::args().nth(1) {
        None => DEFAULT_RIDES,
        Some(text) => match text.replace(['_', ','], "").parse() {
            Ok(count) if count > 0 => count,
            _ => {
                eprintln!("The count of rides is a number above 0, not \"{text}\"");
                std::process::exit(2);
            }
        },
    };
    // A smaller file keeps the lost bicycle near its end too
    let lost_row = if rides >= DEFAULT_RIDES {
        LOST_LAST_ROW
    } else {
        (rides * 24 / 25).max(1)
    };

    let folder = std::env::temp_dir().join("long-table");
    let path = folder.join("rides.csv");
    // WHY a part file first: an app that opens rides.csv while it is written would see half of it
    let part = folder.join("rides.csv.part");
    if let Err(error) = fs::create_dir_all(&folder) {
        eprintln!("{}: {error}", folder.display());
        std::process::exit(1);
    }

    let started = Instant::now();
    let result = write_rides(&part, rides, lost_row).and_then(|()| fs::rename(&part, &path));
    if let Err(error) = result {
        let _ = fs::remove_file(&part);
        eprintln!("{}: {error}", path.display());
        std::process::exit(1);
    }

    let size = fs::metadata(&path).map(|it| it.len()).unwrap_or(0);
    println!("Written: {}", path.display());
    println!(
        "{} rides, {:.1} MB, in {:.1} s",
        group_digits(rides),
        size as f64 / 1_000_000.0,
        started.elapsed().as_secs_f64()
    );
    println!(
        "Bicycle {LOST_BICYCLE:04} is lost: its last ride is data row {} (ride {}, line {} of the file with its header).",
        group_digits(lost_row),
        group_digits(lost_row),
        group_digits(lost_row + 1)
    );
}

fn write_rides(path: &std::path::Path, rides: u64, lost_row: u64) -> std::io::Result<()> {
    let mut out = BufWriter::with_capacity(8 << 20, fs::File::create(path)?);
    let mut dice = Dice(SEED);
    let mut start = FIRST_START;
    // WHY \r\n: the line end of a spreadsheet export on Windows
    out.write_all(b"ride,start,from,to,bicycle,minutes,price,note\r\n")?;

    for row in 1..=rides {
        start += dice.below(MAX_GAP_SECONDS + 1) as i64;
        let from = dice.below(STATIONS.len() as u64) as usize;
        let mut to = dice.below(STATIONS.len() as u64) as usize;
        if to == from && dice.below(4) != 0 {
            to = (to + 1) % STATIONS.len();
        }
        let mut bicycle = 1 + dice.below(u64::from(BICYCLES)) as u32;
        // After its last ride bicycle 0417 is never taken again
        while bicycle == LOST_BICYCLE && row > lost_row {
            bicycle = 1 + dice.below(u64::from(BICYCLES)) as u32;
        }
        let is_lost_ride = row == lost_row;
        if is_lost_ride {
            bicycle = LOST_BICYCLE;
        }
        let minutes = ride_minutes(&mut dice);
        let price = price_cents(minutes);
        let note = if is_lost_ride {
            LOST_NOTE
        } else if dice.below(40) == 0 {
            NOTES[dice.below(NOTES.len() as u64) as usize]
        } else {
            ""
        };
        writeln_ride(
            &mut out,
            row,
            &date_time_text(start),
            STATIONS[from],
            STATIONS[to],
            bicycle,
            minutes,
            price,
            note,
        )?;
    }
    out.flush()?;
    out.get_ref().sync_all()
}

#[allow(clippy::too_many_arguments)]
fn writeln_ride(
    out: &mut impl Write,
    row: u64,
    start: &str,
    from: &str,
    to: &str,
    bicycle: u32,
    minutes: u64,
    price: u64,
    note: &str,
) -> std::io::Result<()> {
    write!(
        out,
        "{row},{start},{from},{to},{bicycle:04},{minutes},{}.{:02},{}\r\n",
        price / 100,
        price % 100,
        csv_field(note)
    )
}

/// 5000000 -> "5,000,000"
fn group_digits(number: u64) -> String {
    let digits = number.to_string();
    let mut text = String::new();
    for (index, digit) in digits.chars().enumerate() {
        if index > 0 && (digits.len() - index).is_multiple_of(3) {
            text.push(',');
        }
        text.push(digit);
    }
    text
}
