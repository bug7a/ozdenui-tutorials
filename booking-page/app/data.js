"use strict";

// The data of the shop, as written on the board on the wall (board.jpg).

const Shop = {
    name: "Fern & Fade",
    kindText: "BARBER SHOP",
    address: "12 Garden Street",
    phone: "555 0148", // WHY a space that does not break: the number stays on one line
    currency: "$",

    services: [
        { key: "haircut", text: "Haircut", note: "30 minutes", minutes: 30, price: 28 },
        { key: "haircut-beard", text: "Haircut & beard", note: "45 minutes, with a hot towel", minutes: 45, price: 42 },
        { key: "beard", text: "Beard trim", note: "15 minutes", minutes: 15, price: 16 },
        { key: "kids", text: "Kids' cut", note: "30 minutes, up to 12 years", minutes: 30, price: 20 },
    ],

    hoursText: "Tuesday to Saturday, 9 to 6",
    hoursNoteText: "Lunch from 1 to 2. Closed on Sunday and Monday.",
    openHour: 9,
    closeHour: 18,
    lunchStartHour: 13,
    lunchEndHour: 14,
    closedWeekDays: [0, 1], // Sunday, Monday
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
