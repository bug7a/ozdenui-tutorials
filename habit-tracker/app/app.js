"use strict";

// One screen: this week, the habits under each other, a tap marks a day.
// The saved data is in HabitStore (app/habit-store.js); this file only shows it and changes it.

const ACCENT = "#3D7A6B";
const PAGE_COLOR = "#F4F4F1";
const CARD_COLOR = "#FFFFFF";
const OPEN_DAY_COLOR = "#ECECE8";
const COLUMN_MAX_WIDTH = "480px";
const NAME_MAX_LENGTH = 60;
const DAY_HEIGHT = 56;
const PROGRESS_BAR_HEIGHT = 8;
const SAMPLE_COLOR = "#FFF6DC";

// *** THE SCREEN:

const App = {

    days: [],
    todayKey: "",
    cards: [],

    // A plain object that works as a button: a finger, a mouse and the keyboard.
    makePressable: function (obj, ariaLabel, onPress) {
        obj.props({ clickable: 1, cursor: "pointer", role: "button", tabIndex: 0, aria: { label: ariaLabel } });
        // WHY a class: the hover, the press and the keyboard ring are one CSS rule for every such object
        obj.elem.classList.add("ss-pressable");
        obj.on("click", onPress);
        obj.on("keydown", function (self, event) {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            onPress();
        });
    },

    addPressableCss: function () {
        basic.addCss("ss-pressable", `
            .ss-pressable { transition: transform 0.2s, filter 0.2s; }
            .ss-pressable:hover { filter: brightness(0.96); }
            .ss-pressable:active { transform: scale(0.95); }
            .ss-pressable:focus-visible { outline: 2px solid ${ACCENT}; outline-offset: 2px; }
        `);
    },

    // *** A HABIT CARD:

    createCard: function (habit) {
        const card = VGroup({ width: "100%", height: "auto", align: "left top", gap: 10, padding: 12, color: CARD_COLOR, round: 14, clipContent: 0 });
        card.habitId = habit.id;

            card.nameRow = HGroup({ width: "100%", height: "auto", align: "left center", gap: 8, padding: [6, 2], round: 8 });
                VGroup({ width: 0, grow: 1, height: "auto", align: "left top", gap: 0, css: { minWidth: "0px" } });
                    card.lblName = Label({ plainText: habit.name, fontSize: 18, bold: 1, width: "100%", ellipsis: 1, textColor: Black(0.85) });
                    card.lblStreak = Label({ text: "", fontSize: 14, width: "100%", ellipsis: 1 });
                endGroup();
                Label({ text: "Edit", fontSize: 14, textColor: Black(0.5) });
            endGroup();
            App.showStreak(card);
            App.makePressable(card.nameRow, "Edit " + habit.name, function () { App.openEditDialog(card); });

            card.dayRow = HGroup({ width: "100%", height: DAY_HEIGHT, gap: 6, clipContent: 0 });
                card.dayCells = App.days.map(function (day) { return App.createDayCell(card, day); });
            endGroup();

        endGroup();
        return card;
    },

    createDayCell: function (card, day) {
        const cell = VGroup({ width: 0, grow: 1, height: DAY_HEIGHT, align: "center center", gap: 0, round: 12, border: 2 });
        cell.day = day;
            cell.lblWeekday = Label({ text: day.weekdayName, fontSize: 12, width: "100%", textAlign: "center" });
            cell.lblNumber = Label({ text: String(day.dayNumber), fontSize: 18, bold: 1, width: "100%", textAlign: "center" });
        endGroup();
        App.makePressable(cell, day.weekdayName + " " + day.dayNumber, function () { App.toggleDay(card, cell); });
        App.paintDayCell(card, cell);
        return cell;
    },

    paintDayCell: function (card, cell) {
        const isDone = HabitStore.isDone(card.habitId, cell.day.key);
        const isToday = cell.day.key === App.todayKey;
        const isFuture = cell.day.key > App.todayKey;
        cell.color = isDone ? ACCENT : OPEN_DAY_COLOR;
        cell.borderColor = isToday ? ACCENT : "transparent";
        cell.lblWeekday.textColor = isDone ? White(0.85) : Black(0.55);
        cell.lblNumber.textColor = isDone ? "white" : Black(0.8);
        cell.opacity = isFuture ? 0.4 : 1;
        cell.clickable = isFuture ? 0 : 1;
        cell.cursor = isFuture ? "default" : "pointer";
        cell.tabIndex = isFuture ? -1 : 0;
        cell.elem.setAttribute("aria-pressed", isDone ? "true" : "false");
        cell.elem.setAttribute("aria-disabled", isFuture ? "true" : "false");
    },

    toggleDay: function (card, cell) {
        if (cell.day.key > App.todayKey) return;
        HabitStore.toggleDay(card.habitId, cell.day.key);
        App.paintDayCell(card, cell);
        App.showStreak(card);
        App.showWeekProgress();
    },

    // *** THE COUNTS: counted from the days at every change, never saved.

    showStreak: function (card) {
        const streak = HabitCounts.streak(HabitStore.find(card.habitId), App.todayKey);
        const isTodayDone = HabitStore.isDone(card.habitId, App.todayKey);
        card.lblStreak.textColor = streak > 0 ? ACCENT : Black(0.45);
        card.lblStreak.text = App.streakText(streak, isTodayDone);
    },

    streakText: function (streak, isTodayDone) {
        if (streak === 0) return "No streak yet";
        const dayWord = streak === 1 ? "day" : "days";
        const waitingText = isTodayDone ? "" : " · today is still open";
        return streak + " " + dayWord + " in a row" + waitingText;
    },

    showWeekProgress: function () {
        const week = HabitCounts.week(HabitStore.habits, App.days, App.todayKey);
        App.weekBox.visible = HabitStore.habits.length > 0 ? 1 : 0;
        if (week.totalCount === 0) {
            // WHY: Monday before the first mark, no day has come to count yet
            App.lblWeek.text = "Nothing to count yet this week";
            App.lblWeekPercent.text = "–";
            App.weekBar.width = "0%";
            return;
        }
        const percent = Math.round(week.doneCount / week.totalCount * 100);
        App.lblWeek.text = week.doneCount + " of " + week.totalCount + " done this week";
        App.lblWeekPercent.text = percent + "%";
        App.weekBar.width = percent + "%";
    },

    // *** ADD, RENAME, REMOVE:

    checkName: function (text) {
        return text.trim() ? "" : "A habit needs a name.";
    },

    openAddDialog: async function () {
        const name = await Dialog.prompt({
            titleText: "New habit",
            fieldText: "NAME",
            placeholder: "Read 10 pages",
            confirmText: "Add",
            cancelText: "Cancel",
            maxLength: NAME_MAX_LENGTH,
            validate: App.checkName,
        });
        if (name === null) return;
        App.addHabit(name.trim());
    },

    addHabit: function (name) {
        // WHY: a real habit never goes in among the samples, else they would be saved with it
        if (HabitStore.isSample) App.dropSamples();
        const habit = HabitStore.add(name);
        createIn(App.list, function () { App.cards.push(App.createCard(habit)); });
        App.showListState();
        App.pageArea.scrollToEnd();
    },

    openEditDialog: function (card) {
        const habit = HabitStore.find(card.habitId);
        Dialog({
            titleText: "Edit habit",
            fields: [{ key: "name", titleText: "NAME", value: habit.name, required: 1, maxLength: NAME_MAX_LENGTH, validate: App.checkName }],
            buttons: [
                { key: "remove", text: "Remove", type: "danger", align: "left", ask: "Tap again: the habit and its days go.", onClick: function () { App.removeHabit(card); } },
                { key: "cancel", text: "Cancel", type: "secondary" },
                { key: "save", text: "Save", type: "primary", onClick: function (dialog) { App.renameHabit(card, dialog.getValues().name.trim()); } },
            ],
        });
    },

    renameHabit: function (card, name) {
        HabitStore.rename(card.habitId, name);
        card.lblName.plainText = name;
        card.nameRow.elem.setAttribute("aria-label", "Edit " + name);
    },

    removeHabit: function (card) {
        HabitStore.remove(card.habitId);
        App.cards = App.cards.filter(function (other) { return other !== card; });
        card.remove();
        App.showListState();
    },

    // *** SAMPLES: only in memory (HabitStore.isSample), so throwing them away leaves the saved data as it was.

    showSamples: function () {
        HabitStore.showSamples(SampleHabits.make(App.todayKey));
        App.showThisWeek();
    },

    dropSamples: function () {
        HabitStore.dropSamples();
        App.showThisWeek();
    },

    // The parts around the list: the empty text, the sample band, the week.
    showListState: function () {
        const isEmpty = HabitStore.habits.length === 0;
        App.emptyBox.visible = isEmpty ? 1 : 0;
        App.sampleBox.visible = HabitStore.isSample ? 1 : 0;
        App.showWeekProgress();
    },

    // *** THE WEEK: made again when a new day begins (the page may stay open over midnight).

    showThisWeek: function () {
        App.todayKey = CalendarWeek.todayKey();
        App.days = CalendarWeek.daysOfThisWeek();
        App.lblRange.text = CalendarWeek.rangeText(App.days);
        App.cards.forEach(function (card) { card.remove(); });
        createIn(App.list, function () {
            App.cards = HabitStore.habits.map(App.createCard);
        });
        App.showListState();
    },

};

const start = function () {

    page.color = PAGE_COLOR;
    App.addPressableCss();
    HabitStore.load();

    App.pageArea = ScrollArea({ align: "center top", gap: 16, padding: [16, 24, 16, 40] });

        VGroup({ width: "100%", height: "auto", align: "left top", gap: 2, css: { maxWidth: COLUMN_MAX_WIDTH } });
            Label({ text: "This week", fontSize: 28, bold: 1, textColor: Black(0.85) });
            App.lblRange = Label({ text: "", fontSize: 15, textColor: Black(0.55) });
        endGroup();

        App.sampleBox = HGroup({ width: "100%", height: "auto", align: "left center", gap: 12, padding: 12, color: SAMPLE_COLOR, round: 14, clipContent: 0, css: { maxWidth: COLUMN_MAX_WIDTH } });
            Label({ text: "These are sample habits. Nothing of them is saved.", fontSize: 15, textColor: Black(0.75), width: 0, grow: 1, css: { minWidth: "0px" } });
            SmartButton({ tone: "orange", labelText: "Throw away", onClick: App.dropSamples });
        endGroup();

        App.weekBox = VGroup({ width: "100%", height: "auto", align: "left top", gap: 8, padding: 12, color: CARD_COLOR, round: 14, css: { maxWidth: COLUMN_MAX_WIDTH } });
            HGroup({ width: "100%", height: "auto", align: "left center", gap: 8 });
                App.lblWeek = Label({ text: "", fontSize: 15, textColor: Black(0.75), width: 0, grow: 1, css: { minWidth: "0px" } });
                App.lblWeekPercent = Label({ text: "", fontSize: 18, bold: 1, textColor: ACCENT });
            endGroup();
            startBox({ width: "100%", height: PROGRESS_BAR_HEIGHT, color: OPEN_DAY_COLOR, round: PROGRESS_BAR_HEIGHT / 2 });
                App.weekBar = Box(0, 0, "0%", "100%", { color: ACCENT, round: PROGRESS_BAR_HEIGHT / 2 });
                App.weekBar.setMotion("width 0.3s");
            endBox();
        endGroup();

        App.list = VGroup({ width: "100%", height: "auto", align: "left top", gap: 12, clipContent: 0, css: { maxWidth: COLUMN_MAX_WIDTH } });
        endGroup();

        App.emptyBox = VGroup({ width: "100%", height: "auto", align: "center top", gap: 12, clipContent: 0, css: { maxWidth: COLUMN_MAX_WIDTH } });
            Label({ text: "No habits yet. Add the first one, or look around with samples.", fontSize: 16, textColor: Black(0.55), width: "100%", textAlign: "center" });
            SmartButton({ labelText: "Show sample habits", onClick: App.showSamples });
        endGroup();

        SmartButton({ tone: "cyan", labelText: "Add a habit", onClick: App.openAddDialog });

    endGroup();

    App.showThisWeek();

};

// A new day: the marks of today move on, and on Monday a new week begins.
const loop = function () {
    if (CalendarWeek.todayKey() !== App.todayKey) App.showThisWeek();
};

// For node _basic/tools/check.js: the screen with habits and marked days, the edit dialog, the samples.
window.checkViews = {
    habits: function () {
        App.addHabit("Read 10 pages");
        App.addHabit("Walk 30 minutes");
        App.addHabit("No sugar after dinner, a long name to see how it ends");
        App.cards[0].dayCells[0].elem.click();
        App.cards[0].dayCells[1].elem.click();
        App.cards[1].dayCells[0].elem.click();
    },
    edit: function () {
        App.addHabit("Read 10 pages");
        App.cards[0].nameRow.elem.click();
    },
    samples: function () {
        App.emptyBox.elem.querySelector("[role=button]").click();
    },
};
