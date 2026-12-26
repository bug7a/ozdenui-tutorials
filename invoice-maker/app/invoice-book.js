"use strict";

// All the invoices of the shop, kept in the browser. An invoice is a draft until it is printed. A printed invoice is a
// document: its texts were written out when it was printed (Invoice.createDocument) and are never counted or changed
// again. To change one, a copy with a new number is made.

const Book = {};

Book.STORAGE_KEY = "invoice-maker.book.v3";
// WHY the old keys are only read, never written or removed: what an earlier version kept stays in the browser as it is.
Book.OLD_INVOICE_KEY = "invoice-maker.invoice.v2";
Book.FIRST_NUMBER = "1001";

// *** STORAGE

Book.load = function () {
    const saved = basic.storage.load(Book.STORAGE_KEY);
    if (Book.isValid(saved)) return saved;
    return Book.createFromOld(basic.storage.load(Book.OLD_INVOICE_KEY));
};

// 1: kept, 0: the browser did not keep it (its storage is full or closed)
Book.save = function (book) {
    return basic.storage.save(Book.STORAGE_KEY, book);
};

Book.isValid = function (book) {
    return Boolean(book && book.shop && Array.isArray(book.invoices) && book.invoices.length > 0);
};

// The first book: the invoice of the version before (it was a draft there), or the example.
Book.createFromOld = function (oldInvoice) {
    const isOldValid = Boolean(oldInvoice && oldInvoice.shop && Array.isArray(oldInvoice.lines));
    const source = isOldValid ? oldInvoice : Invoice.createExample();
    const book = { version: 3, shop: Book.clone(source.shop), invoices: [], openId: "", nextSequence: 1 };
    const record = Book.addRecord(book, Book.invoiceDataOf(source));
    book.openId = record.id;
    return book;
};

Book.clone = function (value) {
    return JSON.parse(JSON.stringify(value));
};

// Only the parts of one invoice (the shop belongs to the book)
Book.invoiceDataOf = function (source) {
    return Book.clone({
        number: source.number,
        date: source.date,
        customer: source.customer,
        lines: source.lines,
        discount: source.discount,
        note: source.note,
    });
};

// *** THE INVOICES

Book.addRecord = function (book, data) {
    const record = {
        id: "invoice-" + book.nextSequence,
        sequence: book.nextSequence,
        createdAt: new Date().toISOString(),
        data: data,
        printed: null,
    };
    book.nextSequence += 1;
    book.invoices.push(record);
    return record;
};

Book.find = function (book, id) {
    return book.invoices.find(function (record) { return record.id === id; }) || null;
};

Book.isPrinted = function (record) {
    return Boolean(record && record.printed);
};

// The next free number: one more than the biggest number of the book
Book.nextNumber = function (book) {
    let biggest = null;
    book.invoices.forEach(function (record) {
        const value = Invoice.numberValue(record.data.number);
        if (value < 0) return;
        if (!biggest || value > Invoice.numberValue(biggest)) biggest = record.data.number;
    });
    return biggest ? Invoice.nextNumber(biggest) : Book.FIRST_NUMBER;
};

Book.addNew = function (book, note) {
    return Book.addRecord(book, Invoice.createEmpty(Book.nextNumber(book), note));
};

// A copy of any invoice, printed or not: a new number, the date of today, a draft
Book.addCopy = function (book, source) {
    const data = Book.clone(source.data);
    data.number = Book.nextNumber(book);
    data.date = Invoice.todayText();
    return Book.addRecord(book, data);
};

// What the paper shows: the stored document of a printed invoice, or the document of a draft counted now
Book.documentOf = function (book, record) {
    if (Book.isPrinted(record)) return record.printed.document;
    return Invoice.createDocument(book.shop, record.data);
};

// Printing makes the invoice a document. A second print changes nothing.
Book.markPrinted = function (book, record) {
    if (Book.isPrinted(record)) return;
    // WHY the clones: nothing that is still linked to the form or the shop can reach the document
    record.data = Book.clone(record.data);
    record.printed = {
        printedAt: new Date().toISOString(),
        document: Book.clone(Invoice.createDocument(book.shop, record.data)),
    };
};

// *** THE LIST

// The newest on top
Book.listRows = function (book) {
    return book.invoices.slice().sort(function (a, b) { return b.sequence - a.sequence; }).map(function (record) {
        return Book.listRow(book, record);
    });
};

Book.listRow = function (book, record) {
    const document = Book.documentOf(book, record);
    return {
        id: record.id,
        number: document.number,
        customer: document.customer.name,
        date: Invoice.formatShortDate(record.data.date),
        total: document.totals.total,
        status: Book.isPrinted(record) ? "Printed" : "Draft",
    };
};
