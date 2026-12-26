# 10. Building and releasing

*Türkçe: [10. Derleme ve yayınlama](turkce/10-building-and-releasing.md)*

From your project to a file that other people install: the build, the version, the installers of every system, a
release on GitHub, and what a user sees the first time the app opens.

## cargo tauri build

In the root of the project:

```sh
cargo tauri build
```

It compiles the app in release mode and makes the installers of the system it runs on:

| System (2026-11-20) | Time | The app | The installers |
|---|---|---|---|
| macOS (Apple Silicon) | 2 min 7 s | `Tauri Starter.app` 3.6 MB | `Tauri Starter_0.1.0_aarch64.dmg` 1.7 MB |
| Windows 11 (x64) | 2 min 14 s | `tauri-starter.exe` 3.6 MB | `..._x64-setup.exe` 1.4 MB, `..._x64_en-US.msi` 1.9 MB |
| Linux | | | a `.deb`, an `.rpm` and an `.AppImage` (made by the workflow, below) |

The names of the Windows installers start with `Tauri Starter_0.1.0` too (`Tauri Starter_0.1.0_x64-setup.exe`).

- The files are in `src-tauri/target/release/bundle/`: on macOS in `macos/` (the app) and `dmg/`, on Windows in
  `nsis\` (the `-setup.exe`) and `msi\`.
- The macOS time is a clean build; a build after a small change takes less, because the crates that did not change
  are kept.
- Windows gets two installers of the same app: the `-setup.exe` (made with NSIS) and the `.msi`. Give one of them,
  or both.

### Why a release build takes longer

`cargo tauri dev` makes a debug build: fast to compile, larger and slower to run. `cargo tauri build` makes a release
build with the settings of `[profile.release]` in `src-tauri/Cargo.toml`, taken from the "App Size" guide of Tauri:

```toml
[profile.release]
codegen-units = 1
lto = true
opt-level = "s"
panic = "abort"
strip = true
```

- `codegen-units = 1` and `lto = true`: the compiler looks at the program and its crates as one piece, and leaves out
  the code that nothing calls. It takes more time, and the program is smaller.
- `opt-level = "s"`: the code is made small rather than as fast as possible.
- `panic = "abort"`: a panic (a stop of Rust on an error it can not go on from) ends the app at once.
- `strip = true`: the names that only a debugger needs are taken out of the program.

### The page is inside the app

The page of `ui/` is put into the program when it is compiled. The built `Tauri Starter.app` holds four files: its
information (`Info.plist`), the program, the icon and the signature; there is no `ui/` folder in it. A change in
`ui/` needs a new build; under `cargo tauri dev` the window reloads by itself.

## The version

The version of the app is written in one place: `version = "0.1.0"` in `src-tauri/Cargo.toml`. `tauri.conf.json` has
no `version` field, so Tauri takes this one. It goes into:

- the app: the built `Info.plist` says `0.1.0`;
- the names of the installers (`Tauri Starter_0.1.0_aarch64.dmg`);
- `src-tauri/Cargo.lock`: Cargo writes the new version there at the next build or `cargo test`. Commit the two files
  together;
- the tag of a release on GitHub: `v0.1.0` (below).

## The settings of the bundle

The part `bundle` of `src-tauri/tauri.conf.json`, with `productName` and `identifier` at its top:

| Field | In the template | What it is |
|---|---|---|
| `productName` | `"Tauri Starter"` | the name of the app and of its files |
| `identifier` | `"io.github.bug7a.tauri-starter"` | the name the system knows the app by: a reversed domain of yours |
| `active` | `true` | `cargo tauri build` makes the installers (with `false`, only the program) |
| `targets` | `"all"` | every installer of the system |
| `publisher`, `copyright`, `license` | the author, `"Apache-2.0"` | who made the app, and its license |
| `homepage`, `category`, `shortDescription` | the site, `"Utility"`, a sentence | what the installers say of the app |
| `macOS.signingIdentity` | `"-"` | the signature of the app on macOS (below) |
| `icon` | five files of `icons/` | the icon: `examples/make-icons.rs` makes them ([2. The project](02-the-project.md)) |

- On a Mac, the name, the version, the identifier, `copyright` and `category` are in the `Info.plist` of the built
  app.
- Keep the `identifier` the same from one version to the next: the system knows the app by it, and the folders of
  the app are named after it ([7. The window and the app](07-the-window-and-the-app.md)).
- `cargo tauri build --bundles <kinds>` makes only some of the installers; `cargo tauri build --help` lists the
  kinds of your system under `--bundles` (on a Mac: `ios, app, dmg`).

## Every system on its own

Build the installers of a system on that system. A Mac makes the macOS files, for Apple Silicon and for Intel (the
workflow builds the Intel one with `--target x86_64-apple-darwin`); the Windows files are made on Windows and the
Linux files on Linux. You do not need three computers: the workflow `build.yml` makes all of them on the computers
of GitHub.

## A release on GitHub: build.yml

`.github/workflows/build.yml` runs when a tag that starts with `v` is pushed, or from "Run workflow" on the Actions
page. For a new version:

1. Write the version in `src-tauri/Cargo.toml` (Ex: `version = "0.2.0"`), build or test once so that `Cargo.lock`
   follows, and commit both files.
2. Push the commit, then a tag of the same version:

   ```sh
   git tag v0.2.0
   git push origin v0.2.0
   ```

3. On the Actions page of the repository, the workflow "Build" runs four builds side by side, each on its own
   computer: macOS (Apple Silicon), macOS (Intel), Linux and Windows. One that fails does not stop the others.
4. When they end, the Releases page has a **draft** release named `v0.2.0` with the installers of the four builds.
   A draft is seen only by the people who can change the repository. Download the file of each system, open it,
   then publish the draft.

What the steps of each build do:

- **The tag is the version of Cargo.toml.** The first step reads `version` from `src-tauri/Cargo.toml` and stops the
  build when the tag is not `v` + that version. Its message, with the tag `v0.2.0` and `0.1.0` in `Cargo.toml`:

  ```text
  ::error::The tag is v0.2.0, but the version of src-tauri/Cargo.toml is 0.1.0. Write 0.2.0 as the version there and
  commit (or tag the commit of v0.1.0 instead), then delete the tag v0.2.0 and push it again.
  ```

  (one line in the log; GitHub shows `::error::` as an error of the run). No release is made then. The way out is
  in [11. Troubleshooting](11-troubleshooting.md).
- **The packages of the system (Linux):** what Tauri needs to build on Linux, as in
  [1. Getting started](01-getting-started.md), and two tools of the Linux installers (`patchelf`, `xdg-utils`).
- **Rust**, with the target of the build, and a cache of the compiled crates for each target.
- **`tauri-apps/tauri-action@v1`**, the action of Tauri: it brings the Tauri CLI, runs the build
  (`args: --target ...`) and makes the draft (`releaseDraft: true`, named after the tag, with the text of
  `releaseBody` that tells which file is for which system). Edit `releaseBody` for your app.

### The first time

Nothing to set in the settings of the repository. The workflow asks for `permissions: contents: write`, and GitHub
gives the run a token (`GITHUB_TOKEN`) that can make the release. The workflow has no secret of yours: the apps are
not signed with a certificate.

### Run workflow

"Run workflow" (on the Actions page, the workflow "Build") makes the same four builds without a tag and without a
release: the files are kept with the run, on its page (`uploadWorkflowArtifacts`). Use it to try a build of a branch
before you tag it.

### Linux

The workflow makes a `.deb` (Debian, Ubuntu), an `.rpm` (Fedora and others) and an `.AppImage` (one file that runs
without an installer). It builds them on a fixed Ubuntu (`ubuntu-24.04`), not on the newest: an app built on a newer
Linux does not start on an older one. When GitHub retires that Ubuntu, write the oldest one of its list
(https://github.com/actions/runner-images) in `build.yml`. The Linux files are built and checked by the workflows on
Linux; try them on the Linux of your users.

Before you publish the draft, `.github/workflows/try-deb.yml` installs its `.deb` on a clean Ubuntu 24.04 and 22.04
with `apt` and starts the app on a virtual screen: every library the app needs must come with it, and the app must
still run after 15 s (its log is kept with the run). It runs only by hand: "Run workflow" on the Actions page (the
workflow "Try the .deb") with the tag of the draft (`v0.1.0`), or `gh workflow run try-deb.yml -f from=v0.1.0`. The
number of a run of `build.yml` without a tag works too.

## Not signed with a certificate: what a user sees

The template signs the app with no certificate, so nothing has to be bought. The system of a user asks once, the
first time a downloaded copy is opened.

- **macOS.** `"signingIdentity": "-"` in `tauri.conf.json` signs the app "ad hoc": an app from the internet must have
  a signature to run on Apple Silicon, and this one has one, without a certificate behind it. `codesign` shows it:

  ```sh
  codesign -dv "src-tauri/target/release/bundle/macos/Tauri Starter.app"
  ```

  ```text
  Identifier=io.github.bug7a.tauri-starter
  Format=app bundle with Mach-O thin (arm64)
  ...
  Signature=adhoc
  ```

  `spctl --assess --type execute -vv` on the same app answers `rejected`: Gatekeeper does not trust an app without
  a certificate, so it stops a downloaded copy once. The user opens it with System Settings > Privacy & Security >
  "Open Anyway" (macOS 15 and newer; on older ones: right click on the app > Open).
- **Windows.** The app is not signed. SmartScreen says "Windows protected your PC"; the user presses "More info",
  then "Run anyway".

A sentence for your download page (change the name):

```text
My App is not signed with a paid certificate, so your system asks once before it opens it.
macOS: open System Settings > Privacy & Security and press "Open Anyway" (macOS 14 and older: right click > Open).
Windows: when "Windows protected your PC" appears, press "More info", then "Run anyway".
```

## Signing with a certificate

A certificate removes the question. It is not set up in the template; the guides of Tauri tell every step, and they
give the names of the values that the build reads from the environment. In the workflow, these values are secrets of
the repository (Settings > Secrets and variables > Actions), given to the step `tauri-apps/tauri-action` under `env:`,
as `GITHUB_TOKEN` is.

- **macOS** (https://tauri.app/distribute/sign/macos/): a "Developer ID Application" certificate (it needs the paid
  Apple Developer Program) and notarization (Apple checks the app and gives it a ticket). The guide names
  `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD` and `APPLE_SIGNING_IDENTITY` for the certificate, and for
  notarization either `APPLE_ID`, `APPLE_PASSWORD` (an app-specific password of your Apple Account) and
  `APPLE_TEAM_ID`, or a key of App Store Connect: `APPLE_API_ISSUER`, `APPLE_API_KEY` and `APPLE_API_KEY_PATH`. Its
  sample workflow first puts the certificate into a keychain of the build computer (with a `KEYCHAIN_PASSWORD`).
  `"signingIdentity": "-"` of the template is the ad hoc signature; with a certificate, the guide says what to write.
- **Windows** (https://tauri.app/distribute/sign/windows/): an OV certificate, Azure Artifact Signing, Azure Key
  Vault, or a sign command of your own (`bundle > windows` in `tauri.conf.json`: `certificateThumbprint`,
  `digestAlgorithm`, `timestampUrl`, or `signCommand`). Its sample for GitHub Actions keeps the certificate in the
  secrets `WINDOWS_CERTIFICATE` and `WINDOWS_CERTIFICATE_PASSWORD`. The guide also says that, since 2024, no kind of
  certificate gives a new app the trust of SmartScreen at once: it comes with time, release after release signed with
  the same certificate.
- All the ways to give the app to people: https://tauri.app/distribute/

## Updates of the app

The app does not look for a new version by itself; the updater plugin of Tauri (`tauri-plugin-updater`) does it:
the app asks an address of yours for the newest version, downloads it and installs it. Every update must be signed
with a key of your own: `cargo tauri signer generate` makes the pair, the public key goes into `tauri.conf.json`
(`plugins.updater`, with the addresses to ask), the build reads the private one from `TAURI_SIGNING_PRIVATE_KEY`, and
the bundle needs `"createUpdaterArtifacts": true`. It is not set up in the template: https://tauri.app/plugin/updater/

## Without GitHub

The installers are ordinary files: put them on any web page, a shared drive or a USB stick; nothing in them needs
GitHub. A copy downloaded from a web page is asked about once, as above.

## Before a release

1. The version in `src-tauri/Cargo.toml`, and `Cargo.lock` with it, are committed.
2. `cargo fmt --check`, `cargo clippy --all-targets --features window-check`, `cargo test` and the window check pass
   ([9. Tests and checks](09-tests-and-checks.md)), and the workflow "Tests" passes on the three systems.
3. The name, the identifier, the icon and the texts of the bundle are yours ([2. The project](02-the-project.md)).
4. The security policy and the permissions are the ones the app needs ([8. Security](08-security.md)).
5. `releaseBody` of `build.yml` speaks of your app.
6. Before you publish the draft: each file downloaded and opened on its system, the first time as a user would; the
   `.deb` tried on a clean Ubuntu by `try-deb.yml` (above).

## Next

[11. Troubleshooting](11-troubleshooting.md): what you see when something goes wrong, why, and what to do.
