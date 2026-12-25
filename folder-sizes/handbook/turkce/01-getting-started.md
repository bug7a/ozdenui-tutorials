# 1. Başlarken

*English: [1. Getting started](../01-getting-started.md)*

Bu bölüm bilgisayarınızı bir kez hazırlar, şablonun (template) kendi kopyanızı yapar ve onu çalıştırır.
Sonunda sayfanın bir metnini ve Rust'ın bir satırını değiştirir, ikisini de pencerede görürsünüz.

## Ne yapıyorsunuz

Bir masaüstü uygulaması: birkaç MB'lık tek bir program (şablonun uygulaması Apple Silicon bir Mac'te 3,6 MB,
2026-11-20); macOS, Windows ve Linux için kurulum dosyalarıyla (installer).

- **Sayfa (page)** pencerenin gösterdiğidir: `ui/` içinde, [basic.js](https://bug7a.github.io/basic.js/) ile
  yazılmış düz JavaScript dosyaları. npm yok, paketleyici (bundler) yok, sayfa için derleme adımı yok:
  dosyaları olduğu gibi kullanılır.
- **Rust tarafı (the Rust side)**, `src-tauri/` içinde, bir sayfanın tek başına yapamadığını yapar:
  bilgisayarın klasörlerini okur, uzun bir işi bir iş parçacığında (thread) yürütür, sistemin bir penceresini
  açar.
- **[Tauri 2](https://tauri.app/)** ikisini birleştirir: pencereyi sistemin web görünümüyle açar (macOS'ta WebKit,
  Windows'ta WebView2, Linux'ta WebKitGTK) ve sayfa ile Rust arasındaki çağrıları taşır.

Şablonun uygulaması küçük bir dosya gezginidir. Üç parçasının her biri, sayfa ile Rust'ın birlikte
çalışmasının bir yoludur; 4., 5. ve 6. bölüm onları tek tek ele alır.

## Bir kez kurulacaklar

**1. Rust**, 1.90 ya da daha yenisi: https://rustup.rs/. Yanında `cargo` gelir: crate'leri indiren, uygulamayı
derleyen ve çalıştıran araç. *Crate* bir Rust kodu paketidir: Tauri'nin kendisi ve uygulamanın her kütüphanesi
bir crate'tir; `cargo` onları ilk gerektiklerinde crates.io'dan alır.

**2. Sisteminizin araçları:**

- macOS:

  ```sh
  xcode-select --install
  ```

- Windows: Microsoft C++ Build Tools'un "Desktop development with C++" parçası ve WebView2 (Windows 11'de, Windows
  10'da da 1803 sürümünden beri vardır).
- Linux (Debian / Ubuntu):

  ```sh
  sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev \
      libssl-dev libayatana-appindicator3-dev librsvg2-dev
  ```

- Öteki sistemler: https://tauri.app/start/prerequisites/

**3. Tauri CLI:**

```sh
cargo install tauri-cli --version "^2" --locked
```

Birkaç dakika derler. `--version "^2"`, CLI'ın 2. sürümünü, Tauri 2'ninkini ister. El kitabının her yerde
kullandığı `cargo tauri` komutunu ekler: `cargo tauri dev` siz çalışırken uygulamayı çalıştırır,
`cargo tauri build` uygulamayı ve kurulum dosyalarını yapar (10. bölüm), `cargo tauri add` bir eklenti (plugin)
ekler (6. bölüm).

Her şey yerinde mi? Bunların her biri bir sürüm yazar:

```sh
rustc --version
cargo tauri --version
```

`rustc` 1.90 ya da daha yeni olmalı (`rustup update` daha yenisini getirir), CLI ise `tauri-cli 2.` ve devamında
başka sayılar. Terminal bir komutu tanımıyorsa yeni bir terminal açıp yeniden deneyin: bir kurulum yalnız ondan
sonra açılan terminalleri değiştirir. Gerisi 11. bölümde.

## Şablonun kendi kopyanız

Üç yol; her biri aynı klasörü verir:

- GitHub'da: **Use this template** (https://github.com/bug7a/ozdenui-tauri-template/generate) ondan size ait bir depo
  (repository) yapar. Sonra yeni deponuzu bilgisayarınıza klonlayın.
- npm ile. npm yalnız bu tek komut için gerekir (projenin kendisinde npm yoktur); `my-app` klasörünü yapar:

  ```sh
  npm create basicjs@latest my-app -- --template tauri
  ```

- Ya da depoyu (https://github.com/bug7a/ozdenui-tauri-template) indirip klasörünü kopyalayın.

Projenin klasöründe, yani *kök klasöründe* (root), şunlar vardır: `ui/` (sayfa), `src-tauri/` (Rust tarafı),
`checks/` (pencere denetimi, window check), `handbook/` (bu el kitabı), `README.md` ve `AGENTS.md`. 2. bölüm her
dosyayı anlatır.

## Çalıştırın

Projenin kök klasöründe:

```sh
cargo tauri dev
```

İlk çalıştırma yaklaşık 250 ile 290 arası crate indirir ve derler: Apple Silicon bir Mac'te 56 saniye
(2026-11-20), daha yavaş bir bilgisayarda birkaç dakika. Sonraki çalıştırmalar saniyeler sürer: derlenen
crate'ler `src-tauri/target/` içinde saklanır.

Pencere (960 x 640) ev klasörünüzle açılır:

- **Üst çubuk:** Up, Home, Open... ve Sizes düğmeleri, klasörün yolu (oraya gitmek için bir parçasına
  tıklayın) ve Hidden files.
- **Tablo:** önce klasörler, sonra dosyalar; türleri, boyutları ve tarihleriyle. Bir başlığa tıklamak ona göre
  sıralar; satırların altındaki "Filter" adlara bakar.
- **Durum çubuğu:** solda sayılar; sağda Rust'ın klasörü okuma süresi (Ör: "Read by Rust in 0.4 ms").

Üç örneği deneyin:

1. **Folders: sayfa sorar, Rust cevap verir.** Bir klasöre tıklayın. Açtığınız her klasör, Rust'a bir
   çağrıdır (`list_folder`); cevabı tablonun listesidir.
2. **Sizes: Rust olaylar (events) gönderir.** Sizes'a tıklayın. Rust, içerideki her klasörü bir iş
   parçacığında ölçer; satırlar boyutlarını tek tek alır, durum çubuğu dosyaları sayar. İş sürerken
   düğmenin yazısı Stop olur.
3. **Open...: Tauri'nin bir eklentisi.** Sistemin klasör penceresi açılır; seçtiğiniz klasör listelenir.

Tuşlar: bir satıra tıklayın, sonra ↑ ↓, Page Up / Page Down, Home / End; Enter bir klasörü açar; Cmd / Ctrl +
↑ bir üstteki klasöre gider; Cmd / Ctrl + O "Open..." düğmesidir.

## Sayfada ilk değişiklik

Uygulama açık kalsın. `ui/app.js` içinde `showSpeed` fonksiyonunu bulun ve son metnini değiştirin:

```js
// "Rust read it in 0.4 ms". In a browser: the sample data.
const showSpeed = function (folder) {
    if (!Backend.isInApp()) {
        lblSpeed.plainText = "Sample data: run the app with cargo tauri dev";
        return;
    }
    lblSpeed.plainText = "Rust read it in " + formatMillis(folder.millis);
};
```

Dosyayı kaydedin: pencere sayfayı yeniden yükler ve durum çubuğu yeni metni gösterir. `ui/` içindeki bir
değişiklik için hiçbir şey derlenmez.

## Rust'ta ilk değişiklik

`src-tauri/src/files.rs` bir klasörün en çok 100.000 girdisini sayfaya gönderir:

```rust
const MAX_ENTRIES: usize = 100_000;
```

Onu 3 yapın ve kaydedin. `cargo tauri dev` değişikliği görür, uygulamayı yeniden derler (birkaç saniye) ve
yeniden başlatır. Pencere ev klasörünüzü açar ve tabloda yalnız ilk 3 girdisi olur. Durum çubuğu bunu söyler
(Ör: 25 girdili bir ev klasörü):

```text
The first 3 of 25 items: 3 folders, 0 files
```

Sonra yeniden `100_000` yazın.

- `const`, hiç değişmeyen, adı olan bir değerdir. `usize` onun türüdür: hiç 0'ın altına düşmeyen bir tam
  sayı; Rust sayımlar için bu türü kullanır. `100_000`, 100000'dir: `_` yalnız okumayı kolaylaştırır.
- `src-tauri/src/` içindeki bir değişiklik programı yeniden derler ve yeni bir pencere açar; `ui/` içindeki bir
  değişiklik yalnız sayfayı yeniden yükler. Bu yüzden yapılmakta olan bir sayfayı denemek Rust'tan daha
  hızlıdır.
- Rust kodundaki bir hata, dosyası ve satırıyla terminalde gösterilir.

## Tarayıcıda sayfa

Sayfa bir tarayıcıda Rust olmadan da açılır: `ui/index.html` dosyasını bir web sunucusuyla açın (Ör: VS
Code'un Live Server'ı). `ui/backend.js` içindeki `Backend.isInApp()` Rust olmadığını söyler ve sayfa onun yerine
örnek cevaplar alır: `/Users/you` altında birkaç klasör, Sizes için örnek bir ölçüm ve klasör penceresinin
örnek bir cevabı. Durum çubuğunda şu yazar:

```text
Sample data: run the app with cargo tauri dev
```

Sayfanın görünüşünü yaparken işe yarar: yalnız bir tarayıcı gerekir, Rust'ı olmayan bir bilgisayarda da.
Örnek cevaplar Rust'ın bir testi değildir ve pencerenin güvenlik politikası (security policy) tarayıcıda yoktur:
sonucu pencerede de deneyin ([3. Sayfa](03-the-page.md), [9. Testler ve denetimler](09-tests-and-checks.md)).

## Uygulamayı durdurmak

Pencereyi kapatın: uygulama biter. Ya da `cargo tauri dev` komutunun çalıştığı terminalde Ctrl + C'ye basın.

## macOS'un ilk seferde sordukları

macOS, uygulama Desktop, Documents ya da Downloads klasörünü okumadan önce bir kez sorar. `cargo tauri dev` altında
bunu terminaliniz ya da editörünüz, yani uygulamayı başlatan program için sorar. İzin vermediğiniz bir klasör
pencerede bir hata mesajı verir ("The folder could not be opened"); Sizes kaç klasörü okuyamadığını söyler.

## Sonraki

[2. Proje](02-the-project.md): şablonun her dosyası, uygulama açılırken neler olur ve projeyi nasıl kendinize
göre yaparsınız.
