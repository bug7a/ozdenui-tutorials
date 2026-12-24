/* Bismillah */

/*

Breadcrumbs - v26.09

UI COMPONENT TEMPLATE
- Shows the location of the current page in a hierarchy. (Ex: Home / Products / Laptops)
- Style packages: light, dark, minimal and minimalDark.
- The last item is the current page: not clickable, bold, aria-current="page".
- Separator: "chevron" (drawn with code) or any text. (Ex: "/", "›", "•")
- Collapse: With maxItems, the middle items are shown as "…". Click it to expand.
- Items can have an icon (iconFile) and a url.
- Keyboard: Tab to focus an item, Enter or Space to click.

ITEM: { text, key, url, iconFile, data }
- A string is also accepted: "Home" -> { text: "Home" }
- url: If it is set, the page goes to the url on click. (onClick can return false to stop it.)

Started Date: September 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// Default values:
const BreadcrumbsDefaults = {
    key: "0",
    width: "auto", // "auto": Wraps the items. A number or "100%": Fixed width.
    height: "auto",
    items: [], // [{ text, key, url, iconFile, data }] or ["Home", "Products"]
    separator: "chevron", // "chevron" or a text. (Ex: "/", "›", "•")
    maxItems: 0, // 0: No collapse. Ex: 4 -> Home / … / Laptops / Lenovo
    itemsBeforeCollapse: 1,
    itemsAfterCollapse: 2,
    maxItemWidth: 180, // Long texts are cut with "...". 0: No limit.
    wrap: 0, // 1: Items move to the next line when there is no space.
    trimOnClick: 0, // 1: Clicking an item removes the items after it. (In-app navigation)
    currentClickable: 0, // 1: The last item can be clicked too.
    enabled: 1,
    ariaLabel: "Breadcrumb",
    onClick: function (self, item, index) { }, // return false: Do not go to item.url
    onChange: function (self) { }, // When items change with code or trimOnClick.
    styleName: "light",
    style: {
        layout: {
            gap: 4,
        },
        item: {
            fontSize: 14,
            textColor: Black(0.55),
            color: "transparent",
            round: 6,
            padding: [6, 3],
        },
        itemHover: {
            textColor: Black(0.9),
            color: Black(0.05),
        },
        current: {
            textColor: Black(0.85),
            fontFamily: "opensans-bold",
        },
        separator: {
            fontSize: 14,
            textColor: Black(0.3),
            size: 6, // Chevron size
        },
        icon: {
            width: 16,
            height: 16,
        },
        focus: {
            color: "#3871E0",
        },
        disabled: {
            opacity: 0.4,
        },
    }
};

const Breadcrumbs = function (params = {}) {

    // Merge params:
    basic.applyStylePackage(params, Breadcrumbs.styles, BreadcrumbsDefaults);
    mergeIntoIfMissing(params, BreadcrumbsDefaults);

    // Edit params, if needed:
    params.color = "transparent";
    params.height = "auto";
    const isAutoWidth = (String(params.width) === "auto"); // WHY: Read before startObject: box.width gives the measured width, never "auto".

    // BOX: Component container
    let box = startObject(params);

    // *** PRIVATE VARIABLES:
    const _s = box.style;
    let parts = []; // Created objects (items, separators, ellipsis)
    let isExpanded = 0;

    // *** PUBLIC VARIABLES:
    // [var] Items: [{ text, key, url, iconFile, data }]
    box.items = [];

    // *** PRIVATE FUNCTIONS:

    // WHY: Not the createIn() of basic.js: render() needs the start stack of the caller (see its WHY line).
    const createPartsIn = function (container, func) {
        const previous = getDefaultContainerBox();
        setDefaultContainerBox(container);
        func();
        setDefaultContainerBox(previous);
    };

    const normalizeItem = function (item) {
        if (typeof item == "string" || typeof item == "number") {
            return { text: String(item) };
        }
        return Object.assign({ text: "" }, item);
    };

    // Returns: [{ type: "item", item, index }, { type: "ellipsis" }, ...]
    const getVisibleEntries = function () {

        const count = box.items.length;
        const before = Math.max(1, box.itemsBeforeCollapse);
        const after = Math.max(1, box.itemsAfterCollapse);

        const entries = box.items.map(function (item, index) {
            return { type: "item", item: item, index: index };
        });

        // WHY: Collapse only if it hides at least 2 items. Hiding 1 item behind "…" saves no space.
        const needsCollapse = box.maxItems > 0 && count > box.maxItems && count - before - after >= 2;
        if (!needsCollapse || isExpanded) return entries;

        return entries.slice(0, before)
            .concat([{ type: "ellipsis" }])
            .concat(entries.slice(count - after));

    };

    // style.item.padding: 4 or [x, y] -> [x, y]
    const getPadding = function () {
        const padding = _s.item.padding;
        if (!Array.isArray(padding)) {
            const size = basic.num(padding) || 0;
            return [size, size];
        }
        const paddingY = (padding.length > 1) ? padding[1] : padding[0];
        return [padding[0], paddingY];
    };

    // CSS padding text: "3px 6px"
    const getPaddingCss = function () {
        const padding = getPadding();
        return padding[1] + "px " + padding[0] + "px";
    };

    const setItemHover = function (itemBox, isOver) {
        const style = (isOver) ? _s.itemHover : _s.item;
        itemBox.color = style.color;
        itemBox.label.textColor = style.textColor;
    };

    // Visible focus ring only for the keyboard. (Not for a mouse click.)
    const addFocusRing = function (obj) {
        obj.on("focus", function () {
            if (obj.elem.matches(":focus-visible")) {
                obj.boxShadow = "0 0 0 2px " + _s.focus.color;
            }
        });
        obj.on("blur", function () {
            obj.boxShadow = "none";
        });
    };

    // Makes an object work like a link: role, tab, Enter/Space.
    const makeClickable = function (obj, func) {

        obj.role = "link";
        obj.tabIndex = (box.enabled == 1) ? 0 : -1;
        obj.cursor = (box.enabled == 1) ? "pointer" : "default";
        obj.css.outline = "none";
        obj.clickable = 1;

        obj.on("click", function (self, event) {
            if (box.enabled == 1) func(event);
        });

        obj.on("keydown", function (self, event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (box.enabled == 1) func(event);
            }
        });

        addFocusRing(obj);

    };

    const createSeparator = function () {

        let sep;

        if (box.separator == "chevron") {

            const size = _s.separator.size;

            // BOX: Chevron (a rotated corner)
            sep = Box({
                width: size,
                height: size,
                color: "transparent",
            });
            sep.css = {
                borderTop: "1.5px solid " + _s.separator.textColor,
                borderRight: "1.5px solid " + _s.separator.textColor,
                transform: "rotate(45deg)",
                margin: "0 " + Math.round(size / 2 + 2) + "px 0 " + Math.round(size / 2) + "px",
            };

        } else {

            // LABEL: Text separator
            sep = Label({
                plainText: box.separator,
                fontSize: _s.separator.fontSize,
                textColor: _s.separator.textColor,
            });
            sep.css = { whiteSpace: "nowrap", padding: "0 2px" };

        }

        sep.shrink = 0;
        sep.aria = { hidden: "true" }; // WHY: Screen readers should not read "/" between items.
        return sep;

    };

    const createEllipsis = function () {

        const btn = Label({
            text: "…",
            fontSize: _s.item.fontSize,
            textColor: _s.item.textColor,
            color: _s.item.color,
            round: _s.item.round,
        });
        btn.css.padding = getPaddingCss();
        btn.shrink = 0;
        btn.elem.title = "Show all";
        btn.aria = { label: "Show all items" };

        makeClickable(btn, function () {
            box.expand();
        });

        btn.on("mouseenter", function () {
            if (box.enabled != 1) return;
            btn.color = _s.itemHover.color;
            btn.textColor = _s.itemHover.textColor;
        });
        btn.on("mouseleave", function () {
            btn.color = _s.item.color;
            btn.textColor = _s.item.textColor;
        });

        return btn;

    };

    const createItem = function (item, index) {

        const isCurrent = (index == box.items.length - 1);
        const isClickable = !isCurrent || box.currentClickable == 1;

        // GROUP: Item (icon + label)
        const itemBox = HGroup({
            width: "auto",
            height: "auto",
            align: "left center",
            gap: 6,
            color: _s.item.color,
            round: _s.item.round,
        });
        itemBox.css = { padding: getPaddingCss(), minWidth: "0" };
        itemBox.shrink = (isCurrent) ? 1 : 0;
        itemBox.setMotion("background-color 0.15s");
        itemBox.item = item;
        itemBox.index = index;

            // ICON: Optional
            if (item.iconFile) {
                itemBox.icon = Icon({
                    width: _s.icon.width,
                    height: _s.icon.height,
                });
                itemBox.icon.shrink = 0;
                itemBox.icon.elem.alt = "";
                itemBox.icon.load(item.iconFile);
            }

            // LABEL: Text
            itemBox.label = Label({
                plainText: item.text,
                fontSize: _s.item.fontSize,
                textColor: (isCurrent) ? _s.current.textColor : _s.item.textColor,
            });
            if (isCurrent && _s.current.fontFamily) itemBox.label.css.fontFamily = _s.current.fontFamily;
            itemBox.label.ellipsis = 1;
            if (box.maxItemWidth > 0) itemBox.label.css.maxWidth = box.maxItemWidth + "px";
            if (item.text) itemBox.elem.title = item.text; // Full text on mouse over

        endGroup();

        if (isCurrent) {
            itemBox.aria = { current: "page" };
        }

        if (isClickable) {

            makeClickable(itemBox, function (event) {
                box.clickItem(index, event);
            });

            itemBox.on("mouseenter", function () {
                if (box.enabled == 1) setItemHover(itemBox, 1);
            });
            itemBox.on("mouseleave", function () {
                setItemHover(itemBox, 0);
                if (isCurrent) itemBox.label.textColor = _s.current.textColor;
            });

        }

        return itemBox;

    };

    const render = function () {

        parts.forEach(function (obj) { obj.remove(); });
        parts = [];

        createPartsIn(box.content, function () {

            getVisibleEntries().forEach(function (entry, i) {

                // WHY: endGroup() (in createItem) sets the container to the last started group, not to box.content.
                // While the page is still being created, that is another box. So set it again for every part.
                setDefaultContainerBox(box.content);
                if (i > 0) parts.push(createSeparator());

                setDefaultContainerBox(box.content);
                if (entry.type == "ellipsis") {
                    parts.push(createEllipsis());
                } else {
                    parts.push(createItem(entry.item, entry.index));
                }

            });

        });

        updateView();

    };

    const updateView = function () {
        box.opacity = (box.enabled == 1) ? 1 : _s.disabled.opacity;
        box.content.css.flexWrap = (box.wrap == 1) ? "wrap" : "nowrap";
        box.aria = { disabled: (box.enabled == 1) ? "false" : "true" };
    };

    const setItemsSilent = function (items) {
        box.items = (items || []).map(normalizeItem);
        isExpanded = 0;
        render();
    };

    // *** PUBLIC FUNCTIONS:

    box.setItems = function (items, silent = 0) {
        setItemsSilent(items);
        if (!silent) box.onChange(box);
    };
    // USAGE: breadcrumbs.setItems(["Home", "Products", { text: "Laptops", key: "laptops" }])

    box.getItems = function () {
        return box.items.slice();
    };

    box.getCurrentItem = function () {
        return box.items[box.items.length - 1] || null;
    };

    // Add a new item to the end. It becomes the current item.
    box.addItem = function (item) {
        box.items.push(normalizeItem(item));
        render();
        box.onChange(box);
    };

    // Keep the items until the index. (Removes the items after it.)
    box.goTo = function (index) {
        if (index < 0 || index >= box.items.length - 1) return;
        box.items = box.items.slice(0, index + 1);
        isExpanded = 0;
        render();
        box.onChange(box);
    };

    // Remove the current item. (Go one level up.)
    box.back = function () {
        box.goTo(box.items.length - 2);
    };

    // Same as a user click. (onClick, url, trimOnClick)
    box.clickItem = function (index, event) {

        const item = box.items[index];
        if (!item || box.enabled != 1) return;

        const result = box.onClick(box, item, index, event);

        if (box.trimOnClick == 1) box.goTo(index);

        if (item.url && result !== false) {
            basic.go(item.url);
        }

    };

    // Show all the collapsed items.
    box.expand = function () {
        if (isExpanded) return;
        isExpanded = 1;
        render();
        // WHY: The ellipsis button is removed. Keep the keyboard focus inside the component.
        const firstHidden = parts.find(function (obj) { return obj.index == Math.max(1, box.itemsBeforeCollapse); });
        if (firstHidden && box.enabled == 1) firstHidden.elem.focus();
    };

    box.collapse = function () {
        if (!isExpanded) return;
        isExpanded = 0;
        render();
    };

    box.setSeparator = function (separator) {
        box.separator = separator;
        render();
    };
    // USAGE: breadcrumbs.setSeparator("/") or breadcrumbs.setSeparator("chevron")

    box.setMaxItems = function (maxItems) {
        box.maxItems = basic.num(maxItems);
        isExpanded = 0;
        render();
    };

    box.setEnabled = function (enabled) {
        box.enabled = basic.isOn(enabled) ? 1 : 0;
        render(); // WHY: tabIndex and cursor of every item change.
    };
    // USAGE: get: breadcrumbs.enabled, set: breadcrumbs.setEnabled(0)

    box.refresh = function () {
        render();
    };


    // *** OBJECT VIEW:

    box.role = "navigation";
    box.aria = { label: box.ariaLabel };

    // GROUP: Items row (created by render)
    box.content = HGroup({
        width: isAutoWidth ? "auto" : "100%",
        height: "auto",
        align: "left center",
        gap: _s.layout.gap,
        position: "relative", // WHY: Component size is "auto". A relative group makes the container wrap it.
    });

    endGroup();

    // *** OBJECT INIT CODE:

    box.enabled = basic.isOn(box.enabled) ? 1 : 0;
    setItemsSilent(params.items); // WHY: Copy the array. The default [] must not be shared between components.

    return endObject(box);

};

// *** STATIC FUNCTIONS:

// WHY: Label.text uses innerHTML. Item texts must not be read as HTML.
Breadcrumbs.escapeHtml = basic.escapeHtml; // (the name is kept: other code may use it)

// Creates items from a path. Every item has the path until it as key.
Breadcrumbs.fromPath = function (path, rootText = "Home", divider = "/") {

    const names = String(path).split(divider).filter(function (name) { return name !== ""; });
    const items = [{ text: rootText, key: divider }];

    let current = "";
    names.forEach(function (name) {
        current += divider + name;
        let text = name;
        try { text = decodeURIComponent(name); } catch (e) { } // WHY: "100%" is not a valid URI part.
        items.push({ text: text, key: current });
    });

    return items;

};
// USAGE: Breadcrumbs.fromPath("/docs/2026/report.pdf")
// -> [{ text: "Home", key: "/" }, { text: "docs", key: "/docs" }, { text: "2026", key: "/docs/2026" }, { text: "report.pdf", key: "/docs/2026/report.pdf" }]

Breadcrumbs.styles = { light: BreadcrumbsDefaults.style, dark: { item: { textColor: White(.65) }, itemHover: { textColor: White(.9), color: White(.08) }, current: { textColor: White(.9) }, separator: { textColor: White(.5) } } };

Breadcrumbs.createMinimalStyle = function (c) {
    return {
        layout: { gap: 2 }, item: { fontSize: 13, padding: [4, 4], textColor: c.soft },
        itemHover: { textColor: c.ink, color: c.hover }, current: { textColor: c.text },
        separator: { textColor: c.soft, size: 5 }, focus: { color: c.focus },
    };
};
Breadcrumbs.MINIMAL_COLORS = {
    ground: "#FFFFFF", ink: "#1F1F1F", text: Black(.85), soft: Black(.55), line: Black(.2), hover: Black(.06),
    focus: "#3D8BD9", danger: "#C24A36", scrollBar: "#373836", packageName: "minimal", dark: false,
};
Breadcrumbs.MINIMAL_DARK_COLORS = {
    ground: "#1A1A19", ink: "#EDEDEB", text: White(.88), soft: White(.55), line: White(.18), hover: White(.08),
    focus: "#7FB6DE", danger: "#FF9F93", scrollBar: "#CFCFCD", packageName: "minimalDark", dark: true,
};
Breadcrumbs.styles.minimal = Breadcrumbs.createMinimalStyle(Breadcrumbs.MINIMAL_COLORS);
Breadcrumbs.styles.minimalDark = Breadcrumbs.createMinimalStyle(Breadcrumbs.MINIMAL_DARK_COLORS);
