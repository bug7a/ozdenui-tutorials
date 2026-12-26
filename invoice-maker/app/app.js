"use strict";

// Invoice maker: the form at the left, the paper at the right, painted while you type.

const App = {};

App.INK = "#004225"; // racing green
App.DESK_COLOR = "#E6EAE7";
App.FORM_WIDTH = 460;
App.NARROW_WIDTH = 900; // px: under it the form and the paper take turns
App.PAPER_SPACE = 48; // px around the sheet on the desk
App.SAVE_DELAY = 300; // ms after the last key

App.saveTimer = null;
App.isPaperShown = 0; // a narrow window: the paper in place of the form

// *** PRIVATE FUNCTIONS

App.changed = function () {
    Form.paint();
    Paper.paint(App.data);
    App.saveTimer = waitAndRun(App.saveTimer, function () { Invoice.save(App.data); }, App.SAVE_DELAY);
};

App.startNewInvoice = function () {
    App.data = Invoice.createNext(App.data);
    Form.load(App.data);
    App.changed();
    Invoice.save(App.data);
    App.formArea.scrollToTop();
    Form.fldCustomerName.input.focus();
};

App.print = function () {
    Invoice.save(App.data);
    window.print();
};

// WHY: every basic.js object is placed absolutely in boxes that cut their content, so a printed page would show
// only the part of the sheet on the screen. For the print the sheet goes to the body alone, at its real size.
App.addPrintRules = function () {
    basic.addCss("invoice-print", [
        "@page { size: letter; margin: 0; }",
        "@media print {",
        "  html, body { overflow: visible !important; height: auto !important; background: white !important; }",
        "  body > *:not(." + Paper.PRINT_CLASS + ") { display: none !important; }",
        "  ." + Paper.PRINT_CLASS + " { position: static !important; zoom: 1 !important; box-shadow: none !important;",
        "    margin: 0 !important; min-height: 11in !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }",
        "}",
    ].join("\n"));

    const holder = { parent: null, next: null };
    window.addEventListener("beforeprint", function () {
        if (holder.parent) return;
        holder.parent = Paper.sheet.elem.parentNode;
        holder.next = Paper.sheet.elem.nextSibling;
        document.body.appendChild(Paper.sheet.elem);
    });
    window.addEventListener("afterprint", function () {
        if (!holder.parent) return;
        holder.parent.insertBefore(Paper.sheet.elem, holder.next);
        holder.parent = null;
    });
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

// *** OBJECT VIEW

App.createFormPane = function () {
    // GROUP: The form column
    App.formPane = VGroup({ width: App.FORM_WIDTH, height: "100%", align: "left top", color: "white", border: [0, 0, 1, 0], borderColor: Black(0.12), css: { flexShrink: "0" } });

        // GROUP: The bar over the form
        HGroup({ width: "100%", height: 64, align: "left center", gap: 8, padding: [24, 0], border: [0, 0, 0, 1], borderColor: Black(0.12), clipContent: 0, css: { flexShrink: "0" } });
            Label({ text: "Invoice maker", width: 0, grow: 1, fontSize: 16, bold: 1, textColor: App.INK, ellipsis: 1, css: { minWidth: "0px" } });
            App.btnShowPaper = SmartButton({ styleName: Form.LOOK, labelText: "Paper", onClick: function () { App.showPaper(1); } });
            SmartButton({
                styleName: Form.LOOK, labelText: "New", iconFile: Form.ICON_NEW,
                ask: "Click again: a new invoice for the next customer.",
                onClick: App.startNewInvoice,
            });
            SmartButton({ styleName: Form.LOOK, tone: Form.LOOK, labelText: "Print", iconFile: Form.ICON_PRINT, onClick: App.print });
        endGroup();

        App.formArea = ScrollArea({ styleName: "minimal", align: "left top", gap: 12, padding: [24, 14, 24, 40], clipContent: 0 });
            Form.create(App.data, App.changed);
        endGroup();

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

    App.data = Invoice.load();

    HGroup({ width: "100%", height: "100%", align: "left top", gap: 0 });
        App.createFormPane();
        App.createPaperPane();
    endGroup();

    Form.addAllLines();
    App.changed();
    App.addPrintRules();
    App.refreshLayout();
    page.onResize(App.refreshLayout);

};

window.checkViews = {
    paperOnPhone: function () { App.showPaper(1); },
    addLine: function () {
        Form.addNewLine();
        App.paperArea.scrollToObject(Paper.rowTotal);
    },
};
