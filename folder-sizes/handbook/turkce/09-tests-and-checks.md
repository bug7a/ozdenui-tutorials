# 9. Testler ve denetimler

*English: [9. Tests and checks](../09-tests-and-checks.md)*

Bir değişiklikten sonra uygulamanın hâlâ çalıştığını size ne söyler, kendi testinizi ve pencere denetiminin (window
check) kendi adımınızı nasıl yazarsınız. Bu bölümün komut satırları `src-tauri/` içinde çalıştırılır.

## Neyi ne denetler

| Komut satırı (`src-tauri/` içinde) | Neyi denetler |
|---|---|
| `cargo test` | komutların işini, pencere olmadan; sayfa ile Rust tarafı birlikte okunur |
| `cargo run --features window-check` | sayfayı gerçek penceresinde, gerçek güvenlik politikasıyla (birkaç saniye) |
| `cargo fmt --check` | Rust kodu `cargo fmt`'nin yazdığı biçimde mi |
| `cargo clippy --all-targets --features window-check` | lint'ler: derlenen ama büyük olasılıkla yanlış olan Rust kodu |

Derleyici yalnızca Rust tarafını görür. İki dilde birden yaşayan bir ad (bir komut, bir argüman, bir eklenti) bir
dosyada doğru, öbüründe yanlış olabilir: proje testleri ve pencere denetimi bunun için vardır.

## cargo test

```text
running 10 tests
test files::tests::a_missing_folder_is_an_error ... ok
...
test result: ok. 10 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
     Running tests/project.rs (...)
...
test result: ok. 6 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

- macOS ve Linux'ta 16 test: 10'u `src/files.rs`, `src/sizes.rs` ve `src/theme.rs` içinde, 6'sı `tests/project.rs`
  içinde. İkisi yalnızca bu sistemler içindir (bağlantılar, okunmasına izin verilmeyen bir klasör); Windows'un kendine
  ait bir testi vardır (gizli dosya özniteliği), bu yüzden orada 15 test çalışır.
  Testler aynı anda, iş parçacıklarında çalışır: sıraları bir çalıştırmadan öbürüne değişir.
- `cargo test the_crumbs` yalnızca adında `the_crumbs` geçen testleri çalıştırır. Cargo, başarısız olan ilk test
  grubundan sonra durur; `cargo test --no-fail-fast` her grubu çalıştırır.

### Proje testleri

`tests/project.rs` projenin dosyalarını metin olarak okur: doğrudan `ui/` içindeki `.js` dosyalarını (`ui/basic/` ya
da `ui/comp/` dosyalarını değil, yorumlarını da değil: bir yorum henüz yazılmamış bir komutu gösterebilir), `ui/`
içindeki sayfaları (`ui/*.html`), `src/`, `Cargo.toml` ve `capabilities/` klasörünü.

- `every_command_the_page_calls_is_a_command_of_the_app`: sayfanın her `invoke("...")` çağrısının adı
  `src/main.rs` içindeki `generate_handler!` listesinde vardır. Bir yazım hatasını ya da henüz yazılmamış bir komuta
  yapılan çağrıyı yakalar.
- `every_command_of_rust_is_in_generate_handler`: `#[tauri::command]` altındaki her fonksiyon o listededir. Yazılmış
  ama eklenmemiş, bu yüzden sayfanın çağıramadığı bir komutu yakalar.
- `every_plugin_the_page_uses_is_added_and_has_its_permission`: Tauri'nin kendi parçası olmayan her
  `window.__TAURI__.<name>` için crate'i `Cargo.toml` içinde, izni (permission) `capabilities/` içinde vardır.
- `the_pages_load_scripts_only_from_the_files_of_the_app`: `ui/` sayfalarının hiçbir `<script>` öğesinde kod ya da
  web adresi yoktur. Güvenlik politikası bu ikisini durdurmaz: uygulama derlenirken Tauri onların hash'ini ya da bir
  nonce'unu politikaya ekler ([8. Güvenlik](08-security.md)).
- `the_window_opens_in_a_color_of_its_page`: `src/theme.rs` içindeki pencere rengi sayfanın renklerinden biridir; başka
  bir renkle pencere her açılışta parlar ([7. Pencere ve uygulama](07-the-window-and-the-app.md)).
- `the_app_has_one_setup`: `src/main.rs` içinde tek bir `.setup(...)` vardır. Builder yalnız sonuncuyu tutar; pencere de
  hazır duranın içinde açılır.

Başarısız olan bir test ne yapılacağını söyler. Ör: `src/files.rs` içinde yazılmış ama `generate_handler!` listesine
eklenmemiş bir `read_note` komutu:

```text
thread 'every_command_of_rust_is_in_generate_handler' (10219346) panicked at tests/project.rs:185:9:
read_note is written with #[tauri::command], but it is not in generate_handler! of src/main.rs: the page can not call it
```

Öbür testlerin mesajları [11. Sorun giderme](11-troubleshooting.md) bölümündedir.

## Kendi testiniz

`src/files.rs` dosyasının testleri dosyanın sonunda, `mod tests` içindedir. Çoğunun biçimi aynıdır: bir klasör yap,
fonksiyonu çağır, verdiğini karşılaştır, klasörü sil. `read_folder` adları büyük küçük harfe bakmadan sıralar
(`entry.name.to_lowercase()`), bu yüzden `C.txt`, `b.txt`'den sonra gelir; şablonun hiçbir testi bunu kanıtlamaz.
`mod tests` içinin sonuna yeni bir test:

```rust
    #[test]
    fn the_names_are_sorted_without_their_case() {
        let folder =
            std::env::temp_dir().join(format!("tauri-starter-names-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        fs::write(folder.join("b.txt"), "").unwrap();
        fs::write(folder.join("C.txt"), "").unwrap();
        fs::write(folder.join("a.txt"), "").unwrap();

        let shown = read_folder(&folder, false).unwrap();
        let names: Vec<&str> = shown
            .entries
            .iter()
            .map(|entry| entry.name.as_str())
            .collect();
        assert_eq!(names, ["a.txt", "b.txt", "C.txt"]);

        fs::remove_dir_all(&folder).unwrap();
    }
```

- `mod tests`, `#[cfg(test)]` altındadır: yalnızca `cargo test` onu derler, uygulamada yoktur. İçindeki
  `use super::*` testlerin dosyanın her fonksiyonunu, özel (private) olanları da görmesini sağlar. `#[test]` bir
  fonksiyonu test yapar; adı, `cargo test`'in yazdığı satırdır.
- Klasör sistemin geçici klasöründe yapılır. Adında testten bir kelime ve işlemin (process) numarası vardır; böylece
  hiçbir test başka bir testin klasörünü almaz.
- `.unwrap()` bir `Result`'ın içindeki değeri çıkarır; bir `Err` gelirse testi orada durdurur ve test başarısız olur.
  Bir testte doğru olan budur; uygulamanın kendisi hatalarını sayfaya `?` ve `map_err` ile verir
  ([4. Komutlar](04-commands.md)).
- `assert_eq!(a, b)` iki değer farklıysa başarısız olur ve ikisini de yazar; `assert!(x)`, `x` yanlışsa (false)
  başarısız olur.
- Test `list_folder` komutunu değil `read_folder`'ı çağırır: bir komut `AppHandle` alır, o da yalnızca çalışan bir
  uygulamada vardır. `list_folder` yalnızca ev klasörünü bulur ve işi Tauri'siz bir fonksiyona, `read_folder`'a verir.

`cargo test` artık `src/` için `7 passed` der. Başarısız olduğunu görmek için `read_folder` içinde
`entry.name.to_lowercase()` yerine `entry.name.clone()` yazın, sonra `cargo test the_names`:

```text
test files::tests::the_names_are_sorted_without_their_case ... FAILED
...
thread 'files::tests::the_names_are_sorted_without_their_case' (10218393) panicked at src/files.rs:271:9:
assertion `left == right` failed
  left: ["C.txt", "a.txt", "b.txt"]
 right: ["a.txt", "b.txt", "C.txt"]
```

`left` kodun verdiği, `right` testin beklediğidir; `src/files.rs:271` ise `assert_eq!`'in satırıdır. Başarısız olan
bir test son satırına ulaşmaz, bu yüzden klasörü sistemin geçici klasöründe kalır.

**Kendi komutunuzun testi** de aynı biçimdedir: komut Tauri'nin verdiğini (`AppHandle`, `State`) ve sayfanın
argümanlarını alır; iş, düz değerler alan bir fonksiyondadır ve test o fonksiyonu çağırır. [4. Komutlar](04-commands.md)
bölümünün komutu böyle yapılır. Çalışan bir uygulama gerektiren şey (bir pencere, sayfaya ulaşan bir olay) pencere
denetiminin bir adımıdır.

## Pencere denetimi

```sh
cargo run --features window-check
```

Gerçek pencere açılır, sayfa bir insanın kullanacağı gibi kullanılır, her adım için bir satır yazılır ve uygulama
kapanır (Apple Silicon bir Mac'te yaklaşık 5 saniye, 2026-11-27). Kısaltılmış hâli:

```text
PASS the page runs in the app (window.__TAURI__)
PASS the home folder is listed by Rust
PASS the security policy is on (a text does not run as code)
...
PASS Sizes: the status bar tells the end: Measured by Rust: 8 bytes in 3 files (0.3 ms), 1 folder could not be read
PASS the dialog plugin is in the page (window.__TAURI__.dialog.open)
PASS Up opens the folder above
PASS a chosen theme is kept, and the page is drawn in it: dark
PASS the folder that was open opens again
PASS no error in the page in its other look
WINDOW CHECK: ALL PASS
```

- macOS'ta 26 `PASS` satırı: bir klasör, Hidden files, olmayan bir klasör, bir HTML etiketi olan bir ad, Sizes (ve
  başarısız olunca ne dediği), eklenti, Up, tema, güvenlik politikası, sayfada hata olmaması. Windows'ta 23: orada bir
  ad `<` ya da `>` taşıyamaz, bu yüzden etiket gibi adlandırılmış klasörün iki adımı ve okunmasına izin verilmeyen
  klasörün adımı atlanır.
- Her adım geçtiyse çıkış kodu 0'dır. Başarısız olan bir adım `FAIL ...` yazar, son satır
  `WINDOW CHECK: N FAILED` olur ve çıkış kodu 1'dir. Hiç cevap vermeyen bir sayfa 60 saniye sonra durdurulur.

**Nasıl çalışır.** `src/check.rs` yalnızca `window-check` özelliğiyle (feature) derlenir (`Cargo.toml` içinde
`[features]`); bu yüzden `cargo tauri build`'in yaptığı uygulamada yoktur. Sayfa yüklendiğinde Rust geçici klasörde
küçük bir klasör yapar (içinde 3 baytlık bir dosya olan `b-folder`, 5 baytlık `a-file.txt`, `.hidden-file` ve,
Windows dışında, adı bir HTML etiketi olan bir klasör), yolunu sayfaya `window.CHECK` olarak verir ve
`checks/window-check.js` betiğini sayfada çalıştırır. Betik sayfanın fonksiyonlarını çağırır (`openFolder`,
`Sizes.start`, `chkHidden.setChecked`), sayfanın gösterdiğini okur (`currentFolder`, tablonun metni) ve satırlarını
Rust'a bir olayla (`check-done`) gönderir. Rust onları yazar, klasörü siler ve uygulamayı kapatır. `check.rs`'in küçük
bir eklentisi sayfanın hatalarını ilk satırından başlayarak tutar (`window.CHECK_PAGE_ERRORS`), sayfa yüklenirken
olanları da: bir betikteki yanlış, olmayan bir dosya, güvenlik politikasının durdurduğu şey.
"no error in the page" adımı onları yazar. Son adım, tema menüsünden öteki görünümü seçer: sayfa yeniden yüklenir ve
betik yeni sayfada sürer (`WindowCheck.runInNewLook`). Betik derlenirken programın içine konur: onda bir değişiklik
uygulamayı yeniden derletir.

### Kendi adımınız

`checks/window-check.js` dosyasının başındaki "A CHECK OF YOUR OWN" notu nasıl olduğunu söyler: bir adım sayfanın
göstereceğini bekler (`await WindowCheck.until(isReady, text)`) ve gördüğünü söyler
(`WindowCheck.expect(isTrue, text)`). Ör: şablon tuşları denetlemez. `WindowCheck.run` içinde,
"no error in the page" adımından önce:

```js
    // KENDİ DENETİMİNİZ: Cmd / Ctrl + Up, Up düğmesi gibi üstteki klasörü açar
    await WindowCheck.open(folderPath);
    const parentPath = currentFolder.parent;
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", ctrlKey: true }));
    await WindowCheck.until(function () { return WindowCheck.isShown(parentPath); }, "the folder above (Ctrl + Up)");
    WindowCheck.expect(WindowCheck.isShown(parentPath), "Ctrl + Up opens the folder above: " + currentFolder.path);
```

```text
PASS Ctrl + Up opens the folder above: /var/folders/0l/759ndtbs0zb5ckr3rqz8d4yw0000gn/T
```

- `WindowCheck.open(path)` bir klasörü açar ve sayfa onu gösterene kadar bekler; `folderPath` denetimin klasörüdür.
- `until` her 50 ms'de bir bakar, en çok 10 saniye. Hiç gelmeyen şey bir `FAIL` satırıdır ve denetim sürer.
- Adım sondan öncedir; böylece onda olan bir sayfa hatasını "no error in the page" söyler. Adım hiçbir zaman sistemin
  bir diyaloğunu açmaz: diyalog bir insanı beklerdi.

Adım başarısız olduğunda (burada sayfanın kullanmadığı `ArrowDown` tuşuyla) satırlar nerede olduğunu söyler:

```text
FAIL waited 10 s for: the folder above (Ctrl + Up)
FAIL Ctrl + Up opens the folder above: /var/folders/0l/759ndtbs0zb5ckr3rqz8d4yw0000gn/T/tauri-starter-check-22930
...
WINDOW CHECK: 2 FAILED
```

## Biçim ve lint'ler

`cargo fmt --check`, `cargo fmt`'nin neyi değiştireceğini yazar (`-` ile başlayan satır sizinki, `+` ile başlayan
onunki) ve 1 ile çıkar; `cargo fmt` değişikliği yazar. Kısaltılmış hâli:

```text
Diff in .../src-tauri/src/files.rs:81:
-    let total   =   entries.len();
+    let total = entries.len();
```

`cargo clippy --all-targets --features window-check` testleri de (`--all-targets`) ve pencere denetimini de
(`--features window-check`) okur. Sonuna `-- -D warnings` eklenince bir uyarı da başarısızlık sayılır: `AGENTS.md`
bunu bir yardımcıdan ister; iş akışı (workflow) uyarıları yazar ve yalnızca bir hatada durur.

## Çalışan uygulamanın içine bakmak

- **Pencerenin inceleme aracı (inspector).** Tauri'nin belgeleri şöyle der: geliştirme sırasında pencerede sağ
  tıklayıp "Inspect Element"i seçin ya da macOS'ta Cmd + Option + I, Windows ve Linux'ta Ctrl + Shift + I'ya basın.
  Hata ayıklama derlemelerinde (debug build, `cargo tauri dev`) vardır, `cargo tauri build`'in yaptığı uygulamada
  yoktur: https://tauri.app/develop/debug/
- **Sayfanın `console.log`'u** terminale değil, inceleme aracının konsoluna gider.
- **Rust'ın `println!` ve `eprintln!`'i** `cargo tauri dev`'in ve pencere denetiminin terminaline gider. Ör:
  `list_folder`'ın ilk satırı olarak `println!("list_folder: {path:?}, show_hidden: {show_hidden}");` şunu yazar:

  ```text
  list_folder: "", show_hidden: false
  list_folder: "/var/folders/.../T/tauri-starter-check-29668", show_hidden: false
  ```

  `{path:?}` metni tırnaklarıyla yazar; böylece ev klasörünün boş yolu görünür. Derlenmiş bir uygulama terminalsiz
  açılır, bu yüzden bu satırlar orada görünmez.
- **Sayfa bir tarayıcıda** (bir web sunucusu üzerinden, Ör: Live Server): `ui/backend.js`'in örnek cevapları ve
  tarayıcının geliştirici araçları. Görünümün yapıldığı yer; Rust tarafının testi değil.

## tests.yml iş akışı

`.github/workflows/tests.yml`, `main`'e yapılan her push'ta, her pull request'te ve deponun Actions sayfasındaki
"Run workflow" ile çalışır. Linux, macOS ve Windows'ta (`ubuntu-latest`, `macos-latest`, `windows-latest`
çalıştırıcıları (runner)) `cargo fmt --check`, `cargo clippy --all-targets --features window-check`, `cargo test` ve
pencere denetimini çalıştırır.

- Linux'ta Tauri'nin gerektirdiği paketleri ve `xvfb`'yi kurar: ekranı olmayan bir bilgisayarda pencere için bir ekran.
- Yalnızca metinleri (`docs/`, `handbook/`, Markdown dosyaları) değiştiren bir push onu çalıştırmaz. Bir dalın
  (branch) yeni bir push'u eskisinin çalışmasını durdurur. Derlenmiş crate'ler çalışmalar arasında saklanır.
- README'nin başındaki rozet (badge) son sonucu gösterir. Kendi deponuzda, iki adresine kullanıcı adınızı ve deponuzun
  adını yazın: `https://github.com/<you>/<your-app>/actions/workflows/tests.yml/badge.svg`.

## Bir yapay zekâ yardımcısıyla

Projenin kökündeki `AGENTS.md`, uygulamayı değiştiren bir yapay zekâ yardımcısı (Claude Code, Codex, Cursor,
Copilot...) için yazıldı: doğrunun nerede olduğu, dosyalar, üç yol, bir basic.js sayfasının kuralları, kaçınılacak
yanlışlar ve yardımcının "bitti" demeden önce çalıştıracağı denetimler.

- Claude Code onu `CLAUDE.md` üzerinden okur; o tek satırlık bir dosyadır: `@AGENTS.md`. Öbür araçların çoğu
  `AGENTS.md`'yi kendisi okur. Dosyalarınızı okuyamayan bir yardımcı (bir sohbet) aynı kuralları sitede okuyabilir:
  https://bug7a.github.io/ozdenui-tauri-template/llms.txt
- **Yolu söyleyerek isteyin.** "Bir metin dosyasının ilk satırlarını veren bir komut", "bir kopyalamanın nasıl
  gittiğini sayfaya söyleyen bir olay", "bir dosyayı kendi uygulamasıyla açmak için opener eklentisi". Sayfanın ne
  göstereceğini ve nerede (üst çubuk, durum çubuğu) söyleyin; komutun testini ve pencere denetiminin bir adımını da
  isteyin.
- **"Bitti"den önce denetimleri isteyin:** `cargo fmt --check`, `cargo clippy --all-targets --features window-check`,
  `cargo test` ve `cargo run --features window-check`, hepsi geçerek. Pencere denetimi gerçek pencereyi birkaç
  saniyeliğine açar ve kapatır; `cargo tauri dev` bir insan kapatana kadar açık kalır, bu yüzden bir denetim değildir.
- **Bir değişikliği tutmadan önce şunlara kendiniz bakın:** `src-tauri/capabilities/default.json` içinde yeni bir
  satır (sayfanın artık ne yapabildiği), `src-tauri/tauri.conf.json` içindeki `csp`'nin her değişikliği
  ([8. Güvenlik](08-security.md)), `src-tauri/Cargo.toml` içinde yeni bir crate, `ui/backend.js` dışında bir
  `window.__TAURI__` çağrısı ve Rust'tan gelen bir adın `plainText` yerine `text` ile yazılması. Sonra uygulamayı
  `cargo tauri dev` ile kendiniz kullanın.
- Uygulamanız büyüdükçe `AGENTS.md`'yi doğru tutun: yeni bir yol ya da kendinize ait bir kural oraya yazılır.

## Sonraki

[10. Derleme ve yayınlama](10-building-and-releasing.md): uygulama ve kurulum dosyaları (installer), ve her sistem
için GitHub'da bir yayın (release).
