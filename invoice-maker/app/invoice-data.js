"use strict";

// The invoice as data: the example, the totals, and the copy kept in the browser.

const Invoice = {};

Invoice.STORAGE_KEY = "invoice-maker.invoice";
Invoice.SALES_TAX_RATE = 0.0825; // on parts only, not on labor
Invoice.KINDS = [
    { value: "labor", label: "Labor" },
    { value: "part", label: "Part" },
];

Invoice.createExample = function () {
    return {
        shop: {
            name: "Ozden Cycle Repair",
            street: "418 Elm Street",
            city: "Austin, TX 78704",
            phone: "(512) 555-0147",
            email: "hello@example.com",
        },
        number: "1042",
        date: Invoice.todayText(),
        customer: {
            name: "Maria Lopez",
            phone: "(512) 555-0193",
            email: "maria.lopez@example.com",
            bike: "Trek FX 3, gray",
        },
        lines: [
            { id: 1, description: "Full tune-up", kind: "labor", quantity: "1", price: "85" },
            { id: 2, description: "Shimano 11-speed chain", kind: "part", quantity: "1", price: "34.99" },
            { id: 3, description: "Brake pads, pair", kind: "part", quantity: "2", price: "12.50" },
            { id: 4, description: "Inner tube 700x35c", kind: "part", quantity: "2", price: "8.99" },
            { id: 5, description: "Install tubes", kind: "labor", quantity: "2", price: "10" },
        ],
        discount: "10",
        note: "Thank you! Your repair is guaranteed for 30 days.",
    };
};

Invoice.createLine = function (data) {
    const lastId = data.lines.reduce(function (most, line) { return Math.max(most, line.id); }, 0);
    return { id: lastId + 1, description: "", kind: "labor", quantity: "1", price: "" };
};

// A new invoice for the next customer: the shop stays, the number goes up by one.
Invoice.createNext = function (data) {
    const next = Invoice.createExample();
    next.shop = data.shop;
    next.number = Invoice.nextNumber(data.number);
    next.customer = { name: "", phone: "", email: "", bike: "" };
    next.lines = [{ id: 1, description: "", kind: "labor", quantity: "1", price: "" }];
    next.discount = "";
    next.note = data.note;
    return next;
};

Invoice.nextNumber = function (number) {
    const match = String(number).match(/^(.*?)(\d+)$/);
    if (!match) return number;
    const digits = String(Number(match[2]) + 1).padStart(match[2].length, "0");
    return match[1] + digits;
};

// *** STORAGE

Invoice.load = function () {
    const saved = basic.storage.load(Invoice.STORAGE_KEY);
    if (saved && saved.shop && Array.isArray(saved.lines)) return saved;
    return Invoice.createExample();
};

Invoice.save = function (data) {
    basic.storage.save(Invoice.STORAGE_KEY, data);
};

// *** NUMBERS

Invoice.toNumber = function (text) {
    const value = parseFloat(String(text).replace(/,/g, ""));
    return isFinite(value) ? value : 0;
};

Invoice.toCents = function (amount) {
    return Math.round(amount * 100);
};

Invoice.lineCents = function (line) {
    return Invoice.toCents(Invoice.toNumber(line.quantity) * Invoice.toNumber(line.price));
};

// WHY cents: the totals are added as whole cents, so the paper never shows 0.01 of a rounding.
Invoice.computeTotals = function (data) {
    let laborCents = 0;
    let partsCents = 0;
    data.lines.forEach(function (line) {
        if (line.kind === "part") partsCents += Invoice.lineCents(line);
        else laborCents += Invoice.lineCents(line);
    });

    const discountRate = Math.min(Math.max(Invoice.toNumber(data.discount), 0), 100) / 100;
    const subtotalCents = laborCents + partsCents;
    const discountCents = Math.round(subtotalCents * discountRate);
    const taxableCents = partsCents - Math.round(partsCents * discountRate);
    const taxCents = Math.round(taxableCents * Invoice.SALES_TAX_RATE);

    return {
        discountPercent: discountRate * 100,
        labor: laborCents / 100,
        parts: partsCents / 100,
        subtotal: subtotalCents / 100,
        discount: discountCents / 100,
        taxable: taxableCents / 100,
        tax: taxCents / 100,
        total: (subtotalCents - discountCents + taxCents) / 100,
    };
};

Invoice.moneyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

Invoice.formatMoney = function (amount) {
    return Invoice.moneyFormat.format(amount);
};

Invoice.formatQuantity = function (text) {
    const value = Invoice.toNumber(text);
    return String(Math.round(value * 100) / 100);
};

Invoice.formatPercent = function (value) {
    return String(Math.round(value * 100) / 100) + "%";
};

// *** DATES

Invoice.todayText = function () {
    const now = new Date();
    return now.getFullYear() + "-" + basic.twoDigitFormat(now.getMonth() + 1) + "-" + basic.twoDigitFormat(now.getDate());
};

Invoice.formatDate = function (text) {
    if (!text) return "";
    const parts = String(text).split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    if (isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
};
