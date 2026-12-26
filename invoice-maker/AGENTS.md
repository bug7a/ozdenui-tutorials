# Instructions for AI coding tools

This is a web app made with **basic.js**: the whole interface is built in plain JavaScript. There is no HTML markup in the body, no CSS authoring, no virtual DOM, no package.json and no build step while developing. Answer in the language of the user.

## How the invoice is counted (the decisions of the shop owner)

These rules are decided. Do not change them, and do not make a change that changes what they give.

1. **Every line:** how many x the price of one, rounded to the cent. Half a cent goes up.
2. **Then the lines are added:** all the labor lines into one sum, all the part lines into another.
3. **The discount** is a percent of all the labor, as one sum, rounded to the cent (half up). It never comes off the parts: the shop pays for the parts itself.
4. **The sales tax** is 8.25% of all the parts, as one sum, rounded to the cent (half up). Labor is never taxed. The tax is on the parts at their full price.
5. **Total** = labor + parts - discount + tax.
6. **Every line is Labor or Part, chosen by the owner.** A new line has no type; it says so in red, and the invoice is not printed until every line that has something written in it has its type (the Print button and the print keys of the browser). `Invoice.needsKind()`.

Money is counted in whole numbers only (cents, and hundredths for a quantity, a price or a percent), never with numbers that have decimals: `Invoice.toHundredths()` and `Invoice.divideHalfUp()` in `app/invoice-data.js`.

The tests keep these rules: `node --test tests/`. `tests/invoice-totals.test.js` holds the invoice the owner worked out on paper (total $134.63). `tests/invoice-pencil.test.js` counts 100,000 made-up invoices a second way, with whole numbers only and no code of the app, and every amount must be the same. A change that makes a test fail is wrong. Do not change the test to make it pass.

## The paper (the decisions of the shop owner)

The paper is a design of its own: US Letter sheets, and the screen shows the same sheets the printer gets (`app/invoice-paper.js`).

1. **Every sheet** has a margin on all four sides, the names of the columns, the number of the invoice, and which sheet it is ("Page 2 of 3").
2. **A line is never cut in two.** Each line is measured and goes whole onto one sheet.
3. **The total never stands on a sheet alone:** at least two lines go with it. The note and the tax line always stay with the totals.
4. **A short invoice stays on one sheet.**

The sheets are cut by `Paper.planSheets()` and `Paper.paginate()`, not by the printer. Check a change by printing to PDF with 3, 20, 38 and 90 lines (long descriptions too), and look at every sheet.

## Every invoice is kept, and a printed invoice is a document (the decisions of the shop owner)

1. **Every invoice is kept** in the book (`app/invoice-book.js`, the browser key `invoice-maker.book.v3`). New starts the next invoice; the one before it stays. Nothing is ever deleted.
2. **The list:** number, customer, date, total, the newest on top. A few letters of the name find a customer; a click opens the invoice.
3. **A printed invoice is a document. It can never change again:** not by typing, not by a new address of the shop, not by a new rule in a later version. When it is printed (the Print button, or the print keys of the browser), every text of its paper is written out and kept (`Book.markPrinted()`, `record.printed.document`). The paper of a printed invoice is drawn only from that document: it is never counted again, never filled from the shop, never moved to a new form of data. Do not change a stored document, and do not write code that reads anything else for a printed invoice.
4. **To change a printed invoice, a copy is made** with a new number (`Book.addCopy()`). The copy is a draft.
5. **What the browser kept before stays there.** A new version reads an old key and never writes or removes it (`invoice-maker.invoice.v2`, `invoice-maker.invoice`). A new form of data gets a new key, and moves the old data into it.

`tests/invoice-book.test.js` keeps these rules.

## Where things are

- `index.htm`: loads the library, the components and the app files, in that order.
- `app/`: the code of the app. New files go here. Each new file gets a `<script>` line in `index.htm`.
- `assets/`: the pictures and files of the app.
- `_basic/`: the library and its references. **Never change anything in `_basic/`**: an update replaces the folder. A component of your own goes to `app/`.

## Before you write code

1. Read `_basic/docs/basic-js-core.md` and `_basic/docs/basic-js-code-rules.md`.
2. **A component for a control, plain objects for the view.** A control with behavior that is hard to get right (a field, a choice, a dialog, a bubble, tabs, a table, a list with selection and keys, a picker, a page that scrolls): find its ready component in `_basic/docs/component-index.md`; its keys, focus and states are done and tested. The rest (the layout, cards, headers, texts, pictures, a view of the project's own, things repeated many times): plain basic.js objects, `Box`, `Label`, `Icon`, `HGroup` / `VGroup`. They are lighter and take any look. A component that needs many `style` keys to look as the page wants is the wrong piece: draw that part with plain objects. A plain object that can be pressed: `clickable: 1`, `cursor: "pointer"`, `role: "button"`, `tabIndex: 0`, Enter / Space in `on("keydown")`, and a look under the mouse (or a `LightButton`).
3. **For a component: read `_basic/docs/api/<name>.md` before you use it** (Ex: `_basic/docs/api/select-box.md`): the files it needs, its params with their defaults, its setters, its style packages, its notes and a usage, in about 4 KB. Never invent a param. Its source in `_basic/comp/` is many times longer: open it only to make your own version. For a whole page with it, open an example of its list in `_basic/examples/`: the examples use the same paths as `index.htm`, so their code works in this project as it is.
4. **A new app that people work in (it manages data, an admin panel, a dashboard, an editor): suggest the minimal look to the user before the first screen.** "The look" below says when, what to ask and how it is used.

More: `_basic/docs/basic-js-components.md` (how a component is made), `_basic/docs/component-template.js` (a starting point), `_basic/docs/handbook/` (every object and property), `_basic/docs/what-is-new.md`.

## Adding a component

Add a `<script>` line to `index.htm` for the component and for every file in its `needs` list, with the needed files first. The files of "uses when loaded" are only for the feature they name (here: the bubble of the `ask` of a SmartButton); load them first too:

```html
<script src="_basic/comp/tooltip.js" type="text/javascript" charset="utf-8"></script>
<script src="_basic/comp/smart-button.js" type="text/javascript" charset="utf-8"></script>
```

Pages load the source files (`name.js`). Components have no `.min.js` files.

## A component that lacks something

First look in `_basic/docs/api/name.md`: a param, an event (Ex: `onCellCreate`) or a `style` key may do it already. When the part is a view, not a control, it is often simpler to draw it with plain objects. When it is a control and none of them does it, make your own version of the component, and add the feature there:

1. Copy `_basic/comp/tiny-table.js` to `app/comp/tiny-table-plus.js` (a name that says what it adds).
2. In the copy, replace the name everywhere: `TinyTable` → `TinyTablePlus` (this also renames `TinyTableDefaults` and `TinyTable.styles`).
3. In `index.htm`, load the copy instead of the original, after the files it needs.
4. Change the copy, and use `TinyTablePlus` in the app.

Never change the file in `_basic/`: an update replaces it. Your copy keeps working after an update, but it does not get its fixes: change only what the feature needs.

## Rules that are easy to miss

- `const start = function () {}` is the entry point. basic.js creates the global `page` and then calls it. `loop()` runs every second when it exists.
- Objects: `Box`, `Label`, `Button`, `Input`, `Icon`. Arguments: `(left, top, width, height, { props })`, or only `{ props }`.
- Every `startBox()` needs its `endBox()`, every `HGroup()` / `VGroup()` needs its `endGroup()`.
- **Only a Box or a group holds other objects.** Nothing is created inside a Button, Label, Input or Icon.
- **`page` never scrolls.** A page or a part that scrolls is a `ScrollArea` (load `_basic/comp/scroll-area.js`): `ScrollArea({ align: "center top", gap: 20, padding: [16, 40] });` ... `endGroup();`. On the page it fills the window; in a group it takes the room the other objects leave. Its scroll bar comes with it. Objects added later go into `area.content`.
- **An array of `padding` or `border` starts with the sides, not in the order of CSS:** `[x, y]` or `[left, top, right, bottom]`. A pill: `padding: [12, 4]` (12 at the sides).
- A Box with `height: "auto"` does not grow with its children. Use a group for that.
- **In a plain Box every object needs its place:** `left: 0, top: 0`. Without it the object is made outside the box and nobody sees it, also a component (an `ItemList` in a `startBox()`). A group places its objects itself.
- A group clips its content. Around things that move or lift, use `clipContent: 0`.
- **A group with a fixed height cuts what is taller than it.** Give a row `height: "auto"`, or give its objects a height that fits. A SmartButton is 44 px high: in a 40 px row give it `height: 40`.
- **The page must work from 360 px wide.** Do not use a fixed width for a card or a page column: use `width: "100%"` with `css: { maxWidth: "480px" }`, and keep the side padding small (16 px).
- **A group is 100% wide and 100% high by default.** Inside a row it pushes its neighbours out of the screen, and nothing warns you. Always give a group in a row its width. To take the free space of a row: `VGroup({ width: 0, height: "auto", grow: 1, align: "left top", css: { minWidth: "0px" } })`, with its text at `width: "100%"`. Not `width: "auto"` there: such a group never gets narrower than its text, so a long text stays in one line and pushes the next objects out of the row.
- Use `hug: 1` for a group as big as its content.
- A Box of your own that scrolls uses `scrollY: 1` / `scrollX: 1`, never `overflow` in `css`.
- Use the props of basic.js (`color`, `textColor`, `round`, `border`), not `elem.style`.
- **An object made after `start()` (a new row of a list, the answer to a click) needs `createIn(box, function () { ... })`.** Without it the object goes onto `page`, not into your list: over the top left corner of the page, or outside the screen. Nothing warns you.
- **Change a component with its setter, not with its property:** `button.setTone("cyan")`, `button.setLabelText("Save")`. `button.tone = "cyan"` keeps the value but the screen stays the same. The setters are in the "Functions" line of `_basic/docs/api/name.md`. The basic objects are the other way: `label.text = "Saved"`, `box.color = "white"`.
- **`text` is HTML.** What a person typed or a server sent (a name, a message, a task) goes in with `plainText`: `Label({ plainText: task.text })`, `label.plainText = task.text`. In `text`, a typed `<b>` changes the page, and an `<img onerror=...>` runs as code. The text params of the components are plain text already.
- Bold text is `bold: 1`. A prop basic.js does not know (`fontWeight: "bold"`) changes nothing and gives no error.
  `lineHeight` is px (`22`); a ratio is a text (`"1.45"`): `1.45` puts the lines on each other.
- **A mouse or a pointer event of a Box is `box.on("pointerdown", fn)`**, not `box.elem.addEventListener(...)`: a Box lets the mouse through until it is `clickable: 1` (`on()` does it), and the event never comes. The keyboard works, so a check with keys does not find it: try a drag with a mouse.
- Do not name your helpers like basic.js globals (`Box`, `Label`, `random`...). Keep them on an object: `App.createRow()`.
- Do not write a closing script tag as plain text inside an inline script.

- Write the texts of the app in the language of the user, also the texts a component shows by default. Ex: `Dialog.confirm` takes `confirmText` and `cancelText`.
- **A text you do not give is shown with its sample value:** a `SmartButton` says "Button", a `TextField` has the title "INPUT NAME" and the placeholder "input value". Give every text, or `""` for none: `labelText: ""` with an `ariaLabel` is an icon button, `titleText: ""` is a field without a title. A `TextField` also stops at 30 letters: `maxLength: 0` has no limit. The samples of a `PhoneField` (`+90`, `TR`) and a `CurrencyField` (`TL`) are Turkish: give the country and the currency of the people who use the page (`countryCode`, `phoneMask`, `unitText`).

## Speed: make once, then hide and show

Making objects is the slow part of a page; showing and hiding them is fast.

- **A view that is opened again is shown, not made again**, unless it must be new: make it once and hide / show it (its scroll, its filter and what was typed stay). Make it again at every open when its content must be fresh (a cart, the details of the chosen record, a page of a panel that reads its data again), or remove the closed ones when the views are many and heavy. How to show and hide is your choice: `visible` on your own boxes, or a `PageControl` when the views go with tabs and slide or swipe (`startPage(key)` ... `endPage()`, `pages.open(key)`; `transition: "none"`: at once; `height: "auto"` in a `ScrollArea`: the whole window scrolls; `mouseSwipe: 0` over cards and lists; a page made again at every open: `startPage(key)` in its `onChange`). A heavy view that few visits open can be made at its first open.
- **When one view takes the place of another (the steps of a form, the pages of an app), put the keyboard focus into the new one:** `list.focusItem(key)`, `field.input.focus()`, `elem.focus()` on its first control. The control that was pressed is hidden now, and without this the next key does nothing.
- **A search or a filter never makes the objects again.** Make every item once, then hide the ones that do not match: `ItemList.search(text)` and `ItemList.setItemFilter(fn)` (a scope, a status), `visible` on your own cards and groups, a new count in the text of its label. Not `setItems()`, `setRows()` or a loop that removes and creates on every key.
- **A button repeated many times** (in every card or row of a long list): `LightButton`, not `SmartButton`. It has the looks and the tones of SmartButton (`tone: "cyan"`, `styleName: "ozden"`, `"ozdenDark"`, `"minimal"`), but it is only a group with an icon and a label: its hover, its press and its keyboard ring are one CSS rule for the page, and a look is made once and shared (150 in 8 ms, 150 SmartButtons in 13.5 ms). Smaller, for a list: `style: { fontSize: 15, iconSize: 30, padding: 10 }`. Or the click of the list itself (`ItemList` `onItemClick`, `SmartTable` `onSelect`). A single button stays a `SmartButton`.
- **A long list of rows:** `DataTable` (rows of any height, the better look) and `SmartTable` (millions of rows, very many columns) make only the rows near the scroll, so 10 000 rows cost what 30 do. A filter of the page (a scope, a status): `DataTable.setRowFilter(fn)` (with `search(text)`), `SmartTable.setItemDataList(list)` with the matching records.

## The page answers the mouse

- **A look under the mouse is `box.onHoverChange(function (self, isOver) { ... })`**, never `mouseover` / `mouseout`, and in CSS `@media (hover: hover) { .row:hover { ... } }`: a phone sends the events of a mouse after a tap too, and the object stays in that look until the next tap somewhere else.
- Tiles and cards that open something show it under the mouse and while pressed, small and short (about 0.2 s, a few percent of their size). `ItemList` tiles: `style.tile.hoverIconScale: 1.08`, `tile.pressedIconScale: 0.92`, a color in `tile.hover` (a tile takes `style.tile.hover`, not `style.hover`) and `style.row.round` for its corners. `LightButton` has it already.

## Default components

The `styleName` of this list is the one of the default look. In the minimal look ("The look", below) every component takes the name of that look instead.

- A button: `SmartButton`. **Use the default look: give no `styleName`** (it is `ozden`: a gray surface, a thin edge, a darker line at the bottom).
  - Its color is `tone`: the main action of a screen `tone: "cyan"`, a delete `tone: "orange"`; also `yellow` (look first), `green` (done), `blue` (details, help), `white`. (There is no `styleName: "primary"` / `"danger"` any more: the button stays gray.)
  - A quiet button in a list or a toolbar: `styleName: "ozden4"`. On a dark page: `ozdenDark` ... `ozden4Dark`, with the dark tones (`cyanDark`, `orangeDark`...).
  - `pill` and `outlined` are for status labels and for a design the user asks for, not for ordinary buttons. Their color comes from `tone` too.
  - The same button many times (a list, cards): `LightButton`, with the same `tone` (Speed, above). Beside a default `SmartButton` give it `styleName: "ozden"` (`"ozdenDark"` on a dark page): its own default, `light`, has no line at the bottom.
- A page or a part that scrolls: `ScrollArea`, with `styleName: "dark"` on a dark page.
- A check box, a radio button: `CheckBox`, `RadioButton` with their default look (`styleName: "light"`), or `"dark"` on a dark page.
- A table: `DataTable` with its default look (`styleName: "light"`), or `"dark"` on a dark page: rows of any height, only the rows near the scroll are made. Millions of rows or very many columns: `SmartTable`. A title sorts only when its column has `sortable: 1`.
- The details of a row beside its list or table: `SidePanel` with `showBackdrop: 0`. With its backdrop the next row can not be clicked while the panel is open; keep the backdrop for a form that must be finished first.
- A dialog: `Dialog` (`Dialog.confirm`, `Dialog.alert`, `Dialog.prompt`).
- A bubble or popover: `Tooltip`.
- A search box: `SearchInput` with `styleName: "ozden"`, or `"ozdenDark"` on a dark page.
- A text field: `TextField` and the fields made from it (`EmailField`, `PhoneField`, `PasswordField`, `UrlField`, `NumberField`, `CurrencyField`, `TextAreaField`) with the default `styleName` (`"light"`), or `"dark"` on a dark page.
- A list: `ItemList` with `styleName: "ozden"` (its default), or `"ozdenDark"` on a dark page.
- A dropdown select: `SelectBox` with its default look (`styleName: "light"`; its old name "classic" works too), or `"dark"` on a dark page.
- A chart: `GraphBox`, with `theme: "dark"` on a dark page.
- A slider: `Slider` with `styleName: "round"`, or `"roundDark"` on a dark page. Its range: `minValue`, `maxValue`, `step` (0 - 100 and 1 by default).
- A loading view: `LoadingScreen`.

## The look: light, dark, minimal, a main color

- **Light** is the default. **A dark page:** `page.color = "#141414"`, its cards `#1A1A19`, its texts `White(0.88)`, its lines `White(0.12)`, and the dark look of every component, as the list above names it.
- **The minimal look: suggest it for an app that people work in.** It is the second look of the kit: small controls (28 px high, a 13 px text), thin lines, no fills. Its fields, tables, lists, trees, tabs, tool bars and dialogs are drawn as one family, so they go together with no work, and more data fits on a screen.
  - **Suggest it** when the project is a tool for work: managing data (customers, orders, stock, records, a database), an admin panel, a dashboard, an editor, an app like a desktop program. Not for a landing page, a shop, a game, an app used mostly on a phone (28 px is small for a finger), or a project that has its look already: there, do not mention it.
  - **How:** once, before the first screen, in the language of the user, with one sentence that says why. Offer: A. minimal light · B. minimal dark, also as a colored theme: Night blue, Warm brown, Forest green, Deep teal · C. the default look (bigger and softer). Say that you recommend the minimal one; the user decides. Put it into the same message as your other questions. "Dark" or "light" alone is not an answer to it: both looks have both. When no one can answer, take the minimal look (light, or the tone of the request) and say so in your report, with the default look as the other choice.
  - **Light or dark, no color:** one constant for the whole app. It needs no other file.

```javascript
const LOOK = "minimal"; // a dark page: "minimalDark"
page.color = "#FFFFFF"; // "#1A1A19"
SmartButton({ styleName: LOOK, tone: "ink", labelText: "Save" }); // the main action; "inkDark"
SmartButton({ styleName: LOOK, labelText: "Cancel" });
SmartButton({ styleName: "minimalDanger", labelText: "Delete" }); // "minimalDangerDark"
DataTable({ styleName: LOOK, columns: [{ key: "name", title: "Name" }], rows: [{ id: 1, name: "Ada" }] });
LightButton({ styleName: LOOK, labelText: "Edit" }); // in every row of a list, "minimalDanger" for its delete
Toast.show({ theme: LOOK, messageText: "Saved" }); // a Toast and a GraphBox: theme, not styleName
```

  Your own plain objects: 13 px texts (a `Label` is 20 px when you give no `fontSize`), the text `Black(0.85)`, a quiet text `Black(0.55)`, a line `Black(0.2)`; on the dark page `White(0.88)`, `White(0.55)`, `White(0.18)`.
  - **A colored dark theme:** load `_basic/comp/minimal-accent.js`, then `_basic/comp/minimal-themes.js`, after the other components:

```javascript
const theme = MinimalThemes.use("nightBlue"); // the first line of start(): or "warmBrown", "forestGreen", "deepTeal"
page.color = theme.colors.ground;
SmartButton({ styleName: theme.styleName, tone: theme.styleName, labelText: "Save" }); // the main action
SmartButton({ styleName: theme.dangerStyleName, labelText: "Delete" }); // a LightButton takes the same names
DataTable({ styleName: theme.styleName, columns: [{ key: "name", title: "Name" }], rows: [{ id: 1, name: "Ada" }] });
Label({ text: "12 records", fontSize: 13, textColor: theme.colors.softText }); // your own objects: theme.colors
```

  All its colors are in `_basic/docs/api/minimal-themes.md`, a page with it in `_basic/examples/minimal-themes.htm`.
  - **A component whose "Style packages" line (`_basic/docs/api/name.md`) has no `minimal`** (`LeftMenu`, `SearchResults`, `TinySelect`...) does not match the others. (The fields made from `TextField` have it.) Take one that has it (a side menu: `ItemList` or `TreeView`; a choice: `SelectBox`), or draw that part with plain objects in the colors above.
- **A main color of the user's own** ("a green main color", `#1F7A5C`): the tones of the default look are fixed colors, so take the minimal look of the kit (small, made of lines) in that color. Load `_basic/comp/minimal-accent.js` after the other components, then:

```javascript
MinimalAccent.addPackages("brand", "#1F7A5C"); // the first line of start(): it makes "brand" and "brandDark"
SmartButton({ styleName: "brand", tone: "brand", labelText: "Save" }); // the main action
SmartButton({ styleName: "brand", labelText: "Cancel" });
CheckBox({ styleName: "brand", labelText: "Remember me" });
```

  Every component that has `minimal` in its style packages takes `styleName: "brand"` (a `Toast`, a `GraphBox`: `theme: "brand"`), on a dark page `"brandDark"`: give it to all of them, so the page has one look. The color must read on white (4.5:1): it is the text of a selected tab too; the dark one is made lighter by itself. A series of a `GraphBox` keeps its own color (give it `color`), and your own plain objects take the same color from a constant (`MAIN_COLOR`).
- Only one button in another color, on the default look: `style: { box: { color: "#C3DBCE" }, hover: { color: "#B5D0C1" } }`.

## Publish

`node _basic/tools/build.js` makes the ready site in `dist/`. It needs only Node.js. Publish the files inside `dist/`, and never change them by hand: the folder is made again at every run. Run it after the last change: it also checks `dist/` in Chrome.

- **What must not be published** (tests, tools, a sample photo) is named in `.distignore` at the root of the project, one name or path on a line: `tests/`, `*.psd`, `assets/board.jpg`. Hidden files (`.env`) are never copied.
- **An app for the home screen of a phone, or one that opens with no internet:** `node _basic/tools/build.js --installable`, once. It makes `manifest.webmanifest` (the name, the colors), `assets/icon.svg` (a letter: draw a real icon there, then run it again) and the pictures in `assets/icons/`; look at them. From then on every build keeps the files of the app on the phone and brings a new version by itself. Do not write a service worker or a manifest by hand. It works on the published address (https), not on 127.0.0.1. What the app gets from a service still needs the internet: say so on the page when it fails.
- A new version loads the page again when it is opened, or comes back to the screen, not while something is typed or a dialog is open. An app that would lose more than that (a game in the middle) takes the moment itself: `window.addEventListener("newversion", (event) => { event.preventDefault(); App.showUpdateButton(); })`, and its button calls `location.reload()`.

## Run and check

Pages that read files do not work from `file://`: the user serves the folder with `node _basic/tools/serve.js` (it prints the address).

**After every change run `node _basic/tools/check.js`.** It opens the page at 390 px and at 1200 px, and lists errors, missing files, and things that leave the screen or are cut. Fix every line it lists. Then read the pictures in `.check/` and look at them: the tool can not judge the design. A line of 1 px often looks pale or broken in a picture and is right on the page: when its color and size are right (`getComputedStyle`), go on.

An app with more than one view must tell the tool how to open them, or the other views are not checked:

```javascript
window.checkViews = {
    products: function () { App.showPage("products"); },
    settings: function () { App.showPage("settings"); },
};
```

Each view opens the page anew, with an empty `localStorage`. A timer of 3 seconds or more never comes there: a toast, or the question of a `SmartButton` with `ask`, is still in the picture (and a sample wait that long never ends: make it shorter). The picture is taken six seconds of the page later, so what moves by itself (a sample measure, a progress) is at its end by then: a view that shows its middle stops it there. The pictures show the window, not the whole page. A part that is lower on the page gets a view that scrolls to it: `orders: function () { App.pageArea.scrollToObject(App.table); }` (`App.pageArea` is the `ScrollArea` of the page). To measure something, write it in a view with `console.log()`: the report shows it. Pictures of your own tests go into a folder of `.check/`: the tool empties only its own.

**Say that something works only when you tried it.** A picture shows how a thing looks, not what it does, and a param you gave is not a proof. Do every verb of the request once (sort, search, save, delete...): a view of `checkViews` that presses the real thing, as the user will (`elem.click()` on the title of a column), then look at what changed. In your report, name what you did not try.

It checks every page, also the ones in folders. A page that can not be checked alone can say `<meta name="basic-check" content="skip">`.

The tool needs Chrome or Edge. When it can not run, run `node --check` on the files you changed, and tell the user that the page was not opened.
