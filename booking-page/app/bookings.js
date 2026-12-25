"use strict";

// The bookings of the shop: the sample ones of the next days, and the one the customer makes on this page.
// A booking: { dayKey: "2026-12-29", start: 600 (minutes of the day: 10:00), minutes: 30, serviceKey: "haircut" }

const Bookings = {
    byDay: {}, // dayKey -> [booking, ...]
    // The booking this customer made on this page. WHY: when the customer goes back to change it, its own time must
    //     still be offered (it is not "the next customer").
    ownBooking: null,
};

const SATURDAY = 6;

// The same numbers for the same seed: the sample bookings of a day stay the same at every visit.
Bookings.makeRandom = function (seed) {
    let state = seed >>> 0;
    return function () {
        state = (state + 0x6D2B79F5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

Bookings.overlaps = function (startA, minutesA, startB, minutesB) {
    return startA < startB + minutesB && startB < startA + minutesA;
};

// The whole service is inside the opening hours: after opening, before closing, and not into the lunch break.
Bookings.fitsInOpenHours = function (start, minutes) {
    const lunchStart = Shop.lunchStartHour * 60;
    const lunchMinutes = (Shop.lunchEndHour - Shop.lunchStartHour) * 60;
    if (start < Shop.openHour * 60) return false;
    if (start + minutes > Shop.closeHour * 60) return false;
    return !Bookings.overlaps(start, minutes, lunchStart, lunchMinutes);
};

Bookings.forDay = function (dayKey) {
    return Bookings.byDay[dayKey] || [];
};

// The whole service fits: in the opening hours, and it ends before the next customer starts.
Bookings.isStartFree = function (dayKey, start, minutes) {
    if (!Bookings.fitsInOpenHours(start, minutes)) return false;
    return !Bookings.forDay(dayKey).some(function (booking) {
        if (booking === Bookings.ownBooking) return false;
        return Bookings.overlaps(start, minutes, booking.start, booking.minutes);
    });
};

Bookings.add = function (booking) {
    if (!Bookings.byDay[booking.dayKey]) Bookings.byDay[booking.dayKey] = [];
    Bookings.byDay[booking.dayKey].push(booking);
};

Bookings.remove = function (booking) {
    const list = Bookings.forDay(booking.dayKey);
    const index = list.indexOf(booking);
    if (index !== -1) list.splice(index, 1);
};

// The booking of this customer: a second Book (after Back) changes it, it does not make one more.
Bookings.saveOwnBooking = function (booking) {
    if (Bookings.ownBooking) Bookings.remove(Bookings.ownBooking);
    Bookings.add(booking);
    Bookings.ownBooking = booking;
};

// The customer starts a new booking: the one made before stays in the book as any other customer's.
Bookings.forgetOwnBooking = function () {
    Bookings.ownBooking = null;
};

// Sample customers for the open days: from opening to closing, at every quarter of an hour a customer may come with
// a service of their own; the service is booked only when it fits before lunch and before closing.
Bookings.makeSamples = function (dates, dayKeyOf) {
    dates.forEach(function (date) {
        const dayKey = dayKeyOf(date);
        const random = Bookings.makeRandom(Number(dayKey.replace(/-/g, "")));
        const busyChance = (date.getDay() === SATURDAY) ? Shop.sampleSaturdayBusyChance : Shop.sampleBusyChance;
        let minute = Shop.openHour * 60;

        while (minute < Shop.closeHour * 60) {
            const service = Shop.services[Math.floor(random() * Shop.services.length)];
            const comes = random() < busyChance;
            if (comes && Bookings.fitsInOpenHours(minute, service.minutes)) {
                Bookings.add({ dayKey: dayKey, start: minute, minutes: service.minutes, serviceKey: service.key });
                minute += service.minutes;
            } else {
                minute += Shop.slotMinutes;
            }
        }
    });
};
