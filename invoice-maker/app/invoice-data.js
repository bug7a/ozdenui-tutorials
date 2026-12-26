"use strict";

// The invoice as data: the example, the totals, and the copy kept in the browser.

const Invoice = {};

// WHY v2: the discount changed its meaning (labor only); an invoice kept by the first version stays under the old key.
Invoice.STORAGE_KEY = "invoice-maker.invoice.v2";
Invoice.SALES_TAX_HUNDREDTHS = 825; // 8.25%, on parts only, not on labor
// The discount is taken off labor only: the parts are paid for by the shop, at their full price.
Invoice.KINDS = [
    { value: "labor", label: "Labor" },
    { value: "part", label: "Part" },
];

Invoice.createExample = function () {
    return {
        shop: {
            name: "Sample Street Bicycles",
            street: "12 Sample Street",
            city: "Springfield",
            phone: "",
            email: "hello@example.com",
        },
        number: "1042",
        date: Invoice.todayText(),
        customer: {
            name: "Nora Field",
            phone: "",
            email: "",
            bike: "Blue city bike",
        },
        lines: [
            { id: 1, description: "New chain", kind: "part", quantity: "1", price: "38.50" },
            { id: 2, description: "Brake pads", kind: "part", quantity: "2", price: "14.25" },
            { id: 3, description: "Repair work, hours", kind: "labor", quantity: "1.5", price: "46" },
        ],
        discount: "10",
        note: "Thank you!",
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

// The money is counted in whole numbers only (the rules: AGENTS.md, "How the invoice is counted").
// WHY: a number with decimals is not exact in a computer: 3.75 x 289.34 came out a hair under 1085.025, and its half
// cent went down. Whole numbers are exact, so half a cent always goes up.

// "38.5" -> 3850 hundredths, "2" -> 200, "" -> 0. A third decimal is rounded, half up ("1.005" -> 101).
Invoice.toHundredths = function (text) {
    const match = String(text).replace(/,/g, "").trim().match(/^(\d*)(?:\.(\d*))?/);
    if (!match || (match[1] === "" && !match[2])) return 0;
    const whole = BigInt(match[1] || "0");
    const decimals = ((match[2] || "") + "000").slice(0, 3);
    const thousandths = whole * 1000n + BigInt(decimals);
    return Number(Invoice.divideHalfUp(thousandths, 10n));
};

// A whole number divided and rounded, half goes up: 12349 / 100 -> 123, 12350 / 100 -> 124. (Never below 0 here.)
Invoice.divideHalfUp = function (amount, divisor) {
    return (amount * 2n + divisor) / (divisor * 2n);
};

Invoice.lineCents = function (line) {
    // hundredths x hundredths = ten-thousandths of a dollar: 100 of them make a cent
    const product = BigInt(Invoice.toHundredths(line.quantity)) * BigInt(Invoice.toHundredths(line.price));
    return Number(Invoice.divideHalfUp(product, 100n));
};

// Every line rounded to the cent, then added; the discount one sum on all the labor, the tax one sum on all the parts.
Invoice.computeTotals = function (data) {
    let laborCents = 0;
    let partsCents = 0;
    data.lines.forEach(function (line) {
        if (line.kind === "part") partsCents += Invoice.lineCents(line);
        else laborCents += Invoice.lineCents(line);
    });

    // percents in hundredths: "12.5" -> 1250; 10000 is 100%
    const discountHundredths = Math.min(Invoice.toHundredths(data.discount), 10000);
    const subtotalCents = laborCents + partsCents;
    const discountCents = Number(Invoice.divideHalfUp(BigInt(laborCents) * BigInt(discountHundredths), 10000n));
    const taxableCents = partsCents;
    const taxCents = Number(Invoice.divideHalfUp(BigInt(taxableCents) * BigInt(Invoice.SALES_TAX_HUNDREDTHS), 10000n));

    return {
        discountPercent: discountHundredths / 100,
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
    return String(Invoice.toHundredths(text) / 100);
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
