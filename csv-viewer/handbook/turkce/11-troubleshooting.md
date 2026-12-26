# 11. Sorun giderme

*English: [11. Troubleshooting](../11-troubleshooting.md)*

Sorunlar, ne gördüğünüze göre: her biri neden olur ve ne yapılır. `text` bloklarındaki mesajlar macOS'ta görüldü
(Apple Silicon, 2026-11-27); Windows bazılarını başka sözlerle söyler. Sayfaya sığmayan bir mesaj burada iki satıra
bölündü; program onu tek satırda yazar.

## Kurulum

**`zsh: command not found: cargo`.** Rust kurulu değil ya da terminal Rust'tan önce açıldı. https://rustup.rs/
adresinden kurun, sonra yeni bir terminal açın (orada `rustc --version` cevap verir).

**`cargo tauri` çalışmıyor:**

```text
error: no such command: `tauri`

help: view all installed commands with `cargo --list`
help: find a package to install `tauri` with `cargo search cargo-tauri`
```

Tauri CLI kurulu değil: `cargo install tauri-cli --version "^2" --locked` (birkaç dakika derler).

**Rust çok eski.** Cargo hemen `is not supported by the following packages` ile durur ve projenin gerektirdiği sürümü
söyler (`requires rustc 1.90`). `rustup update` yeni bir Rust getirir.

**`cargo tauri info`**, Tauri'nin bilgisayarda bulduğunu yazar: sistem, Rust, Tauri crate'lerinin sürümleri,
eklentiler (plugin) ve güvenlik politikası. Bir Mac'te `✘ Xcode: not installed!` satırı bir masaüstü uygulaması için
sorun değildir: onu derlemek için komut satırı araçları (`xcode-select --install`) yeter.

**Sistemin araçları eksik.** İlk derleme, bir bağlayıcı (linker) ya da sistemin bir kütüphanesi üzerine bir hatayla
durur.

- macOS: `xcode-select --install`.
- Windows: "Desktop development with C++" ile Microsoft C++ Build Tools (Rust onun bağlayıcısını ister) ve WebView2
  (Windows 11'de, Windows 10'da da 1803 sürümünden beri vardır).
- Linux: derleme, bulamadığı bir sistem kütüphanesinin adını söyler (Ör: WebKitGTK'nınkini).
  [1. Başlarken](01-getting-started.md) bölümünün paketlerini kurun; Debian ya da Ubuntu dışında bir Linux için:
  https://tauri.app/start/prerequisites/

## Çalıştırmak

**İlk `cargo tauri dev` uzun sürüyor.** Yaklaşık 250 ile 290 arası crate derler: Apple Silicon bir Mac'te 56 saniye
(2026-11-20), daha yavaş bir bilgisayarda birkaç dakika. Sonraki çalıştırmalar saniyeler sürer.

**Pencere beyaz ya da yalnızca sayfanın rengini gösteriyor.** Sayfanın kodu çizmeden önce bir hatayla durdu. İnceleme
aracını (inspector) açın (`cargo tauri dev` içinde sağ tık > Inspect Element,
[9. Testler ve denetimler](09-tests-and-checks.md)) ve konsolunu okuyun, ya da sayfayı bir tarayıcıda açın: aynı hata
tarayıcının konsolundadır. Pencere denetimi (window check), sayfanın sahip olmadığı ilk şeyin adını söyler;
`ui/app.js` içinde eksik bir `)` ile:

```text
PASS the page runs in the app (window.__TAURI__)
FAIL the check stopped: ReferenceError: Can't find variable: currentFolder
WINDOW CHECK: 1 FAILED
```

**Pencere bir an beyaz, sonra sayfanın rengini alıyor.** Pencere, sayfasından başka bir renkte açılmış: rengi
`src-tauri/src/theme.rs` içine yazın, seçilen temayı da `Backend.setTheme()` ile saklayın
([7. Pencere ve uygulama](07-the-window-and-the-app.md), "Açık ve koyu").

**Hiç pencere açılmıyor, hata da yazılmıyor.** `src-tauri/src/main.rs` içinde ikinci bir `.setup(...)` var: pencereyi
açanın yerine geçmiş. İkisini birleştirin.

**Windows'ta uygulamanın yanında bir konsol penceresi var.** Derlenmiş uygulamada yoktur (`src-tauri/src/main.rs`'in
başındaki `windows_subsystem`), çift tıklamayla açılan bir geliştirme derlemesi de kendininkini kapatır (aynı dosyada
`close_own_console`). Sonradan açılan bir konsol, kodunuzun başlattığı bir programındır: onun
`std::process::Command`'ına CREATE_NO_WINDOW bayrağını verin, `#[cfg(windows)]` altında
`std::os::windows::process::CommandExt`'in `creation_flags(0x0800_0000)`'ı.

**Yeni bir betik ya da bileşen hiçbir şey yapmıyor.** `ui/index.html` içindeki `<script>` satırı olmayan bir dosyanın
adını veriyor (bir yazım hatası ya da `ui/comp/` içine kopyalanmamış bir dosya). Tauri olmayan bir dosyaya
`ui/index.html` ile cevap verir, bu yüzden sayfa HTML'yi bir betik olarak okur. Pencere denetimi şunu söyler:

```text
FAIL no error in the page: SyntaxError: Unexpected token '<'
```

Satırı dosyanın adı ve klasörüyle karşılaştırın.

**Pencere eski sayfayı gösteriyor.** `cargo tauri dev` altında `ui/` içindeki bir değişiklik pencereyi yeniden yükler.
Derlenmiş uygulamada sayfa programın içindedir: onu yeniden derleyin
([10. Derleme ve yayınlama](10-building-and-releasing.md)). Bir tarayıcıda sayfayı yeniden yükleyin.

**Durum çubuğu "Sample data: run the app with cargo tauri dev" diyor.** Sayfa uygulamada değil, bir tarayıcıda açık:
`Backend.isInApp()` false'tur ve `ui/backend.js` örnek cevaplarını verir. `cargo tauri dev` çalıştırın.

**`window.__TAURI__` undefined.** Bir tarayıcıda hep öyledir: Tauri'ye yapılan her çağrıyı `ui/backend.js` içinde,
`Backend.isInApp()` arkasında tutun. Uygulamada ise `src-tauri/tauri.conf.json` içindeki `app`'ten
`"withGlobalTauri": true` eksiktir.

## Komutlar

**Sayfa `Command read_note not found` alıyor.** Komut (command) `src-tauri/src/main.rs` içindeki `generate_handler!`
listesinde yok ya da sayfa adını başka biçimde yazıyor. `cargo test` bunu uygulama çalışmadan söyler. Rust'ta yazılmış
ama eklenmemiş bir komut (derleyici ayrıca ``function `read_note` is never used`` diye uyarır):

```text
read_note is written with #[tauri::command], but it is not in generate_handler! of src/main.rs: the page can not call it
```

Sayfanın çağırdığı ama Rust'ta olmayan bir ad:

```text
the page calls invoke("read_note"), but generate_handler! of src/main.rs has no read_note
```

**Bir argümanın adı yanlış ya da argüman eksik.** Sayfa, Tauri'nin `showHidden` beklediği yerde `show_hidden`
gönderdi ya da hiç anahtar göndermedi:

```text
invalid args `showHidden` for command `list_folder`: command list_folder missing required key showHidden
```

Sayfanın anahtarları, Rust argümanlarının camelCase yazılmış adlarıdır: `show_hidden`, `showHidden` olur. Çağrı
çalışmadan hiçbir test bunu görmez: bir adımı o çağrıyı kullandığında pencere denetimi görür.

**Bir argümanın türü yanlış.** Rust'ın bir `String` beklediği yerde bir sayı:

```text
invalid args `path` for command `list_folder`: invalid type: integer `5`, expected a string
```

**Cevabın adları sayfanın beklediğinden farklı** (`entry.isFolder` `undefined`). Cevabın struct'ında
`#[serde(rename_all = "camelCase")]` yok, bu yüzden alanları sayfaya Rust'ta yazıldıkları gibi ulaşır (`is_folder`).
Satırı struct'ın üstüne ekleyin ([4. Komutlar](04-commands.md)).

**Bir komut çalışırken pencere duruyor.** Komut düz bir `#[tauri::command]` ve uzun sürüyor.
`#[tauri::command(async)]` yazın ya da bir iş parçacığı (thread) başlatıp olaylar gönderin
([5. Olaylar ve durum](05-events-and-state.md)).

Rust'ın bir `Err`'i Tauri'nin bir sorunu değildir: metni, promise'in hatasıdır ve sayfa onu gösterir. Ör: olmayan bir
klasör `.../tauri-starter-check-19517-missing: No such file or directory (os error 2)` verir.

**Linux'ta şifre deposunu kullanan bir komut hiç cevap vermiyor** ve terminal bir panic gösteriyor: `Cannot start a
runtime from within a runtime`. `keyring` crate'i (macOS'un Anahtar Zinciri, Windows'un Kimlik Bilgileri Yöneticisi,
Linux'un Secret Service'i) Secret Service'e zbus ile ulaşır; zbus kendi runtime'ında bekler, async bir komutun
içinde (Tauri'nin runtime'ının bir iş parçacığı) bu bir panic olur. macOS ve Windows bunu göstermez. Depoyu kendi
iş parçacığında kullanın:

```rust
// WHY a thread: on Linux the store is the Secret Service, reached through zbus, which panics in an async command
let password = std::thread::spawn(move || {
    keyring::Entry::new("my-app", &user).and_then(|entry| entry.get_password())
})
.join()
.map_err(|_| "the store of passwords stopped".to_string())?
.map_err(|error| error.to_string())?;
```

GitHub'ın makinesinde Secret Service yoktur: şifre kaydeden bir pencere denetimi, adımında başlatılmış bir tane ister
(`dbus-run-session` içinde `gnome-keyring-daemon --unlock`).

## Olaylar

**Hiçbir şey gelmiyor.** Ne `emit` ne de `listen`, kimsenin kullanmadığı bir ad için hata verir: iki adı harf harf
karşılaştırın. Sonra: sayfa, Rust göndermeden önce dinlemelidir (şablon bir kez, başlangıçta dinler:
`Sizes.listen()`), ve eski bir işin olayı bilerek bırakılır (işin numarası). Olayı bekleyen bir pencere denetimi adımı,
olay hiç gelmezse `FAIL waited 10 s for: ...` der.

**Bir işleyici (handler) iki kez çalışıyor.** `listen` aynı ad için iki kez çağrıldı: her çağrı bir işleyici ekler,
bu yüzden iki `listen` çağrısı ve bir `emit` onu iki kez çalıştırır. Sayfa başlarken bir kez dinleyin.

## Eklentiler ve izinler

**`... not allowed. Permissions associated with this command: ...`** Sayfa, Tauri'nin ya da bir eklentinin
`src-tauri/capabilities/default.json` yetenek dosyasının (capabilities file) izin vermediği bir parçasını çağırdı.
Mesaj, ona izin veren izinleri (permission) adlandırır:

```text
dialog.open not allowed. Permissions associated with this command: dialog:allow-open, dialog:default
window.set_title not allowed. Permissions associated with this command: core:window:allow-set-title
```

Birini `permissions` içine ekleyin (sayfanın gerektirdiği yalnızca o ise daha dar olanı, Ör: `dialog:allow-open`).
Şablon yalnız klasör penceresine izin verir (`dialog:allow-open`): `ask()`, `confirm()`, `message()` ve `save()`
kendi satırlarını ister ([6. Eklentiler](06-plugins.md)).
`core:default` her şeye izin vermez: pencereyi sayfadan değiştirmek kendi satırlarını ister
([7. Pencere ve uygulama](07-the-window-and-the-app.md)). Dosya uygulamanın içine derlenir: değişiklik, uygulama
yeniden derlendiğinde görünür. Bir eklenti için `cargo test` bunu önce söyler:

```text
the page uses window.__TAURI__.dialog, but capabilities/ gives no "dialog:..." permission
```

**Eklenti `window.__TAURI__` üzerinde yok:**

```text
TypeError: undefined is not an object (evaluating 'window.__TAURI__.opener.openPath')
```

Eklenti eklenmemiş. Onu [6. Eklentiler](06-plugins.md) bölümünün gösterdiği gibi `cargo tauri add <name>` ile ekleyin.
`cargo test` bunu da önce söyler:

```text
the page uses window.__TAURI__.opener, but Cargo.toml has no tauri-plugin-opener:
run "cargo tauri add opener" in src-tauri/
```

## Güvenlik politikası

**Web'deki bir adresten bir resim, bir yazı tipi ya da bir çağrı yüklenmiyor.** Güvenlik politikası
(`src-tauri/tauri.conf.json` içinde `csp`) onu durdurur. Sayfa yalnızca başarısız olduğunu görür (resmin bir `error`
olayı; bir `fetch` için `TypeError: Load failed`). Pencere denetimi nedeni sayfanın ilk satırından başlayarak, sayfa
yüklenirken de tutar ve son adımında yazar. `ui/index.html` içinde web'den bir resim:

```text
FAIL the icons are drawn (img-src of the security policy): 17 pictures, 1 broken
FAIL no error in the page: a file did not load: https://example.com/picture.png | security policy: img-src
https://example.com/picture.png
```

Bir yazı tipi ve bir çağrı `security policy: font-src https://example.com/font.woff2` ve
`security policy: connect-src https://example.com/` verir. `security policy:`'den sonraki kelime, gerçek bir ihtiyaç
için değiştirilecek parçadır: resimler için `img-src`, yazı tipleri için `font-src`, çağrılar için `connect-src`. Web'e
yapılan bir çağrının yeri bunun yerine Rust olduğunda: [8. Güvenlik](08-security.md).

**Betikler.** Politika, sayfanın çalışırken yaptığı bir betiği durdurur: kodun yaptığı bir `<script>` öğesini, içinde
bir metinle (`security policy: script-src-elem inline`) ya da web'den bir adresle
(`security policy: script-src-elem https://cdn.jsdelivr.net/npm/dayjs@1.11.13/dayjs.min.js`), ve `eval` ile
`new Function`'ı. `ui/index.html` içine yazılmış betikleri durdurmadı (macOS'ta görüldü): oradaki satır içi bir
`<script>` çalışır (uygulama derlenirken Tauri onun hash'ini politikaya ekler), ve oradaki bir
`<script src="https://cdn.jsdelivr.net/...">` web'den yüklendi, pencere denetimi de `ALL PASS` dedi.
`the_pages_load_scripts_only_from_the_files_of_the_app` proje testi ikisini de durdurur (`cargo test`):

```text
<script src="https://cdn.jsdelivr.net/npm/dayjs@1.11.13/dayjs.min.js"> in ui/*.html: a script from the web would run
in the app with all that the page may do; save a copy of it into ui/ and load that
```

Dosyanın bir kopyasını `ui/` içine koyun ve onu kendi `<script src>` satırıyla yükleyin
([8. Güvenlik](08-security.md)); satır içi bir `<script>` öğesinin kodunu da `ui/` içindeki bir `.js` dosyasına
taşıyın.

## Derlemek

**Etiket sürüm değil.** "Build" iş akışı ilk adımında durur:

```text
::error::The tag is v0.2.0, but the version of src-tauri/Cargo.toml is 0.1.0. Write 0.2.0 as the version there and
commit (or tag the commit of v0.1.0 instead), then delete the tag v0.2.0 and push it again.
```

Ya etiket doğrudur ve `Cargo.toml` değiştirilmemiştir, ya da etikette bir yazım hatası vardır. Etiketi hem
bilgisayarınızda hem GitHub'da silin, sonra doğru sürümü taşıyan commit'i etiketleyin:

```sh
git tag -d v0.2.0
git push --delete origin v0.2.0
```

**İş akışının bir derlemesi Linux'ta sistemin bir crate'inde başarısız oluyor.** `apt-get install` satırında bir paket
eksik: onu `build.yml` ve `tests.yml` içindeki o satıra ekleyin.

**Uygulama başka bir bilgisayarda açılmıyor.**

- Intel işlemcili bir Mac, adında `x64` olan `.dmg`'yi ister (`aarch64` olan Apple Silicon içindir).
- Windows WebView2 ister (Windows 11'de, Windows 10'da da 1803 sürümünden beri vardır).
- Linux: uygulama, kullanıcınınkinden daha yeni bir Linux'ta derlendi: desteklediğiniz en eski Linux'ta derleyin
  (iş akışı bunun için `ubuntu-24.04` kullanır).

**macOS indirilen bir kopyayı durduruyor.** Uygulamanın sertifikası yok (yalnızca ad hoc imza): kullanıcı onu bir kez
System Settings > Privacy & Security > "Open Anyway" ile açar (macOS 14 ve öncesinde: sağ tık > Open). Bir sertifika
soruyu kaldırır: [10. Derleme ve yayınlama](10-building-and-releasing.md).

Dosyaları derlemeden sonra değişmiş bir kopya artık imzasına uymaz ve macOS o zaman uygulamanın hasarlı (damaged)
olduğunu söyleyebilir. Dosyaları derlemenin yaptığı gibi gönderin. `codesign --verify --strict "Tauri Starter.app"`
imza bütünse hiçbir şey yazmaz, bir dosya değiştiyse şunu yazar:

```text
Tauri Starter.app: a sealed resource is missing or invalid
```

**Windows "Windows protected your PC" diyor.** İmzalı olmayan bir uygulama için SmartScreen: "More info" >
"Run anyway".

## Disk

`src-tauri/target/` derlenmiş uygulamadır: şablonun klasöründe bir dev ve bir sürüm derlemesiyle 1,8 GB (dev
derlemesi 1,0 GB; Apple Silicon, 2026-12-07). Başkalarının crate'leri dev derlemesinde hata ayıklama bilgisini
bırakmadan önce (`Cargo.toml`'un `[profile.dev.package."*"]` bölümü) 3,2 GB'tı (2026-11-27). Git'te değildir.
`src-tauri/` içinde `cargo clean` onu siler; sonraki derleme yine bir ilk derleme olur.

## Nereye sorulur

- **Tauri'nin kendisi** (pencere, eklentiler, izinler, derleme): belgeleri https://tauri.app/ (yalnızca sürüm 2),
  Discord'u https://discord.com/invite/tauri ve https://github.com/tauri-apps/tauri. Sorunuzla birlikte
  `cargo tauri info` çıktısını verin.
- **Şablon** (kodu, pencere denetimi, iş akışları, bu el kitabı): https://github.com/bug7a/ozdenui-tauri-template
  deposunun issue'ları
- **Sayfa** (nesneler, gruplar, bileşenler): basic.js'in el kitabı https://bug7a.github.io/basic.js-handbook/ ve
  bileşenler https://bug7a.github.io/js-components/

## Başa dönüş

[Tauri Starter — El Kitabı](README.md): ilk çalıştırmadan bir yayına kadar her bölüm. Tauri: https://tauri.app/
