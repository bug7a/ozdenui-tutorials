# The components

Each one: its file, the files it needs (load them first), the files it uses when they are loaded, its params and functions
(`api`: read this before you use it, in place of its source), and its examples.

## navigation

### Tabs

Tab bar with underline and pill variants, counts, badges, closable tabs, a vertical mode and optional panels.

- file: `_basic/comp/tabs.js`
- api: `_basic/docs/api/tabs.md`
- examples: `_basic/examples/tabs.htm`, `_basic/examples/tabs-2.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### TreeView

A tree of nested items with lazy branches, keyboard and type-ahead: a file explorer, a category tree, a menu or design tool layers.

- file: `_basic/comp/tree-view.js`
- api: `_basic/docs/api/tree-view.md`
- examples: `_basic/examples/tree-view.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### Breadcrumbs

Shows where the current page is in a hierarchy: Home / Products / Laptops. Light, dark and minimal themes.

- file: `_basic/comp/breadcrumbs.js`
- api: `_basic/docs/api/breadcrumbs.md`
- examples: `_basic/examples/breadcrumbs.htm`, `_basic/examples/media-view.htm`

### PageControl

Sliding or fading pages for wizards, carousels and app screens, with swipe, dots, arrows and auto play.

- file: `_basic/comp/page-control.js`
- api: `_basic/docs/api/page-control.md`
- examples: `_basic/examples/page-control.htm`

### SearchResults

The result list that opens under a search input, like an autocomplete or a command palette.

- file: `_basic/comp/search-results.js`
- needs: `_basic/comp/search-input.js`
- api: `_basic/docs/api/search-results.md`
- examples: `_basic/examples/search-results.htm`

### ActionTabBar

A bottom tab bar with a big round + button for the main action of the app; a line slides under the selected tab. For a mobile app with a 600 px design (page.fit(600, 800)): on a normal page its sizes are too big.

- file: `_basic/comp/action-tab-bar.js`
- api: `_basic/docs/api/action-tab-bar.md`
- examples: `_basic/examples/action-tab-bar.htm`

### AppBar

The top bar of a tab page of a mobile app: a title in the middle or at the left, a back and a menu button. For a mobile app with a 600 px design (page.fit(600, 800)): on a normal page its sizes are too big.

- file: `_basic/comp/app-bar.js`
- needs: `_basic/comp/smart-button.js`
- api: `_basic/docs/api/app-bar.md`
- examples: `_basic/examples/app-bar.htm`

### PageHeader

The header of a page that slides in over the tabs of a mobile app: a small back link over a big title. For a mobile app with a 600 px design (page.fit(600, 800)): on a normal page its sizes are too big.

- file: `_basic/comp/page-header.js`
- api: `_basic/docs/api/page-header.md`
- examples: `_basic/examples/page-header.htm`

### BottomBar

Mobile app bottom bar built from a JSON list of buttons, with badges; the name of the selected item next to it, over it for a moment or hidden, a color per item, keyboard ready.

- file: `_basic/comp/bottom-bar.js`
- needs: `_basic/comp/badge.js`
- api: `_basic/docs/api/bottom-bar.md`
- examples: `_basic/examples/bottom-bar.htm`, `_basic/examples/bottom-bar-2.htm`

### StepBar

The steps of a job in a row: a cart, an address, a payment. A step that is behind has a check mark and can be clicked to go back, the step of now is filled. For a history of what happened: TimeLine. Light, dark and minimal looks.

- file: `_basic/comp/step-bar.js`
- api: `_basic/docs/api/step-bar.md`
- examples: `_basic/examples/step-bar.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### LeftMenu

Icon side menu that opens on hover, or with a tap on touch screens; or a side bar that stays open (pinned). At the left or the right side of the window (side). Folders dropped on it, favorites and titles dragged into a new order, a second line under an item, a right click menu. Style packages: dark (default), light, minimal and minimalDark.

- file: `_basic/comp/left-menu.js`
- api: `_basic/docs/api/left-menu.md`
- examples: `_basic/examples/left-menu.htm`, `_basic/examples/left-menu-2.htm`, `_basic/examples/left-menu-3-minimal.htm`, `_basic/examples/left-menu-4-right.htm`, `_basic/examples/left-menu-5-sections.htm`, `_basic/examples/media-view.htm`

## actions

### ActionButton

Round floating action button in the corner of the screen; it opens a menu of actions. The new version of UIActionButton.

- file: `_basic/comp/action-button.js`
- api: `_basic/docs/api/action-button.md`
- examples: `_basic/examples/action-button.htm`

### ContextMenu

A simple menu that opens at the mouse point, with text or icon items (SVG icons take the text color) and submenus.

- file: `_basic/comp/context-menu.js`
- api: `_basic/docs/api/context-menu.md`
- examples: `_basic/examples/context-menu.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### MenuBar

The row of menus at the top of a window: File, Edit, View. Shortcuts, check marks, submenus and the arrow keys. Light and dark themes.

- file: `_basic/comp/menu-bar.js`
- needs: `_basic/comp/context-menu.js`
- api: `_basic/docs/api/menu-bar.md`
- examples: `_basic/examples/menu-bar.htm`, `_basic/examples/menu-bar-2.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### ToolBar

The row of small buttons of a window, under its menus: icons with a hint, lines between the groups, buttons that stay pressed, a button that opens a menu. What does not fit goes into a "..." menu. Shortcuts and the arrow keys. Light and dark themes.

- file: `_basic/comp/tool-bar.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/context-menu.js`, `_basic/comp/menu-bar.js`
- api: `_basic/docs/api/tool-bar.md`
- examples: `_basic/examples/tool-bar.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### SmartButton

The default button: an icon and a text (or one of them; an empty text makes an icon button). The look in three steps: styleName (the template: ozden ... ozden4, pill, outlined, ozdenDark-4Dark, light and dark (ozden2, ozden2Dark), minimal, minimalDark), tone (white, cyan, orange, yellow, green, blue, and blueDark... for a dark page) and style (your own colors: the color and the color under the mouse; pressed, it gets darker by itself). A waiting clock or dots while a job runs, and a two-click ask with a bubble.

- file: `_basic/comp/smart-button.js`
- uses when loaded: `_basic/comp/tooltip.js` (ask: the question in a bubble (without it only the orange button))
- api: `_basic/docs/api/smart-button.md`
- examples: `_basic/examples/smart-button.htm`, `_basic/examples/smart-button-3-ozden.htm`, `_basic/examples/smart-button-alternatif.htm`, `_basic/examples/smart-button-4-dark.htm`, `_basic/examples/smart-button-5-features.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### LightButton

A light button for the things that are many: a button in every card or row of a long list. It looks like SmartButton and takes its tones (white, cyan, orange... and the dark ones), but it is only a group with an icon and a label: its hover, its press and its keyboard ring are one CSS rule for the page, and a look is made once and shared. 150 are made in about 8 ms (150 SmartButtons: 13.5 ms). Style packages: light, dark, ozden and ozdenDark (with a line at the bottom), minimal and minimalDark (28 px, for the rows of a data app). A single button stays a SmartButton.

- file: `_basic/comp/light-button.js`
- api: `_basic/docs/api/light-button.md`
- examples: `_basic/examples/light-button.htm`, `_basic/examples/minimal-themes.htm`

### HoldToConfirmButton

A button that runs only after it is pressed and held; for risky actions like delete.

- file: `_basic/comp/hold-to-confirm-button.js`
- api: `_basic/docs/api/hold-to-confirm-button.md`
- examples: `_basic/examples/hold-to-confirm-button.htm`

## selection

### Filters

A filter menu: a button and a panel with a search field, groups of check boxes, the number of the selected options and Clear all. In the page or as a popup.

- file: `_basic/comp/filters.js`
- uses when loaded: `_basic/comp/search-input.js` (the look of the search box), `_basic/comp/check-box.js` (the look of the options)
- api: `_basic/docs/api/filters.md`
- examples: `_basic/examples/filters.htm`

### ItemList

A list of items with an icon, a title and a description (or your own rows): vertical, horizontal or grid, single or multiple selection, section titles, search and keyboard; a picture gallery; a pressed flash and animated add / remove.

- file: `_basic/comp/item-list.js`
- uses when loaded: `_basic/comp/search-input.js` (showSearch: 1)
- api: `_basic/docs/api/item-list.md`
- examples: `_basic/examples/item-list.htm`, `_basic/examples/item-list-2.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### SelectBox

Dropdown select for single or multiple selection, with select all and clear.

- file: `_basic/comp/select-box.js`
- needs: `_basic/comp/search-input.js`
- uses when loaded: `_basic/comp/item-list.js` (createItemView: your own rows)
- api: `_basic/docs/api/select-box.md`
- examples: `_basic/examples/select-box.htm`, `_basic/examples/select-box-2-item-view.htm`, `_basic/examples/select-box-ozden-item.htm`, `_basic/examples/select-box-ozden-text.htm`, `_basic/examples/select-box-ozden-dark-text.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### FullScreenSelect

A select field whose list opens on the whole screen, with a search box: for phones and long lists. The new version of UISelectText.

- file: `_basic/comp/full-screen-select.js`
- needs: `_basic/comp/search-input.js`
- api: `_basic/docs/api/full-screen-select.md`
- examples: `_basic/examples/full-screen-select.htm`

### DatePicker

Date picker as a popup or an always visible calendar, with a month and year view.

- file: `_basic/comp/date-picker.js`
- api: `_basic/docs/api/date-picker.md`
- examples: `_basic/examples/date-picker.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### TimePicker

Time picker with scrollable hour and minute columns, as a popup or inline.

- file: `_basic/comp/time-picker.js`
- api: `_basic/docs/api/time-picker.md`
- examples: `_basic/examples/time-picker.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### ColorPicker

Color picker: a field that opens a palette, or an always visible palette.

- file: `_basic/comp/color-picker.js`
- api: `_basic/docs/api/color-picker.md`
- examples: `_basic/examples/color-picker.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### PeriodBar

A month switcher: this month and the months before it in a white capsule, with round buttons and sliding months. For a mobile app with a 600 px design (page.fit(600, 800)): on a normal page its sizes are too big.

- file: `_basic/comp/period-bar.js`
- api: `_basic/docs/api/period-bar.md`
- examples: `_basic/examples/period-bar.htm`

### CheckBox

Check box with a label, drawn with code; classic, modern, dark, minimal and minimalDark style packages.

- file: `_basic/comp/check-box.js`
- api: `_basic/docs/api/check-box.md`
- examples: `_basic/examples/check-box.htm`, `_basic/examples/check-box-2.htm`, `_basic/examples/check-box-3.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### RadioButton

Radio buttons that work in groups, with keyboard support and style packages.

- file: `_basic/comp/radio-button.js`
- api: `_basic/docs/api/radio-button.md`
- examples: `_basic/examples/radio-button.htm`, `_basic/examples/radio-button-2.htm`, `_basic/examples/radio-button-3.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### Toggle

On and off switch for light and dark pages. Many looks: ozden (the default), light and dark (the look of the kit), classic, the shapes float, round, slim, outline and square, and tick, badge and label with a check, a cross or a text.

- file: `_basic/comp/toggle.js`
- api: `_basic/docs/api/toggle.md`
- examples: `_basic/examples/toggle.htm`, `_basic/examples/toggle-2.htm`, `_basic/examples/toggle-3.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### TinySelect

Small inline select that fits into a sentence: Theme: Supernova.

- file: `_basic/comp/tiny-select.js`
- api: `_basic/docs/api/tiny-select.md`
- examples: `_basic/examples/tiny-select.htm`

## inputs

### NumericKeyboard

Number keys on the screen for a PIN, an amount or a kiosk: two layouts, a hidden PIN, the keyboard of the computer too. The new version of UINumericKeyboard.

- file: `_basic/comp/numeric-keyboard.js`
- api: `_basic/docs/api/numeric-keyboard.md`
- examples: `_basic/examples/numeric-keyboard.htm`

### FilePicker

Drop zone and file dialog that lists the chosen files with image previews and sizes.

- file: `_basic/comp/file-picker.js`
- api: `_basic/docs/api/file-picker.md`
- examples: `_basic/examples/file-picker.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### TagInput

A field of chips for tags, keywords or e-mails, with suggestions (an arrow opens them all, as in a SelectBox), validation and paste splitting.

- file: `_basic/comp/tag-input.js`
- api: `_basic/docs/api/tag-input.md`
- examples: `_basic/examples/tag-input.htm`, `_basic/examples/minimal-theme.htm`

### Stepper

Number stepper with decimals, a unit, typed editing and hold-to-repeat buttons. A line around the buttons and a round look (ozden; ozdenDark on a dark page).

- file: `_basic/comp/stepper.js`
- api: `_basic/docs/api/stepper.md`
- examples: `_basic/examples/stepper.htm`, `_basic/examples/stepper-2.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### SliderField

A slider in the shape of a field: the label at the left, the value at the right, step dots, drag, click to jump and typed editing. The ozden look: a cyan fill with a white knob that never cuts a text.

- file: `_basic/comp/slider-field.js`
- api: `_basic/docs/api/slider-field.md`
- examples: `_basic/examples/slider-field.htm`, `_basic/examples/slider-field-ozden.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### PropertyPanel

A design tool style property inspector at the right side, built from a JSON: numbers, selects, segmented buttons, toggles and constraints, with change events.

- file: `_basic/comp/property-panel.js`
- uses when loaded: `_basic/comp/context-menu.js` (the menu of a color, with its submenu)
- api: `_basic/docs/api/property-panel.md`
- examples: `_basic/examples/property-panel.htm`

### LabelEditor

An object based editor: add labels, change their properties in a side panel, save the styles with a name and apply them to other labels.

- file: `_basic/comp/label-editor.js`
- needs: `_basic/comp/side-panel.js`, `_basic/comp/stepper.js`, `_basic/comp/color-picker.js`, `_basic/comp/tabs.js`, `_basic/comp/check-box.js`
- api: `_basic/docs/api/label-editor.md`
- examples: `_basic/examples/label-editor.htm`

### RichTextEditor

A simple rich text editor with a toolbar (bold, headings, lists, quote, link, undo), cleaned HTML output and a character limit.

- file: `_basic/comp/rich-text-editor.js`
- api: `_basic/docs/api/rich-text-editor.md`
- examples: `_basic/examples/rich-text-editor.htm`

### SortableList

A list whose order is changed by drag and drop, the keyboard or up / down buttons, with locked rows.

- file: `_basic/comp/sortable-list.js`
- api: `_basic/docs/api/sortable-list.md`
- examples: `_basic/examples/sortable-list.htm`, `_basic/examples/gallery-styled.htm`

### CodeEditor

A text editor for code: line numbers, colors for Python, JavaScript, TypeScript, Go, Ruby, Rust, Java, C / C++, PHP, JSON, HTML, XML, CSS, SQL, YAML, TOML, Markdown and Bash, indent keys, find and replace, code completion (your items, the columns of a table after a dot, the keywords), wrapped lines in any font for a text (wrapLines), and a file of 100000 lines stays fast. Light, dark and minimal themes.

- file: `_basic/comp/code-editor.js`
- uses when loaded: `_basic/comp/tooltip.js` (the names of the buttons of the find bar in a bubble)
- api: `_basic/docs/api/code-editor.md`
- examples: `_basic/examples/code-editor.htm`, `_basic/examples/code-editor-2.htm`, `_basic/examples/code-editor-3-sql-completion.htm`, `_basic/examples/code-editor-4-wrapped-text.htm`, `_basic/examples/code-editor-5-over-the-code.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`, `_basic/examples/media-view.htm`

### TextField

Labeled text field with an icon, a unit, hints and validation; the base of EmailField, PasswordField and the other fields.

- file: `_basic/comp/text-field.js`
- needs: `_basic/comp/tooltip.js`
- api: `_basic/docs/api/text-field.md`
- examples: `_basic/examples/text-field-8-light-dark.htm`, `_basic/examples/text-field.htm`, `_basic/examples/text-field-2.htm`, `_basic/examples/text-field-3-style.htm`, `_basic/examples/text-field-4-custom-unit.htm`, `_basic/examples/text-field-5-warning-icon.htm`, `_basic/examples/text-field-6-modern-dark.htm`, `_basic/examples/text-field-7-modern.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### EmailField

A TextField that checks e-mail addresses.

- file: `_basic/comp/email-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- api: `_basic/docs/api/email-field.md`
- examples: `_basic/examples/email-field.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### PasswordField

Password field with a show and hide button.

- file: `_basic/comp/password-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- api: `_basic/docs/api/password-field.md`
- examples: `_basic/examples/password-field.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### NumberField

A TextField that accepts only numbers.

- file: `_basic/comp/number-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- api: `_basic/docs/api/number-field.md`
- examples: `_basic/examples/number-field.htm`, `_basic/examples/gallery-styled.htm`

### PhoneField

Phone number field with a country code; one example opens a country list.

- file: `_basic/comp/phone-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- api: `_basic/docs/api/phone-field.md`
- examples: `_basic/examples/phone-field.htm`, `_basic/examples/phone-field-select-country.htm`, `_basic/examples/gallery-styled.htm`

### CurrencyField

Money field that formats the amount and shows its currency.

- file: `_basic/comp/currency-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- api: `_basic/docs/api/currency-field.md`
- examples: `_basic/examples/currency-field.htm`, `_basic/examples/gallery-styled.htm`

### UrlField

Web address field with a protocol selector.

- file: `_basic/comp/url-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`, `_basic/comp/tiny-select.js`
- api: `_basic/docs/api/url-field.md`
- examples: `_basic/examples/url-field.htm`, `_basic/examples/gallery-styled.htm`

### TextAreaField

Multi-line text field in the TextField style, with a character counter.

- file: `_basic/comp/text-area-field.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- api: `_basic/docs/api/text-area-field.md`
- examples: `_basic/examples/text-area-field.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### SearchInput

Search field with a search icon and a clear button.

- file: `_basic/comp/search-input.js`
- api: `_basic/docs/api/search-input.md`
- examples: `_basic/examples/search-input.htm`, `_basic/examples/search-input-2-light.htm`, `_basic/examples/search-input-3-dark.htm`, `_basic/examples/search-input-place.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### Slider

Slider for choosing a value in a range, on a step. Looks: round (a thin track and a round white knob: the look of new pages), roundDark for a dark page, and split (inspired by Material 3; splitDark for a dark page).

- file: `_basic/comp/slider.js`
- api: `_basic/docs/api/slider.md`
- examples: `_basic/examples/slider.htm`, `_basic/examples/slider-2-split.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### RangeSlider

A range of values on a thin bar: two knobs and the part between them: a price, the hours of a day. A step, the smallest distance, its own text in the bubble, the keyboard. Light and dark looks.

- file: `_basic/comp/range-slider.js`
- api: `_basic/docs/api/range-slider.md`
- examples: `_basic/examples/range-slider.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

## feedback

### ProgressBar

Horizontal progress bar with a title and a value text; determinate or indeterminate. Two parts (70 + 5) in their own colors, moving stripes, limit lines and a dark track.

- file: `_basic/comp/progress-bar.js`
- api: `_basic/docs/api/progress-bar.md`
- examples: `_basic/examples/progress-bar.htm`, `_basic/examples/progress-bar-ozden.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### Dialog

A dialog over the page with fields and buttons: a button that asks again, a waiting button, keyboard; Dialog.confirm, alert and prompt.

- file: `_basic/comp/dialog.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`, `_basic/comp/smart-button.js`
- api: `_basic/docs/api/dialog.md`
- examples: `_basic/examples/dialog.htm`, `_basic/examples/dialog-centered.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### Notice

A short message in the middle of the screen over a soft cover: five types, an icon, a second line; it goes by itself. The new version of notice (M1).

- file: `_basic/comp/notice.js`
- api: `_basic/docs/api/notice.md`
- examples: `_basic/examples/notice.htm`

### Toast

Short messages that come and go: success, error, loading, and actions like Undo.

- file: `_basic/comp/toast.js`
- api: `_basic/docs/api/toast.md`
- examples: `_basic/examples/toast.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### StatusBar

The thin bar at the bottom of a window: a short message that can go away by itself, a turning circle for a job, small parts that can be clicked. Light and dark themes.

- file: `_basic/comp/status-bar.js`
- api: `_basic/docs/api/status-bar.md`
- examples: `_basic/examples/status-bar.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### SidePanel

A drawer that slides in from a side of the screen, or of a box like an app column, over the page.

- file: `_basic/comp/side-panel.js`
- api: `_basic/docs/api/side-panel.md`
- examples: `_basic/examples/side-panel.htm`, `_basic/examples/side-panel-2.htm`, `_basic/examples/minimal-theme.htm`

### LoadingScreen

Full cover splash and loading screen with an icon, a title, a spinner and progress.

- file: `_basic/comp/loading-screen.js`
- needs: `_basic/comp/smart-button.js`
- api: `_basic/docs/api/loading-screen.md`
- examples: `_basic/examples/loading-screen.htm`, `_basic/examples/minimal-theme.htm`

### LineProgressBar

A progress bar drawn with vertical lines: thin, or thick with round ends; the value in a bubble with an arrow.

- file: `_basic/comp/line-progress-bar.js`
- needs: `_basic/comp/tooltip.js`
- api: `_basic/docs/api/line-progress-bar.md`
- examples: `_basic/examples/line-progress-bar.htm`

### Tooltip

A hint bubble over an object: it follows the mouse or stays at the object, with an optional bordered arrow, always inside the screen; your own content in it, or a popover that stays and can be clicked.

- file: `_basic/comp/tooltip.js`
- api: `_basic/docs/api/tooltip.md`
- examples: `_basic/examples/tooltip.htm`, `_basic/examples/tooltip-2.htm`, `_basic/examples/tooltip-3.htm`, `_basic/examples/tooltip-4.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### Badge

Notification badge on an object: a dot or a number; 0 and 1 can be shown as numbers, and the dot and the number can have their own look; style packages ozden (the default), light and dark.

- file: `_basic/comp/badge.js`
- api: `_basic/docs/api/badge.md`
- examples: `_basic/examples/badge.htm`

## data

### GraphBox

Charts with no library: one file draws them as SVG. Line, area, bar, pie, doughnut, radar, scatter and bubble, with a tooltip, a legend, a table and its themes (light, dark, minimal).

- file: `_basic/comp/graph-box.js`
- api: `_basic/docs/api/graph-box.md`
- examples: `_basic/examples/graph-box.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### Gauge

A value drawn on an arc: a full ring or a half arc.

- file: `_basic/comp/gauge.js`
- api: `_basic/docs/api/gauge.md`
- examples: `_basic/examples/gauge.htm`

### MiniGraphBox

Small KPI box with a title, a value, an icon and a live bar graph.

- file: `_basic/comp/mini-graph-box.js`
- api: `_basic/docs/api/mini-graph-box.md`
- examples: `_basic/examples/mini-graph-box.htm`

### SparkLineBox

KPI box with a line graph, a trend badge, min/max dots and a hover tooltip.

- file: `_basic/comp/spark-line-box.js`
- api: `_basic/docs/api/spark-line-box.md`
- examples: `_basic/examples/spark-line-box.htm`

### TimeLine

A vertical time line of what happened, and when: a dot for every item and a line between the dots; it grows with new items. For the steps of a job and the step of now: StepBar. Light, dark and minimal looks.

- file: `_basic/comp/time-line.js`
- api: `_basic/docs/api/time-line.md`
- examples: `_basic/examples/time-line.htm`, `_basic/examples/minimal-theme.htm`

### JsonView

A value of JSON as a tree: the answer of a server, a settings file. Keys and values in colors, the path of a row, right click to copy. A list of a million items opens at once. A text that is not JSON shows its error. Light, dark and minimal themes.

- file: `_basic/comp/json-view.js`
- needs: `_basic/comp/tree-view.js`, `_basic/comp/context-menu.js`
- api: `_basic/docs/api/json-view.md`
- examples: `_basic/examples/json-view.htm`, `_basic/examples/gallery-styled.htm`, `_basic/examples/media-view.htm`

### JsonEditor

A list or an object of JSON written in a table: add, sort and drag rows; a switch, a color, a picture or a choice in a cell; a list in a cell opens as a table of its own. Paste from a spreadsheet, a JSON view, its own undo. In the page, or in a window with Apply. Light, dark and minimal themes.

- file: `_basic/comp/json-editor.js`
- needs: `_basic/comp/context-menu.js`, `_basic/comp/search-input.js`
- api: `_basic/docs/api/json-editor.md`
- examples: `_basic/examples/json-editor.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### MarkdownView

A text written in Markdown, drawn on the page: a report, the answer of an AI. Headings, lists, tables, pictures, code with colors and a button that copies it. A text is never read as HTML. A text that comes piece by piece. Beside a CodeEditor it scrolls with the text. Light, dark and minimal themes.

- file: `_basic/comp/markdown-view.js`
- needs: `_basic/comp/code-editor.js`
- api: `_basic/docs/api/markdown-view.md`
- examples: `_basic/examples/markdown-view.htm`, `_basic/examples/markdown-view-2.htm`, `_basic/examples/gallery-styled.htm`, `_basic/examples/media-view.htm`

### ChatView

A conversation with an AI: the messages of the user in bubbles, the answers drawn as Markdown, an answer that comes piece by piece and three dots while it is waited for, a field that grows, with Send and Stop. Light, dark and minimal themes.

- file: `_basic/comp/chat-view.js`
- needs: `_basic/comp/code-editor.js`, `_basic/comp/markdown-view.js`, `_basic/comp/scroll-area.js`
- api: `_basic/docs/api/chat-view.md`
- examples: `_basic/examples/chat-view.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### LogView

The output of a program: colored lines with their time and level, following the last line. Fast output is drawn in batches. Light and dark themes.

- file: `_basic/comp/log-view.js`
- api: `_basic/docs/api/log-view.md`
- examples: `_basic/examples/log-view.htm`, `_basic/examples/gallery-styled.htm`

### ScrollingText

A one line text that slides to show its end when it does not fit: always, or only under the mouse.

- file: `_basic/comp/scrolling-text.js`
- api: `_basic/docs/api/scrolling-text.md`
- examples: `_basic/examples/scrolling-text.htm`

### TinyTable

A light table for short lists: a colored title row, one line rows (a long text slides under the mouse), a soft color under the mouse; scrolling rows. The new version of TinyTable (M1).

- file: `_basic/comp/tiny-table.js`
- needs: `_basic/comp/scrolling-text.js`
- api: `_basic/docs/api/tiny-table.md`
- examples: `_basic/examples/tiny-table.htm`

### DataTable

A table for lists of any length: only the rows near the scroll are made (10,000 or 50,000 rows on the screen in about 10 ms), rows of any height, sorting, search, keyboard selection (many rows, from cell to cell), copying as TSV, resizable columns, your own cells and row updates by id. Millions of rows or very many columns: SmartTable.

- file: `_basic/comp/data-table.js`
- needs: `_basic/comp/search-input.js`
- uses when loaded: `_basic/comp/tooltip.js` (a title cut by its column shows its whole text in a bubble)
- api: `_basic/docs/api/data-table.md`
- examples: `_basic/examples/data-table.htm`, `_basic/examples/data-table-2.htm`, `_basic/examples/data-table-3.htm`, `_basic/examples/data-table-4.htm`, `_basic/examples/data-table-5.htm`, `_basic/examples/data-table-6.htm`, `_basic/examples/minimal-theme.htm`

### SmartTable

Virtual-scroll table for millions of rows, with filtering, sorting, custom cells and editing. Style packages: light (default; its old name classic) and dark, the looks of DataTable, and green (the old look). A cut text shows all of it in a bubble.

- file: `_basic/comp/smart-table.js`
- needs: `_basic/comp/search-input.js`, `_basic/comp/context-menu.js`, `_basic/comp/tooltip.js`
- api: `_basic/docs/api/smart-table.md`
- examples: `_basic/examples/smart-table.htm`, `_basic/examples/smart-table-2.htm`, `_basic/examples/smart-table-3.htm`, `_basic/examples/smart-table-4.htm`, `_basic/examples/smart-table-5.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### Canvas

A place to draw on: lines, rectangles, circles, polygons, texts and pictures, each with a key; a click finds the shape, a shape can be dragged, free drawing with a pen, the drawing as a picture. Light and dark looks.

- file: `_basic/comp/canvas.js`
- api: `_basic/docs/api/canvas.md`
- examples: `_basic/examples/canvas.htm`, `_basic/examples/gallery-styled.htm`

## pages

### Accordion

Sections that fold: a title row and the objects under it, one or more open, with a note, an icon and the keyboard. A closed section keeps its objects. Light and dark themes.

- file: `_basic/comp/accordion.js`
- api: `_basic/docs/api/accordion.md`
- examples: `_basic/examples/accordion.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### GridGroup

A group whose objects stand in columns and rows: a form of titles and fields, the keys of a calculator, tiles. Equal columns, px, parts of the room, an object over more than one cell.

- file: `_basic/comp/grid-group.js`
- api: `_basic/docs/api/grid-group.md`
- examples: `_basic/examples/grid-group.htm`, `_basic/examples/gallery-styled.htm`

### ScrollArea

A box whose content scrolls, in one call: the page of a window, or a list between two bars (in a group it takes the room the other objects leave). The scroll bar of the kit; light, dark and minimal.

- file: `_basic/comp/scroll-area.js`
- api: `_basic/docs/api/scroll-area.md`
- examples: `_basic/examples/scroll-area.htm`, `_basic/examples/gallery-styled.htm`

### Splitter

Two areas with a line between them: a drag changes their sizes, side by side or one under the other. Keyboard, limits, sizes that follow the window. Light and dark themes.

- file: `_basic/comp/splitter.js`
- api: `_basic/docs/api/splitter.md`
- examples: `_basic/examples/splitter.htm`, `_basic/examples/minimal-theme.htm`, `_basic/examples/gallery-styled.htm`

### MediaView

A player for a video or a sound file of the page or of the computer: play and pause, the time line, volume, speed and full screen, Space and the arrow keys. Light, dark and minimal themes.

- file: `_basic/comp/media-view.js`
- api: `_basic/docs/api/media-view.md`
- examples: `_basic/examples/media-view.htm`

### ImageView

A place to look at a picture or a plot: zoom with the wheel or two fingers, move with a drag, a small toolbar. A plot that is drawn again does not blink. Light, dark and minimal themes.

- file: `_basic/comp/image-view.js`
- api: `_basic/docs/api/image-view.md`
- examples: `_basic/examples/image-view.htm`, `_basic/examples/gallery-styled.htm`, `_basic/examples/media-view.htm`

### WebView

An iframe box with a loading spinner, errors, messages, scaled previews and a toolbar. The previews on this site use it.

- file: `_basic/comp/web-view.js`
- api: `_basic/docs/api/web-view.md`
- examples: `_basic/examples/web-view.htm`, `_basic/examples/gallery-styled.htm`

### SettingsRow

A row of a settings page: a title, a small text that fades in and out, and a control (a switch, a stepper) or an arrow at the right; bands between the groups. For a mobile app with a 600 px design (page.fit(600, 800)): on a normal page its sizes are too big.

- file: `_basic/comp/settings-row.js`
- api: `_basic/docs/api/settings-row.md`
- examples: `_basic/examples/settings-row.htm`

### LoginPage

A ready login and sign up page with e-mail, password and social buttons.

- file: `_basic/comp/login-page.js`
- needs: `_basic/comp/ui-effects.js`, `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`, `_basic/comp/email-field.js`, `_basic/comp/password-field.js`, `_basic/comp/tabs.js`, `_basic/comp/smart-button.js`, `_basic/comp/loading-screen.js`
- api: `_basic/docs/api/login-page.md`
- examples: `_basic/examples/login-page.htm`, `_basic/examples/login-page-dark.htm`

### Form

A page-wide form that checks its fields: the send button waits until every required field is valid; a message over the form after sending.

- file: `_basic/comp/form.js`
- needs: `_basic/comp/tooltip.js`, `_basic/comp/text-field.js`
- api: `_basic/docs/api/form.md`
- examples: `_basic/examples/form.htm`

## styles

### UIEffects

Press, hover and attention effects for any basic.js object: ripple, lift, tilt, spotlight and more.

- file: `_basic/comp/ui-effects.js`
- api: `_basic/docs/api/ui-effects.md`
- examples: `_basic/examples/ui-effects.htm`

### UI Standards

Design tokens and themes: colors, font sizes, corner radius and a light, dark or automatic theme.

- file: `_basic/comp/ui-standards.js`
- api: `_basic/docs/api/ui-standards.md`
- examples: `_basic/examples/ui-standards.htm`

### TapEffect

A soft circle where the screen is tapped, over everything; it never catches the tap. TapEffect.start() / stop(), also on a page fitted with page.fit().

- file: `_basic/comp/tap-effect.js`
- api: `_basic/docs/api/tap-effect.md`
- examples: `_basic/examples/tap-effect.htm`

### MinimalAccent

The minimal theme in a color of the page: MinimalAccent.addPackages("minimalBlue", "#2A78D6") gives every minimal component a light and a dark package in that color (an on toggle, a checked box, the selected tab, the main button). The lines and the texts stay as they are. With an object in place of the color ({ accent, light, dark }) each window has its own: the dark ground (Ex: a night blue "#161B27"), the focus rings, the red of an error, the colors of the code.

- file: `_basic/comp/minimal-accent.js`
- api: `_basic/docs/api/minimal-accent.md`
- examples: `_basic/examples/minimal-accent.htm`

### MinimalThemes

Four colored dark themes for every component that has the minimal look: Night blue, Warm brown, Forest green and Deep teal. const theme = MinimalThemes.use("nightBlue") makes the packages; theme.styleName goes to every component, theme.colors (ground, accent, text, line...) to the objects of your own page. A theme of your own is one line: a ground and an accent.

- file: `_basic/comp/minimal-themes.js`
- needs: `_basic/comp/minimal-accent.js`
- api: `_basic/docs/api/minimal-themes.md`
- examples: `_basic/examples/minimal-themes.htm`
