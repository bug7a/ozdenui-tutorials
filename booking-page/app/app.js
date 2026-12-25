"use strict";

// The booking page of the shop: one question on every screen.
// service -> day -> time -> name -> phone -> done. The Back button and the back gesture of the phone go one screen back.

const App = {
    steps: ["service", "day", "time", "name", "phone", "done"],
    screens: {},
    booking: { serviceKey: "", dayKey: "", timeKey: "", name: "", phone: "" },
};

const MAX_BOARD_WIDTH = "520px";
const SIDE_WIDTH = 104;
const TIME_TILE_WIDTH = 96; // WHY 96: "11:45 am" fits, and three buttons stand in a row at 360 px
const FOCUS_DELAY = 50;

// *** DATES AND TIMES:

App.dayKeyOf = function (date) {
    return date.getFullYear() + "-" + basic.twoDigitFormat(date.getMonth() + 1) + "-" + basic.twoDigitFormat(date.getDate());
};

App.dateOf = function (dayKey) {
    const parts = dayKey.split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
};

App.timeText = function (minuteOfDay) {
    return basic.twoDigitFormat(Math.floor(minuteOfDay / 60)) + ":" + basic.twoDigitFormat(minuteOfDay % 60);
};

// 945 -> "3:45 pm", as the board writes the hours (the keys of the times stay "15:45")
App.clockText = function (minuteOfDay) {
    const hour = Math.floor(minuteOfDay / 60);
    const hourOnClock = (hour % 12 === 0) ? 12 : hour % 12;
    const halfOfDay = (hour < 12) ? "am" : "pm";
    return hourOnClock + ":" + basic.twoDigitFormat(minuteOfDay % 60) + " " + halfOfDay;
};

// "09:15" -> 555
App.minuteOf = function (timeText) {
    const parts = timeText.split(":");
    return Number(parts[0]) * 60 + Number(parts[1]);
};

App.longDayText = function (date) {
    return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
};

App.shortDayText = function (date) {
    return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};

// The time of now. WHY a function: a check view sets App.testNow to see the page at a quarter to six.
App.testNow = null;
App.now = function () {
    return App.testNow ? new Date(App.testNow.getTime()) : new Date();
};

App.getUpcomingDays = function () {
    const days = [];
    const today = App.now();
    for (let i = 0; i < Shop.daysAhead; i++) {
        days.push(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
    }
    return days;
};

App.isClosedDay = function (date) {
    return Shop.closedWeekDays.indexOf(date.getDay()) !== -1;
};

// The start times (minutes of the day) where the whole service fits on that day: a start every 15 minutes, and the
// service ends before the next customer, before lunch and before closing (Bookings.isStartFree).
App.getFreeTimes = function (date, serviceMinutes) {
    const dayKey = App.dayKeyOf(date);
    return App.getOpenStarts(date, serviceMinutes).filter(function (minute) {
        return Bookings.isStartFree(dayKey, minute, serviceMinutes);
    });
};

// The starts of the day that are not over yet and where the service fits in the hours, before any booking is
// counted. WHY: a part of the day with none of them is over (or too short), not fully booked.
App.getOpenStarts = function (date, serviceMinutes) {
    if (App.isClosedDay(date)) return [];

    const now = App.now();
    const isToday = App.dayKeyOf(date) === App.dayKeyOf(now);
    const earliest = now.getHours() * 60 + now.getMinutes() + Shop.minimumNoticeMinutes;

    const starts = [];
    for (let minute = Shop.openHour * 60; minute < Shop.closeHour * 60; minute += Shop.slotMinutes) {
        if (isToday && minute < earliest) continue;
        if (!Bookings.fitsInOpenHours(minute, serviceMinutes)) continue;
        starts.push(minute);
    }
    return starts;
};

App.isBeforeLunch = function (minute) {
    return minute < Shop.lunchStartHour * 60;
};

// *** THE BOOKING:

App.getService = function () {
    return Shop.services.find(function (service) { return service.key === App.booking.serviceKey; });
};

App.priceText = function (service) {
    return Shop.currency + service.price;
};

// What is chosen so far, in one line: "Haircut · Fri 25 Dec · 14:30"
App.chosenSoFarText = function () {
    const parts = [];
    const service = App.getService();
    if (service) parts.push(service.text);
    if (App.booking.dayKey) parts.push(App.shortDayText(App.dateOf(App.booking.dayKey)));
    if (App.booking.timeKey) parts.push(App.clockText(App.minuteOf(App.booking.timeKey)));
    return parts.join(" · ");
};

// The first screen whose answer is missing: a screen after it can not be shown yet.
App.firstMissingStep = function () {
    if (!App.getService()) return "service";
    if (!App.booking.dayKey) return "day";
    if (!App.booking.timeKey) return "time";
    if (App.booking.name.trim() === "") return "name";
    if (!App.phoneField.isValid()) return "phone";
    return "done";
};

App.canShowStep = function (step) {
    return App.steps.indexOf(step) <= App.steps.indexOf(App.firstMissingStep());
};

App.chooseService = function (serviceKey) {
    App.booking.serviceKey = serviceKey;
    App.goToStep("day");
};

App.chooseDay = function (dayKey) {
    if (dayKey !== App.booking.dayKey) App.booking.timeKey = "";
    App.booking.dayKey = dayKey;
    App.goToStep("time");
};

App.chooseTime = function (timeKey) {
    App.booking.timeKey = timeKey;
    App.goToStep("name");
};

App.confirmName = function () {
    const problem = App.nameProblem();
    App.showFieldError(App.lblNameError, problem);
    if (problem) {
        App.focusField(App.nameField);
        return;
    }
    App.booking.name = App.nameField.getValue().trim();
    if (!App.isChosenTimeStillFree()) return;
    App.goToStep("phone");
};

App.confirmBooking = function () {
    const problem = App.phoneProblem();
    App.showFieldError(App.lblPhoneError, problem);
    if (problem) {
        App.focusField(App.phoneField);
        return;
    }
    App.booking.phone = App.phoneField.getValue();
    if (!App.isChosenTimeStillFree()) return;
    Bookings.keepOwnBooking({
        id: Bookings.makeId(),
        dayKey: App.booking.dayKey,
        start: App.minuteOf(App.booking.timeKey),
        minutes: App.getService().minutes,
        serviceKey: App.booking.serviceKey,
        name: App.booking.name,
        phone: App.booking.phone,
    });
    App.goToStep("done");
};

// *** COMING BACK TO CANCEL

App.isBookingOver = function (booking) {
    const end = App.dateOf(booking.dayKey);
    end.setMinutes(booking.start + booking.minutes);
    return end <= App.now();
};

App.bookingText = function (booking) {
    const service = Shop.services.find(function (item) { return item.key === booking.serviceKey; });
    const serviceText = service ? service.text : "A service";
    return serviceText + " on " + App.longDayText(App.dateOf(booking.dayKey)) + " at " + App.clockText(booking.start);
};

App.cancelBooking = function (id) {
    const booking = Bookings.cancel(id);
    if (!booking) return;
    App.pendingNotice = {
        step: "service",
        text: "Your booking is cancelled: " + App.bookingText(booking) + ". That time is free again. You can book a new time below.",
    };
    App.showStep("service");
};

// The cards of the bookings kept on this phone, over the services. WHY made again at every open: a booking may be
//     new, cancelled or over since the last time.
App.refreshYourBookings = function () {
    App.yourBookingCards.forEach(function (card) { card.remove(); });
    App.yourBookings.visible = 1; // WHY: objects made in a hidden group are not placed by it
    App.yourBookingCards = createIn(App.yourBookings, function () {
        return Bookings.saved.map(App.createBookingCard);
    });
    App.yourBookings.visible = (Bookings.saved.length > 0) ? 1 : 0;
};

App.createBookingCard = function (booking) {
    // GROUP: one booking of this phone, with its cancel button
    const card = VGroup({ width: "100%", height: "auto", align: "left top", gap: 8, padding: 14, border: 1, borderColor: Look.GOLD, round: 6, clipContent: 0 });
        Look.serifText({ text: "YOUR BOOKING", fontSize: 12, textColor: Look.GOLD, css: { letterSpacing: "0.3em" } });
        Look.serifText({ plainText: App.bookingText(booking), width: "100%", fontSize: 19, bold: 1 });
        // WHY spaces that do not break: the number stays on one line on a small phone
        Look.serifText({ plainText: "For " + booking.name + " · " + booking.phone.replace(/ /g, " "), width: "100%", fontSize: 15, italic: 1, textColor: Look.CREAM_SOFT });
        card.btnCancel = SmartButton({
            styleName: "fern",
            labelText: "Cancel this booking",
            onClick: function () { App.askToCancel(card, 1); },
        });
        // GROUP: the question before it cancels. WHY its own words, not the bubble of the button: the bubble did not
        //     show on a tap, and an orange button alone did not say that a second press cancels.
        card.confirm = VGroup({ width: "100%", height: "auto", align: "left top", gap: 10, clipContent: 0 });
            Look.serifText({ text: "Cancel it? The time goes back to other customers.", width: "100%", fontSize: 16, textColor: Look.WARNING });
            HGroup({ width: "100%", height: "auto", align: "left center", gap: [10, 10], wrap: 1, clipContent: 0 });
                card.btnYes = SmartButton({
                    styleName: "fern",
                    labelText: "Yes, cancel it",
                    style: { box: { borderColor: Look.WARNING }, label: { textColor: Look.WARNING } },
                    onClick: function () { App.cancelBooking(booking.id); },
                });
                card.btnKeep = SmartButton({
                    styleName: "fern",
                    tone: "gold",
                    labelText: "No, keep it",
                    onClick: function () { App.askToCancel(card, 0); },
                });
            endGroup();
        endGroup();
        card.confirm.visible = 0;
    endGroup();
    return card;
};

App.askToCancel = function (card, isAsking) {
    card.btnCancel.visible = isAsking ? 0 : 1;
    card.confirm.visible = isAsking ? 1 : 0;
    const focusTarget = isAsking ? card.btnKeep : card.btnCancel;
    focusTarget.elem.focus();
};

// What the page reads when it opens: the sample bookings and the bookings of this phone.
App.openPage = function () {
    Bookings.reset();
    const openDays = App.getUpcomingDays().filter(function (date) { return !App.isClosedDay(date); });
    Bookings.makeSamples(openDays, App.dayKeyOf);
    Bookings.loadSaved(App.isBookingOver);
    App.dayList.setItems(App.dayItems());
};

App.dayItems = function () {
    return App.getUpcomingDays().map(function (date) {
        return { key: App.dayKeyOf(date), text: App.longDayText(date), description: "" };
    });
};

const MIN_NAME_LENGTH = 2;

// What is wrong with the name, in a sentence that says what to do. "": nothing.
App.nameProblem = function () {
    const name = App.nameField.getValue().trim();
    if (name === "") return "Please write your name, so we know who is coming.";
    if (name.length < MIN_NAME_LENGTH) return "Please write your whole name: at least " + MIN_NAME_LENGTH + " letters.";
    return "";
};

App.phoneDigitCount = function () {
    const typed = App.phoneField.input.text.slice(App.phoneField.countryCode.length);
    return typed.replace(/[^0-9]/g, "").length;
};

App.phoneProblem = function () {
    const wanted = (App.phoneField.phoneMask.match(/_/g) || []).length;
    const count = App.phoneDigitCount();
    if (count === 0) return "Please write your phone number. We only call it if something changes with your time.";
    if (count < wanted) return "This number is too short: " + count + " of " + wanted + " digits. Please write the whole number.";
    return "";
};

App.showFieldError = function (label, text) {
    label.plainText = text;
    label.visible = (text !== "") ? 1 : 0;
};

// WHY: another customer may take the time while this one types (a server will answer the same way), or the time
//      may come too near while the page stays open. Then the customer goes back to choose again, with a note.
App.isChosenTimeStillFree = function () {
    const date = App.dateOf(App.booking.dayKey);
    const service = App.getService();
    const start = App.minuteOf(App.booking.timeKey);
    const freeTimes = App.getFreeTimes(date, service.minutes);
    if (freeTimes.indexOf(start) !== -1) return true;

    const isTaken = !Bookings.isStartFree(App.booking.dayKey, start, service.minutes);
    const what = App.clockText(start) + " on " + App.longDayText(date);
    const kept = (App.currentStep === "phone") ? "Your name and number are kept." : "Your name is kept.";
    const reason = isTaken ? "Sorry, " + what + " was just taken by another customer." : "Sorry, " + what + " is too soon now.";
    App.booking.timeKey = "";
    if (freeTimes.length > 0) {
        App.returnToStep("time", reason + " Please choose another time. " + kept);
    } else {
        App.booking.dayKey = "";
        App.returnToStep("day", reason + " No other time is free that day: please choose another day. " + kept);
    }
    return false;
};

App.startAgain = function () {
    Bookings.forgetOwnBooking();
    App.clearAnswers();
    App.goToStep("service");
};

App.clearAnswers = function () {
    App.booking = { serviceKey: "", dayKey: "", timeKey: "", name: "", phone: "" };
    App.serviceList.clearSelection(1);
    App.dayList.clearSelection(1);
    App.nameField.setValue("");
    App.phoneField.setValue("");
};

// *** NAVIGATION:

// WHY history: on a phone the back gesture of the browser must go one screen back too, not leave the page.
App.goToStep = function (step) {
    history.pushState({ step: step }, "");
    App.showStep(step);
};

App.goBack = function () {
    history.back();
};

// Back to an earlier screen with a note on it. WHY history.go: the screens after it leave the history too, so the
//     back gesture still goes one screen back from there.
App.returnToStep = function (step, noticeText) {
    App.pendingNotice = { step: step, text: noticeText };
    history.go(App.steps.indexOf(step) - App.steps.indexOf(App.currentStep));
};

App.paintNotice = function (step) {
    const pending = (App.pendingNotice && App.pendingNotice.step === step) ? App.pendingNotice.text : "";
    const ownText = (step === "day") ? App.dayNotice : "";
    const text = pending || ownText || "";
    App.pendingNotice = null;
    App.screens[step].lblNotice.plainText = text;
    App.screens[step].notice.visible = (text !== "") ? 1 : 0;
};

App.showStep = function (step) {
    if (!App.canShowStep(step)) {
        step = App.firstMissingStep();
        history.replaceState({ step: step }, "");
    }

    App.prepareStep(step);
    App.paintNotice(step);
    App.steps.forEach(function (name) {
        App.screens[name].visible = (name === step) ? 1 : 0;
    });
    App.paintHeader(step);
    const isFirstScreen = !App.currentStep;
    App.currentStep = step;
    if (!isFirstScreen) App.focusStep(step);
    App.area.scrollToTop();
};

// WHY: without it the focus stayed on the screen that was hidden, and the keyboard (and a screen reader) was lost.
//     The fields take it in refreshNameStep / refreshPhoneStep.
App.focusStep = function (step) {
    if (step === "service") App.focusList(App.serviceList);
    if (step === "day") App.focusList(App.dayList);
    if (step === "time") App.focusList(App.timeList);
    if (step === "done") App.lblDoneTitle.elem.focus();
};

// The chosen item of the list, or its first one that can be chosen.
App.focusList = function (list) {
    const selected = list.getSelectedKeys()[0];
    const first = list.getItems().find(function (item) { return item.type !== "section" && item.enabled !== 0; });
    const key = selected || (first && first.key);
    if (key !== undefined) list.focusItem(key);
};

// The content of a screen that depends on the answers before it.
App.prepareStep = function (step) {
    if (step === "service") App.refreshYourBookings();
    if (step === "day") App.refreshDays();
    if (step === "time") App.refreshTimes();
    if (step === "name") App.refreshNameStep();
    if (step === "phone") App.refreshPhoneStep();
    if (step === "done") App.refreshSummary();
};

App.paintHeader = function (step) {
    const index = App.steps.indexOf(step);
    const questionCount = App.steps.length - 1;
    App.btnBack.visible = (index > 0) ? 1 : 0;
    App.lblStep.text = (step === "done") ? "" : "Step " + (index + 1) + " of " + questionCount;
};

App.refreshDays = function () {
    const service = App.getService();
    const days = App.getUpcomingDays().map(function (date) {
        return Object.assign({ date: date }, App.getDayState(date, service.minutes));
    });
    days.forEach(function (day, index) {
        const prefix = ["Today · ", "Tomorrow · "][index] || "";
        App.dayList.updateItem(App.dayKeyOf(day.date), {
            description: prefix + App.dayDescription(day),
            enabled: (day.state === "free") ? 1 : 0,
        });
    });
    App.dayList.setSelected(App.booking.dayKey ? [App.booking.dayKey] : [], 1);
    App.lblDayChosen.plainText = App.chosenSoFarText();
    App.dayNotice = App.dayNoticeText(days);
};

// The state of a day for a service: "closed", "over" (today: no start left), "full" (booked), or "free".
App.getDayState = function (date, serviceMinutes) {
    if (App.isClosedDay(date)) return { state: "closed", freeTimes: [] };
    if (App.getOpenStarts(date, serviceMinutes).length === 0) return { state: "over", freeTimes: [] };
    const freeTimes = App.getFreeTimes(date, serviceMinutes);
    return { state: (freeTimes.length > 0) ? "free" : "full", freeTimes: freeTimes };
};

App.dayDescription = function (day) {
    const count = day.freeTimes.length;
    if (day.state === "closed") return "Closed";
    if (day.state === "over") return "Over for today";
    if (day.state === "full") return "Fully booked";
    if (count === 1) return "1 time free";
    return count + " times free";
};

// The note over the days: what is not possible, and the first time that is free. "": all is as usual.
App.dayNoticeText = function (days) {
    const isOver = days.some(function (day) { return day.state === "over"; });
    const fullDays = days.filter(function (day) { return day.state === "full"; });
    const firstFree = days.find(function (day) { return day.state === "free"; });
    if (!isOver && fullDays.length === 0 && firstFree) return "";

    const parts = [];
    if (isOver) parts.push("We are closed for the rest of today.");
    if (fullDays.length > 0) parts.push(App.fullDaysText(fullDays));
    if (firstFree) {
        parts.push("The first free time is " + App.longDayText(firstFree.date) + " at " + App.clockText(firstFree.freeTimes[0]) + ".");
    } else {
        parts.push("There is no free time in the next two weeks. Please call the shop: " + Shop.phone + ".");
    }
    return parts.join(" ");
};

App.fullDaysText = function (fullDays) {
    const names = fullDays.map(function (day) { return App.longDayText(day.date); });
    if (names.length === 1) return names[0] + " is fully booked.";
    return names.slice(0, -1).join(", ") + " and " + names[names.length - 1] + " are fully booked.";
};

// WHY setItems here: the free times change with the day and the service (made again at every open).
App.refreshTimes = function () {
    const date = App.dateOf(App.booking.dayKey);
    const freeTimes = App.getFreeTimes(date, App.getService().minutes);
    const items = [{ type: "section", text: "BEFORE LUNCH" }]
        .concat(App.timeItems(freeTimes.filter(App.isBeforeLunch)))
        .concat([{ type: "section", text: "AFTER LUNCH" }])
        .concat(App.timeItems(freeTimes.filter(App.isAfterLunch)));
    const isChosenTimeFree = items.some(function (item) { return item.key === App.booking.timeKey; });
    if (!isChosenTimeFree) App.booking.timeKey = "";

    App.timeList.setItems(items);
    App.timeList.setSelected(App.booking.timeKey ? [App.booking.timeKey] : [], 1);
    App.paintFullParts(App.getOpenStarts(date, App.getService().minutes), freeTimes);
    App.lblTimeChosen.plainText = App.chosenSoFarText();
};

// WHY: a part of the day with no free time has no title in the list (the list hides an empty section), so
//     a line under it says so: else the customer may think the shop is closed then.
//     A part that is over (before lunch, at 2 pm) gets no line: it is not booked.
App.paintFullParts = function (openStarts, freeTimes) {
    const text = App.fullPartsText(openStarts, freeTimes);
    App.lblFullParts.text = text;
    App.lblFullParts.visible = (text !== "") ? 1 : 0;
};

App.isAfterLunch = function (minute) {
    return !App.isBeforeLunch(minute);
};

// A part is fully booked when it still had starts, and the bookings took all of them.
// WHY "" with no free time at all: the list says it already (its emptyText).
App.fullPartsText = function (openStarts, freeTimes) {
    if (freeTimes.length === 0) return "";
    const isFull = function (isInPart) {
        return openStarts.some(isInPart) && !freeTimes.some(isInPart);
    };
    if (isFull(App.isBeforeLunch)) return "Before lunch is fully booked.";
    if (isFull(App.isAfterLunch)) return "After lunch is fully booked.";
    return "";
};

App.timeItems = function (minutes) {
    return minutes.map(function (minute) {
        return { key: App.timeText(minute), text: App.clockText(minute) };
    });
};

App.refreshNameStep = function () {
    App.lblNameChosen.plainText = App.chosenSoFarText();
    App.focusField(App.nameField);
};

App.refreshPhoneStep = function () {
    App.lblPhoneChosen.plainText = App.chosenSoFarText();
    App.focusField(App.phoneField);
};

// WHY after a moment: the screen must be shown before its field can take the focus (and open the keyboard).
App.focusField = function (field) {
    field.after(FOCUS_DELAY, function () { field.input.focus(); });
};

App.refreshSummary = function () {
    const service = App.getService();
    App.lblDoneHint.plainText = "See you soon, " + App.booking.name + ".";
    App.summary.service.plainText = service.text;
    App.summary.day.plainText = App.longDayText(App.dateOf(App.booking.dayKey));
    App.summary.time.plainText = App.clockText(App.minuteOf(App.booking.timeKey)) + " (" + service.minutes + " min)";
    App.summary.price.plainText = App.priceText(service);
    App.summary.name.plainText = App.booking.name;
    App.summary.phone.plainText = App.booking.phone;
};

// *** THE VIEW:

App.startScreen = function (step, questionText, hintText) {
    const screen = VGroup({ width: "100%", height: "auto", align: "left top", gap: 16, clipContent: 0 });
    App.screens[step] = screen;
    // LABEL: the question of the screen (a heading for a screen reader; it can take the focus from code)
    screen.lblTitle = Look.serifText({ text: questionText, width: "100%", fontSize: 28, bold: 1, role: "heading", tabIndex: -1, css: { outline: "none" } });
    // LABEL: an italic line under it, as the notes of the board
    screen.lblHint = Look.serifText({ text: hintText, width: "100%", fontSize: 16, italic: 1, textColor: Look.CREAM_SOFT });
    // GROUP: a note when something did not go as usual (App.paintNotice)
    screen.notice = VGroup({ width: "100%", height: "auto", align: "left top", padding: 14, color: "rgba(217, 164, 67, 0.14)", border: 1, borderColor: Look.GOLD, round: 6, role: "status" });
        screen.lblNotice = Look.serifText({ text: "", width: "100%", fontSize: 17 });
    endGroup();
    screen.notice.visible = 0;
    return screen;
};

App.createHeader = function () {
    // GROUP: Back, the crest of the board, the step
    HGroup({ width: "100%", height: 52, align: "center center", padding: [4, 0], clipContent: 0 });
        HGroup({ width: SIDE_WIDTH, height: "100%", align: "left center", clipContent: 0 });
            App.btnBack = SmartButton({
                styleName: "fernQuiet",
                iconFile: "assets/back.svg",
                labelText: "Back",
                onClick: App.goBack,
            });
        endGroup();
        HGroup({ width: 0, grow: 1, height: "100%", align: "center bottom" });
            // ICON: the scissors and the two leaves of the board
            Icon({ width: 58, height: 35, aria: { hidden: "true" } });
            that.load("assets/crest.svg");
        endGroup();
        App.lblStep = Look.serifText({ text: "", width: SIDE_WIDTH, textAlign: "right", fontSize: 14, italic: 1, textColor: Look.CREAM_SOFT, padding: [0, 0, 10, 0] });
    endGroup();
    // GROUP: the name of the shop
    VGroup({ width: "100%", height: "auto", align: "center top", gap: 2, padding: [16, 4, 16, 14] });
        Look.serifText({ text: basic.escapeHtml(Shop.name), fontSize: 30, bold: 1 });
        Look.serifText({ text: Shop.kindText, fontSize: 12, textColor: Look.GOLD, css: { letterSpacing: "0.35em", marginRight: "-0.35em" } });
    endGroup();
    // GROUP: the gold line under the name, with room at its ends as on the board
    VGroup({ width: "100%", height: "auto", padding: [16, 0] });
        Look.goldLine();
    endGroup();
};

App.createServiceRow = function (item) {
    // GROUP: the name and its note at the left, the price at the right, as on the board
    HGroup({ width: "100%", height: "auto", align: "left center", gap: 12 });
        VGroup({ width: 0, height: "auto", grow: 1, align: "left top", gap: 2, css: { minWidth: "0px" } });
            Look.serifText({ plainText: item.text, width: "100%", fontSize: 21, bold: 1 });
            Look.serifText({ plainText: item.note, width: "100%", fontSize: 15, italic: 1, textColor: Look.CREAM_SOFT });
        endGroup();
        Look.serifText({ plainText: item.priceText, fontSize: 22, bold: 1 });
    endGroup();
};

// WHY its own view: the note of a day is italic serif, as on the board (the list has no font for it)
App.createDayRow = function (item) {
    // GROUP: the day and its note
    VGroup({ width: 0, height: "auto", grow: 1, align: "left top", gap: 2, css: { minWidth: "0px" } });
        Look.serifText({ plainText: item.text, width: "100%", fontSize: 19, ellipsis: 1 });
        Look.serifText({ plainText: item.description, width: "100%", fontSize: 15, italic: 1, textColor: Look.CREAM_SOFT });
    endGroup();
};

// BEFORE LUNCH / AFTER LUNCH over the times: gold spaced capitals, as "BARBER SHOP" on the board
App.createTimeSection = function (item) {
    Look.serifText({ plainText: item.text, width: "100%", fontSize: 13, textColor: Look.GOLD, padding: [4, 14, 0, 6], css: { letterSpacing: "0.3em" } });
};

App.createHoursNote = function () {
    // GROUP: the hours at the foot of the board
    VGroup({ width: "100%", height: "auto", align: "center top", gap: 6, padding: [0, 4] });
        Look.serifText({ text: Shop.hoursText, width: "100%", textAlign: "center", fontSize: 18, bold: 1 });
        Look.serifText({ text: Shop.hoursNoteText, width: "100%", textAlign: "center", fontSize: 15, italic: 1, textColor: Look.GOLD });
        Look.serifText({ text: Shop.address + " · " + Shop.phone, width: "100%", textAlign: "center", fontSize: 15, textColor: Look.CREAM_SOFT });
    endGroup();
};

App.createServiceScreen = function () {
    App.startScreen("service", "Which service?", "Choose one. You pay at the shop.");
        // GROUP: the bookings kept on this phone (App.refreshYourBookings)
        App.yourBookings = VGroup({ width: "100%", height: "auto", align: "left top", gap: 12, clipContent: 0 });
        endGroup();
        App.yourBookingCards = [];
        Look.goldLine();
        App.serviceList = ItemList({
            styleName: "fern",
            width: "100%",
            height: "auto",
            ariaLabel: "Services",
            items: Shop.services.map(function (service) {
                return { key: service.key, text: service.text, note: service.note, priceText: App.priceText(service), searchText: service.note };
            }),
            createItemView: App.createServiceRow,
            style: { check: { visible: 0 } }, // WHY: the price stands where the mark would be
            onItemClick: function (self, item) { App.chooseService(item.key); },
        });
        Look.goldLine();
        App.createHoursNote();
    endGroup();
};

App.createDayScreen = function () {
    const screen = App.startScreen("day", "Which day?", "");
    App.lblDayChosen = screen.lblHint;
        Look.goldLine();
        App.dayList = ItemList({
            styleName: "fern",
            width: "100%",
            height: "auto",
            ariaLabel: "Days",
            items: [], // App.openPage
            createItemView: App.createDayRow,
            onItemClick: function (self, item) { App.chooseDay(item.key); },
        });
        Look.goldLine();
    endGroup();
};

App.createTimeScreen = function () {
    const screen = App.startScreen("time", "What time?", "");
    App.lblTimeChosen = screen.lblHint;
        Look.goldLine();
        App.timeList = ItemList({
            styleName: "fern",
            layout: "grid",
            width: "100%",
            height: "auto",
            ariaLabel: "Times",
            emptyText: "No free times left on this day. Go back and choose another day.",
            style: Look.timeButtonStyle(TIME_TILE_WIDTH),
            createItemView: function (item) {
                Look.serifText({ plainText: item.text, width: "100%", textAlign: "center", fontSize: 17, bold: 1, css: { whiteSpace: "nowrap" } });
            },
            createSectionView: App.createTimeSection,
            onItemClick: function (self, item) { App.chooseTime(item.key); },
        });
        Look.goldLine();
        App.lblFullParts = Look.serifText({ text: "", width: "100%", fontSize: 16, italic: 1, textColor: Look.GOLD });
    endGroup();
};

App.createNameScreen = function () {
    const screen = App.startScreen("name", "What is your name?", "");
    App.lblNameChosen = screen.lblHint;
        App.nameField = TextField({
            styleName: "fern",
            width: "100%",
            titleText: "NAME",
            placeholder: "Your name",
            maxLength: 60,
            onChange: function () { App.showFieldError(App.lblNameError, ""); },
        });
        // WHY: the phone offers the name it knows
        App.nameField.input.inputElement.setAttribute("autocomplete", "name");
        App.nameField.input.onEnter(App.confirmName);
        App.nameField.input.fontFamily = Look.SERIF;
        App.lblNameError = Look.fieldError();
        // WHY always enabled: a gray button says nothing; a press says what is missing (App.nameProblem)
        App.btnName = SmartButton({ styleName: "fern", tone: "gold", labelText: "Continue", onClick: App.confirmName });
    endGroup();
};

App.createPhoneScreen = function () {
    const screen = App.startScreen("phone", "What is your phone number?", "");
    App.lblPhoneChosen = screen.lblHint;
        App.phoneField = PhoneField({
            styleName: "fern",
            width: "100%",
            titleText: "PHONE NUMBER",
            placeholder: "(auto)",
            countryCode: "+1",
            phoneMask: " (___) ___-____",
            unitText: "US",
            // WHY 0: Book says what is missing (App.phoneProblem); the mark of an empty field covered the "US"
            required: 0,
            warningText: "Write the whole number",
            onChange: function () { App.showFieldError(App.lblPhoneError, ""); },
        });
        // WHY: the phone opens its number keys, and offers the number it knows
        App.phoneField.input.inputElement.setAttribute("inputmode", "tel");
        App.phoneField.input.inputElement.setAttribute("autocomplete", "tel-national");
        App.phoneField.input.onEnter(App.confirmBooking);
        App.phoneField.input.fontFamily = Look.SERIF;
        // WHY: the mark of the field covered "US" and said again what the line under it says (App.phoneProblem)
        App.phoneField.showWarningIfNotValid = function () {};
        App.lblPhoneError = Look.fieldError();
        App.btnBook = SmartButton({ styleName: "fern", tone: "gold", labelText: "Book", onClick: App.confirmBooking });
    endGroup();
};

App.createSummaryRow = function (titleText) {
    // GROUP: a title at the left, the answer at the right
    HGroup({ width: "100%", height: "auto", align: "left center", gap: 12 });
        Look.serifText({ text: titleText, width: 88, fontSize: 12, textColor: Look.GOLD, css: { letterSpacing: "0.18em" } });
        const lblValue = Look.serifText({ text: "", width: 0, grow: 1, fontSize: 18, css: { minWidth: "0px", overflowWrap: "anywhere" } });
    endGroup();
    return lblValue;
};

App.createDoneScreen = function () {
    const screen = App.startScreen("done", "You are booked", "");
    App.lblDoneHint = screen.lblHint;
    App.lblDoneTitle = screen.lblTitle;
        // GROUP: what was booked, between two gold lines as the services of the board
        Look.goldLine();
        VGroup({ width: "100%", height: "auto", align: "left top", gap: 14, padding: [6, 2] });
            App.summary = {
                service: App.createSummaryRow("SERVICE"),
                day: App.createSummaryRow("DAY"),
                time: App.createSummaryRow("TIME"),
                price: App.createSummaryRow("PRICE"),
                name: App.createSummaryRow("NAME"),
                phone: App.createSummaryRow("PHONE"),
            };
        endGroup();
        Look.goldLine();
        Look.serifText({ text: "Can't come? Open this page again on this phone to cancel, or call the shop: " + Shop.phone + ".", width: "100%", fontSize: 16, italic: 1, textColor: Look.CREAM_SOFT });
        SmartButton({ styleName: "fern", labelText: "Book another time", onClick: App.startAgain });
        App.createHoursNote();
    endGroup();
};

const start = function () {

    page.color = Look.WALL;
    page.title = Shop.name + " · Book a time";

    // GROUP: the board on the wall: a gold frame and a thin cream line inside it
    App.root = VGroup({ align: "center top", padding: 6 });
        VGroup({ width: "100%", align: "center top", padding: Look.FRAME_GAP, color: Look.GROUND, border: 2, borderColor: Look.GOLD, round: 12, css: { maxWidth: MAX_BOARD_WIDTH } });
            VGroup({ align: "center top", border: 1, borderColor: Look.CREAM_LINE, round: 7 });
                App.createHeader();
                App.area = ScrollArea({ styleName: "dark", align: "center top", padding: [16, 20, 16, 32] });
                    // GROUP: the screens, one is shown at a time
                    VGroup({ width: "100%", height: "auto", align: "left top", clipContent: 0 });
                        App.createServiceScreen();
                        App.createDayScreen();
                        App.createTimeScreen();
                        App.createNameScreen();
                        App.createPhoneScreen();
                        App.createDoneScreen();
                    endGroup();
                endGroup();
            endGroup();
        endGroup();
    endGroup();

    App.root.listenTo(window, "popstate", function (self, event) {
        const step = (event.state && event.state.step) || "service";
        App.showStep(step);
    });

    // WHY: every view of the check tool (?__view=) starts with no booking kept from the views before it
    if (new URLSearchParams(location.search).has("__view")) basic.storage.remove(Bookings.STORAGE_KEY);
    App.openPage();
    history.replaceState({ step: "service" }, "");
    App.showStep("service");
};

// *** THE CHECK TOOL (node _basic/tools/check.js) opens these views.

App.clickRow = function (list, key) {
    list.getRow(key).elem.click();
};

App.typeInto = function (field, text) {
    field.input.inputElement.value = text;
    field.input.inputElement.dispatchEvent(new Event("input", { bubbles: true }));
};

App.firstOpenDayKey = function () {
    const service = App.getService();
    const date = App.getUpcomingDays().find(function (day) { return App.getFreeTimes(day, service.minutes).length > 0; });
    return App.dayKeyOf(date);
};

App.firstTimeKey = function () {
    return App.timeList.getItems().find(function (item) { return item.type !== "section"; }).key;
};

App.firstSaturdayKey = function () {
    return App.dayKeyOf(App.getUpcomingDays().find(function (date) { return date.getDay() === SATURDAY; }));
};

// Every rule of the times, on every open day and for every service: the result is written on the time screen.
App.testTimeRules = function () {
    const problems = [];
    const countByWeekDay = {};
    App.getUpcomingDays().forEach(function (date) {
        if (App.isClosedDay(date)) return;
        const dayKey = App.dayKeyOf(date);
        const bookings = Bookings.forDay(dayKey);
        countByWeekDay[date.getDay()] = (countByWeekDay[date.getDay()] || 0) + bookings.length;
        App.testSampleBookings(dayKey, bookings, problems);
        Shop.services.forEach(function (service) {
            App.testFreeTimes(date, service, bookings, problems);
        });
    });
    const saturdays = countByWeekDay[SATURDAY] / 2;
    const otherDays = (countByWeekDay[2] + countByWeekDay[3] + countByWeekDay[4] + countByWeekDay[5]) / 8;
    if (!(saturdays > otherDays)) problems.push("Saturday is not busier");
    App.testClockAndParts(problems);
    return { problems: problems, saturdayAverage: saturdays, otherAverage: otherDays };
};

App.testClockAndParts = function (problems) {
    const expect = function (value, wanted, name) {
        if (value !== wanted) problems.push(name + ": \"" + value + "\" not \"" + wanted + "\"");
    };
    expect(App.clockText(9 * 60), "9:00 am", "9 in the morning");
    expect(App.clockText(11 * 60 + 45), "11:45 am", "11:45");
    expect(App.clockText(12 * 60 + 15), "12:15 pm", "noon");
    expect(App.clockText(15 * 60 + 45), "3:45 pm", "15:45");
    const beforeLunch = [600, 615, 735]; // 10:00, 10:15, 12:15
    const afterLunch = [900, 915];
    expect(App.isBeforeLunch(735) ? "before" : "after", "before", "12:15 pm is before lunch");
    expect(App.fullPartsText(afterLunch, afterLunch), "", "2 pm: before lunch is over");
    expect(App.fullPartsText(afterLunch, []), "", "the whole rest of the day is booked (the list says it)");
    expect(App.fullPartsText(beforeLunch.concat(afterLunch), afterLunch), "Before lunch is fully booked.", "booked before lunch");
    expect(App.fullPartsText(beforeLunch.concat(afterLunch), beforeLunch), "After lunch is fully booked.", "booked after lunch");
    expect(App.fullPartsText(beforeLunch, beforeLunch), "", "no start after lunch fits");
};

App.testSampleBookings = function (dayKey, bookings, problems) {
    bookings.forEach(function (booking, index) {
        if (!Shop.services.some(function (service) { return service.key === booking.serviceKey; })) problems.push(dayKey + " unknown service");
        if (!Bookings.fitsInOpenHours(booking.start, booking.minutes)) problems.push(dayKey + " " + App.timeText(booking.start) + " outside the hours");
        bookings.slice(index + 1).forEach(function (other) {
            if (Bookings.overlaps(booking.start, booking.minutes, other.start, other.minutes)) problems.push(dayKey + " two bookings at " + App.timeText(other.start));
        });
    });
};

// Each quarter of the day is offered exactly when the whole service fits there.
App.testFreeTimes = function (date, service, bookings, problems) {
    const dayKey = App.dayKeyOf(date);
    const offered = App.getFreeTimes(date, service.minutes);
    const isToday = dayKey === App.dayKeyOf(App.now());
    for (let minute = 0; minute < 24 * 60; minute += 5) {
        const end = minute + service.minutes;
        const isQuarter = minute % 15 === 0;
        const inHours = minute >= Shop.openHour * 60 && end <= Shop.closeHour * 60;
        const beforeOrAfterLunch = end <= Shop.lunchStartHour * 60 || minute >= Shop.lunchEndHour * 60;
        const meetsNobody = bookings.every(function (b) { return end <= b.start || minute >= b.start + b.minutes; });
        const shouldOffer = isQuarter && inHours && beforeOrAfterLunch && meetsNobody;
        const isOffered = offered.indexOf(minute) !== -1;
        if (isOffered && !shouldOffer) problems.push(dayKey + " " + service.key + " offers " + App.timeText(minute));
        if (!isToday && shouldOffer && !isOffered) problems.push(dayKey + " " + service.key + " misses " + App.timeText(minute));
    }
};

// Other customers take every free quarter of the day.
App.testFillDay = function (dayKey) {
    for (let minute = Shop.openHour * 60; minute < Shop.closeHour * 60; minute += Shop.slotMinutes) {
        if (Bookings.isStartFree(dayKey, minute, Shop.slotMinutes)) {
            Bookings.add({ dayKey: dayKey, start: minute, minutes: Shop.slotMinutes, serviceKey: "beard" });
        }
    }
};

// Another customer takes the time this customer chose.
App.testTakeChosenTime = function () {
    Bookings.add({ dayKey: App.booking.dayKey, start: App.minuteOf(App.booking.timeKey), minutes: Shop.slotMinutes, serviceKey: "beard" });
};

// *** THE THREE CUSTOMERS (check views)

const SMALL_PHONE_WIDTH = 320;
const THUMB_SIZE = 44; // px: the smallest thing a thumb hits (Apple and Google both ask 44 - 48)
const THUMB_GAP = 8; // px between two things to press

// WHY the body: the check tool opens 390 px; the narrowest phones in use are 320 px.
App.toSmallPhone = function () {
    page.elem.style.width = SMALL_PHONE_WIDTH + "px";
};

// The things a finger can press on the screen that is shown: their size, the room between them, and the side scroll.
App.auditThumb = function () {
    const problems = [];
    const screen = App.screens[App.currentStep].elem;
    const pressables = Array.from(document.querySelectorAll("[role=button], [role=option], input")).filter(function (el) {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && (screen.contains(el) || App.root.elem.contains(el) && !App.area.elem.contains(el));
    });
    const rects = pressables.map(function (el) { return { el: el, rect: el.getBoundingClientRect() }; });
    rects.forEach(function (a, index) {
        const name = (a.el.getAttribute("aria-label") || a.el.textContent || a.el.tagName).trim().slice(0, 16);
        if (a.rect.height < THUMB_SIZE || a.rect.width < THUMB_SIZE) problems.push(name + " " + Math.round(a.rect.width) + "x" + Math.round(a.rect.height));
        rects.slice(index + 1).forEach(function (b) {
            if (a.el.contains(b.el) || b.el.contains(a.el)) return;
            const gapX = Math.max(b.rect.left - a.rect.right, a.rect.left - b.rect.right);
            const gapY = Math.max(b.rect.top - a.rect.bottom, a.rect.top - b.rect.bottom);
            if (Math.max(gapX, gapY) < THUMB_GAP) problems.push(name + " near " + (b.el.textContent || b.el.tagName).trim().slice(0, 12) + " (" + Math.round(Math.max(gapX, gapY)) + " px)");
        });
    });
    const content = App.area.content.elem;
    if (content.scrollWidth > content.clientWidth + 1) problems.push("the screen scrolls to the side");
    return pressables.length + " to press · " + (problems.length ? "FAIL: " + problems.slice(0, 6).join("; ") : "PASS");
};

// *** The customer with no mouse: keys on the element that has the focus, as the keyboard sends them.
App.pressKey = function (key) {
    const target = document.activeElement || document.body;
    ["keydown", "keyup"].forEach(function (type) {
        target.dispatchEvent(new KeyboardEvent(type, { key: key, code: key, bubbles: true, cancelable: true }));
    });
};

App.focusName = function (element) {
    const el = element || document.activeElement;
    if (!el || el === document.body) return "nothing";
    const text = (el.getAttribute("aria-label") || el.value || el.textContent || el.tagName).trim().slice(0, 18);
    return text;
};

// What Tab can reach: nothing may be on a hidden screen.
App.auditTabOrder = function () {
    const problems = [];
    const tabbables = Array.from(document.querySelectorAll("[tabindex], input, button, a[href]")).filter(function (el) {
        return el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
    });
    tabbables.forEach(function (el) {
        App.steps.forEach(function (step) {
            if (step !== App.currentStep && App.screens[step].elem.contains(el)) problems.push("hidden " + step + ": " + App.focusName(el));
        });
    });
    return tabbables.length + " Tab stops" + (problems.length ? " · FAIL " + problems.slice(0, 3).join("; ") : "");
};

// The whole booking with keys only: Enter, the arrows and typing. Each step writes where the focus is.
App.bookWithKeys = function (done) {
    const log = [];
    const steps = [
        { keys: "start", run: function () { App.focusList(App.serviceList); } },
        { keys: "↓ Enter", run: function () { App.pressKey("ArrowDown"); App.pressKey("Enter"); } },
        { keys: "Back: Enter", run: function () { App.btnBack.elem.focus(); App.pressKey("Enter"); } },
        { keys: "Enter", run: function () { App.pressKey("Enter"); } },
        { keys: "Enter", run: function () { App.pressKey("Enter"); } },
        { keys: "→ Enter", run: function () { App.pressKey("ArrowRight"); App.pressKey("Enter"); } },
        { keys: "type, Enter", run: function () { App.typeInto(App.nameField, "Ada Yilmaz"); App.pressKey("Enter"); } },
        { keys: "type, Enter", run: function () { App.typeInto(App.phoneField, "5321234567"); App.pressKey("Enter"); } },
    ];
    let index = 0;
    const next = function () {
        if (index >= steps.length) {
            done(log);
            return;
        }
        const step = steps[index];
        index++;
        step.run();
        // WHY after a moment: the next screen gives the focus a little later (a field: App.focusField; Back: history)
        App.root.after(AUDIT_DELAY, function () {
            log.push(step.keys + " → " + App.currentStep + " [" + App.focusName() + "]");
            next();
        });
    };
    next();
};

App.showAudit = function (text) {
    App.screens[App.currentStep].lblHint.plainText = text;
};

App.atQuarterToSix = function () {
    const today = new Date();
    App.testNow = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 17, 45);
};

// WHY after a moment: the layout of the narrow body must be made before it is measured.
const AUDIT_DELAY = 200;
App.smallPhoneView = function (openScreen) {
    return function () {
        App.toSmallPhone();
        openScreen();
        App.root.after(AUDIT_DELAY, function () { App.showAudit(App.auditThumb()); });
    };
};

// *** The customer who comes back tomorrow: a booking a few days ahead, made with the real buttons.
App.bookAheadWithClicks = function () {
    App.startAgain();
    App.clickRow(App.serviceList, "haircut-beard");
    const service = App.getService();
    const laterDay = App.getUpcomingDays().slice(2).find(function (date) { return App.getFreeTimes(date, service.minutes).length > 0; });
    App.clickRow(App.dayList, App.dayKeyOf(laterDay));
    App.clickRow(App.timeList, App.firstTimeKey());
    App.typeInto(App.nameField, "Ada Yilmaz");
    App.btnName.elem.click();
    App.typeInto(App.phoneField, "5321234567");
    App.btnBook.elem.click();
    return Bookings.ownBooking;
};

// The next day, a new visit: the page reads what this phone kept.
App.comeBackTomorrow = function () {
    const today = App.now();
    App.testNow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 10, 0);
    App.openPage();
    App.clearAnswers();
    App.currentStep = "";
    App.showStep("service");
};

App.isStartOffered = function (booking) {
    return App.getFreeTimes(App.dateOf(booking.dayKey), booking.minutes).indexOf(booking.start) !== -1;
};

App.customerViews = {
    comeBackTomorrow: function () {
        const booking = App.bookAheadWithClicks();
        App.comeBackTomorrow();
        App.showAudit("kept: " + Bookings.saved.length + " · its time offered to others: " + (App.isStartOffered(booking) ? "yes (FAIL)" : "no"));
    },
    cancelAsks: function () {
        App.bookAheadWithClicks();
        App.comeBackTomorrow();
        App.yourBookingCards[0].btnCancel.elem.click();
    },
    cancelDone: function () {
        const booking = App.bookAheadWithClicks();
        App.comeBackTomorrow();
        App.yourBookingCards[0].btnCancel.elem.click();
        App.yourBookingCards[0].btnYes.elem.click();
        App.showAudit("kept: " + basic.storage.loadOr(Bookings.STORAGE_KEY, []).length + " · its time offered again: " + (App.isStartOffered(booking) ? "yes" : "no (FAIL)"));
    },
    // "No, keep it": the booking stays, the question goes
    cancelKept: function () {
        App.bookAheadWithClicks();
        App.comeBackTomorrow();
        App.yourBookingCards[0].btnCancel.elem.click();
        App.yourBookingCards[0].btnKeep.elem.click();
        App.showAudit("kept: " + Bookings.saved.length + " · focus: " + App.focusName());
    },
    // The same with keys only, on a small phone
    cancelWithKeys: function () {
        App.toSmallPhone();
        App.bookAheadWithClicks();
        App.comeBackTomorrow();
        App.yourBookingCards[0].btnCancel.elem.focus();
        App.pressKey("Enter");
        App.root.after(AUDIT_DELAY, function () {
            App.showAudit("after Enter: [" + App.focusName() + "] · " + App.auditThumb());
        });
    },
    // A booking that is over is not shown any more
    comeBackAfterIt: function () {
        const booking = App.bookAheadWithClicks();
        App.testNow = App.dateOf(booking.dayKey);
        App.testNow.setMinutes(booking.start + booking.minutes + 1);
        App.openPage();
        App.currentStep = "";
        App.showStep("service");
        App.showAudit("kept: " + Bookings.saved.length);
    },
    thumbService: App.smallPhoneView(function () { App.startAgain(); }),
    thumbDay: App.smallPhoneView(function () { window.checkViews.day(); }),
    thumbTime: App.smallPhoneView(function () { window.checkViews.time(); }),
    thumbName: App.smallPhoneView(function () { window.checkViews.name(); }),
    thumbPhone: App.smallPhoneView(function () { window.checkViews.phone(); }),
    thumbDone: App.smallPhoneView(function () { window.checkViews.done(); }),
    keyboardBooking: function () {
        App.startAgain();
        App.bookWithKeys(function (log) {
            App.showAudit(log.join(" · ") + " · " + App.auditTabOrder());
        });
    },
    // The time screen reached with keys: the focus ring is on the first time
    keyboardTime: function () {
        App.startAgain();
        App.focusList(App.serviceList);
        App.pressKey("Enter");
        App.pressKey("Enter");
        App.root.after(AUDIT_DELAY, function () { App.showAudit(App.auditTabOrder() + " · focus: " + App.focusName()); });
    },
};

App.badDayViews = {
    saturdayFull: function () {
        App.testFillDay(App.firstSaturdayKey());
        window.checkViews.day();
    },
    todayOver: function () {
        App.atQuarterToSix();
        window.checkViews.day();
    },
    nameMissing: function () {
        window.checkViews.name();
        App.btnName.elem.click();
    },
    nameTooShort: function () {
        window.checkViews.name();
        App.typeInto(App.nameField, "A");
        App.btnName.elem.click();
    },
    phoneMissing: function () {
        window.checkViews.phone();
        App.btnBook.elem.click();
    },
    phoneTooShort: function () {
        window.checkViews.phone();
        App.typeInto(App.phoneField, "5551234");
        App.btnBook.elem.click();
    },
    takenWhileTypingName: function () {
        window.checkViews.name();
        App.typeInto(App.nameField, "Ada Yilmaz");
        App.testTakeChosenTime();
        App.btnName.elem.click();
    },
    takenWhileTypingPhone: function () {
        window.checkViews.phone();
        App.typeInto(App.phoneField, "5321234567");
        App.testTakeChosenTime();
        App.btnBook.elem.click();
    },
    dayFilledWhileTypingName: function () {
        window.checkViews.name();
        App.typeInto(App.nameField, "Ada Yilmaz");
        App.testFillDay(App.booking.dayKey);
        App.btnName.elem.click();
    },
    // The page stayed open: now the chosen time is less than 30 minutes away.
    tooSoonWhileTypingName: function () {
        window.checkViews.name();
        App.typeInto(App.nameField, "Ada Yilmaz");
        const start = App.minuteOf(App.booking.timeKey);
        const day = App.dateOf(App.booking.dayKey);
        App.testNow = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, start - Shop.minimumNoticeMinutes + Shop.slotMinutes);
        App.btnName.elem.click();
    },
    // After a "taken": the customer picks a new time; the name is still in its field, one press goes on.
    afterTakenChooseAgain: function () {
        window.checkViews.takenWhileTypingName();
        App.root.after(300, function () {
            App.clickRow(App.timeList, App.firstTimeKey());
            App.btnName.elem.click();
        });
    },
};

window.checkViews = {
    rules: function () {
        window.checkViews.time();
        const result = App.testTimeRules();
        const head = result.problems.length ? "FAIL " + result.problems.length + ": " + result.problems.slice(0, 4).join("; ") : "PASS";
        App.lblTimeChosen.plainText = head + " · bookings a day: Saturday " + result.saturdayAverage + ", other days " + result.otherAverage.toFixed(1);
    },
    saturday: function () {
        window.checkViews.day();
        App.clickRow(App.dayList, App.firstSaturdayKey());
    },
    // After a booking, the next customer can not take that time any more.
    bookAgain: function () {
        window.checkViews.done();
        const bookedTime = App.booking.timeKey;
        const bookedDay = App.booking.dayKey;
        App.startAgain();
        App.clickRow(App.serviceList, "haircut-beard");
        App.clickRow(App.dayList, bookedDay);
        const isStillOffered = App.timeList.getItems().some(function (item) { return item.key === bookedTime; });
        App.lblTimeChosen.plainText = (isStillOffered ? "FAIL: " : "PASS: ") + bookedTime + (isStillOffered ? " is still offered" : " is taken now");
    },
    day: function () {
        App.startAgain();
        App.clickRow(App.serviceList, "haircut-beard");
    },
    time: function () {
        window.checkViews.day();
        App.clickRow(App.dayList, App.firstOpenDayKey());
    },
    name: function () {
        window.checkViews.time();
        App.clickRow(App.timeList, App.firstTimeKey());
    },
    phone: function () {
        window.checkViews.name();
        App.typeInto(App.nameField, "Ada Yilmaz");
        App.btnName.elem.click();
    },
    done: function () {
        window.checkViews.phone();
        App.typeInto(App.phoneField, "5321234567");
        App.btnBook.elem.click();
    },
    backToTime: function () {
        window.checkViews.name();
        App.btnBack.elem.click();
    },
    backToDay: function () {
        window.checkViews.time();
        App.btnBack.elem.click();
    },
    backFromDone: function () {
        window.checkViews.done();
        App.btnBack.elem.click();
    },
};
Object.assign(window.checkViews, App.badDayViews, App.customerViews);
