"use strict";

// The booking page of the shop: one question on every screen.
// service -> day -> time -> name -> phone -> done. The Back button and the back gesture of the phone go one screen back.

const App = {
    steps: ["service", "day", "time", "name", "phone", "done"],
    screens: {},
    booking: { serviceKey: "", dayKey: "", timeKey: "", name: "", phone: "" },
};

const MAX_COLUMN_WIDTH = "480px";
const SIDE_WIDTH = 116;
const QUIET_TEXT = Black(0.55);
const TIME_TILE_WIDTH = 84;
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

App.longDayText = function (date) {
    return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
};

App.shortDayText = function (date) {
    return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};

App.getUpcomingDays = function () {
    const days = [];
    const today = new Date();
    for (let i = 0; i < Shop.daysAhead; i++) {
        days.push(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
    }
    return days;
};

App.isClosedDay = function (date) {
    return Shop.closedWeekDays.indexOf(date.getDay()) !== -1;
};

// The start times (minutes of the day) a service of this length can still take on that day.
App.getFreeTimes = function (date, serviceMinutes) {
    if (App.isClosedDay(date)) return [];

    const now = new Date();
    const isToday = App.dayKeyOf(date) === App.dayKeyOf(now);
    const earliest = now.getHours() * 60 + now.getMinutes() + Shop.minimumNoticeMinutes;
    const lastStart = Shop.closeHour * 60 - serviceMinutes;

    const times = [];
    for (let minute = Shop.openHour * 60; minute <= lastStart; minute += Shop.slotMinutes) {
        if (isToday && minute < earliest) continue;
        if (Shop.isSampleSlotTaken(date, minute)) continue;
        times.push(minute);
    }
    return times;
};

// *** THE BOOKING:

App.getService = function () {
    return Shop.services.find(function (service) { return service.key === App.booking.serviceKey; });
};

App.serviceDescription = function (service) {
    return service.minutes + " min · " + Shop.currency + service.price;
};

// What is chosen so far, in one line: "Haircut · Fri 25 Dec · 14:30"
App.chosenSoFarText = function () {
    const parts = [];
    const service = App.getService();
    if (service) parts.push(service.text);
    if (App.booking.dayKey) parts.push(App.shortDayText(App.dateOf(App.booking.dayKey)));
    if (App.booking.timeKey) parts.push(App.booking.timeKey);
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
    if (!App.isNameReady()) return;
    App.booking.name = App.nameField.getValue().trim();
    App.goToStep("phone");
};

App.confirmBooking = function () {
    if (!App.phoneField.isValid()) return;
    App.booking.phone = App.phoneField.getValue();
    App.goToStep("done");
};

App.isNameReady = function () {
    return App.nameField.getValue().trim().length >= 2;
};

App.startAgain = function () {
    App.booking = { serviceKey: "", dayKey: "", timeKey: "", name: "", phone: "" };
    App.serviceList.clearSelection(1);
    App.dayList.clearSelection(1);
    App.nameField.setValue("");
    App.phoneField.setValue("");
    App.goToStep("service");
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

App.showStep = function (step) {
    if (!App.canShowStep(step)) {
        step = App.firstMissingStep();
        history.replaceState({ step: step }, "");
    }

    App.prepareStep(step);
    App.steps.forEach(function (name) {
        App.screens[name].visible = (name === step) ? 1 : 0;
    });
    App.paintHeader(step);
    App.area.scrollToTop();
    App.currentStep = step;
};

// The content of a screen that depends on the answers before it.
App.prepareStep = function (step) {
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
    App.getUpcomingDays().forEach(function (date) {
        const freeCount = App.getFreeTimes(date, service.minutes).length;
        App.dayList.updateItem(App.dayKeyOf(date), {
            description: App.dayDescription(date, freeCount),
            enabled: (freeCount > 0) ? 1 : 0,
        });
    });
    App.dayList.setSelected(App.booking.dayKey ? [App.booking.dayKey] : [], 1);
    App.lblDayChosen.plainText = App.chosenSoFarText();
};

App.dayDescription = function (date, freeCount) {
    if (App.isClosedDay(date)) return "Closed";
    if (freeCount === 0) return "Fully booked";
    if (freeCount === 1) return "1 time free";
    return freeCount + " times free";
};

// WHY setItems here: the free times change with the day and the service (made again at every open).
App.refreshTimes = function () {
    const date = App.dateOf(App.booking.dayKey);
    const items = App.getFreeTimes(date, App.getService().minutes).map(function (minute) {
        const text = App.timeText(minute);
        return { key: text, text: text };
    });
    const isChosenTimeFree = items.some(function (item) { return item.key === App.booking.timeKey; });
    if (!isChosenTimeFree) App.booking.timeKey = "";

    App.timeList.setItems(items);
    App.timeList.setSelected(App.booking.timeKey ? [App.booking.timeKey] : [], 1);
    App.lblTimeChosen.plainText = App.chosenSoFarText();
};

App.refreshNameStep = function () {
    App.lblNameChosen.plainText = App.chosenSoFarText();
    App.btnName.setEnabled(App.isNameReady() ? 1 : 0);
    App.focusField(App.nameField);
};

App.refreshPhoneStep = function () {
    App.lblPhoneChosen.plainText = App.chosenSoFarText();
    App.btnBook.setEnabled(App.phoneField.isValid() ? 1 : 0);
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
    App.summary.time.plainText = App.booking.timeKey + " (" + service.minutes + " min)";
    App.summary.price.plainText = Shop.currency + service.price;
    App.summary.name.plainText = App.booking.name;
    App.summary.phone.plainText = App.booking.phone;
};

// *** THE VIEW:

App.startScreen = function (step, questionText, hintText) {
    const screen = VGroup({ width: "100%", height: "auto", align: "left top", gap: 16, clipContent: 0 });
    App.screens[step] = screen;
    // LABEL: the question of the screen
    Label({ text: questionText, width: "100%", fontSize: 26, fontFamily: "opensans-bold", textColor: Black(0.88) });
    // LABEL: a quiet line under it
    screen.lblHint = Label({ text: hintText, width: "100%", fontSize: 15, textColor: QUIET_TEXT });
    return screen;
};

App.createHeader = function () {
    // GROUP: Back, the name of the shop, the step
    HGroup({ width: "100%", height: 60, align: "center center", padding: [8, 0], clipContent: 0, css: { maxWidth: MAX_COLUMN_WIDTH } });
        HGroup({ width: SIDE_WIDTH, height: "100%", align: "left center", clipContent: 0 });
            App.btnBack = SmartButton({
                styleName: "ozden4",
                iconFile: "assets/back.svg",
                labelText: "Back",
                onClick: App.goBack,
            });
        endGroup();
        Label({ text: Shop.name, width: 0, grow: 1, textAlign: "center", fontSize: 17, fontFamily: "opensans-bold", ellipsis: 1 });
        App.lblStep = Label({ text: "", width: SIDE_WIDTH, textAlign: "right", fontSize: 14, textColor: QUIET_TEXT, padding: [0, 0, 8, 0] });
    endGroup();
    // BOX: the line under the header
    Box({ width: "100%", height: 1, color: Black(0.1) });
};

App.createServiceScreen = function () {
    App.startScreen("service", "Which service?", "Choose one. You pay at the shop.");
        App.serviceList = ItemList({
            styleName: "light",
            width: "100%",
            height: "auto",
            ariaLabel: "Services",
            items: Shop.services.map(function (service) {
                return { key: service.key, text: service.text, description: App.serviceDescription(service) };
            }),
            onItemClick: function (self, item) { App.chooseService(item.key); },
        });
    endGroup();
};

App.createDayScreen = function () {
    const screen = App.startScreen("day", "Which day?", "");
    App.lblDayChosen = screen.lblHint;
        App.dayList = ItemList({
            styleName: "light",
            width: "100%",
            height: "auto",
            ariaLabel: "Days",
            items: App.getUpcomingDays().map(function (date, index) {
                const prefix = ["Today · ", "Tomorrow · "][index] || "";
                return { key: App.dayKeyOf(date), text: prefix + App.longDayText(date), description: "" };
            }),
            onItemClick: function (self, item) { App.chooseDay(item.key); },
        });
    endGroup();
};

App.createTimeScreen = function () {
    const screen = App.startScreen("time", "What time?", "");
    App.lblTimeChosen = screen.lblHint;
        App.timeList = ItemList({
            styleName: "light",
            layout: "grid",
            width: "100%",
            height: "auto",
            ariaLabel: "Times",
            emptyText: "No free times left on this day. Go back and choose another day.",
            style: { tile: { width: TIME_TILE_WIDTH, fitRow: 1, padding: [8, 14] }, check: { visible: 0 } },
            createItemView: function (item) {
                Label({ plainText: item.text, width: "100%", textAlign: "center", fontSize: 17, textColor: Black(0.88) });
            },
            onItemClick: function (self, item) { App.chooseTime(item.key); },
        });
    endGroup();
};

App.createNameScreen = function () {
    const screen = App.startScreen("name", "What is your name?", "");
    App.lblNameChosen = screen.lblHint;
        App.nameField = TextField({
            width: "100%",
            titleText: "NAME",
            placeholder: "Your name",
            maxLength: 60,
            onChange: function () { App.btnName.setEnabled(App.isNameReady() ? 1 : 0); },
        });
        // WHY: the phone offers the name it knows
        App.nameField.input.inputElement.setAttribute("autocomplete", "name");
        App.nameField.input.onEnter(App.confirmName);
        App.btnName = SmartButton({ tone: "cyan", labelText: "Continue", enabled: 0, onClick: App.confirmName });
    endGroup();
};

App.createPhoneScreen = function () {
    const screen = App.startScreen("phone", "What is your phone number?", "");
    App.lblPhoneChosen = screen.lblHint;
        App.phoneField = PhoneField({
            width: "100%",
            titleText: "PHONE NUMBER",
            placeholder: "(auto)",
            // WHY 0: the Book button waits for a whole number; the mark of an empty field covered the "TR"
            required: 0,
            warningText: "Write the whole number",
            onChange: function (self) { App.btnBook.setEnabled(self.isValid() ? 1 : 0); },
        });
        // WHY: the phone opens its number keys, and offers the number it knows
        App.phoneField.input.inputElement.setAttribute("inputmode", "tel");
        App.phoneField.input.inputElement.setAttribute("autocomplete", "tel-national");
        App.phoneField.input.onEnter(App.confirmBooking);
        App.btnBook = SmartButton({ tone: "cyan", labelText: "Book", enabled: 0, onClick: App.confirmBooking });
    endGroup();
};

App.createSummaryRow = function (titleText) {
    // GROUP: a title at the left, the answer at the right
    HGroup({ width: "100%", height: "auto", align: "left top", gap: 12 });
        Label({ text: titleText, width: 80, fontSize: 15, textColor: QUIET_TEXT });
        const lblValue = Label({ text: "", width: 0, grow: 1, fontSize: 15, textColor: Black(0.88), css: { minWidth: "0px", overflowWrap: "anywhere" } });
    endGroup();
    return lblValue;
};

App.createDoneScreen = function () {
    const screen = App.startScreen("done", "You are booked", "");
    App.lblDoneHint = screen.lblHint;
        // GROUP: what was booked
        VGroup({ width: "100%", height: "auto", align: "left top", gap: 12, padding: 16, color: "white", border: 1, borderColor: Black(0.12), round: 10 });
            App.summary = {
                service: App.createSummaryRow("Service"),
                day: App.createSummaryRow("Day"),
                time: App.createSummaryRow("Time"),
                price: App.createSummaryRow("Price"),
                name: App.createSummaryRow("Name"),
                phone: App.createSummaryRow("Phone"),
            };
        endGroup();
        Label({ text: "If you can not come, please call the shop.", width: "100%", fontSize: 15, textColor: QUIET_TEXT });
        SmartButton({ labelText: "Book another time", onClick: App.startAgain });
    endGroup();
};

const start = function () {

    page.color = "#F5F5F3";
    page.title = Shop.name + " · Book a time";

    // GROUP: the header over the screens that scroll
    App.root = VGroup({ align: "center top", gap: 0 });
        App.createHeader();
        App.area = ScrollArea({ align: "center top", padding: [16, 20, 16, 40] });
            // GROUP: the column of the screens
            VGroup({ width: "100%", height: "auto", align: "left top", clipContent: 0, css: { maxWidth: MAX_COLUMN_WIDTH } });
                App.createServiceScreen();
                App.createDayScreen();
                App.createTimeScreen();
                App.createNameScreen();
                App.createPhoneScreen();
                App.createDoneScreen();
            endGroup();
        endGroup();
    endGroup();

    App.root.listenTo(window, "popstate", function (self, event) {
        const step = (event.state && event.state.step) || "service";
        App.showStep(step);
    });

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

window.checkViews = {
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
        App.clickRow(App.timeList, App.timeList.getItems()[0].key);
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
    backToDay: function () {
        window.checkViews.time();
        App.btnBack.elem.click();
    },
    backFromDone: function () {
        window.checkViews.done();
        App.btnBack.elem.click();
    },
};
