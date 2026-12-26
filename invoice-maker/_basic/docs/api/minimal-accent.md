# MinimalAccent

The minimal theme in a color of the page: MinimalAccent.addPackages("minimalBlue", "#2A78D6") gives every minimal component a light and a dark package in that color (an on toggle, a checked box, the selected tab, the main button). The lines and the texts stay as they are. With an object in place of the color ({ accent, light, dark }) each window has its own: the dark ground (Ex: a night blue "#161B27"), the focus rings, the red of an error, the colors of the code.

- file: `_basic/comp/minimal-accent.js`
- examples: `_basic/examples/minimal-accent.htm`

(A helper: it has no list of params. Its functions are in the notes.)

## Notes of its source

```text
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
- Four ready dark themes (a ground and an accent): _basic/comp/minimal-themes.js.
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
```
