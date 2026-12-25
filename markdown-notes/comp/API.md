# The components of this copy

Made by `_make-standalone.sh` of js-components from the sources in `_sources.txt`: do not edit it, run the script
again. For each component: its params (a param left out takes its default), the functions of the object it
returns, its style packages (`styleName`) and the functions of the component that its header names. The
examples and the details are in the header of its source (`comp/<name>.js` of js-components).

## SmartButton

`comp/smart-button.js` v26.12

Params:

- `key: "0"`
- `styleName: "ozden"`: the template (SmartButton.styles): "ozden" (the default) ... "ozden4", "pill", "outlined", "ozdenDark" ... "ozden4Dark", "light" (ozden2), "dark" (ozden2Dark), "minimal", "minimalDark", "minimalDanger", "minimalDangerDark"
- `tone: ""`: a color of the kit (SmartButton.tones): "white", "cyan", "orange", "yellow", "green", "blue", "cyanDark"..., "ink" / "inkDark" (minimal). "": the gray of the template. setTone()
- `width: "auto"`: an icon button (labelText: "") is a square
- `height: 44`: "auto": as high as its padding and content (an icon on top of a text is "auto")
- `labelText: "Button"`: "": an icon button
- `allowHtml: 0`: 1: labelText is HTML (only for your own texts)
- `iconFile: ""`: "": no icon (Ex: "../comp/smart-button/alert-black.png")
- `iconPosition: "left"`: "left", "top"
- `enabled: 1`: 0: gray, can not be pressed (set later with setEnabled)
- `ariaLabel: ""`: "": labelText is read. An icon button needs it (Ex: "Delete")
- `waiting: 0`: 1: it waits (set later with setWaiting)
- `waitingType: "clock"`: "clock" (the default wait) or "dots"
- `animated: 1`: 1: pressed it gets smaller and darker (style.press). setAnimated()
- `ripple: 0`: 1: a wave from the pressed point (it works with animated: 0 too). setRipple()
- `ask: ""`: "Click again to delete.": two clicks (the first one asks with an orange button and this text in a bubble). setAsk()
- `onBeforeClick: null`: function (self): false stops the press, with no ask either
- `onClick: function (self)`: Not called while waiting
- `onWaitingEnd: function (self)`: The wait ended (setWaiting(0))
- `style: { layout, icon, label, box, hover, ask, focus, disabled, press, ripple, waiting }`: ozden (the default template)

Functions: `setLabelText(text)`, `setIcon(file)`, `setAnimated(value)`, `setRipple(value)`, `setEnabled(value)`, `cancelAsk()`, `setAsk(text)`, `press()`, `setStyle(style)`, `setTone(toneName)`, `setWaiting(value, delay = 0)`

Style packages: `ozden`, `ozden2`, `ozden3`, `ozden4`, `pill`, `outlined`, `ozdenDark`, `ozden2Dark`, `ozden3Dark`, `ozden4Dark`, `light`, `dark`, `minimal`, `minimalDark`, `minimalDanger`, `minimalDangerDark`

Of the component: `SmartButton.createClockSvg(clockStyle)`

## Breadcrumbs

`comp/breadcrumbs.js` v26.09

Params:

- `key: "0"`
- `width: "auto"`: "auto": Wraps the items. A number or "100%": Fixed width.
- `height: "auto"`
- `items: []`: [{ text, key, url, iconFile, data }] or ["Home", "Products"]
- `separator: "chevron"`: "chevron" or a text. (Ex: "/", "›", "•")
- `maxItems: 0`: 0: No collapse. Ex: 4 -> Home / … / Laptops / Lenovo
- `itemsBeforeCollapse: 1`
- `itemsAfterCollapse: 2`
- `maxItemWidth: 180`: Long texts are cut with "...". 0: No limit.
- `wrap: 0`: 1: Items move to the next line when there is no space.
- `trimOnClick: 0`: 1: Clicking an item removes the items after it. (In-app navigation)
- `currentClickable: 0`: 1: The last item can be clicked too.
- `enabled: 1`
- `ariaLabel: "Breadcrumb"`
- `onClick: function (self, item, index)`: return false: Do not go to item.url
- `onChange: function (self)`: When items change with code or trimOnClick.
- `styleName: "light"`
- `style: { layout, item, itemHover, current, separator, icon, focus, disabled }`

Functions: `setItems(items, silent = 0)`, `getItems()`, `getCurrentItem()`, `addItem(item)`, `goTo(index)`, `back()`, `clickItem(index, event)`, `expand()`, `collapse()`, `setSeparator(separator)`, `setMaxItems(maxItems)`, `setEnabled(enabled)`, `refresh()`

Style packages: `light`, `dark`, `minimal`, `minimalDark`

## CheckBox

`comp/check-box.js` v26.12

Params:

- `key: "0"`
- `width: "auto"`
- `height: "auto"`
- `checked: 0`: 0, 1
- `enabled: 1`: 0, 1
- `labelText: ""`
- `allowHtml: 0`: 1: labelText is HTML (only for your own texts)
- `labelPosition: "right"`: "right", "left"
- `wrapLabel: 0`: 1: a long label wraps (the check box needs a width); 0: one line
- `animated: 0`: 1: the square grows a little under the mouse, the tick draws in (box.setAnimated(0/1))
- `onChange: function (self)`: self.checked
- `styleName: "light"`: "light" ("classic": its old name), "modern", "dark", "minimal", "minimalDark" or a name added to CheckBox.styles
- `style: { box, hoverBox, checkedBox, hoverCheckedBox, layout, mark, checkedMark, hoverMark, tick, label, disabled, focus }`: Light style package (default)

Functions: `setChecked(checked, silent = 0)`, `toggle()`, `setEnabled(enabled)`, `setLabelText(text)`, `refresh()`, `setAnimated(value)`

Style packages: `light`, `modern`, `dark`, `classic`, `minimal`, `minimalDark`

## SearchInput

`comp/search-input.js` v24.04

Params:

- `left: 0`
- `top: 0`
- `width: 300`
- `height: 50`
- `searchIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`
- `clearIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`
- `searchIconSize: 24`
- `searchIconLeft: 16`: px: the search icon from the left side of the box
- `searchIconGap: 8`: px: between the search icon and the text
- `clearIconRight: 16`: px: the clear icon from the right side of the box (more: the right end is for an object of the page)
- `textEndSpace: null`: px between the end of the text and the clear icon. null: 20 - searchIconSize (where it always was)
- `showClearIcon: 1`
- `clearIconMinTextWidth: 0`: px: the clear icon is not shown when the text beside it would be narrower (0: always shown)
- `textFadeWidth: 24`: px: a text longer than the box fades out over this width where it is cut (0: cut sharply)
- `clearOnEscape: 0`: 1: Escape clears the text (as the clear icon); in an empty field it goes on to the page
- `value: ""`: The text in the box: typing changes it. setValue(), getValue()
- `placeholder: "Search"`
- `color: "whitesmoke"`
- `textColor: "rgba(0, 0, 0, 0.8)"`
- `placeholderColor: ""`: "": the color of the browser. On a dark ground give a color like White(0.35).
- `searchIconOpacity: 1`
- `clearIconOpacity: 0.6`: The clear icon while it is shown
- `border: 0`
- `borderColor: "rgba(0, 0, 0, 0.1)"`
- `borderBottomStyle: "2px solid rgba(0, 0, 0, 0.06)"`
- `focusBorderColor: ""`: the edge while typing: 2 px of this color ("": it does not change)
- `focusBorderWidth: 2`: px of the edge while typing: 2 the edge and a 1 px line inside it, 1 only the edge
- `keyFocusColor: "#3D7A6B"`: with no focusBorderColor: a 2 px line when the keyboard (Tab), not a click, came to the field. "": none
- `round: 6`
- `fontSize: 20`
- `textOffsetY: 0`: px: the text up (-) or down (+) from the middle of the box (the ozden packages: -2)
- `clearIconOffsetY: 0`: px: the clear icon up (-) or down (+) from the middle of the box (the ozden packages: -1)
- `searchIconOffsetY: 0`: px: the search icon up (-) or down (+) from the middle of the box (light and dark: 1)
- `invertIconColor: 0`: 1: both icons are inverted (white icons for a dark field)
- `invertSearchIconColor: null`: null: invertIconColor. 0 / 1: only the search icon
- `invertClearIconColor: null`: null: invertIconColor. 0 / 1: only the clear icon
- `animated: 0`: 1: small hover / focus / clear motions. (box.setAnimated(0/1))
- `hoverRingColor: "rgba(0, 0, 0, 0.08)"`: animated: the thin line inside the border under the mouse
- `focusRingColor: "rgba(0, 0, 0, 0.16)"`: animated: the line while typing
- `onChange: function (self)`: The text changed (typed, pasted, cleared, setValue()): self.value, self.getSearchText() (lower case). Not at create time, not with setValue(value, 1)
- `onEnter: function (self)`: Enter, and the clear icon: self.getSearchText()
- `styleName: "ozden"`: "ozden", "ozdenDark", "original" (the look of these defaults), "light" ("classic": its old name), "dark", "minimal", "minimalDark" or a name added to SearchInput.styles
- `style: {}`: WHY: the look is in the flat params above; the packages are packages of params (see SearchInput.styles).

Functions: `setValue(value, silent = 0)`, `getValue()`, `getSearchText()`, `setPlaceholder(text)`, `focus()`, `setAnimated(value)`, `setClearIconRight(right)`

Style packages: `original`, `light`, `dark`, `ozden`, `ozdenDark`, `classic`, `minimal`, `minimalDark`

## ContextMenu

`comp/context-menu.js` v26.12

Params:

- `key: "0"`
- `items: []`: [{ text, key, iconFile, enabled, data, onClick }, "-", "Text"]
- `target: null`: An object (or a list of objects). The menu opens on it with the trigger. One object: the menu is removed with it.
- `trigger: "contextmenu"`: "contextmenu": Right click, "click": Left click
- `minWidth: 180`
- `maxWidth: 320`: Long texts are cut with "...". 0: No limit.
- `enabled: 1`
- `ariaLabel: "Menu"`
- `onClick: function (self, item, index)`: self.source: The object that opened the menu.
- `onOpen: function (self)`
- `onClose: function (self)`
- `onSideKey: function (self, direction)`: ArrowRight (1) / ArrowLeft (-1) that no submenu takes (MenuBar: the next menu)
- `parentMenu: null`: (inside) The menu of a submenu: it handles the keys and the clicks outside for it.
- `styleName: "light"`: "light" ("classic": its old name), "dark", "minimal", "minimalDark" or a name added to ContextMenu.styles
- `style: { menu, item, itemHover, confirm, disabled, icon, submenu, shortcut, separator }`: Light style package (default)

Functions: `setItems(items)`, `getItems()`, `getItemByKey(key)`, `setItemEnabled(key, enabled)`, `setItemChecked(key, checked)`, `openAt(x, y, source = null)`, `openWithEvent(event, source = null)`, `openBelow(obj)`, `close()`, `isOpen()`, `clickItem(index)`, `attachTo(obj, trigger)`, `detach(obj)`, `setEnabled(enabled)`, `closeSubmenu()`, `openBeside(rect)`, `hasActive()`, `activateFirst()`

Style packages: `light`, `dark`, `classic`, `minimal`, `minimalDark`

## SmartTable

`comp/smart-table.js` v26.11

Params:

- `key: "0"`
- `titleHeight: 50`
- `itemHeight: 40`
- `infoHeight: 50`
- `itemLineCount: 16`
- `highlightTitle: true`
- `highlightLine: true`
- `invertColor: 0`
- `noDataFoundAlert: "No data found!"`
- `searchKeyword: ""`
- `searchTitleIndex: -1`: -1: Search in all columns (ALL). 0, 1...: Search only in this column.
- `showSearchTitleSelect: 1`: 0: Hide the column select box (ALL) next to the search input.
- `wheelScroll: 0`: 1: The mouse wheel scrolls the rows (and the page does not scroll). 0: The wheel is left to the page.
- `touchScroll: 1`: 1: A finger drag over the rows moves them. 0: The finger is left to the page.
- `allowHtml: 0`: 1: The cell values, the titles of the columns and the texts are written as HTML. 0: As plain text (safe for the text of the users)
- `showCellTooltip: 1`: 1: a cell whose text does not fit shows all of it in a bubble (comp/tooltip.js). 0: no bubble
- `allTitlesText: "ALL"`
- `canSelect: 1`: 1: a click or a key selects a row; Enter runs onSelect. 0: no selection, no keys
- `fitLineCount: 0`: 1: rows of about itemHeight px, as many as the height of the table holds
- `locale: ""`: the numbers of the info line ("": the language of the page). Ex: "en-US", "tr-TR"
- `sortByTitleIndex: 0`
- `sortDirection: "A-Z"`: "A-Z" or "Z-A"
- `fillTestData: 0`
- `onSelect: function (self, itemData)`
- `createCellView: null`: function (cell, titleDataIndex, self) { } Once for every cell (a cell shows other rows as the table scrolls): objects created here go into the cell; cell.label is its text
- `updateCellView: null`: function (cell, titleDataIndex, value, self) { } Every time a cell shows a value: paint what createCellView made
- `titleDataList: [ { name: "ID", dataTitle: "id", dataType: "int…`
- `itemDataList: [ { id: 1, name: "Bugra", desc: "about", email:…`
- `scrollBarParams: { bar_border, bar_round, bar_borderColor, bar_wid… }`
- `searchTitleMenuParams: {}`: The params of the list of the columns in the filter (ContextMenu): only its look, the component gives its onClick.
- `searchInputParams: { styleName, width, height, fontSize, searchIconS… }`: The filter box (a SearchInput): its colors and edges come from the SearchInput package of styleName.
- `styleName: "light"`: "light" ("classic": its old name), "dark", "green", "minimal", "minimalDark" or a name added to SmartTable.styles
- `style: { width, height, round, line1Color, line2Color, highlightItemCellColor, selectedItemCellColor, selectedBar, focusRingColor, highlightTitleCellColor, titleUppercase, verticalScrollWidth, verticalScrollMargin, btnScrollDownIconFile, btnScrollUpIconFile, btnScrollCenterIconFile, sortIconFile, loadingIconFile, searchTitleCheckIconFile, invertIconColor, sortIcon, cellTooltip, box, boxBorder, boxTitleLine, boxTitleCell, lblTitleCell, boxItemCell, lblItemCell, boxInfoLine, lblBoxInfoLine, lblNoDataFound, lblSearchTitle, btnScrollCenter, btnScrollUp, btnScrollDown, boxSort }`: Light style package (default): the look of DataTable "light"

Functions: `setState(state)`, `refresh(time = 3)`, `refreshData()`, `setVerticalScrollEnabled(enabled)`, `setTitleCellWidth(titleCellIndex, width)`, `createTitleLine()`, `setTitleDataList(titleDataList)`, `createSortIcon(titleCell)`, `resetSortIcons(currentTitleCell)`, `createTitleCell(titleData, titleCellIndex)`, `updateSortIcon()`, `clearColumnHighlight(titleCell)`, `applyColumnHighlight(titleCell)`, `createItemLines()`, `createItemLine(itemData, itemLineIndex)`, `setShowCellTooltip(value)`, `createItemCell(cellWidth, titleDataIndex, itemLine)`, `initScrollMetrics()`, `syncScrollPosition()`, `createScrollEvents()`, `getSelectedIndex()`, `selectItem(itemData)`, `clearSelection()`, `setCanSelect(value)`, `scrollPage(direction)`, `updateInfoLabel()`, `setLocale(locale)`, `setScrollToTop()`, `setItemDataList(itemDataList)`, `filterAndSortData()`, `generateTestData()`, `createVerticalScroll()`, `createToolbar()`, `stretchLastCell(width)`, `calcLastCellWidth()`, `setItemHeight(itemHeight)`, `setHeight(height)`, `setWidth(width)`, `getTotalWidth()`, `getVerticalScrollWidth()`, `createLoading()`, `showLoading(show)`, `createNoDataFoundLabel()`, `updateSearchTitleSelect()`, `setSearchTitleIndex(titleIndex)`, `selectNextSearchTitle()`, `setShowSearchTitleSelect(show)`, `setWheelScroll(enabled)`, `setTouchScroll(enabled)`, `setItemLineCount(count)`, `setFitLineCount(value)`, `createResizeEvent()`, `init()`

Style packages: `light`, `dark`, `green`, `classic`, `minimal`, `minimalDark`

## Toast

`comp/toast.js` v26.12

Params:

- `key: ""`: Same key: updates the visible toast.
- `type: "info"`: "success", "error", "warning", "info", "loading"
- `titleText: ""`
- `messageText: ""`
- `allowHtml: 0`: 0: titleText and messageText are shown as text. 1: As HTML (use only your own texts).
- `duration: null`: ms. null: Toast.options.durations[type]. 0: Stays until it is closed.
- `closable: 1`: 1: Close button
- `showProgress: 1`: 1: Time bar
- `pauseOnHover: 1`
- `action: null`: { text: "Undo", onClick: function (toast) {} } onClick returns false: the toast stays open.
- `position: null`: null: Toast.options.position
- `theme: null`: null: Toast.options.theme
- `scale: null`: every size multiplied (Ex: 1.5). null: Toast.options.scale
- `onClick: null`: function (toast) {} Click on the toast (not on the buttons)
- `onClose: function (self, reason)`: reason: "timeout", "close", "action", "limit", "api"
- `style: { card, icon, texts, title, message, action, close, progress }`: (its sizes are px, multiplied by scale)

Functions: `update(values = {})`, `bump()`, `close(reason = "api")`

Of the component: `Toast.show(params = {})`, `Toast.success(message, params = {})`, `Toast.error(message, params = {})`, `Toast.promise(promise, texts = {}, params = {})`, `Toast.setOptions(values = {})`

