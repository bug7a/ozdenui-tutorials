"use strict";

// One screen: this month, a calendar for every habit under each other, a tap marks a day.
// The saved data is in HabitStore (app/habit-store.js), the counts in HabitCounts (app/habit-counts.js);
// this file only shows them and changes the days.

// *** THE LOOK: dark and calm.
const PAGE_COLOR = "#141414";
const CARD_COLOR = "#1A1A19";
const OPEN_DAY_COLOR = White(0.06);
const TEXT_COLOR = White(0.88);
const SOFT_TEXT_COLOR = White(0.55);
const FAINT_TEXT_COLOR = White(0.35);
const DONE_TEXT_COLOR = "#141414";
const RING_COLOR = White(0.8);
const SAMPLE_COLOR = "#2A2619";
const PROGRESS_COLOR = "#A9C7BC";
// The colors of the habits: soft on the dark cards, a dark text reads on each of them.
const HABIT_COLORS = ["#7FB8A4", "#8FA8D6", "#C9A66B", "#C88E9E", "#9F95CF", "#7DB5C6", "#B9B97A", "#D49A7E"];

const COLUMN_MAX_WIDTH = "480px";
const NAME_MAX_LENGTH = 60;
const DAY_HEIGHT = 46; // WHY: a month has 5 or 6 rows: a mark is as wide as the phone leaves for 7 (41 px at 360, 45 at 390), and about as high
const DAY_GAP = 5;
const PROGRESS_BAR_HEIGHT = 6;
const MARK_POP_SCALE = 1.08;
const MARK_POP_DURATION = 260;
const STREAK_FONT_SIZE = 34;
const PENCIL_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';

// *** THE SCREEN:

const App = {

    days: [],
    todayKey: "",
    cards: [],

    // The color of a habit comes from its id: the same at every open, never saved.
    colorOf: function (habitId) {
        // WHY a hash, not a sum of the letters: ids with the same letters in another order get other colors
        let hash = 0;
        for (let i = 0; i < habitId.length; i++) hash = (hash * 31 + habitId.charCodeAt(i)) % 1000003;
        return HABIT_COLORS[hash % HABIT_COLORS.length];
    },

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
            .ss-pressable { transition: transform 0.2s, filter 0.2s, background-color 0.25s, border-color 0.25s; }
            .ss-pressable:hover { filter: brightness(1.12); }
            .ss-pressable:active { transform: scale(0.95); }
            .ss-pressable:focus-visible { outline: 2px solid ${RING_COLOR}; outline-offset: 2px; }
        `);
    },

    isMotionReduced: function () {
        return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    },

    // The one motion of a mark: the day swells a little and settles, as its color fades in.
    popMark: function (cell) {
        if (App.isMotionReduced()) return;
        cell.elem.animate(
            [{ transform: "scale(1)" }, { transform: "scale(" + MARK_POP_SCALE + ")" }, { transform: "scale(1)" }],
            { duration: MARK_POP_DURATION, easing: "ease-out" }
        );
    },

    // *** A HABIT CARD:

    createCard: function (habit) {
        const card = VGroup({ width: "100%", height: "auto", align: "left top", gap: 12, padding: [10, 12, 10, 10], color: CARD_COLOR, round: 16, clipContent: 0 });
        card.habitId = habit.id;
        card.habitColor = App.colorOf(habit.id);

            HGroup({ width: "100%", height: "auto", align: "left center", gap: 12, clipContent: 0 });
                card.nameRow = VGroup({ width: 0, grow: 1, height: "auto", align: "left top", gap: 2, padding: [6, 4], round: 8, css: { minWidth: "0px" } });
                    HGroup({ width: "100%", height: "auto", align: "left center", gap: 8 });
                        Box({ width: 10, height: 10, round: 5, color: card.habitColor, shrink: 0 });
                        card.lblName = Label({ plainText: habit.name, fontSize: 17, bold: 1, ellipsis: 1, textColor: TEXT_COLOR, css: { minWidth: "0px" }, shrink: 1 });
                        Label({ text: PENCIL_ICON, width: 16, height: 16, textColor: FAINT_TEXT_COLOR, shrink: 0, css: { lineHeight: "0" } });
                    endGroup();
                    card.lblToday = Label({ text: "", fontSize: 13, width: "100%", ellipsis: 1, textColor: SOFT_TEXT_COLOR });
                endGroup();
                App.makePressable(card.nameRow, "Edit " + habit.name, function () { App.openEditDialog(card); });

                VGroup({ hug: 1, align: "right center", gap: 0 });
                    card.lblStreak = Label({ text: "", fontSize: STREAK_FONT_SIZE, bold: 1, height: STREAK_FONT_SIZE + 6, lineHeight: (STREAK_FONT_SIZE + 6) + "px" });
                    card.lblStreakUnit = Label({ text: "", fontSize: 12, height: 16, textColor: SOFT_TEXT_COLOR });
                endGroup();
            endGroup();
            App.showStreak(card);

            card.dayCells = [];
            VGroup({ width: "100%", height: "auto", align: "left top", gap: DAY_GAP, clipContent: 0 });
                HGroup({ width: "100%", height: "auto", gap: DAY_GAP });
                    WEEKDAY_NAMES.forEach(function (name) {
                        Label({ text: name, fontSize: 11, width: 0, grow: 1, textAlign: "center", textColor: FAINT_TEXT_COLOR });
                    });
                endGroup();
                App.weeksOfMonth().forEach(function (week) {
                    HGroup({ width: "100%", height: DAY_HEIGHT, gap: DAY_GAP, clipContent: 0 });
                        week.forEach(function (day) {
                            if (!day) return Box({ width: 0, grow: 1, height: DAY_HEIGHT, color: "transparent" });
                            card.dayCells.push(App.createDayCell(card, day));
                        });
                    endGroup();
                });
            endGroup();

        endGroup();
        return card;
    },

    // The month in rows of a week, Monday first; null where the row has no day of this month.
    weeksOfMonth: function () {
        const leadingCount = WEEKDAY_NAMES.indexOf(App.days[0].weekdayName);
        const slots = new Array(leadingCount).fill(null).concat(App.days);
        while (slots.length % 7 !== 0) slots.push(null);
        const weeks = [];
        for (let i = 0; i < slots.length; i += 7) weeks.push(slots.slice(i, i + 7));
        return weeks;
    },

    createDayCell: function (card, day) {
        const cell = VGroup({ width: 0, grow: 1, height: DAY_HEIGHT, align: "center center", gap: 0, round: 12, border: 2 });
        cell.day = day;
            cell.lblNumber = Label({ text: String(day.dayNumber), fontSize: 16, bold: 1, width: "100%", textAlign: "center" });
        endGroup();
        App.makePressable(cell, day.weekdayName + " " + day.dayNumber, function () { App.toggleDay(card, cell); });
        App.paintDayCell(card, cell);
        return cell;
    },

    paintDayCell: function (card, cell) {
        const isDone = HabitStore.isDone(card.habitId, cell.day.key);
        const isToday = cell.day.key === App.todayKey;
        const isFuture = cell.day.key > App.todayKey;
        cell.color = isDone ? card.habitColor : OPEN_DAY_COLOR;
        cell.borderColor = isToday ? card.habitColor : "transparent";
        cell.lblNumber.textColor = isDone ? DONE_TEXT_COLOR : TEXT_COLOR;
        cell.opacity = isFuture ? 0.35 : 1;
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
        App.popMark(cell);
        App.showStreak(card);
        App.showMonthProgress();
    },

    // *** THE COUNTS: counted from the days at every change, never saved.

    showStreak: function (card) {
        const streak = HabitCounts.streak(HabitStore.find(card.habitId), App.todayKey);
        const isTodayDone = HabitStore.isDone(card.habitId, App.todayKey);
        card.lblStreak.text = String(streak);
        card.lblStreak.textColor = streak > 0 ? card.habitColor : FAINT_TEXT_COLOR;
        card.lblStreakUnit.text = streak === 1 ? "day in a row" : "days in a row";
        card.lblToday.text = isTodayDone ? "Done today" : "Today is still open";
    },

    showMonthProgress: function () {
        // WHY HabitCounts.week: it counts any list of days by the rule of the days so far; here, the month
        const month = HabitCounts.week(HabitStore.habits, App.days, App.todayKey);
        App.progressBox.visible = HabitStore.habits.length > 0 ? 1 : 0;
        if (month.totalCount === 0) {
            // WHY: the 1st before the first mark, no day has come to count yet
            App.lblProgress.text = "Nothing to count yet this month";
            App.lblProgressPercent.text = "–";
            App.progressBar.width = "0%";
            return;
        }
        const percent = Math.round(month.doneCount / month.totalCount * 100);
        App.lblProgress.text = month.doneCount + " of " + month.totalCount + " done this month";
        App.lblProgressPercent.text = percent + "%";
        App.progressBar.width = percent + "%";
    },

    // *** ADD, RENAME, REMOVE:

    checkName: function (text) {
        return text.trim() ? "" : "A habit needs a name.";
    },

    openAddDialog: async function () {
        const name = await Dialog.prompt({
            styleName: "ozdenDark",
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
            styleName: "ozdenDark",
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
        App.showThisMonth();
    },

    dropSamples: function () {
        HabitStore.dropSamples();
        App.showThisMonth();
    },

    // The parts around the list: the empty text, the sample band, the month.
    showListState: function () {
        const isEmpty = HabitStore.habits.length === 0;
        App.emptyBox.visible = isEmpty ? 1 : 0;
        App.sampleBox.visible = HabitStore.isSample ? 1 : 0;
        App.showMonthProgress();
    },

    // *** THE MONTH: made again when a new day begins (the page may stay open over midnight).

    showThisMonth: function () {
        App.todayKey = CalendarWeek.todayKey();
        App.days = CalendarWeek.daysOfThisMonth();
        App.lblRange.text = CalendarWeek.monthText(App.days[0].date);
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

    App.pageArea = ScrollArea({ styleName: "dark", align: "center top", gap: 14, padding: [12, 24, 12, 40] });

        VGroup({ width: "100%", height: "auto", align: "left top", gap: 2, padding: [4, 0], css: { maxWidth: COLUMN_MAX_WIDTH } });
            Label({ text: "This month", fontSize: 28, bold: 1, textColor: TEXT_COLOR });
            App.lblRange = Label({ text: "", fontSize: 15, textColor: SOFT_TEXT_COLOR });
        endGroup();

        App.sampleBox = HGroup({ width: "100%", height: "auto", align: "left center", gap: 12, padding: 12, color: SAMPLE_COLOR, round: 16, clipContent: 0, css: { maxWidth: COLUMN_MAX_WIDTH } });
            Label({ text: "These are sample habits. Nothing of them is saved.", fontSize: 15, textColor: White(0.75), width: 0, grow: 1, css: { minWidth: "0px" } });
            SmartButton({ styleName: "ozdenDark", tone: "orangeDark", labelText: "Throw away", onClick: App.dropSamples });
        endGroup();

        App.progressBox = VGroup({ width: "100%", height: "auto", align: "left top", gap: 10, padding: 14, color: CARD_COLOR, round: 16, css: { maxWidth: COLUMN_MAX_WIDTH } });
            HGroup({ width: "100%", height: "auto", align: "left center", gap: 8 });
                App.lblProgress= Label({ text: "", fontSize: 15, textColor: SOFT_TEXT_COLOR, width: 0, grow: 1, css: { minWidth: "0px" } });
                App.lblProgressPercent = Label({ text: "", fontSize: 18, bold: 1, textColor: PROGRESS_COLOR });
            endGroup();
            startBox({ width: "100%", height: PROGRESS_BAR_HEIGHT, color: OPEN_DAY_COLOR, round: PROGRESS_BAR_HEIGHT / 2 });
                App.progressBar = Box(0, 0, "0%", "100%", { color: PROGRESS_COLOR, round: PROGRESS_BAR_HEIGHT / 2 });
                App.progressBar.setMotion("width 0.3s");
            endBox();
        endGroup();

        App.list = VGroup({ width: "100%", height: "auto", align: "left top", gap: 12, clipContent: 0, css: { maxWidth: COLUMN_MAX_WIDTH } });
        endGroup();

        App.emptyBox = VGroup({ width: "100%", height: "auto", align: "center top", gap: 12, padding: [0, 12], clipContent: 0, css: { maxWidth: COLUMN_MAX_WIDTH } });
            Label({ text: "No habits yet. Add the first one, or look around with samples.", fontSize: 16, textColor: SOFT_TEXT_COLOR, width: "100%", textAlign: "center" });
            SmartButton({ styleName: "ozdenDark", labelText: "Show sample habits", onClick: App.showSamples });
        endGroup();

        SmartButton({ styleName: "ozdenDark", tone: "cyanDark", labelText: "Add a habit", onClick: App.openAddDialog });

    endGroup();

    App.showThisMonth();

};

// A new day: the marks of today move on, and on the 1st a new month begins.
const loop = function () {
    if (CalendarWeek.todayKey() !== App.todayKey) App.showThisMonth();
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
