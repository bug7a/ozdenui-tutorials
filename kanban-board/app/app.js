"use strict";

// The task board of the band for its first show: four columns, cards with a title, a person and a day.
// The cards are kept in the browser (localStorage).

// The board hangs on a laptop in a dark rehearsal room and is read from two steps away: a dark page, large words,
// and every card in the color of its person.
const LOOK = "minimalDark";

const App = {
    STORAGE_KEY: "firstShow.board",
    DATA_VERSION: 2,     // 2: the order of the cards is the user's own
    DAYS_TO_SHOW: 21,
    PEOPLE: ["Mia", "Leo", "Sam", "Ada"],
    // A card takes the colors of its person: ground, edge, ground under the mouse, and the strong color of the round initial.
    PERSON_COLORS: {
        Mia: { ground: "#4D2139", line: "#8E3F69", hover: "#5A2843", strong: "#F07AB4" },
        Leo: { ground: "#1D3256", line: "#3E6299", hover: "#243B63", strong: "#6FA6F7" },
        Sam: { ground: "#183F2D", line: "#357857", hover: "#1E4A36", strong: "#55CC92" },
        Ada: { ground: "#4A3313", line: "#8D6429", hover: "#563C18", strong: "#F2AE45" },
    },
    OTHER_PERSON_COLORS: { ground: "#2A2A28", line: White(0.2), hover: "#323230", strong: White(0.7) },
    COLUMNS: [
        { key: "todo", text: "To do" },
        { key: "doing", text: "Doing" },
        { key: "waiting", text: "Waiting" },
        { key: "done", text: "Done" },
    ],
    PAGE_COLOR: "#121211",
    TEXT_COLOR: White(0.92),
    SOFT_TEXT_COLOR: White(0.62),
    LINE_COLOR: White(0.12),
    COLUMN_COLOR: "#1C1C1B",
    DAY_GROUND: Black(0.35),  // the day sits on a dark pill: it reads the same on every person's color
    DAY_PADDING_X: 12,
    DAY_PADDING_Y: 5,
    DAY_LINE_HEIGHT: 20,      // px: the room of the pill goes to its sides, not over and under the day
    LATE_COLOR: "#FF8F87",
    SOON_COLOR: "#FFD27A",
    DONE_OPACITY: 0.55,       // a card in Done steps back: the open work is what is counted from far
    // The sizes for two steps away
    TITLE_SIZE: 26,
    SUBTITLE_SIZE: 16,
    COLUMN_TITLE_SIZE: 18,
    CARD_TITLE_SIZE: 18,
    CARD_TEXT_SIZE: 15,
    INITIAL_SIZE: 26,
    COLUMN_GAP: 12,
    PAGE_PADDING: 16,
    HOVER_MOTION: "background-color 0.2s, border-color 0.2s", // WHY no transform: the drag moves the cards with its own motion
    TITLE_MAX_LENGTH: 80,
    CARD_HELP_ID: "card-help",
    CARD_HELP_TEXT: "Enter opens the card. Space lifts it: the arrows carry it, Space puts it down, Escape takes it back.",
    // WHY: read by a screen reader, not seen (the board speaks from it: App.say)
    HIDDEN_CSS: { clipPath: "inset(50%)", whiteSpace: "nowrap", overflow: "hidden" },

    QUIET_OPACITY: 0.45,      // the names that are not pressed while one is
    shownPerson: "",          // "": everyone's cards; a name: only that person's

    data: null,          // { showDate, nextId, cards: [{ id, title, person, due, column }] }
    columnViews: {},     // key -> { group, list, lblCount, lblEmpty }
    cardMenu: null,
};

// *** DATES:

App.toDayText = function (date) {
    return date.getFullYear() + "-" + basic.twoDigitFormat(date.getMonth() + 1) + "-" + basic.twoDigitFormat(date.getDate());
};

App.fromDayText = function (dayText) {
    const parts = dayText.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
};

App.addDays = function (date, count) {
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    next.setDate(next.getDate() + count);
    return next;
};

App.today = function () {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

App.daysUntil = function (dayText) {
    const MS_IN_DAY = 24 * 60 * 60 * 1000;
    return Math.round((App.fromDayText(dayText) - App.today()) / MS_IN_DAY);
};

App.formatDay = function (dayText) {
    return App.fromDayText(dayText).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};

// *** DATA:

App.makeSampleData = function () {
    const today = App.today();
    const SAMPLES = [
        ["Book the rehearsal room for two evenings", "Leo", 2, "doing"],
        ["Finish the set list", "Mia", 4, "todo"],
        ["Ask the venue about the sound check time", "Ada", 3, "waiting"],
        ["Replace the snare head", "Sam", 6, "todo"],
        ["Design the poster", "Ada", 7, "doing"],
        ["Print 50 posters and put them up", "Ada", 11, "todo"],
        ["New strings for both guitars", "Leo", 15, "todo"],
        ["Post the show on our page", "Mia", 9, "waiting"],
        ["Borrow a second amp from Jonas", "Sam", 12, "waiting"],
        ["Pick the band name for the flyer", "Mia", -2, "done"],
        ["Confirm the date with the venue", "Ada", -4, "done"],
        ["Run the whole set twice without stopping", "Sam", 18, "todo"],
    ];
    const cards = SAMPLES.map(function (sample, index) {
        return { id: index + 1, title: sample[0], person: sample[1], due: App.toDayText(App.addDays(today, sample[2])), column: sample[3] };
    });
    return { showDate: App.toDayText(App.addDays(today, App.DAYS_TO_SHOW)), nextId: cards.length + 1, cards: cards };
};

App.loadData = function () {
    const saved = basic.storage.load(App.STORAGE_KEY);
    App.data = (saved && Array.isArray(saved.cards)) ? saved : App.makeSampleData();
    App.upgradeData();
    App.saveData();
};

// The order of the cards in App.data.cards is the order of each column: the user sets it by dragging.
// WHY the sort: a board saved before (and the samples) was shown sorted by day, so it keeps the order it had on the screen.
App.upgradeData = function () {
    if (App.data.version === App.DATA_VERSION) return;
    App.data.cards.sort(function (a, b) { return a.due.localeCompare(b.due) || a.id - b.id; });
    App.data.version = App.DATA_VERSION;
};

// Returns 1 when the board is in the browser; 0 (and a message) when the browser did not let it be saved.
App.saveData = function () {
    const isSaved = basic.storage.save(App.STORAGE_KEY, App.data);
    if (!isSaved) {
        Toast.show({
            key: "save", theme: LOOK, type: "error", titleText: "Not saved",
            messageText: "The browser did not let the board be saved. This change is only on the screen until the page is closed.",
        });
    }
    return isSaved;
};

App.findCard = function (id) {
    return App.data.cards.find(function (card) { return card.id === id; });
};

App.cardsOfColumn = function (columnKey) {
    return App.data.cards.filter(function (card) { return card.column === columnKey; });
};

App.columnText = function (columnKey) {
    return App.COLUMNS.find(function (column) { return column.key === columnKey; }).text;
};

// Puts the card into the column, before the card that is at that index of the column now (at its end when the index is past it).
App.placeCard = function (id, columnKey, index) {
    const card = App.findCard(id);
    App.data.cards.splice(App.data.cards.indexOf(card), 1);
    const others = App.cardsOfColumn(columnKey);
    card.column = columnKey;
    if (index < others.length) {
        App.data.cards.splice(App.data.cards.indexOf(others[index]), 0, card);
        return;
    }
    if (others.length) {
        App.data.cards.splice(App.data.cards.indexOf(others[others.length - 1]) + 1, 0, card);
        return;
    }
    App.data.cards.push(card);
};

App.addCard = function (values) {
    const card = { id: App.data.nextId, title: values.title, person: values.person, due: values.due, column: values.column };
    App.data.nextId++;
    App.data.cards.push(card);
    if (!App.isShown(card)) App.showPerson(App.shownPerson); // WHY: a new card of another person must be seen: everyone's again
    App.saveData();
    App.drawColumn(card.column);
    App.refreshHeader();
};

// A card that changes its column (the dialog, the menu) goes to the end of the new column.
App.updateCard = function (id, values) {
    const card = App.findCard(id);
    const oldColumn = card.column;
    if (values.column && values.column !== oldColumn) App.placeCard(id, values.column, Infinity);
    Object.assign(card, values);
    App.saveData();
    App.drawColumn(oldColumn);
    if (card.column !== oldColumn) App.drawColumn(card.column);
    App.refreshHeader();
};

App.moveCard = function (id, columnKey) {
    App.updateCard(id, { column: columnKey });
    App.showMoved(columnKey);
};

App.showMoved = function (columnKey) {
    Toast.show({ key: "move", theme: LOOK, type: "success", messageText: "Moved to " + App.columnText(columnKey) + "." });
};

// The end of a drag: the card is at the index of the column where it was dropped.
App.dropCard = function (id, columnKey, index) {
    const card = App.findCard(id);
    const oldColumn = card.column;
    const oldIndex = App.cardsOfColumn(oldColumn).indexOf(card);
    if (columnKey === oldColumn && index === oldIndex) return;
    App.placeCard(id, columnKey, index);
    App.saveData();
    App.drawColumn(oldColumn);
    if (columnKey !== oldColumn) App.drawColumn(columnKey);
    App.refreshHeader();
    // WHY no "Moved to" message here (the menu has it): the hand saw where the card went
};

App.deleteCard = function (id) {
    const card = App.findCard(id);
    const index = App.data.cards.indexOf(card);
    App.data.cards.splice(index, 1);
    App.saveData();
    App.drawColumn(card.column);
    App.refreshHeader();
    Toast.show({
        key: "delete", theme: LOOK, type: "info", titleText: "Card deleted", messageText: card.title,
        action: { text: "Undo", onClick: function () { App.restoreCard(card, index); } },
    });
};

App.restoreCard = function (card, index) {
    App.data.cards.splice(index, 0, card);
    App.saveData();
    App.drawColumn(card.column);
    App.refreshHeader();
};

// *** HEADER:

App.createHeader = function () {
    VGroup({ width: "100%", height: "auto", align: "left top", gap: 12, padding: [App.PAGE_PADDING, 14], border: [0, 0, 0, 1], borderColor: App.LINE_COLOR, clipContent: 0 });
        // GROUP: Title and the count of days, the New card button at the right
        HGroup({ width: "100%", height: "auto", align: "left center", gap: 12, clipContent: 0 });
            VGroup({ width: 0, height: "auto", grow: 1, align: "left top", gap: 2, css: { minWidth: "0px" } });
                Label({ text: "First show", fontSize: App.TITLE_SIZE, bold: 1, textColor: App.TEXT_COLOR });
                App.lblShow = Label({ text: "", fontSize: App.SUBTITLE_SIZE, textColor: App.SOFT_TEXT_COLOR, width: "100%" });
            endGroup();
            App.btnNew = SmartButton({ styleName: LOOK, tone: "inkDark", labelText: "New card", iconFile: "assets/plus.svg", onClick: function () { App.openCardDialog(null); } });
        endGroup();
        // GROUP: The four names: one shows only that person's cards, pressed again everyone's
        HGroup({ width: "100%", height: "auto", align: "left center", gap: [8, 8], wrap: 1, clipContent: 0, role: "group", aria: { label: "Show the cards of" } });
            App.personButtons = App.PEOPLE.map(App.createPersonButton);
        endGroup();
    endGroup();
};

App.refreshHeader = function () {
    const daysLeft = App.daysUntil(App.data.showDate);
    const openCount = App.data.cards.filter(function (card) { return card.column !== "done" && App.isShown(card); }).length;
    let whenText = daysLeft + " days to go";
    if (daysLeft === 1) whenText = "tomorrow";
    if (daysLeft === 0) whenText = "today";
    if (daysLeft < 0) whenText = "played";
    const whoText = App.shownPerson ? App.shownPerson + ": " : "";
    App.lblShow.text = App.formatDay(App.data.showDate) + " · " + whenText + " · " + whoText + openCount + " cards open";
};

// *** THE PERSON FILTER: the cards stay made; the ones of the others are hidden

App.isShown = function (card) {
    return !App.shownPerson || card.person === App.shownPerson;
};

// A name in its person's color. Pressed: only that person's cards; pressed again: everyone's.
App.createPersonButton = function (person) {
    const colors = App.PERSON_COLORS[person];
    const button = HGroup({
        // padding: [left, top, right, bottom]
        hug: 1, align: "left center", gap: 8, padding: [6, 6, 14, 6], color: colors.ground, border: 2, borderColor: colors.line, round: 20,
        clipContent: 0, cursor: "pointer", role: "button", tabIndex: 0, aria: { label: "Only " + person + "'s cards", pressed: "false" },
    });
        Label({
            plainText: person.charAt(0), width: App.INITIAL_SIZE, height: App.INITIAL_SIZE, round: App.INITIAL_SIZE / 2,
            fontSize: App.CARD_TEXT_SIZE, bold: 1, textAlign: "center", lineHeight: App.INITIAL_SIZE, textColor: App.PAGE_COLOR, color: colors.strong,
        });
        Label({ plainText: person, fontSize: App.SUBTITLE_SIZE, bold: 1, textColor: App.TEXT_COLOR });
    endGroup();
    button.person = person;
    button.setMotion("background-color 0.2s, border-color 0.2s, opacity 0.2s");
    button.onHoverChange(function (self, isOver) {
        self.isOver = isOver;
        App.paintPersonButton(self);
    });
    button.on("click", function () { App.showPerson(person); });
    button.on("keydown", function (self, event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        if (!event.repeat) App.showPerson(person);
    });
    return button;
};

App.paintPersonButton = function (button) {
    const colors = App.PERSON_COLORS[button.person];
    const isPressed = App.shownPerson === button.person;
    const isQuiet = App.shownPerson && !isPressed;
    button.color = (isPressed || button.isOver) ? colors.hover : colors.ground;
    button.borderColor = (isPressed || button.isOver) ? colors.strong : colors.line;
    button.opacity = isQuiet ? App.QUIET_OPACITY : 1;
    button.aria = { pressed: isPressed ? "true" : "false" };
};

// USAGE: App.showPerson("Mia") (again: everyone)
App.showPerson = function (person) {
    CardDrag.cancel(); // WHY: a card in the air must not land between cards that are hidden now
    App.shownPerson = (App.shownPerson === person) ? "" : person;
    App.personButtons.forEach(App.paintPersonButton);
    App.applyFilter();
    App.say(App.shownPerson ? "Only " + App.shownPerson + "'s cards." : "Everyone's cards.");
};

App.applyFilter = function () {
    App.COLUMNS.forEach(function (column) {
        const view = App.columnViews[column.key];
        view.list.cards.forEach(function (cardView) {
            cardView.visible = App.isShown(App.findCard(cardView.cardId)) ? 1 : 0;
        });
        App.refreshColumnCount(column.key);
    });
    App.refreshHeader();
};

// *** BOARD:

App.createBoard = function () {
    App.pageArea = ScrollArea({ styleName: LOOK, padding: App.PAGE_PADDING });
        App.board = HGroup({ width: "100%", height: "auto", align: "left top", gap: App.COLUMN_GAP, wrap: 1, clipContent: 0 });
            App.COLUMNS.forEach(App.createColumn);
        endGroup();
    endGroup();
    App.board.onPageResize(App.refreshLayout);
    App.refreshLayout();
    CardDrag.start();
};

App.createColumn = function (column) {
    const view = {};
    // GROUP: Column: its name and count, then its cards
    view.group = VGroup({ width: 260, height: "auto", align: "left top", gap: 10, padding: 10, color: App.COLUMN_COLOR, round: 10, clipContent: 0 });
        HGroup({ width: "100%", height: "auto", align: "left center", gap: 8, padding: [4, 4] });
            Label({ text: column.text, fontSize: App.COLUMN_TITLE_SIZE, bold: 1, textColor: App.TEXT_COLOR });
            view.lblCount = Label({ text: "0", fontSize: App.COLUMN_TITLE_SIZE, textColor: App.SOFT_TEXT_COLOR });
        endGroup();
        view.list = VGroup({ width: "100%", height: "auto", align: "left top", gap: 10, clipContent: 0 });
        endGroup();
        view.lblEmpty = Label({ text: "No cards", fontSize: App.CARD_TEXT_SIZE, textColor: App.SOFT_TEXT_COLOR, padding: [4, 6] });
    endGroup();
    App.columnViews[column.key] = view;
};

App.refreshLayout = function () {
    const innerWidth = page.width - App.PAGE_PADDING * 2;
    let perRow = 1;
    if (innerWidth >= 560) perRow = 2;
    if (innerWidth >= 960) perRow = 4;
    const columnWidth = Math.floor((innerWidth - App.COLUMN_GAP * (perRow - 1)) / perRow);
    App.COLUMNS.forEach(function (column) {
        App.columnViews[column.key].group.width = columnWidth;
    });
};

App.drawColumn = function (columnKey) {
    const view = App.columnViews[columnKey];
    const cards = App.cardsOfColumn(columnKey);
    view.list.cards = view.list.cards || [];
    view.list.cards.forEach(function (cardView) { cardView.remove(); });
    view.list.cards = createIn(view.list, function () {
        return cards.map(App.createCard);
    });
    view.list.cards.forEach(function (cardView, index) {
        if (!App.isShown(cards[index])) cardView.visible = 0;
    });
    App.refreshColumnCount(columnKey);
};

// The count of a column: the cards that are seen (only one person's, when a name is pressed).
App.refreshColumnCount = function (columnKey) {
    const shownCount = App.cardsOfColumn(columnKey).filter(App.isShown).length;
    App.columnViews[columnKey].lblCount.text = String(shownCount);
    App.refreshEmptyLabel(columnKey);
};

App.isSeenElem = function (elem) {
    return elem.style.display !== "none";
};

// "No cards" when nothing is seen in the list: no card shown, and no gap of a card being dragged.
App.refreshEmptyLabel = function (columnKey) {
    const view = App.columnViews[columnKey];
    view.lblEmpty.visible = Array.from(view.list.elem.children).some(App.isSeenElem) ? 0 : 1;
};

// USAGE: App.focusCard(card.id): the keys go back to the card (it may have been drawn again)
App.focusCard = function (id) {
    const cardView = App.findCardView(id);
    if (cardView && cardView.visible) cardView.elem.focus({ preventScroll: true });
};

App.findCardView = function (id) {
    let found = null;
    App.COLUMNS.forEach(function (column) {
        const cardView = App.columnViews[column.key].list.cards.find(function (view) { return view.cardId === id; });
        if (cardView) found = cardView;
    });
    return found;
};

App.drawAllColumns = function () {
    App.COLUMNS.forEach(function (column) { App.drawColumn(column.key); });
};

// *** CARD:

App.dueLook = function (card) {
    const days = App.daysUntil(card.due);
    const dayText = App.formatDay(card.due);
    if (card.column === "done") return { text: dayText, color: App.SOFT_TEXT_COLOR };
    if (days < 0) return { text: dayText + " · late", color: App.LATE_COLOR };
    if (days === 0) return { text: "Today", color: App.SOON_COLOR };
    if (days === 1) return { text: "Tomorrow", color: App.SOON_COLOR };
    if (days <= 3) return { text: dayText + " · in " + days + " days", color: App.SOON_COLOR };
    return { text: dayText, color: App.SOFT_TEXT_COLOR };
};

// The colors of a card: its person's; a card in Done steps back (its colors fade into the column).
// WHY not the opacity of the card: the drag uses it to hide the card while it is the gap.
App.cardLook = function (card) {
    const colors = App.PERSON_COLORS[card.person] || App.OTHER_PERSON_COLORS;
    if (card.column !== "done") {
        return { ground: colors.ground, hover: colors.hover, line: colors.line, strong: colors.strong, text: App.TEXT_COLOR };
    }
    return {
        ground: Alpha(colors.ground, App.DONE_OPACITY), hover: Alpha(colors.hover, App.DONE_OPACITY),
        line: Alpha(colors.line, App.DONE_OPACITY), strong: Alpha(colors.strong, App.DONE_OPACITY), text: App.SOFT_TEXT_COLOR,
    };
};

App.createCard = function (card) {
    const due = App.dueLook(card);
    const look = App.cardLook(card);
    const isDone = card.column === "done";
    // GROUP: Card in the color of its person: the title and its menu, the person and the day
    const cardView = VGroup({
        width: "100%", height: "auto", align: "left top", gap: 10, padding: [14, 12, 10, 12], // [left, top, right, bottom]
        color: look.ground, border: 1, borderColor: look.line, round: 8, clipContent: 0,
        cursor: "pointer", role: "button", tabIndex: 0,
        aria: { label: card.title + ", " + card.person + ", " + due.text, describedby: App.CARD_HELP_ID },
    });
        HGroup({ width: "100%", height: "auto", align: "left top", gap: 6, clipContent: 0 });
            Label({
                plainText: card.title, width: 0, grow: 1, fontSize: App.CARD_TITLE_SIZE, lineHeight: "1.35", textColor: look.text,
                css: { minWidth: "0px", paddingTop: "2px", textDecoration: isDone ? "line-through" : "none" },
            });
            cardView.btnMenu = LightButton({ styleName: LOOK, labelText: "", iconFile: "assets/more.svg", ariaLabel: "Card menu: move, open, delete", onClick: function (self) { App.openCardMenu(card, self); } });
        endGroup();
        // WHY wrap: a long day ("Mon 28 Dec · in 2 days") goes under the name in one piece, not broken in its pill
        HGroup({ width: "100%", height: "auto", align: "left center", gap: [8, 8], wrap: 1 });
            Label({
                plainText: card.person.charAt(0), width: App.INITIAL_SIZE, height: App.INITIAL_SIZE, round: App.INITIAL_SIZE / 2,
                fontSize: App.CARD_TEXT_SIZE, bold: 1, textAlign: "center", lineHeight: App.INITIAL_SIZE, textColor: App.PAGE_COLOR, color: look.strong,
            });
            Label({ plainText: card.person, fontSize: App.CARD_TEXT_SIZE, bold: 1, textColor: look.text });
            Box({ width: 0, height: 1, grow: 1, color: "transparent" });
            Label({ text: due.text, fontSize: App.CARD_TEXT_SIZE, textColor: due.color, color: App.DAY_GROUND, padding: [App.DAY_PADDING_X, App.DAY_PADDING_Y], round: 16, lineHeight: App.DAY_LINE_HEIGHT, css: { whiteSpace: "nowrap" } });
        endGroup();
    endGroup();

    cardView.cardId = card.id;
    cardView.setMotion(App.HOVER_MOTION);
    cardView.onHoverChange(function (self, isOver) {
        self.color = isOver ? look.hover : look.ground;
        self.borderColor = isOver ? look.strong : look.line;
    });
    cardView.on("click", function (self, event) {
        // WHY: the click of the menu button comes up to the card too; it must not open the card
        if (self.btnMenu.elem.contains(event.target)) return;
        if (CardDrag.isClickAfterDrag()) return;
        App.openCardDialog(card.id);
    });
    cardView.on("pointerdown", function (self, event) { CardDrag.press(self, card, event); });
    // WHY: a long press of a finger starts a drag; the menu of the browser must not open over it
    cardView.on("contextmenu", function (self, event) {
        if (event.pointerType !== "mouse") event.preventDefault();
    });
    // Enter opens the card, Space lifts it to carry it with the arrows (the keys of a drag: card-drag.js)
    cardView.on("keydown", function (self, event) {
        if (event.target !== self.elem) return;
        if (event.key === "Enter") {
            event.preventDefault();
            App.openCardDialog(card.id);
            return;
        }
        if (event.key !== " ") return;
        event.preventDefault();
        if (!event.repeat) CardDrag.liftWithKeys(self);
    });
    return cardView;
};

App.openCardMenu = function (card, button) {
    const moveItems = App.COLUMNS.map(function (column) {
        return { text: "Move to " + column.text, key: "move:" + column.key, enabled: column.key === card.column ? 0 : 1 };
    });
    App.cardMenu.cardId = card.id;
    App.cardMenu.setItems(moveItems.concat(["-",
        { text: "Open", key: "open" },
        { text: "Delete", key: "delete", confirmText: "Delete this card?" },
    ]));
    App.cardMenu.openBelow(button);
};

App.createCardMenu = function () {
    App.cardMenu = ContextMenu({
        styleName: LOOK,
        ariaLabel: "Card menu",
        items: [],
        onClick: function (self, item) {
            const id = self.cardId;
            if (item.key === "open") App.openCardDialog(id);
            if (item.key === "delete") App.deleteCard(id);
            if (item.key.indexOf("move:") === 0) App.moveCard(id, item.key.slice(5));
        },
        // WHY: the menu does not give the focus back: closed with Escape (or a move), the keys were lost on the page.
        //      After 0: a dialog the menu opens takes the focus first, and then it is left alone.
        onClose: function (self) {
            const id = self.cardId;
            App.board.after(0, function () {
                const focused = document.activeElement;
                // WHY the menu too: the browser moves the focus out of a hidden menu only with its next frame
                const isLost = !focused || focused === document.body || self.elem.contains(focused);
                if (isLost) App.focusCard(id);
            });
        },
    });
};

// *** DIALOG: a new card, or the card that is open

App.openCardDialog = function (id) {
    const card = id ? App.findCard(id) : null;
    const today = App.today();
    const values = card || { title: "", person: App.PEOPLE[0], due: App.toDayText(App.addDays(today, 7)), column: "todo" };
    let selPerson = null;
    let selColumn = null;
    let datDue = null;

    const buttons = [
        { key: "cancel", text: "Cancel", type: "secondary" },
        {
            key: "save", text: card ? "Save" : "Add card", type: "primary",
            onClick: function (dialog) {
                if (!datDue.value) {
                    dialog.setStatus("Pick the day it must be ready.", "error");
                    return false;
                }
                const newValues = { title: dialog.getValues().title.trim(), person: selPerson.value, due: datDue.value, column: selColumn.value };
                if (card) App.updateCard(card.id, newValues);
                else App.addCard(newValues);
            },
        },
    ];
    if (card) {
        buttons.unshift({
            key: "delete", text: "Delete", type: "danger", align: "left", ask: "Click again to delete the card.",
            onClick: function () { App.deleteCard(card.id); },
        });
    }

    App.cardDialog = Dialog({
        styleName: LOOK,
        width: 420,
        titleText: card ? "Card" : "New card",
        fields: [{
            key: "title", titleText: "Title", placeholder: "What must be done?", value: values.title, required: 1, maxLength: App.TITLE_MAX_LENGTH,
            validate: function (text) { return text.trim() ? "" : "A title is needed."; },
        }],
        content: function (dialog) {
            App.createFieldTitle("Person");
            selPerson = SelectBox({ styleName: LOOK, width: "100%", options: App.PEOPLE, value: values.person, ariaLabel: "Person" });
            App.createFieldTitle("Ready by");
            datDue = DatePicker({ styleName: LOOK, width: "100%", date: values.due, format: "ddd D MMM YYYY", showClearButton: 0, placeholder: "Pick a day" });
            App.createFieldTitle("Column");
            selColumn = SelectBox({
                styleName: LOOK, width: "100%", ariaLabel: "Column", value: values.column,
                options: App.COLUMNS.map(function (column) { return { value: column.key, label: column.text }; }),
            });
            dialog.fields = { selPerson: selPerson, datDue: datDue, selColumn: selColumn };
        },
        buttons: buttons,
        // WHY: the dialog gives the focus back to its opener; opened from the menu, that is gone, and the keys were lost
        onClose: function () {
            if (!card) return;
            App.board.after(0, function () {
                const focused = document.activeElement;
                if (focused && focused !== document.body) return;
                App.focusCard(card.id);
            });
        },
    });
};

App.createFieldTitle = function (text) {
    Label({ text: text, fontSize: 12, textColor: App.SOFT_TEXT_COLOR, css: { marginBottom: "-6px" } });
};

// *** VOICE: what a screen reader says about the board

App.createVoice = function () {
    const help = Label({ left: 0, top: 0, width: 1, height: 1, text: App.CARD_HELP_TEXT, fontSize: 1, css: App.HIDDEN_CSS });
    help.elem.id = App.CARD_HELP_ID;
    App.lblVoice = Label({ left: 0, top: 0, width: 1, height: 1, text: "", fontSize: 1, role: "status", aria: { live: "assertive", atomic: "true" }, css: App.HIDDEN_CSS });
};

// USAGE: App.say("Doing, 2 of 3.")
App.say = function (text) {
    // WHY empty first: the same words twice ("Top of To do.") are said again only when the text changed
    App.lblVoice.plainText = "";
    App.lblVoice.after(0, function () { App.lblVoice.plainText = text; });
};

// *** START:

const start = function () {
    page.color = App.PAGE_COLOR;
    page.title = "First show · band board";
    App.loadData();

    VGroup({ width: "100%", height: "100%", align: "left top", gap: 0 });
        App.createHeader();
        App.createBoard();
    endGroup();

    App.createVoice();
    App.createCardMenu();
    App.drawAllColumns();
    App.refreshHeader();
};

// The views of node _basic/tools/check.js: every verb of the board, pressed as the user presses it.
window.checkViews = {
    newCard: function () {
        App.btnNew.elem.click();
    },
    openCard: function () {
        App.columnViews.doing.list.cards[0].elem.click();
    },
    cardMenu: function () {
        App.columnViews.todo.list.cards[0].btnMenu.elem.click();
    },
};
