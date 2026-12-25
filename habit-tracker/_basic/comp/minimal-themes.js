/* Bismillah */

/*

MinimalThemes - v26.12

HELPER
- Four colored dark themes for every component that has the minimal look. One line at the start of the page:
  const theme = MinimalThemes.use("nightBlue"), then give theme.styleName to the components.
    "nightBlue": a light blue on a night blue
    "warmBrown": a cadet blue on a warm brown
    "forestGreen": gold on a forest green
    "deepTeal": yellow on a deep teal
- MinimalThemes.use(name) makes the packages of the theme (with MinimalAccent) and gives back the theme:
    name, labelText: "nightBlue", "Night blue" (a text for a list of the themes)
    styleName: one name for everything: the styleName of a component (a Tooltip and a Dialog too), the tone of the main
      SmartButton or LightButton, the theme of a Toast and of a GraphBox
    dangerStyleName: the styleName of a SmartButton or a LightButton that deletes
    colors: for the objects of your own page:
      ground (the page), sideGround (a side panel: darker), barGround (a title bar, a head: lighter; faintText does
      not read on it, softText does)
      accent (the selected one, the main action), onAccent (a text on the accent)
      text, softText, faintText, line, edge (the edge of a field), hover (a row under the mouse), danger, ok
- Load it after the components and after comp/minimal-accent.js, and call use() before the components are made. A
  component loaded later does not have the theme.
- Another theme at run time: use() again and make the page again (a component takes its package when it is made).
- A theme of your own: a new line in MinimalThemes.THEMES. Only ground and accent are needed; the accent must read on
  the ground (4.5:1). Without colors, the plain looks of the kit are "minimal" (light) and "minimalDark".
- A name that is not there (Ex: an old one in the storage) gives the first theme, with a warning.

NEEDS: comp/minimal-accent.js

USAGE:
const theme = MinimalThemes.use("nightBlue"); // "warmBrown", "forestGreen", "deepTeal"
page.color = theme.colors.ground;
SmartButton({ styleName: theme.styleName, tone: theme.styleName, labelText: "Save" }); // the main action
SmartButton({ styleName: theme.styleName, labelText: "Cancel" });
SmartButton({ styleName: theme.dangerStyleName, labelText: "Delete" });
CheckBox({ styleName: theme.styleName, labelText: "Remember me" });
GraphBox({ theme: theme.styleName, labels: ["Jan", "Feb"], values: [12, 19] });
Toast.show({ theme: theme.styleName, messageText: "Saved" });
Label({ text: "Your own text", textColor: theme.colors.softText });
MinimalThemes.THEMES.plum = { labelText: "Plum", ground: "#241A2B", accent: "#E0A3F0" }; // your own, before use("plum")

Started Date: December 2026
Webpage: https://bug7a.github.io/js-components/

Copyright 2020-2026 Bugra Ozden <bugra.ozden@gmail.com> (https://bug7a.github.io/)
Licensed under the Apache License, Version 2.0
SPDX-License-Identifier: Apache-2.0

*/

"use strict";

const MinimalThemes = {};

// focus: the ring of the keyboard and of a selected cell ("": the blue of the minimal theme).
// code: the kinds of CodeEditor that take another color.
// WHY code: a color says one thing. What is near the accent in the code (a number on gold, a function on cadet blue)
// takes a blue, so it is not read as a selected one.
MinimalThemes.THEMES = {
    nightBlue: {
        labelText: "Night blue", ground: "#161B27", sideGround: "#121722", barGround: "#1E2433",
        accent: "#7AB8FF", focus: "", code: null,
    },
    warmBrown: {
        labelText: "Warm brown", ground: "#201B15", sideGround: "#1A1611", barGround: "#2A241C",
        accent: "#7FBFC2", focus: "#7FBFC2", code: { builtin: "#8AB4F8" },
    },
    forestGreen: {
        labelText: "Forest green", ground: "#14211A", sideGround: "#101B15", barGround: "#1B2C23",
        accent: "#E3C15A", focus: "#E3C15A", code: { number: "#8FC0F5" },
    },
    deepTeal: {
        labelText: "Deep teal", ground: "#0D2A35", sideGround: "#09202A", barGround: "#143746",
        accent: "#D9B656", focus: "#D9B656", code: { number: "#8FC0F5" },
    },
};

// The colors every theme shares (those of "minimalDark"): alphas of white read on any dark ground.
MinimalThemes.SHARED_COLORS = {
    text: White(0.88),
    softText: White(0.55),
    faintText: White(0.48),
    line: White(0.18),
    edge: White(0.42),
    hover: White(0.07),
    danger: "#FF9F93",
    ok: "#7FE3B5",
};

// *** PUBLIC FUNCTIONS:

// Makes the packages of a theme for the components loaded so far and gives back the theme (the header).
MinimalThemes.use = function (name) {
    const themeName = MinimalThemes.findName(name);
    const values = MinimalThemes.THEMES[themeName];
    const look = MinimalAccent.addPackages(MinimalThemes.createPackageName(themeName), {
        dark: { accent: values.accent, ground: values.ground, focus: values.focus, code: values.code },
    });
    return {
        name: themeName,
        labelText: values.labelText || themeName,
        styleName: look.dark,
        dangerStyleName: MinimalThemes.findDangerStyleName(look.dark),
        colors: MinimalThemes.createColors(values),
    };
};
// USAGE: const theme = MinimalThemes.use("forestGreen");

// *** PRIVATE FUNCTIONS:

MinimalThemes.findName = function (name) {
    const names = Object.keys(MinimalThemes.THEMES);
    if (names.includes(name)) return name;
    console.warn("MinimalThemes: no theme " + name + ", " + names[0] + " is used (" + names.join(", ") + ")");
    return names[0];
};

// "nightBlue" -> "minimalNightBlue" (MinimalAccent adds "Dark" to it)
MinimalThemes.createPackageName = function (themeName) {
    return "minimal" + themeName.charAt(0).toUpperCase() + themeName.slice(1);
};

// WHY looked for: MinimalAccent makes a template for a delete only when the theme has a ring of its own.
MinimalThemes.findDangerStyleName = function (styleName) {
    const ownName = styleName + "Danger";
    const buttons = [MinimalAccent.findComponent("SmartButton"), MinimalAccent.findComponent("LightButton")];
    const isMade = buttons.some((button) => button && button.styles[ownName]);
    return isMade ? ownName : "minimalDangerDark";
};

MinimalThemes.createColors = function (values) {
    return Object.assign({}, MinimalThemes.SHARED_COLORS, {
        ground: values.ground,
        sideGround: values.sideGround || values.ground,
        barGround: values.barGround || values.ground,
        accent: values.accent,
        onAccent: MinimalAccent.textOn(MinimalAccent.toRgb(values.accent)),
    });
};
