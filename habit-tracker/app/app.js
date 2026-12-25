"use strict";

// One screen: this week, the habits under each other, a tap marks a day.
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
const TEST_COLOR = "#1B2330";
const WEEK_COLOR = "#A9C7BC";
// The colors of the habits: soft on the dark cards, a dark text reads on each of them.
const HABIT_COLORS = ["#7FB8A4", "#8FA8D6", "#C9A66B", "#C88E9E", "#9F95CF", "#7DB5C6", "#B9B97A", "#D49A7E"];

const COLUMN_MAX_WIDTH = "480px";
const NAME_MAX_LENGTH = 60;
const DAY_HEIGHT = 64; // WHY: the width of a mark is what the phone leaves for 7 of them (41 px at 360, 45 at 390): the height makes it a thumb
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
            @media (hover: hover) { .ss-pressable:hover { filter: brightness(1.12); } }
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

                card.streakBox = VGroup({ hug: 1, align: "right center", gap: 0, round: 8 });
                    card.lblStreak = Label({ text: "", fontSize: STREAK_FONT_SIZE, bold: 1, height: STREAK_FONT_SIZE + 6, lineHeight: (STREAK_FONT_SIZE + 6) + "px" });
                    card.lblStreakUnit = Label({ text: "", fontSize: 12, height: 16, textColor: SOFT_TEXT_COLOR });
                endGroup();
                App.makePressable(card.streakBox, "The month of " + habit.name, function () { MonthView.open(card.habitId, card.habitColor); });
            endGroup();
            App.showStreak(card);

            card.dayRow = HGroup({ width: "100%", height: DAY_HEIGHT, gap: DAY_GAP, clipContent: 0 });
                card.dayCells = App.days.map(function (day) { return App.createDayCell(card, day); });
            endGroup();

            card.yesterdayRow = HGroup({ width: "100%", height: "auto", align: "left center", gap: 10, padding: [4, 0, 0, 4], clipContent: 0 });
                card.lblYesterday = Label({ text: "", fontSize: 14, width: 0, grow: 1, textColor: SOFT_TEXT_COLOR, css: { minWidth: "0px" } });
                card.btnYesterday = SmartButton({ styleName: "ozdenDark", labelText: "I did it", onClick: function () { App.toggleYesterday(card); } });
            endGroup();
            App.showYesterday(card);

        endGroup();
        return card;
    },

    createDayCell: function (card, day) {
        const cell = VGroup({ width: 0, grow: 1, height: DAY_HEIGHT, align: "center center", gap: 2, round: 14, border: 2 });
        cell.day = day;
            cell.lblWeekday = Label({ text: day.weekdayName, fontSize: 12, width: "100%", textAlign: "center" });
            cell.lblNumber = Label({ text: String(day.dayNumber), fontSize: 17, bold: 1, width: "100%", textAlign: "center" });
        endGroup();
        App.makePressable(cell, day.weekdayName + " " + day.dayNumber, function () { App.toggleDay(card, cell); });
        App.paintDayCell(card, cell);
        return cell;
    },

    paintDayCell: function (card, cell) {
        const isDone = HabitStore.isDone(card.habitId, cell.day.key);
        const isToday = cell.day.key === App.todayKey;
        const isFuture = cell.day.key > App.todayKey;
        const isLocked = App.isDayLocked(card, cell);
        cell.color = isDone ? card.habitColor : OPEN_DAY_COLOR;
        cell.borderColor = isToday ? card.habitColor : "transparent";
        cell.lblWeekday.textColor = isDone ? Alpha(DONE_TEXT_COLOR, 0.7) : SOFT_TEXT_COLOR;
        cell.lblNumber.textColor = isDone ? DONE_TEXT_COLOR : TEXT_COLOR;
        cell.opacity = isFuture ? 0.35 : 1;
        cell.clickable = isLocked ? 0 : 1;
        cell.cursor = isLocked ? "default" : "pointer";
        cell.tabIndex = isLocked ? -1 : 0;
        cell.elem.setAttribute("aria-pressed", isDone ? "true" : "false");
        cell.elem.setAttribute("aria-disabled", isLocked ? "true" : "false");
    },

    // A day to come can not be marked. WHY not locked when it is marked: after a flight west, a mark made on the
    // other side of the world can stand on a day that has not come here yet, and a mistake must be taken back.
    isDayLocked: function (card, cell) {
        return cell.day.key > App.todayKey && !HabitStore.isDone(card.habitId, cell.day.key);
    },

    toggleDay: function (card, cell) {
        if (App.isDayLocked(card, cell)) return;
        HabitStore.toggleDay(card.habitId, cell.day.key);
        App.paintDayCell(card, cell);
        App.popMark(cell);
        App.showStreak(card);
        App.showYesterday(card);
        App.showWeekProgress();
    },

    // *** YESTERDAY, WHEN IT IS NOT IN THE WEEK: on a Monday, Sunday is in the week before, so it has no mark on the
    //     screen. A habit whose streak hangs on it (Saturday done, Sunday not) gets a line to mark it, and to take
    //     that mark back while the day lasts. The streak counts the day as any other.

    yesterdayKey: function () {
        return CalendarWeek.shiftDay(App.todayKey, -1);
    },

    isYesterdayInWeek: function () {
        const yesterdayKey = App.yesterdayKey();
        return App.days.some(function (day) { return day.key === yesterdayKey; });
    },

    showYesterday: function (card) {
        const yesterdayKey = App.yesterdayKey();
        const isDone = HabitStore.isDone(card.habitId, yesterdayKey);
        const isDayBeforeDone = HabitStore.isDone(card.habitId, CalendarWeek.shiftDay(yesterdayKey, -1));
        const isAsked = !isDone && isDayBeforeDone;
        const isMarkedHere = isDone && card.isYesterdayMarkedHere === 1;
        card.yesterdayRow.visible = !App.isYesterdayInWeek() && (isAsked || isMarkedHere) ? 1 : 0;
        card.lblYesterday.text = isDone ? "Sunday is marked." : "Sunday is not marked.";
        card.btnYesterday.setLabelText(isDone ? "Take back" : "I did it");
    },

    toggleYesterday: function (card) {
        const isDoneNow = HabitStore.toggleDay(card.habitId, App.yesterdayKey());
        card.isYesterdayMarkedHere = isDoneNow ? 1 : 0;
        App.showStreak(card);
        App.showYesterday(card);
        App.showWeekProgress();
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

    // WHY the dialog keeps the id, not the card: a new day makes the cards again while the dialog may stay open
    //     (it did over midnight: the name was saved, but the old card was changed and the new one kept the old name)
    openEditDialog: function (card) {
        const habitId = card.habitId;
        Dialog({
            styleName: "ozdenDark",
            titleText: "Edit habit",
            fields: [{ key: "name", titleText: "NAME", value: HabitStore.find(habitId).name, required: 1, maxLength: NAME_MAX_LENGTH, validate: App.checkName }],
            buttons: [
                { key: "remove", text: "Remove", type: "danger", align: "left", ask: "Tap again: the habit and its days go.", onClick: function () { App.removeHabit(habitId); } },
                { key: "cancel", text: "Cancel", type: "secondary" },
                { key: "save", text: "Save", type: "primary", onClick: function (dialog) { App.renameHabit(habitId, dialog.getValues().name.trim()); } },
            ],
        });
    },

    cardOf: function (habitId) {
        return App.cards.find(function (card) { return card.habitId === habitId; });
    },

    renameHabit: function (habitId, name) {
        HabitStore.rename(habitId, name);
        const card = App.cardOf(habitId);
        card.lblName.plainText = name;
        card.nameRow.elem.setAttribute("aria-label", "Edit " + name);
        card.streakBox.elem.setAttribute("aria-label", "The month of " + name);
    },

    removeHabit: function (habitId) {
        HabitStore.remove(habitId);
        const card = App.cardOf(habitId);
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

    // Seen only when the phone did not save: once, until it saves again.
    showSaveError: function () {
        if (App.isSaveErrorShown) return;
        App.isSaveErrorShown = 1;
        Dialog.alert({
            styleName: "ozdenDark",
            titleText: "Not saved",
            messageText: "This phone did not let the app save. The last change is on the screen, but it will be gone when the app opens again. The storage of the phone may be full.",
            buttonText: "OK",
        }).then(function () { App.isSaveErrorShown = 0; });
    },

    // *** A TEST DAY (?now= in the address, AppClock): a band says so, with the clock of the test day.

    createTestBand: function () {
        App.testBox = VGroup({ width: "100%", height: "auto", align: "left top", gap: 10, padding: 12, color: TEST_COLOR, round: 16, clipContent: 0, css: { maxWidth: COLUMN_MAX_WIDTH } });
            App.lblTestTime = Label({ text: "", fontSize: 15, bold: 1, width: "100%", textColor: TEXT_COLOR });
            Label({ text: App.testBandText(), fontSize: 14, width: "100%", textColor: White(0.7) });
            HGroup({ width: "100%", height: "auto", align: "left center", gap: 10, wrap: 1, clipContent: 0 });
                if (AppClock.isTest) SmartButton({ styleName: "ozdenDark", labelText: "Start over", onClick: App.startTestOver });
                SmartButton({ styleName: "ozdenDark", labelText: "Back to the real day", onClick: function () { window.location.href = AppClock.realAddress(); } });
            endGroup();
        endGroup();
        App.showTestTime();
    },

    testBandText: function () {
        if (AppClock.isTestTextWrong) return "The test day in the address can not be read: use ?now=2027-01-04T08:00. This is the real day.";
        return "A test day: its clock runs on from the time in the address. Marks go to a test copy; your real days are not touched.";
    },

    showTestTime: function () {
        if (!App.lblTestTime) return;
        if (!AppClock.isTest) {
            App.lblTestTime.plainText = "Not a test day: “" + AppClock.testText + "”";
            return;
        }
        const now = AppClock.now();
        const dayText = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
        const timeText = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        App.lblTestTime.text = "Test day · " + dayText + ", " + timeText;
    },

    // The test copy is made again from the real days, as they are now.
    startTestOver: function () {
        HabitStore.copyRealDaysToTest();
        HabitStore.load();
        App.showThisWeek();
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
    HabitStore.onSaveError = App.showSaveError;
    HabitStore.load();

    App.pageArea = ScrollArea({ styleName: "dark", align: "center top", gap: 14, padding: [12, 24, 12, 40] });

        if (AppClock.isTest || AppClock.isTestTextWrong) App.createTestBand();

        VGroup({ width: "100%", height: "auto", align: "left top", gap: 2, padding: [4, 0], css: { maxWidth: COLUMN_MAX_WIDTH } });
            Label({ text: "This week", fontSize: 28, bold: 1, textColor: TEXT_COLOR });
            App.lblRange = Label({ text: "", fontSize: 15, textColor: SOFT_TEXT_COLOR });
        endGroup();

        App.sampleBox = HGroup({ width: "100%", height: "auto", align: "left center", gap: 12, padding: 12, color: SAMPLE_COLOR, round: 16, clipContent: 0, css: { maxWidth: COLUMN_MAX_WIDTH } });
            Label({ text: "These are sample habits. Nothing of them is saved.", fontSize: 15, textColor: White(0.75), width: 0, grow: 1, css: { minWidth: "0px" } });
            SmartButton({ styleName: "ozdenDark", tone: "orangeDark", labelText: "Throw away", onClick: App.dropSamples });
        endGroup();

        App.weekBox = VGroup({ width: "100%", height: "auto", align: "left top", gap: 10, padding: 14, color: CARD_COLOR, round: 16, css: { maxWidth: COLUMN_MAX_WIDTH } });
            HGroup({ width: "100%", height: "auto", align: "left center", gap: 8 });
                App.lblWeek = Label({ text: "", fontSize: 15, textColor: SOFT_TEXT_COLOR, width: 0, grow: 1, css: { minWidth: "0px" } });
                App.lblWeekPercent = Label({ text: "", fontSize: 18, bold: 1, textColor: WEEK_COLOR });
            endGroup();
            startBox({ width: "100%", height: PROGRESS_BAR_HEIGHT, color: OPEN_DAY_COLOR, round: PROGRESS_BAR_HEIGHT / 2 });
                App.weekBar = Box(0, 0, "0%", "100%", { color: WEEK_COLOR, round: PROGRESS_BAR_HEIGHT / 2 });
                App.weekBar.setMotion("width 0.3s");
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

    App.showThisWeek();

};

// A new day: the marks of today move on, and on Monday a new week begins.
const loop = function () {
    App.showTestTime();
    if (CalendarWeek.todayKey() === App.todayKey) return;
    App.showThisWeek();
    MonthView.showNewDay();
};

// For node _basic/tools/check.js: the screen with habits and marked days, the edit dialog, the samples, a month.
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
    month: function () {
        App.showSamples();
        App.cards[0].streakBox.elem.click();
    },
};
