# 2. Proje

*English: [2. The project](../02-the-project.md)*

Şablonun her dosyası ne işe yarar, uygulama açılırken neler olur, ve iki ayar dosyası: `tauri.conf.json` ve
`Cargo.toml`. Sonra projeyi kendinize göre yapar ve gerekmeyen bir örneği çıkarırsınız.

## Dosyalar

```text
README.md                   şablonun ilk sayfası (kendinizinkini yazın)
AGENTS.md                   bir yapay zekâ yardımcısının kuralları; CLAUDE.md tek satırdır: @AGENTS.md
LICENSE, NOTICE             Apache 2.0; NOTICE basic.js'i ve Open Sans yazı tipini anar
.gitignore                  git'in almadığı dosyalar (src-tauri/.gitignore: derlenmiş uygulama)
.github/workflows/          tests.yml (her push: denetimler), build.yml (bir etiket: kurulum dosyaları, taslak sürüm)
images/app.png              README'nin resmi
handbook/                   bu el kitabı (İngilizce; turkce/: Türkçe)
checks/window-check.js      pencere denetiminin adımları; gerçek pencerenin içinde çalışır
ui/                         SAYFA: pencerenin gösterdiği dosyalar
    index.html              aşağıdaki dosyaları bu sırayla yükler
    basic/                  basic.js (basic.min.js, basic.min.css, scroll-bar.min.js, yazı tipi): kopya
    comp/components.min.js  sayfanın bileşenleri tek dosyada: kopya (comp/_sources.txt onları sayar)
    comp/API.md             onların parametreleri, fonksiyonları ve stil paketleri
    backend.js              Rust'a her çağrı ve Rust'ın her olayı (Backend.); tarayıcının örnek cevapları
    app.js                  görünüm; 1. örnek (Folders) ve 3. örnek (Open...)
    sizes.js                2. örnek (Sizes)
    theme.js                açık ve koyu görünüm: sağ üstteki düğme ve menüsü
src-tauri/                  RUST TARAFI
    Cargo.toml, Cargo.lock  tauri-starter 0.1.0 paketi (uygulamanın sürümü buradadır), crate'leri
    build.rs                uygulama derlenmeden önce çalışır: tauri_build::build()
    tauri.conf.json         ad, kimlik, pencere, güvenlik politikası (CSP), kurulum dosyaları
    capabilities/default.json   sayfanın kullanabildikleri: core:default, dialog:allow-open
    app-icon.svg, icons/    simge: tek bir çizim ve sistemlerin istediği dosyalar
    examples/make-icons.rs  o dosyaları çizimden yapar
    src/main.rs             uygulamayı başlatır: eklenti, durum, komutların listesi
    src/files.rs            1. örnek: list_folder komutu ve testleri
    src/sizes.rs            2. örnek: measure_folder ve stop_measure komutları, olaylar ve testleri
    src/theme.rs            pencereyi sayfasının renginde açar; get_theme ve set_theme komutları
    src/check.rs            pencere denetimi (yalnız --features window-check ile derlenir)
    tests/project.rs        sayfayı ve Rust'ı birlikte okuyan 6 test
    target/, gen/           derlemenin yaptıkları; git'te değil
```

GitHub'daki depoda ayrıca `docs/` vardır: şablonun sitesi; onu GitHub Pages sunar.

**İki taraf ve bir köprü.** `ui/` bir sayfadır, tarayıcıdaki gibi: bilgisayarın bir dosyasını tek başına
okuyamaz. `src-tauri/` bir Rust programıdır: pencereyi açar, komutları da sayfanın yapamadığını yapar.
Sayfanın Rust'la konuşan tek dosyası `ui/backend.js`'dir. Her çağrı ve her olay (event) `Backend`'in bir
fonksiyonundan geçer ve her fonksiyonun tarayıcı için örnek bir cevabı vardır; böylece sayfa Rust olmadan da
açılır (1. bölüm).

## Uygulama açılırken

```text
src-tauri/src/main.rs     main(): eklenti, durum ve komutlarla tauri::Builder, sonra .run()
-> "main" penceresi       960 x 640, tauri.conf.json'dan; ui/index.html'i yükler
-> ui/index.html          sırayla betikler: basic.js, bileşenler, backend.js, app.js, sizes.js, theme.js
-> basic.js               global page'i (bütün pencere) yapar, sonra app.js'in start()'ını çağırır
-> start()                üst çubuk, tablo, durum çubuğu; dinleyiciler; openFolder("")
-> ui/backend.js          invoke("list_folder", { path: "", showHidden: false })
-> src-tauri/src/files.rs list_folder: boş yol ev klasörüdür; Ok(bir Folder), JSON olarak gönderilir
-> showFolder(folder)     tablonun satırları, yol, sayılar
```

- `main()` uygulamayı `tauri::Builder::default()` ile yapar: `.plugin(...)`, `.manage(...)` ve `.invoke_handler(...)`
  ona ekler, `.run(tauri::generate_context!())` onu başlatır.
- `generate_context!()`, program derlenirken `tauri.conf.json` dosyasını okur; izinler (permissions) ve `ui/`
  dosyaları onunla birlikte programa girer. Yani derlediğiniz uygulama, sayfası içinde tek bir programdır: `ui/`
  içindeki bir değişiklik yeni bir derleme (build) ister (10. bölüm). `cargo tauri dev` altında bir değişiklik
  pencereyi yeniden yükler.
- `tauri.conf.json` içindeki pencerenin `label` değeri yoktur; bu yüzden etiketi `main`'dir:
  `capabilities/default.json` izinlerini bu ada verir. Derlediğiniz uygulamada sayfa webden değil, programın içinden
  gelir (adresi macOS'ta `tauri://localhost`).
- `ui/index.html` betikleri birbiri ardına çalışır ve adlarını paylaşır: `import` yoktur. `app.js`'in
  başındaki bir `const` (Ör: `lineIcon`), ondan sonra yüklenen `sizes.js` tarafından kullanılabilir.

## tauri.conf.json

Uygulamanın ayarları, `src-tauri/` içinde. Burada bazı satırları birleştirilmiş ve güvenlik politikasının
uzun metni kısaltılmış hâlde (8. bölüm onu parça parça okur):

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "Tauri Starter",
  "identifier": "io.github.bug7a.tauri-starter",
  "build": { "frontendDist": "../ui" },
  "app": {
    "withGlobalTauri": true,
    "windows": [{ "create": false, "title": "Tauri Starter", "width": 960, "height": 640, "minWidth": 820,
      "minHeight": 420 }],
    "security": { "csp": "default-src 'self'; style-src 'self' 'unsafe-inline'; ..." }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "publisher": "Bugra Ozden",
    "copyright": "Copyright 2020-2026 Bugra Ozden",
    "license": "Apache-2.0",
    "homepage": "https://bug7a.github.io/ozdenui-tauri-template/",
    "category": "Utility",
    "shortDescription": "A desktop app with a Rust side and a basic.js interface",
    "macOS": { "signingIdentity": "-" },
    "icon": ["icons/128x128.png", "icons/128x128@2x.png", "icons/32x32.png", "icons/icon.icns", "icons/icon.ico"]
  }
}
```

- `$schema`: her alanın tanımı; böylece bir editör (Ör: VS Code) adları tamamlar ve bir yanlışı işaretler.
- `productName`: uygulamanın insanların gördüğü adı: macOS'ta `Tauri Starter.app` ile `.dmg` dosyasının adı;
  Windows'ta kurulum dosyalarının (installer), uygulama klasörünün ve Başlat menüsünün adı.
- `identifier`: uygulamanın bütün uygulamalar arasındaki tek adı, tersten yazılmış bir alan adı
  (`io.github.bug7a`, `bug7a.github.io`'dur). Yalnız harf, rakam, `-` ve `.`. Sistemler uygulamayı onunla tanır;
  uygulamanın verilerini tuttuğu klasörler de onun adını alır
  ([7. Pencere ve uygulama](07-the-window-and-the-app.md)).
- `build.frontendDist`: sayfanın klasörü, `src-tauri/`'den bakınca: `../ui`.
- `app.withGlobalTauri`: sayfa `window.__TAURI__`'yi alır; böylece Tauri'ye npm paketi ve `import` olmadan ulaşır.
- `app.windows`: uygulamanın açılışta açtığı pencere: başlığı, boyutu ve en küçük boyutu. `"theme"`
  yok: pencere sistemi ya da kişinin seçtiği temayı izler. `"create": false`: pencereyi Tauri kendisi yapmaz,
  `src/theme.rs` sayfanın renginde yapar. Öteki alanlar 7. bölümde.
- `app.security.csp`: sayfanın güvenlik politikası: betiklerin, stillerin, resimlerin, yazı tiplerinin ve
  çağrıların nereden gelebileceği ([8. Güvenlik](08-security.md)).
- `bundle`: `cargo tauri build` komutunun yaptıkları. `"targets": "all"`, üzerinde çalıştığı sistemin her
  kurulum dosyasını yapar (macOS'ta `.app` ve bir `.dmg`; Windows'ta bir `-setup.exe` ve bir `.msi`; Linux'ta bir
  `.deb`, bir `.rpm` ve bir `.AppImage`). Metinler (`publisher`, `copyright`, `license`, `homepage`, `category`,
  `shortDescription`) kurulum dosyalarına yazılır. `"signingIdentity": "-"` macOS uygulamasını sertifikasız
  imzalar; `icon`, kurulum dosyalarının kullandığı simge dosyalarını sayar
  ([10. Derleme ve yayınlama](10-building-and-releasing.md)); listedeki ilk PNG, Linux'ta pencerenin de simgesidir.
- `version` yoktur: Tauri sürümü `Cargo.toml`'dan alır; böylece sürüm tek yerde yazılır.

## Cargo.toml

Uygulamanın Rust paketi, `src-tauri/` içinde:

```toml
[package]
name = "tauri-starter"
version = "0.1.0"
description = "A desktop app: a Rust side and a basic.js interface"
authors = ["Bugra Ozden"]
license = "Apache-2.0"
edition = "2021"
# The oldest Rust that builds Tauri 2 of Cargo.lock: an older one says so, and "rustup update" brings a new one
rust-version = "1.90"

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
serde = { version = "1", features = ["derive"] }
# The folder dialog of the system (the "Open..." button): added with "cargo tauri add dialog"
tauri-plugin-dialog = "2"
serde_json = { version = "1", optional = true }

[features]
# cargo run --features window-check: the page is played in its real window (src/check.rs, checks/window-check.js)
window-check = ["dep:serde_json"]

# A small app (the "App Size" guide of Tauri): the release build takes longer, the app is a few MB.
[profile.release]
codegen-units = 1
lto = true
opt-level = "s"
panic = "abort"
strip = true

# The crates without debug information in a dev build (cargo run, cargo test, the window check): target/ is GBs
# smaller and links faster. "*" is every crate that is not this package: the code of the app keeps its information,
# so a panic still shows its line.
[profile.dev.package."*"]
debug = false
```

- `[package]`: `name` program dosyasının adıdır (`tauri-starter`; Windows'ta `tauri-starter.exe`). `version`
  uygulamanın sürümüdür (version): yazıldığı tek yer. `edition`, kodun uyduğu Rust dili kurallarının
  baskısıdır; `rust-version` onu derleyebilen en eski Rust'tır.
- `[build-dependencies]`: `build.rs` dosyasının kullandığı crate.
- `[dependencies]`: uygulamanın crate'leri. `tauri`; Rust'ın bir `struct`'ını sayfanın aldığı JSON'a çeviren
  `serde`; `cargo tauri add dialog` komutunun yazdığı `tauri-plugin-dialog`; yalnız pencere denetiminin (window
  check) kullandığı `serde_json`. `"2"`, crate'in herhangi bir 2.x sürümü demektir, asla bir 3 değil; tam
  sürümü `Cargo.lock` tutar.
- `[features]`: `window-check`, bir komut istemedikçe (`--features window-check`) kapalıdır. Onunla programda ayrıca
  `src/check.rs` ve `serde_json` olur; derlediğiniz uygulamada ikisi de yoktur
  ([9. Testler ve denetimler](09-tests-and-checks.md)).
- `[profile.release]`: `cargo tauri build` komutunun ayarları, küçük bir program için. `opt-level = "s"` kodu
  hızlı değil küçük yapar; `lto` ve `codegen-units = 1` derleyicinin bütün koda birden bakmasını sağlar; bir
  `panic` (programın devam edemediği bir hatada durması) uygulamayı hemen bitirir; `strip` hata ayıklayıcıların
  kullandığı adları dışarıda bırakır. Bedeli zamandır: temiz bir `cargo tauri build` Apple Silicon bir Mac'te
  2 dk 7 sn sürdü (2026-11-20) ve uygulama 3,6 MB'tır.
- `[profile.dev.package."*"]`: başkalarının crate'leri (Tauri ve getirdiği crate'ler) bir dev derlemesinde hata
  ayıklama bilgisi olmadan derlenir (`cargo run`, `cargo test`, pencere denetimi): `target/` GB'larca küçülür ve
  program daha hızlı bağlanır ([11. Sorun giderme](11-troubleshooting.md#disk)). Uygulamanızın kodu bilgisini korur;
  bir panic yine kendi kodunuzun satırını söyler.

## src-tauri/ içindeki öteki dosyalar

- `build.rs` uygulama derlenmeden önce çalışır. `tauri_build::build()`, `tauri.conf.json` ve `capabilities/`
  dosyalarını okur, bir yanlışları varsa derlemeyi durdurur ve `gen/schemas/` klasörünü yazar
  (`capabilities/default.json` içindeki `$schema` oraya bakar; böylece editör izinlerin adlarını bilir).
- `capabilities/default.json`, yani yetenek dosyası (capabilities file): `main` penceresinin sayfasının
  kullanabildikleri. `core:default` Tauri'nin çekirdeğidir, `dialog:allow-open` eklentinin (plugin) klasör penceresi
  (`cargo tauri add dialog` `dialog:default` yazmıştı; o kaydetme penceresine ve mesajlara da izin verir; sayfa
  yalnız klasör açar). `src/` komutlarının burada satıra ihtiyacı yoktur; bir eklentinin kendi satırı gerekir
  ([6. Eklentiler](06-plugins.md), [8. Güvenlik](08-security.md)).
- `Cargo.lock`: her crate'in tam sürümü; onu `cargo` yazar. Git'tedir; böylece her bilgisayar ve her iş akışı
  (workflow) uygulamayı aynı crate'lerle derler. `cargo update` daha yenilerini alır.
- `target/` (derlenmiş crate'ler ve uygulama, birkaç GB) ve `gen/` (`build.rs`'in yazdığı) git'te değildir.
  `src-tauri/` içinde `cargo clean`, `target/` klasörünü siler; sonraki derleme her şeyi yeniden derler.
- `app-icon.svg` simgenin çizimidir; `icons/`, `examples/make-icons.rs`'in ondan yaptığı dosyaları tutar.

## Kendinize göre yapın

1. **Ad.** `src-tauri/tauri.conf.json` içinde: `productName` ve pencerenin `title` değeri. `src-tauri/Cargo.toml`
   içinde: `name` (küçük harfler ve `-`, Ör: `my-notes`; `cargo` yeni adı `Cargo.lock`'a kendisi yazar).
   `ui/index.html` içinde: sayfanın `<title>` etiketi.
2. **Kimlik (identifier).** Size ait tersten yazılmış bir alan adı ve uygulamanın adı (Ör: `com.yourname.notes`;
   bir GitHub adı için `io.github.yourname.notes`). Onu da adı da ilk yayından önce seçin: sistemler bir
   uygulamayı bunlarla hatırlar.
3. **Sürüm**, `src-tauri/Cargo.toml` içinde (`version = "0.1.0"`). Yayın iş akışı aynı sürümde bir etiket
   (tag) ister ([10. Derleme ve yayınlama](10-building-and-releasing.md)).
4. **Simge.** `src-tauri/app-icon.svg`'nin üzerine çizin: yuvarlak köşeli, kenardan kenara bir kare. Sonra
   `src-tauri/` içinde `cargo run --example make-icons`, `src-tauri/icons/` içindeki beş dosyayı yazar
   (`cargo run --example make-icons -- my-icon.png`: başka bir çizim, bir SVG ya da 1024 px'lik bir PNG). Neden yalnız
   `cargo tauri icon` değil: o her dosyayı aynı resimden yapar, oysa sistemler iki ayrı resim ister. macOS karenin
   çevresinde boşluk ister (her kenarda 1024 pikselin 100'ü); Windows ve Linux resmi olduğu gibi çizer, bu yüzden o
   boşlukla simge yanındakilerden beşte bir küçük kalır. Araç boşluğu yalnız macOS simgesine ekler.
5. **Kurulum dosyalarının metinleri:** `bundle` içindeki `publisher`, `copyright`, `license`, `homepage`, `category`
   ve `shortDescription`; `Cargo.toml` içindeki `description` ve `authors`.
6. **Şablonun kendi dosyaları:** `README.md` dosyası (kendinizinkini yazın), `images/`, `handbook/` (işinize
   yarıyorsa tutun) ve `docs/`. `AGENTS.md`'yi tutun ve uygulamanızla birlikte değiştirin: yapay zekâ
   yardımcınız onu okur (9. bölüm).

## Lisans

Şablon Apache License 2.0 altındadır: onu açık ya da kapalı, ücretsiz ya da satılık her uygulama için
kullanabilirsiniz. Uygulamanızı ya da kodunu başkalarına verdiğinizde lisans şunları ister (kural, `LICENSE`
içindeki metnidir; bu onun kısa bir okumasıdır):

- `LICENSE`'ın bir kopyası ve `NOTICE`'ın metni onunla birlikte gider (Ör: indirilen dosyaların arasında ya da bir
  About penceresinde). `NOTICE`'a kendi satırlarınızı ekleyebilirsiniz; onun satırlarını tutun.
- Şablondan gelen bir dosya, telif hakkı (copyright) ve lisans satırlarını tutar. Değiştirdiğiniz bir dosya, onu
  değiştirdiğinizi söyler (Ör: onların altına sizin bir satırınız).
- Sizin yeni dosyalarınız kendi başlığınızı, isterseniz başka bir lisansı da alır.
- `ui/basic/` kendi `LICENSE` dosyasıyla basic.js'in bir kopyasıdır; içindeki yazı tipinin de kendi lisansı
  vardır: dosyalarla birlikte kalırlar.

## Bir örneği çıkarmak

**Sizes** (Rust'ın olayları):

1. `ui/sizes.js` dosyasını ve `ui/index.html` içindeki `<script>` satırını silin.
2. `src-tauri/src/sizes.rs` dosyasını silin. `src-tauri/src/main.rs` içinde `mod sizes;` satırını,
   açıklamasıyla birlikte `.manage(...)` satırını ve `generate_handler!` içindeki iki `sizes::` komutunu silin.
   `src-tauri/` içinde `cargo fmt` çalıştırın: tek komutluk liste tek satıra yazılır.
3. `ui/app.js` içinde: `Sizes.createButton();` (`createTopBar()`), `Sizes.listen();` (`start()`), `Sizes.stop();`
   (`showFolder()`; `ui/theme.js` içinde: `Theme.drawAgain()`) satırlarını ve `setRowSize()` fonksiyonunu silin.
   `toRow()` içinde bir klasörün artık boyutu yoktur:

   ```js
           size: entry.isFolder ? NO_SIZE : entry.size,
   ```

4. `ui/backend.js` içinde: `Backend.measureFolder`, `Backend.stopMeasure` ve örnek ölçümü (`SAMPLE_MEASURE_STEP`,
   `SAMPLE_FILE_SIZE`, `sampleMeasure`, `measureSampleFolders`, `stopSampleMeasure`, `endSampleMeasure`) silin.
   `Backend.listen`, `Backend.sampleListeners` ve `Backend.emitSample` kalsın: sizin olaylarınız onları kullanır
   ([5. Olaylar ve durum](05-events-and-state.md)).
5. `checks/window-check.js` içinde: `// THE SECOND EXAMPLE: Rust sends events` bloğunu silin.

**Open...** (dialog eklentisi):

1. Projenin kök klasöründe `cargo tauri remove dialog`, `cargo tauri add dialog` komutunun yazdığı üç yerden
   ikisini çıkarır: `Cargo.toml` satırlarını ve `capabilities/default.json` içindeki eklenti iznini (denendi:
   `"dialog:allow-open"` satırını çıkardı).
   Üçüncüsü sizindir: `src-tauri/src/main.rs` içindeki `.plugin(tauri_plugin_dialog::init())` satırını ve
   açıklamalarını silin.
2. `ui/app.js` içinde: `createTopBar()` içindeki `Open...` düğmesi, `chooseFolder()` fonksiyonu ve `KEY_ACTIONS`
   içindeki `o: chooseFolder`.
3. `ui/backend.js` içinde: `Backend.chooseFolder` ve `Backend.SAMPLE_CHOSEN_FOLDER`.
4. `checks/window-check.js` içinde: `// THE THIRD EXAMPLE: a plugin of Tauri` bloğu.

Sonra `src-tauri/` içinde `cargo test` ve pencere denetimi neyin kaldığını söyler
([9. Testler ve denetimler](09-tests-and-checks.md)). İkisi de artık daha az satır yazar: `sizes.rs`'in testleri ve
iki örneğin adımları gitmiştir.

## Sonraki

[3. Sayfa](03-the-page.md): sayfa sıradan bir basic.js sayfasıdır; neyden yapıldığı, ve sizin bir düğmeniz, bir
metniniz ve bir mesajınız.
