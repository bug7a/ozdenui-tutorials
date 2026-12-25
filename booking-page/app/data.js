"use strict";

// Sample data of the shop. Change these when the real services and hours are known.

const Shop = {
    name: "Fern & Fade",
    currency: "₺",

    services: [
        { key: "haircut", text: "Haircut", minutes: 30, price: 400 },
        { key: "beard", text: "Beard trim", minutes: 20, price: 250 },
        { key: "haircut-beard", text: "Haircut and beard", minutes: 50, price: 600 },
        { key: "shave", text: "Hot towel shave", minutes: 30, price: 350 },
        { key: "kids", text: "Kids' haircut (under 12)", minutes: 20, price: 300 },
    ],

    // Monday to Saturday, 09:00 - 19:00. Sunday (0) is closed.
    openHour: 9,
    closeHour: 19,
    closedWeekDays: [0],
    slotMinutes: 30,
    daysAhead: 14,
    // A time that starts sooner than this from now can not be booked today.
    minimumNoticeMinutes: 30,
};

// WHY: with no server yet, some times are shown as taken. The same day and time is always taken, so the list
//      does not change when the customer goes back and forth.
Shop.isSampleSlotTaken = function (date, minuteOfDay) {
    const seed = date.getFullYear() * 400 + date.getMonth() * 31 + date.getDate() + minuteOfDay * 7;
    return (seed * 2654435761) % 100 < 30;
};
