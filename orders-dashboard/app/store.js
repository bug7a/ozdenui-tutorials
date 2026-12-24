"use strict";

// The orders of the shop, saved in this browser (localStorage) as JSON.
// An order: { id, date, deliveryDate, customer, items: [{ name, count, price }], status, note }
// Dates are local days written as "YYYY-MM-DD". The total of an order is never stored: orderTotal() works it out.

const CURRENCY = "$";
const ORDER_STATUSES = ["new", "ready", "delivered", "cancelled"];
const SALES_DAYS = 30;

const FlowerStore = {};

// *** DAYS:

FlowerStore.toDayKey = function (date) {
    const month = basic.twoDigitFormat(date.getMonth() + 1);
    const day = basic.twoDigitFormat(date.getDate());
    return date.getFullYear() + "-" + month + "-" + day;
};

FlowerStore.todayKey = function () {
    return FlowerStore.toDayKey(new Date());
};

// WHY: new Date(y, m, d) is local time; new Date("YYYY-MM-DD") would be UTC and can land on the day before.
FlowerStore.addDays = function (dayKey, dayCount) {
    const parts = dayKey.split("-").map(Number);
    return FlowerStore.toDayKey(new Date(parts[0], parts[1] - 1, parts[2] + dayCount));
};

FlowerStore.toDate = function (dayKey) {
    const parts = dayKey.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
};

// "Dec 24", with the year when it is not this year: "Dec 24, 2025"
FlowerStore.formatDay = function (dayKey) {
    const date = FlowerStore.toDate(dayKey);
    const format = { month: "short", day: "numeric" };
    if (date.getFullYear() != new Date().getFullYear()) format.year = "numeric";
    return date.toLocaleDateString("en-US", format);
};

// "Thursday, Dec 24", or "Today" / "Tomorrow" / "Yesterday"
FlowerStore.formatLongDay = function (dayKey) {
    const today = FlowerStore.todayKey();
    if (dayKey == today) return "Today";
    if (dayKey == FlowerStore.addDays(today, 1)) return "Tomorrow";
    if (dayKey == FlowerStore.addDays(today, -1)) return "Yesterday";
    const weekday = FlowerStore.toDate(dayKey).toLocaleDateString("en-US", { weekday: "long" });
    return weekday + ", " + FlowerStore.formatDay(dayKey);
};

FlowerStore.isDayKey = function (value) {
    return typeof value == "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
};

// *** MONEY:

FlowerStore.formatMoney = function (amount) {
    const text = amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return CURRENCY + text;
};

FlowerStore.orderTotal = function (order) {
    let total = 0;
    order.items.forEach(function (item) {
        total += item.count * item.price;
    });
    return Math.round(total * 100) / 100;
};

// *** CHECKS:

FlowerStore.isItem = function (item) {
    if (!item || typeof item.name != "string" || item.name.trim() == "") return false;
    if (!Number.isInteger(item.count) || item.count < 1) return false;
    return typeof item.price == "number" && item.price >= 0;
};

FlowerStore.isOrder = function (order) {
    if (!order || typeof order.id != "string") return false;
    if (!FlowerStore.isDayKey(order.date) || !FlowerStore.isDayKey(order.deliveryDate)) return false;
    if (order.deliveryDate < order.date) return false;
    if (typeof order.customer != "string" || order.customer.trim() == "") return false;
    if (!Array.isArray(order.items) || order.items.length == 0) return false;
    if (!order.items.every(FlowerStore.isItem)) return false;
    return ORDER_STATUSES.includes(order.status);
};

FlowerStore.isCounted = function (order) {
    return order.status != "cancelled";
};

// *** A STORE ON ONE STORAGE KEY:

// USAGE: const store = FlowerStore.create("flowerShop.orders.v1");
FlowerStore.create = function (storageKey) {

    const store = { storageKey: storageKey };

    // Bad or missing data gives an empty list; an order that does not pass the checks is left out.
    store.loadOrders = function () {
        const saved = basic.storage.loadOr(storageKey, []);
        if (!Array.isArray(saved)) return [];
        return saved.filter(FlowerStore.isOrder);
    };

    store.saveOrders = function (orderList) {
        return basic.storage.save(storageKey, orderList);
    };

    // USAGE: store.addOrder({ date, deliveryDate, customer, items, status, note })
    store.addOrder = function (order) {
        const newOrder = Object.assign({ id: crypto.randomUUID(), note: "" }, order);
        if (!FlowerStore.isOrder(newOrder)) {
            throw new Error("FlowerStore.addOrder: the order is not complete");
        }
        const orderList = store.loadOrders();
        orderList.push(newOrder);
        store.saveOrders(orderList);
        return newOrder;
    };

    store.getOrder = function (id) {
        return store.loadOrders().find(function (order) { return order.id == id; }) || null;
    };

    // USAGE: store.setStatus(order.id, "delivered") -> the changed order, or null when the id is unknown
    store.setStatus = function (id, status) {
        if (!ORDER_STATUSES.includes(status)) {
            throw new Error("FlowerStore.setStatus: unknown status " + status);
        }
        const orderList = store.loadOrders();
        const order = orderList.find(function (o) { return o.id == id; });
        if (!order) return null;
        order.status = status;
        store.saveOrders(orderList);
        return order;
    };

    store.salesByDay = function (dayCount = SALES_DAYS) {
        return FlowerStore.salesByDay(store.loadOrders(), dayCount);
    };

    store.stats = function (dayCount = SALES_DAYS) {
        return FlowerStore.stats(store.loadOrders(), dayCount);
    };

    return store;

};

// *** NUMBERS OF A LIST OF ORDERS:
// They take the list, so the page reads the orders once and gives the same list to the table, the cards and the chart.

FlowerStore.roundMoney = function (amount) {
    return Math.round(amount * 100) / 100;
};

FlowerStore.sumOrders = function (orders) {
    let total = 0;
    orders.forEach(function (order) {
        total += FlowerStore.orderTotal(order);
    });
    return FlowerStore.roundMoney(total);
};

// The orders that count as sales, taken from firstDay to lastDay (both in).
FlowerStore.countedBetween = function (orders, firstDay, lastDay) {
    return orders.filter(function (order) {
        return FlowerStore.isCounted(order) && order.date >= firstDay && order.date <= lastDay;
    });
};

// The last `dayCount` days, today last: [{ date, total }], 0 for a day with no sales.
// A sale counts on its order date; cancelled orders are left out.
FlowerStore.salesByDay = function (orders, dayCount = SALES_DAYS) {
    const today = FlowerStore.todayKey();
    const totalByDay = {};
    const days = [];
    for (let i = dayCount - 1; i >= 0; i--) {
        const dayKey = FlowerStore.addDays(today, -i);
        totalByDay[dayKey] = 0;
        days.push(dayKey);
    }
    orders.filter(FlowerStore.isCounted).forEach(function (order) {
        if (order.date in totalByDay) totalByDay[order.date] += FlowerStore.orderTotal(order);
    });
    return days.map(function (dayKey) {
        return { date: dayKey, total: FlowerStore.roundMoney(totalByDay[dayKey]) };
    });
};

// { total, count, average } of the last `dayCount` days; average is null with no orders.
FlowerStore.stats = function (orders, dayCount = SALES_DAYS) {
    const today = FlowerStore.todayKey();
    const counted = FlowerStore.countedBetween(orders, FlowerStore.addDays(today, -(dayCount - 1)), today);
    const total = FlowerStore.sumOrders(counted);
    const average = counted.length ? FlowerStore.roundMoney(total / counted.length) : null;
    return { total: total, count: counted.length, average: average };
};

// The orders taken today (cancelled ones left out): { count, total }
FlowerStore.todayOrders = function (orders) {
    const today = FlowerStore.todayKey();
    const counted = FlowerStore.countedBetween(orders, today, today);
    return { count: counted.length, total: FlowerStore.sumOrders(counted) };
};

// The orders not delivered and not cancelled yet: { count, new, ready }
FlowerStore.openOrders = function (orders) {
    const newCount = orders.filter(function (order) { return order.status == "new"; }).length;
    const readyCount = orders.filter(function (order) { return order.status == "ready"; }).length;
    return { count: newCount + readyCount, new: newCount, ready: readyCount };
};

// The income of the last `dayCount` days (today in) and of the `dayCount` days before them.
// change: (current - previous) / previous, or null when the days before had no income.
FlowerStore.compareIncome = function (orders, dayCount = 7) {
    const today = FlowerStore.todayKey();
    const firstDay = FlowerStore.addDays(today, -(dayCount - 1));
    const previousFirstDay = FlowerStore.addDays(firstDay, -dayCount);
    const previousLastDay = FlowerStore.addDays(firstDay, -1);
    const current = FlowerStore.sumOrders(FlowerStore.countedBetween(orders, firstDay, today));
    const previous = FlowerStore.sumOrders(FlowerStore.countedBetween(orders, previousFirstDay, previousLastDay));
    const change = previous > 0 ? (current - previous) / previous : null;
    return { current: current, previous: previous, change: change };
};
