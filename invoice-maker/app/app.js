"use strict";

// Invoice maker: the form at the left, the paper at the right, painted while you type. Every invoice is kept in the
// book (app/invoice-book.js); a printed one is a document and never changes.

const App = {};

App.INK = "#004225"; // racing green
App.DANGER = "#B3261E";
App.DESK_COLOR = "#E6EAE7";
App.FORM_WIDTH = 460;
App.NARROW_WIDTH = 900; // px: under it the form and the paper take turns
App.PAPER_SPACE = 48; // px around the sheets on the desk
App.SAVE_DELAY = 300; // ms after the last key
App.LIST_SEARCH_HEIGHT = 28;
App.LIST_PADDING = [16, 16];
App.LIST_GAP = 12;
App.COLUMN = { number: 56, date: 96, total: 92, status: 74 };

App.LINE_SIGHT_SPACE = 24; // px: a row nearer than this to the edge of the paper area is not in sight
App.BLOCKED_PRINT_CLASS = "invoice-print-blocked";

App.saveTimer = null;
App.activeLine = null; // the line being written
App.isPrintWarningShown = 0;
App.isPaperShown = 0; // a narrow window: the paper in place of the form
App.view = "form"; // "form" (a draft), "document" (a printed invoice) or "list"

// *** SAVING

App.save = function () {
    const isSaved = Book.save(App.book);
    App.boxSaveWarning.visible = isSaved ? 0 : 1;
};

App.saveSoon = function () {
    App.saveTimer = waitAndRun(App.saveTimer, App.save, App.SAVE_DELAY);
};

// *** THE OPEN INVOICE

// The draft was changed in the form
App.changed = function () {
    if (Book.isPrinted(App.current)) return;
    Form.paint();
    App.paintPaper();
    App.paintPrintWarning();
    if (App.activeLine) App.scrollPaperToLine(App.activeLine);
    App.lblTitle.plainText = "Invoice " + App.current.data.number;
    App.table.updateRow(Book.listRow(App.book, App.current));
    App.saveSoon();
};

App.paintPaper = function () {
    Paper.paint(Book.documentOf(App.book, App.current));
};

// The line being written is shown on the paper: the paper scrolls to its row when the row is not in sight.
App.showLineOnPaper = function (line) {
    App.activeLine = line;
    App.scrollPaperToLine(line);
};

App.scrollPaperToLine = function (line) {
    const lines = App.current.data.lines;
    if (lines.indexOf(line) < 0 || Invoice.isLineEmpty(line)) return;
    const shownBefore = lines.slice(0, lines.indexOf(line)).filter(function (other) { return !Invoice.isLineEmpty(other); }).length;
    const row = Paper.rowPool[shownBefore];
    if (!row || !row.visible) return;

    const areaRect = App.paperArea.elem.getBoundingClientRect();
    const rowRect = row.elem.getBoundingClientRect();
    if (areaRect.height === 0) return;
    const isInSight = rowRect.top >= areaRect.top + App.LINE_SIGHT_SPACE && rowRect.bottom <= areaRect.bottom - App.LINE_SIGHT_SPACE;
    if (isInSight) return;
    const target = App.paperArea.getScrollTop() + (rowRect.top - areaRect.top) - areaRect.height / 3;
    App.paperArea.setScrollTop(Math.max(0, target));
};

// *** PRINTING WAITS FOR THE TYPE OF EVERY LINE

App.isPrintBlocked = function () {
    return !Book.isPrinted(App.current) && Invoice.countLinesWithoutKind(App.current.data) > 0;
};

// The Print button was pressed while a line has no type: the first such line is shown
App.showPrintBlocked = function () {
    App.isPrintWarningShown = 1;
    App.paintPrintWarning();
    if (App.view !== "form") App.showView("form");
    const line = App.current.data.lines.find(Invoice.needsKind);
    if (line) App.formArea.scrollToObject(Form.lines[line.id]);
};

App.paintPrintWarning = function () {
    const count = Book.isPrinted(App.current) ? 0 : Invoice.countLinesWithoutKind(App.current.data);
    if (count === 0) App.isPrintWarningShown = 0;
    App.boxPrintWarning.visible = App.isPrintWarningShown ? 1 : 0;
    App.lblPrintWarning.text = "Not printed: choose Labor or Part on " + (count === 1 ? "1 line" : count + " lines") + ".";
};

App.openInvoice = function (id) {
    const record = Book.find(App.book, id);
    if (!record) return;
    App.current = record;
    App.activeLine = null;
    App.isPrintWarningShown = 0;
    App.book.openId = id;
    if (!Book.isPrinted(record)) Form.load(record.data);
    App.paintPaper();
    App.paintPrintWarning();
    App.showView(Book.isPrinted(record) ? "document" : "form");
    App.save();
};

App.startNewInvoice = function () {
    const record = Book.addNew(App.book, App.current.data.note);
    App.table.setRows(Book.listRows(App.book));
    App.openInvoice(record.id);
    App.formArea.scrollToTop();
    Form.fldCustomerName.input.focus();
};

App.copyInvoice = function () {
    const record = Book.addCopy(App.book, App.current);
    App.table.setRows(Book.listRows(App.book));
    App.openInvoice(record.id);
    App.formArea.scrollToTop();
    Form.fldCustomerName.input.focus();
};

// From now on the open invoice is a document
App.markPrinted = function () {
    if (Book.isPrinted(App.current)) return;
    Book.markPrinted(App.book, App.current);
    App.save();
    App.paintPaper();
    App.table.updateRow(Book.listRow(App.book, App.current));
    if (App.view !== "list") App.showView("document");
};

// *** THE VIEWS OF THE LEFT COLUMN

App.showView = function (view) {
    App.view = view;
    const isPrinted = Book.isPrinted(App.current);
    App.formArea.visible = (view === "form") ? 1 : 0;
    App.documentArea.visible = (view === "document") ? 1 : 0;
    App.listGroup.visible = (view === "list") ? 1 : 0;

    App.btnList.setLabelText(view === "list" ? "Back" : "Invoices");
    App.btnPrint.visible = (view === "list") ? 0 : 1;
    App.btnPrint.setLabelText(isPrinted ? "Print again" : "Print");
    App.btnPrint.setAsk(isPrinted ? "" : "Click again to print. A printed invoice can never change.");

    if (view === "list") {
        App.lblTitle.plainText = "All invoices";
        App.table.select(App.current.id, 1);
        App.searchList.focus();
        return;
    }
    App.lblTitle.plainText = "Invoice " + App.current.data.number;
    if (view === "document") App.paintDocumentView();
};

App.toggleList = function () {
    if (App.view !== "list") {
        App.showView("list");
        return;
    }
    App.showView(Book.isPrinted(App.current) ? "document" : "form");
};

App.paintDocumentView = function () {
    const document = App.current.printed.document;
    const printedAt = new Date(App.current.printed.printedAt);
    const dateText = printedAt.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const timeText = printedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    App.lblDocumentTitle.plainText = "Invoice No. " + document.number + (document.customer.name ? ", " + document.customer.name : "");
    App.lblDocumentPrinted.plainText = "Printed on " + dateText + " at " + timeText + ". Total due " + document.totals.total + ".";
};

App.refreshLayout = function () {
    const isNarrow = page.width < App.NARROW_WIDTH;
    App.formPane.width = isNarrow ? "100%" : App.FORM_WIDTH;
    App.formPane.visible = (isNarrow && App.isPaperShown) ? 0 : 1;
    App.paperPane.visible = (!isNarrow || App.isPaperShown) ? 1 : 0;
    App.btnShowPaper.visible = isNarrow ? 1 : 0;
    App.barPaper.visible = isNarrow ? 1 : 0;

    const paperRoom = isNarrow ? page.width : page.width - App.FORM_WIDTH;
    Paper.fitTo(paperRoom - App.PAPER_SPACE * 2);
};

App.showPaper = function (isShown) {
    App.isPaperShown = isShown;
    App.refreshLayout();
};

// *** PRINT

// WHY: every basic.js object is placed absolutely in boxes that cut their content, so a printed page would show
// only the part of the sheets on the screen. For the print the sheets go to the body alone, at their real size, and
// every sheet is one page of paper (the sheets are cut by Paper.paginate(), not by the printer).
App.addPrintRules = function () {
    const stack = "." + Paper.PRINT_CLASS;
    const sheet = "." + Paper.SHEET_CLASS;
    basic.addCss("invoice-print", [
        "@page { size: letter; margin: 0; }",
        "@media print {",
        "  html, body { overflow: visible !important; height: auto !important; background: white !important; }",
        "  body > *:not(" + stack + "):not(." + App.BLOCKED_PRINT_CLASS + ") { display: none !important; }",
        "  ." + App.BLOCKED_PRINT_CLASS + " { display: block !important; padding: 1in; font: 18px opensans, sans-serif; color: " + App.DANGER + "; }",
        "  " + stack + " { position: static !important; zoom: 1 !important; display: block !important; margin: 0 !important; padding: 0 !important; }",
        "  " + sheet + " { position: relative !important; left: 0 !important; top: 0 !important; margin: 0 !important; box-shadow: none !important;",
        "    width: 8.5in !important; height: 11in !important; break-inside: avoid; -webkit-print-color-adjust: exact; print-color-adjust: exact; }",
        "  " + sheet + " ~ " + sheet + " { break-before: page; }",
        "}",
    ].join("\n"));

    basic.addCss("invoice-print-blocked", "." + App.BLOCKED_PRINT_CLASS + " { display: none; }");

    const holder = { parent: null, next: null, blockedNote: null };
    window.addEventListener("beforeprint", function () {
        if (holder.parent || holder.blockedNote) return;
        // WHY a note of the browser's own: the print keys of the browser can not be stopped, so the printer gets this
        // note in place of the invoice, and the invoice stays a draft
        if (App.isPrintBlocked()) {
            holder.blockedNote = document.createElement("div");
            holder.blockedNote.className = App.BLOCKED_PRINT_CLASS;
            holder.blockedNote.textContent = "Not printed: choose Labor or Part on every line of invoice " + App.current.data.number + " first.";
            document.body.appendChild(holder.blockedNote);
            App.showPrintBlocked();
            return;
        }
        // WHY here and not in the button: a print with the keys of the browser (Cmd / Ctrl + P) is a print too
        App.markPrinted();
        App.paperPane.visible = 1; // WHY: in a narrow window the sheets may be hidden, and a hidden sheet can not be measured
        Paper.paginate();
        holder.parent = Paper.stack.elem.parentNode;
        holder.next = Paper.stack.elem.nextSibling;
        document.body.appendChild(Paper.stack.elem);
    });
    window.addEventListener("afterprint", function () {
        if (holder.blockedNote) {
            holder.blockedNote.remove();
            holder.blockedNote = null;
        }
        if (!holder.parent) return;
        holder.parent.insertBefore(Paper.stack.elem, holder.next);
        holder.parent = null;
        App.refreshLayout();
    });
};

// *** OBJECT VIEW

App.createFormPane = function () {
    // GROUP: The left column: the bar, then the form, the printed invoice or the list
    App.formPane = VGroup({ width: App.FORM_WIDTH, height: "100%", align: "left top", color: "white", border: [0, 0, 1, 0], borderColor: Black(0.12), css: { flexShrink: "0" } });

        // GROUP: The bar
        HGroup({ width: "100%", height: 64, align: "left center", gap: 8, padding: [24, 0, 16, 0], border: [0, 0, 0, 1], borderColor: Black(0.12), clipContent: 0, css: { flexShrink: "0" } });
            App.lblTitle = Label({ text: "", width: 0, grow: 1, fontSize: 16, bold: 1, textColor: App.INK, ellipsis: 1, css: { minWidth: "0px" } });
            App.btnShowPaper = SmartButton({ styleName: Form.LOOK, labelText: "Paper", onClick: function () { App.showPaper(1); } });
            App.btnList = SmartButton({ styleName: Form.LOOK, labelText: "Invoices", onClick: App.toggleList });
            SmartButton({ styleName: Form.LOOK, labelText: "New", iconFile: Form.ICON_NEW, onClick: App.startNewInvoice });
            App.btnPrint = SmartButton({ styleName: Form.LOOK, tone: Form.LOOK, labelText: "Print", iconFile: Form.ICON_PRINT,
                onBeforeClick: function () {
                    if (!App.isPrintBlocked()) return true;
                    App.showPrintBlocked();
                    return false;
                },
                onClick: function () { window.print(); },
            });
        endGroup();

        // BOX: The browser did not keep the last change
        App.boxSaveWarning = HGroup({ width: "100%", height: "auto", padding: [24, 10], color: "#FBE9E7", css: { flexShrink: "0" } });
            Label({
                text: "The browser could not keep the last change: its storage is full or closed. Do not close this page.",
                width: "100%", fontSize: 13, bold: 1, lineHeight: "1.45", textColor: App.DANGER,
            });
        endGroup();
        App.boxSaveWarning.visible = 0; // WHY after its children: a group hidden while they are made does not lay them out

        // BOX: Print waits until every line has its type
        App.boxPrintWarning = HGroup({ width: "100%", height: "auto", padding: [24, 10], color: "#FBE9E7", css: { flexShrink: "0" } });
            App.lblPrintWarning = Label({ text: "", width: "100%", fontSize: 13, bold: 1, lineHeight: "1.45", textColor: App.DANGER });
        endGroup();
        App.boxPrintWarning.visible = 0;

        App.formArea = ScrollArea({ styleName: "minimal", align: "left top", gap: 12, padding: [24, 14, 24, 40], clipContent: 0 });
            Form.create(App.current.data, App.book.shop, App.changed);
        endGroup();

        App.createDocumentArea();
        App.createList();

    endGroup();
};

App.createDocumentArea = function () {
    // GROUP: A printed invoice: it can not be changed, only copied
    App.documentArea = ScrollArea({ styleName: "minimal", align: "left top", gap: 12, padding: [24, 24, 24, 40], clipContent: 0 });
        Label({ text: "PRINTED INVOICE", fontSize: 11, bold: 1, textColor: Form.SOFT_TEXT, css: { letterSpacing: "0.08em" } });
        App.lblDocumentTitle = Label({ text: "", width: "100%", fontSize: 18, bold: 1, lineHeight: "1.35", textColor: App.INK });
        App.lblDocumentPrinted = Label({ text: "", width: "100%", fontSize: 13, lineHeight: "1.45", textColor: Form.TEXT });
        Label({
            text: "A printed invoice is a document. It never changes: not by typing, not by a new address of your shop, "
                + "not by a later version of this app. To change it, make a copy: the copy gets a new number.",
            width: "100%", fontSize: 13, lineHeight: "1.45", textColor: Form.SOFT_TEXT,
        });
        HGroup({ width: "100%", height: "auto", align: "left center", gap: 8, clipContent: 0, css: { marginTop: "8px" } });
            SmartButton({ styleName: Form.LOOK, tone: Form.LOOK, labelText: "Copy with a new number", onClick: App.copyInvoice });
        endGroup();
    endGroup();
};

App.createList = function () {
    // GROUP: All the invoices, the newest on top
    App.listGroup = VGroup({ width: "100%", height: 0, grow: 1, align: "left top", gap: App.LIST_GAP, padding: App.LIST_PADDING, css: { minHeight: "0px" } });

        App.searchList = SearchInput({
            styleName: Form.LOOK, width: "100%", height: App.LIST_SEARCH_HEIGHT, placeholder: "Find a customer by name",
            onChange: function (self) { App.table.search(self.getValue(), "customer"); },
        });

        const tableHeight = "calc(100% - " + (App.LIST_SEARCH_HEIGHT + App.LIST_GAP) + "px)";
        App.table = DataTable({
            styleName: Form.LOOK, width: "100%", height: tableHeight,
            columns: [
                { key: "number", title: "No.", width: App.COLUMN.number },
                { key: "customer", title: "Customer" },
                { key: "date", title: "Date", width: App.COLUMN.date },
                { key: "total", title: "Total", width: App.COLUMN.total, align: "right" },
                { key: "status", title: "", width: App.COLUMN.status },
            ],
            rows: Book.listRows(App.book),
            emptyText: "There are no invoices yet.",
            noResultText: "No customer with these letters.",
            onRowClick: function (self, row) { App.openInvoice(row.data.id); },
        });

    endGroup();
};

App.createPaperPane = function () {
    // GROUP: The desk with the paper on it
    App.paperPane = VGroup({ width: 0, grow: 1, height: "100%", align: "left top", color: App.DESK_COLOR, css: { minWidth: "0px" } });

        App.barPaper = HGroup({ width: "100%", height: 52, align: "left center", gap: 8, padding: [16, 0], color: "white", border: [0, 0, 0, 1], borderColor: Black(0.12), clipContent: 0, css: { flexShrink: "0" } });
            SmartButton({ styleName: Form.LOOK, labelText: "Back to the form", onClick: function () { App.showPaper(0); } });
        endGroup();

        App.paperArea = ScrollArea({ styleName: "minimal", align: "center top", padding: App.PAPER_SPACE, clipContent: 0 });
            Paper.create();
        endGroup();

    endGroup();
};

// *** OBJECT INIT CODE

const start = function () {

    MinimalAccent.addPackages(Form.LOOK, App.INK);
    page.color = App.DESK_COLOR;
    page.title = "Invoice maker";

    Form.onLineFocus = App.showLineOnPaper;
    App.book = Book.load();
    App.current = Book.find(App.book, App.book.openId) || App.book.invoices[App.book.invoices.length - 1];

    HGroup({ width: "100%", height: "100%", align: "left top", gap: 0 });
        App.createFormPane();
        App.createPaperPane();
    endGroup();

    App.openInvoice(App.current.id);
    App.addPrintRules();
    App.refreshLayout();
    page.onResize(App.refreshLayout);
    // WHY: the lines are measured to cut the sheets; a font that comes later changes their height
    document.fonts.ready.then(Paper.paginate);

};

window.checkViews = {
    paperOnPhone: function () { App.showPaper(1); },
    addLine: function () {
        Form.addNewLine();
        App.paperArea.scrollToObject(Paper.rowTotal);
    },
    printed: function () { App.markPrinted(); },
    list: function () {
        App.startNewInvoice();
        App.copyInvoice();
        App.showView("list");
    },
};
