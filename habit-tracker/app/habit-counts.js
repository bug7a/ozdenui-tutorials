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

    // The longest run of days in a row the habit ever had (the streak of today too).
    longestStreak: function (habit) {
        const doneDays = [...new Set(habit.days)].sort();
        let longest = 0;
        let run = 0;
        let previousDay = "";
        doneDays.forEach(function (day) {
            run = (previousDay && CalendarWeek.shiftDay(previousDay, 1) === day) ? run + 1 : 1;
            longest = Math.max(longest, run);
            previousDay = day;
        });
        return longest;
    },

    // How much of the week is done, out of the days that came: the days before today always count,
    // today only when it is done (as the streak: the day is not over), the days to come never.
    // -> { doneCount, totalCount }
    week: function (habits, days, todayKey) {
        const pastKeys = days.map(function (day) { return day.key; }).filter(function (key) { return key < todayKey; });
        let doneCount = 0;
        let totalCount = 0;
        habits.forEach(function (habit) {
            const pastDoneCount = habit.days.filter(function (day) { return pastKeys.includes(day); }).length;
            const todayCount = habit.days.includes(todayKey) ? 1 : 0;
            doneCount += pastDoneCount + todayCount;
            totalCount += pastKeys.length + todayCount;
        });
        return { doneCount: doneCount, totalCount: totalCount };
    },

};
