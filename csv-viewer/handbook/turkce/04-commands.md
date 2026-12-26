# 4. Komutlar

*English: [4. Commands](../04-commands.md)*

Bir komut (command), sayfanın çağırıp cevabını beklediği bir Rust fonksiyonudur. Bu bölüm şablonun komutunu satır
satır okur, sonra sizin bir komutunuzu ekler: bir metin dosyasının ön izlemesi, testiyle ve örnek cevabıyla.

## Fikir

```text
sayfa (ui/backend.js)                             Rust (src-tauri/src/files.rs)
invoke("list_folder", { path, showHidden })  -->  list_folder(app, path, show_hidden)
.then(folder)  ya da  .catch(error)          <--  Ok(Folder)  ya da  Err(String)
```

Sayfa bir ad ve argümanlarından oluşan bir nesne verir. Tauri o adın komutunu bulur, argümanları Rust değerlerine
çevirir, komutu çalıştırır ve cevabını JSON olarak geri gönderir. Sayfa bir promise alır. Ortada sunucu da port da
yoktur.

## Şablonun komutu, satır satır

`src-tauri/src/files.rs`:

```rust
#[tauri::command(async)]
pub fn list_folder(
    app: tauri::AppHandle,
    path: String,
    show_hidden: bool,
) -> Result<Folder, String> {
    let folder = if path.is_empty() {
        app.path().home_dir().map_err(|error| error.to_string())?
    } else {
        PathBuf::from(path)
    };
    read_folder(&folder, show_hidden)
}
```

- `#[tauri::command(async)]` fonksiyonu bir komut yapar (`(async)` için aşağıda "Bir komutu hangi iş parçacığı
  çalıştırır"). `pub fn`, başka dosyaların (`main.rs`) kullanabileceği bir fonksiyondur.
- Her argümanın bir türü vardır: `path: String` bir metindir, `show_hidden: bool` `true` ya da `false`'tur; bunları
  sayfa gönderir. Ötekileri, listede nerede durursa dursun, Tauri kendisi verir: `app: tauri::AppHandle` (uygulama:
  `app.path()` ile klasörleri, olayları, durumu), `state: tauri::State<T>` (uygulamanın komutları için tuttuğu bir
  değer, 5. bölüm) ve `window: tauri::WebviewWindow` (çağıran pencere; denendi: `label()` değeri `"main"`).
- `-> Result<Folder, String>`: cevap `Ok(bir Folder)` ya da `Err(bir metin)` olur. Bir fonksiyonun `;` olmadan biten
  son satırı onun cevabıdır: burada `read_folder`'ın cevabı.
- Bir `String`, fonksiyonun sahip olduğu bir metindir. `&` bir değeri vermeden ödünç verir (`&folder`): ödünç
  verilmiş bir metin `&str`, ödünç verilmiş bir yol `&Path`'tir.
- `|error| error.to_string()` küçük bir fonksiyondur, `function (error) { return String(error); }` gibi. `map_err`
  onunla `home_dir()`'in hatasını metne çevirir; `?` bir `Ok`'un değerini verir ya da komutu `Err` ile bitirir.

## Bir komutun üç yeri

1. **Fonksiyon**, `src-tauri/src/` içindeki bir dosyada, `#[tauri::command]` ile. Bir dosya bir *modüldür*:
   `main.rs`'in başındaki `mod files;`, `files.rs`'i uygulamanın bir parçası yapar.
2. **Adı**, `src-tauri/src/main.rs` içindeki `tauri::generate_handler![...]` listesinde, modülüyle:
   `files::list_folder`.
3. **`Backend`'in bir fonksiyonu**, `ui/backend.js` içinde, tarayıcı için örnek cevabıyla:

```js
Backend.listFolder = function (path, showHidden) {
    if (!Backend.isInApp()) return Backend.listSampleFolder(path, showHidden);
    return window.__TAURI__.core.invoke("list_folder", { path: path, showHidden: showHidden });
};
```

**Adlar.** Sayfa bir komutu fonksiyonunun adıyla çağırır (`"list_folder"`). Argümanların anahtarları, Rust'taki
adların camelCase yazılışıdır: `show_hidden`, `showHidden` olur; Rust'taki gibi yazılan bir anahtar okunmaz ve çağrı
o argüman hiç yokmuş gibi başarısız olur. `#[tauri::command(rename_all = "snake_case")]` bir komutun Rust adlarını
olduğu gibi almasını sağlar (denendi); şablon bunu kullanmaz.

## Sizin bir komutunuz: ön izleme

Bir dosyaya tıklamak, ilk karakterlerini bir mesajda gösterir. Rust dosyanın yalnızca başını okur, bu yüzden birkaç
GB'lık bir dosya da bir şeye mal olmaz.

**1. Komut:** yeni bir dosya, `src-tauri/src/` içinde `preview.rs` (öbür dosyaların başlığıyla):

```rust
use serde::Serialize;
use std::fs::File;
use std::io::Read;
use std::path::Path;

// NEDEN iki sınır: bir dosya birkaç GB olabilir, bu yüzden yalnız başı okunur; sayfa ondan da az karakter gösterir
const MAX_READ_BYTES: u64 = 4096;
const PREVIEW_LENGTH: usize = 200; // karakter

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Preview {
    text: String, // ilk PREVIEW_LENGTH karakter
    is_cut: bool, // dosyada daha fazlası var
}

/// Bir metin dosyasının ilk karakterleri. Bir Err, JavaScript'e metniyle reddedilmiş bir promise olarak ulaşır.
#[tauri::command(async)]
pub fn preview_file(path: String) -> Result<Preview, String> {
    read_preview(Path::new(&path))
}

// NEDEN Tauri'siz: aşağıdaki test onu çağırır
pub fn read_preview(path: &Path) -> Result<Preview, String> {
    let file = File::open(path).map_err(|error| format!("{}: {}", path.display(), error))?;
    let mut bytes = Vec::new();
    file.take(MAX_READ_BYTES)
        .read_to_end(&mut bytes)
        .map_err(|error| format!("{}: {}", path.display(), error))?;

    // NEDEN: 0 baytı resimlerde, arşivlerde ve programlarda vardır, bir metinde yoktur
    if bytes.contains(&0) {
        return Err(format!("{}: not a text file", path.display()));
    }
    let text = String::from_utf8_lossy(&bytes);
    Ok(Preview {
        text: text.chars().take(PREVIEW_LENGTH).collect(),
        is_cut: text.chars().count() > PREVIEW_LENGTH,
    })
}
```

- `use`, crate'lerin ve modüllerin adlarını dosyaya getirir (`std`, Rust'la gelen kütüphanedir).
- Bir `struct`, alanları ve türleri sabit olan bir nesnedir. `#[derive(Serialize)]` serde crate'inin onu JSON olarak
  yazmasını sağlar; `rename_all = "camelCase"`, `is_cut`'ı sayfanın okuduğu ad olan `isCut` olarak yazar.
- `u64` 0'dan başlayan bir tam sayı, `usize` bir sayım, `f64` kesirli bir sayıdır: JavaScript'te hepsi sayıdır.
  `Vec` bir listedir (bir dizi). `Option<String>` (Ör: `list_folder`'ın `Folder`'ındaki `parent`) `Some(bir metin)`
  ya da `None`'dır; `None` sayfada `null`'dır (denendi: kök klasör `/`'nin `parent` değeri `null`).
- `let mut` değişebilir. `file.take(MAX_READ_BYTES)` en çok 4096 bayt okur; `read_to_end` onları değiştirme hakkıyla
  ödünç verilen (`&mut`) `bytes` içine koyar. `format!`, bir şablon metni (template string) gibi bir metin yapar.
- `String::from_utf8_lossy` baytları UTF-8 olarak okur (UTF-8 olmayan bir bayt `�` olur). Komut yalnızca
  `read_preview`'u çağırır: düz değerler alan, pencere olmadan test edilebilen bir fonksiyon.

**2. Testi**, aynı dosyanın sonunda:

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn a_text_file_gives_its_first_characters() {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-preview-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        fs::write(folder.join("short.txt"), "hello").unwrap();
        fs::write(folder.join("long.txt"), "a".repeat(PREVIEW_LENGTH + 1)).unwrap();
        fs::write(folder.join("picture.png"), [137, 80, 78, 71, 0, 0]).unwrap();
        let short = read_preview(&folder.join("short.txt")).unwrap();
        assert_eq!(short.text, "hello");
        assert!(!short.is_cut);
        let long = read_preview(&folder.join("long.txt")).unwrap();
        assert_eq!(long.text.chars().count(), PREVIEW_LENGTH);
        assert!(long.is_cut);
        let picture = read_preview(&folder.join("picture.png")).err().unwrap();
        assert!(picture.ends_with("not a text file"));
        fs::remove_dir_all(&folder).unwrap();
    }
}
```

`src-tauri/` içinde `cargo test` artık `src/` için `7 passed` der. Testleri okumak ve yazmak:
[9. Testler ve denetimler](09-tests-and-checks.md).

**3. Uygulamaya.** `src-tauri/src/main.rs` içinde: `mod files;` altına `mod preview;`, ve `generate_handler!`
listesinin sonuna `preview::preview_file` (`sizes::stop_measure`'dan sonra bir virgülle).

**4. Çağrı**, `ui/backend.js` içinde `Backend.listFolder`'dan sonra (örnek metni de `SAMPLE_CHOSEN_FOLDER`'ın
yanına):

```js
// Bir metin dosyasının ilk karakterleri. Cevap: { text, isCut }
Backend.previewFile = function (path) {
    if (!Backend.isInApp()) return Promise.resolve({ text: Backend.SAMPLE_PREVIEW, isCut: false });
    return window.__TAURI__.core.invoke("preview_file", { path: path });
};

Backend.SAMPLE_PREVIEW = "Buy milk and bread. Call the bank about the letter of Monday."; // tarayıcıda her dosya
```

**5. Sayfa.** `ui/app.js` içinde bir dosyaya tıklamak bir şey yapmıyordu (`onRowClick` içinde
`if (!row.isFolder) return;`). O satırı `if (!row.isFolder) { showPreview(row); return; }` yapın (dört satırda), ve
fonksiyonu ekleyin:

```js
// Bir dosya: ilk karakterleri bir toast içinde. NEDEN key: başka bir dosyaya tıklamak aynı toast'u kullanır.
const showPreview = function (row) {
    Backend.previewFile(row.path)
        .then(function (preview) {
            const text = preview.isCut ? preview.text + "…" : preview.text;
            Toast.info(text || "An empty file", { key: "preview", titleText: row.name });
        })
        .catch(function (error) {
            Toast.error(String(error), { key: "preview", titleText: "No preview" });
        });
};
```

`cargo tauri dev` ile çalıştırın ve bir metin dosyasına tıklayın; bir resim `...: not a text file` der.

- `.then`, `Ok`'un değerini alır; `.catch`, `Err`'in metnini alır: bir string (bir `Error` nesnesi değil), Ör:
  `/Users/me/notes.txt: No such file or directory (os error 2)`. Bir `async` fonksiyonda: bir `try` içinde `await`.
- `->` cevabı olmayan bir komut (`stop_measure`) `null` cevabını verir. `Toast` metinlerini düz metin olarak yazar
  (HTML değil).

**6. Pencere denetiminin bir adımı** (`checks/window-check.js` içinde, "the table shows the entries" adımından sonra);
denetim bir satır fazla yazar, `PASS a preview gives the start of a file: hello`:

```js
    // El kitabının 4. bölümünün komutu
    const preview = await Backend.previewFile(WindowCheck.entryOf("a-file.txt").path);
    const isPreviewRight = preview.text == "hello" && preview.isCut === false;
    WindowCheck.expect(isPreviewRight, "a preview gives the start of a file: " + preview.text);
```

## Bir komutu hangi iş parçacığı çalıştırır

- **Düz bir `#[tauri::command]`**, pencereyi çizen ana iş parçacığında (thread) çalışır. Apple M1, 8 GB'ta ölçüldü
  (2026-11-27, `cargo run`): 1,5 s süren düz bir komut boyunca sayfa 1 kare çizdi (yaklaşık 90 değil), ve o sırada
  çağrılan bir `list_folder` 1,4 s sonra cevaplandı.
- **`#[tauri::command(async)]`** başka bir iş parçacığında çalışır: aynı komutla sayfa 91 kare çizdi, `list_folder`
  da 5 ms'de cevaplandı. Bir **`async fn`** de ana iş parçacığının dışında çalışır ve `.await` ile bekler.
- Diski ya da ağı okuyan bir komut `(async)` olur, `list_folder` ve `preview_file` gibi. `measure_folder` bilerek
  düzdür: bir iş parçacığı başlatır ve hemen cevap verir. Saniyeler süren, anlatacak adımları olan bir iş: 5. bölüm.

## Büyük cevaplar

Bir cevap tek bir JSON metnidir: 100.000 girdili bir klasör yaklaşık 15 MB'tır, Rust onu 226 ms'de okur, sayfa 302
ms'de alır (release derlemesi, Apple M1, 8 GB, 2026-11-04). `files.rs` içindeki `MAX_ENTRIES` listeyi orada keser
(`total` kaç girdi olduğunu söyler). Daha fazlası için parça parça gönderin: ilk girdi için bir argüman, ya da
olaylar (5. bölüm).

## Proje testleri neyi yakalar

Derleyici yalnız bir tarafta olan bir adı görmez, bu yüzden `cargo test` dosyaları okur
(`src-tauri/tests/project.rs`). `generate_handler!` içinde `preview::preview_file` olmadan:

```text
the page calls invoke("preview_file"), but generate_handler! of src/main.rs has no preview_file
```

İkinci test de fonksiyonun adını söyler (`preview_file is written with #[tauri::command], but it is not in
generate_handler!...`), derleyici de `preview_file`'ın hiç kullanılmadığını söyler. Testler adı içinde yazılı olan
`invoke("...")` çağrılarını arar: adı bir değişkende değil, çağrının içinde tutun. Dört proje testinin hepsi: 9. bölüm.

## Sık yapılan hatalar

Sayfanın gönderdiği ve promise'inin hatası (pencerede denendi):

```text
invoke("list_foldr", ...)
    Command list_foldr not found
{ path: "" }  ya da  { path: "", show_hidden: false }
    invalid args `showHidden` for command `list_folder`: command list_folder missing required key showHidden
{ path: 5, showHidden: false }
    invalid args `path` for command `list_folder`: invalid type: integer `5`, expected a string
{ path: "", showHidden: "yes" }
    invalid args `showHidden` for command `list_folder`: invalid type: string "yes", expected a boolean
invoke("measure_folder", { path: "/x", job: -1 })
    invalid args `job` for command `measure_folder`: invalid value: integer `-1`, expected u32
```

- Rust'ta olmayan bir anahtar hata değildir: dışarıda kalır. `Option<String>` türünde bir argüman verilmeyebilir ya
  da `null` olabilir: Rust `None` alır (denendi).
- `State`'ini uygulamanın tutmadığı bir komut: 5. bölüm. Daha fazlası: [11. Sorun giderme](11-troubleshooting.md).

## Sonraki

[5. Olaylar ve durum](05-events-and-state.md): tek bir cevap yetmediğinde. Rust uzun bir işin gidişini sayfaya
bildirir, uygulama da komutları için bir değer tutar.
