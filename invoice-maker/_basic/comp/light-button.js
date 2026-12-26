/* Bismillah */

/*

LightButton - v26.12

A LIGHT BUTTON for the things that are many: a button in every card or row of a long list (the parts of a hundred
recipes, the tags of a hundred products). It looks like SmartButton (comp/smart-button.js: the gray surface, the edge,
the same tones), but it is only a group with an icon and a label:
- Its look under the mouse, its press and its keyboard ring are one CSS rule for all the light buttons of the page
  (the colors of a button are CSS variables on it), so it listens only to its click and its keys.
- A look (styleName + tone) is made once and shared by every button that uses it: nothing is copied for each one
  (the same style object, a constant of the page, is shared too).
- 150 of them were made in 8 ms, 150 SmartButtons in 13.5 ms (the item atlas of Rust & Riddle); 3 elements and 2
  listeners each, against 4 and 7.
- WHEN: a button repeated many times. A single button (Save, a toolbar, a dialog) stays a SmartButton: it has the
  templates, the waiting clock, the two-click ask and the ripple.

- Style packages: "light" (default) and "dark": the light and dark of SmartButton (its ozden2 / ozden2Dark); "ozden"
  and "ozdenDark": the same with a line at the bottom (the default look of SmartButton); "minimal" and
  "minimalDark" (the minimal theme: 28 px high, a 13 px text, a 14 px icon, only a line that gets darker under the
  mouse), "minimalDanger" and "minimalDangerDark" (a delete in it: give it an icon drawn in the danger color). Select
  with styleName. The packages of MinimalAccent and MinimalThemes work too.
- tone: "white", "cyan" (the main action), "orange" (a delete), "yellow", "green", "blue"; on a dark page "cyanDark",
  "orangeDark", "yellowDark", "greenDark", "blueDark"; the main action of the minimal packages: "ink", "inkDark". "":
  the gray of the package. The colors of SmartButton.tones.
- style: your own keys over the look (the keys of LightButton.styles.light: color, hoverColor, textColor, edgeColor,
  hoverEdgeColor, bottomLine, round, fontSize, fontFamily, iconSize, iconOpacity, iconFilter, gap, padding,
  pressBrightness, pressScale, ringColor). Ex: style: { fontSize: 15, iconSize: 30, padding: 10 }
- labelText "": an icon button (a square); give it an ariaLabel.
- animated: 1 (default): pressed it goes in a little (0.15 s; not with prefers-reduced-motion). The color under the
  mouse changes with animated: 0 too.
- enabled: 0: no click, no keys, a faded look (setEnabled).
- Keyboard: it is in the Tab order; Enter and Space press it; the ring shows only for the keyboard (:focus-visible).

USAGE:
LightButton({ labelText: "Cable", iconFile: "assets/cable.png", onClick: function (self) { openItem(self.key); } });
LightButton({ labelText: "Lamp", tone: "cyan", key: "lamp", style: { fontSize: 15, iconSize: 30 } });
LightButton({ labelText: "", iconFile: "assets/plus.svg", ariaLabel: "Add", styleName: "dark" });
LightButton({ labelText: "Edit", styleName: "minimal", key: "7" }); // in every row of a data app
button.setLabelText("2 × Cable");
button.setTone("green");
button.setEnabled(0);

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

// Default values:
const LightButtonDefaults = {
    key: "0", // Your name for this object: read it in a callback (self.key)
    width: "auto",
    height: 44, // not given: the height of the package (minimal: 28)
    labelText: "",
    iconFile: "",
    tone: "", // "white", "cyan", "orange", "yellow", "green", "blue", "cyanDark"..., "ink" / "inkDark" (minimal). "": the gray of the package
    ariaLabel: "", // "": the labelText (an icon button needs it)
    enabled: 1,
    animated: 1, // 1: pressed it goes in a little
    onClick: function (self) { },
    styleName: "light", // "light", "dark", "ozden", "ozdenDark", "minimal", "minimalDark", "minimalDanger", "minimalDangerDark" or a name added to LightButton.styles
    style: {}, // Your own keys over the look (LightButton.styles.light lists them)
};

const LightButton = function (params = {}) {

    LightButton.addCss();
    const look = LightButton.getLook(params.styleName, params.tone, params.style);
    // WHY before the defaults: a height of the package wins over the one of the defaults, not over the one of the page
    if (params.height === undefined && look.height) params.height = look.height;

    // WHY no deep merge: the defaults are plain values; the look is made once for a styleName and a tone
    for (const key of Object.keys(LightButtonDefaults)) {
        if (params[key] === undefined) params[key] = LightButtonDefaults[key];
    }
    const isIconButton = !params.labelText;

    // GROUP: The button itself: the icon and the label stand in it
    saveCurrentThat();
    const box = HGroup({
        ...params,
        width: isIconButton ? params.height : params.width,
        align: "center center",
        gap: look.gap,
        padding: isIconButton ? 0 : [look.padding, 0],
        border: 1,
        round: look.round,
        clickable: 1,
        role: "button",
        css: Object.assign({ flexShrink: "0" }, params.css), // WHY: in a row that wraps, a button keeps its width
    });
    box.style = look;
    box.elem.classList.add("light-button");

    // *** PRIVATE FUNCTIONS:

    const canPress = function () {
        return box.enabled == 1;
    };

    // The colors of the look: on the box, and the CSS variables of its states (LightButton.addCss)
    const paint = function () {
        const isEnabled = canPress();
        const _l = box.style;
        box.color = isEnabled ? _l.color : _l.disabledColor;
        box.borderColor = isEnabled ? _l.edgeColor : _l.disabledEdgeColor;
        box.boxShadow = isEnabled ? _l.bottomLine : "none";
        box.elem.style.setProperty("--light-button-hover", _l.hoverColor);
        box.elem.style.setProperty("--light-button-hover-edge", _l.hoverEdgeColor || _l.edgeColor);
        box.elem.style.setProperty("--light-button-press", "brightness(" + _l.pressBrightness + ")");
        box.elem.style.setProperty("--light-button-press-scale", _l.pressScale);
        box.elem.style.setProperty("--light-button-ring", _l.ringColor);
        box.elem.classList.toggle("light-button-still", box.animated != 1);
        if (box.label) box.label.textColor = isEnabled ? _l.textColor : _l.disabledTextColor;
        if (box.icon) {
            box.icon.opacity = isEnabled ? _l.iconOpacity : _l.disabledIconOpacity;
            box.icon.css = { filter: _l.iconFilter };
        }
        box.cursor = isEnabled ? "pointer" : "default";
        box.clickable = isEnabled ? 1 : 0;
        box.tabIndex = isEnabled ? 0 : -1;
        box.aria = { disabled: !isEnabled, label: box.ariaLabel || box.labelText || "" };
    };

    const createIcon = function () {
        const _l = box.style;
        box.icon = Icon({ width: _l.iconSize, height: _l.iconSize });
        box.icon.load(box.iconFile);
    };

    const createLabel = function () {
        const _l = box.style;
        box.label = Label({ fontSize: _l.fontSize, fontFamily: _l.fontFamily, css: { whiteSpace: "nowrap" } });
        box.label.plainText = box.labelText;
    };

    const press = function () {
        if (!canPress()) return;
        box.onClick(box);
    };

    // *** PUBLIC FUNCTIONS:

    box.setLabelText = function (text) {
        box.labelText = (text === undefined || text === null) ? "" : String(text);
        if (!box.label) {
            createIn(box, createLabel);
            // WHY: an icon button was a square; with a text it is as wide as its content
            box.width = params.width;
            box.padding = [box.style.padding, 0];
        }
        box.label.plainText = box.labelText;
        paint();
    };
    // USAGE: button.setLabelText("2 × Cable")

    box.setIconFile = function (file) {
        box.iconFile = file || "";
        if (!box.icon) {
            createIn(box, createIcon);
            box.elem.insertBefore(box.icon.elem, box.elem.firstChild); // WHY: the icon stands before the label
        }
        box.icon.load(box.iconFile);
        paint();
    };
    // USAGE: button.setIconFile("assets/lamp.png")

    box.setTone = function (tone) {
        box.tone = tone || "";
        box.style = LightButton.getLook(box.styleName, box.tone, params.style);
        paint();
    };
    // USAGE: button.setTone("cyan"), button.setTone("") (the gray of the package)

    box.setEnabled = function (value) {
        box.enabled = basic.isOn(value) ? 1 : 0;
        paint();
    };
    // USAGE: button.setEnabled(0)

    box.setAnimated = function (value) {
        box.animated = basic.isOn(value) ? 1 : 0;
        paint();
    };
    // USAGE: button.setAnimated(0)

    // *** OBJECT VIEW:

        if (box.iconFile) createIcon();
        if (!isIconButton) createLabel();

    endGroup();

    // *** OBJECT INIT CODE:

    paint();

    box.on("click", function () {
        press();
    });

    // KEYBOARD: Enter and Space press it, as a button of the page
    box.on("keydown", function (self, event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault(); // WHY: Space must not scroll the page
        if (event.repeat) return;
        press();
    });

    restoreThatFromSaved();
    makeBasicObject(box);
    return box;

};

// *** STATIC FUNCTIONS:

// The states of every light button, once for the page: under the mouse, pressed, the ring of the keyboard.
// WHY !important on the colors: basic.js writes the colors of a button in its own style, and the state must win over it.
// WHY (hover: hover): on a phone the tapped button stayed in its look of the mouse until the next tap somewhere else.
LightButton.addCss = function () {
    basic.addCss("light-button-css",
        ".light-button { transition: background-color 0.15s, border-color 0.15s, transform 0.15s, filter 0.15s; }" +
        "@media (hover: hover) { .light-button:hover { background-color: var(--light-button-hover) !important; border-color: var(--light-button-hover-edge) !important; } }" +
        ".light-button:active { transform: scale(var(--light-button-press-scale)); filter: var(--light-button-press); }" +
        ".light-button.light-button-still { transition: background-color 0.15s, border-color 0.15s; }" +
        ".light-button.light-button-still:active { transform: none; }" +
        ".light-button:focus { outline: none; }" +
        ".light-button:focus-visible { outline: 2px solid var(--light-button-ring); outline-offset: 2px; }" +
        "@media (prefers-reduced-motion: reduce) { .light-button { transition: none; } .light-button:active { transform: none; } }");
};

// One look for a styleName and a tone, made once and shared. Your own style keys make a look of their own, shared
// too by the buttons that get the same style object (a constant of the page: const SMALL = { fontSize: 15 }).
LightButton.looks = {};
LightButton.ownLooks = new WeakMap(); // your style object -> { "light|cyan": its look }
LightButton.getLook = function (styleName, tone, ownStyle = {}) {
    const name = LightButton.styles[styleName] ? styleName : "light";
    const lookKey = name + "|" + (tone || "");
    if (!LightButton.looks[lookKey]) {
        LightButton.looks[lookKey] = Object.assign({}, LightButton.styles[name], LightButton.getToneLook(tone));
    }
    const hasOwnStyle = ownStyle && Object.keys(ownStyle).length > 0;
    if (!hasOwnStyle) return LightButton.looks[lookKey];
    const ownLooks = LightButton.ownLooks.get(ownStyle) || {};
    if (!ownLooks[lookKey]) ownLooks[lookKey] = Object.assign({}, LightButton.looks[lookKey], ownStyle);
    LightButton.ownLooks.set(ownStyle, ownLooks);
    return ownLooks[lookKey];
};

// After a package or a tone got other values under its old name: the looks are made again for the next buttons.
LightButton.forgetLooks = function () {
    LightButton.looks = {};
    LightButton.ownLooks = new WeakMap();
};

// The keys of a tone: its colors. An icon file is drawn dark: it turns white with a light text only.
LightButton.getToneLook = function (tone) {
    if (!tone) return {};
    const colors = LightButton.tones[tone];
    if (!colors) {
        console.warn("LightButton: tone not found: " + tone);
        return {};
    }
    const isLightText = (colors.text === LightButton.LIGHT_TEXT);
    const toneLook = {
        color: colors.color,
        hoverColor: colors.hover,
        textColor: colors.text,
        iconFilter: isLightText ? LightButton.WHITE_ICON : "none",
    };
    if (colors.edge) {
        toneLook.edgeColor = colors.edge;
        toneLook.hoverEdgeColor = colors.hoverEdge || colors.edge;
    }
    return toneLook;
};

LightButton.DARK_TEXT = Black(0.75);
LightButton.LIGHT_TEXT = White(0.9);
LightButton.WHITE_ICON = "brightness(0) invert(1)"; // a CSS filter: any icon file turns white
// WHY a copy of SmartButton.tones: the same colors, without loading smart-button.js
LightButton.tones = {
    white: { color: "white", hover: "whitesmoke", text: LightButton.DARK_TEXT },
    cyan: { color: "#5BBAC1", hover: "#50AEB5", text: LightButton.DARK_TEXT },
    orange: { color: "#DE815B", hover: "#D4724B", text: LightButton.DARK_TEXT },
    yellow: { color: "#F1C74A", hover: "#E6BB3C", text: LightButton.DARK_TEXT },
    green: { color: "#7BC362", hover: "#70B756", text: LightButton.DARK_TEXT },
    blue: { color: "#52A8D0", hover: "#479CC4", text: LightButton.DARK_TEXT },
    cyanDark: { color: "#376265", hover: "#3C6F72", text: LightButton.LIGHT_TEXT },
    orangeDark: { color: "#724837", hover: "#82513C", text: LightButton.LIGHT_TEXT },
    yellowDark: { color: "#7B682F", hover: "#8C7633", text: LightButton.LIGHT_TEXT },
    greenDark: { color: "#46663A", hover: "#4D7440", text: LightButton.LIGHT_TEXT },
    blueDark: { color: "#335A6B", hover: "#38657A", text: LightButton.LIGHT_TEXT },
    // The main action of the minimal packages; edge / hoverEdge: the edge in the color of the button
    ink: { color: "#1F1F1F", hover: "#3A3A3A", text: LightButton.LIGHT_TEXT, edge: "#1F1F1F", hoverEdge: "#3A3A3A" },
    inkDark: { color: "#EDEDEB", hover: "#FFFFFF", text: "#1A1A19", edge: "#EDEDEB", hoverEdge: "#FFFFFF" },
};

// *** STYLE PACKAGES: the light and dark looks of SmartButton (its ozden2 and ozden2Dark)
LightButton.styles = {
    light: {
        color: "#E3E3E3",
        hoverColor: "#D9D9D9",
        textColor: Black(0.7),
        edgeColor: Black(0.35),
        bottomLine: "none", // a box-shadow (Ex: the line of "ozden")
        round: 4,
        fontSize: 20,
        fontFamily: "opensans",
        iconSize: 24,
        iconOpacity: 0.8,
        iconFilter: "none",
        gap: 8,
        padding: 16, // px at the left and the right
        pressBrightness: 0.92,
        pressScale: 0.94,
        ringColor: "#141414",
        disabledColor: "#EBEBEA",
        disabledEdgeColor: Black(0.1),
        disabledTextColor: Black(0.3),
        disabledIconOpacity: 0.25,
    },
    dark: {
        color: "#2E2E2C",
        hoverColor: "#383835",
        textColor: White(0.85),
        edgeColor: White(0.2),
        bottomLine: "none",
        round: 4,
        fontSize: 20,
        fontFamily: "opensans",
        iconSize: 24,
        iconOpacity: 0.85,
        iconFilter: LightButton.WHITE_ICON,
        gap: 8,
        padding: 16,
        pressBrightness: 0.88,
        pressScale: 0.94,
        ringColor: "#FFFFFF",
        disabledColor: "#232322",
        disabledEdgeColor: White(0.06),
        disabledTextColor: White(0.28),
        disabledIconOpacity: 0.25,
    },
};

// The default look of SmartButton: the same with a line at the bottom, for a page that has both buttons.
LightButton.styles.ozden = Object.assign({}, LightButton.styles.light, { bottomLine: "inset 0 -2px 0 " + Black(0.25) });
LightButton.styles.ozdenDark = Object.assign({}, LightButton.styles.dark, { bottomLine: "inset 0 -2px 0 " + White(0.12) });

// *** THE MINIMAL PACKAGES: the minimal templates of SmartButton (28 px, a line, no fill)
// MinimalAccent makes the packages in a color of the page with the same functions.
LightButton.createMinimalStyle = function (colors) {
    return {
        height: 28,
        color: "transparent",
        hoverColor: "transparent",
        textColor: colors.text,
        edgeColor: colors.line,
        hoverEdgeColor: colors.lineHover,
        bottomLine: "none",
        round: 4,
        fontSize: 13,
        fontFamily: "opensans",
        iconSize: 14,
        iconOpacity: 1,
        iconFilter: colors.iconFilter,
        gap: 6,
        padding: 10,
        pressBrightness: 1,
        pressScale: 0.97,
        ringColor: colors.focus,
        disabledColor: "transparent",
        disabledEdgeColor: colors.disabledLine,
        disabledTextColor: colors.disabledText,
        disabledIconOpacity: 0.4,
    };
};

// The colors of a delete: the text and the line in the red, the line half of it until the mouse is over it.
LightButton.toDangerColors = function (colors) {
    return Object.assign({}, colors, {
        text: colors.danger, line: Alpha(colors.danger, 0.5), lineHover: colors.danger, iconFilter: "none",
    });
};

LightButton.MINIMAL_COLORS = {
    text: Black(0.85), line: Black(0.2), lineHover: Black(0.45), focus: "#3D8BD9", danger: "#C24A36",
    disabledLine: Black(0.08), disabledText: Black(0.34), iconFilter: "none",
};
LightButton.MINIMAL_DARK_COLORS = {
    text: White(0.88), line: White(0.18), lineHover: White(0.42), focus: "#7FB6DE", danger: "#FF9F93",
    disabledLine: White(0.07), disabledText: White(0.35), iconFilter: LightButton.WHITE_ICON,
};
LightButton.styles.minimal = LightButton.createMinimalStyle(LightButton.MINIMAL_COLORS);
LightButton.styles.minimalDark = LightButton.createMinimalStyle(LightButton.MINIMAL_DARK_COLORS);
LightButton.styles.minimalDanger = LightButton.createMinimalStyle(LightButton.toDangerColors(LightButton.MINIMAL_COLORS));
LightButton.styles.minimalDangerDark = LightButton.createMinimalStyle(LightButton.toDangerColors(LightButton.MINIMAL_DARK_COLORS));
