"use strict";

// The month of one habit, to look back on: it opens from the streak of its card.
// The calendar has the look of the month try (commit 4c8fcb9); here it only shows, a tap marks nothing.
// A month at a time back to the month of the first mark, and forward again up to this month.

const MONTH_DAY_HEIGHT = 46;

const MonthView = {

    open: function (habitId, habitColor) {
        const view = { habitId: habitId, habitColor: habitColor, todayKey: CalendarWeek.todayKey(), rows: [] };
        const today = AppClock.now();
        view.year = today.getFullYear();
        view.monthIndex = today.getMonth();
        view.firstMonth = MonthView.firstMonthOf(HabitStore.find(habitId), today);

        Dialog({
            styleName: "ozdenDark",
            titleText: HabitStore.find(habitId).name,
            content: function () { MonthView.createContent(view); },
            buttons: [{ key: "close", text: "Close", type: "secondary" }],
            onClose: function () { MonthView.openView = null; },
        });
        MonthView.showMonth(view);
        MonthView.openView = view;
        return view;
    },

    openView: null,

    // A new day began while the month is open: today moves on, and the month shown stays.
    showNewDay: function () {
        const view = MonthView.openView;
        if (!view) return;
        view.todayKey = CalendarWeek.todayKey();
        MonthView.showMonth(view);
    },

    // The month of the first mark: { year, monthIndex } (this month when there is no mark).
    firstMonthOf: function (habit, today) {
        const firstDay = habit.days.slice().sort()[0];
        if (!firstDay) return { year: today.getFullYear(), monthIndex: today.getMonth() };
        const parts = firstDay.split("-").map(Number);
        return { year: parts[0], monthIndex: parts[1] - 1 };
    },

    monthNumber: function (year, monthIndex) {
        return year * 12 + monthIndex;
    },

    createContent: function (view) {
        VGroup({ width: "100%", height: "auto", align: "left top", gap: 14, clipContent: 0 });

            HGroup({ width: "100%", height: "auto", align: "left center", gap: 8, clipContent: 0 });
                view.btnPrevious = SmartButton({ styleName: "ozdenDark", labelText: "‹", ariaLabel: "Previous month", onClick: function () { MonthView.moveMonth(view, -1); } });
                view.lblMonth = Label({ text: "", fontSize: 17, bold: 1, width: 0, grow: 1, textAlign: "center", textColor: TEXT_COLOR });
                view.btnNext = SmartButton({ styleName: "ozdenDark", labelText: "›", ariaLabel: "Next month", onClick: function () { MonthView.moveMonth(view, 1); } });
            endGroup();

            view.grid = VGroup({ width: "100%", height: "auto", align: "left top", gap: DAY_GAP, clipContent: 0 });
                HGroup({ width: "100%", height: "auto", gap: DAY_GAP });
                    WEEKDAY_NAMES.forEach(function (name) {
                        Label({ text: name, fontSize: 11, width: 0, grow: 1, textAlign: "center", textColor: FAINT_TEXT_COLOR });
                    });
                endGroup();
            endGroup();

            HGroup({ width: "100%", height: "auto", align: "left center", gap: 10 });
                const longest = HabitCounts.longestStreak(HabitStore.find(view.habitId));
                view.lblLongest = Label({ text: String(longest), fontSize: STREAK_FONT_SIZE, bold: 1, height: STREAK_FONT_SIZE + 6, lineHeight: (STREAK_FONT_SIZE + 6) + "px", textColor: longest > 0 ? view.habitColor : FAINT_TEXT_COLOR });
                Label({ text: (longest === 1 ? "day" : "days") + " in a row: the longest streak ever", fontSize: 14, width: 0, grow: 1, textColor: SOFT_TEXT_COLOR, css: { minWidth: "0px" } });
            endGroup();

        endGroup();
    },

    moveMonth: function (view, monthCount) {
        const date = new Date(view.year, view.monthIndex + monthCount, 1);
        view.year = date.getFullYear();
        view.monthIndex = date.getMonth();
        MonthView.showMonth(view);
    },

    showMonth: function (view) {
        const shown = MonthView.monthNumber(view.year, view.monthIndex);
        const today = AppClock.now();
        view.lblMonth.text = CalendarWeek.monthText(view.year, view.monthIndex);
        view.btnPrevious.setEnabled(shown > MonthView.monthNumber(view.firstMonth.year, view.firstMonth.monthIndex) ? 1 : 0);
        view.btnNext.setEnabled(shown < MonthView.monthNumber(today.getFullYear(), today.getMonth()) ? 1 : 0);

        view.rows.forEach(function (row) { row.remove(); });
        createIn(view.grid, function () {
            view.rows = MonthView.weeksOf(CalendarWeek.daysOfMonth(view.year, view.monthIndex)).map(function (week) {
                return MonthView.createWeekRow(view, week);
            });
        });
    },

    // The month in rows of a week, Monday first; null where the row has no day of the month.
    weeksOf: function (days) {
        const leadingCount = WEEKDAY_NAMES.indexOf(days[0].weekdayName);
        const slots = new Array(leadingCount).fill(null).concat(days);
        while (slots.length % 7 !== 0) slots.push(null);
        const weeks = [];
        for (let i = 0; i < slots.length; i += 7) weeks.push(slots.slice(i, i + 7));
        return weeks;
    },

    createWeekRow: function (view, week) {
        const row = HGroup({ width: "100%", height: MONTH_DAY_HEIGHT, gap: DAY_GAP, clipContent: 0 });
            week.forEach(function (day) {
                if (!day) return Box({ width: 0, grow: 1, height: MONTH_DAY_HEIGHT, color: "transparent" });
                MonthView.createDay(view, day);
            });
        endGroup();
        return row;
    },

    createDay: function (view, day) {
        const isDone = HabitStore.isDone(view.habitId, day.key);
        const isToday = day.key === view.todayKey;
        const isFuture = day.key > view.todayKey;
        VGroup({
            width: 0, grow: 1, height: MONTH_DAY_HEIGHT, align: "center center", gap: 0, round: 12, border: 2,
            color: isDone ? view.habitColor : OPEN_DAY_COLOR,
            borderColor: isToday ? view.habitColor : "transparent",
            opacity: isFuture ? 0.35 : 1,
            aria: { label: day.weekdayName + " " + day.dayNumber + (isDone ? ", done" : "") },
        });
            Label({ text: String(day.dayNumber), fontSize: 16, bold: 1, width: "100%", textAlign: "center", textColor: isDone ? DONE_TEXT_COLOR : TEXT_COLOR });
        endGroup();
    },

};
