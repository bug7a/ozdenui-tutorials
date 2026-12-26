"use strict";

// One invoice as data: the example, the totals, and the document (the texts printed on the paper).
// All the invoices, and what the browser keeps: app/invoice-book.js.

const Invoice = {};

Invoice.SALES_TAX_HUNDREDTHS = 825; // 8.25%, on parts only, not on labor
Invoice.TAX_NOTE = "Sales tax of 8.25% is charged on parts only. Labor is not taxed.";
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
    return { id: lastId + 1, description: "", kind: "", quantity: "1", price: "" };
};

// WHY no type at first: a part that was left as labor went out with no tax. "" = not chosen yet.
Invoice.isKindChosen = function (line) {
    return line.kind === "labor" || line.kind === "part";
};

// A line with something written in it, and no type chosen: the invoice can not be printed
Invoice.needsKind = function (line) {
    return !Invoice.isLineEmpty(line) && !Invoice.isKindChosen(line);
};

Invoice.countLinesWithoutKind = function (data) {
    return data.lines.filter(Invoice.needsKind).length;
};

// An empty invoice for the next customer
Invoice.createEmpty = function (number, note) {
    return {
        number: number,
        date: Invoice.todayText(),
        customer: { name: "", phone: "", email: "", bike: "" },
        lines: [{ id: 1, description: "", kind: "", quantity: "1", price: "" }],
        discount: "",
        note: note || "",
    };
};

// "1042" -> "1043", "A-0099" -> "A-0100"
Invoice.nextNumber = function (number) {
    const match = String(number).match(/^(.*?)(\d+)$/);
    if (!match) return number;
    const digits = String(Number(match[2]) + 1).padStart(match[2].length, "0");
    return match[1] + digits;
};

// The number at the end: "A-0099" -> 99; -1: no number
Invoice.numberValue = function (number) {
    const match = String(number).match(/(\d+)$/);
    return match ? Number(match[1]) : -1;
};

Invoice.isLineEmpty = function (line) {
    return String(line.description).trim() === "" && Invoice.toHundredths(line.price) === 0;
};

// *** THE DOCUMENT

Invoice.kindText = function (kind) {
    if (kind === "part") return "Part";
    if (kind === "labor") return "Labor";
    return "Not chosen";
};

// Every text the paper shows, counted and written out. A printed invoice keeps this, and only this: it is never
// counted again, so a later rule or a new address of the shop can not change it.
Invoice.createDocument = function (shop, data) {
    const totals = Invoice.computeTotals(data);
    const money = Invoice.formatMoney;
    const customer = data.customer || {};
    const hasDiscount = totals.discount > 0;

    return {
        number: String(data.number || ""),
        date: Invoice.formatDate(data.date),
        shop: {
            name: String(shop.name || ""),
            street: String(shop.street || ""),
            city: String(shop.city || ""),
            contact: [shop.phone, shop.email].filter(Boolean).join("  ·  "),
        },
        customer: {
            name: String(customer.name || ""),
            phone: String(customer.phone || ""),
            email: String(customer.email || ""),
            bike: String(customer.bike || ""),
        },
        lines: data.lines.filter(function (line) { return !Invoice.isLineEmpty(line); }).map(function (line) {
            return {
                description: String(line.description),
                kind: Invoice.kindText(line.kind),
                quantity: Invoice.formatQuantity(line.quantity),
                price: money(Invoice.toHundredths(line.price) / 100),
                amount: money(Invoice.lineCents(line) / 100),
            };
        }),
        totals: {
            labor: money(totals.labor),
            parts: money(totals.parts),
            subtotal: money(totals.subtotal),
            discountTitle: hasDiscount ? "Discount " + Invoice.formatPercent(totals.discountPercent) + " on labor" : "",
            discount: hasDiscount ? "−" + money(totals.discount) : "",
            taxTitle: "Sales tax 8.25% on " + money(totals.taxable) + " of parts",
            tax: money(totals.tax),
            total: money(totals.total),
        },
        note: String(data.note || ""),
        taxNote: Invoice.TAX_NOTE,
    };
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

// "2026-12-26" -> "12/26/2026"
Invoice.formatShortDate = function (text) {
    const parts = String(text || "").split("-");
    if (parts.length !== 3) return "";
    return parts[1] + "/" + parts[2] + "/" + parts[0];
};
