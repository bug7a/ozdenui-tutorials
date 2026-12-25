# 5. Olaylar ve durum

*English: [5. Events and state](../05-events-and-state.md)*

Bir komut bir kez cevap verir. Bir olay (event) sonra gelen içindir: uzun bir işin adımları, ya da kendiliğinden olan
bir şey. Bu bölüm şablonun olaylarını, "Sizes"ı, ve komutlarının paylaştığı durumu (state) okur; sonra açık klasörün
izlenmesini ekler: Finder'da ya da Explorer'da eklenen bir dosya listede kendiliğinden görünür.

## Bir cevap yetmediğinde

Uzun bir iş: `/usr` üzerinde "Sizes" (68.000 dosya) 1,7 s sürdü ve sayfa bu sırada gidişini 17 kez gösterdi (release
derlemesi, Apple M1, 8 GB, 2026-11-04). Kendiliğinden olan bir şey: açık klasörde bir dosya belirir, kimse
istememiştir. Rust bir olayı istediği kadar gönderir; sayfa onu dinler:

```text
sayfa (ui/sizes.js)                               Rust (src-tauri/src/sizes.rs)
invoke("measure_folder", { path, job })   -->     bir iş parçacığı başlatır, hemen cevap verir (null)
listen("measure-progress", ...)           <--     app.emit("measure-progress", { job, files, bytes })   çok kez
listen("measure-folder", ...)             <--     app.emit("measure-folder", { job, path, files, bytes, skipped })
listen("measure-done", ...)               <--     app.emit("measure-done", { job, files, bytes, skipped, millis,
                                                                        stopped, error })
```

## Rust gönderir: app.emit

```rust
use tauri::{AppHandle, Emitter, State};

let _ = app.emit("measure-folder", folder_size); // folder_size: bir FolderSize, sizes.rs'in bir struct'ı
```

- `emit`, `Emitter` trait'inin bir fonksiyonudur: bir trait bir türe yeni fonksiyonlar verir, bunlar da yalnız trait'in
  `use` ile getirildiği yerde vardır. O olmadan derleyici
  ``no method named `emit` found for reference `&AppHandle` `` der, altında da
  ``trait `Emitter` which provides `emit` is implemented but not in scope``.
- Yük (payload), `#[derive(Clone, Serialize)]` olan bir struct'tır: `Serialize` onu JSON olarak gönderir, `Clone`'u
  `emit` ister (o olmadan: ``the trait bound `FolderSize: Clone` is not satisfied``). İki kelimelik bir ad
  `#[serde(rename_all = "camelCase")]` ister ([4. Komutlar](04-commands.md)). `let _ =`, `emit`'in cevabını atar.
- Bir ad yalnız harf, rakam, `-`, `/`, `:` ve `_` içerir. Başka bir işaret sayfada bir hatadır: ``invalid args
  `event` for command `listen`: Event name must include only alphanumeric characters, `-`, `/`, `:` and `_`.``

## Sayfa dinler

`ui/backend.js`'in `Backend.listen(eventName, handler)` fonksiyonu uygulamada
`window.__TAURI__.event.listen(eventName, ...)` çağırır; tarayıcıda ise handler'ı
`Backend.emitSample(eventName, payload)` için saklar.

- `listen`'in aldığı olayda `event` (adı), `id` ve `payload` vardır; `Backend.listen`'in handler'ı payload'u alır.
  Bir kez, sayfa açılırken dinleyin (`Sizes.listen()`): her `listen` bir handler daha ekler.
- **Sayfa dinlemeden önce gönderilen bir olay kaybolur** (denendi: 1 olaydan 0'ı ulaştı). Şablonun önce dinlemesinin
  nedeni budur.
- `Backend.listen` sayfanın bütün ömrü boyunca dinler. `listen`'in kendisi, dinlemeyi durduran bir fonksiyonun
  promise'ini verir (denendi: durdurulan bir handler hiçbir şey almadı):
  `const stopListening = await window.__TAURI__.event.listen(name, fn);`, sonra `stopListening();`. `once` yalnız
  ilk olayı alır (denendi: 2 olaydan 1'i).

## "Sizes", adım adım

**1. Sayfa işe bir numara verir** ve onu başlatır (`ui/sizes.js` içinde `Sizes.start()`): `Sizes.lastJob++`,
`Sizes.job = Sizes.lastJob`, sonra `Backend.measureFolder(currentFolder.path, Sizes.job)`.

**2. Komut bir iş parçacığı başlatır ve cevap verir** (`src-tauri/src/sizes.rs`):

```rust
#[tauri::command]
pub fn measure_folder(app: AppHandle, measure: State<Measure>, path: String, job: u32) {
    let stop = Arc::new(AtomicBool::new(false));
    let old_stop = measure.stop_flag.lock().unwrap().replace(stop.clone());
    if let Some(old_stop) = old_stop {
        old_stop.store(true, Ordering::SeqCst);
    }
    std::thread::spawn(move || run_job(&app, job, &PathBuf::from(path), &stop));
}
```

- `AtomicBool`, iki iş parçacığının aynı anda okuyup yazabildiği bir `true` / `false`'tur. `Arc` tek bir değeri iş
  parçacıkları arasında paylaştırır: `stop.clone()` aynı bayrağa bir tutamak daha verir. Önceki işin bayrağı
  kaldırılır: bir anda tek iş.
- `std::thread::spawn(move || ...)` fonksiyonu kendi iş parçacığında (thread) çalıştırır; `move` ona `app`, `path` ve
  `stop`'u verir. Komut hemen biter, bu yüzden düz bir komuttur ([4. Komutlar](04-commands.md)).

**3. İş parçacığı olaylar gönderir.** `run_job` içerideki her klasörü ölçer, her birinden sonra `measure-folder`'ı,
sonunda `measure-done`'ı gönderir. `measure-progress` en çok her `PROGRESS_INTERVAL`'da (100 ms) bir gelir: yoksa bir
milyon dosyalı bir klasör bir milyon olay gönderirdi.

**4. Sayfa kendi işi olmayanı atar:** `ui/sizes.js`'in her handler'ı `if (folderSize.job != Sizes.job) return;`
ile başlar. NEDEN numarayı Rust değil sayfa verir: küçük bir klasörün bir olayı `measure_folder`'ın cevabından önce
gelebilir, bu yüzden sayfa numarayı sormadan önce bilmelidir.

**5. Durdurmak.** `stop_measure` bayrağı kaldırır; iş parçacığı onu bir sonraki klasörde görür ve
`stopped: true` ile `measure-done` gönderir.

**6. Ters giden söylenir.** Rust'ın okuyamadığı bir klasör `skipped` içinde sayılır: satırı `–` gösterir, içinde böyle
bir klasör olan klasör `≥ 48 MB` gösterir, durum çubuğu da kaç tane olduğunu söyler. Açık klasörün kendisi okunamazsa
`measure-done` bir `error` getirir. NEDEN ikisi de: onlar olmadan okunmamış bir klasör boş bir klasör gibi görünür.
Başarısız olan bir komut ise iş parçacığı başlatmaz, yani hiç olay gelmez: işi sayfada `Sizes.start()`'ın `.catch`'i
bitirir.

## Durum: .manage() ve State<T>

```rust
#[derive(Default)]
pub struct Measure {
    stop_flag: Mutex<Option<Arc<AtomicBool>>>, // the stop flag of the running job
}
```

- `main.rs` içindeki `.manage(sizes::Measure::default())`, uygulamanın ömrü boyunca Tauri'ye bu türden bir değer
  verir (`#[derive(Default)]`, `default()`'u yapar: her alan boş). Bir komut onu `measure: State<Measure>` olarak
  alır; yalnızca `AppHandle`'ı olan bir yer (bir iş parçacığı) onu `app.state::<Measure>()` ile alır (ve
  `use tauri::Manager` ile).
- İki komut iki iş parçacığında aynı anda çalışabilir. Bir `Mutex` değeri bir anda yalnız birinin tutmasını sağlar:
  `lock()` sırasını bekler ve değeri verir; değer satırın (ya da bloğun) sonunda bırakılır. `.unwrap()` uygulamayı
  yalnızca bir iş parçacığı kilidi tutarken durduysa durdurur.
- NEDEN global bir değer değil de durum: Rust değişen bir globale ancak dikkatle izin verir. Bir durum `main.rs` içinde
  bir kez yapılır, bir türü vardır ve yalnız onu adıyla isteyen komutlara ulaşır.
- Durumu `.manage()`'e verilmemiş bir komut derlenir, sayfa onu çağırınca başarısız olur (denendi):
  ``state not managed for field `watch` on command `watch_folder`. You must call `.manage()` before using this command``

## Açık klasörün izlenmesi

Rust açık klasöre saniyede bir bakar. Listesi değiştiyse (bir girdi eklendi, silindi ya da adı değişti: o zaman
klasörün zamanı değişir) `folder-changed` gönderir, sayfa da klasörü yeniden okur.

**1. Komut ve iş parçacığı:** yeni bir dosya, `src-tauri/src/` içinde `watch.rs` (öbür dosyaların başlığıyla):

```rust
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{Duration, SystemTime};
use tauri::{AppHandle, Emitter, Manager, State};

// NEDEN: klasöre saniyede bir bakmak bir şeye mal olmaz, bir kişi de yeni liste için daha uzun beklemez
const WATCH_INTERVAL: Duration = Duration::from_secs(1);

/// Çalışan izlemenin numarası (0: yok): Tauri tutar (main.rs içinde .manage())
#[derive(Default)]
pub struct Watch {
    job: Mutex<u32>,
}

#[derive(Clone, Serialize)]
struct FolderChanged {
    job: u32,
    path: String,
}

/// Sayfa başka bir klasörü izleyene kadar bir klasörü izler. Hemen cevap verir: klasöre bir iş parçacığı bakar.
#[tauri::command]
pub fn watch_folder(app: AppHandle, watch: State<Watch>, path: String, job: u32) {
    *watch.job.lock().unwrap() = job;
    std::thread::spawn(move || watch_until_replaced(&app, &PathBuf::from(path), job));
}

fn watch_until_replaced(app: &AppHandle, folder: &Path, job: u32) {
    let mut last_change = changed_at(folder);
    loop {
        std::thread::sleep(WATCH_INTERVAL);
        if !is_current(app, job) {
            return;
        }
        let change = changed_at(folder);
        if change == last_change {
            continue;
        }
        last_change = change;
        let changed = FolderChanged {
            job,
            path: folder.display().to_string(),
        };
        let _ = app.emit("folder-changed", changed);
    }
}

// NEDEN app.state(): iş parçacığının State argümanı yoktur; AppHandle aynı durumu verir
fn is_current(app: &AppHandle, job: u32) -> bool {
    let watch = app.state::<Watch>();
    let current_job = *watch.job.lock().unwrap();
    current_job == job
}

/// Bir klasörün listesinin son değiştiği zaman (bir girdi eklendi, silindi ya da adı değişti). None: okunamıyor.
pub fn changed_at(folder: &Path) -> Option<SystemTime> {
    fs::metadata(folder)
        .and_then(|metadata| metadata.modified())
        .ok()
}
```

- `*watch.job.lock().unwrap() = job;` kilidin verdiği değerin içine yazar (`*` "değerin kendisi" demektir).
- `loop`, `return`'e kadar döner; `continue` bir sonraki tura geçer. Eski bir izlemenin iş parçacığı bir sonraki
  bakışında biter.
- `changed_at` için bir test, 4. bölümdeki gibi: geçici klasörde bir klasör, içine yeni bir dosyadan önce ve sonra
  `changed_at` (aralarında 50 ms bekleyin), ikisinin `assert_ne!`'i.
- macOS'te denendi: yeni bir dosya, bir ad değişikliği, bir silme ve yeni bir klasör klasörün zamanını değiştirir;
  yeniden yazılan bir dosya ya da içerideki bir klasördeki bir dosya değiştirmez. Silinmiş bir klasör `None` verir:
  bir olay, sayfa da hatasını gösterir. Sistem değişiklikleri kendisi de bildirebilir (`notify` crate'i bunu yapar);
  saniyede bir bakmak crate istemez.

**2. Uygulamaya.** `src-tauri/src/main.rs` içinde: `mod watch;`, `sizes.rs`'in `.manage(...)` satırının altına
`.manage(watch::Watch::default())`, ve `generate_handler!` listesinin sonuna `watch::watch_folder`.

**3. Çağrı**, `ui/backend.js` içinde (handler'ı bir tarayıcıda denemek için konsola şunu yazın:
`Backend.emitSample("folder-changed", { job: watchJob, path: currentFolder.path })`):

```js
// Rust klasörü izler ve içine bir girdi eklenince, bir girdi silinince ya da adı değişince "folder-changed"
// { job, path } gönderir. Yalnız son klasör izlenir. Tarayıcıda örnek klasörler değişmez: olay gelmez.
Backend.watchFolder = function (path, job) {
    if (!Backend.isInApp()) return Promise.resolve(null);
    return window.__TAURI__.core.invoke("watch_folder", { path: path, job: job });
};
```

**4. Sayfa** (`ui/app.js`): `let showHidden = false;` yanına bir numara, `start()` içinde `Sizes.listen();` yanına
dinleyici, `showFolder()`'ın `if (isNewFolder)` bloğuna iki satır, ve handler:

```js
let watchJob = 0; // Rust'ın izlediği son klasörün numarası

    Backend.listen("folder-changed", onFolderChanged);

        watchJob++;
        Backend.watchFolder(folder.path, watchJob);

// Rust: açık klasöre bir girdi eklendi, bir girdi silindi ya da adı değişti. Klasör yeniden okunur.
const onFolderChanged = function (changed) {
    if (changed.job != watchJob) return;
    openFolder(currentFolder.path);
};
```

`cargo tauri dev` ile çalıştırın, bir klasör açın ve Finder'da (ya da Explorer'da) ona bir dosya ekleyin: satır
yaklaşık bir saniye sonra oradadır (macOS'te denendi: 0,7 ile 1,6 s). Pencere denetimi bir dosya ekleyemez (sayfanın
bunun için bir komutu yoktur): kanıt, `changed_at`'in testi ve bu denemedir.

## Sayfadan Rust'a bir olay

Sayfa da bir olay gönderebilir (`ui/backend.js`), Rust da onu builder'ın hazır duran `.setup()`'ı içinde, pencereyi
açan satırdan önce dinler (`src-tauri/src/main.rs`; dosyanın başında `use tauri::Listener;` ile):

```js
// Sayfadan Rust'a bir olay (main.rs içinde app.listen()). Tarayıcıda kimse dinlemez.
Backend.emit = function (eventName, payload) {
    if (!Backend.isInApp()) return Promise.resolve();
    return window.__TAURI__.event.emit(eventName, payload);
};
```

```rust
        .setup(|app| {
            // Sayfanın bir olayı (ui/backend.js içinde Backend.emit). Payload'u tırnaklarıyla bir JSON metnidir.
            app.listen("folder-opened", |event| {
                println!("the page opened {}", event.payload());
            });
            theme::open_main_window(app.handle())?;
            Ok(())
        })
```

- `if (isNewFolder)` bloğunda `Backend.emit("folder-opened", folder.path)` ile terminal her klasör için
  `the page opened "/Users/me"` yazar (denendi); bir nesne `{"count":2,"path":"/x"}` olarak gelir. Pencere denetimi
  de böyle konuşur: sayfa `check-done` gönderir, `src/check.rs` dinler.
- Payload'dan Rust değerleri: `serde_json::from_str`. Şablonda `serde_json` yalnız pencere denetimi içindir;
  uygulamada kullanmak için `Cargo.toml` içine `serde_json = "1"` ve `window-check = []` yazın (cargo, isteğe bağlı
  (optional) olmayan bir crate için `dep:serde_json`'ı kabul etmez).
- `.setup()` uygulama açılırken bir kez çalışır: bütün uygulamanın gerektirdiği şeylerin yeri (bir dinleyici, bir
  menü). `Ok(())` onun cevabıdır: her şey yolunda. Kendi başına bir eklenti olan pencere denetiminde de çalışır
  (denendi). Builder yalnız birini tutar: ikinci bir `.setup()` birincinin yerine geçer ve pencere hiç açılmaz
  (`cargo test` bunu bulur).
- Sayfa bir cevap ya da türü belli bir argüman istiyorsa bir komut daha iyidir; yalnız bir şey bildiriyorsa bir olay.

## Olaylar ve birden çok pencere

`app.emit` her pencereye gider; `app.emit_to("main", "name", payload)` o etiketi (label) taşıyan pencereye. Sayfada
`window.__TAURI__.event.listen` her pencerenin olaylarını duyar (denendi: bir `emit_to("main", ...)`'yu ve hiçbir
pencerenin taşımadığı bir etikete gönderileni aldı); `window.__TAURI__.webviewWindow.getCurrentWebviewWindow().listen`
yalnız kendi penceresinin olaylarını duyar (denendi: yalnız `"main"`'e gönderileni). Birden çok pencere:
[7. Pencere ve uygulama](07-the-window-and-the-app.md).

## Sık yapılan hatalar

- **Yazım hatalı bir ad:** iki tarafta da hata yoktur; sayfa hiç gelmeyecek bir olayı bekler. Adı kopyalayın.
- **Rust gönderdikten sonra dinlemek:** olay kaybolur. `start()` içinde, ilk komuttan önce dinleyin.
- **Eski bir işin olayı:** başka bir klasörün satırlarına düşer. Her işe bir numara verin ve onu denetleyin.
- **İki kez `listen`:** handler iki kez çalışır ([11. Sorun giderme](11-troubleshooting.md)).

## Sonraki

[6. Eklentiler](06-plugins.md): Rust yazmadan Tauri'nin bir özelliği, izni, ve uygulamanın ayarlarını tutan ikinci bir
eklenti.
