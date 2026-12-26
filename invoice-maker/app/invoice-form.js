"use strict";

// The form at the left: every change goes into the data and the paper is painted again.

const Form = {};

Form.LOOK = "racing"; // the minimal look in racing green (MinimalAccent, in start())
Form.TEXT = Black(0.85);
Form.SOFT_TEXT = Black(0.55);
Form.LINE = Black(0.12);
Form.KIND_WIDTH = 104;
Form.QUANTITY_WIDTH = 64;
Form.PRICE_WIDTH = 92;
Form.DELETE_ROOM = 36; // px: the delete button and its gap beside the description
Form.AMOUNT_MIN_WIDTH = 80; // px: narrower, the amount goes under the fields of its line
Form.DANGER = "#B3261E";
Form.onLineFocus = function () {}; // set by the app: the line being written, to show it on the paper

Form.lines = {}; // the card of each line, by its id

// *** HELPERS

Form.lineIcon = function (paths, color) {
    const svgStart = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="' + color + '"'
        + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
    return "data:image/svg+xml;utf8," + encodeURIComponent(svgStart + paths + "<\/svg>");
};

Form.ICON_TRASH = Form.lineIcon('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>', "#C24A36");
Form.ICON_PLUS = Form.lineIcon('<path d="M12 5v14M5 12h14"/>', Black(0.85));
Form.ICON_PRINT = Form.lineIcon('<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><path d="M7 14h10v7H7z"/>', "#FFFFFF");
Form.ICON_NEW = Form.lineIcon('<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M12 11v6M9 14h6"/>', Black(0.85));

Form.sectionTitle = function (text) {
    return Label({ text: text, fontSize: 11, bold: 1, textColor: Form.SOFT_TEXT, css: { letterSpacing: "0.08em", marginTop: "10px" } });
};

Form.textField = function (props, onEdit) {
    return TextField(Object.assign({
        styleName: Form.LOOK, width: "100%", placeholder: "", maxLength: 0,
        onChange: function (self) { onEdit(self.getValue()); },
    }, props));
};

Form.numberField = function (props, onEdit) {
    return NumberField(Object.assign({
        styleName: Form.LOOK, placeholder: "0", maxLength: 12,
        onChange: function (self) { onEdit(self.getValue()); },
    }, props));
};

// A component without a title of its own (SelectBox, DatePicker) gets one in the look of the fields.
Form.titled = function (titleText, width, createControl) {
    const group = VGroup({ width: width, height: "auto", align: "left top", gap: 4, clipContent: 0, css: { flexShrink: "0" } });
        Label({ text: titleText, fontSize: 12, lineHeight: 16, textColor: Form.SOFT_TEXT });
        group.control = createControl();
    endGroup();
    return group.control;
};

// *** OBJECT VIEW

// data: the invoice (a draft); shop: the shop of the book, the same for every draft
Form.create = function (data, shop, onChange) {
    Form.data = data;
    Form.shop = shop;
    Form.onChange = onChange;

    Form.createInvoiceSection();
    Form.createCustomerSection();
    Form.createWorkSection();
    Form.createTotalsSection();
    Form.createShopSection();
};

Form.createInvoiceSection = function () {
    Form.sectionTitle("INVOICE");
    HGroup({ width: "100%", height: "auto", align: "left top", gap: 12, clipContent: 0 });
        Form.fldNumber = Form.textField({ width: 130, titleText: "Number", value: Form.data.number }, function (value) {
            Form.data.number = value;
            Form.onChange();
        });
        Form.dateDate = Form.titled("Date", 160, function () {
            return DatePicker({
                styleName: Form.LOOK, width: 160, date: Form.data.date, format: "MM/DD/YYYY", firstDayOfWeek: 0,
                showClearButton: 0, placeholder: "Pick a date",
                onChange: function (self) {
                    Form.data.date = self.value || "";
                    Form.onChange();
                },
            });
        });
    endGroup();
};

Form.createCustomerSection = function () {
    const customer = Form.data.customer;
    const edit = function (key) {
        return function (value) {
            Form.data.customer[key] = value;
            Form.onChange();
        };
    };

    Form.sectionTitle("CUSTOMER");
    Form.fldCustomerName = Form.textField({ titleText: "Name", value: customer.name, autocomplete: "off" }, edit("name"));
    HGroup({ width: "100%", height: "auto", align: "left top", gap: 12, clipContent: 0 });
        Form.fldCustomerPhone = Form.textField({ width: "calc(50% - 6px)", titleText: "Phone", value: customer.phone, autocomplete: "off" }, edit("phone"));
        Form.fldCustomerEmail = Form.textField({ width: "calc(50% - 6px)", titleText: "E-mail", value: customer.email, autocomplete: "off" }, edit("email"));
    endGroup();
    Form.fldBike = Form.textField({ titleText: "Bicycle", placeholder: "Make, model, color", value: customer.bike, autocomplete: "off" }, edit("bike"));
};

Form.createWorkSection = function () {
    Form.sectionTitle("WORK AND PARTS");
    // The cards of the lines: addAllLines()
    Form.grpLines = VGroup({ width: "100%", height: "auto", align: "left top", gap: 10, clipContent: 0 });
    endGroup();

    Form.btnAddLine = SmartButton({
        styleName: Form.LOOK, labelText: "Add a line", iconFile: Form.ICON_PLUS,
        onClick: function () { Form.addNewLine(); },
    });
};

Form.createTotalsSection = function () {
    Form.sectionTitle("DISCOUNT AND NOTE");
    HGroup({ width: "100%", height: "auto", align: "left top", gap: 12, clipContent: 0 });
        Form.fldDiscount = Form.numberField({ width: 110, titleText: "Labor discount", value: Form.data.discount, showUnit: 1, unitText: "%", maxDecimalDigits: 2 }, function (value) {
            Form.data.discount = value;
            Form.onChange();
        });
        Form.fldNote = Form.textField({ width: 0, grow: 1, titleText: "Note on the invoice", value: Form.data.note, css: { minWidth: "0px" } }, function (value) {
            Form.data.note = value;
            Form.onChange();
        });
    endGroup();
    Label({
        text: "The discount comes off labor only. Sales tax 8.25% is added on parts only, at their full price.",
        width: "100%", fontSize: 12, lineHeight: "1.45", textColor: Form.SOFT_TEXT,
    });
};

Form.createShopSection = function () {
    const shop = Form.shop;
    const edit = function (key) {
        return function (value) {
            Form.shop[key] = value;
            Form.onChange();
        };
    };

    Form.sectionTitle("YOUR SHOP");
    Label({
        text: "On every invoice that is not printed yet. A printed invoice keeps the address it was printed with.",
        width: "100%", fontSize: 12, lineHeight: "1.45", textColor: Form.SOFT_TEXT,
    });
    Form.textField({ titleText: "Shop name", value: shop.name }, edit("name"));
    Form.textField({ titleText: "Street", value: shop.street }, edit("street"));
    Form.textField({ titleText: "City, state, ZIP", value: shop.city }, edit("city"));
    HGroup({ width: "100%", height: "auto", align: "left top", gap: 12, clipContent: 0 });
        Form.textField({ width: "calc(50% - 6px)", titleText: "Phone", value: shop.phone }, edit("phone"));
        Form.textField({ width: "calc(50% - 6px)", titleText: "E-mail", value: shop.email }, edit("email"));
    endGroup();
};

// *** THE LINES

Form.addLineCard = function (line) {
    const card = createIn(Form.grpLines, function () {
        // GROUP: One line of the work: what, how many, the price of one
        const group = VGroup({ width: "100%", height: "auto", align: "left top", gap: 10, padding: 12, border: 1, borderColor: Form.LINE, round: 6, clipContent: 0 });
        const onFocus = function () { Form.onLineFocus(line); };

            HGroup({ width: "100%", height: "auto", align: "left bottom", gap: 8, clipContent: 0 });
                group.fldDescription = Form.textField({ width: "calc(100% - " + Form.DELETE_ROOM + "px)", titleText: "What I did", placeholder: "Work or part", value: line.description, onFocus: onFocus }, function (value) {
                    line.description = value;
                    Form.onChange();
                });
                group.btnDelete = LightButton({
                    styleName: "minimalDanger", labelText: "", iconFile: Form.ICON_TRASH, ariaLabel: "Delete this line",
                    onClick: function () { Form.deleteLine(line.id); },
                });
            endGroup();

            // WHY wrap: on a narrow screen the amount goes under the fields instead of being cut
            HGroup({ width: "100%", height: "auto", align: "left bottom", gap: 8, wrap: 1, clipContent: 0 });
                group.selKind = Form.titled("Type", Form.KIND_WIDTH, function () {
                    return SelectBox({
                        styleName: Form.LOOK, width: Form.KIND_WIDTH, options: Invoice.KINDS,
                        value: Invoice.isKindChosen(line) ? line.kind : null, placeholder: "Choose", searchable: 0, ariaLabel: "Type",
                        onOpen: onFocus,
                        onChange: function (self) {
                            line.kind = self.value || "";
                            Form.onChange();
                            Form.onLineFocus(line);
                        },
                    });
                });
                group.fldQuantity = Form.numberField({ width: Form.QUANTITY_WIDTH, titleText: "How many", value: line.quantity, onFocus: onFocus }, function (value) {
                    line.quantity = value;
                    Form.onChange();
                });
                group.fldPrice = Form.numberField({ width: Form.PRICE_WIDTH, titleText: "Price of one", placeholder: "0.00", value: line.price, onFocus: onFocus }, function (value) {
                    line.price = value;
                    Form.onChange();
                });
                group.lblAmount = Label({ width: 0, grow: 1, height: 28, text: "", fontSize: 13, bold: 1, textAlign: "right", textColor: Form.TEXT, lineHeight: 28, css: { minWidth: Form.AMOUNT_MIN_WIDTH + "px" } });
            endGroup();

            group.lblNeedsKind = Label({ text: "Choose Labor or Part: a part is taxed, labor is not.", width: "100%", fontSize: 12, bold: 1, textColor: Form.DANGER });

        endGroup();
        return group;
    });
    Form.lines[line.id] = card;
    return card;
};

Form.addAllLines = function () {
    Form.data.lines.forEach(Form.addLineCard);
};

Form.addNewLine = function () {
    const line = Invoice.createLine(Form.data);
    Form.data.lines.push(line);
    const card = Form.addLineCard(line);
    Form.onChange();
    card.fldDescription.input.focus();
    App.formArea.scrollToObject(Form.btnAddLine);
};

Form.deleteLine = function (id) {
    Form.data.lines = Form.data.lines.filter(function (line) { return line.id !== id; });
    Form.lines[id].remove();
    delete Form.lines[id];
    Form.onChange();
};

// *** PUBLIC FUNCTIONS

Form.paint = function () {
    Form.data.lines.forEach(function (line) {
        const card = Form.lines[line.id];
        const needsKind = Invoice.needsKind(line);
        card.lblAmount.text = Invoice.formatMoney(Invoice.lineCents(line) / 100);
        card.btnDelete.setEnabled(Form.data.lines.length > 1 ? 1 : 0);
        card.lblNeedsKind.visible = needsKind ? 1 : 0;
        card.borderColor = needsKind ? Form.DANGER : Form.LINE;
    });
};

// Puts another draft into the same fields.
Form.load = function (data) {
    Object.keys(Form.lines).forEach(function (id) {
        Form.lines[id].remove();
    });
    Form.lines = {};
    Form.data = data;

    Form.fldNumber.setValue(data.number);
    Form.dateDate.setDate(data.date, 1);
    Form.fldCustomerName.setValue(data.customer.name);
    Form.fldCustomerPhone.setValue(data.customer.phone);
    Form.fldCustomerEmail.setValue(data.customer.email);
    Form.fldBike.setValue(data.customer.bike);
    Form.fldDiscount.setValue(data.discount);
    Form.fldNote.setValue(data.note);
    Form.addAllLines();
    Form.paint(); // WHY: the amounts and the delete buttons of the new cards are painted at once, not at the first key
};
