# 3. Sayfa

*English: [3. The page](../03-the-page.md)*

Pencerenin sayfası (page) sıradan bir basic.js sayfasıdır. Bu bölüm sayfanın neyden yapıldığını ve
`ui/app.js` içinde neyin nerede olduğunu gösterir; sonra sizin bir düğmenizi, bir metninizi, bir mesajınızı ve
kitin bir bileşenini ekler.

## Sıradan bir basic.js sayfası

`ui/index.html` yalnız dosya yükler, `<script src>` ve `<link>` satırlarıyla, bu sırayla:

```text
basic/basic.min.css, basic/basic.min.js, basic/scroll-bar.min.js    kütüphane (yazı tipi de basic/ içinde)
comp/components.min.js                                              bileşenler
backend.js, app.js, sizes.js, theme.js                              uygulama
```

basic.js bütün sayfayı JavaScript'te yapar: `<body>` içine yazılacak HTML ve sayfanın bir CSS dosyası yoktur.
Yüklenince global `page` nesnesini (bütün pencere) yapar; sayfa hazır olunca global `start()` fonksiyonunu
çağırır, o da `ui/app.js` içindedir. Dosyalar adlarını yüklendikleri sırayla paylaşır: `sizes.js`,
`app.js`'in `lineIcon()` ve `currentFolder` adlarını `import` olmadan kullanır. Şablondaki basic.js'in sürümü
`basic.version`'dadır; onu el kitabı (https://bug7a.github.io/basic.js-handbook/) ve sitesi
(https://bug7a.github.io/basic.js/) öğretir.

## Nesneler ve gruplar

Onları denemek için küçük bir sayfa. `ui/` içinde `hello.html` yapın: `index.html`'in bir kopyası; `THE APP`
altındaki üç satırı tek bir satır olsun:
`<script src="hello.js" type="text/javascript" charset="utf-8"></script>`. Sonra yanına `hello.js`:

```js
"use strict";

const BAR_STEP = 20; // px: çubuk her sayımda bu kadar uzar

let count = 0;
let lblCount, barCount;

const start = function () {
    page.color = "#F4F5F2";

    // GROUP: alt alta, pencerenin ortasında
    VGroup({ align: "center center", gap: 16 });

        lblCount = Label({ text: "0", fontSize: 48, bold: 1 });

        // BOX: sayı kadar uzun bir çubuk
        barCount = Box({ width: BAR_STEP, height: 8, color: "#2F6FED", round: 4 });

        // GROUP: yan yana, yalnız düğmeleri kadar büyük
        HGroup({ hug: 1, gap: 8 });
            SmartButton({ labelText: "Less", onClick: function () { changeCount(-1); } });
            SmartButton({ labelText: "More", tone: "cyan", onClick: function () { changeCount(1); } });
        endGroup();

    endGroup();
};

const changeCount = function (step) {
    count = Math.max(0, count + step);
    lblCount.text = String(count);
    barCount.width = BAR_STEP * (count + 1);
};
```

`hello.html`'i 1. bölümdeki web sunucusuyla açın, More ve Less'e tıklayın. İşiniz bitince iki dosyayı silin:
`ui/` içindeki her dosya uygulamaya girer.

- Bir nesne yazıldığı yerde, değerleri tek bir nesnede verilerek yapılır: `Label({ text: "0", fontSize: 48 })`.
- `VGroup` nesnelerini alt alta, `HGroup` yan yana koyar, `endGroup()` gelene kadar. Bir grup kutusu kadar büyüktür
  (100% x 100%); `hug: 1` onu tuttukları kadar büyük yapar.
- Yapıldıktan sonra bir nesne değerleriyle (`lblCount.text = ...`, `barCount.width = ...`), bir bileşen de
  `set...()` fonksiyonlarıyla değişir (`app.js` içinde `btnUp.setEnabled(0)`).
- **`text` HTML'dir.** Rust'tan ya da bir kişiden gelen bir metin (bir dosya adı, yazılan bir metin) `plainText` ile
  girer; böylece yazıldığı gibi gösterilir.

## Şablonun bileşenleri

`ui/comp/components.min.js` kitin yedi bileşenini (component) tutar (https://bug7a.github.io/js-components/):

| Bileşen | Şablonda |
|---|---|
| `SmartButton` | üst çubuğun düğmeleri (Up, Home, Open..., Sizes / Stop, tema) |
| `Breadcrumbs` | üstteki klasör yolu |
| `CheckBox` | Hidden files |
| `SmartTable` | tablo: yalnız görünen satırları yapar, böylece 100.000 satır hemen gösterilir |
| `SearchInput` | tablonun altındaki Filter kutusu (`SmartTable` yapar) |
| `ContextMenu` | tema düğmesinin menüsü; filtrenin sütun listesi (içindeki "Name"e bir tıklama) |
| `Toast` | mesajlar, Ör: açılamayan bir klasör |

Dosya küçültülmüştür (minified): bir bileşenin parametrelerini, fonksiyonlarını ve stil paketlerini
`ui/comp/API.md` dosyasında okuyun. Örnekleri ve ayrıntıları https://github.com/bug7a/js-components deposunun
`comp/` klasöründeki kaynağının başlığındadır (Ör: `smart-button.js`). Bir parametreyi asla tahmin
etmeyin.

## ui/app.js içinde ne nerede

| Değiştirmek için | Bakın |
|---|---|
| bir renk, bir boyut, bir sütun | en üstteki sabitler (`PAGE_COLOR`, `ROW_HEIGHT`, `COLUMNS`); bir rengin iki değeri var: açık, koyu |
| bir simge | `ICONS`: SVG metinleri, düğme için `lineIcon()`, satır için `twoToneIcon()` |
| üst çubuk | `createTopBar()` |
| tablo ve hücreleri | `createTable()`, `createCellView()`, `updateCellView()`, `fitColumns()` |
| durum çubuğu | `createStatusBar()`, `showCounts()`, `showSpeed()` |
| bir klasörle yapılanlar | `openFolder()`, `showFolder()`, `toRow()` |
| bir tıklama, bir tuş | `onRowClick()`, `onCrumbClick()`, `onHiddenChange()`, `KEY_ACTIONS`, `onKeyDown()` |
| bir sayının, boyutun, tarihin yazılışı | `formatSize()`, `formatDate()`, `countText()` |
| Sizes; tema; Rust'a bir çağrı | `ui/sizes.js`; `ui/theme.js`; `ui/backend.js` |

## Sizin bir düğmeniz

Bir Reload düğmesi gösterilen klasörü yeniden okur (Ör: uygulamanın dışında bir dosya eklendikten sonra).
`ui/app.js` içinde `ICONS`'a bir simge ekleyin:

```js
    reload: lineIcon('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>'),
```

altındaki `let` satırına `btnReload` adını, `createTopBar()` içine de `Sizes.createButton();` satırından sonra
düğmeyi ekleyin:

```js
                btnReload = SmartButton({
                    labelText: "", iconFile: ICONS.reload, ariaLabel: "Reload",
                    styleName: BUTTON_STYLE_NAME, onClick: reloadFolder,
                });
```

ve fonksiyonunu `// *** FOLDERS:` altına:

```js
// Gösterilen klasör, yeniden okunur (Ör: uygulamanın dışında bir dosya eklendi)
const reloadFolder = function () {
    if (!currentFolder) return;
    openFolder(currentFolder.path);
};
```

- `labelText: ""` bir simge düğmesi yapar (44 x 44 px'lik bir kare); `ariaLabel` ekran okuyucunun söylediği addır.
- `styleName`, açık ve koyu sayfadaki görünümüdür: `SmartButton` için `BUTTON_STYLE_NAME`, öteki bileşenler için
  `STYLE_NAME` (7. bölüm, "Açık ve koyu").
- Simge, sayfanın her simgesi gibi bir SVG metnidir: resim dosyası gerekmez.
- Her düğme yoldan yer alır. En küçük pencerede (820 px) yola artık yalnız `/` sığar; `tauri.conf.json`
  içinde 880 değerinde bir `minWidth` yeri geri verir.

## Durum çubuğunda bir metin

Klasörün en büyük dosyası, sayılarla hız arasında. `createStatusBar()` içinde, `lblCount` satırından sonra:

```js
        lblBiggest = Label({
            fontSize: STATUS_FONT_SIZE, textColor: STATUS_TEXT_COLOR, ellipsis: 1, css: { minWidth: "0px" },
        });
```

`let` satırına `lblBiggest` adını ekleyin, `showFolder()` içinde `showCounts(folder);` satırından sonra
`showBiggestFile(folder);` çağırın ve fonksiyonu `showCounts()` altına yazın:

```js
// "The biggest: report.pdf (1.2 MB)"
const showBiggestFile = function (folder) {
    const files = folder.entries.filter(function (entry) { return !entry.isFolder; });
    if (files.length == 0) {
        lblBiggest.plainText = "";
        return;
    }
    const biggest = files.reduce(function (big, entry) { return (entry.size > big.size) ? entry : big; });
    lblBiggest.plainText = "The biggest: " + biggest.name + " (" + formatSize(biggest.size) + ")";
};
```

- Ad diskten, Rust üzerinden gelir: `plainText`, asla `text` değil. Bir dosyanın adı bir HTML etiketi gibi olabilir;
  pencere denetimi (window check) sayfanın onu bir ad olarak gösterdiğini kanıtlamak için böyle bir klasör açar.
- `ellipsis: 1` uzun bir metni "…" ile keser; `minWidth: "0px"` etiketin metninden daha dar olabilmesini sağlar.

## Bir mesaj

`Toast` kendiliğinden kapanan bir mesaj gösterir. Rust 100.000'den çok girdisi olan bir klasörü keser
(`src-tauri/src/files.rs` içindeki `MAX_ENTRIES`); bunu söyleyin. `showFolder()` içinde
`showBiggestFile(folder);` satırından sonra `warnIfCut(folder);` çağırın:

```js
// 100.000'den çok girdisi olan bir klasör (files.rs'in MAX_ENTRIES'ı): tabloda yalnız ilkleri vardır
const warnIfCut = function (folder) {
    if (folder.entries.length == folder.total) return;
    const total = countText(folder.total, "item");
    Toast.warning("Rust sent the first " + formatNumber(folder.entries.length) + " of " + total + ".", {
        key: "cut-folder",
        titleText: "A big folder",
    });
};
```

- `MAX_ENTRIES` 3 iken (1. bölüm) 3'ten çok girdisi olan her klasör bunu gösterir.
- `Toast.success`, `Toast.info`, `Toast.warning` ve `Toast.error` mesajı ve seçeneklerini alır: `titleText`,
  `duration` (ms; 0: kapatılana kadar), `key` (aynı anahtarlı bir toast yeniden eklenmez, değişir). Bir toast
  metinlerini metin olarak gösterir; böylece Rust'tan gelen bir ad onda güvenlidir.

## Kitin başka bir bileşeni

Sayfa kitin her bileşenini yükleyebilir. Ör: `Tooltip`, bir nesnenin üstünde bir ipucu:

1. `_basic/comp/tooltip.js` dosyasını `ui/comp/` içine kopyalayın. `_basic/` kitin tamamıdır: her bileşen
   `_basic/docs/component-index.md` içinde, parametreleri `_basic/docs/api/` içindedir. `npm create basicjs` ile yapılan
   projede vardır; başka bir projeye `npx create-basicjs@latest update` getirir (ya da dosyayı
   https://github.com/bug7a/js-components deposunun `comp/` klasöründen alın).
2. Onu `ui/index.html` içinde, `components.min.js` satırından sonra yükleyin:

   ```html
   <script src="comp/tooltip.js" type="text/javascript" charset="utf-8"></script>
   ```

3. Kullanın. `createTopBar()` içinde, Reload düğmesinden sonra:

   ```js
                   Tooltip({ target: btnReload, hintText: "Read the folder again", hintPosition: "bottom" });
   ```

- `SmartTable` onu, varsa kullanır: "…" ile kesilmiş bir ad bir balonda bütün olarak gösterilir.
- Başka bir bileşeni genişleten bir bileşen (Ör: `email-field.js`, `text-field.js`'i genişletir) ondan sonra
  yüklenir. Başlığı kendi adındaki bir klasörün (`comp/<name>/`) dosyalarını anan bir bileşenin o klasörü
  de `ui/comp/` içinde ister.
- Bir bileşen dosyası, yazıldığı basic.js kadar yeni bir basic.js ister.

## Pencerenin kuralları

Pencerede sayfa `tauri.conf.json` içindeki güvenlik politikasıyla (security policy) yaşar
([8. Güvenlik](08-security.md)):

- **Betikler yalnız `ui/` dosyalarından.** Webden bir betik, `eval()` ya da `new Function()`, HTML içinde bir
  `onclick="..."` metni ve kodla yapılan bir `<script>` çalışmaz. (`ui/index.html` dosyasının içine yazılmış
  bir `<script>` çalışır: Tauri uygulamayı derlerken onun hash'ini politikaya ekler.) Kodu `.js` dosyalarında
  tutun: proje testleri onları okur.
- **Resimler** `ui/` dosyalarından ya da `data:` ve `blob:` adreslerinden (sayfanın simgeleri `data:` metinleridir);
  webden değil. **Yazı tipleri** `ui/` dosyalarından ya da `data:` adreslerinden.
- **Çağrılar** yalnız Rust'a gider: webe bir `fetch()` durdurulur. Webi Rust'tan çağırın ya da politikayı o tek
  adres için açın; o servis başka sitelerden gelen çağrıları kabul ediyorsa (8. bölüm).
- Bir tarayıcıda böyle bir politika yoktur: Live Server'da çalışan bir şey pencerede durdurulabilir. Kanıt
  pencere denetimidir ([9. Testler ve denetimler](09-tests-and-checks.md)).

**Bir tarayıcıda** `Backend.isInApp()` `false` olur ve `Backend`'in her fonksiyonu Rust'ı çağırmak yerine örnek
bir cevap (`Promise.resolve(...)`) verir. Eklediğiniz bir fonksiyonda da böyle tutun (4. bölüm bunu bir komut için
yapar) ve `window.__TAURI__`'yi yalnız `ui/backend.js` içinde çağırın: sayfa o zaman hiç Rust olmadan da
açılır.

## Pencerenin boyutu

Pencere 960 x 640'tır ve hiçbir zaman 820 x 420'den küçük olmaz (`tauri.conf.json`). Sayfa her zaman bütün
penceredir; şablon parçalarını `"100%"` ve `calc()` ile yerleştirir, böylece tablo pencereyle büyüyüp
küçülür. Kendiliğinden uyamayanlar, boyutun her değişiminde, `start()` fonksiyonunun `page.onResize()`'a verdiği
fonksiyonda uydurulur: `fitCrumbs()` yolu daraltır, `fitColumns()` ad sütununa kalan genişliği verir.

Üçüncüsü dar bir pencerede en büyük dosyayı gizler. O fonksiyona `fitStatusBar();` satırını ekleyin, bir kez
de `start()` içinde `createStatusBar();` satırından sonra (ilk boyut için):

```js
// En üstte, öteki sabitlerle:
const WIDE_STATUS_WIDTH = 900; // px: daha dar bir pencere en büyük dosyayı göstermez

// createStatusBar() fonksiyonundan önce: dar bir pencerede sayılar ve hız kalır
const fitStatusBar = function () {
    lblBiggest.visible = (page.width >= WIDE_STATUS_WIDTH) ? 1 : 0;
};
```

## npm yok, paketleyici yok

`ui/` dosyaları olduğu gibi kullanılır. İstediğiniz bir kütüphane bir dosya daha demektir: onun tek bir `.js` dosyası
olan ve global bir ad yapan yapısı (çoğu zaman `.min.js`, bir "UMD" ya da "browser" yapısı), `ui/` içindeki bir
klasörde (Ör: `lib`; proje testleri yalnız doğrudan `ui/` içindeki `.js` dosyalarını okur), onu kullanan dosyalardan
önce bir `<script src>` satırıyla yüklenir. Web adresli bir `<script>` (bir CDN) `cargo test` tarafından durdurulur
(9. bölüm); yalnız `import` modülleri olarak gelen bir kütüphane bir paketleyici (bundler) ister. Çoğu zaman Rust'taki
bir crate aynı işi yapar (4. bölüm).

## Sonraki

[4. Komutlar](04-commands.md): sayfa sorar, Rust cevap verir. Satır satır okunan bir komut ve sizin yeni bir
komutunuz.
