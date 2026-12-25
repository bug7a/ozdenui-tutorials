"use strict";

// Sample habits to look around an empty app. Their days are counted back from today,
// so every kind of streak shows: a long one, one that waits for today, one cut by yesterday, none.

const SampleHabits = {

    // days ago: 0 is today
    LIST: [
        { name: "Read 10 pages", daysAgo: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
        { name: "Walk 30 minutes", daysAgo: [1, 2, 3, 4, 6, 7] },
        { name: "No phone in bed", daysAgo: [0, 2, 3, 5] },
        { name: "Drink 2 litres of water", daysAgo: [3, 4, 5, 6, 7, 8] },
    ],

    make: function (todayKey) {
        return SampleHabits.LIST.map(function (sample, i) {
            const days = sample.daysAgo.map(function (daysAgo) { return CalendarWeek.shiftDay(todayKey, -daysAgo); });
            return { id: "sample" + i, name: sample.name, days: days.sort() };
        });
    },

};
