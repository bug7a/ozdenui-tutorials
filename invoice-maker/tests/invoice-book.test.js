"use strict";

// The book of invoices: every invoice is kept, and a printed invoice is a document that never changes.
// Run: node --test tests/

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const OLD_KEY = "invoice-maker.invoice.v2";
const BOOK_KEY = "invoice-maker.book.v3";

// The two files of the page, run as the page runs them, with a browser storage of their own
const loadApp = function (storedItems) {
    const items = new Map(Object.entries(storedItems || {}));
    const storage = {
        save: function (key, value) { items.set(key, JSON.stringify(value)); return 1; },
        load: function (key) { return items.has(key) ? JSON.parse(items.get(key)) : null; },
    };
    const context = vm.createContext({
        Intl: Intl,
        Date: Date,
        basic: { storage: storage, twoDigitFormat: function (n) { return String(n).padStart(2, "0"); } },
    });
    ["invoice-data.js", "invoice-book.js"].forEach(function (name) {
        const file = path.join(__dirname, "..", "app", name);
        vm.runInContext(fs.readFileSync(file, "utf8"), context, { filename: file });
    });
    vm.runInContext("globalThis.Invoice = Invoice; globalThis.Book = Book;", context);
    return { Invoice: context.Invoice, Book: context.Book, items: items };
};

// An invoice as the version before kept it: one invoice with its shop
const OLD_INVOICE = {
    shop: { name: "Sample Street Bicycles", street: "12 Sample Street", city: "Springfield", phone: "", email: "hello@example.com" },
    number: "1042",
    date: "2026-12-26",
    customer: { name: "Nora Field", phone: "", email: "", bike: "Blue city bike" },
    lines: [
        { id: 1, description: "New chain", kind: "part", quantity: "1", price: "38.50" },
        { id: 2, description: "Brake pads", kind: "part", quantity: "2", price: "14.25" },
        { id: 3, description: "Repair work, hours", kind: "labor", quantity: "1.5", price: "46" },
    ],
    discount: "10",
    note: "Thank you!",
};

const plain = function (value) { return JSON.parse(JSON.stringify(value)); };

test("the invoice of the version before is in the book, and its old copy stays as it was", function () {
    const oldText = JSON.stringify(OLD_INVOICE);
    const app = loadApp({ [OLD_KEY]: oldText });
    const book = app.Book.load();
    app.Book.save(book);

    assert.equal(book.invoices.length, 1);
    const record = book.invoices[0];
    assert.equal(record.printed, null);
    assert.equal(record.data.customer.name, "Nora Field");
    assert.deepEqual(plain(record.data.lines), OLD_INVOICE.lines);
    assert.deepEqual(plain(book.shop), OLD_INVOICE.shop);
    assert.equal(app.Book.documentOf(book, record).totals.total, "$134.63");
    assert.equal(app.items.get(OLD_KEY), oldText);
    assert.ok(app.items.has(BOOK_KEY));
});

test("a printed invoice never changes: not by typing, not by a new address, not by a new rule", function () {
    const app = loadApp({ [OLD_KEY]: JSON.stringify(OLD_INVOICE) });
    const book = app.Book.load();
    const record = book.invoices[0];
    const dataOfTheForm = record.data; // what the form was typing into
    app.Book.markPrinted(book, record);
    const printedText = JSON.stringify(app.Book.documentOf(book, record));

    // typing into the form that still holds the old data
    dataOfTheForm.customer.name = "Someone Else";
    dataOfTheForm.lines[0].price = "99";
    // a new address of the shop
    book.shop.street = "99 New Street";
    // a new rule in a later version: the totals are counted another way
    app.Invoice.computeTotals = function () {
        return { discountPercent: 50, labor: 1, parts: 2, subtotal: 3, discount: 4, taxable: 5, tax: 6, total: 7 };
    };

    assert.equal(JSON.stringify(app.Book.documentOf(book, record)), printedText);
    const document = app.Book.documentOf(book, record);
    assert.equal(document.customer.name, "Nora Field");
    assert.equal(document.shop.street, "12 Sample Street");
    assert.equal(document.totals.total, "$134.63");
    assert.equal(app.Book.listRow(book, record).total, "$134.63");
});

test("a printed invoice is kept the same through the storage of the browser", function () {
    const app = loadApp({ [OLD_KEY]: JSON.stringify(OLD_INVOICE) });
    const book = app.Book.load();
    app.Book.markPrinted(book, book.invoices[0]);
    app.Book.save(book);
    const printedText = JSON.stringify(book.invoices[0].printed);

    const again = loadApp(Object.fromEntries(app.items));
    const loaded = again.Book.load();
    assert.equal(JSON.stringify(loaded.invoices[0].printed), printedText);
});

test("a second print changes nothing", function () {
    const app = loadApp({ [OLD_KEY]: JSON.stringify(OLD_INVOICE) });
    const book = app.Book.load();
    const record = book.invoices[0];
    app.Book.markPrinted(book, record);
    const first = JSON.stringify(record.printed);
    book.shop.street = "99 New Street";
    app.Book.markPrinted(book, record);
    assert.equal(JSON.stringify(record.printed), first);
});

test("New keeps the invoice before it, and gets the next number", function () {
    const app = loadApp({ [OLD_KEY]: JSON.stringify(OLD_INVOICE) });
    const book = app.Book.load();
    const next = app.Book.addNew(book, "Thank you!");
    assert.equal(book.invoices.length, 2);
    assert.equal(next.data.number, "1043");
    assert.equal(next.data.customer.name, "");
    assert.equal(book.invoices[0].data.customer.name, "Nora Field");
});

test("a copy of a printed invoice is a draft with a new number, and the printed one stays", function () {
    const app = loadApp({ [OLD_KEY]: JSON.stringify(OLD_INVOICE) });
    const book = app.Book.load();
    const original = book.invoices[0];
    app.Book.markPrinted(book, original);
    const printedText = JSON.stringify(original.printed);

    const copy = app.Book.addCopy(book, original);
    copy.data.lines[0].price = "40";

    assert.equal(copy.printed, null);
    assert.equal(copy.data.number, "1043");
    assert.equal(copy.data.customer.name, "Nora Field");
    assert.equal(JSON.stringify(original.printed), printedText);
    assert.equal(original.data.lines[0].price, "38.50");
});

test("the list: the newest on top, with number, customer, date and total", function () {
    const app = loadApp({ [OLD_KEY]: JSON.stringify(OLD_INVOICE) });
    const book = app.Book.load();
    app.Book.markPrinted(book, book.invoices[0]);
    const second = app.Book.addNew(book, "");
    second.data.customer.name = "Sam Rivers";
    second.data.date = "2026-12-27";

    const rows = app.Book.listRows(book);
    assert.deepEqual(plain(rows.map(function (row) { return row.number; })), ["1043", "1042"]);
    assert.equal(rows[0].customer, "Sam Rivers");
    assert.equal(rows[0].date, "12/27/2026");
    assert.equal(rows[0].status, "Draft");
    assert.equal(rows[1].customer, "Nora Field");
    assert.equal(rows[1].total, "$134.63");
    assert.equal(rows[1].status, "Printed");
});

test("with nothing kept in the browser, the book starts with the example", function () {
    const app = loadApp({});
    const book = app.Book.load();
    assert.equal(book.invoices.length, 1);
    assert.equal(app.Book.documentOf(book, book.invoices[0]).totals.total, "$134.63");
});
