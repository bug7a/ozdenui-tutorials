"use strict";

// 40 sample orders over the last 30 days, added on the first open only, so the page has something to show.
// They carry `sample: 1`, so "Clear sample data" removes them and nothing else.

const SAMPLE_ORDER_COUNT = 40;
const SAMPLE_SEEDED_KEY = "flowerShop.seeded";
const SAMPLE_VERSION = 2;

const FlowerSamples = {};

FlowerSamples.products = [
    { name: "Red rose", price: 3.5, maxCount: 24 },
    { name: "White lily", price: 4, maxCount: 12 },
    { name: "Tulip", price: 2, maxCount: 20 },
    { name: "Sunflower", price: 3, maxCount: 10 },
    { name: "Peony", price: 5.5, maxCount: 10 },
    { name: "Hydrangea", price: 6, maxCount: 5 },
    { name: "Orchid in a pot", price: 24, maxCount: 2 },
    { name: "Glass vase", price: 12, maxCount: 1 },
    { name: "Gift wrap", price: 4, maxCount: 1 },
    { name: "Greeting card", price: 2.5, maxCount: 1 },
];

FlowerSamples.customers = [
    "Ada Lindqvist", "Mateo Rossi", "Priya Nair", "Jonas Weber", "Amara Okafor", "Lena Novak",
    "Kenji Tanaka", "Sofia Alvarez", "Noah Bennett", "Elif Kaya", "Omar Haddad", "Grace Kim",
    "Lucas Moreau", "Hana Sato", "Daniel Costa", "Mia Fischer", "Ravi Patel", "Zoe Clarke",
];

FlowerSamples.notes = [
    "", "", "", "", "Ring the bell twice", "Card: Happy birthday!", "Leave with the neighbor", "Call before delivery",
];

// WHY: a fixed seed gives the same samples on every computer, so a count by hand can be compared with the page.
FlowerSamples.createRandom = function (seed) {
    let state = seed;
    return function () {
        state = (state + 0x6D2B79F5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

// The status follows the delivery day: only an order whose day has come can be delivered.
FlowerSamples.pickStatus = function (date, deliveryDate, nextRandom) {
    const today = FlowerStore.todayKey();
    if (nextRandom() < 0.08) return "cancelled";
    if (deliveryDate < today) return "delivered";
    if (deliveryDate == today) return nextRandom() < 0.5 ? "ready" : "delivered";
    if (date == today) return "new";
    return nextRandom() < 0.5 ? "new" : "ready";
};

FlowerSamples.makeItems = function (nextRandom) {
    const itemCount = 1 + Math.floor(nextRandom() * 3);
    const chosen = [];
    while (chosen.length < itemCount) {
        const product = FlowerSamples.products[Math.floor(nextRandom() * FlowerSamples.products.length)];
        if (chosen.some(function (item) { return item.name == product.name; })) continue;
        const count = 1 + Math.floor(nextRandom() * product.maxCount);
        chosen.push({ name: product.name, count: count, price: product.price });
    }
    return chosen;
};

FlowerSamples.makeOrders = function () {
    const nextRandom = FlowerSamples.createRandom(20261224);
    const today = FlowerStore.todayKey();
    const orders = [];
    for (let i = 0; i < SAMPLE_ORDER_COUNT; i++) {
        // WHY: the first 2 orders are from today, so the newest bar of the chart is never empty.
        const daysAgo = i < 2 ? 0 : Math.floor(nextRandom() * SALES_DAYS);
        const date = FlowerStore.addDays(today, -daysAgo);
        const deliveryDate = FlowerStore.addDays(date, Math.floor(nextRandom() * 4));
        const note = FlowerSamples.notes[Math.floor(nextRandom() * FlowerSamples.notes.length)];
        orders.push({
            date: date,
            deliveryDate: deliveryDate,
            customer: FlowerSamples.customers[Math.floor(nextRandom() * FlowerSamples.customers.length)],
            items: FlowerSamples.makeItems(nextRandom),
            status: FlowerSamples.pickStatus(date, deliveryDate, nextRandom),
            note: note,
            sample: 1,
        });
    }
    return orders;
};

// The first open only: an empty store gets the samples once. After that the flag keeps them away,
// also when every order is deleted.
// WHY: version 1 of the samples had delivered orders with a delivery day still to come. A store that still holds
//      them gets the samples of this version once; the orders of the shop stay, and cleared samples stay away.
FlowerSamples.addIfFirstOpen = function (store) {
    const seededVersion = basic.storage.load(SAMPLE_SEEDED_KEY);
    if (seededVersion === null) {
        if (store.loadOrders().length == 0) FlowerSamples.makeOrders().forEach(store.addOrder);
        basic.storage.save(SAMPLE_SEEDED_KEY, SAMPLE_VERSION);
        return 1;
    }
    if (seededVersion < SAMPLE_VERSION && FlowerSamples.countIn(store) > 0) {
        FlowerSamples.clearFrom(store);
        FlowerSamples.makeOrders().forEach(store.addOrder);
    }
    basic.storage.save(SAMPLE_SEEDED_KEY, SAMPLE_VERSION);
    return 0;
};

FlowerSamples.countIn = function (store) {
    return store.loadOrders().filter(function (order) { return order.sample == 1; }).length;
};

FlowerSamples.clearFrom = function (store) {
    const ownOrders = store.loadOrders().filter(function (order) { return order.sample != 1; });
    store.saveOrders(ownOrders);
};
