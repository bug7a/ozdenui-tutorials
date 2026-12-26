# Tauri Starter — El Kitabı

Tauri Starter'dan kendi masaüstü uygulamanızı adım adım yapın. Uygulamanın penceresi, basic.js ile düz
JavaScript'te yazılmış bir sayfadır; sayfanın yapamadığı işler Rust ile yazılır; Tauri 2 ikisini
birleştirir. El kitabı şablonla (template) olduğu gibi başlar (küçük bir dosya gezgini), onu bölüm bölüm
değiştirir ve uygulamanızın GitHub'daki kurulum dosyalarıyla (installer) biter. Biraz JavaScript bilen, Rust
yazmamış ve Tauri kullanmamış kişiler için yazıldı.

*English: [Tauri Starter — The Handbook](../README.md)*

Rust'ta bir komut (command) (`src-tauri/src/main.rs`; adı aynı dosyada `tauri::generate_handler![...]` içine de
yazılır):

```rust
#[tauri::command]
fn greet(name: String) -> String {
    format!("Hello, {name}! This answer comes from Rust.")
}
```

Sayfa onu `ui/backend.js` içinden çağırır ve cevabı gösterir (Ör: `ui/app.js` dosyasının `start()`
fonksiyonunda):

```js
Backend.greet = function (name) {
    if (!Backend.isInApp()) return Promise.resolve("Hello, " + name + "! (a sample answer)");
    return window.__TAURI__.core.invoke("greet", { name: name });
};

Backend.greet("Ada").then(function (text) {
    Toast.info(text);
});
```

## Bölümler

| | Bölüm | Öğrendikleriniz |
|---|---|---|
| 1 | [Başlarken](01-getting-started.md) | Rust, Tauri CLI, kendi kopyanız, iki tarafta ilk değişiklik |
| 2 | [Proje](02-the-project.md) | her dosya, uygulama nasıl açılır, ayarlar, projeyi kendinize göre yapmak |
| 3 | [Sayfa](03-the-page.md) | penceredeki basic.js, bileşenler, kendi düğmeniz ve mesajınız |
| 4 | [Komutlar](04-commands.md) | sayfa sorar, Rust cevap verir: `invoke`, yeni bir komut ve testi |
| 5 | [Olaylar ve durum](05-events-and-state.md) | Rust uzun bir işin gidişini bildirir; Tauri'nin tuttuğu durum |
| 6 | [Eklentiler](06-plugins.md) | Rust yazmadan Tauri'nin bir özelliği; izinler |
| 7 | [Pencere ve uygulama](07-the-window-and-the-app.md) | sayfadan pencere, başka pencereler, bir menü |
| 8 | [Güvenlik](08-security.md) | güvenlik politikası, yetenek dosyası, kendini koruyan komutlar |
| 9 | [Testler ve denetimler](09-tests-and-checks.md) | `cargo test`, pencere denetimi, bir yapay zekâ yardımcısı |
| 10 | [Derleme ve yayınlama](10-building-and-releasing.md) | `cargo tauri build`, sürüm, yayın, imzalama |
| 11 | [Sorun giderme](11-troubleshooting.md) | ne görürsünüz, neden, ne yaparsınız |

1'den 6'ya kadar sırayla okuyun: fikrin tamamı onlardadır (proje, sayfa ve sayfa ile Rust'ın birlikte
çalıştığı üç yol). 7'den 11'e kadarını gerektiğinde açın.

## Nasıl okunur

- Bir komut satırı, bölüm `src-tauri/` demedikçe projenin kök klasöründe (`ui/` ve `src-tauri/` klasörlerinin
  bulunduğu klasör) çalıştırılır.
- Her örnek eksiksizdir ve şablonun olduğu hâliyle denendi (Tauri Starter v0.1.0, Tauri 2). Şablonun bir
  dosyasını değiştiren örnek, dosyayı ve yeri söyler.
- Ölçülen sayıların yanında tarihleri ve ölçüldükleri bilgisayar yazar.
- `Ör:` bir örnek verir. `kod` biçimindeki bir ad; kodun, bir dosyanın ya da bir komut satırının adıdır.
- Bir bölümün gösterdiği Rust, ilk görüldüğü yerde ve yalnız o bölümün gerektirdiği kadar anlatılır.
- Sayfanın nesnelerini (`Box`, `Label`, gruplar, olaylar) basic.js'in el kitabı öğretir:
  https://bug7a.github.io/basic.js-handbook/. Şablonun kullandıkları 3. bölümdedir.

## Bir dakikada

**1. Sayfa sorar, Rust cevap verir** (bir komut: 4. bölüm). Rust, `src-tauri/src/files.rs` içinde:

```rust
#[tauri::command(async)]
pub fn list_folder(
    app: tauri::AppHandle,
    path: String,
    show_hidden: bool,
) -> Result<Folder, String> {
    // klasörü okur: Ok(bir Folder) ya da Err(bir metin)
}
```

Sayfa, `ui/backend.js` içinde (Rust'taki `show_hidden`, JavaScript'te `showHidden` olur; Rust'ın bir `Err`'i
promise'in hatasıdır):

```js
Backend.listFolder = function (path, showHidden) {
    if (!Backend.isInApp()) return Backend.listSampleFolder(path, showHidden);
    return window.__TAURI__.core.invoke("list_folder", { path: path, showHidden: showHidden });
};
```

**2. Rust bir işin gidişini sayfaya bildirir** (olaylar (events): 5. bölüm). Rust'ın bir iş parçacığı
(thread), `src-tauri/src/sizes.rs` içinde gönderir:

```rust
let _ = app.emit("measure-folder", folder_size);
```

Sayfa, açılırken bir kez dinler (`ui/sizes.js`):

```js
Backend.listen("measure-folder", Sizes.showFolderSize);
```

**3. Tauri'nin bir eklentisi (plugin)** (6. bölüm). `cargo tauri add dialog` sistemin klasör penceresini ekledi;
sayfa onu kendine ait hiç Rust olmadan çağırır (`ui/backend.js`):

```js
Backend.chooseFolder = function (startPath) {
    if (!Backend.isInApp()) return Promise.resolve(Backend.SAMPLE_CHOSEN_FOLDER);
    return window.__TAURI__.dialog.open({ directory: true, defaultPath: startPath });
};
```

`window.__TAURI__`, `src-tauri/tauri.conf.json` içindeki `"withGlobalTauri": true` sayesinde vardır: sayfanın
`import` edeceği bir npm paketi yoktur. Onu sayfada yalnız `ui/backend.js` kullanır.

## Öteki belgeler

- Şablonun `README.md` dosyası: kısa hâli (gerekenler, çalıştırma, derleme, dosyalar, testler).
- `AGENTS.md`: uygulamayı değiştiren bir yapay zekâ yardımcısının kuralları (9. bölüm). Dosyaları okuyamayan
  bir yardımcı aynı metni sitede okur: https://bug7a.github.io/ozdenui-tauri-template/llms.txt
- Şablonun sitesi: https://bug7a.github.io/ozdenui-tauri-template/ ve bu el kitabının web sayfası:
  https://bug7a.github.io/ozdenui-tauri-template/handbook/index.htm
- Tauri: https://tauri.app/ (gerekenler: https://tauri.app/start/prerequisites/, eklentileri:
  https://tauri.app/plugin/, güvenlik: https://tauri.app/security/, bir uygulamayı dağıtmak:
  https://tauri.app/distribute/). Tauri Starter bir topluluk şablonudur: Tauri'nin resmî bir projesi değildir.
- basic.js: https://bug7a.github.io/basic.js/ ve el kitabı https://bug7a.github.io/basic.js-handbook/. Bileşenler:
  https://bug7a.github.io/js-components/ (kaynakları: https://github.com/bug7a/js-components, `comp/` klasörü).
