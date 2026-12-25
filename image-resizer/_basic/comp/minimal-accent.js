/* Bismillah */

/*

MinimalAccent - v26.12

HELPER
- The minimal theme (_designs/minimal-theme.htm) in the colors of the page. MinimalAccent.addPackages(name, colors)
  gives every minimal component loaded before it two new packages: name (a light window) and name + "Dark" (a dark one).
- colors, all of them by their names:
    accent: the color of both windows; the dark one takes it lighter, until it reads on its ground (4.5:1)
    light: { accent, focus, danger, code }: only of the light window
    dark: { accent, ground, focus, danger, code }: only of the dark window
  One color in place of the object is its accent: addPackages("minimalBlue", "#2A78D6"). A window with no accent gets no
  packages (an app with dark windows only: { dark: { ... } }).
- accent goes where the minimal theme draws its ink: a toggle that is on, a checked box, the fill of a slider and of a
  progress bar, the selected tab, row and day, the edge of a field while typing, the main button. The text on it (a
  selected day, the value of a slider): white or dark, the one that reads better. The edge of a field while typing is
  2 px (1 px in the ink of the theme): a color is about as dark as the gray edge at rest, 1 px of it was hardly seen.
  The light window takes the color as it
  is: choose one that reads on white (4.5:1, Ex: "#2A78D6"), it is the text of a selected tab too.
- ground puts the dark window on another dark color (Ex: a night blue "#161B27") in place of #1A1A19: the ground of
  every component (a dialog, a menu, a table, a field, the code, a bubble) and the surfaces a little lighter than it (a
  row under the mouse) move onto it by the same step. The lines and the texts are alphas of white: they need nothing.
- focus: the rings (the keyboard focus, the selected cell of a table) and the selection of the code, in place of the
  blue of the theme (Ex: the accent itself, on a ground where the blue looks foreign). A main button that is filled
  with nearly the same color takes another ring, one that is seen on it.
- danger: the red of an error and of a delete (Ex: a rose, when the accent is near the red). The filled red of the
  question of a button ("Sure?", a white text on it) stays.
- code: the colors of the code it names, the kinds of CodeEditor (Ex: { number: "#8FC0F5" }); the others stay.
- SmartButton and LightButton: the templates name / name + "Dark" (the minimal ones) and the tones of the same names (the main action
  in the accent); with focus or danger the delete of a Dialog takes a template of its own (name + "Danger", name +
  "DarkDanger"). Toast: the themes. Tooltip: the looks. GraphBox: the themes, only its ground and its ring are new (its
  series keep their own colors: give the color to a dataset).
- Four ready dark themes (a ground and an accent): comp/minimal-themes.js.
- A component makes its minimal packages with X.createMinimalStyle(X.MINIMAL_COLORS) (and X.MINIMAL_DARK_COLORS): the
  new ones come from the same function. A component with minimal packages and without those colors gets them as
  they are under the new names.
- Call it after the components are loaded (Ex: at the start of start()); a component loaded later does not have them.

USAGE:
const look = MinimalAccent.addPackages("minimalBlue", "#2A78D6"); // { light: "minimalBlue", dark: "minimalBlueDark" }
Toggle({ styleName: "minimalBlue", value: 1 });
CheckBox({ styleName: "minimalBlue", labelText: "Remember me" });
SmartButton({ styleName: "minimalBlue", tone: "minimalBlue", labelText: "Save" }); // the main action
Toast.show({ messageText: "Saved", theme: "minimalBlue" });
MinimalAccent.addPackages("minimalGreen", { accent: "#1F7A5C", dark: { accent: "#7FE3B5" } }); // the color of the dark window too
MinimalAccent.addPackages("minimalNight", { accent: "#2A78D6", dark: { ground: "#161B27" } }); // a night blue dark window
MinimalAccent.addPackages("minimalForest", { // only dark windows: minimalForestDark
    dark: { accent: "#E3C15A", ground: "#14211A", focus: "#E3C15A", code: { number: "#8FC0F5" } },
});

Started Date: November 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const MinimalAccent = {};

// The components that have minimal packages: a function for each gives it, or null when it is not loaded (it is
// skipped). WHY a function written for each name: the components are top-level "const" (const Toggle =
// function...), so they are not on window, and a page with a strict Content Security Policy (a Tauri app) refuses
// Function() and eval, which could reach them by a name.
MinimalAccent.COMPONENTS = {
    LeftMenu: () => ((typeof LeftMenu !== "undefined") ? LeftMenu : null),
    MediaView: () => ((typeof MediaView !== "undefined") ? MediaView : null),
    MarkdownView: () => ((typeof MarkdownView !== "undefined") ? MarkdownView : null),
    JsonView: () => ((typeof JsonView !== "undefined") ? JsonView : null),
    ImageView: () => ((typeof ImageView !== "undefined") ? ImageView : null),
    Breadcrumbs: () => ((typeof Breadcrumbs !== "undefined") ? Breadcrumbs : null),
    Accordion: () => ((typeof Accordion !== "undefined") ? Accordion : null),
    ChatView: () => ((typeof ChatView !== "undefined") ? ChatView : null),
    CheckBox: () => ((typeof CheckBox !== "undefined") ? CheckBox : null),
    CodeEditor: () => ((typeof CodeEditor !== "undefined") ? CodeEditor : null),
    ContextMenu: () => ((typeof ContextMenu !== "undefined") ? ContextMenu : null),
    DataTable: () => ((typeof DataTable !== "undefined") ? DataTable : null),
    Dialog: () => ((typeof Dialog !== "undefined") ? Dialog : null),
    TextField: () => ((typeof TextField !== "undefined") ? TextField : null),
    ItemList: () => ((typeof ItemList !== "undefined") ? ItemList : null),
    LightButton: () => ((typeof LightButton !== "undefined") ? LightButton : null),
    JsonEditor: () => ((typeof JsonEditor !== "undefined") ? JsonEditor : null),
    LoadingScreen: () => ((typeof LoadingScreen !== "undefined") ? LoadingScreen : null),
    MenuBar: () => ((typeof MenuBar !== "undefined") ? MenuBar : null),
    ProgressBar: () => ((typeof ProgressBar !== "undefined") ? ProgressBar : null),
    RadioButton: () => ((typeof RadioButton !== "undefined") ? RadioButton : null),
    RangeSlider: () => ((typeof RangeSlider !== "undefined") ? RangeSlider : null),
    ScrollArea: () => ((typeof ScrollArea !== "undefined") ? ScrollArea : null),
    SearchInput: () => ((typeof SearchInput !== "undefined") ? SearchInput : null),
    SelectBox: () => ((typeof SelectBox !== "undefined") ? SelectBox : null),
    ColorPicker: () => ((typeof ColorPicker !== "undefined") ? ColorPicker : null),
    DatePicker: () => ((typeof DatePicker !== "undefined") ? DatePicker : null),
    FilePicker: () => ((typeof FilePicker !== "undefined") ? FilePicker : null),
    TimePicker: () => ((typeof TimePicker !== "undefined") ? TimePicker : null),
    SidePanel: () => ((typeof SidePanel !== "undefined") ? SidePanel : null),
    Slider: () => ((typeof Slider !== "undefined") ? Slider : null),
    SliderField: () => ((typeof SliderField !== "undefined") ? SliderField : null),
    SmartTable: () => ((typeof SmartTable !== "undefined") ? SmartTable : null),
    Splitter: () => ((typeof Splitter !== "undefined") ? Splitter : null),
    StatusBar: () => ((typeof StatusBar !== "undefined") ? StatusBar : null),
    StepBar: () => ((typeof StepBar !== "undefined") ? StepBar : null),
    Stepper: () => ((typeof Stepper !== "undefined") ? Stepper : null),
    Tabs: () => ((typeof Tabs !== "undefined") ? Tabs : null),
    TagInput: () => ((typeof TagInput !== "undefined") ? TagInput : null),
    TimeLine: () => ((typeof TimeLine !== "undefined") ? TimeLine : null),
    Toggle: () => ((typeof Toggle !== "undefined") ? Toggle : null),
    ToolBar: () => ((typeof ToolBar !== "undefined") ? ToolBar : null),
    TreeView: () => ((typeof TreeView !== "undefined") ? TreeView : null),
};
// The others that take the color (their looks, tones and themes)
MinimalAccent.OTHERS = {
    SmartButton: () => ((typeof SmartButton !== "undefined") ? SmartButton : null),
    Toast: () => ((typeof Toast !== "undefined") ? Toast : null),
    Tooltip: () => ((typeof Tooltip !== "undefined") ? Tooltip : null),
    GraphBox: () => ((typeof GraphBox !== "undefined") ? GraphBox : null),
};
MinimalAccent.WHITE = "#FFFFFF";
MinimalAccent.DARK_GROUND = "#1A1A19"; // the ground of a dark minimal window, and the dark text on a light color
MinimalAccent.READABLE_CONTRAST = 4.5; // WCAG for a text
MinimalAccent.HOVER_SHADE = 0.12; // the color under the mouse: 12 % darker on a light window, lighter on a dark one
MinimalAccent.VERY_DARK = 0.03; // a luminance under it gets lighter under the mouse (darker would not be seen)
MinimalAccent.LIGHTEN_STEP = 0.05;
// A grey at most this much lighter than the dark ground (0: the ground, 1: white) is a surface of it: #232322 is 0.04
MinimalAccent.SURFACE_LIFT = 0.15;
MinimalAccent.FOCUS_EDGE_WIDTH = 2; // px of the edge of a field while typing (the header: accent)
MinimalAccent.GREY_SPREAD = 0.01; // the parts of a grey are lifted by the same amount, within this

// *** PUBLIC FUNCTIONS:

// Makes the packages of the light window (name) and of the dark one (name + "Dark") and returns their names: { light,
// dark } ("": a window with no accent, not made). colors: a color, or { accent, light, dark } (the header).
MinimalAccent.addPackages = function (name, colors) {
    const values = (typeof colors === "string") ? { accent: colors } : colors;
    const light = MinimalAccent.createPaint(name, "light", values);
    const dark = MinimalAccent.createPaint(name + "Dark", "dark", values);
    if (!light && !dark) console.warn("MinimalAccent: " + name + " has no accent, no package is made");
    [light, dark].filter(Boolean).forEach(function (paint) {
        for (const componentName of Object.keys(MinimalAccent.COMPONENTS)) {
            const component = MinimalAccent.findComponent(componentName);
            if (!component || !component.styles || !component.styles.minimal) continue;
            component.styles[paint.name] = MinimalAccent.createPackage(component, paint);
        }
        MinimalAccent.addButtonLook(paint);
        MinimalAccent.addLightButtonLook(paint);
        MinimalAccent.addToastTheme(paint);
        MinimalAccent.addTooltipLook(paint);
        MinimalAccent.addGraphTheme(paint);
    });
    return { light: light ? light.name : "", dark: dark ? dark.name : "" };
};

// The colors a package takes from one color: { ink, inkHover, onInk }.
MinimalAccent.createInk = function (color, theme) {
    const rgb = MinimalAccent.toRgb(color);
    const isVeryDark = (MinimalAccent.luminance(rgb) < MinimalAccent.VERY_DARK);
    const isLighterUnderMouse = (theme === "dark") || isVeryDark;
    const hoverTarget = MinimalAccent.toRgb(isLighterUnderMouse ? MinimalAccent.WHITE : "#000000");
    return {
        ink: MinimalAccent.toHex(rgb),
        inkHover: MinimalAccent.toHex(MinimalAccent.mix(rgb, hoverTarget, MinimalAccent.HOVER_SHADE)),
        onInk: MinimalAccent.textOn(rgb),
    };
};

// The color of a dark window from the color of a light one: lighter, until it reads on the dark ground.
MinimalAccent.lightenForDarkGround = function (color, darkGround = MinimalAccent.DARK_GROUND) {
    const rgb = MinimalAccent.toRgb(color);
    const ground = MinimalAccent.toRgb(darkGround);
    const white = MinimalAccent.toRgb(MinimalAccent.WHITE);
    for (let amount = 0; amount < 1; amount += MinimalAccent.LIGHTEN_STEP) {
        const lighter = MinimalAccent.mix(rgb, white, amount);
        if (MinimalAccent.contrast(lighter, ground) >= MinimalAccent.READABLE_CONTRAST) return MinimalAccent.toHex(lighter);
    }
    return MinimalAccent.WHITE;
};

// *** PRIVATE FUNCTIONS:

// A component of COMPONENTS or OTHERS by its name, or null when it is not loaded.
MinimalAccent.findComponent = function (name) {
    const find = MinimalAccent.COMPONENTS[name] || MinimalAccent.OTHERS[name];
    return find ? find() : null;
};

// What one window paints with: { name (of its packages), isDark, ground, ink: { ink, inkHover, onInk }, focus, danger,
// code }, or null when it has no accent. "" (focus, danger) and null (code): as the theme has it.
MinimalAccent.createPaint = function (name, theme, values) {
    const own = values[theme] || {};
    const isDark = (theme === "dark");
    const ground = isDark ? (own.ground || MinimalAccent.DARK_GROUND) : MinimalAccent.WHITE;
    let accent = own.accent || values.accent;
    if (!accent) return null;
    if (isDark && !own.accent) accent = MinimalAccent.lightenForDarkGround(accent, ground);
    return {
        name: name,
        isDark: isDark,
        ground: ground,
        ink: MinimalAccent.createInk(accent, theme),
        focus: own.focus || "",
        danger: own.danger || "",
        code: own.code || null,
    };
};

MinimalAccent.createPackage = function (component, paint) {
    const colors = paint.isDark ? component.MINIMAL_DARK_COLORS : component.MINIMAL_COLORS;
    const minimalPackage = paint.isDark ? component.styles.minimalDark : component.styles.minimal;
    if (!colors || !component.createMinimalStyle) return minimalPackage;
    return component.createMinimalStyle(MinimalAccent.paintColors(colors, paint));
};

// The colors of a dark component on darkGround: its ground and its surfaces (MinimalAccent.toDarkGround).
// WHY before the ink: the dark text on the ink (onInk "#1A1A19") is not a ground; the ink writes it again.
MinimalAccent.onDarkGround = function (colors, darkGround) {
    const result = Object.assign({}, colors);
    for (const key of Object.keys(colors)) result[key] = MinimalAccent.toDarkGround(colors[key], darkGround);
    return result;
};

// The dark ground (#1A1A19), or a surface a little lighter than it (#232322), as the same step over darkGround; any
// other value as it is.
MinimalAccent.toDarkGround = function (color, darkGround) {
    if (darkGround === MinimalAccent.DARK_GROUND) return color;
    const lift = MinimalAccent.liftOverDarkGround(color);
    if (lift < 0) return color;
    return MinimalAccent.toHex(MinimalAccent.mix(MinimalAccent.toRgb(darkGround), MinimalAccent.toRgb(MinimalAccent.WHITE), lift));
};

// How much lighter than the dark ground a grey is (0: the ground itself), or -1 when it is not the ground or a surface.
// WHY only "#rrggbb": an alpha of white (a line, a text, a hover) reads on any ground as it is.
MinimalAccent.liftOverDarkGround = function (color) {
    if (typeof color !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(color)) return -1;
    const rgb = MinimalAccent.toRgb(color);
    const ground = MinimalAccent.toRgb(MinimalAccent.DARK_GROUND);
    const lifts = rgb.map((part, index) => (part - ground[index]) / (255 - ground[index]));
    const lift = (lifts[0] + lifts[1] + lifts[2]) / 3;
    const isGrey = (Math.max(...lifts) - Math.min(...lifts) <= MinimalAccent.GREY_SPREAD);
    if (!isGrey || lift < 0 || lift > MinimalAccent.SURFACE_LIFT) return -1;
    return lift;
};

// The color table of a component in the colors of a window. A package or a tone of the theme that it names (the fields
// of a Dialog, its main button "ink", the search box of a list) becomes the new one; "minimalDanger" too when the ring
// or the red is new (MinimalAccent.addButtonLook makes it).
MinimalAccent.paintColors = function (colors, paint) {
    const groundColors = paint.isDark ? MinimalAccent.onDarkGround(colors, paint.ground) : colors;
    const result = Object.assign({}, groundColors, paint.ink, { focusEdgeWidth: MinimalAccent.FOCUS_EDGE_WIDTH });
    const themeNames = paint.isDark ? ["minimalDark", "inkDark"] : ["minimal", "ink"];
    const dangerName = paint.isDark ? "minimalDangerDark" : "minimalDanger";
    for (const key of Object.keys(colors)) {
        if (themeNames.includes(colors[key])) result[key] = paint.name;
        if (colors[key] === dangerName && MinimalAccent.hasOwnDanger(paint)) result[key] = paint.name + "Danger";
    }
    if (paint.focus) result.focus = paint.focus;
    if (paint.danger) result.danger = paint.danger;
    if (paint.danger && colors.tones) result.tones = Object.assign({}, colors.tones, { error: { text: paint.danger, dot: paint.danger } });
    if (paint.code && colors.kinds) result.kinds = Object.assign({}, colors.kinds, paint.code);
    return result;
};

MinimalAccent.hasOwnDanger = function (paint) {
    return (paint.focus !== "" || paint.danger !== "");
};

MinimalAccent.addButtonLook = function (paint) {
    const button = MinimalAccent.findComponent("SmartButton");
    if (!button || !button.styles.minimal) return;
    const template = paint.isDark ? button.styles.minimalDark : button.styles.minimal;
    const dangerTemplate = paint.isDark ? button.styles.minimalDangerDark : button.styles.minimalDanger;
    button.styles[paint.name] = MinimalAccent.createButtonTemplate(template, paint.focus);
    button.tones[paint.name] = MinimalAccent.createButtonTone(button, paint.ink);
    if (MinimalAccent.hasOwnDanger(paint)) button.styles[paint.name + "Danger"] = MinimalAccent.createButtonTemplate(dangerTemplate, paint.focus, paint.danger);
};

// The main action and the delete of LightButton under the names of SmartButton (its package is made as any other).
MinimalAccent.addLightButtonLook = function (paint) {
    const button = MinimalAccent.findComponent("LightButton");
    if (!button || !button.createMinimalStyle) return;
    button.tones[paint.name] = MinimalAccent.createButtonTone(button, paint.ink);
    if (MinimalAccent.hasOwnDanger(paint)) {
        const colors = MinimalAccent.paintColors(paint.isDark ? button.MINIMAL_DARK_COLORS : button.MINIMAL_COLORS, paint);
        button.styles[paint.name + "Danger"] = button.createMinimalStyle(button.toDangerColors(colors));
    }
    button.forgetLooks();
};

// A template of SmartButton with another ring and, for a delete, another red: its text and its edge (half of it, all of
// it under the mouse). "": as the template has it.
MinimalAccent.createButtonTemplate = function (template, ringColor, dangerColor = "") {
    if (!ringColor && !dangerColor) return template;
    const style = Object.assign({}, template.style);
    if (ringColor) style.focus = MinimalAccent.createButtonFocus(style.focus, ringColor);
    if (dangerColor) {
        style.label = Object.assign({}, style.label, { textColor: dangerColor });
        style.box = Object.assign({}, style.box, { borderColor: Alpha(dangerColor, 0.5) });
        style.hover = Object.assign({}, style.hover, { borderColor: dangerColor });
    }
    return Object.assign({}, template, { style: style });
};

// WHY more than one ring: the main action is often filled with the color of the ring, which is not seen on it
MinimalAccent.createButtonFocus = function (focus, ringColor) {
    const ring = MinimalAccent.toHex(MinimalAccent.toRgb(ringColor));
    return Object.assign({}, focus, { ringColors: [ring].concat(SmartButtonDefaults.style.focus.ringColors) });
};

// The tone of the main action: filled with the color, its edge in it too (as the tone "ink").
MinimalAccent.createButtonTone = function (button, ink) {
    // WHY LIGHT_TEXT: with it SmartButton turns the icon white too
    const text = (ink.onInk === MinimalAccent.WHITE) ? button.LIGHT_TEXT : ink.onInk;
    return { color: ink.ink, hover: ink.inkHover, text: text, edge: ink.ink, hoverEdge: ink.inkHover };
};

MinimalAccent.addToastTheme = function (paint) {
    const toast = MinimalAccent.findComponent("Toast");
    if (!toast || !toast.THEMES || !toast.THEMES.minimal) return;
    const theme = paint.isDark ? MinimalAccent.onDarkGround(toast.THEMES.minimalDark, paint.ground) : Object.assign({}, toast.THEMES.minimal);
    theme.actionText = paint.ink.ink;
    if (paint.danger) theme.colors = Object.assign({}, theme.colors, { error: paint.danger });
    toast.THEMES[paint.name] = theme;
};

MinimalAccent.addTooltipLook = function (paint) {
    const tooltip = MinimalAccent.findComponent("Tooltip");
    if (!tooltip || !tooltip.looks || !tooltip.looks.minimal) return;
    const look = paint.isDark ? tooltip.looks.minimalDark : tooltip.looks.minimal;
    const isOnKitGround = !paint.isDark || paint.ground === MinimalAccent.DARK_GROUND;
    tooltip.looks[paint.name] = isOnKitGround ? look : MinimalAccent.onDarkGround(look, paint.ground);
};

// WHY the colors of the series stay: they were checked for color blindness, in their order.
MinimalAccent.addGraphTheme = function (paint) {
    const graph = MinimalAccent.findComponent("GraphBox");
    if (!graph || !graph.THEMES || !graph.THEMES.minimal) return;
    const theme = paint.isDark ? MinimalAccent.onDarkGround(graph.THEMES.minimalDark, paint.ground) : Object.assign({}, graph.THEMES.minimal);
    if (paint.focus) theme.focusColor = paint.focus;
    graph.THEMES[paint.name] = theme;
};

// *** COLORS:

// [r, g, b] of a CSS color ("#2A78D6", "teal", "rgb(42, 120, 214)").
// WHY a canvas: it reads every CSS color and writes it as "#rrggbb" ("rgba(...)" when it is not opaque).
MinimalAccent.toRgb = function (color) {
    if (!MinimalAccent.colorReader) MinimalAccent.colorReader = document.createElement("canvas").getContext("2d");
    const reader = MinimalAccent.colorReader;
    const unread = "#010203";
    reader.fillStyle = unread;
    reader.fillStyle = String(color);
    const value = reader.fillStyle;
    if (value === unread && String(color).toLowerCase() !== unread) console.warn("MinimalAccent: not a color: " + color);
    if (value.startsWith("#")) return [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16));
    return value.match(/[\d.]+/g).slice(0, 3).map(Number);
};

MinimalAccent.toHex = function (rgb) {
    return "#" + rgb.map((part) => Math.round(part).toString(16).padStart(2, "0")).join("").toUpperCase();
};

// rgb moved toward target by amount (0: rgb, 1: target).
MinimalAccent.mix = function (rgb, target, amount) {
    return rgb.map((part, index) => part + (target[index] - part) * amount);
};

// The relative luminance of WCAG (0: black, 1: white).
MinimalAccent.luminance = function (rgb) {
    const linear = rgb.map(function (part) {
        const value = part / 255;
        return (value <= 0.03928) ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
};

MinimalAccent.contrast = function (rgb, otherRgb) {
    const first = MinimalAccent.luminance(rgb);
    const second = MinimalAccent.luminance(otherRgb);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};

// White or the dark ground: the one that reads better on rgb.
MinimalAccent.textOn = function (rgb) {
    const onWhite = MinimalAccent.contrast(rgb, MinimalAccent.toRgb(MinimalAccent.WHITE));
    const onDark = MinimalAccent.contrast(rgb, MinimalAccent.toRgb(MinimalAccent.DARK_GROUND));
    return (onWhite >= onDark) ? MinimalAccent.WHITE : MinimalAccent.DARK_GROUND;
};
