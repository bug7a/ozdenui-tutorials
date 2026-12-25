/* Bismillah */

/*

theme.js - Tauri Starter v0.1 (OzdenUI for Tauri)

THE LIGHT AND THE DARK LOOK: the button at the top right and its menu: System, Light, Dark.
Rust keeps the choice and opens the window in its color (src-tauri/src/theme.rs); the colors are at the top of app.js.
When the look changes (a choice, or the system while nothing is chosen) the page is drawn again from its start, with
the notes of the folder, the ones written in the page as they were, and the note that was open.

Started Date: December 2026

*/

"use strict";

const Theme = {};

Theme.ICON = lineIcon('<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="' + ICON_COLOR + '"/>');
Theme.CHOICES = [ // (checked: a place for the check mark of the chosen one)
    { key: "system", text: "System", checked: 0 }, // the look of the system, also when it changes while the app is open
    { key: "light", text: "Light", checked: 0 },
    { key: "dark", text: "Dark", checked: 0 },
];
Theme.MENU_WIDTH = 150;
Theme.SAME_PRESS_TIME = 300; // ms
Theme.NOTES_KEY = "kept-notes"; // the notes and the open one, in sessionStorage (empty at the start of the app)

Theme.button = null;
Theme.menu = null;
Theme.menuClosedAt = 0;
Theme.isDrawnAgain = false; // the page is on its way out

// SMART BUTTON: The half circle at the end of the top bar
Theme.createButton = function () {
    Theme.button = SmartButton({ labelText: "", ariaLabel: "Theme", iconFile: Theme.ICON, styleName: BUTTON_STYLE_NAME, onClick: Theme.openMenu });
    Theme.button.elem.title = "Theme";
    Theme.button.shrink = 0;
    Theme.menu = ContextMenu({ items: Theme.CHOICES, minWidth: Theme.MENU_WIDTH, styleName: STYLE_NAME, onClick: Theme.onMenuClick, onClose: Theme.onMenuClose });
};

// The look of the system changes: the window follows it, and the page the window
Theme.listen = function () {
    Backend.DARK_LOOK.addEventListener("change", Theme.follow);
};

// WHY asked at every opening: the choice is kept in one place, in Rust
Theme.openMenu = function () {
    // WHY: a press on the button of an open menu closes it (a press outside the menu), and must not open it again
    if (Date.now() - Theme.menuClosedAt < Theme.SAME_PRESS_TIME) return;
    Backend.getTheme()
        .then(function (chosen) {
            Theme.CHOICES.forEach(function (choice) {
                Theme.menu.setItemChecked(choice.key, choice.key == chosen ? 1 : 0);
            });
            Theme.menu.openBelow(Theme.button);
        })
        .catch(Theme.showError);
};

Theme.onMenuClose = function () {
    Theme.menuClosedAt = Date.now();
};

Theme.onMenuClick = function (self, item) {
    Theme.choose(item.key);
};

// USAGE: Theme.choose("dark")
Theme.choose = function (theme) {
    Backend.setTheme(theme).then(Theme.follow).catch(Theme.showError);
};

// The page is drawn again when its look is not the one of its window any more
Theme.follow = function () {
    if (Backend.isDark() != IS_DARK) Theme.drawAgain();
};

Theme.drawAgain = function () {
    // WHY once: a choice comes here twice, with its answer and with the "change" of the window; a second reload would
    // stop the first one in its middle
    if (Theme.isDrawnAgain) return;
    Theme.isDrawnAgain = true;
    // WHY: the texts are not saved anywhere yet; the new page must not lose a word
    // (the last letters may still wait for the changeDelay of the editor)
    if (openNote && editor.getValue() != openNote.text) onTextChange(editor);
    // WHY only the changed ones: the others are read again from the folder (a big folder does not fit sessionStorage)
    const changed = notes.filter(function (note) { return note.isChanged; });
    const kept = { changed: changed, openKey: openNote ? openNote.key : "" };
    sessionStorage.setItem(Theme.NOTES_KEY, JSON.stringify(kept));
    location.reload();
};

// The notes written in the page before it was drawn again ({ changed, openKey }), or null (the start of the app)
Theme.takeKeptNotes = function () {
    const kept = JSON.parse(sessionStorage.getItem(Theme.NOTES_KEY));
    sessionStorage.removeItem(Theme.NOTES_KEY);
    return kept;
};

Theme.showError = function (error) {
    showError(error, "The theme could not be changed");
};
