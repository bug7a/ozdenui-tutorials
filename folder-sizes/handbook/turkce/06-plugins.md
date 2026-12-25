# 6. Eklentiler

*English: [6. Plugins](../06-plugins.md)*

Bir eklenti (plugin), Tauri'nin önceden yazılmış bir özelliğidir: sayfa için JavaScript tarafı olan Rust kodu. Bu
bölüm şablonun dialog eklentisinin nasıl eklendiğini ve neler yapabildiğini okur, ikinci bir eklenti ekler (uygulama
son klasörü ve "Hidden files" seçimini iki çalıştırma arasında hatırlar) ve resmî eklentileri listeler.

## Eklenti nedir

- `tauri-plugin-<name>` adlı bir crate: Rust kodu, izinleri (permissions) ve bir JavaScript dosyası.
- `"withGlobalTauri": true` ile `Cargo.toml` içindeki her eklenti crate'inin JavaScript'i sayfada
  `window.__TAURI__.<name>` olarak vardır, ad camelCase yazılır (`clipboard-manager`, `clipboardManager` olur). npm
  paketi yoktur.
- `Object.keys(window.__TAURI__)` yalnız Tauri'nin kendi 12 parçasını (`core`, `event`, `window`...) listeler,
  eklentileri değil; ama `window.__TAURI__.dialog.open` oradadır (denendi): bir eklentiyi listeyle değil adıyla
  sınayın.
- Eklentilerin listesi ve belgeleri: https://tauri.app/plugin/

## cargo tauri add: üç yer

Projenin kökünde `cargo tauri add dialog` üç satır yazdı. `src-tauri/Cargo.toml`, crate:

```toml
tauri-plugin-dialog = "2"
```

`src-tauri/src/main.rs`, uygulamadaki eklenti (Rust tarafı uygulamayla birlikte başlar):

```rust
        .plugin(tauri_plugin_dialog::init())
```

`src-tauri/capabilities/default.json`, izin (sayfanın neyi çağırabileceği). Komut `"dialog:default"` yazdı;
şablon onu sonra daraltıp sayfasının açtığı tek pencereye indirdi:

```json
  "permissions": ["core:default", "dialog:allow-open"]
```

- `cargo tauri add store` ile denendi (2026-11-27, tauri-cli 2.12.4): aynı üç yer. `.plugin(...)` satırını
  builder'ın en üstüne koydu, `cargo fmt` çalıştırdı ve `capabilities/default.json` dosyasını her değer bir satırda
  olacak biçimde yeniden yazdı. `src-tauri/` içinde de çalışır.
- Yalnız masaüstleri için yapılmış bir eklenti (`window-state`, `updater`, `global-shortcut`, `autostart`)
  `[target.'cfg(not(any(target_os = "android", target_os = "ios")))'.dependencies]` altına, izni de yeni bir
  `capabilities/desktop.json` dosyasına gider (denendi).

Eksik kalan her yerin kendi hatası vardır (macOS'te store eklentisiyle, eklenmemiş bir crate için de `opener` ile
denendi; `TypeError`'ı sistemin web görünümü (web view) yazar):

```text
crate yok            TypeError: undefined is not an object (evaluating 'window.__TAURI__.opener.openPath')
.plugin(...) yok     plugin store not found
izin yok             store.load not allowed. Permissions associated with this command: store:allow-load, store:default
```

Eksik bir iznin mesajı, çağrıya izin veren izinleri sayar: onlardan birini ekleyin.

## Sayfadan diyaloglar

Dialog eklentisinin beş fonksiyonu vardır (`tauri-plugin-dialog` 2.8.4: JavaScript dosyası ve Rust kodu):

| Fonksiyon | Cevap |
|---|---|
| `open(options)` | bir yol, bir yol listesi (`multiple: true` ile) ya da `null` |
| `save(options)` | bir yol ya da `null` |
| `message(text, options)` | `"Ok"` (ya da `okLabel`'ın metni) |
| `ask(text, options)` | Yes için `true`, No için `false` |
| `confirm(text, options)` | Ok için `true`, Cancel için `false` |

- `open`'ın seçenekleri: `title`, `defaultPath`, `directory`, `multiple`, `filters`, `recursive`,
  `canCreateDirectories`; `save`'inkiler: `title`, `defaultPath`, `filters`, `canCreateDirectories`. `filters`,
  `{ name, extensions }` nesnelerinden bir listedir.
- `message`, `ask` ve `confirm`'ün seçenekleri: `title`, `kind` (`"info"`, `"warning"` ya da `"error"`), `okLabel`,
  ve iki düğmesi olan ikisi için `cancelLabel`. Cancel'ın cevabı `null`'dır.

Dördü `ui/backend.js`'in fonksiyonları olarak, her biri örnek cevabıyla:

```js
// Açılacak metin dosyaları. Cevap: bir yol listesi, ya da diyalog Cancel ile kapanınca null.
Backend.chooseTextFiles = function (startPath) {
    if (!Backend.isInApp()) return Promise.resolve([Backend.SAMPLE_HOME + "/notes.txt"]);
    return window.__TAURI__.dialog.open({
        defaultPath: startPath,
        multiple: true,
        filters: [{ name: "Text", extensions: ["txt", "md"] }],
    });
};

// Bir dosyanın kaydedileceği yer. Cevap: bir yol ya da null. NEDEN dosya yok: diyalog sorar, sizin komutunuz yazar.
Backend.chooseSavePath = function (fileName) {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_HOME + "/" + fileName);
    return window.__TAURI__.dialog.save({
        defaultPath: fileName,
        filters: [{ name: "CSV", extensions: ["csv"] }],
    });
};

// Yes ve No düğmeli bir soru. Cevap: Yes için true.
Backend.askYesNo = function (text, title) {
    if (!Backend.isInApp()) return Promise.resolve(true);
    return window.__TAURI__.dialog.ask(text, { title: title, kind: "warning" });
};

// Tek düğmeli bir mesaj. Cevap: "Ok".
Backend.showMessage = function (text, title) {
    if (!Backend.isInApp()) return Promise.resolve("Ok");
    return window.__TAURI__.dialog.message(text, { title: title, kind: "info" });
};
```

Ör: `Backend.askYesNo("The list is long. Measure it?", "Sizes").then(function (isYes) { if (isYes) Sizes.start(); })`.

- Sistemin bir diyaloğu bir kişiyi bekler, bu yüzden hiçbir denetim onu açmaz: beş fonksiyon sayfadadır (denendi),
  yukarıdaki seçenekler ve cevaplar da eklentinin kodundan okundu.
- **İzin.** `cargo tauri add dialog` komutunun yazdığı `dialog:default`, `allow-open`, `allow-save` ve
  `allow-message` izinlerini verir; `ask` ve `confirm` Rust'ta `message`'dır (`dialog:allow-ask` ve
  `dialog:allow-confirm` onun eski adlarıdır, Tauri 3'te kalkacaklar). Şablon yalnız `"dialog:allow-open"`
  satırını tutar: sayfası yalnız klasör açar. Yukarıdaki fonksiyonlar kendi satırlarını ister: `save()` için
  `"dialog:allow-save"`, `message()`, `ask()` ve `confirm()` için `"dialog:allow-message"`. O olmadan çağrı
  reddedilir (`ask()` ile denendi): `dialog.message not allowed. Permissions associated with this command:
  dialog:allow-ask, dialog:allow-confirm, dialog:allow-message, dialog:default` ([8. Güvenlik](08-security.md)).
- **Kapsam** (scope), bir iznin izin verdiği yolların (ya da adreslerin) listesidir. Kullanıcının `open` ya da
  `save` içinde seçtiği bir yol, uygulamada `fs` eklentisi varsa onun kapsamına eklenir (`recursive: true` ile
  içerideki klasörler de): sayfa o dosyayı sonra `fs` ile okuyabilir (dialog eklentisinin Rust kodunda görüldü;
  denenmedi). Şablon kendi komutuyla okur, bu yüzden `fs` gerekmez.

## İkinci bir eklenti: store

Store eklentisi değerleri uygulamanın bir JSON dosyasında tutar. Burada son klasörü ve "Hidden files" seçimini
tutar. (Öbür seçenek `opener`'dı, "sistemin uygulamasıyla aç": onun `default` izni dosya açmaz, `openPath` bir yol
kapsamıyla `opener:allow-open-path` ister.)

**1. Ekleyin**, projenin kökünde: `cargo tauri add store`. `tauri-plugin-store = "2"`,
`.plugin(tauri_plugin_store::Builder::new().build())` ve `"store:default"` (store'un bütün fonksiyonları) yazar.

**2. Çağrılar**, `ui/backend.js` içinde (bir tarayıcıda ayarlar tarayıcının localStorage'ına gider):

```js
// İki çalıştırma arasında tutulan ayarlar, store eklentisinin bir dosyasında (tauri-plugin-store).
// Tarayıcıda: tarayıcının localStorage'ı (basic.storage).
Backend.SETTINGS_FILE = "settings.json";
Backend.settingsStore = null; // store'un bir promise'i, ilk kullanımda yapılır

Backend.openSettings = function () {
    if (!Backend.settingsStore) Backend.settingsStore = window.__TAURI__.store.load(Backend.SETTINGS_FILE);
    return Backend.settingsStore;
};

// Bir ayarın değeri, ya da hiç kaydedilmediyse fallback
Backend.loadSetting = function (key, fallback) {
    if (!Backend.isInApp()) return Promise.resolve(basic.storage.loadOr(key, fallback));
    return Backend.openSettings()
        .then(function (store) { return store.get(key); })
        .then(function (value) { return (value === undefined) ? fallback : value; });
};

// Store dosyasını kendisi yazar, bir değişiklikten bir an sonra
Backend.saveSetting = function (key, value) {
    if (!Backend.isInApp()) return Promise.resolve(basic.storage.save(key, value));
    return Backend.openSettings().then(function (store) { return store.set(key, value); });
};
```

**3. Sayfa** (`ui/app.js`). `openFolder` ikinci bir argüman alır, hatası için bir fonksiyon; böylece açılış ev
klasörüne dönebilir: `const openFolder = function (path, onError = showError) {`, ve `.catch`'i içinde
`if (isLatest()) onError(error);`. Sonra `start()`,
`openFolder(Theme.takeOpenFolder());` yerine `openLastFolder();` çağırır:

```js
// Son çalıştırmanın klasörü ve "Hidden files" seçimi. Artık orada olmayan bir klasör (çıkarılmış bir disk):
// ev klasörü.
const openLastFolder = function () {
    const lastFolder = Backend.loadSetting("lastFolder", "");
    const lastShowHidden = Backend.loadSetting("showHidden", false);
    Promise.all([lastFolder, lastShowHidden])
        .then(function (values) {
            showHidden = values[1];
            chkHidden.setChecked(showHidden ? 1 : 0, 1);
            // (ilki: tema değişip sayfa yeniden çizildiğinde açık olan klasör)
            openFolder(Theme.takeOpenFolder() || values[0], openHome);
        })
        .catch(function (error) {
            Toast.error(String(error), { titleText: "The settings could not be read" });
            openHome();
        });
};
```

`setChecked(..., 1)` işaret kutusunu `onChange`'i olmadan değiştirir. İki değer değiştikleri yerde kaydedilir:
`showFolder()`'ın `if (isNewFolder)` bloğunda `Backend.saveSetting("lastFolder", folder.path);`, ve
`onHiddenChange()` içinde ilk satırının altında `Backend.saveSetting("showHidden", showHidden);`.

**4. Pencere denetimi.** Uygulama ile denetim artık ayarları paylaşır: "Hidden files" açıkken başlayan bir denetim
"the hidden file is not listed" adımında başarısız olur. `checks/window-check.js` içinde, `// THE FIRST EXAMPLE`
satırından önce:

```js
    // Store eklentisinin ayarları (el kitabının 6. bölümü): denetim Hidden files kapalı başlar ve sonunda ayarları
    // geri koyar (bunlar bu bilgisayardaki uygulamanın ayarlarıdır)
    WindowCheck.kept.lastFolder = await Backend.loadSetting("lastFolder", "");
    WindowCheck.kept.showHidden = await Backend.loadSetting("showHidden", false);
    chkHidden.setChecked(0);
```

"Hidden files: the hidden file is listed too" adımından sonra store'un bir adımı:

```js
    const keptShowHidden = await Backend.loadSetting("showHidden", false);
    WindowCheck.expect(keptShowHidden === true, "the store plugin keeps the Hidden files choice");
```

ve tema değiştikten sonraki sayfaya bakan `WindowCheck.runInNewLook`'un sonunda iki değerin geri konması:

```js
    await Backend.saveSetting("lastFolder", kept.lastFolder);
    await Backend.saveSetting("showHidden", kept.showHidden);
```

`cargo tauri dev` ile çalıştırın, bir klasör açın, "Hidden files"ı işaretleyin, uygulamayı kapatıp yeniden
çalıştırın: orada açılır.

- Dosya, uygulamanın veri klasöründeki `settings.json`'dır; klasörün adı `tauri.conf.json`'ın `identifier`'ıdır:
  macOS'te `~/Library/Application Support/io.github.bug7a.tauri-starter/settings.json` (denendi), içinde
  `{ "showHidden": false, "lastFolder": "/Users/me" }`.
- Hiç yazılmamış bir anahtarın `get`'i `undefined` verir; metinler, sayılar ve listeler gittikleri gibi geri gelir
  (denendi). Aynı dosyayı yeniden `load` etmek aynı store'u verir.
- Store dosyasını bir değişiklikten 100 ms sonra ve uygulama kapanırken yazar (Rust kodu); `store.save()` hemen yazar.

## Resmî eklentiler

Crate'lerin 2026-11-27'de söyledikleri (şablonun bir kopyasında `cargo tauri add` sonrası). Gerisini
https://tauri.app/plugin/ sayfaları söyler.

| Eklenti | Ne için | `window.__TAURI__.` | `default` izninin verdiği |
|---|---|---|---|
| `dialog` | sistemin diyalogları | `dialog` | `open`, `save`, `message` (`ask`, `confirm`) |
| `fs` | dosyalar ve klasörler | `fs` | uygulamanın klasörlerini okumak (ve yapmak); başka yol kapsam ister |
| `store` | bir dosyada değerler | `store` | her fonksiyon |
| `opener` | bir dosya ya da adres, kendi uygulamasında | `opener` | web, posta, telefon adresi; `revealItemInDir` |
| `notification` | sistemin bildirimleri | `notification` | her fonksiyon |
| `clipboard-manager` | pano | `clipboardManager` | hiçbir şey: ekleyin, Ör: `clipboard-manager:allow-write-text` |
| `os` | sistem, sürümü, dili | `os` | `hostname` dışında her fonksiyon |
| `process` | uygulamayı bitirmek ya da yeniden başlatmak | `process` | `exit`, `relaunch` |
| `shell` | bir program çalıştırmak | `shell` | adreslerin `open`'ı (eski bir fonksiyon: `opener` kullanın) |
| `http` | Rust'ın yaptığı istekler | `http` | `fetch`, ama adres yok: her biri bir kapsam olarak eklenir |
| `window-state` | pencerelerin boyutu ve yeri | `windowState` | her fonksiyon |
| `single-instance` | bir anda uygulamanın tek kopyası | (yok) | (izin yok) |
| `updater` | uygulamanın güncellemeleri | `updater` | her fonksiyon; bir `pubkey` ve `endpoints` ister |
| `global-shortcut` | uygulama arkadayken duyulan tuşlar | `globalShortcut` | hiçbir şey: kullanılanları ekleyin |
| `log` | terminalde ve bir dosyada kayıtlar | `log` | `log`: ama komut `log:default`'u eklemedi |
| `autostart` | uygulamayı oturum açılınca başlatmak | `autostart` | `enable`, `disable`, `isEnabled` |

- `window-state`, `updater`, `global-shortcut`, `autostart` ve `single-instance` masaüstleri içindir (`Cargo.toml`'un
  `[target...]` kısmı); `single-instance` yalnız Rust'ta kurulur. `cargo tauri add updater` ayrıca `tauri.conf.json`
  içine bir `plugins.updater` kısmı yazdı ve `pubkey` ile `endpoints` değerlerinin verilmesini söyledi (10. bölüm).
- İznini komutun yazmadığı tek eklenti `log`'dur: `"log:default"`'u kendiniz ekleyin.

## Bir eklentiyi çıkarmak

`cargo tauri remove store` (denendi) `Cargo.toml` satırını ve izni çıkarır, sonra
`Now, you must manually remove the plugin from your Rust code.` der: `.plugin(...)` satırını ve sayfanın
`ui/backend.js` içindeki çağrılarını silin. Geride kalanı `cargo test` söyler. Şablonun diyaloğu:
[2. Proje](02-the-project.md).

## Proje testi neyi denetler

`every_plugin_the_page_uses_is_added_and_has_its_permission` (`src-tauri/tests/project.rs`), `ui/*.js` içinde Tauri'nin
kendi parçası olmayan her `window.__TAURI__.<name>`'i arar, onun crate'ini ve bir iznini ister:

```text
the page uses window.__TAURI__.store, but capabilities/ gives no "store:..." permission
```

Eklentinin doğru iznini değil, herhangi bir iznini arar: yalnız `"store:allow-get"` ile `store.load` çağıran bir
sayfa testten geçer, pencerede başarısız olur. Bunu pencere denetimi ya da uygulamada bir deneme söyler.

## Sık yapılan hatalar

- **`... not allowed. Permissions associated with this command: ...`**: saydığı izinlerden yetecek en dar olanını
  ekleyin; hatayı gidermek için asla geniş bir izin değil.
- **`window.__TAURI__.<name>` `undefined`**: crate `Cargo.toml` içinde değil (`cargo tauri add <name>`), ya da
  `withGlobalTauri` `true` değil.
- **`plugin <name> not found`**: `.plugin(...)` satırı `main.rs` içinde değil.
- `capabilities/` içindeki bir değişiklik bir sonraki derlemeden sonra uygulamadadır (`build.rs` klasörü okur).
  Daha fazlası: [11. Sorun giderme](11-troubleshooting.md).

## Sonraki

[7. Pencere ve uygulama](07-the-window-and-the-app.md): sayfadan ve Rust'tan pencere, birden çok pencere, bir menü,
uygulamanın klasörleri.
