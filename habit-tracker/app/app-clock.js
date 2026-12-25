"use strict";

// The one clock of the app: every "now" and "today" comes from here.
// A test day in the address, ?now=2027-01-04T08:00 (the local time of the phone, seconds may follow), sets the clock
// to that moment, and from there it runs on as a real clock: midnight comes while the app stays open.
// On a test day HabitStore works on a test copy, so nothing done there touches the real days.

const AppClock = {

    TEST_PATTERN: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/,

    isTest: 0,
    testText: "", // what the address asked for
    isTestTextWrong: 0, // 1: ?now was there, but it is not a time the clock can take
    testStart: 0, // ms: the moment of the test day
    openedAt: 0, // ms: the real moment the page was opened

    readAddress: function () {
        const text = new URLSearchParams(window.location.search).get("now");
        if (text === null) return;
        AppClock.testText = text;
        const moment = AppClock.TEST_PATTERN.test(text) ? new Date(text) : null;
        if (!moment || isNaN(moment.getTime())) {
            AppClock.isTestTextWrong = 1;
            return;
        }
        AppClock.isTest = 1;
        AppClock.testStart = moment.getTime();
        AppClock.openedAt = Date.now();
    },

    now: function () {
        if (!AppClock.isTest) return new Date();
        return new Date(AppClock.testStart + (Date.now() - AppClock.openedAt));
    },

    // The address of the real app: the same page without ?now
    realAddress: function () {
        const url = new URL(window.location.href);
        url.searchParams.delete("now");
        return url.toString();
    },

};

AppClock.readAddress();
