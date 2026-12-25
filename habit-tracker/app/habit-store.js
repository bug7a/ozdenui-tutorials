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
    // A test day (AppClock.isTest) works on a copy of the real data, under its own key, in the same form:
    // the real days are only read, once, to make the copy.
    TEST_STORAGE_KEY: "small-steps-test-copy",
    habits: [],
    // 1 while sample habits are shown: they live only in memory, so nothing of them is ever saved.
    isSample: 0,

    storageKey: function () {
        return AppClock.isTest ? HabitStore.TEST_STORAGE_KEY : HabitStore.STORAGE_KEY;
    },

    load: function () {
        if (AppClock.isTest && !basic.storage.has(HabitStore.TEST_STORAGE_KEY)) HabitStore.copyRealDaysToTest();
        const saved = basic.storage.loadOr(HabitStore.storageKey(), { habits: [] });
        HabitStore.habits = Array.isArray(saved.habits) ? saved.habits : [];
        HabitStore.isSample = 0;
    },

    // Called when the phone refuses to save (its storage full, site data blocked): the screen must say so,
    // else a mark looks kept and is gone at the next open.
    onSaveError: null,

    save: function () {
        if (HabitStore.isSample) return;
        const isSaved = basic.storage.save(HabitStore.storageKey(), { habits: HabitStore.habits });
        if (!isSaved && typeof HabitStore.onSaveError === "function") HabitStore.onSaveError();
    },

    // The test copy starts again as the real days are now.
    copyRealDaysToTest: function () {
        const real = basic.storage.loadOr(HabitStore.STORAGE_KEY, { habits: [] });
        basic.storage.save(HabitStore.TEST_STORAGE_KEY, real);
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
