"use strict";

// What is counted from the saved days. Nothing here is saved: it is counted again every time it is shown.

const HabitCounts = {

    // The days in a row up to today. Today not done yet does not end it (the day is not over),
    // so the count starts from yesterday then; any other day without a mark ends it.
    streak: function (habit, todayKey) {
        const doneDays = new Set(habit.days);
        let day = doneDays.has(todayKey) ? todayKey : CalendarWeek.shiftDay(todayKey, -1);
        let count = 0;
        while (doneDays.has(day)) {
            count++;
            day = CalendarWeek.shiftDay(day, -1);
        }
        return count;
    },

    // How much of the week is done: the marks in its 7 days, out of 7 for every habit.
    // -> { doneCount, totalCount }
    week: function (habits, days) {
        const weekKeys = days.map(function (day) { return day.key; });
        let doneCount = 0;
        habits.forEach(function (habit) {
            doneCount += habit.days.filter(function (day) { return weekKeys.includes(day); }).length;
        });
        return { doneCount: doneCount, totalCount: habits.length * days.length };
    },

};
