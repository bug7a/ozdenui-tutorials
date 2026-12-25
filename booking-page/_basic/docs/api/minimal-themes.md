# MinimalThemes

Four colored dark themes for every component that has the minimal look: Night blue, Warm brown, Forest green and Deep teal. const theme = MinimalThemes.use("nightBlue") makes the packages; theme.styleName goes to every component, theme.colors (ground, accent, text, line...) to the objects of your own page. A theme of your own is one line: a ground and an accent.

- file: `_basic/comp/minimal-themes.js`
- needs: `_basic/comp/minimal-accent.js`
- examples: `_basic/examples/minimal-themes.htm`

(A helper: it has no list of params. Its functions are in the notes.)

## Notes of its source

```text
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
- Load it after the components and after _basic/comp/minimal-accent.js, and call use() before the components are made. A
  component loaded later does not have the theme.
- Another theme at run time: use() again and make the page again (a component takes its package when it is made).
- A theme of your own: a new line in MinimalThemes.THEMES. Only ground and accent are needed; the accent must read on
  the ground (4.5:1). Without colors, the plain looks of the kit are "minimal" (light) and "minimalDark".
- A name that is not there (Ex: an old one in the storage) gives the first theme, with a warning.

NEEDS: _basic/comp/minimal-accent.js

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
```
