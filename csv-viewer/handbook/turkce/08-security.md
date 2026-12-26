# 8. Güvenlik

*English: [8. Security](../08-security.md)*

Uygulamayı güvende tutan şeyler: sayfanın güvenlik politikası (security policy), her pencerenin yetenek dosyaları
(capabilities) ve kendi kendini koruyan komutlarınız. Her parçanın neyi durdurduğu gerçek pencerede, macOS'ta
(Apple Silicon, 2026-11-27), pencere denetimiyle (bir hata ayıklama derlemesi) ve bir sürüm derlemesiyle denendi.

## Bir masaüstü uygulaması buna neden ihtiyaç duyar

Bir web sayfası dosyalarınızı okuyamaz; uygulamanın sayfası Rust üzerinden okuyabilir: `list_folder`, sayfanın
adını verdiği her klasörü listeler. Sayfada ne çalışırsa bu güce sahip olur. Bu yüzden uygulama, sayfada yalnız
kendi kodunun çalışmasını ve sayfanın yalnız ihtiyacı olana ulaşmasını sağlar:

- **Güvenlik politikası** (CSP, `src-tauri/tauri.conf.json` içinde `app.security.csp`): sayfanın neyi yükleyip
  çalıştırabileceği.
- **Yetenek dosyaları** (`src-tauri/capabilities/`): her pencerenin Tauri'nin ve eklentilerin hangi fonksiyonlarını
  çağırabileceği.
- **Kendi komutlarınızın** böyle bir duvarı yoktur: uygulamanın her sayfası onları her argümanla çağırabilir.
  Aldıklarını kendileri denetlerler.

## Sayfanın güvenlik politikası

Şablonun satırı, parça parça:

```text
default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:;
connect-src 'self' ipc: http://ipc.localhost
```

| Parça | İzin verdiği |
|---|---|
| `default-src 'self'` | kendi parçası olmayan her şey için (betikler, çerçeveler...) uygulamanın dosyaları |
| `style-src 'self' 'unsafe-inline'` | dosyalardan ve koddan stiller: basic.js nesnelerinin stillerini kodla yazar |
| `img-src 'self' data: blob:` | dosyalardan, `data:` ve `blob:` adreslerinden resimler: simgeler SVG metinleridir |
| `font-src 'self' data:` | dosyalardan (Open Sans `ui/basic/font/` içinde) ve `data:` adreslerinden yazı tipleri |
| `connect-src 'self' ipc: http://ipc.localhost` | `invoke`'un Rust'a çağrıları (`ipc:`; Windows'ta öbürü) |

Tauri uygulamayı derlerken politikayı değiştirir: `'self'` ile, kendi her betiğinin ve `ui/` içindeki bir HTML
dosyasına yazılmış, içinde kod olan her `<script>`'in bir sha256 hash'iyle ve oraya yazılmış her
`<script src="https://...">` için bir nonce ile (her yüklemede yeni, rastgele bir sayı) bir `script-src` parçası
ekler. Pencerenin gerçekten aldığı politika (pencerede okundu, hash'ler burada kesildi):

```text
script-src 'self' 'sha256-7FwNKsZ8kg2nY4g/2xsg6wGnjZqtXXiHG3LGBLFJDSY=' 'sha256-HBtqarCxdsKj3JgAMiV...
```

Yani bir HTML dosyasına yazılmış bir betik çalışır, web'den olanı da (ikisi de pencerede denendi). Politika sonra
gelenleri durdurur: kodla yapılan bir betiği, kod olarak çalıştırılan bir metni. `ui/` dosyaları sizindir, bu yüzden
onların ne yüklediği sizin koruduğunuz bir kuraldır ve bir proje testi onu sizinle birlikte korur (aşağıda). Rust'ın
sayfada çalıştırdığı da (Rust'ta bir webview'in `eval()`'i) durdurulmaz: Rust'a güvenilir; pencere denetimi kendi
betiğini böyle çalıştırır.

## Neyi durdurur, nasıl görünür

Pencerede denendi:

| Sayfada | Çalışır mı? | Durduran |
|---|---|---|
| bir HTML dosyasına yazılmış, `ui/` içindeki bir dosyanın `<script src="...">`'i | evet | |
| `ui/` içindeki bir HTML dosyasına yazılmış, içinde kod olan bir `<script>` | evet (bir hash) | proje testi |
| `ui/` içindeki bir HTML dosyasına yazılmış bir `<script src="https://...">` | evet (bir nonce) | proje testi |
| kodla yapılan, içinde bir metin ya da bir web adresi olan bir `<script>` | hayır | `script-src-elem` |
| HTML'e yazılmış ya da kodla yapılmış `onclick="..."` | hayır | `script-src-attr` |
| `eval()`, `new Function()`, bir metinle `setTimeout()` | hayır | `script-src` (`eval`) |
| web'den bir resim, bir yazı tipi, bir çerçeve | hayır | `img-src`, `font-src`, `frame-src` |
| web'e bir `fetch()` | hayır | `connect-src`; promise: `TypeError: Load failed` |

Bir şeyi durduran parça sayfaya `securitypolicyviolation` olayını gönderir (`event.effectiveDirective` parçadır,
`event.blockedURI` adres) ve pencerenin denetçisi (inspector) onu konsolunda gösterir. Pencere denetimi bu olayları
sayfanın ilk satırından başlayarak tutar, böylece son adımı onları adlandırır: `security policy: img-src https://...`.
`eval()`, içinde bütün politika olan bir hata fırlatır:

```text
EvalError: Refused to evaluate a string as JavaScript because 'unsafe-eval' or 'trusted-types-eval' is not an
allowed source of script in the following Content Security Policy directive: "script-src 'self' 'sha256-...'".
```

Pencere denetimi politikayı her çalışmada kanıtlar: "the security policy is on (a text does not run as code)", kodla
yapılan bir stil uygulanır, simgeler çizilir. Denendi: politikaya `'unsafe-eval'` eklenince o satır
`FAIL the security policy is on (a text does not run as code)` der.

HTML dosyalarını `cargo test` korur (`src-tauri/tests/project.rs` içindeki
`the_pages_load_scripts_only_from_the_files_of_the_app` testi). `ui/index.html` içinde önce içinde kod olan bir
`<script>`, sonra web'den bir betikle denendi:

```text
<script> in ui/*.html: a script written into the page; put its code into a .js file of ui/ and load it with
<script src="...">
<script src="https://cdn.jsdelivr.net/npm/dayjs@1.11.13/dayjs.min.js"> in ui/*.html: a script from the web would run
in the app with all that the page may do; save a copy of it into ui/ and load that
```

Bir tarayıcıda (Live Server) böyle bir politika yoktur: orada çalışan bir şey pencerede durdurulabilir.

## Gerçek bir ihtiyaç için değiştirmek

Politika uygulamanın içine derlenir: bir değişiklik, uygulama yeniden derlendiğinde görünür. Bir değişiklikten sonra
pencere denetimini çalıştırın. Yalnız gereken adresi, onu gerektiren parçaya ekleyin.

**Bir web adresinden resimler.** Adresi `img-src` içine (denendi: resim çizildi):

```text
img-src 'self' data: blob: https://www.google.com
```

**Sayfadan çağrılan bir web servisi.** Adresi `connect-src` içine:

```text
connect-src 'self' ipc: http://ipc.localhost https://api.github.com
```

Servis başka bir siteden gelen çağrıları da kabul etmelidir (CORS): adresleri politikadayken
`https://api.github.com/` `200` ile cevap verdi, `https://example.com/` `TypeError: Load failed` verdi. Onu şu
durumlarda Rust'tan çağırın (bir HTTP crate'i olan bir komutla ya da http eklentisiyle:
https://tauri.app/plugin/http-client/): bir anahtar ya da parola gerektiğinde (sayfada herkes okuyabilir), servis
başka sitelerden gelen çağrıları kabul etmediğinde, ya da cevabı zaten Rust kullandığında. Sayfadan: bunu kabul
eden açık bir servis.

**Bir yazı tipi.** `ui/` içindeki bir yazı tipi dosyası hiçbir değişiklik istemez (`ui/basic/font/` gibi). Web'den
bir yazı tipini `font-src` durdurur (denendi); adresi oraya, CSS dosyası da web'den geliyorsa `style-src` içine de
yazılır (burada denenmedi).

**Asla eklemeyin:**

- `'unsafe-eval'`: her metin kod olarak çalışabilir (pencere denetimi başarısız olur, yukarıda).
- `script-src` içinde `'unsafe-inline'`: pencereden HTML'e yazılmış kodu (bir `onclick`) çalıştırmasını ister;
  şablonun sayfasının buna ihtiyacı yok.
- Web'den bir betik, `script-src` içinde ya da bir HTML dosyasında: o kod sayfanın bütün gücüyle çalışır ve sitesi
  değişince o da değişir. Kütüphanenin bir kopyasını `ui/` içine koyun ve onu kendi `<script src>` satırıyla
  yükleyin.

Daha fazlası: https://tauri.app/security/csp/

## Dışarıdan gelen metinler metindir

Bir dosya adı dışarıdan gelen bir metindir: herkes bir klasöre `<img src=x onerror=...>` adını verebilir.
basic.js'te `text` HTML'dir, `plainText` metindir; bileşenler metinlerini `allowHtml: 1` olmadıkça metin olarak
gösterir. Şablonun sayfası Rust'tan gelen her adı `plainText` ile yazar ([3. Sayfa](03-the-page.md)). Pencere
denetimi böyle adı olan bir klasörü açar ve tablonun, yolun ve bir mesajın onu yazıldığı gibi gösterdiğini kanıtlar
(macOS'ta ve Linux'ta: Windows'ta bir ad `<` ya da `>` tutamaz). Politika ikinci bir duvardır (HTML olarak yazılmış
bir `onclick` çalışmadı, yukarıda): ona güvenmeyin.

## Yetenek dosyaları

`src-tauri/capabilities/default.json`, `main` penceresine sayfasının neyi çağırabileceğini verir:

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "What the page of the main window may use. ...",
  "windows": ["main"],
  "permissions": ["core:default", "dialog:allow-open"]
}
```

- `core:default`: pencerelere sorular (başlık, boyut, yer, tema...), olaylar (`listen`, `emit`), uygulamanın
  klasörleri (`window.__TAURI__.path`), uygulamanın adı ve sürümü, menüler ve resimler. Bir pencerenin
  değişiklikleri değil ([7. Pencere ve uygulama](07-the-window-and-the-app.md)).
- Bir eklenti kendi satırını ister (`dialog:allow-open`); `src/` içindeki komutlar hiçbirini istemez.
- `capabilities/` içindeki her dosya okunur; her biri kendi pencerelerini adlandırır (`"windows"`, etiketler).

**Hiçbir listede olmayan bir pencere** Tauri'den hiçbir şey almaz; uygulamanın komutları yine cevap verir. Kendi
başına bir pencere, yalnız sayfasının kullandığını içeren kendi dosyasını alır (7. bölümün `keys.json`'ı). Denendi,
Keys penceresinden gönderilen bir olay:

```text
event.emit not allowed on window "keys", webview "keys", URL: local

allowed on: [windows: "main", URL: local]

referenced by: capability: default, permission: allow-emit
```

**Daha dar bir satır.** `cargo tauri add dialog` `dialog:default` yazdı; o `open`, `save` ve `message`'a izin verir
(`ask` ile `confirm` `message`'ı kullanır). Şablonun sayfası yalnız klasör açar, bu yüzden şablon daha dar olan
`"dialog:allow-open"` satırını tutar. Soran ya da bildiren bir sayfa (`ask()`, `confirm()`, `message()`, 7. bölümün
sorusu) `"dialog:allow-message"` ekler; kaydeden bir sayfa `"dialog:allow-save"` ekler. Denendi: dar satırlarla
pencere denetimi geçti, öbür diyaloglar da hiçbir diyalog açılmadan reddedildi:

```text
dialog.save not allowed. Permissions associated with this command: dialog:allow-save, dialog:default
dialog.message not allowed. Permissions associated with this command: dialog:allow-ask, dialog:allow-confirm,
dialog:allow-message, dialog:default
```

Derlenmiş uygulamada bu metinler kısadır: `Command plugin:dialog|save not allowed by ACL` (sürüm derlemesinin biçimi,
başka bir komutla denendi).

**Bir kapsam (scope): bazı yollarla sınırlanmış bir satır.** Ör: fs eklentisi (`cargo tauri add fs`,
[6. Eklentiler](06-plugins.md)), yalnız uygulamanın veri klasöründeki `notes` klasöründe metin dosyalarını okuyabilir.
`permissions` içinde bir metin yerine bir nesne:

```json
{
  "identifier": "fs:allow-read-text-file",
  "allow": [{ "path": "$APPDATA/notes/**" }]
}
```

Sayfadan denendi (`const fs = window.__TAURI__.fs;` ve `const AppData = fs.BaseDirectory.AppData;`):

| Çağrı | Cevap |
|---|---|
| `fs.readTextFile("notes/todo.txt", { baseDir: AppData })` | notun metni |
| `fs.readTextFile("settings.json", { baseDir: AppData })` | reddedildi: `forbidden path` (1) |
| `fs.readTextFile("/etc/hosts")` | reddedildi: `forbidden path` (1) |
| `fs.readTextFile("notes/../settings.json", { baseDir: AppData })` | eklentinin kendisi reddetti (2) |
| `fs.writeTextFile("notes/x.txt", "x", { baseDir: AppData })` | reddedildi: yazmaya izin veren satır yok (3) |

```text
(1) forbidden path: /etc/hosts, maybe it is not allowed on the scope for `allow-read-text-file` permission in your
    capability file
(2) invalid args `path` for command `read_text_file`: invalid value: string "notes/../settings.json", expected Unsafe
    PathBuf: cannot traverse directory, rewrite the path without the use of `../`
(3) fs.write_text_file not allowed. Permissions associated with this command: fs:allow-app-write, ... (a long list)
```

`fs:default`'un kendisi yalnız uygulamanın klasörlerini okur (açıklaması bunu söyler). Daha fazlası:
https://tauri.app/security/capabilities/ ve https://tauri.app/security/scope/

## Kendi komutlarınız kendilerini korur

Yetenek dosyalarının hiçbir satırı `src/` içindeki bir komutu korumaz: uygulamanın her sayfası onu her pencereden,
her argümanla çağırabilir. `list_folder` bilerek her klasörü okur: o bir dosya tarayıcısıdır. Başka bir uygulamanın
komutu yalnız gerektiğini alır:

- En güvenli komut hiç yol almaz: yolu Rust kendisi yapar (Ör: veri klasöründeki bir dosya).
- Sayfa bir dosyanın adını verdiğinde komut onun kendi klasöründe olduğunu denetler.
- Rust'ın dinlediği bir olay (`app.listen`) için de aynısı: `core:default` sayfanın her olayı göndermesine izin verir.

Ör: bir uygulama notlarını veri klasöründeki `notes` klasöründe tutar ve sayfa bir notu adıyla ister. Yeni bir dosya,
`src-tauri/src/` içinde `notes.rs` (öbür dosyaların başlığıyla), `main.rs` içinde `mod notes;` ve
`generate_handler!` içinde `notes::read_note` ile:

```rust
use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

/// Bir notun metni. name: "todo.txt", ya da notes klasöründeki bir klasörde "2026/todo.txt".
#[tauri::command]
pub fn read_note(app: AppHandle, name: String) -> Result<String, String> {
    let data_folder = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    let file = inside_folder(&data_folder.join("notes"), Path::new(&name))?;
    fs::read_to_string(&file).map_err(|error| format!("{name}: {error}"))
}

/// `asked`'in (sayfadan gelen bir yol) `folder` içindeyse gerçek yolu; dışarı çıkıyorsa bir hata.
// NEDEN canonicalize: "..", "." ve bağlantıları gerçekten vardıkları yere kadar izler; böylece "../secret.txt" ve
// dışarıyı gösteren bir bağlantı ne iseler o görünür. Olmayan bir yol izlenemez: o da bir hatadır.
pub fn inside_folder(folder: &Path, asked: &Path) -> Result<PathBuf, String> {
    let real_folder = folder
        .canonicalize()
        .map_err(|error| format!("{}: {}", folder.display(), error))?;
    // NEDEN join: göreli bir yol klasörde okunur; mutlak bir yol ("/etc/hosts") kendisi kalır ve reddedilir
    let real_path = real_folder
        .join(asked)
        .canonicalize()
        .map_err(|error| format!("{}: {}", asked.display(), error))?;
    if !real_path.starts_with(&real_folder) {
        return Err(format!("{}: not in {}", asked.display(), folder.display()));
    }
    Ok(real_path)
}
```

- `canonicalize()` var olan bir dosyanın gerçek yolunu verir: `..` olmadan, `.` olmadan ve her bağlantının yerine
  gösterdiği yerle. Yolun metnine bakan bir denetim (Ör: "`..` yok mu") bir bağlantıyı kaçırır; bu kaçırmaz.
- Bir `Path`'in `starts_with()`'i bütün parçaları karşılaştırır: `notes-old/a.txt`, `notes` içinde değildir.
- Yeni bir dosya henüz yoktur, bu yüzden canonicalize edilemez: onun klasörünü `inside_folder()` ile, adının da
  düz bir ad olduğunu denetleyin (bu örnekte yok).

Testler, aynı dosyanın sonunda (`src-tauri/` içinde `cargo test`):

```rust
#[cfg(test)]
mod tests {
    use super::*;

    // İçinde bir not olan bir "notes" klasörü ve klasörün yanında gizli bir dosya
    fn make_notes(name: &str) -> PathBuf {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-{name}-{}", std::process::id()));
        fs::create_dir_all(folder.join("notes")).unwrap();
        fs::write(folder.join("notes").join("todo.txt"), "milk").unwrap();
        fs::write(folder.join("secret.txt"), "secret").unwrap();
        folder
    }

    #[test]
    fn a_note_in_the_folder_is_allowed() {
        let folder = make_notes("notes-in");
        let path = inside_folder(&folder.join("notes"), Path::new("todo.txt")).unwrap();
        assert_eq!(fs::read_to_string(path).unwrap(), "milk");
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_path_that_leads_out_is_refused() {
        let folder = make_notes("notes-out");
        let notes = folder.join("notes");
        assert!(inside_folder(&notes, Path::new("../secret.txt")).is_err());
        assert!(inside_folder(&notes, &folder.join("secret.txt")).is_err());
        fs::remove_dir_all(&folder).unwrap();
    }

    #[cfg(unix)]
    #[test]
    fn a_link_that_points_out_is_refused() {
        let folder = make_notes("notes-link");
        let notes = folder.join("notes");
        std::os::unix::fs::symlink(folder.join("secret.txt"), notes.join("link.txt")).unwrap();
        assert!(inside_folder(&notes, Path::new("link.txt")).is_err());
        fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_path_that_is_not_there_is_refused() {
        let folder = make_notes("notes-missing");
        let error = inside_folder(&folder.join("notes"), Path::new("missing.txt")).unwrap_err();
        assert!(error.starts_with("missing.txt: "));
        fs::remove_dir_all(&folder).unwrap();
    }
}
```

4 test geçer (bağlantının testi yalnız macOS ve Linux içindir: `#[cfg(unix)]`). Pencerede, veri klasöründe bir
`notes/todo.txt` notuyla, `invoke("read_note", { name: ... })` şu cevapları verdi:

```text
todo.txt           milk
../settings.json   ../settings.json: not in /Users/you/Library/Application Support/io.github.bug7a.tauri-starter/notes
/etc/hosts         /etc/hosts: not in /Users/you/Library/Application Support/io.github.bug7a.tauri-starter/notes
missing.txt        missing.txt: No such file or directory (os error 2)
```

## Komutları olan bir pencerede web'den bir sayfa asla

Uygulamanın bir penceresindeki web'den bir sayfa (Ör: `WebviewUrl::External` ile yapılan bir pencere) da
`window.__TAURI__`'yi alır, ama Tauri çağrılarını reddeder. Başka bir adresin sayfasıyla, derlenmiş uygulamada
denendi:

```text
Command list_folder not allowed by ACL
Command plugin:app|version not allowed by ACL
```

(bir hata ayıklama derlemesi adresi adlandırır: `app.version not allowed on window "remote", webview "remote",
URL: http://127.0.0.1:8765/`). Bir yetenek dosyası onları bir adrese açabilir (`"remote": { "urls": [...] }`):
sizin olmayan bir sayfa için asla. Web'e bir bağlantı sistemin tarayıcısına aittir (6. bölümün opener eklentisi) ve
sayfanın içinde bir web sayfasının çerçevesini politika durdurur (`frame-src`, yukarıda).

## Crate'leri yeni tutmak

`Cargo.lock`'taki crate'ler düzeltmeler alır, güvenlik düzeltmeleri de. `src-tauri/` içinde `cargo update`, onların
`Cargo.toml`'un izin verdiği en yeni sürümlerini alır (`"2"`: herhangi bir 2.x); sonra `cargo test` ve pencere
denetimi, ve `Cargo.lock`'u commit edin. `cargo-audit` aracı (`cargo install cargo-audit --locked`, sonra
`cargo audit`) `Cargo.lock` içinde bilinen bir güvenlik sorunu olan crate'leri listeler (bu el kitabında
denenmedi).

## Bir sürümden önce

1. `csp`: gerekmeyen bir adres yok; `'unsafe-eval'` yok, `script-src` içinde `'unsafe-inline'` yok, web'den bir
   betik yok.
2. `capabilities/`: her satırı sayfa kullanır; bir `default` daha fazlasını veriyorsa daha dar bir satır; dosyalara
   ulaşan bir eklenti için bir kapsam; her öbür pencere için kendi dosyası.
3. Sayfadan bir yol ya da bir ad alan her komut: kendi klasörüyle sınırlı, ya da bilerek serbest (`list_folder`
   gibi).
4. Dışarıdan gelen her metin `plainText` ile gösterilir.
5. Web'den bir sayfası olan pencere yok; sizin olmayan bir sayfa için bir yetenek dosyasında `remote` yok.
6. `cargo update`, sonra `cargo test` ve pencere denetimi: politikanın satırlarıyla birlikte
   `WINDOW CHECK: ALL PASS`.

Tauri'nin rehberi: https://tauri.app/security/

## Sonraki

[9. Testler ve denetimler](09-tests-and-checks.md): `cargo test`'in, proje testlerinin ve pencere denetiminin neyi
yakaladığı ve kendi denetiminizi nasıl eklersiniz.
