"use strict";

// What the app saves, and nothing more: the habits, and for each one the days it was done.
// Everything the screen shows (a week, a count, today) is worked out from these days and never saved.
//
// Saved in localStorage under HabitStore.STORAGE_KEY:
// {
//     "habits": [
//         { "id": "k3x9a1", "name": "Read 10 pages", "days": ["2026-12-21", "2026-12-23"] }
//     ]
// }
// - The order of the list is the order on the screen.
// - id: the identity of a habit, so a rename keeps its days.
// - days: local calendar days (YYYY-MM-DD), each one at most once, oldest first.

const HabitStore = {

    STORAGE_KEY: "small-steps",
    habits: [],
    // 1 while sample habits are shown: they live only in memory, so nothing of them is ever saved.
    isSample: 0,

    load: function () {
        const saved = basic.storage.loadOr(HabitStore.STORAGE_KEY, { habits: [] });
        HabitStore.habits = Array.isArray(saved.habits) ? saved.habits : [];
        HabitStore.isSample = 0;
    },

    save: function () {
        if (HabitStore.isSample) return;
        basic.storage.save(HabitStore.STORAGE_KEY, { habits: HabitStore.habits });
    },

    // Only for an empty app: the saved list is empty, so dropping the samples gives it back as it was.
    showSamples: function (habits) {
        HabitStore.habits = habits;
        HabitStore.isSample = 1;
    },

    dropSamples: function () {
        HabitStore.habits = [];
        HabitStore.isSample = 0;
    },

    find: function (id) {
        return HabitStore.habits.find(function (habit) { return habit.id === id; });
    },

    add: function (name) {
        const habit = { id: HabitStore.makeId(), name: name, days: [] };
        HabitStore.habits.push(habit);
        HabitStore.save();
        return habit;
    },

    rename: function (id, name) {
        HabitStore.find(id).name = name;
        HabitStore.save();
    },

    remove: function (id) {
        HabitStore.habits = HabitStore.habits.filter(function (habit) { return habit.id !== id; });
        HabitStore.save();
    },

    isDone: function (id, day) {
        return HabitStore.find(id).days.includes(day);
    },

    // USAGE: HabitStore.toggleDay(habit.id, "2026-12-25") -> true when the day is marked now
    toggleDay: function (id, day) {
        const habit = HabitStore.find(id);
        const isDone = habit.days.includes(day);
        if (isDone) {
            habit.days = habit.days.filter(function (doneDay) { return doneDay !== day; });
        } else {
            habit.days.push(day);
            habit.days.sort();
        }
        HabitStore.save();
        return !isDone;
    },

    makeId: function () {
        let id = "";
        do {
            id = Math.random().toString(36).slice(2, 8);
        } while (HabitStore.find(id));
        return id;
    },

};
