# SelectBox

Dropdown select for single or multiple selection, with select all and clear.

- file: `_basic/comp/select-box.js`
- needs: `_basic/comp/search-input.js`
- uses when loaded: `_basic/comp/item-list.js` (createItemView: your own rows)
- examples: `_basic/examples/select-box.htm`, `_basic/examples/select-box-2-item-view.htm`, `_basic/examples/select-box-ozden-item.htm`, `_basic/examples/select-box-ozden-text.htm`, `_basic/examples/select-box-ozden-dark-text.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## SelectBox

`_basic/comp/select-box.js` v26.12

Params:

- `key: "0"`
- `width: 240`
- `height: 44`
- `options: []`: [{ value, label, description, iconFile, group, disabled }] or ["A", "B"]
- `value: null`: Single: a value or null. Multiple: [values]
- `multiple: 0`
- `searchable: "auto"`: 1, 0, "auto" (more than autoSearchCount options)
- `autoSearchCount: 8`
- `clearable: 0`: 1: Clear button in the field
- `closeOnSelect: null`: null: 1 for single, 0 for multiple
- `showSelectAll: 1`: Multiple: "Select all" and "Clear" buttons
- `placeholder: "Select..."`
- `searchPlaceholder: "Search..."`
- `emptyText: "No results"`
- `selectAllText: "Select all"`
- `clearText: "Clear"`
- `moreText: "+{count}"`: Multiple: field text when many are selected. Ex: "Apple, Banana +3"
- `fieldLabelCount: 2`: Multiple: how many labels are written in the field
- `panelMinWidth: 220`
- `panelMaxHeight: 320`
- `maxRenderCount: 300`
- `enabled: 1`
- `useScrollBar: 1`: basic/scroll-bar.js on the list (load it first). 0: the scrollbar of the browser (hidden by basic.css in Chrome).
- `useSearchInput: 1`: 1: the search box is a SearchInput when _basic/comp/search-input.js is loaded first (style.searchInput). 0: the own input (style.search)
- `fullHeightList: 0`: 1: the list opens from the top of the page to its bottom, as wide as the field, at its left. (box.setFullHeightList())
- `scale: null`: Multiplies every size. null: basic.uiScale (1, or 1 / page.zoom on a fitted page). (Only at create time)
- `ariaLabel: ""`
- `createItemView: null`: function (option, row, self) { ... } Your own rows: the list is an ItemList (load _basic/comp/item-list.js first). Its look: style.itemList
- `createValueView: null`: function (option, field, self) { ... } Your own view of the selected option in the field (single selection)
- `onChange: function (self)`: self.value, self.getSelectedOptions()
- `onOpen: function (self)`
- `onClose: function (self)`
- `onSearch: null`: function (self, text) { } The page searches (a server, a big list): called when the list opens and when its search text changes; the box shows self.options as they are (no search of its own) and the page gives the matches with setOptions(). Searchable then.
- `styleName: "light"`: "light" ("classic": its old name), "dark", "ozden", "ozdenDark", "minimal", "minimalDark" or a name added to SelectBox.styles
- `style: { field, fieldHover, fieldFocus, focus, fieldText, fieldOption, placeholder, arrow, panel, searchInput, search, option, optionActive, optionSelected, optionDisabled, description, group, highlight, empty, footerButton, divider, disabled, itemListStyleName, itemList, scrollBar }`: Light style package (default)

Functions: `open(startText = "")`, `close()`, `toggle()`, `isOpen()`, `setValue(value, silent = 0)`, `getValue()`, `getSelectedOptions()`, `setOptions(options, silent = 1)`, `clear(silent = 0)`, `setEnabled(enabled)`, `setPlaceholder(text)`, `focus()`, `setFullHeightList(value)`

Style packages: `light`, `dark`, `classic`, `ozden`, `ozdenDark`, `minimal`, `minimalDark`

## Notes of its source

```text
Select Box - v26.12

UI COMPONENT TEMPLATE
- A dropdown select: a field that opens a list (popup) under or above it.
- Single or multiple selection (multiple: 1). "Select all" and "Clear" for multiple.
- Search in the list (searchable: "auto" -> when there are more than 8 options). Matches are highlighted.
- The page searches (onSearch(self, text): a server, a list too big to give): it is called when the list opens and
  when its search text changes, and the page gives the matches with setOptions() (the box does not search them again).
- The search box is a SearchInput (_basic/comp/search-input.js, with its clear button) when that file is loaded
  before this one (useSearchInput: 1). Its look: style.searchInput (the params of SearchInput). Without it the
  search box is an own input (its look: style.search).
- The list at the full height of the page (fullHeightList: 1): as wide as the field, at its left, from the top
  of the page to its bottom, and it stays that high when a search leaves a few rows.
  A resize of the page places it again (the normal list closes).
- Options can have a description, an icon, a group title and can be disabled.
- style.optionSelected.canSelectAgain: 0 (ozden, ozdenDark): the selected row (single) can not be chosen again:
  no look under the mouse or the keys, the keys skip it, a click on it does nothing.
- An edge around the rows (style.option.border, borderColor; optionActive.borderColor, optionSelected.borderColor) and
  space between them (style.option.space): the minimal packages frame the row under the mouse and the selected one.
  optionSelected.tickSize: the tick of the selected row (16).
- Clear button in the field (clearable: 1).
- Keyboard: Enter / Space / ArrowDown opens. ArrowUp / ArrowDown / Home / End move, Enter selects,
  Escape closes, Tab closes. Typing on the closed field opens the search with the typed letter.
- The keyboard focus on the field (Tab, not a click): the edge of style.fieldFocus, or a 2 px line in the color of
  style.focus.ringColor (ozden, ozdenDark, the minimal packages).
- Accessibility: combobox + listbox roles, aria-expanded, aria-selected, aria-activedescendant.
- onChange is NOT called when the component is created or when the value is set with silent: 1.
- Big lists: Only the first "maxRenderCount" matches are drawn. (Search shows the others.)
- The list scrolls with basic/scroll-bar.js (useScrollBar: 1, style.scrollBar) when it is loaded before.
- Your own rows: createItemView(option, row, self) draws an option with your objects. The list is then a
  ItemList (load _basic/comp/item-list.js before this file; without it: a warning and the normal rows).
  The search box, the keyboard, single / multiple, disabled options and onChange work the same.
  (Not in this mode: the group titles, the highlight of the search and maxRenderCount.) The list: box.itemList.
  The search finds the label, the description, the group and option.searchText (Turkish letters without marks).
- Your own field: createValueView(option, field, self) draws the selected option in the field with your
  objects (single selection; the placeholder and the multiple text stay as they are).
- Style packages: "light" (default; the old name "classic" works too), "dark", "ozden" (a package of params: 350 x 50, a search box, the list goes down to the bottom of the page),
  "ozdenDark" (the same on a dark page). Select with styleName. (SelectBox.styles)
  NEW PROJECTS: use "light" (the default) on a light page and "dark" on a dark page, the
  looks of _basic/examples/select-box.htm, unless the user asks for another look ("ozden" / "ozdenDark" only when
  asked).
- scale: multiplies every size (the style, width / height / panelMinWidth / panelMaxHeight, the spaces in the
  code, the search box, the rows, the checks). Its default is basic.uiScale: on a page fitted with page.fit()
  (basic.uiScale = 1 / page.zoom) the field and its list keep their size on the screen. The objects of
  createItemView / createValueView are yours: multiply their sizes with self.scale (Ex: fontSize: 16 * self.scale).
  (Needs basic.js v26.11.01 for a scale other than 1.)

OPTION: { value, label, description, iconFile, group, disabled }
- A string or a number is also accepted: "Apple" -> { value: "Apple", label: "Apple" }

USAGE:
const fruit = SelectBox({
    width: 260,
    options: ["Apple", "Banana", { value: "cherry", label: "Cherry", description: "Red and sweet" }],
    value: "Banana",
    clearable: 1,
    onChange: (self) => println(self.value),
});
fruit.setValue("cherry");               // onChange is called
fruit.setValue("Apple", 1);             // silent: onChange is not called
const skills = SelectBox({ multiple: 1, options: ["JS", "CSS", "SQL"], value: ["JS"] });
skills.getSelectedOptions();            // [{ value: "JS", label: "JS", ... }]

// Your own rows and field (load _basic/comp/item-list.js first). The other keys of an option stay on it.
const country = SelectBox({
    styleName: "ozden",
    options: [{ value: "TR", label: "Türkiye", code: "+90", searchText: "Turkey" }, { value: "DE", label: "Germany", code: "+49" }],
    value: "TR",
    createItemView: function (option, row, self) {    // Objects created here go into the row (an HGroup).
        Label({ plainText: option.code, fontSize: 16 });
        Label({ plainText: option.label, fontSize: 20 });
    },
    createValueView: function (option, field, self) { // Objects created here go into the field (an HGroup).
        Label({ plainText: option.code + " " + option.label, fontSize: 20 });
    },
});
```
