# UI Standards

Design tokens and themes: colors, font sizes, corner radius and a light, dark or automatic theme.

- file: `_basic/comp/ui-standards.js`
- examples: `_basic/examples/ui-standards.htm`

(A helper: it has no list of params. Its functions are in the notes.)

## Notes of its source

```text
UI Standards - v26.09

The design tokens of a page: colors, text sizes, corner radius, spacing, motion time and screen sizes.
And the themes (light, dark, your own) of those colors.
- One file, no CSS file: the theme colors are written into the page as CSS variables (--color-primary...).
- The color tokens are CSS variables (UI.COLOR_PRIMARY = "var(--color-primary)"), so a theme change updates
  every object at once. There is no need to create the objects again or to reload the page.
- The names say the job of a token, and the job is the same in every theme: UI.COLOR_SURFACE is the card
  color (white in light, black in dark), UI.COLOR_TEXT is the text color.
- Themes: "light" (default), "dark", "auto" (follows the operating system) and the themes you define.
- Style presets: prop lists for labels, buttons and cards. Use them when you create an object or later.
- Effects (hover, press, animations) are not here: use _basic/comp/ui-effects.js (UIEffects).

LOAD ORDER: basic.css, basic.js, ui-standards.js, components, page code.
Load it in <head>: the theme is set before the page is drawn, so there is no white flash in the dark theme.

TOKENS:
Backgrounds: COLOR_PAGE, COLOR_SURFACE, COLOR_SURFACE_SOFT
Texts:       COLOR_TEXT, COLOR_TEXT_STRONG, COLOR_TEXT_SOFT, COLOR_BUTTON_TEXT
Lines:       COLOR_BORDER
Brand:       COLOR_PRIMARY, COLOR_SECONDARY
States:      COLOR_SUCCESS, COLOR_WARNING, COLOR_DANGER, COLOR_INFO
Palette:     COLOR_PINK, COLOR_GREEN, COLOR_BLUE, COLOR_RED, COLOR_YELLOW, COLOR_SAND
Grays:       COLOR_GRAY_100, 200, 300, 500, 700, 900
Text:        FONT_XXL (32), FONT_XL (26), FONT_L (20), FONT_M (16), FONT_S (12), FONT_FAMILY, FONT_FAMILY_BOLD
Corners:     ROUND_XS (2), ROUND_S (4), ROUND_M (8), ROUND_L (13), ROUND_FULL (100)
Space:       PADDING_X, PADDING_Y, MARGIN_X, MARGIN_Y, SPACING_S (8), SPACING_M (16), SPACING_L (32)
Other:       TRANSITION, BREAKPOINTS
Styles:      title, text, caption, tag, invertedTag, badge, button, secondaryButton, textButton, card, panel

USAGE:
page.color = UI.COLOR_PAGE;
Label({ text: "Title", ...UI.styles.title });                // A style preset when creating.
Button({ text: "Save", ...UI.styles.button, width: 160 });   // Your props after the preset win.
UI.style(that, "secondaryButton");                          // A style preset after creating.
Box({ color: UI.alpha(UI.COLOR_PRIMARY, 0.15) });           // A token with alpha (follows the theme).
UI.setTheme("dark");    UI.setTheme("auto");    UI.toggleTheme();
UI.loadTheme("light");                                      // The saved theme (or "light"). Later changes are saved.
UI.onThemeChange(function (themeName) { ... });             // Returns a remover function.
UI.isDark();                                                // 1 or 0
UI.getColor(UI.COLOR_PRIMARY);                              // "#689BD2" (for canvas, Chart.js...)
UI.defineTheme("sepia", { page: "#F4ECD8", primary: "#8B5E3C" });  // Missing colors come from "light".
UI.motion(["background-color", "opacity"]);                 // "background-color 0.2s ease, opacity 0.2s ease"
UI.breakpoint();                                            // "XS", "SM", "MD", "LG" or "XL" (window width)
```
