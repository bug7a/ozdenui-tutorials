# 7. Pencere ve uygulama

*English: [7. The window and the app](../07-the-window-and-the-app.md)*

Pencere ve çevresindekiler: ayarları, sayfadan değiştirilmesi ve her değişikliğin gerektirdiği izin (permission),
kapanmadan önce bir soru, ikinci bir pencere, menü, uygulamanın klasörleri, açık ve koyu görünüm. Her örnek,
şablonun bir kopyasında macOS'ta derlendi ve çalıştırıldı (Apple Silicon, 2026-11-27).

## tauri.conf.json içindeki pencere

Şablon bir pencere açar; `src-tauri/tauri.conf.json` dosyasında `app.windows` içinde yazılıdır:

```json
{
  "create": false,
  "title": "Tauri Starter",
  "width": 960,
  "height": 640,
  "minWidth": 820,
  "minHeight": 420
}
```

En çok kullanılan alanlar (varsayılan, alan yazılmadığında geçen değerdir):

| Alan | Varsayılan | Ne yapar |
|---|---|---|
| `title` | `"Tauri App"` | başlık çubuğunun metni |
| `width`, `height` | 800, 600 | başlangıçtaki boyut, sayfanın px'iyle |
| `minWidth`, `minHeight`, `maxWidth`, `maxHeight` | yok | en küçük ve en büyük boyut |
| `resizable` | `true` | pencere büyütülüp küçültülebilir |
| `center` | `false` | `true`: başlangıçta ekranın ortasında |
| `maximized`, `fullscreen` | `false` | ekranın izin verdiği kadar büyük / bütün ekran |
| `decorations` | `true` | `false`: sistemin başlık çubuğu ve kenarı yok |
| `theme` | sistem | `"Light"` ya da `"Dark"` (aşağıda) |
| `label` | `"main"` | pencerenin kod ve yetenek dosyaları için adı |
| `create` | `true` | `false`: pencereyi Tauri değil uygulama yapar (burada `src-tauri/src/theme.rs`) |

- Denendi: `"center": true` pencereyi ekranın macOS menü çubuğunun altında kalan bölümünün ortasında açtı.
- Dosya uygulamanın içine derlenir: bir değişiklik, uygulama yeniden derlendiğinde görünür.
- Bütün alanlar: https://tauri.app/reference/config/ (`WindowConfig` bölümü).

## Sayfadan pencere

`window.__TAURI__.window.getCurrentWindow()` sayfanın penceresidir. `src-tauri/capabilities/default.json`
içindeki `core:default` sorulara izin verir, değişikliklere değil: her değişiklik kendi satırını ister.

| Sayfada | Ne yapar | `permissions` içindeki satırı |
|---|---|---|
| `title()`, `innerSize()`, `scaleFactor()`, `isMaximized()`, `theme()` | sorular | yok (`core:default`) |
| `setTitle("Notes")` | başlık | `"core:window:allow-set-title"` |
| `setSize(new window.__TAURI__.dpi.LogicalSize(900, 600))` | boyut | `"core:window:allow-set-size"` |
| `minimize()` | Dock'a ya da görev çubuğuna | `"core:window:allow-minimize"` |
| `setTheme("light")` | tema | `"core:window:allow-set-theme"` |
| `close()` | kapatma düğmesinin yaptığı gibi pencerenin kapanmasını ister | `"core:window:allow-close"` |
| `destroy()` | soru sormadan hemen kapatır | `"core:window:allow-destroy"` |

Satırı olmadan promise, satırı adlandıran bir metinle reddedilir. Önce bir hata ayıklama derlemesinde (debug build:
`cargo tauri dev`, pencere denetimi), sonra derlenmiş uygulamada (bir sürüm derlemesiyle denendi):

```text
window.set_title not allowed. Permissions associated with this command: core:window:allow-set-title
Command plugin:window|minimize not allowed by ACL
```

- `innerSize()` ekranın piksellerini verir: Retina bir ekranda 960 x 640'lık pencere için 1920 x 1280; orada
  `scaleFactor()` 2'dir.
- `document.title` (basic.js'te `page.title`) başlık çubuğunu değiştirmez (denendi): `setTitle()` kullanın.
- Çekirdeğin bütün satırları: https://tauri.app/reference/acl/core-permissions/

## Klasörü izleyen başlık

Başlık çubuğu klasörün adını gösterir: "Documents - Tauri Starter". **1.** `src-tauri/capabilities/default.json`
içindeki `permissions` listesine `"core:window:allow-set-title"` ekleyin. **2.** `ui/backend.js` içinde bir
fonksiyon (bir tarayıcıda sekmenin başlığını değiştirir):

```js
// Pencerenin başlığı (capabilities/default.json içinde core:window:allow-set-title). Bir tarayıcıda: sekme.
Backend.setWindowTitle = function (title) {
    if (!Backend.isInApp()) {
        page.title = title;
        return Promise.resolve(null);
    }
    return window.__TAURI__.window.getCurrentWindow().setTitle(title);
};
```

**3.** `ui/app.js` içinde: en üstte bir sabit (`const APP_NAME = "Tauri Starter";`), `showFolder()`'ın sonunda
`showTitle(folder);` satırı ve altında fonksiyon:

```js
// Başlık çubuğu klasörü gösterir: "Documents - Tauri Starter"
const showTitle = function (folder) {
    const lastCrumb = folder.crumbs[folder.crumbs.length - 1];
    Backend.setWindowTitle(lastCrumb.name + " - " + APP_NAME);
};
```

Bunu pencere denetiminin bir adımı kanıtlar (`checks/window-check.js` içinde, "the table shows the entries"
adımından sonra):

```js
const folderName = currentFolder.crumbs[currentFolder.crumbs.length - 1].name;
const title = await window.__TAURI__.window.getCurrentWindow().title();
WindowCheck.expect(title == folderName + " - Tauri Starter", "the title of the window follows the folder: " + title);
```

Satırı: `PASS the title of the window follows the folder: tauri-starter-check-49282 - Tauri Starter`.

## Pencere kapanmadan önce

`onCloseRequested(handler)`, pencereden kapanması istendiğinde (kapatma düğmesi ya da `close()`) bir fonksiyon
çalıştırır. Böyle bir fonksiyon varken Tauri pencereyi kendisi kapatmaz: fonksiyonu bekler (fonksiyon bir promise
verebilir), sonra, fonksiyon `event.preventDefault()` çağırmadıysa, sayfa pencereyi `destroy()` ile kapatır.
**Bu yüzden `"core:window:allow-destroy"` gerekir.** O olmadan pencere hiç kapanmaz ve konsol şunu yazar:

```text
window.destroy not allowed. Permissions associated with this command: core:window:allow-destroy
```

"Sizes" ölçerken bir soru. `ui/backend.js` içinde:

```js
// handler(event), pencereden kapanması istendiğinde çalışır; event.preventDefault() onu açık tutar.
// handler bir promise verebilir: pencere onu bekler. NEDEN core:window:allow-destroy: bir handler varken Tauri
// pencereyi kendisi kapatmaz; handler'dan sonra sayfa kapatır (destroy).
Backend.onCloseRequested = function (handler) {
    if (!Backend.isInApp()) return;
    window.__TAURI__.window.getCurrentWindow().onCloseRequested(handler);
};

// Sistemin Evet ve Hayır düğmeli bir sorusu (diyalog eklentisi): Evet için true
Backend.ask = function (question) {
    if (!Backend.isInApp()) return Promise.resolve(window.confirm(question));
    return window.__TAURI__.dialog.ask(question, { title: "Tauri Starter", kind: "warning" });
};
```

`ui/app.js` içinde, `start()` içine `Backend.onCloseRequested(onCloseRequested);` satırı ve fonksiyon:

```js
// Rust ölçerken pencereden kapanması istendi: önce bir soru; "No" pencereyi açık tutar
const onCloseRequested = function (event) {
    if (!Sizes.job) return;
    return Backend.ask("Rust is still measuring the folders. Close the window?").then(function (isSure) {
        if (!isSure) event.preventDefault();
    });
};
```

- `permissions` içinde iki satır: `"core:window:allow-destroy"` ve `ask()` için `"dialog:allow-message"` (o,
  eklentinin `message` komutudur; şablon yalnız `"dialog:allow-open"`'a izin verir: [6. Eklentiler](06-plugins.md)).
  İkincisi olmadan soru reddedilir (denendi):

```text
dialog.message not allowed. Permissions associated with this command: dialog:allow-ask, dialog:allow-confirm,
dialog:allow-message, dialog:default
```

- Bir kapatma düğmesinin gönderdiği kapanma isteğiyle denendi (Rust'ta `close()` ile yapıldı); diyalog yerine kodun
  bir cevabı kondu (bir diyalog bir insanı bekler, bu yüzden pencere denetimi onu açamaz): "No" pencereyi açık tuttu;
  kapanmanın sürmesine izin veren bir handler pencereyi kapattı (aşağıdaki ikinci pencere). Soruyu kendiniz
  `cargo tauri dev` içinde deneyin: büyük bir klasörde "Sizes", sonra pencereyi kapatın.
- **macOS'ta Quit (Cmd + Q, Dock, oturumu kapatmak) kapanma isteği göndermez**: uygulama biter, önce hiçbir şey soramaz
  ([tao PR 1442](https://github.com/tauri-apps/tao/pull/1442), Aralık 2026'da açık). Kaybolabilecek bir iş varsa menüye
  `src-tauri/src/main.rs` içinde kendi Quit'inizi koyun; Dock ve oturumu kapatmak korunmasız kalır. Derleniyor
  (denendi), bir Mac'te çalıştırılmadı:

```rust
        // Sistemin menüsü, kendi Quit'i olmadan: bu, önce sayfaya sorar ("quit-asked": Backend.listen). Sayfa uygulamayı
        // app.exit(0) çağıran bir komutunuzla bitirir.
        .menu(|app| {
            use tauri::menu::{MenuBuilder, MenuItemBuilder, SubmenuBuilder};
            let quit = MenuItemBuilder::with_id("quit", "Quit").accelerator("CmdOrCtrl+Q").build(app)?;
            let first = SubmenuBuilder::new(app, "App").about(None).separator().hide().separator().item(&quit).build()?;
            // NEDEN Edit: o olmadan macOS'ta sayfanın metin alanlarında Cmd + C, Cmd + V ve Cmd + Z çalışmaz
            let edit = SubmenuBuilder::new(app, "Edit").undo().redo().separator().cut().copy().paste().select_all().build()?;
            MenuBuilder::new(app).items(&[&first, &edit]).build()
        })
        .on_menu_event(|app, event| {
            if event.id().0 == "quit" {
                let _ = tauri::Emitter::emit(app, "quit-asked", ());
            }
        })
```

  Windows ve Linux'ta menüyü koymayın (`#[cfg(target_os = "macos")]` ile sarın): pencereye bir menü çubuğu gelir.

Rust da pencereleri duyar, `src-tauri/src/main.rs` içinde (Ör: artık olmayan bir pencerenin işini durdurmak için):

```rust
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Destroyed = event {
                println!("the window {} is closed", window.label());
            }
        })
```

## İkinci bir pencere

Kendi sayfası olan küçük bir pencere: uygulamanın tuşları. **1. Rust** onu yapar; yeni bir dosya, `src-tauri/src/`
içinde `windows.rs` (öbür dosyaların başlığıyla), `main.rs` içinde `mod windows;` ve `generate_handler!` içinde
`windows::open_keys_window` ile eklenir:

```rust
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

const KEYS_LABEL: &str = "keys";
const KEYS_WIDTH: f64 = 420.0;
const KEYS_HEIGHT: f64 = 330.0;

/// "keys" penceresini açar, ya da açıksa öne getirir
// NEDEN async: Windows'ta düz bir komutta ya da bir olay işleyicisinde yapılan bir pencere uygulamayı durdurur
// (WebviewWindowBuilder::new'in "Known issues" bölümü)
#[tauri::command]
pub async fn open_keys_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(KEYS_LABEL) {
        return window.set_focus().map_err(|error| error.to_string());
    }
    WebviewWindowBuilder::new(&app, KEYS_LABEL, WebviewUrl::App("keys.html".into()))
        .title("Keys")
        .inner_size(KEYS_WIDTH, KEYS_HEIGHT)
        .resizable(false)
        .build()
        .map_err(|error| error.to_string())?;
    Ok(())
}
```

Etiket (label, `"keys"`) pencerenin adıdır: bir etikete bir pencere; bu yüzden ikinci bir çağrı onu bulur ve öne
getirir. `WebviewUrl::App("keys.html")` `ui/` içindeki bir dosyadır. **2. Sayfası**, `ui/` içinde `keys.html`:
kütüphane, `backend.js` (Tauri'yi çağıran tek yer) ve `keys.js`:

```html
<!DOCTYPE html>
<html lang="en">
    <head>
        <title>Keys</title>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" type="text/css" href="basic/basic.min.css">
        <script src="basic/basic.min.js" type="text/javascript" charset="utf-8"></script>
        <script src="backend.js" type="text/javascript" charset="utf-8"></script>
        <script src="keys.js" type="text/javascript" charset="utf-8"></script>
    </head>
    <body></body>
</html>
```

`ui/` içinde `keys.js`:

```js
"use strict";

// Ana pencerenin tuşları, her biri bir satır
const KEYS = [
    "↑ ↓: the row above or below",
    "Page Up / Page Down: a page of rows",
    "Home / End: the first or the last row",
    "Enter: opens the folder of the row",
    "Cmd / Ctrl + ↑: the folder above",
    "Cmd / Ctrl + O: Open... (the folder dialog)",
];

const start = function () {

    const isDark = Backend.isDark();
    const textColor = isDark ? White(0.9) : Black(0.9);
    page.color = isDark ? "#1A1A19" : "white";

    // GROUP: Uygulamanın adı, sonra her tuş için bir satır
    VGroup({ align: "left top", gap: 10, padding: 24 });
        const lblName = Label({ text: "Tauri Starter", fontSize: 18, bold: 1, textColor: textColor });
        KEYS.forEach(function (key) {
            Label({ text: key, fontSize: 14, textColor: textColor });
        });
    endGroup();

    Backend.getAppVersion().then(function (version) {
        lblName.plainText = "Tauri Starter " + version;
    });

};
```

**3. İki fonksiyon**, `ui/backend.js` içinde (ve örnek verilerin yanında `Backend.SAMPLE_VERSION = "0.1.0";`):

```js
// Kendi sayfası olan ikinci pencere: ui/keys.html (src-tauri/src/windows.rs)
Backend.openKeysWindow = function () {
    if (!Backend.isInApp()) {
        window.open("keys.html", "keys");
        return Promise.resolve(null);
    }
    return window.__TAURI__.core.invoke("open_keys_window");
};

// Uygulamanın sürümü: src-tauri/Cargo.toml içindeki sürüm
Backend.getAppVersion = function () {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_VERSION);
    return window.__TAURI__.app.getVersion();
};
```

**4. İzinleri.** `capabilities/default.json` `"windows": ["main"]` içindir. Hiçbir listede olmayan bir pencerede
uygulamanın komutları yine cevap verir (denendi: `list_folder`), ama Tauri'nin hiçbir şeyi vermez, `getVersion()`
bile. Pencere kendi dosyasını alır, `src-tauri/capabilities/` içinde `keys.json`; içinde yalnız sayfasının
kullandığı var:

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "keys",
  "description": "The Keys window (ui/keys.html) only reads the version of the app.",
  "windows": ["keys"],
  "permissions": ["core:app:allow-version"]
}
```

- Denendi: sürüm geldi; o sayfadan gönderilen bir olay reddedildi (`event.emit not allowed on window "keys"`, bütün
  metni [8. Güvenlik](08-security.md) bölümünde).
- Bir pencere `tauri.conf.json` içinde `app.windows` listesine de, kendi `"label"` ve `"url"` alanlarıyla
  (`"url": "keys.html"`) yazılabilir: uygulamayla birlikte açılır (denendi).
- Ana sayfa onu `Window.getByLabel("keys")`'in `destroy()`'u ile kapatır (`"core:window:allow-destroy"`).

## Uygulamanın menüsü

macOS'ta Tauri uygulamaya bir menü verir (çalışan uygulamada okundu): uygulamanın menüsü (About, Services, Hide,
Hide Others, Quit), File (Close Window), Edit (Undo, Redo, Cut, Copy, Paste, Select All), View (Toggle Full Screen),
Window (Minimize, Zoom, Close Window) ve boş bir Help. Windows'ta ve Linux'ta şablonun menüsü yoktur (Tauri'nin kodu
o menüyü yalnız macOS'ta yapar).

Kendi menünüz ondan başlar; böylece Quit ve Edit menüsü kalır. Yeni bir dosya, `src-tauri/src/` içinde
`app_menu.rs` (öbür dosyaların başlığıyla):

```rust
use tauri::menu::{Menu, MenuEvent, MenuItemBuilder, SubmenuBuilder, HELP_SUBMENU_ID};
use tauri::{AppHandle, Emitter, Wry};

// Sayfanın yaptığı öğelerin kimlikleri (ui/app.js: MENU_ACTIONS)
const PAGE_ITEMS: [&str; 2] = ["home", "keys"];

/// Tauri'nin menüsü (macOS'ta: uygulama menüsü, File, Edit, View, Window, Help), "Go" ve "Help" içinde bir öğeyle
pub fn create(app: &AppHandle) -> tauri::Result<Menu<Wry>> {
    let menu = Menu::default(app)?;

    let home = MenuItemBuilder::with_id("home", "Home Folder")
        .accelerator("CmdOrCtrl+Shift+H")
        .build(app)?;
    let go = SubmenuBuilder::new(app, "Go").item(&home).build()?;
    // NEDEN son ikiden önce: Window ve Help, öbür uygulamalardaki gibi sonda kalır
    let place = menu.items()?.len() - 2;
    menu.insert(&go, place)?;

    let keys = MenuItemBuilder::with_id("keys", "Keys of Tauri Starter").build(app)?;
    if let Some(help) = menu.get(HELP_SUBMENU_ID) {
        if let Some(help) = help.as_submenu() {
            help.append(&keys)?;
        }
    }
    Ok(menu)
}

/// Menünün bir öğesine bir tıklama
pub fn on_click(app: &AppHandle, event: MenuEvent) {
    let id = event.id().as_ref();
    if PAGE_ITEMS.contains(&id) {
        let _ = app.emit("menu", id);
    }
}
```

`src-tauri/src/main.rs` içinde: `mod app_menu;` ve oluşturucuda (builder) iki satır (`.manage(...)`'dan sonra):

```rust
        .menu(app_menu::create)
        .on_menu_event(app_menu::on_click)
```

Bir tıklama, öğenin kimliğiyle `"menu"` olayını gönderir; sayfa onu kendi düğmesine bir tıklama gibi yapar.
`ui/app.js` içinde, `start()` içine `Backend.listen("menu", onMenuClick);` satırı ve:

```js
// Menünün öğeleri (src-tauri/src/app_menu.rs): öğenin kimliği -> sayfanın yaptığı
const MENU_ACTIONS = { home: openHome, keys: Backend.openKeysWindow };

const onMenuClick = function (itemId) {
    const action = MENU_ACTIONS[itemId];
    if (action) action();
};
```

- Neden sayfa üzerinden: bir düğmenin ve onun menü öğesinin yaptığı için tek bir yer; ayrıca Keys penceresini
  menü işleyicisi değil, `async` bir komut yapar (yukarıdaki Windows sorunu).
- macOS'ta denendi, öğeler bir betikle tıklandı: Go > Home Folder ev klasörünü açtı, Help > Keys of Tauri Starter
  ikinci pencereyi açtı.
- `.menu(...)` ile Tauri menüyü Windows'ta ve Linux'ta her pencereye verir (pencerede bir çubuk): bir sürümden önce
  orada ona bakın.
- Pencere denetimi bir menüye tıklayamaz: öğenin olayını kendisi gönderir,
  `window.__TAURI__.event.emit("menu", "keys")`, sonra `keys` penceresini bekler.
- İşaretli öğeler, menüde simgeler, tek bir pencerenin menüsü: https://tauri.app/learn/window-menu/

## Menü çubuğunda bir simge

Saatin yanında, menüsüyle birlikte uygulamanın bir simgesi (tray), Rust'ta oluşturucunun hazır duran `.setup(...)`
kısmında `tauri::tray::TrayIconBuilder` ile yapılır ve `src-tauri/Cargo.toml` içinde `tauri` crate'inin bir özelliğini
(feature) ister: `tauri = { version = "2", features = ["tray-icon"] }` (`cargo tauri build` satırı bırakır:
denendi). Tauri, menüsündeki tıklamaları yukarıdaki menününkilerle aynı `on_menu_event`'e verir. Tauri'nin
rehberi: https://tauri.app/learn/system-tray/

## Uygulamanın klasörleri

Her sistemde bir uygulamanın verileri için, `identifier`'ından ad alan klasörler vardır. Rust `app.path()`'e sorar
(`use tauri::Manager;` ile), sayfa `window.__TAURI__.path`'e (`core:default` izin verir). macOS'ta (2026-11-27):

| Rust | Sayfa | macOS |
|---|---|---|
| `app_config_dir()` | `appConfigDir()` | `~/Library/Application Support/io.github.bug7a.tauri-starter` |
| `app_data_dir()`, `app_local_data_dir()` | `appDataDir()`, `appLocalDataDir()` | aynı klasör |
| `app_cache_dir()` | `appCacheDir()` | `~/Library/Caches/io.github.bug7a.tauri-starter` |
| `app_log_dir()` | `appLogDir()` | `~/Library/Logs/io.github.bug7a.tauri-starter` |
| `home_dir()` | `homeDir()` | ev klasörü (boş bir yol için `list_folder` onu açar) |
| `temp_dir()` | `tempDir()` | sistemin geçici klasörü |

- `identifier`'ı ilk sürümden önce değiştirin ([2. Proje](02-the-project.md)): eskisinin verileri eski adın
  klasörlerinde kalır.
- Klasör henüz olmayabilir: Rust onu ilk dosyadan önce yapar, `std::fs::create_dir_all(&folder)`.
- Rust'ta: `let data_folder = app.path().app_data_dir().map_err(|error| error.to_string())?;` (8. bölümün komutu
  notlarını `data_folder.join("notes")` içinden okur).
- Sayfanın iki çalıştırma arasında tuttuğu ayarlar (son klasör, "Hidden files"): store eklentisi onları bu
  klasörlerden birindeki bir dosyada tutar, Rust olmadan ([6. Eklentiler](06-plugins.md)).

## Açık ve koyu

Sayfanın iki görünümü var. Kişi sağ üstteki düğmeyle birini seçene kadar (System, Light, Dark) pencere sistemi izler,
sayfa da penceresini:

| Tema | Pencerenin `theme()`'i | `matchMedia("(prefers-color-scheme: dark)").matches` |
|---|---|---|
| System, koyu görünümlü bir bilgisayarda | `"dark"` | `true` |
| Light, aynı bilgisayarda | `"light"` | `false` |

- **Renkler** `ui/app.js`'in başındadır, her biri iki değeriyle; bileşenlerin stil paketlerinin adları da öyle:

  ```js
  const IS_DARK = Backend.isDark();
  const PAGE_COLOR = IS_DARK ? "#1A1A19" : "#F4F5F2";
  const STYLE_NAME = IS_DARK ? "dark" : "light"; // bileşenlerin stil paketi
  ```

  Sizin bir nesneniz rengini aynı yoldan alır, bir bileşen `styleName: STYLE_NAME`, bir `SmartButton`
  `styleName: BUTTON_STYLE_NAME` alır. Düğme tarayıcıda da çalışır, böylece iki görünüm de Rust olmadan çizilir.
- **Görünüm değişince sayfa baştan çizilir** (`ui/theme.js`'in `Theme.drawAgain()`'i): menüdeki bir seçim ya da
  akşam koyuya dönen sistem. Böylece bir renk bir kez sorulur ve hiçbir bileşen elle değiştirilmez. Açık olan klasör
  yeniden açılır; sayfanızın kaybetmemesi gereken başka ne varsa (kaydedilmemiş bir metin, açık sekme) orada,
  `location.reload()`'dan önce saklanır.
- **Pencere sayfasının renginde açılır.** Sayfa çizilmeden önce ekrandadır (bir an, soğuk açılışta birkaç saniyeye
  kadar) ve kendi rengi olmayan bir pencere beyazdır: koyu bir uygulama her açılışta parlar. Bu yüzden pencereyi
  `src-tauri/src/theme.rs` yapar, temasıyla ve sayfanın rengiyle: `LIGHT_GROUND` ve `DARK_GROUND`, `PAGE_COLOR`'ın iki
  değeridir. Birlikte değiştirin: sayfada o renk yoksa `cargo test` başarısız olur.
- **Seçimi Rust tutar**, sayfa değil: pencere yapılmadan önce onu yalnız Rust okuyabilir; `localStorage`'daki bir seçim
  geç kalır ve pencere yine parlar. `Backend.setTheme("dark")` onu saklar (uygulamanın ayar klasöründeki, yukarıdaki
  `app_config_dir()`, `theme` dosyasında tek bir sözcük) ve pencereye görünümünü hemen verir; `Backend.getTheme()` bir
  menüde ya da ayarlarda göstermek için geri verir.
- İkinci bir pencereyi (yukarıda) sizin kodunuz yapar: onun `WebviewWindowBuilder`'ına da aynı ikisini verin,
  `.theme(...)` ve `.background_color(...)`.
- Tauri'nin kendi `setTheme()`'i, sayfadan, `"core:window:allow-set-theme"` ister ve hiçbir şey saklamaz.

**Tek görünümlü bir uygulama** (Ör: koyu bir sistemde de açık):

1. `tauri.conf.json`: pencerede `"theme": "Light"`. Sayfa artık her yerde açık renklerini alır.
2. `ui/theme.js` dosyasını ve `ui/index.html` içindeki `<script>` satırını silin. `ui/app.js` içinde
   `Theme.createButton();` ve `Theme.listen();` satırlarını silin, `openFolder(Theme.takeOpenFolder());` yerine
   `openFolder("");`, `Theme.button` yerine (`isTopRowFull()`) `chkHidden` yazın.
3. `checks/window-check.js`: `// The theme (theme.rs)` bloğunu ve `await WindowCheck.chooseOtherLook();` satırını
   silin.

## Bir seferde bir kopya, çalıştırmalar arasında boyut

Bu el kitabında denenmedi; ikisi de eklentidir ([6. Eklentiler](06-plugins.md) bölümünün yolu):

- Uygulamanın bir seferde tek kopyası (uygulamanın ikinci bir başlatılışı onun yerine ilkinin bir fonksiyonunu
  çalıştırır): https://tauri.app/plugin/single-instance/
- Pencerenin iki çalıştırma arasında tutulan boyutu ve yeri: https://tauri.app/plugin/window-state/

## Sonraki

[8. Güvenlik](08-security.md): sayfanın neyi yükleyip çalıştırabileceği, her pencerenin neyi çağırabileceği ve kendi
kendini koruyan komutlar.
