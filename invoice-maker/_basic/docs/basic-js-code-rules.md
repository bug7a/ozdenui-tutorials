# How code is written with basic.js

Code written with basic.js must **read like plain text**: read from top to bottom, with no need for an explanation, it says what it does. Writing it should be a pleasure. (Bugra, 2026-10-23)

These rules hold for components, pages, templates and projects. When a rule fights with correctness or speed, correctness wins, and a `// WHY:` line says the reason (see "Balance").

---

## 1. Names say what they do

- A function is a verb: `setSelected`, `openMenu`, `refreshRows`, `showMessage`. A variable is a thing: `selectedRow`, `menuWidth`.
- A question about a state starts with `is` / `has`: `isOpen`, `hasBadge`, `isVertical`.
- A function that takes something back says what: `cancelClose`, `stopAutoPlay`, `removeKeyEvent`.
- No abbreviations (`clr`, `tmp`, `cnt`, `idx`). The prefixes of the house stay: `lbl`, `btn`, `ico`, `box`, `grp`.
- One letter only in a short loop (`i`) or a very short callback.

## 2. Use the language of basic.js

- Properties go into the props object: `Label({ text: "Save", fontSize: 14, bold: 1 })`, not five `elem.style` lines after it.
- What basic.js has a name for is not written with `elem.style`: `css`, `cursor`, `shrink`, `grow`, `ellipsis`, `lineHeight`, `boxShadow`, `zIndex`, `plainText`, `role`, `aria`, `tabIndex`, `show()` / `hide()`.
- Global things are registered through the box: `box.listenTo(window, ...)`, `box.onPageResize(...)`, `box.after(...)`, `box.every(...)`, `box.own(menu)`. Then no `remove()` has to be written.
- Objects added later: `createIn(box, function () { ... })`.
- "Is it on?" is `basic.isOn(value)`, not `(v == 1 || v === true)`.
- A `SmartButton` / `LightButton` with a text gets no `width`: it is as wide as its text, with the same space at its sides in every language. A fixed width needs a reason of the layout (Ex: it fills a column). When the text does not fit, take the width away; do not make the number larger.
- A text from a person or a server goes in with `plainText` (Label.text is HTML). The texts of a component (its `...Text` params, the texts of its items) are shown as plain text too; HTML only with `allowHtml: 1`, for the page's own texts.

## 3. A function does one job

- It is short; when it grows it is split into small parts with names (`buildRow`, `paintRow`, `moveIndicator`).
- The guard first, then the work: an early return (`if (box.enabled != 1) return;`), not an `if` inside an `if`.
- One thought per line. A long one-liner (more than one `;`, or nested ternaries) is split.
- A ternary only for a simple choice: `color = isOn ? onColor : offColor`. No nested ternaries.

## 4. Every file has the same structure

- The section markers stay: `// *** PRIVATE VARIABLES:`, `// *** PRIVATE FUNCTIONS:`, `// *** PUBLIC FUNCTIONS:`, `// *** OBJECT VIEW:`, `// *** OBJECT INIT CODE:`, `// *** STYLE PACKAGES:`.
- The objects of the view have their notes: `// BOX:`, `// GROUP:`, `// LABEL:`, `// ICON:`.
- The objects in a group are written one indent further in, so the tree reads from the shape of the code:
  ```js
  box.header = HGroup({ hug: 1, gap: 8, align: "left center" });
      box.icon = Icon({ width: 24, height: 24 });
      box.lblTitle = Label({ text: "Orders", bold: 1 });
  endGroup();
  ```
- A component changes a value later with `setX()`; the setter calls only the drawing function it needs, as in the component template. The names of the drawing functions say their job:
  - `createItems()`: the objects made from the data are made again; a single one with `createItem()`, so `addItem()` does not make the others again.
  - `applyContent()`: the texts, the icon, the badge.
  - `paint()`: the look of the state (hover, selected, disabled). It measures nothing.
  - `refreshLayout()`: what depends on the sizes (it measures; `onResize` / `onPageResize` call it, not `paint()`).
  - `drawAll()`: all of them (the first drawing and `box.refresh()`).
  - When a change touches more than the look (Tabs: the indicator, the panel, the Tab order), one function shows all of it (`showActiveTab()`), so no setter can forget a part.
  - A property (Ex: `tabIndex`) is written by one function only.

## 5. Comments say WHY

- The code already says WHAT it does. When code needs a comment, the comment says why: which problem it solves (`// WHY: ...`).
- When a piece of code asks for an explanation, first make it simpler or move it into a function with a name; a comment is the last resort.
- No date, no person and no story in a code comment (`(the user, 2026-11-05)`, `it was blue`, `the old sample`): they go into the docs of the project and the commit message. An old dated comment is not a model; it is cleaned when the code is touched. A note that points somewhere (`NEW PROJECTS: use ...`) stays, without a date. The house header at the top of a file (`Started Date`) is outside this rule. (Bugra, 2026-11-06)
- A usage example (`// USAGE: tabs.setValue("open")`) is one line right under the setter.

## 6. Numbers and colors have names

- No magic numbers: `const ROW_HEIGHT = 28;` or `style.row.height`. Colors are in the style package.
- Times have names too: `box.after(box.fadeDuration * 1000, ...)`, not `after(170, ...)`.

## 7. Repetition and abstraction

- The same 3 or more lines in three places become a small helper (`makeIconButton(svg, label)`).
- Two repetitions make no abstraction; readable comes before abstract.
- The name of a helper never meets a basic.js function or a global name (`MyPage.createButton`, not `const createButton`).

## 8. Clear, not clever

- Two lines of clear code, not one short trick nobody understands.
- When a way that surprises the reader is needed (a forced reflow, a browser bug), one `// WHY:` line says so.

## 9. The names of component params

The params of a component have the names of the rest of the kit: a person who writes a page does not look for a name when going from one component to another. A new component and a new param follow this table. (Bugra, 2026-11-08)

| What | Name | Not |
|---|---|---|
| The value of a control | `value`; a list of numbers `values`; a check box, a radio button `checked`. Its range: `minValue`, `maxValue`, `step` | `inputValue`, `currentValue` |
| A text that is shown | `...Text`: `titleText`, `labelText`, `messageText`, `descriptionText`, `emptyText` | `title`, `message`, `text` |
| The hint of a field | `placeholder` (the name of HTML) | `placeholderText` |
| The name a screen reader reads | `ariaLabel` | the `title` of an iframe |
| On / off (0 / 1) | a plain adjective: `enabled`, `required`, `multiple`, `animated`, `selected`, `checked` | `isRequired`, `isEnabled`, the opposite `disabled` |
| A part that is there or not | `show...`: `showSearch`, `showTooltip`, `showClearIcon`, `showUnit`, `showDescription` | `create...`, `is...Enabled`, `hover` |
| Your own view | `create...View: function (item, row, self)` | |
| A picture, an icon | `...IconFile` (with one icon: `iconFile`); its setter is `set...Icon()` | `...Icon` |
| A length limit | `maxLength`, `minLength` (the names of HTML, with the same meaning: at most, at least) | `maxChar`, `minChar` |
| A bold text | `...Bold: 1` (`titleBold`, `labelBold`) | `labelBoldFont` |
| The color of a state (in flat params) | the state first: `hover...`, `focus...` (while typing, with the keyboard), `pressed...`, `selected...` (a chosen item) | `selected...` for typing |
| The value changed | `onChange(self)`: when the value really changed, also by a plain `setValue()`. Not while it is made and not with `silent: 1`. Three older components that never call it from `setValue()` (TextField and the fields made from it, Slider, JsonEditor) say so in the comment of their `onChange` | `onEdit`, `onValueChange` |
| An event | `onXxx(self, ...)`: the first argument is `self` | |
| The look | `styleName` + `style` (`Comp.styles`). The ones whose colors follow the system with `"auto"` (GraphBox, Toast): `theme` (`basic.resolveTheme`) | |
| A change later | `setX()`, with the whole name of the param: `setValue`, `setRequired`, `setMaxLength`, `setTitleText`, `setLabelText` (the setter of a picture: `set...Icon()`) | `setInputValue`, `setTitle` for `titleText`, `setText` for `labelText` |
| An item of a list (items, sections, steps, nodes, options) | `key` (its identity), `text` (the text that is seen), `description` (its second, small text), `iconFile`, `enabled: 0` (can not be chosen or opened) | `title`, `label`, `labelText`, `titleText`, `desc`, `note`, `id`, `disabled` |
| An option of a form control (SelectBox, TinySelect) | the names of the HTML `<option>`: `value`, `label`, `disabled` | `id` |

- The look of a part keeps the name of the part (`style.title`, `style.desc`, `style.note`), also when the name of the data changes. The columns of a table (`title`), the series of a chart (`label`) and the fields of PropertyPanel (`label`, `value`) use the settled names of their own field.
- A param never takes the name of a basic.js setter (`text`, `color`, `html`, `title`, `visible`, `zoom`...). A component whose box is the field itself (SearchInput) gives `color`, `border` and `round` to the box on purpose.

---

## Balance (where the rules bend)

- **Correctness and speed:** a behavior of the browser (pointer-events, reflow, the clipping of flex) may need special code. Write it, with a `WHY:` line.
- **Tools** (a designer, test pages, scripts): the same rules, with denser insides where needed; long one-liners are still split.
- **Old code:** it is brought to these rules when it is touched, not all at once. A "clean-up" that changes a behavior is a job of its own, with a test.
- **When a rule makes something really hard,** say so in the report; do not break it in silence.

## A short check (before the code is done)

1. Do I understand a line when I read it, or do I look for a comment?
2. Does basic.js have a name for what I wrote with `elem.style`?
3. Is there a long line, a nested ternary or a number without a name left?
4. Did I register global things through the box (`listenTo`, `after`, `own`)?
5. Do my comments say WHY (not the date, the person or the story)?
6. Does the name of a new param follow the table of part 9?
