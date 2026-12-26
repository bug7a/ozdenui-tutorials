"use strict";

// The totals of the invoice, checked against an invoice worked out on paper by the shop owner.
// Run: node --test tests/

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// WHY vm: invoice-data.js is a script of the page (no exports); it is run here as the page runs it.
const loadInvoice = function () {
    const file = path.join(__dirname, "..", "app", "invoice-data.js");
    const code = fs.readFileSync(file, "utf8") + "\nglobalThis.Invoice = Invoice;";
    const context = vm.createContext({
        Intl: Intl,
        basic: { twoDigitFormat: function (n) { return String(n).padStart(2, "0"); } },
    });
    vm.runInContext(code, context, { filename: file });
    return context.Invoice;
};

const Invoice = loadInvoice();

// The invoice on paper: a chain 1 x 38.50, brake pads 2 x 14.25 (parts, 67.00),
// work 1.5 hours x 46.00 (69.00), 10% off the work only (6.90), 8.25% tax on the parts (5.53), total 134.63.
const PAPER_INVOICE = {
    lines: [
        { id: 1, description: "New chain", kind: "part", quantity: "1", price: "38.50" },
        { id: 2, description: "Brake pads", kind: "part", quantity: "2", price: "14.25" },
        { id: 3, description: "Repair work, hours", kind: "labor", quantity: "1.5", price: "46" },
    ],
    discount: "10",
};

const PAPER_TOTALS = {
    parts: "$67.00",
    labor: "$69.00",
    discount: "$6.90",
    tax: "$5.53",
    total: "$134.63",
};

const formattedTotals = function (data) {
    const totals = Invoice.computeTotals(data);
    return {
        parts: Invoice.formatMoney(totals.parts),
        labor: Invoice.formatMoney(totals.labor),
        discount: Invoice.formatMoney(totals.discount),
        tax: Invoice.formatMoney(totals.tax),
        total: Invoice.formatMoney(totals.total),
    };
};

test("the invoice worked out on paper gives the same totals", function () {
    assert.deepEqual(formattedTotals(PAPER_INVOICE), PAPER_TOTALS);
});

test("the example of the app is that invoice", function () {
    const example = Invoice.createExample();
    assert.deepEqual(formattedTotals(example), PAPER_TOTALS);
    assert.equal(example.customer.name, "Nora Field");
    assert.equal(example.customer.bike, "Blue city bike");
    assert.equal(example.shop.name, "Sample Street Bicycles");
    assert.equal(example.shop.street, "12 Sample Street");
    assert.equal(example.shop.city, "Springfield");
    assert.equal(example.shop.email, "hello@example.com");
});

test("the discount never comes off the parts", function () {
    const partsOnly = { lines: [PAPER_INVOICE.lines[0], PAPER_INVOICE.lines[1]], discount: "10" };
    const totals = formattedTotals(partsOnly);
    assert.equal(totals.discount, "$0.00");
    assert.equal(totals.tax, "$5.53");
    assert.equal(totals.total, "$72.53");
});

test("labor is never taxed", function () {
    const laborOnly = { lines: [PAPER_INVOICE.lines[2]], discount: "10" };
    const totals = formattedTotals(laborOnly);
    assert.equal(totals.tax, "$0.00");
    assert.equal(totals.total, "$62.10");
});
