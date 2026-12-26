// Bismillah
//
// privacy.rs - Copy Shelf
// THE PROMISE OF PRIVACY.md: every line of it has a test that starts with promise("the same words"). This file has the
// test of the line about the network, and the test that no line is left without its test. The others are in src/
// (privacy.rs, clipboard.rs, shelf.rs). Run them in src-tauri/:  cargo test

use std::fs;
use std::path::{Path, PathBuf};

// Crates and plugins that reach the network. WHY not Cargo.lock: Tauri lists reqwest there for its mobile targets;
// it is not built into the desktop app
const NETWORK_CRATES: [&str; 12] = [
    "reqwest",
    "ureq",
    "hyper",
    "isahc",
    "curl",
    "surf",
    "attohttpc",
    "tungstenite",
    "tauri-plugin-http",
    "tauri-plugin-updater",
    "tauri-plugin-websocket",
    "tauri-plugin-upload",
];
const NETWORK_CODE: [&str; 4] = ["std::net", "TcpStream", "UdpSocket", "TcpListener"];
const NETWORK_PAGE_CODE: [&str; 4] = ["fetch(", "XMLHttpRequest", "WebSocket", "sendBeacon"];
// What the page may reach (connect-src of the security policy): the app itself and its bridge to Rust
const LOCAL_ADDRESSES: [&str; 3] = ["'self'", "ipc:", "http://ipc.localhost"];

fn project_folder() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).to_path_buf()
}

fn privacy_lines() -> Vec<String> {
    let privacy = fs::read_to_string(project_folder().join("../PRIVACY.md")).unwrap();
    privacy
        .lines()
        .filter_map(|line| line.strip_prefix("- "))
        .map(str::to_string)
        .collect()
}

fn promise(words: &str) {
    assert!(
        privacy_lines().iter().any(|line| line == words),
        "PRIVACY.md has no line \"{words}\": the promise and its test must have the same words"
    );
}

/// The texts of the files of a folder that end with the extension
fn texts_of(folder: &Path, extension: &str) -> Vec<String> {
    let mut texts = Vec::new();
    for item in fs::read_dir(folder).unwrap().flatten() {
        let path = item.path();
        if path.extension().is_some_and(|found| found == extension) {
            texts.push(fs::read_to_string(&path).unwrap());
        }
    }
    texts
}

/// The names of the crates of Cargo.toml (every [..dependencies] table, also the ones of one system)
fn crates_of_the_app() -> Vec<String> {
    let cargo_toml = fs::read_to_string(project_folder().join("Cargo.toml")).unwrap();
    let mut crates = Vec::new();
    let mut is_in_dependencies = false;
    for line in cargo_toml.lines().map(str::trim) {
        if line.starts_with('[') {
            is_in_dependencies = line.ends_with("dependencies]");
            continue;
        }
        if !is_in_dependencies || line.starts_with('#') {
            continue;
        }
        if let Some((name, _)) = line.split_once('=') {
            crates.push(name.trim().to_string());
        }
    }
    crates
}

#[test]
fn nothing_leaves_this_computer() {
    promise("Nothing leaves this computer: the app has no way to reach the internet.");

    for name in crates_of_the_app() {
        assert!(
            !NETWORK_CRATES.contains(&name.as_str()),
            "Cargo.toml has {name}, a crate that reaches the network"
        );
    }

    let rust_code = texts_of(&project_folder().join("src"), "rs").join("\n");
    for word in NETWORK_CODE {
        assert!(!rust_code.contains(word), "src/ uses {word}: the network");
    }

    let page_code = texts_of(&project_folder().join("../ui"), "js").join("\n");
    for word in NETWORK_PAGE_CODE {
        assert!(
            !page_code.contains(word),
            "ui/*.js uses {word}: the network"
        );
    }

    let config = fs::read_to_string(project_folder().join("tauri.conf.json")).unwrap();
    let connect = config
        .split("connect-src")
        .nth(1)
        .and_then(|after| after.split([';', '"']).next())
        .expect("the security policy of tauri.conf.json has no connect-src");
    for address in connect.split_whitespace() {
        assert!(
            LOCAL_ADDRESSES.contains(&address),
            "connect-src of tauri.conf.json lets the page reach {address}"
        );
    }
    assert!(
        !config.contains("\"devUrl\""),
        "a devUrl loads the page from a server"
    );

    let capabilities = texts_of(&project_folder().join("capabilities"), "json").join("\n");
    for permission in ["\"http:", "\"websocket:", "\"updater:", "\"upload:"] {
        assert!(
            !capabilities.contains(permission),
            "capabilities/ allows {permission}..."
        );
    }
}

// WHY: a promise without a test can be broken in silence by the next change
#[test]
fn every_line_of_privacy_md_has_a_test_with_the_same_words() {
    let lines = privacy_lines();
    assert!(
        (1..=6).contains(&lines.len()),
        "PRIVACY.md has {} lines of promise: at most seven lines with its title",
        lines.len()
    );

    let mut code = texts_of(&project_folder().join("src"), "rs");
    code.extend(texts_of(&project_folder().join("tests"), "rs"));
    let code = code.join("\n");
    // promise("...") and promise(\n "...",\n) (cargo fmt moves a long text to a line of its own)
    let promised: Vec<String> = code
        .split("promise(")
        .skip(1)
        .filter_map(|after| after.trim_start().strip_prefix('"'))
        .filter_map(|text| text.split('"').next())
        .map(str::to_string)
        .collect();

    for line in lines {
        assert!(
            promised.contains(&line),
            "PRIVACY.md promises \"{line}\", but no test starts with promise(\"{line}\")"
        );
    }
}
