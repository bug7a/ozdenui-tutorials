# 10. Derleme ve yayınlama

*English: [10. Building and releasing](../10-building-and-releasing.md)*

Projenizden başka insanların kurduğu bir dosyaya: derleme (build), sürüm (version), her sistemin kurulum dosyaları
(installer), GitHub'da bir yayın (release) ve uygulama ilk açıldığında bir kullanıcının ne gördüğü.

## cargo tauri build

Projenin kök klasöründe:

```sh
cargo tauri build
```

Uygulamayı sürüm kipinde (release mode) derler ve üzerinde çalıştığı sistemin kurulum dosyalarını yapar:

| Sistem (2026-11-20) | Süre | Uygulama | Kurulum dosyaları |
|---|---|---|---|
| macOS (Apple Silicon) | 2 dk 7 sn | `Tauri Starter.app` 3,6 MB | `Tauri Starter_0.1.0_aarch64.dmg` 1,7 MB |
| Windows 11 (x64) | 2 dk 14 sn | `tauri-starter.exe` 3,6 MB | `..._x64-setup.exe` 1,4 MB, `..._x64_en-US.msi` 1,9 MB |
| Linux | | | bir `.deb`, bir `.rpm` ve bir `.AppImage` (iş akışı yapar, aşağıda) |

Windows kurulum dosyalarının adları da `Tauri Starter_0.1.0` ile başlar (`Tauri Starter_0.1.0_x64-setup.exe`).

- Dosyalar `src-tauri/target/release/bundle/` içindedir: macOS'ta `macos/` (uygulama) ve `dmg/` içinde, Windows'ta
  `nsis\` (`-setup.exe`) ve `msi\` içinde.
- macOS'un süresi temiz bir derlemedir; küçük bir değişiklikten sonraki derleme daha kısa sürer, çünkü değişmeyen
  crate'ler saklanır.
- Windows aynı uygulamanın iki kurulum dosyasını alır: `-setup.exe` (NSIS ile yapılır) ve `.msi`. Birini ya da ikisini
  birden verin.

### Sürüm derlemesi neden daha uzun sürer

`cargo tauri dev` bir hata ayıklama derlemesi (debug build) yapar: derlemesi hızlı, çalışması daha büyük ve daha
yavaş. `cargo tauri build` ise `src-tauri/Cargo.toml` içindeki `[profile.release]` ayarlarıyla bir sürüm derlemesi
(release build) yapar; ayarlar Tauri'nin "App Size" rehberinden alındı:

```toml
[profile.release]
codegen-units = 1
lto = true
opt-level = "s"
panic = "abort"
strip = true
```

- `codegen-units = 1` ve `lto = true`: derleyici programa ve crate'lerine tek bir parça olarak bakar ve hiçbir şeyin
  çağırmadığı kodu dışarıda bırakır. Daha çok zaman alır, program daha küçük olur.
- `opt-level = "s"`: kod, olabildiğince hızlı olmaktan çok küçük olacak biçimde yapılır.
- `panic = "abort"`: bir panic (Rust'ın, devam edemeyeceği bir hatada durması) uygulamayı hemen bitirir.
- `strip = true`: yalnızca bir hata ayıklayıcının (debugger) gerektirdiği adlar programdan çıkarılır.

### Sayfa uygulamanın içindedir

`ui/` klasörünün sayfası derlenirken programın içine konur. Derlenmiş `Tauri Starter.app` dört dosya taşır: bilgisi
(`Info.plist`), program, simge ve imza; içinde bir `ui/` klasörü yoktur. `ui/` içindeki bir değişiklik yeni bir
derleme ister; `cargo tauri dev` altında pencere kendiliğinden yeniden yüklenir.

## Sürüm

Uygulamanın sürümü tek bir yerde yazılıdır: `src-tauri/Cargo.toml` içinde `version = "0.1.0"`. `tauri.conf.json`
içinde bir `version` alanı yoktur, bu yüzden Tauri bunu alır. Sürüm şuralara gider:

- uygulamaya: derlenmiş `Info.plist` `0.1.0` der;
- kurulum dosyalarının adlarına (`Tauri Starter_0.1.0_aarch64.dmg`);
- `src-tauri/Cargo.lock`'a: Cargo yeni sürümü sonraki derlemede ya da `cargo test`'te oraya yazar. İki dosyayı birlikte
  commit edin;
- GitHub'daki bir yayının etiketine (tag): `v0.1.0` (aşağıda).

## Paketin (bundle) ayarları

`src-tauri/tauri.conf.json` dosyasının `bundle` bölümü, başında `productName` ve `identifier` ile:

| Alan | Şablonda | Ne olduğu |
|---|---|---|
| `productName` | `"Tauri Starter"` | uygulamanın ve dosyalarının adı |
| `identifier` | `"io.github.bug7a.tauri-starter"` | sistemin uygulamayı tanıdığı ad: sizin bir alan adınızın tersi |
| `active` | `true` | `cargo tauri build` kurulum dosyalarını yapar (`false` ile yalnızca programı) |
| `targets` | `"all"` | sistemin her kurulum dosyası |
| `publisher`, `copyright`, `license` | yazar, `"Apache-2.0"` | uygulamayı kimin yaptığı ve lisansı |
| `homepage`, `category`, `shortDescription` | site, `"Utility"`, bir cümle | kurulum dosyalarının uygulamayı anlatışı |
| `macOS.signingIdentity` | `"-"` | uygulamanın macOS'taki imzası (aşağıda) |
| `icon` | `icons/` içinden beş dosya | simge: onları `examples/make-icons.rs` yapar ([2. Proje](02-the-project.md)) |

- Bir Mac'te ad, sürüm, kimlik (identifier), `copyright` ve `category` derlenmiş uygulamanın `Info.plist`'indedir.
- `identifier`'ı bir sürümden öbürüne aynı tutun: sistem uygulamayı onunla tanır ve uygulamanın klasörleri onun adını
  taşır ([7. Pencere ve uygulama](07-the-window-and-the-app.md)).
- `cargo tauri build --bundles <kinds>` kurulum dosyalarının yalnızca bazılarını yapar; `cargo tauri build --help`
  sisteminizin türlerini `--bundles` altında sayar (bir Mac'te: `ios, app, dmg`).

## Her sistem kendi başına

Bir sistemin kurulum dosyalarını o sistemde derleyin. Bir Mac, macOS dosyalarını Apple Silicon için de Intel için de
yapar (iş akışı Intel olanı `--target x86_64-apple-darwin` ile derler); Windows dosyaları Windows'ta, Linux dosyaları
Linux'ta yapılır. Üç bilgisayara gerek yok: `build.yml` iş akışı (workflow) hepsini GitHub'ın bilgisayarlarında
yapar.

## GitHub'da bir yayın: build.yml

`.github/workflows/build.yml`, `v` ile başlayan bir etiket (tag) push edildiğinde ya da Actions sayfasındaki
"Run workflow" ile çalışır. Yeni bir sürüm için:

1. Sürümü `src-tauri/Cargo.toml` içine yazın (Ör: `version = "0.2.0"`), `Cargo.lock` da izlesin diye bir kez derleyin
   ya da test edin, iki dosyayı commit edin.
2. Commit'i push edin, sonra aynı sürümün etiketini:

   ```sh
   git tag v0.2.0
   git push origin v0.2.0
   ```

3. Deponun Actions sayfasında "Build" iş akışı dört derlemeyi yan yana, her birini kendi bilgisayarında çalıştırır:
   macOS (Apple Silicon), macOS (Intel), Linux ve Windows. Başarısız olan biri öbürlerini durdurmaz.
4. Bittiklerinde Releases sayfasında, dört derlemenin kurulum dosyalarıyla `v0.2.0` adlı bir **taslak** (draft) yayın
   vardır. Bir taslağı yalnızca depoyu değiştirebilen kişiler görür. Her sistemin dosyasını indirin, açın, sonra
   taslağı yayınlayın.

Her derlemenin adımları ne yapar:

- **Etiket, Cargo.toml'un sürümüdür.** İlk adım `src-tauri/Cargo.toml`'dan `version`'ı okur ve etiket `v` + o sürüm
  değilse derlemeyi durdurur. `v0.2.0` etiketi ve `Cargo.toml` içinde `0.1.0` ile mesajı:

  ```text
  ::error::The tag is v0.2.0, but the version of src-tauri/Cargo.toml is 0.1.0. Write 0.2.0 as the version there and
  commit (or tag the commit of v0.1.0 instead), then delete the tag v0.2.0 and push it again.
  ```

  (günlükte tek satırdır; GitHub `::error::`'u çalışmanın bir hatası olarak gösterir). O zaman yayın yapılmaz. Çıkış
  yolu [11. Sorun giderme](11-troubleshooting.md) bölümündedir.
- **Sistemin paketleri (Linux):** Tauri'nin Linux'ta derlemek için gerektirdikleri,
  [1. Başlarken](01-getting-started.md) bölümündeki gibi, ve Linux kurulum dosyalarının iki aracı (`patchelf`,
  `xdg-utils`).
- **Rust**, derlemenin hedefiyle (target), ve her hedef için derlenmiş crate'lerin bir önbelleği.
- **`tauri-apps/tauri-action@v1`**, Tauri'nin action'ı: Tauri CLI'ı getirir, derlemeyi çalıştırır
  (`args: --target ...`) ve taslağı yapar (`releaseDraft: true`; adı etiketten gelir, hangi dosyanın hangi sistem
  için olduğunu söyleyen `releaseBody` metniyle). `releaseBody`'yi kendi uygulamanız için düzenleyin.

### İlk kez

Deponun ayarlarında yapılacak bir şey yok. İş akışı `permissions: contents: write` ister ve GitHub çalışmaya yayını
yapabilen bir anahtar (token, `GITHUB_TOKEN`) verir. İş akışında sizin hiçbir gizli değeriniz (secret) yoktur:
uygulamalar bir sertifikayla imzalanmaz.

### Run workflow

"Run workflow" (Actions sayfasında, "Build" iş akışı) aynı dört derlemeyi etiketsiz ve yayınsız yapar: dosyalar
çalışmayla birlikte, onun sayfasında saklanır (`uploadWorkflowArtifacts`). Bir dalın (branch) derlemesini etiketlemeden
önce denemek için kullanın.

### Linux

İş akışı bir `.deb` (Debian, Ubuntu), bir `.rpm` (Fedora ve öbürleri) ve bir `.AppImage` (kurulum dosyası olmadan
çalışan tek bir dosya) yapar. Onları en yeni Ubuntu'da değil, sabit bir Ubuntu'da (`ubuntu-24.04`) derler: daha yeni
bir Linux'ta derlenen uygulama daha eski birinde açılmaz. GitHub o Ubuntu'yu emekliye ayırdığında, listesindeki en eski
Ubuntu'yu (https://github.com/actions/runner-images) `build.yml` içine yazın. Linux dosyaları iş akışlarınca Linux'ta
derlenir ve denetlenir; onları kullanıcılarınızın Linux'unda deneyin.

Taslağı yayınlamadan önce `.github/workflows/try-deb.yml` onun `.deb`'ini temiz bir Ubuntu 24.04 ve 22.04'e `apt` ile
kurar ve uygulamayı sanal bir ekranda başlatır: uygulamanın istediği her kütüphane onunla gelmeli ve uygulama 15 sn
sonra hâlâ çalışıyor olmalıdır (günlüğü koşuyla birlikte saklanır). Yalnız elle çalışır: Actions sayfasında "Run
workflow" ("Try the .deb" iş akışı), taslağın etiketiyle (`v0.1.0`), ya da `gh workflow run try-deb.yml -f
from=v0.1.0`. Etiketsiz bir `build.yml` koşusunun numarası da olur.

## Sertifikayla imzalanmamış: bir kullanıcı ne görür

Şablon uygulamayı sertifikasız imzalar; böylece hiçbir şey satın almak gerekmez. Bir kullanıcının sistemi, indirilen
bir kopya ilk açıldığında bir kez sorar.

- **macOS.** `tauri.conf.json` içindeki `"signingIdentity": "-"` uygulamayı "ad hoc" imzalar: internetten gelen bir
  uygulamanın Apple Silicon'da çalışması için bir imzası olmalıdır; bunun bir imzası vardır, arkasında bir sertifika
  olmadan. `codesign` bunu gösterir:

  ```sh
  codesign -dv "src-tauri/target/release/bundle/macos/Tauri Starter.app"
  ```

  ```text
  Identifier=io.github.bug7a.tauri-starter
  Format=app bundle with Mach-O thin (arm64)
  ...
  Signature=adhoc
  ```

  Aynı uygulamada `spctl --assess --type execute -vv` `rejected` cevabını verir: Gatekeeper sertifikasız bir uygulamaya
  güvenmez, bu yüzden indirilen bir kopyayı bir kez durdurur. Kullanıcı onu System Settings > Privacy & Security >
  "Open Anyway" ile açar (macOS 15 ve sonrası; daha eskilerde: uygulamaya sağ tık > Open).
- **Windows.** Uygulama imzalı değildir. SmartScreen "Windows protected your PC" der; kullanıcı "More info"ya, sonra
  "Run anyway"e basar.

İndirme sayfanız için bir metin (adı değiştirin):

```text
My App ücretli bir sertifikayla imzalanmadı, bu yüzden sisteminiz onu açmadan önce bir kez sorar.
macOS: System Settings > Privacy & Security'yi açın ve "Open Anyway"e basın (macOS 14 ve öncesi: sağ tık > Open).
Windows: "Windows protected your PC" göründüğünde "More info"ya, sonra "Run anyway"e basın.
```

## Sertifikayla imzalamak

Bir sertifika soruyu kaldırır. Şablonda kurulu değildir; Tauri'nin rehberleri her adımı anlatır ve derlemenin
ortamdan (environment) okuduğu değerlerin adlarını verir. İş akışında bu değerler deponun gizli değerleridir
(Settings > Secrets and variables > Actions); `GITHUB_TOKEN` gibi, `tauri-apps/tauri-action` adımına `env:` altında
verilir.

- **macOS** (https://tauri.app/distribute/sign/macos/): bir "Developer ID Application" sertifikası (ücretli Apple
  Developer Program'ı ister) ve noter onayı (notarization: Apple uygulamayı denetler ve ona bir bilet verir). Rehber
  sertifika için `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD` ve `APPLE_SIGNING_IDENTITY`'yi, noter onayı için
  ya `APPLE_ID`, `APPLE_PASSWORD` (Apple Hesabınızın uygulamaya özel bir parolası) ve `APPLE_TEAM_ID`'yi, ya da bir
  App Store Connect anahtarını adlandırır: `APPLE_API_ISSUER`, `APPLE_API_KEY` ve `APPLE_API_KEY_PATH`. Örnek iş akışı
  sertifikayı önce derleme bilgisayarının bir anahtarlığına (keychain) koyar (bir `KEYCHAIN_PASSWORD` ile).
  Şablonun `"signingIdentity": "-"` ayarı ad hoc imzadır; bir sertifikayla oraya ne yazılacağını rehber söyler.
- **Windows** (https://tauri.app/distribute/sign/windows/): bir OV sertifikası, Azure Artifact Signing, Azure Key
  Vault ya da kendi imzalama komutunuz (`tauri.conf.json` içinde `bundle > windows`: `certificateThumbprint`,
  `digestAlgorithm`, `timestampUrl` ya da `signCommand`). GitHub Actions örneği sertifikayı `WINDOWS_CERTIFICATE` ve
  `WINDOWS_CERTIFICATE_PASSWORD` gizli değerlerinde tutar. Rehber ayrıca, 2024'ten beri hiçbir sertifika türünün yeni
  bir uygulamaya SmartScreen'in güvenini hemen vermediğini söyler: güven zamanla, aynı sertifikayla imzalanan yayın
  ardından yayınla gelir.
- Uygulamayı insanlara vermenin bütün yolları: https://tauri.app/distribute/

## Uygulamanın güncellemeleri

Uygulama yeni bir sürümü kendiliğinden aramaz; bunu Tauri'nin güncelleyici eklentisi (`tauri-plugin-updater`) yapar:
uygulama sizin bir adresinize en yeni sürümü sorar, onu indirir ve kurar. Her güncelleme sizin bir anahtarınızla
imzalanmalıdır: `cargo tauri signer generate` anahtar çiftini yapar, açık anahtar `tauri.conf.json` içine gider
(`plugins.updater`, sorulacak adreslerle), derleme özel anahtarı `TAURI_SIGNING_PRIVATE_KEY`'den okur ve paket
`"createUpdaterArtifacts": true` ister. Şablonda kurulu değildir: https://tauri.app/plugin/updater/

## GitHub olmadan

Kurulum dosyaları sıradan dosyalardır: onları herhangi bir web sayfasına, paylaşılan bir sürücüye ya da bir USB
belleğe koyun; içlerinde GitHub'ı gerektiren bir şey yoktur. Bir web sayfasından indirilen kopya için, yukarıdaki gibi,
bir kez sorulur.

## Bir yayından önce

1. `src-tauri/Cargo.toml` içindeki sürüm ve onunla birlikte `Cargo.lock` commit edildi.
2. `cargo fmt --check`, `cargo clippy --all-targets --features window-check`, `cargo test` ve pencere denetimi geçer
   ([9. Testler ve denetimler](09-tests-and-checks.md)), "Tests" iş akışı üç sistemde de geçer.
3. Ad, kimlik (identifier), simge ve paketin metinleri sizindir ([2. Proje](02-the-project.md)).
4. Güvenlik politikası ve izinler uygulamanın gerektirdikleridir ([8. Güvenlik](08-security.md)).
5. `build.yml` içindeki `releaseBody` sizin uygulamanızdan söz eder.
6. Taslağı yayınlamadan önce: her dosya kendi sisteminde indirildi ve bir kullanıcının yapacağı gibi ilk kez açıldı;
   `.deb` temiz bir Ubuntu'da `try-deb.yml` ile denendi (yukarıda).

## Sonraki

[11. Sorun giderme](11-troubleshooting.md): bir şey ters gittiğinde ne görürsünüz, neden ve ne yaparsınız.
