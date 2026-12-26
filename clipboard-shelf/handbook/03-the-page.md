# 3. The page

*Türkçe: [3. Sayfa](turkce/03-the-page.md)*

The page of the window is an ordinary basic.js page. This chapter shows what it is made of and where things are in
`ui/app.js`, then adds a button, a text and a message of your own, and a component of the kit.

## An ordinary basic.js page

`ui/index.html` only loads files, with `<script src>` and `<link>` lines, in this order:

```text
basic/basic.min.css, basic/basic.min.js, basic/scroll-bar.min.js    the library (the font is in basic/ too)
comp/components.min.js                                              the components
backend.js, app.js, sizes.js, theme.js                              the app
```

basic.js makes the whole page in JavaScript: there is no HTML to write in `<body>` and no CSS file of the page. When it
is loaded it makes the global `page` (the whole window); when the page is ready it calls the global `start()`, which
is in `ui/app.js`. The files share their names in the order they load: `sizes.js` uses `lineIcon()` and
`currentFolder` of `app.js`, with no `import`. The version of basic.js is `basic.version`; the library is taught by
its handbook (https://bug7a.github.io/basic.js-handbook/) and its site (https://bug7a.github.io/basic.js/).

## Objects and groups

A small page to try them. Make `hello.html` in `ui/`: a copy of `index.html` whose three lines under `THE APP` are
one line, `<script src="hello.js" type="text/javascript" charset="utf-8"></script>`. Then `hello.js` next to it:

```js
"use strict";

const BAR_STEP = 20; // px: the bar grows by this much for every count

let count = 0;
let lblCount, barCount;

const start = function () {
    page.color = "#F4F5F2";

    // GROUP: one under the other, in the middle of the window
    VGroup({ align: "center center", gap: 16 });

        lblCount = Label({ text: "0", fontSize: 48, bold: 1 });

        // BOX: a bar as long as the count
        barCount = Box({ width: BAR_STEP, height: 8, color: "#2F6FED", round: 4 });

        // GROUP: side by side, only as large as its buttons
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

Open `hello.html` through the web server of chapter 1, click More and Less. Delete the two files when you are done:
every file of `ui/` goes into the app.

- An object is made where it is written, with its values in one object: `Label({ text: "0", fontSize: 48 })`.
- `VGroup` puts its objects one under the other, `HGroup` side by side, until `endGroup()`. A group is as large as
  its box (100% x 100%); `hug: 1` makes it as large as what it holds.
- After it is made, an object changes with its values (`lblCount.text = ...`, `barCount.width = ...`), a component
  with its `set...()` functions (`btnUp.setEnabled(0)` in `app.js`).
- **`text` is HTML.** A text that comes from Rust or from a person (a file name, a typed text) goes in with
  `plainText`, so it is shown as it is written.

## The components of the template

`ui/comp/components.min.js` holds seven components of the kit (https://bug7a.github.io/js-components/):

| Component | In the template |
|---|---|
| `SmartButton` | the buttons of the top bar (Up, Home, Open..., Sizes / Stop, the theme) |
| `Breadcrumbs` | the path of the folder at the top |
| `CheckBox` | Hidden files |
| `SmartTable` | the table: it makes only the rows that are seen, so 100,000 rows are shown at once |
| `SearchInput` | the Filter box under the table (`SmartTable` makes it) |
| `ContextMenu` | the menu of the theme button; the list of the columns of the filter (a click on "Name" in it) |
| `Toast` | the messages, Ex: a folder that could not be opened |

The file is minified: read the params, the functions and the style packages of a component in `ui/comp/API.md`. Its
examples and details are in the header of its source, in the folder `comp/` of
https://github.com/bug7a/js-components (Ex: `smart-button.js`). Never guess a param.

## Where things are in ui/app.js

| To change | Look at |
|---|---|
| a color, a size, a column | the constants at the top (`PAGE_COLOR`, `ROW_HEIGHT`, `COLUMNS`); a color has two values: light, dark |
| an icon | `ICONS`: SVG texts, `lineIcon()` for a button, `twoToneIcon()` for a row |
| the top bar | `createTopBar()` |
| the table and its cells | `createTable()`, `createCellView()`, `updateCellView()`, `fitColumns()` |
| the status bar | `createStatusBar()`, `showCounts()`, `showSpeed()` |
| what is done with a folder | `openFolder()`, `showFolder()`, `toRow()` |
| a click, a key | `onRowClick()`, `onCrumbClick()`, `onHiddenChange()`, `KEY_ACTIONS`, `onKeyDown()` |
| how a number, a size, a date is written | `formatSize()`, `formatDate()`, `countText()` |
| Sizes; the theme; a call to Rust | `ui/sizes.js`; `ui/theme.js`; `ui/backend.js` |

## A button of your own

A Reload button reads the folder that is shown again (Ex: after a file was added outside the app). In `ui/app.js`,
add an icon to `ICONS`:

```js
    reload: lineIcon('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>'),
```

add `btnReload` to the line of `let` under it, and the button to `createTopBar()`, after `Sizes.createButton();`:

```js
                btnReload = SmartButton({
                    labelText: "", iconFile: ICONS.reload, ariaLabel: "Reload",
                    styleName: BUTTON_STYLE_NAME, onClick: reloadFolder,
                });
```

and its function under `// *** FOLDERS:`:

```js
// The folder that is shown, read again (Ex: a file was added outside the app)
const reloadFolder = function () {
    if (!currentFolder) return;
    openFolder(currentFolder.path);
};
```

- `labelText: ""` makes an icon button (a square of 44 x 44 px); `ariaLabel` is the name a screen reader says.
- `styleName` is its look on the light and on the dark page: `BUTTON_STYLE_NAME` for a `SmartButton`, `STYLE_NAME` for
  the other components (chapter 7, "Light and dark").
- The icon is an SVG text, as every icon of the page: no picture file is needed.
- Each button takes room from the path. In the smallest window (820 px) the path now has room for `/` only; a
  `minWidth` of 880 in `tauri.conf.json` gives it back.

## A text in the status bar

The biggest file of the folder, between the counts and the speed. In `createStatusBar()`, after `lblCount`:

```js
        lblBiggest = Label({
            fontSize: STATUS_FONT_SIZE, textColor: STATUS_TEXT_COLOR, ellipsis: 1, css: { minWidth: "0px" },
        });
```

add `lblBiggest` to the line of `let`, call `showBiggestFile(folder);` in `showFolder()` after
`showCounts(folder);`, and write the function under `showCounts()`:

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

- The name comes from the disk, through Rust: `plainText`, never `text`. A file can be named like an HTML tag; the
  window check opens such a folder to prove that the page shows it as a name.
- `ellipsis: 1` cuts a long text with "…"; `minWidth: "0px"` lets the label get narrower than its text.

## A message

`Toast` shows a message that closes itself. Rust cuts a folder of more than 100,000 entries (`MAX_ENTRIES` of
`src-tauri/src/files.rs`); tell it. In `showFolder()`, after `showBiggestFile(folder);`, call `warnIfCut(folder);`:

```js
// A folder of more than 100,000 entries (MAX_ENTRIES of files.rs): the table has the first ones only
const warnIfCut = function (folder) {
    if (folder.entries.length == folder.total) return;
    const total = countText(folder.total, "item");
    Toast.warning("Rust sent the first " + formatNumber(folder.entries.length) + " of " + total + ".", {
        key: "cut-folder",
        titleText: "A big folder",
    });
};
```

- With `MAX_ENTRIES` at 3 (chapter 1) every folder of more than 3 entries shows it.
- `Toast.success`, `Toast.info`, `Toast.warning` and `Toast.error` take the message and its options: `titleText`,
  `duration` (ms; 0: until it is closed), `key` (a toast with the same key is changed, not added again). A toast
  shows its texts as text, so a name from Rust is safe in it.

## Another component of the kit

The page can load any component of the kit. Ex: `Tooltip`, a hint over an object:

1. Copy `_basic/comp/tooltip.js` into `ui/comp/`. `_basic/` is the whole kit: every component is listed in
   `_basic/docs/component-index.md`, with its params in `_basic/docs/api/`. It is there when the project was made with
   `npm create basicjs`; `npx create-basicjs@latest update` brings it into another one (or take the file from `comp/`
   of https://github.com/bug7a/js-components).
2. Load it in `ui/index.html`, after `components.min.js`:

   ```html
   <script src="comp/tooltip.js" type="text/javascript" charset="utf-8"></script>
   ```

3. Use it. In `createTopBar()`, after the Reload button:

   ```js
                   Tooltip({ target: btnReload, hintText: "Read the folder again", hintPosition: "bottom" });
   ```

- `SmartTable` uses it when it is there: a name cut with "…" is shown whole in a bubble.
- A component that extends another one (Ex: `email-field.js` extends `text-field.js`) loads after it. One whose
  header names files of a folder of its own name (`comp/<name>/`) needs that folder in `ui/comp/` too.
- A component file needs a basic.js at least as new as the one it was written for.

## The rules of the window

In the window, the page lives under the security policy of `tauri.conf.json` ([8. Security](08-security.md)):

- **Scripts only from the files of `ui/`.** A script from the web, `eval()` or `new Function()`, an `onclick="..."`
  text in HTML and a `<script>` made by code do not run. (A `<script>` written in `ui/index.html` itself runs: Tauri
  adds its hash to the policy when it builds the app.) Keep the code in the `.js` files: the project tests read them.
- **Pictures** from the files of `ui/` or from `data:` and `blob:` addresses (the icons of the page are `data:`
  texts); not from the web. **Fonts** from the files of `ui/` or `data:`.
- **Calls** go to Rust only: a `fetch()` to the web is stopped. Call the web from Rust, or open the policy for that
  one address, if that service accepts calls from other sites (chapter 8).
- A browser has no such policy: a thing that works through Live Server can be stopped in the window. The window
  check is the proof ([9. Tests and checks](09-tests-and-checks.md)).

**In a browser** `Backend.isInApp()` is `false`, and every function of `Backend` gives a sample answer
(`Promise.resolve(...)`) instead of calling Rust. Keep it so for a function you add (chapter 4 does it for a
command), and call `window.__TAURI__` only in `ui/backend.js`: the page then also opens with no Rust at all.

## The size of the window

The window is 960 x 640 and never smaller than 820 x 420 (`tauri.conf.json`). The page is always the whole window,
and the template places its parts with `"100%"` and `calc()`, so the table grows and shrinks with it. What can not
follow by itself is fitted at every change of the size, in the function that `start()` gives to `page.onResize()`:
`fitCrumbs()` collapses the path, `fitColumns()` gives the name column the width that is left.

A third one hides the biggest file in a narrow window. Add `fitStatusBar();` to that function, and once more after
`createStatusBar();` in `start()` (for the first size):

```js
// At the top, with the other constants:
const WIDE_STATUS_WIDTH = 900; // px: a narrower window does not show the biggest file

// Before createStatusBar(): a narrow window keeps the counts and the speed
const fitStatusBar = function () {
    lblBiggest.visible = (page.width >= WIDE_STATUS_WIDTH) ? 1 : 0;
};
```

## No npm, no bundler

The files of `ui/` are used as they are. A library you want is one more file: its build that is one `.js` file and
makes a global name (often `.min.js`, a "UMD" or "browser" build), in a folder of `ui/` (Ex: `lib`; the project tests
read only the `.js` files directly in `ui/`), loaded with a `<script src>` line before the files that use it. A
`<script>` with an address of the web (a CDN) is stopped by `cargo test` (chapter 9), and a library that comes only as
`import` modules needs a bundler. Often a crate in Rust does the same work (chapter 4).

## Next

[4. Commands](04-commands.md): the page asks, Rust answers. A command read line by line, and a new one of your own.
