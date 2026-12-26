/* Bismillah */

/*

LeftMenu - v26.12

UI COMPONENT TEMPLATE
- You can customize, this template code as you need:

- The menu opens when the mouse is over it. On a touch device there is no hover, so it opens with a tap:
  the first tap opens the menu (it does not select an item, because the texts are not visible when it is closed),
  the second tap selects the item and closes the menu. A tap outside the menu also closes it.
-- openOnClick: "auto" (touch device: tap, mouse: hover), 1: always tap, 0: always hover, "direct": a tap selects at
   once and the menu stays closed (for a short menu with clear icons).
-- itemHeight: the height of a button item. A page fitted with page.fit() is zoomed: for a finger give Ex: 44 / page.zoom.
-- leftMenu.setOpenOnClick(1) changes it later.
- Style packages: "dark" (default: a dark menu with a red selection) and "light" (for a light
  page: a light menu with a line at its right side, a soft shadow while it is open over the page, the cyan of
  SmartButton in light tones, dark icons and a dark scroll bar). A package is a package of params (LeftMenu.styles):
  LeftMenu({ styleName: "light" }), LeftMenu({ styleName: "light", selectedColor: "#DCEBEC" }) (a param wins).
  Samples: _basic/examples/left-menu.htm (dark), left-menu-2.htm (light).
- minimal and minimalDark: compact rows (13 px text, 17 px icons; compact: 1). Their dark package inverts the icons as
  dark does (black icon files); an app that draws its icons in the colors of the theme gives invertIconColor: 0, and
  iconOpacity: 1 when they are colored drawings. iconSize: 16 for icons drawn for that size.
  pinned: 1 keeps the menu open at expandedWidth (a side bar, no hover). A closed compact menu shows a short line in
  the place of a title (its text would be cut by the 40 px of the icons).
- side: "right" puts the menu at the right side of its box: it opens to the left, its icons stay at the edge, the texts
  end next to them and its line is at its left side (give it an expandedShadow that falls to the left).
- Drops (paths from a list or from the system): markDrop(clientX, clientY) while they move over the page, then
  dropPaths(paths, clientX, clientY): onDrop(self, paths, target, beforeItem) when they fall inside the menu
  (target: the item under them or null; beforeItem: where they go among the reorderable items, null: at the end).
  clearDrop() when they leave. Over a reorderable item a line shows its place (the upper half: before it, the lower
  half: after it), elsewhere a ring around the items. A closed hover menu opens while the drop is over it.
- An item with reorderable: 1 can be dragged before or after another reorderable item, or to the end:
  onReorder(self, item, beforeItem). The owner applies the new order with setItems(items). The dragged row is faint, one
  line shows each place, and none shows where the item already is (a release there changes nothing). Over the first row:
  the first place; in the empty part under the rows: the last one.
- A title with reorderable: 1 is dragged with its section: before or after a whole section (beforeItem: the title it
  goes before, null: the end). An item goes also to such a title: its upper half is the end of the section over it, its
  lower half the start of its own (never into a section of items that are not reorderable).
  Sample: _basic/examples/left-menu-5-sections.htm
- onItemContext(self, item, event): the right click of an item or of a title (open a ContextMenu).
  onEmptyContext(self, event): the right click of the empty part of the menu.
- Keyboard: the menu is one stop of the Tab key (the selected item, else the first one). ArrowUp / ArrowDown, Home and
  End go from item to item (titles are passed over), Enter and Space select as a click does. A closed hover menu opens
  while the keyboard is in it. The ring: focusColor. A click of the mouse gives no focus to an item, the keys stay with
  the page as before.
- An item: { key, type: "button", text, descriptionText, iconFile, dontSelect, muted, reorderable } (descriptionText: a
  small second line, the row is taller; dontSelect: 1: a click opens it, the selection stays; muted: 1: drawn faint,
  Ex: a favorite whose folder is gone) or a title { key, type: "header", text, reorderable }. addItemToTop(item) /
  addItemToBottom(item) add one later. setItems(items) puts new items in the place of the ones of items (the bottom
  items stay; the selection and the scroll stay when their item is still there).

Started Date: December 2024
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// Default values:
const LeftMenuDefaults = {
    key: "0",
    pinned: 0,                    // 1: always open at expandedWidth (a side bar: no hover, no collapse)
    side: "left",                 // "left" or "right": the side of its box (Only at create time)
    compact: 0,                  // 1: small rows, the look of the minimal packages
    onItemContext: null,          // function (self, item, event): the right click of an item or of a title
    onEmptyContext: null,         // function (self, event): the right click of the empty part of the menu
    onDrop: null,                 // function (self, paths, target, beforeItem): paths dropped inside the menu (dropPaths)
    onReorder: null,              // function (self, item, beforeItem): a reorderable item dragged to a new place (null: the end)
    expandedWidth: 250,           // Expanded width on hover
    itemHeight: 40,               // The height of a button item
    topBarHeight: 40,             // Height of top bar to account for
    backgroundColor: "#141414",   // Menu background color
    hoverColor: "rgba(255, 255, 255, 0.05)", // Hover color for buttons
    selectedColor: "#583432",     // Selected button color
    focusColor: "#65A293",        // The ring of the item the keyboard is on
    titleColor: "#8E342F",
    textColor: "rgba(255, 255, 255, 0.6)",           // Text color
    selectedTextColor: "rgba(255, 255, 255, 0.95)",
    allowHtml: 0, // 1: the texts of the items are HTML (only for your own texts)
    invertIconColor: 1,
    iconSize: 0,                  // px, 0: the size of the look (24, compact 17)
    iconOpacity: 0.6,             // The icon of an item that is not hovered or selected (1: icons in full color)
    lineColor: "",                // A line at the right side of the menu ("": none)
    expandedShadow: "",           // The shadow of the open menu over the page ("": none). Ex: "6px 0 18px rgba(0, 0, 0, 0.08)"
    scrollBarColor: "#FFFFFF",    // The bar of the scroll of the items (a dark one on a light menu)
    openOnClick: "auto",          // "auto": Tap on a touch device, hover with a mouse. 1: Always tap, 0: Always hover.
    items: [],                    // [{ key, type: "button", text, iconFile }, { key, type: "header", text }]
    onItemClick: function(self, item) {}, // Callback when item is clicked
    onMenuToggle: function(self, isExpanded) {}, // Callback when menu expands/collapses
    styleName: "dark",            // "dark", "light" or a name added to LeftMenu.styles
    style: {},                    // WHY: the look is in the flat params above; the packages are packages of params (LeftMenu.styles)
};

const LeftMenu = function(params = {}) {

    // Merge style package: your params > LeftMenu.styles[styleName] (a package of params) > LeftMenuDefaults (dark)
    basic.applyStylePackage(params, LeftMenu.styles, LeftMenuDefaults);

    // Merge params:
    mergeIntoIfMissing(params, LeftMenuDefaults);

    // BOX: Component container
    let box = startObject(params);

    // *** PRIVATE VARIABLES:
    let isExpanded = 0;           // Menu expansion state
    let selectedItemKey = null;   // Currently selected item
    let useTapMode = 0;           // 1: The menu opens with a tap (touch device), not with hover.
    const itemList = [];          // Array to store menu items
    const itemElements = [];      // Array to store item UI elements
    const WIDTH = 40;             // Collapsed width (only the icons)
    const ICON_SIZE = box.iconSize || (box.compact ? 17 : 24);
    const TEXT_SIZE = box.compact ? 13 : 18;
    const ROW_GAP = box.compact ? 10 : 20;          // between the icon and the text
    const ROW_PADDING = box.compact ? 16 : 8;       // at the left of a row
    const COMPACT_TEXT_ROOM = 54;                   // the icon, the gap and the paddings of a compact row
    const COMPACT_HEADER_LEFT = 16;
    const COMPACT_HEADER_RIGHT = 10;
    const HEADER_HEIGHT = 29;
    const DESCRIPTION_SIZE = box.compact ? 11 : 13;
    const DESCRIPTION_HEIGHT = box.compact ? 13 : 17; // the second line of an item: its row is this much taller
    const DESCRIPTION_OPACITY = 0.7;
    const MUTED_OPACITY = 0.55;
    const DRAGGED_OPACITY = 0.4;                    // a row while it is dragged
    const DRAG_THRESHOLD = 5;                       // px a pressed item moves before it is dragged
    const DROP_LINE = 2;                            // px of the line and the ring of a drop
    const CLOSED_LINE_OPACITY = 0.5;
    const isRightSide = (box.side === "right");

    // *** PUBLIC VARIABLES:
    box.publicVar = 1;
    box.state = "collapsed";      // "collapsed", "expanded"

    // *** PRIVATE FUNCTIONS:

    const setText = function (label, text) {
        const value = (text === undefined || text === null) ? "" : String(text);
        if (box.allowHtml == 1) label.text = value;
        else label.plainText = value;
    };

    // The look of a button item: "normal", "hover" or "selected" (a gradient from the left)
    const paintButtonItem = function(buttonBox, look) {
        if (look === "normal") {
            buttonBox.css.background = "transparent";
            buttonBox.icon.opacity = box.iconOpacity;
            buttonBox.textLabel.textColor = box.textColor;
            return;
        }
        const backColor = (look === "selected") ? box.selectedColor : box.hoverColor;
        const direction = isRightSide ? "to left" : "to right"; // (from the side of the icons)
        buttonBox.css.background = box.compact ? backColor : `linear-gradient(${direction}, ${backColor} 0%, rgba(0,0,0,0) 100%)`;
        buttonBox.icon.opacity = 1;
        buttonBox.textLabel.textColor = box.selectedTextColor;
    };

    // A compact title: its text while the menu is open, a short line while it is closed
    const paintHeader = function (headerBox) {
        if (!headerBox.title) return;
        const isOpen = isExpanded || box.pinned;
        headerBox.title.visible = isOpen ? 1 : 0;
        headerBox.closedLine.visible = isOpen ? 0 : 1;
    };

    const paintHeaders = function () {
        itemElements.forEach(function (element) { paintHeader(element); });
    };

    // The right click and the start of a drag: the same for an item and for a title
    const bindItemEvents = function (element, item) {
        if (box.onItemContext) {
            element.on("contextmenu", function (self, event) {
                event.preventDefault();
                box.onItemContext(box, item, event);
            });
        }
        if (item.reorderable && box.onReorder) {
            element.on("pointerdown", function (self, event) {
                if (event.button === 0) drag = { item: item, y: event.clientY };
            });
        }
    };

    // Create a menu button item
    const createButtonItem = function(item) {

        const hasDescription = Boolean(item.descriptionText);
        const buttonBox = startBox({
            width: "100%",
            height: box.itemHeight + (hasDescription ? DESCRIPTION_HEIGHT : 0),
            color: "transparent",
            clickable: 1,
            position: "relative",
            role: "button",
            tabIndex: -1, // (updateTabStop gives 0 to one of them)
        });
        buttonBox.setFocusRing(box.focusColor);
        // WHY: the two lines of the row would be read as one word
        if (hasDescription && box.allowHtml != 1) buttonBox.aria = { label: item.text + ", " + item.descriptionText };
        buttonBox.setMotion("background-color 0.2s");
        buttonBox.cursor = "pointer";
        buttonBox.data = item;

            const compactTextWidth = box.expandedWidth - COMPACT_TEXT_ROOM;

            const createIcon = function () {
                buttonBox.icon = Icon({
                    width: ICON_SIZE,
                    height: ICON_SIZE,
                    shrink: 0, // (a narrow row: the text gives way, an icon between two pixels is blurred)
                    color: "transparent",
                    opacity: box.iconOpacity,
                });
                buttonBox.icon.load(item.iconFile);

                if (box.invertIconColor == 1) {
                    that.css.filter = "invert(100%)";
                }
            };

            // Text label (hidden when collapsed)
            const createLabel = function () {
                buttonBox.textLabel = Label({
                    textColor: box.textColor,
                    fontSize: TEXT_SIZE,
                    color: "transparent",
                });
                setText(buttonBox.textLabel, item.text);
                // WHY a width: a long name of a narrow side bar ends with "..." instead of going under its edge
                if (box.compact) that.props({ width: hasDescription ? "100%" : compactTextWidth, ellipsis: 1 });
                if (isRightSide) that.textAlign = "right";
            };

            const createDescription = function () {
                buttonBox.descriptionLabel = Label({
                    textColor: box.textColor,
                    fontSize: DESCRIPTION_SIZE,
                    color: "transparent",
                    opacity: DESCRIPTION_OPACITY,
                });
                setText(buttonBox.descriptionLabel, item.descriptionText);
                if (box.compact) that.props({ width: "100%", ellipsis: 1 });
                if (isRightSide) that.textAlign = "right";
            };

            const createText = function () {
                if (!hasDescription) {
                    createLabel();
                    return;
                }
                VGroup({ hug: 1, align: isRightSide ? "right center" : "left center", gap: 0 });
                // WHY shrink: the texts give way as the text of a row with one line does, not the icon
                if (box.compact) that.props({ width: compactTextWidth, shrink: 1, css: { minWidth: "0" } });
                    createLabel();
                    createDescription();
                endGroup();
            };

            HGroup({
                align: isRightSide ? "right center" : "left center",
                gap: ROW_GAP,
                padding: [ROW_PADDING, 0],
            });

                // WHY this order: the icons stay at the edge of the menu, in the 40 px seen while it is closed
                if (isRightSide) {
                    createText();
                    createIcon();
                } else {
                    createIcon();
                    createText();
                }

            endGroup();

        endBox();

        if (item.muted) buttonBox.opacity = MUTED_OPACITY;

        bindItemEvents(buttonBox, item);

        buttonBox.on("focus", function (self) {
            // WHY: a page listens for its keys on the body or on its own list; a click on the menu must not take them
            if (!self.elem.matches(":focus-visible")) {
                self.elem.blur();
                return;
            }
            updateTabStop();
            if (useTapMode || isExpanded) return;
            expandMenu();
            isOpenedByKeys = 1;
        });

        // Click handler
        buttonBox.on("click", function(self, event) {

            // WHY: The menu box also listens for the tap (to open itself). Without this, closing after a selection would open it again.
            if (event) event.stopPropagation();

            // WHY: Touch device, closed menu: only the icons are visible. The first tap opens the menu, it does not select.
            if (useTapMode && !isExpanded && box.openOnClick !== "direct") {
                expandMenu();
                return;
            }

            if (skipClick) return;
            if (selectedItemKey != item.key || item.dontSelect) {
                if (!item.dontSelect) {
                    selectItem(item.key);
                }
                box.onItemClick(box, item);
            }

            // Touch device: the open menu must not stay over the page.
            if (useTapMode) collapseMenu();

        });

        // Hover effects
        buttonBox.on("mouseover", function() {
            if (useTapMode) return; // WHY: A touch also fires mouseover; the color would stay on the item.
            if (selectedItemKey != item.key) paintButtonItem(buttonBox, "hover");
        });

        buttonBox.on("mouseout", function() {
            if (useTapMode) return;
            if (selectedItemKey != item.key) paintButtonItem(buttonBox, "normal");
        });

        return buttonBox;
    };

    // Create a header item
    const createHeaderItem = function(item) {

        const headerBox = startBox({
            width: "100%",
            height: HEADER_HEIGHT,
            color: "transparent",
            clickable: 1,
            position: "relative",
        });
        headerBox.data = item;
        bindItemEvents(headerBox, item);

        // The compact title: a small bold text, no line. While the menu is closed: a short line under the icons.
        if (box.compact) {
            const titleWidth = box.expandedWidth - COMPACT_HEADER_LEFT - COMPACT_HEADER_RIGHT;
            headerBox.title = Label(COMPACT_HEADER_LEFT, 0, titleWidth, HEADER_HEIGHT, {
                fontFamily: "opensans-bold",
                fontSize: 12,
                textColor: box.titleColor,
                lineHeight: HEADER_HEIGHT + "px",
                ellipsis: 1,
            });
            setText(headerBox.title, item.text);
            headerBox.closedLine = Box(ROW_PADDING, Math.round(HEADER_HEIGHT / 2), ICON_SIZE, 1, {
                color: box.titleColor,
                opacity: CLOSED_LINE_OPACITY,
            });
            if (isRightSide) {
                headerBox.title.props({ right: COMPACT_HEADER_LEFT, textAlign: "right" });
                headerBox.closedLine.right = ROW_PADDING;
            }
            paintHeader(headerBox);
            endBox();
            return headerBox;
        }

            // BOX: Line
            Box(0, 0, 100, 1, {
                color: box.titleColor,
            });
            that.top = 14;
            that.opacity = 0.50;
            if (isRightSide) that.right = 0;

            AutoLayout({
                align: isRightSide ? "right center" : "left center",
                padding: [40, 0],
            });

                // Header text
                const headerText = Label({
                    textColor: box.titleColor,
                    fontSize: 12,
                    color: box.backgroundColor,
                    padding: [12, 0],
                });
                setText(headerText, item.text);
                headerText.css = { fontWeight: "bold", textTransform: "uppercase" };

            endAutoLayout();

        endBox();

        return headerBox;

    };

    // KEYBOARD:
    let isOpenedByKeys = 0;       // 1: the keyboard opened the closed hover menu, it closes when the focus leaves

    // The items in the order they are seen: the scrolling ones, then the ones at the bottom
    const listButtons = function () {
        const rows = [...box.topBox.elem.children, ...box.bottomBox.elem.children];
        return rows.map(function (elem) {
            return itemElements.find(function (element) { return element.elem === elem; });
        }).filter(function (element) { return element && element.data.type === "button"; });
    };

    // One item in the Tab order: the one with the focus, else the selected one, else the first one
    const updateTabStop = function () {
        if (!box.bottomBox) return; // (the first items, before the menu is ready)
        const buttons = listButtons();
        const stop = buttons.find(function (element) { return element.elem === document.activeElement; }) ||
            buttons.find(function (element) { return element.data.key === selectedItemKey; }) || buttons[0];
        buttons.forEach(function (element) { element.tabIndex = (element === stop) ? 0 : -1; });
    };

    const onMenuKey = function (self, event) {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const buttons = listButtons();
        const index = buttons.findIndex(function (element) { return element.elem === event.target; });
        if (index < 0) return;
        const targets = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: buttons.length - 1 };
        const isPress = (event.key === "Enter" || event.key === " ");
        if (!isPress && targets[event.key] === undefined) return;
        event.preventDefault();
        event.stopPropagation();
        if (isPress) {
            if (!event.repeat) buttons[index].elem.click();
            return;
        }
        const next = buttons[targets[event.key]];
        if (next) next.elem.focus();
    };

    const onFocusLeave = function (self, event) {
        if (!isOpenedByKeys || box.elem.contains(event.relatedTarget)) return;
        isOpenedByKeys = 0;
        // WHY :hover: a mouse that is over the menu keeps it open, as its hover does
        if (!box.elem.matches(":hover")) collapseMenu();
    };

    box.clearSelection = function() {

        // The item selected before is not selected any more
        if (selectedItemKey) {
            const prev = itemElements.find(el => el.data.key === selectedItemKey);
            if (prev && prev.data.type === "button") {
                paintButtonItem(prev, "normal");
                prev.cursor = "pointer";
                prev.aria = { current: null };
            }

            selectedItemKey = null;
            updateTabStop();
        }

    }

    // Select an item (its look)
    const selectItem = function(itemKey) {

        // The item selected before is not selected any more
        box.clearSelection();

        // Select the new item
        const current = itemElements.find(el => el.data.key === itemKey);
        if (current && current.data.type === "button") {
            paintButtonItem(current, "selected");
            current.cursor = "default";
            current.aria = { current: "true" };

            selectedItemKey = itemKey;
            updateTabStop();
        }

    };

    // Expand menu
    const expandMenu = function() {
        if (isExpanded) return;

        isExpanded = 1;
        box.state = "expanded";
        box.width = box.expandedWidth;
        paintShadow();
        paintHeaders();

        box.onMenuToggle(box, 1);
    };

    // Collapse menu
    const collapseMenu = function() {
        if (box.pinned || !isExpanded) return;

        isExpanded = 0;
        isOpenedByDrop = 0;
        box.state = "collapsed";
        box.width = WIDTH;
        paintShadow();
        paintHeaders();

        box.onMenuToggle(box, 0);
    };

    // The shadow of the open menu over the page (expandedShadow)
    const paintShadow = function() {
        box.boxShadow = (isExpanded && box.expandedShadow) ? box.expandedShadow : "";
    };

    // Is this a touch device? (No mouse hover.)
    const isTouchDevice = function() {
        // WHY: "hover: none" is the real question (a tablet, a phone). basic.isMobile() is the fallback for old browsers.
        if (window.matchMedia && window.matchMedia("(hover: none)").matches) return 1;
        if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return 1;
        return basic.isMobile();
    };

    // Tap outside the menu: close it. (Only in tap mode)
    const onDocumentPointerDown = function(self, event) {
        if (!box || !useTapMode || !isExpanded) return;
        if (box.elem.contains(event.target)) return;
        collapseMenu();
    };

    // DROPS AND REORDER:
    let drag = null;              // { item, y }: a reorderable item pressed (dragged after DRAG_THRESHOLD px)
    let skipClick = false;        // WHY: the click that ends a drag must not open the item
    let dropMark = null;          // the part that shows the drop (a row or the items' box)
    let dropTarget = null;        // the item under the drop, or null
    let dropBefore = null;        // where the drop goes among the reorderable items (null: at the end)
    let isDropMarked = 0;

    const isPointIn = function (rect, x, y) {
        return x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;
    };

    // WHY the scrolling box too: a row scrolled out of sight keeps its place, under the bottom items or above the box
    const findItemAt = function (x, y) {
        const scrollRect = box.scrollableBox.elem.getBoundingClientRect();
        const found = itemElements.find(function (element) {
            if (!isPointIn(element.elem.getBoundingClientRect(), x, y)) return false;
            const isBottomItem = box.bottomBox.elem.contains(element.elem);
            return isBottomItem || isPointIn(scrollRect, x, y);
        });
        return found || null;
    };

    const itemOf = function (elem) {
        const found = itemElements.find(function (element) { return element.elem === elem; });
        return found ? found.data : null;
    };

    // The item after this row in its box (null: it is the last one)
    const findNextItem = function (element) {
        return itemOf(element.elem.nextElementSibling);
    };

    const isFixedItem = function (item) {
        return Boolean(item) && item.type !== "header" && !item.reorderable;
    };

    // The rows of the section that holds this row: its title (none over the first title) and its items
    const findSection = function (element) {
        const rows = itemElements.filter(function (other) { return box.topBox.elem.contains(other.elem); });
        let first = rows.indexOf(element);
        if (first < 0) return null; // (a bottom item)
        let last = first;
        while (first > 0 && rows[first].data.type !== "header") first--;
        while (rows[last + 1] && rows[last + 1].data.type !== "header") last++;
        return { first: rows[first], last: rows[last] };
    };

    // Where a dropped item goes over this row: { element, isBefore, beforeItem } (null: it does not go here)
    const findItemPlace = function (element, y) {
        if (!element || !element.data.reorderable) return null;
        const rect = element.elem.getBoundingClientRect();
        const nextItem = findNextItem(element);
        let isBefore = (y < rect.top + rect.height / 2);
        if (element.data.type === "header") {
            // WHY: nothing goes among fixed items; the title of such a section takes the drop to the other side of it
            const isFixedOver = isFixedItem(itemOf(element.elem.previousElementSibling));
            const isFixedUnder = isFixedItem(nextItem);
            if (isFixedOver && isFixedUnder) return null;
            if (isFixedOver || isFixedUnder) isBefore = isFixedUnder;
        }
        return { element: element, isBefore: isBefore, beforeItem: isBefore ? element.data : nextItem };
    };

    // Where a dragged title goes: before or after the whole section under it
    const findTitlePlace = function (element, y) {
        const section = element ? findSection(element) : null;
        if (!section) return null;
        const top = section.first.elem.getBoundingClientRect().top;
        const bottom = section.last.elem.getBoundingClientRect().bottom;
        // WHY: the items over the first title have none; a title before them would take them into its section
        const isBefore = section.first.data.type === "header" && y < (top + bottom) / 2;
        if (isBefore) return { element: section.first, isBefore: true, beforeItem: section.first.data };
        return { element: section.last, isBefore: false, beforeItem: findNextItem(section.last) };
    };

    // The row of an item of the scrolling part. WHY by the key: setItems() may bring new items while one is dragged
    const findRow = function (item) {
        const found = itemElements.find(function (element) {
            return element.data.key === item.key && box.topBox.elem.contains(element.elem);
        });
        return found || null;
    };

    // Where a dragged item or title goes: beside the row under the pointer; over the first row or in the empty part
    // under the last one, beside that row (null: it does not go here)
    const findDragPlace = function (element, x, y, draggedItem) {
        const isTitleDragged = (draggedItem.type === "header");
        const findPlace = isTitleDragged ? findTitlePlace : findItemPlace;
        if (element) return findPlace(element, y);
        if (y >= box.bottomBox.elem.getBoundingClientRect().top) return null;
        const scrollRect = box.scrollableBox.elem.getBoundingClientRect();
        const nearestY = basic.clamp(y, scrollRect.top, scrollRect.bottom - 1);
        const nearest = findItemAt(x, nearestY);
        if (nearest) return findPlace(nearest, nearestY);
        const last = itemElements.find(function (other) { return other.elem === box.topBox.elem.lastElementChild; });
        if (!last) return null;
        // WHY: nothing goes among fixed items; the last place is over the title of their section
        const row = (!isTitleDragged && isFixedItem(last.data)) ? findSection(last).first : last;
        return findPlace(row, nearestY);
    };

    // A drop there changes nothing: just before or just after itself (a title: its section)
    const isOwnPlace = function (item, beforeItem) {
        const row = findRow(item);
        if (!row) return false;
        const lastRow = (item.type === "header") ? findSection(row).last : row;
        return beforeItem === row.data || beforeItem === findNextItem(lastRow);
    };

    // WHY at the next row: the bottom of a row and the top of the next one are one place; a line at each looked like two
    const paintDropLine = function (place) {
        const nextElem = place.isBefore ? null : place.element.elem.nextElementSibling;
        const nextRow = itemElements.find(function (element) { return element.elem === nextElem; });
        const scrollBottom = box.scrollableBox.elem.getBoundingClientRect().bottom;
        const isNextSeen = Boolean(nextRow) && nextElem.getBoundingClientRect().top <= scrollBottom - DROP_LINE;
        const lineY = (place.isBefore || isNextSeen) ? DROP_LINE : -DROP_LINE;
        dropMark = isNextSeen ? nextRow : place.element;
        dropMark.css.boxShadow = `inset 0 ${lineY}px 0 0 ${box.selectedTextColor}`;
    };

    // Marks where a drop at x, y goes. draggedItem: an item or a title of the menu is dragged (it goes only among the
    // reorderable ones); null: paths are dropped (anywhere in the menu, at the end when not over a reorderable item).
    const markDropAt = function (x, y, draggedItem) {
        clearDropMark();
        if (!isPointIn(box.elem.getBoundingClientRect(), x, y)) return null;
        const element = findItemAt(x, y);
        const target = element ? element.data : null;
        const place = draggedItem ? findDragPlace(element, x, y, draggedItem) : findItemPlace(element, y);
        if (draggedItem && (!place || isOwnPlace(draggedItem, place.beforeItem))) return null;
        if (place) {
            dropBefore = place.beforeItem;
            paintDropLine(place);
        } else {
            dropBefore = null;
            dropMark = box.scrollableBox;
            dropMark.css.boxShadow = `inset 0 0 0 ${DROP_LINE}px ${box.selectedTextColor}`;
        }
        dropTarget = target;
        isDropMarked = 1;
        return target;
    };

    const clearDropMark = function () {
        if (dropMark) dropMark.css.boxShadow = "";
        dropMark = null;
        dropTarget = null;
        dropBefore = null;
        isDropMarked = 0;
    };

    // A closed hover menu opens while paths are dragged over it: its texts show where they go.
    let isOpenedByDrop = 0;
    const closeAfterDrop = function () {
        if (!isOpenedByDrop) return;
        isOpenedByDrop = 0;
        // WHY :hover: a mouse that is still over the menu keeps it open, as its hover does
        if (!box.elem.matches(":hover")) collapseMenu();
    };

    box.clearDrop = function () {
        clearDropMark();
        closeAfterDrop();
    };
    // USAGE: menu.clearDrop() // The drop left the window, or it was cancelled.

    // Returns the item under x, y (null: none, or outside the menu)
    box.markDrop = function (x, y) {
        const target = markDropAt(x, y, null);
        if (!isDropMarked) {
            closeAfterDrop();
            return target;
        }
        if (isExpanded || box.pinned || useTapMode) return target;
        expandMenu();
        isOpenedByDrop = 1;
        return markDropAt(x, y, null); // (again: the rows are wider now)
    };
    // USAGE: menu.markDrop(event.clientX, event.clientY) // While paths are dragged over the page.

    // Returns 1 when the menu took the paths (they fell inside it and onDrop is given)
    box.dropPaths = function (paths, x, y) {
        markDropAt(x, y, null);
        const isAccepted = isDropMarked && (typeof box.onDrop === "function");
        const target = dropTarget;
        const beforeItem = dropBefore;
        box.clearDrop();
        if (isAccepted) box.onDrop(box, paths, target, beforeItem);
        return isAccepted ? 1 : 0;
    };
    // USAGE: menu.dropPaths(["/Users/me/Music"], event.clientX, event.clientY)

    const paintDragged = function (item, isDragged) {
        const row = findRow(item);
        const ownOpacity = item.muted ? MUTED_OPACITY : 1;
        if (row) row.opacity = isDragged ? DRAGGED_OPACITY : ownOpacity;
    };

    const cancelDrag = function () {
        if (drag && skipClick) paintDragged(drag.item, 0);
        drag = null;
        clearDropMark();
        box.after(0, function () { skipClick = false; }); // (after the click of the same press)
    };

    const onDragMove = function (self, event) {
        if (!drag) return;
        // WHY: a press released outside the window sends no pointerup; a move with no button ends that drag
        if (event.buttons === 0) {
            cancelDrag();
            return;
        }
        const isStill = Math.abs(event.clientY - drag.y) < DRAG_THRESHOLD;
        if (!skipClick && isStill) return;
        if (!skipClick) paintDragged(drag.item, 1);
        skipClick = true;
        markDropAt(event.clientX, event.clientY, drag.item);
    };

    const onDragEnd = function (self, event) {
        if (!drag) return;
        const item = drag.item;
        const wasDragged = skipClick;
        markDropAt(event.clientX, event.clientY, item);
        const isAccepted = wasDragged && isDropMarked;
        const beforeItem = dropBefore;
        cancelDrag();
        if (isAccepted) box.onReorder(box, item, beforeItem);
    };

    // *** PUBLIC FUNCTIONS:

    // "auto": Tap on a touch device, hover with a mouse. 1: Always tap, 0: Always hover.
    box.setOpenOnClick = function(openOnClick) {
        box.openOnClick = openOnClick;
        if (openOnClick === "auto") {
            useTapMode = isTouchDevice();
        } else if (openOnClick === "direct") {
            useTapMode = 1;
        } else {
            useTapMode = basic.isOn(openOnClick) ? 1 : 0;
        }
        if (!useTapMode) collapseMenu(); // WHY: Hover mode starts closed; the mouse decides.
        return useTapMode;
    };
    // USAGE: leftMenu.setOpenOnClick(1) // Returns 1 if the menu opens with a tap.

    box.isTapMode = function() {
        return useTapMode;
    };

    // WHY: box.superRemove is overwritten by a component that extends this one, so the local copy is called below.
    const superRemove = box.remove;
    box.superRemove = superRemove;
    box.remove = function () {

        if (!box) return; // WHY: remove() can be called twice (also by the parent's remove()).
        superRemove.call(box); // NOTE: basic.js remove(). It cleans all the events and the objects inside.
        box = null;

    };

    // Add item to top of menu
    const addTopItem = function (item) {

        itemList.push(item);
        const element = item.type === "button" ? createButtonItem(item) : createHeaderItem(item);
        itemElements.push(element);

        // Add to UI at top using topBox
        box.topBox.add(element);

        return element;
    };
    box.addItemToTop = function(item) {
        const element = addTopItem(item);
        updateTabStop();
        return element;
    };

    // Add item to bottom of menu
    box.addItemToBottom = function(item) {

        itemList.push(item);
        const element = item.type === "button" ? createButtonItem(item) : createHeaderItem(item);
        itemElements.push(element);
        
        // Added at the bottom of the menu
        box.bottomBox.add(element);
        resizeScrollableBox(); // (at once: the room of the scrolling items is right in the first frame)
        updateTabStop();

        return element;

    };

    // Remove item by key
    box.removeItem = function(itemKey) {

        if (itemKey === selectedItemKey) box.clearSelection(); // The selected item is removed: the selection is cleared first.
        
        const index = itemList.findIndex(item => item.key === itemKey);
        if (index !== -1) {
            const element = itemElements[index];
            element.remove();
            itemList.splice(index, 1);
            itemElements.splice(index, 1);
            updateTabStop();
        }

    };

    // The items of the scrolling part change (a new order, a favorite more). The bottom items stay.
    box.setItems = function (items) {
        const selectedKey = selectedItemKey;
        const scrollTop = box.scrollableBox.elem.scrollTop;
        const topItems = itemElements.filter(function (element) { return box.topBox.elem.contains(element.elem); });
        const focused = topItems.find(function (element) { return element.elem === document.activeElement; });
        const focusedKey = focused ? focused.data.key : null;
        const wasOpenedByKeys = isOpenedByKeys;
        isOpenedByKeys = 0; // WHY: the focus leaves a removed row; the menu must not close and open again for it
        // WHY by the row, not by its key: a bottom item may have the same key
        if (topItems.some(function (element) { return element.data.key === selectedKey; })) box.clearSelection();
        topItems.forEach(function (element) {
            const index = itemElements.indexOf(element);
            element.remove();
            itemList.splice(index, 1);
            itemElements.splice(index, 1);
        });
        box.items = items;
        const newElements = items.map(addTopItem);
        const isStillThere = items.some(function (item) { return item.key === selectedKey; });
        if (selectedKey !== null && isStillThere) selectItem(selectedKey);
        updateTabStop();
        box.scrollableBox.elem.scrollTop = scrollTop;
        // The keyboard stays on its item (the page often sets the items again after a press on one)
        const nextFocused = focused && newElements.find(function (element) { return element.data.key === focusedKey; });
        if (nextFocused && nextFocused.data.type === "button") {
            isOpenedByKeys = wasOpenedByKeys;
            nextFocused.elem.focus({ preventScroll: true });
        } else if (wasOpenedByKeys) {
            collapseMenu();
        }
    };
    // USAGE: menu.setItems([{ key: "music", type: "button", text: "Music", iconFile: "music.svg" }])

    // Get selected item
    box.getSelectedItem = function() {
        return itemList.find(item => item.key === selectedItemKey);
    };

    // Set selected item
    box.setSelectedItem = function(itemKey) {
        selectItem(itemKey);
    };

    // Expand menu programmatically
    box.expand = function() {
        expandMenu();
    };

    // Collapse menu programmatically
    box.collapse = function() {
        collapseMenu();
    };

    // Toggle menu state
    box.toggle = function() {
        if (isExpanded) {
            collapseMenu();
        } else {
            expandMenu();
        }
    };

    // *** OBJECT VIEW:
    box.cursor = "default";
    box.color = box.backgroundColor;
    box.height = `calc(100% - ${box.topBarHeight}px)`;
    box.width = box.pinned ? box.expandedWidth : WIDTH;
    box.bottom = 0;
    // WHY right: the menu grows to the left from the edge of its box (side: "right")
    if (isRightSide) box.right = 0;
    else box.left = 0;
    box.round = 0;

        const SPACE_BETWEEN = box.compact ? 8 : 30;
        const COMPACT_SCROLL_BAR = {
            bar_width: 3,
            bar_mouseOverWidth: 10,
            bar_wideHitArea: 1,
            showGrip: 1,
            bar_gripColor: box.backgroundColor,
            showDots: 0,
            neverHide: 1,
        };
    
        box.scrollableBox = startBox(0, SPACE_BETWEEN, box.expandedWidth, 0);
        if (isRightSide) that.right = 0; // (the part seen while it is closed: the icons at the edge)
        that.color = "transparent";
        that.scrollY = 1;

            box.topBox = VGroup({
                align: "top left",
                gap: 0,
                padding: 0,
                height: "auto",
                width: "100%",
            });
            that.position = "relative";

            // Add initial items
            box.items.forEach(addTopItem);

            endGroup();

        endBox();

        // SCROLL BAR:
        box.scrollBar = ScrollBar({
            scrollableBox: box.scrollableBox,
            bar_border: 0,
            bar_round: 3,
            bar_borderColor: "rgba(0, 0, 0, 1)",
            bar_width: 4,
            bar_mouseOverWidth: 4,
            bar_mouseOverColor: box.scrollBarColor,
            bar_opacity: 0.4,
            bar_mouseOverOpacity: 0.9,
            bar_padding: 2,
            bar_color: box.scrollBarColor,
            neverHide: 0,
            showDots: 1,
            // The bar of the minimal theme: thin, wider under the mouse, a grip in the color of the menu
            ...(box.compact ? COMPACT_SCROLL_BAR : {}),
        });

        const resizeScrollableBox = function() {
            box.scrollableBox.height = box.height - (SPACE_BETWEEN * 2) - box.bottomBox.height - SPACE_BETWEEN;
        };

        // WHY a frame later: a height set in the callback of a resize made the browser warn of a ResizeObserver loop
        //     (components-test, every run). At create time and in addItemToBottom it is set at once.
        let isResizeQueued = 0;
        const queueResize = function() {
            if (isResizeQueued) return;
            isResizeQueued = 1;
            requestAnimationFrame(function () {
                isResizeQueued = 0;
                if (!box) return;
                resizeScrollableBox();
            });
        };

        // Menu container
        box.bottomBox = VGroup({
            align: "bottom left",
            gap: 0,
            padding: 0,
            height: "auto",
            width: box.expandedWidth,
        });
        that.bottom = SPACE_BETWEEN;
        if (isRightSide) that.right = 0;
        else that.left = 0;
        that.color = "transparent";
        box.bottomBox.onResize(queueResize);
        // WHY the menu itself, not the page: its box may get another height while the page keeps its size
        box.onResize(queueResize);
        updateTabStop();
        resizeScrollableBox(); // (at once: the first view has its height, no frame without it)

    endGroup();

    // BOX: The line at the right side (lineColor)
    // WHY a box made last (not a border of the menu): the colors of the selected item covered a line under them, and a
    //     border takes a px of the 40 px of the icons
    if (box.lineColor) {
        box.line = Box({ right: 0, top: 0, width: 1, height: "100%", color: box.lineColor });
        if (isRightSide) box.line.left = 0;
    }

    // *** OBJECT INIT CODE:
    
    box.setOpenOnClick(box.openOnClick);
    if (box.pinned) expandMenu();

    // The drag of a reorderable item (on the window: the pointer leaves the menu while it moves)
    if (box.onReorder) {
        box.listenTo(window, "pointermove", onDragMove);
        box.listenTo(window, "pointerup", onDragEnd);
        box.listenTo(window, "blur", cancelDrag);
        box.listenTo(window, "pointercancel", cancelDrag);
        box.listenTo(window, "keydown", function (self, event) {
            if (event.key === "Escape" && drag) cancelDrag();
        });
    }

    // Hover events for expansion (mouse)
    box.on("mouseenter", function() {
        if (useTapMode) return;
        expandMenu();
    });

    box.on("mouseleave", function() {
        if (useTapMode) return;
        collapseMenu();
    });

    box.on("keydown", onMenuKey);
    box.on("focusout", onFocusLeave);

    if (box.onEmptyContext) {
        box.on("contextmenu", function (self, event) {
            if (event.defaultPrevented) return; // (the right click of an item)
            event.preventDefault();
            box.onEmptyContext(box, event);
        });
    }

    // Tap on the menu (also on an empty place of it): open it. (Touch device)
    box.on("click", function() {
        if (useTapMode && !isExpanded && box.openOnClick !== "direct") expandMenu();
    });

    // WHY: Capture, so it also works when the tap is stopped by another object. (Ex: a page that closes its own menu)
    box.listenTo(document, "pointerdown", onDocumentPointerDown, true); // NOTE: Removed by remove().

    return endObject(box);

};

// *** STYLE PACKAGES:
// USAGE: LeftMenu({ styleName: "light" })
// USAGE: LeftMenu({ styleName: "light", selectedColor: "#DCEBEC" }) // A param you give wins over the package.
// NOTE: Every package has "style: {}": the mark of a package of params (basic.js v26.10.27). A package needs only
//       the params that differ from LeftMenuDefaults (dark).
LeftMenu.styles = {

    // The look of LeftMenuDefaults: a dark menu with a red selection.
    dark: { style: {} },

    // For a light page: a light menu with a line at its right side and a soft shadow while it is
    // open over the page; the cyan of SmartButton (#5BBAC1) in light tones;
    // dark icons and a dark scroll bar.
    light: {
        style: {},
        backgroundColor: "#F7F7F5",
        hoverColor: Black(0.05),
        selectedColor: "#D1ECEE", // (#5BBAC1, 28 % on white)
        focusColor: "#3D7A6B",
        titleColor: "#3D8F96", // (a darker #5BBAC1: it reads on the light menu)
        textColor: Black(0.6),
        selectedTextColor: Black(0.88),
        invertIconColor: 0,
        lineColor: Black(0.08),
        expandedShadow: "6px 0 18px " + Black(0.08),
        scrollBarColor: "#373836",
    },

};

// The minimal theme (_designs/minimal-theme.htm): compact rows on the ground of the window, a line at its right side,
// the selection a faint row with the ink of the text. minimalDark inverts the icons as dark does.
LeftMenu.createMinimalStyle = function (c) {
    return {
        style: {},
        compact: 1,
        itemHeight: 31,
        topBarHeight: 0,
        backgroundColor: c.ground,
        hoverColor: c.hover,
        selectedColor: c.hover,
        focusColor: c.ink,
        titleColor: c.soft,
        textColor: c.text,
        selectedTextColor: c.ink,
        invertIconColor: c.dark ? 1 : 0,
        lineColor: c.line,
        scrollBarColor: c.scrollBar,
    };
};
LeftMenu.MINIMAL_COLORS = {
    ground: "#FFFFFF", ink: "#1F1F1F", text: Black(.85), soft: Black(.55), line: Black(.2), hover: Black(.06),
    focus: "#3D8BD9", danger: "#C24A36", scrollBar: "#373836", packageName: "minimal", dark: false,
};
LeftMenu.MINIMAL_DARK_COLORS = {
    ground: "#1A1A19", ink: "#EDEDEB", text: White(.88), soft: White(.55), line: White(.18), hover: White(.08),
    focus: "#7FB6DE", danger: "#FF9F93", scrollBar: "#CFCFCD", packageName: "minimalDark", dark: true,
};
LeftMenu.styles.minimal = LeftMenu.createMinimalStyle(LeftMenu.MINIMAL_COLORS);
LeftMenu.styles.minimalDark = LeftMenu.createMinimalStyle(LeftMenu.MINIMAL_DARK_COLORS);
