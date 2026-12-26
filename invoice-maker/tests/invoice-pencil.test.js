"use strict";

// A second way to count an invoice: the way of the shop owner with a pencil. Only whole numbers (cents and
// hundredths), nothing taken from the code of the app. 100,000 made-up invoices are counted both ways, and every
// amount printed on the paper must be the same.
//
// The rules (AGENTS.md, "How the invoice is counted"):
// - every line: how many x the price of one, rounded to the cent, half a cent goes up;
// - the lines are added: labor and parts;
// - the discount: one sum, a percent of all the labor, rounded to the cent, half a cent up;
// - the tax: one sum, 8.25% of all the parts, rounded to the cent, half a cent up;
// - total = labor + parts - discount + tax.
//
// Run: node --test tests/         Other invoices: INVOICE_SEED=7 node --test tests/

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const INVOICE_COUNT = 100000;
const SEED = Number(process.env.INVOICE_SEED || 20261226);
const TAX_BASIS_POINTS = 825; // 8.25% = 825 / 10000

// *** THE APP (only its output is used)

const loadApp = function () {
    const file = path.join(__dirname, "..", "app", "invoice-data.js");
    const code = fs.readFileSync(file, "utf8") + "\nglobalThis.Invoice = Invoice;";
    const context = vm.createContext({
        Intl: Intl,
        basic: { twoDigitFormat: function (n) { return String(n).padStart(2, "0"); } },
    });
    vm.runInContext(code, context, { filename: file });
    return context.Invoice;
};

const appPaper = function (Invoice, invoice) {
    const totals = Invoice.computeTotals(invoice);
    return {
        lines: invoice.lines.map(function (line) { return Invoice.formatMoney(Invoice.lineCents(line) / 100); }),
        labor: Invoice.formatMoney(totals.labor),
        parts: Invoice.formatMoney(totals.parts),
        discount: Invoice.formatMoney(totals.discount),
        tax: Invoice.formatMoney(totals.tax),
        total: Invoice.formatMoney(totals.total),
    };
};

// *** THE PENCIL (whole numbers only)

// "38.5" -> 3850 hundredths, "2" -> 200, "" -> 0. The fields of the app give at most two decimals.
const pencilHundredths = function (text) {
    const written = String(text).replace(/,/g, "").trim();
    if (written === "") return 0;
    const pieces = written.split(".");
    const whole = pieces[0] === "" ? 0 : parseInt(pieces[0], 10);
    const decimals = ((pieces[1] || "") + "00").slice(0, 2);
    return whole * 100 + parseInt(decimals, 10);
};

// Divide and round to a whole number, half goes up: 12345 / 100 -> 123, 12350 / 100 -> 124.
const pencilDivide = function (amount, divisor) {
    const rest = amount % divisor;
    const quotient = (amount - rest) / divisor;
    return (rest * 2 >= divisor) ? quotient + 1 : quotient;
};

const pencilLineCents = function (line) {
    // hundredths x hundredths = ten-thousandths of a dollar; a cent is 100 of them
    return pencilDivide(pencilHundredths(line.quantity) * pencilHundredths(line.price), 100);
};

const pencilMoney = function (cents) {
    const dollars = String((cents - cents % 100) / 100);
    const centsText = String(cents % 100).padStart(2, "0");
    const groups = dollars.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "$" + groups + "." + centsText;
};

const pencilPaper = function (invoice) {
    let laborCents = 0;
    let partsCents = 0;
    const lines = invoice.lines.map(function (line) {
        const cents = pencilLineCents(line);
        if (line.kind === "part") partsCents += cents;
        else laborCents += cents;
        return pencilMoney(cents);
    });

    // percent in hundredths: "12.5" -> 1250; 10000 is 100%
    const discountHundredths = Math.min(pencilHundredths(invoice.discount), 10000);
    const discountCents = pencilDivide(laborCents * discountHundredths, 10000);
    const taxCents = pencilDivide(partsCents * TAX_BASIS_POINTS, 10000);

    return {
        lines: lines,
        labor: pencilMoney(laborCents),
        parts: pencilMoney(partsCents),
        discount: pencilMoney(discountCents),
        tax: pencilMoney(taxCents),
        total: pencilMoney(laborCents + partsCents - discountCents + taxCents),
    };
};

// *** THE MADE-UP INVOICES

// WHY a seeded random: the same 100,000 invoices at every run, so a failure can be found again.
const createRandom = function (seed) {
    let state = seed >>> 0;
    return function () {
        state = (state + 0x6D2B79F5) >>> 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
};

const createInvoices = function (count, seed) {
    const random = createRandom(seed);
    const between = function (low, high) { return low + Math.floor(random() * (high - low + 1)); };
    const pick = function (list) { return list[between(0, list.length - 1)]; };

    // A number as the field gives it: "2", "1.5", "38.50", "0.33"
    const written = function (hundredths) {
        const whole = Math.floor(hundredths / 100);
        const decimals = hundredths % 100;
        const style = between(0, 2);
        if (decimals === 0 && style === 0) return String(whole);
        if (decimals % 10 === 0 && style === 1) return whole + "." + (decimals / 10);
        return whole + "." + String(decimals).padStart(2, "0");
    };

    const createQuantity = function () {
        const kind = between(0, 9);
        if (kind < 4) return written(between(1, 5) * 100); // 1 to 5 pieces
        if (kind < 7) return written(between(1, 16) * 25); // quarter hours
        if (kind < 9) return written(between(1, 999)); // any two decimals: 0.33 hours
        return pick(["", "0"]);
    };

    const createPrice = function () {
        const kind = between(0, 9);
        if (kind < 3) return written(between(1, 200) * 5); // ends with 0 or 5 cents
        if (kind < 9) return written(between(1, 99999)); // up to $999.99
        return pick(["", "0"]);
    };

    const createDiscount = function () {
        const kind = between(0, 9);
        if (kind < 3) return "";
        if (kind < 7) return pick(["5", "10", "15", "20", "12.5", "7.5"]);
        if (kind < 9) return written(between(1, 10000)); // any percent with two decimals
        return pick(["0", "100", "150"]);
    };

    const invoices = [];
    for (let i = 0; i < count; i++) {
        const lines = [];
        const lineCount = between(1, 8);
        for (let j = 0; j < lineCount; j++) {
            lines.push({ id: j + 1, kind: pick(["labor", "part"]), quantity: createQuantity(), price: createPrice() });
        }
        invoices.push({ lines: lines, discount: createDiscount() });
    }
    return invoices;
};

// *** THE TESTS

test("the pencil counts the invoice worked out on paper", function () {
    const paperInvoice = {
        lines: [
            { kind: "part", quantity: "1", price: "38.50" },
            { kind: "part", quantity: "2", price: "14.25" },
            { kind: "labor", quantity: "1.5", price: "46" },
        ],
        discount: "10",
    };
    const paper = pencilPaper(paperInvoice);
    assert.equal(paper.parts, "$67.00");
    assert.equal(paper.labor, "$69.00");
    assert.equal(paper.discount, "$6.90");
    assert.equal(paper.tax, "$5.53");
    assert.equal(paper.total, "$134.63");
});

test("the pencil rounds half a cent up", function () {
    assert.equal(pencilLineCents({ quantity: "1.5", price: "20.45" }), 3068);
    assert.equal(pencilLineCents({ quantity: "0.5", price: "35.05" }), 1753);
    assert.equal(pencilDivide(16500, 10000), 2); // 1.65 -> 2
    assert.equal(pencilDivide(14999, 10000), 1); // 1.4999 -> 1
    assert.equal(pencilDivide(200 * TAX_BASIS_POINTS, 10000), 17); // tax of $2.00 is 16.5 cents
    assert.equal(pencilMoney(123456789), "$1,234,567.89");
});

test(INVOICE_COUNT.toLocaleString("en-US") + " made-up invoices: the app and the pencil print the same amounts", function (t) {
    const Invoice = loadApp();
    const invoices = createInvoices(INVOICE_COUNT, SEED);
    let differentCount = 0;
    let firstDifferent = null;

    invoices.forEach(function (invoice) {
        const app = appPaper(Invoice, invoice);
        const pencil = pencilPaper(invoice);
        if (JSON.stringify(app) === JSON.stringify(pencil)) return;
        differentCount++;
        if (!firstDifferent) firstDifferent = { invoice: invoice, app: app, pencil: pencil };
    });

    t.diagnostic("seed " + SEED + ": " + differentCount + " of " + INVOICE_COUNT + " invoices are different");
    if (firstDifferent) t.diagnostic("the first one: " + JSON.stringify(firstDifferent));
    assert.equal(differentCount, 0);
});
