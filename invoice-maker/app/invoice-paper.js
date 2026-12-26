"use strict";

// The invoice as the paper will look: a US Letter sheet (8.5 x 11 in at 96 px an inch).
// Every text is made once; paint() only changes the texts, so it can run on every key.

const Paper = {};

Paper.WIDTH = 816;
Paper.HEIGHT = 1056;
Paper.MARGIN = [64, 60];
Paper.INK = "#004225"; // racing green
Paper.TEXT = "#1C221F";
Paper.SOFT_TEXT = "#5B6660";
Paper.LINE = "#D5DDD8";
Paper.TINT = "#EEF3F0";
Paper.COLUMN = { kind: 70, quantity: 54, price: 104, amount: 112 };
Paper.ROW_PADDING = [10, 9];
Paper.TOTALS_WIDTH = 320;
Paper.PRINT_CLASS = "invoice-paper";

Paper.rows = {}; // the row of each line, by its id

// *** HELPERS

Paper.text = function (props) {
    return Label(Object.assign({ fontSize: 13, textColor: Paper.TEXT, lineHeight: "1.45" }, props));
};

Paper.caption = function (text) {
    return Paper.text({ text: text, fontSize: 10, bold: 1, textColor: Paper.INK, css: { letterSpacing: "0.12em" } });
};

Paper.cell = function (width, align, props) {
    return Paper.text(Object.assign({ width: width, textAlign: align, css: { flexShrink: "0" } }, props));
};

Paper.totalRow = function (titleText, props) {
    const row = HGroup({ width: "100%", height: "auto", align: "left center", padding: [12, 6], justify: "space-between" });
        row.lblTitle = Paper.text({ text: titleText, textColor: Paper.SOFT_TEXT });
        row.lblValue = Paper.text({ text: "", textAlign: "right" });
    endGroup();
    if (props) row.props(props);
    return row;
};

// *** OBJECT VIEW

Paper.create = function () {

    // GROUP: The sheet
    const sheet = VGroup({
        width: Paper.WIDTH, height: "auto", align: "left top", padding: Paper.MARGIN, gap: 0,
        color: "white", boxShadow: "0 1px 3px rgba(0,0,0,0.12), 0 12px 32px rgba(0,40,20,0.12)",
        css: { minHeight: Paper.HEIGHT + "px", flexShrink: "0" },
    });
    sheet.elem.classList.add(Paper.PRINT_CLASS);
    Paper.sheet = sheet;

        Paper.createHeader();
        Box({ width: "100%", height: 3, color: Paper.INK, css: { margin: "28px 0 28px 0", flexShrink: "0" } });
        Paper.createParties();
        Paper.createTable();
        Paper.createTotals();
        Paper.createFooter();

    endGroup();

    return sheet;
};

Paper.createHeader = function () {
    // GROUP: The shop at the left, the title and number at the right
    HGroup({ width: "100%", height: "auto", align: "left top", justify: "space-between" });

        VGroup({ width: 0, grow: 1, height: "auto", align: "left top", gap: 2, css: { minWidth: "0px" } });
            Paper.lblShopName = Paper.text({ width: "100%", text: "", fontSize: 24, bold: 1, textColor: Paper.INK, lineHeight: "1.25" });
            Box({ width: 1, height: 6, color: "transparent" });
            Paper.lblShopStreet = Paper.text({ width: "100%", text: "", textColor: Paper.SOFT_TEXT });
            Paper.lblShopCity = Paper.text({ width: "100%", text: "", textColor: Paper.SOFT_TEXT });
            Paper.lblShopContact = Paper.text({ width: "100%", text: "", textColor: Paper.SOFT_TEXT });
        endGroup();

        VGroup({ width: 260, height: "auto", align: "right top", gap: 2, css: { flexShrink: "0" } });
            Paper.text({ text: "INVOICE", fontSize: 30, bold: 1, textColor: Paper.INK, lineHeight: "1.1", css: { letterSpacing: "0.14em" } });
            Box({ width: 1, height: 10, color: "transparent" });
            Paper.lblNumber = Paper.text({ text: "", textAlign: "right" });
            Paper.lblDate = Paper.text({ text: "", textAlign: "right", textColor: Paper.SOFT_TEXT });
        endGroup();

    endGroup();
};

Paper.createParties = function () {
    // GROUP: Who it is for, and the bike
    HGroup({ width: "100%", height: "auto", align: "left top", gap: 40 });

        VGroup({ width: 0, grow: 1, height: "auto", align: "left top", gap: 2, css: { minWidth: "0px" } });
            Paper.caption("BILL TO");
            Box({ width: 1, height: 4, color: "transparent" });
            Paper.lblCustomerName = Paper.text({ width: "100%", text: "", fontSize: 15, bold: 1 });
            Paper.lblCustomerPhone = Paper.text({ width: "100%", text: "", textColor: Paper.SOFT_TEXT });
            Paper.lblCustomerEmail = Paper.text({ width: "100%", text: "", textColor: Paper.SOFT_TEXT });
        endGroup();

        Paper.grpBike = VGroup({ width: 260, height: "auto", align: "left top", gap: 2, css: { flexShrink: "0" } });
            Paper.caption("BICYCLE");
            Box({ width: 1, height: 4, color: "transparent" });
            Paper.lblBike = Paper.text({ width: "100%", text: "", fontSize: 15 });
        endGroup();

    endGroup();
};

Paper.createTable = function () {
    // GROUP: The lines of the work
    VGroup({ width: "100%", height: "auto", align: "left top", css: { marginTop: "36px" } });

        HGroup({ width: "100%", height: "auto", align: "left center", padding: Paper.ROW_PADDING, border: [0, 0, 0, 2], borderColor: Paper.INK });
            Paper.text({ text: "DESCRIPTION", width: 0, grow: 1, fontSize: 10, bold: 1, textColor: Paper.INK, css: { letterSpacing: "0.12em" } });
            Paper.cell(Paper.COLUMN.kind, "left", { text: "TYPE", fontSize: 10, bold: 1, textColor: Paper.INK, css: { letterSpacing: "0.12em" } });
            Paper.cell(Paper.COLUMN.quantity, "right", { text: "QTY", fontSize: 10, bold: 1, textColor: Paper.INK, css: { letterSpacing: "0.12em" } });
            Paper.cell(Paper.COLUMN.price, "right", { text: "UNIT PRICE", fontSize: 10, bold: 1, textColor: Paper.INK, css: { letterSpacing: "0.12em" } });
            Paper.cell(Paper.COLUMN.amount, "right", { text: "AMOUNT", fontSize: 10, bold: 1, textColor: Paper.INK, css: { letterSpacing: "0.12em" } });
        endGroup();

        Paper.grpLines = VGroup({ width: "100%", height: "auto", align: "left top" });
        endGroup();

        Paper.lblEmpty = Paper.text({ text: "No lines yet.", width: "100%", textColor: Paper.SOFT_TEXT, padding: Paper.ROW_PADDING });

    endGroup();
};

Paper.createTotals = function () {
    // GROUP: The totals, at the right under the table
    HGroup({ width: "100%", height: "auto", align: "right top", css: { marginTop: "20px" } });
        VGroup({ width: Paper.TOTALS_WIDTH, height: "auto", align: "left top", css: { flexShrink: "0" } });
            Paper.rowLabor = Paper.totalRow("Labor");
            Paper.rowParts = Paper.totalRow("Parts");
            Paper.rowSubtotal = Paper.totalRow("Subtotal", { border: [0, 1, 0, 0], borderColor: Paper.LINE });
            Paper.rowDiscount = Paper.totalRow("Discount");
            Paper.rowTax = Paper.totalRow("Sales tax");
            Paper.rowTotal = Paper.totalRow("Total due", { color: Paper.INK, padding: [12, 10], css: { marginTop: "8px" } });
            Paper.rowTotal.lblTitle.props({ textColor: "white", bold: 1, fontSize: 14 });
            Paper.rowTotal.lblValue.props({ textColor: "white", bold: 1, fontSize: 18 });
        endGroup();
    endGroup();
};

Paper.createFooter = function () {
    // GROUP: The note and the tax line, at the bottom of the sheet
    VGroup({ width: "100%", height: "auto", align: "left top", gap: 6, css: { marginTop: "auto", paddingTop: "48px" } });
        Paper.lblNote = Paper.text({ width: "100%", text: "", fontSize: 14, textColor: Paper.INK });
        Box({ width: "100%", height: 1, color: Paper.LINE, css: { margin: "10px 0 4px 0" } });
        Paper.text({
            width: "100%", fontSize: 11, textColor: Paper.SOFT_TEXT,
            text: "Sales tax of 8.25% is charged on parts only. Labor is not taxed.",
        });
    endGroup();
};

// *** THE LINES

Paper.addLine = function (line) {
    const row = createIn(Paper.grpLines, function () {
        const group = HGroup({ width: "100%", height: "auto", align: "left top", padding: Paper.ROW_PADDING, border: [0, 0, 0, 1], borderColor: Paper.LINE });
            group.lblDescription = Paper.text({ width: 0, grow: 1, text: "", css: { minWidth: "0px", overflowWrap: "anywhere" } });
            group.lblKind = Paper.cell(Paper.COLUMN.kind, "left", { text: "", textColor: Paper.SOFT_TEXT });
            group.lblQuantity = Paper.cell(Paper.COLUMN.quantity, "right", { text: "" });
            group.lblPrice = Paper.cell(Paper.COLUMN.price, "right", { text: "" });
            group.lblAmount = Paper.cell(Paper.COLUMN.amount, "right", { text: "" });
        endGroup();
        return group;
    });
    Paper.rows[line.id] = row;
    return row;
};

Paper.removeLine = function (id) {
    const row = Paper.rows[id];
    if (!row) return;
    row.remove();
    delete Paper.rows[id];
};

Paper.isLineEmpty = function (line) {
    return String(line.description).trim() === "" && Invoice.toHundredths(line.price) === 0;
};

Paper.paintLine = function (line) {
    const row = Paper.rows[line.id];
    if (!row) return;
    row.visible = Paper.isLineEmpty(line) ? 0 : 1;
    row.lblDescription.plainText = line.description;
    row.lblKind.text = (line.kind === "part") ? "Part" : "Labor";
    row.lblQuantity.text = Invoice.formatQuantity(line.quantity);
    row.lblPrice.text = Invoice.formatMoney(Invoice.toHundredths(line.price) / 100);
    row.lblAmount.text = Invoice.formatMoney(Invoice.lineCents(line) / 100);
};

// *** PUBLIC FUNCTIONS

Paper.paint = function (data) {
    const shop = data.shop;
    Paper.lblShopName.plainText = shop.name;
    Paper.lblShopStreet.plainText = shop.street;
    Paper.lblShopCity.plainText = shop.city;
    Paper.lblShopContact.plainText = [shop.phone, shop.email].filter(Boolean).join("  ·  ");

    Paper.lblNumber.plainText = data.number ? "No. " + data.number : "";
    Paper.lblDate.plainText = Invoice.formatDate(data.date);

    const customer = data.customer;
    Paper.lblCustomerName.plainText = customer.name || "—";
    Paper.lblCustomerPhone.plainText = customer.phone;
    Paper.lblCustomerEmail.plainText = customer.email;
    Paper.lblBike.plainText = customer.bike;
    Paper.grpBike.visible = customer.bike ? 1 : 0;

    data.lines.forEach(Paper.paintLine);
    Paper.lblEmpty.visible = data.lines.every(Paper.isLineEmpty) ? 1 : 0;

    Paper.paintTotals(data);
    Paper.lblNote.plainText = data.note;
};

Paper.paintTotals = function (data) {
    const totals = Invoice.computeTotals(data);
    Paper.rowLabor.lblValue.text = Invoice.formatMoney(totals.labor);
    Paper.rowParts.lblValue.text = Invoice.formatMoney(totals.parts);
    Paper.rowSubtotal.lblValue.text = Invoice.formatMoney(totals.subtotal);

    Paper.rowDiscount.visible = totals.discount > 0 ? 1 : 0;
    Paper.rowDiscount.lblTitle.text = "Discount " + Invoice.formatPercent(totals.discountPercent) + " on labor";
    Paper.rowDiscount.lblValue.text = "−" + Invoice.formatMoney(totals.discount);

    Paper.rowTax.lblTitle.text = "Sales tax 8.25% on " + Invoice.formatMoney(totals.taxable) + " of parts";
    Paper.rowTax.lblValue.text = Invoice.formatMoney(totals.tax);

    Paper.rowTotal.lblValue.text = Invoice.formatMoney(totals.total);
};

// The sheet keeps its real size for print; on the screen it is made smaller to fit its column.
Paper.fitTo = function (availableWidth) {
    const scale = Math.min(1, Math.max(0.3, availableWidth / Paper.WIDTH));
    Paper.sheet.css = { zoom: String(scale) };
};
