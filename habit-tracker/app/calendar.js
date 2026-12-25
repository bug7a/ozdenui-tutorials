"use strict";

// Days are local dates written as YYYY-MM-DD; the weeks start on Monday.

const WEEKDAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const CalendarWeek = {

    dayKey: function (date) {
        const month = basic.twoDigitFormat(date.getMonth() + 1);
        const day = basic.twoDigitFormat(date.getDate());
        return date.getFullYear() + "-" + month + "-" + day;
    },

    todayKey: function () {
        return CalendarWeek.dayKey(new Date());
    },

    // USAGE: CalendarWeek.shiftDay("2026-12-01", -1) -> "2026-11-30"
    shiftDay: function (key, dayCount) {
        const parts = key.split("-").map(Number);
        return CalendarWeek.dayKey(new Date(parts[0], parts[1] - 1, parts[2] + dayCount));
    },

    // The 7 days of the week of today, Monday first: [{ key, weekdayName, dayNumber, date }]
    daysOfThisWeek: function () {
        const today = new Date();
        const daysSinceMonday = (today.getDay() + 6) % 7;
        const days = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysSinceMonday + i);
            days.push({ key: CalendarWeek.dayKey(date), weekdayName: WEEKDAY_NAMES[i], dayNumber: date.getDate(), date: date });
        }
        return days;
    },

    // Every day of the month of today, the 1st first: [{ key, weekdayName, dayNumber, date }]
    daysOfThisMonth: function () {
        const today = new Date();
        const dayCount = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
        const days = [];
        for (let dayNumber = 1; dayNumber <= dayCount; dayNumber++) {
            const date = new Date(today.getFullYear(), today.getMonth(), dayNumber);
            days.push({ key: CalendarWeek.dayKey(date), weekdayName: WEEKDAY_NAMES[(date.getDay() + 6) % 7], dayNumber: dayNumber, date: date });
        }
        return days;
    },

    // "December 2026"
    monthText: function (date) {
        return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    },

    // "21 – 27 December", or "29 December – 4 January" across two months
    rangeText: function (days) {
        const first = days[0].date;
        const last = days[6].date;
        const monthOf = function (date) { return date.toLocaleDateString("en-GB", { month: "long" }); };
        if (first.getMonth() === last.getMonth()) {
            return first.getDate() + " – " + last.getDate() + " " + monthOf(last);
        }
        return first.getDate() + " " + monthOf(first) + " – " + last.getDate() + " " + monthOf(last);
    },

};
