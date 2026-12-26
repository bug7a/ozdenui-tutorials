"use strict";

// The invoice as the paper will look: US Letter sheets (8.5 x 11 in at 96 px an inch), one under the other.
// The screen shows the same sheets the printer gets: every sheet has its margins, the names of the columns, the number
// of the invoice and "Page 2 of 3". A line is never cut in two, and the totals never stand on a sheet without at least
// two lines over them.
// Every text is made once; paint() changes the texts and paginate() moves the rows to their sheets, so both can run on
// every key.

const Paper = {};

Paper.WIDTH = 816;
Paper.HEIGHT = 1056;
Paper.MARGIN = { side: 64, top: 56, bottom: 48 }; // px of the sheet: about 2/3 in at the sides, 1/2 in at the top and bottom
Paper.SHEET_GAP = 32; // px between two sheets on the screen
Paper.NEXT_HEADER_HEIGHT = 64; // px: the short header of the sheets after the first, with its space under it
Paper.COLUMN_HEADER_HEIGHT = 34;
Paper.FOOTER_HEIGHT = 28;
Paper.FOOTER_GAP = 16; // px: the least space over the footer
Paper.SAFETY = 2; // px: a sheet is never filled to its last pixel
Paper.MIN_LINES_WITH_TOTAL = 2;
Paper.INK = "#004225"; // racing green
Paper.TEXT = "#1C221F";
Paper.SOFT_TEXT = "#5B6660";
Paper.LINE = "#D5DDD8";
Paper.COLUMN = { kind: 70, quantity: 54, price: 104, amount: 112 };
Paper.ROW_PADDING = [10, 9];
Paper.TOTALS_WIDTH = 320;
Paper.PRINT_CLASS = "invoice-paper";
Paper.SHEET_CLASS = "invoice-sheet";

Paper.rows = {}; // the row of each line, by its id
Paper.lineIds = []; // the order of the lines
Paper.sheets = [];
Paper.sheetCount = 1;
Paper.isLayoutStale = 0; // 1: the sheets were hidden when they had to be measured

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

Paper.spacer = function (height) {
    return Box({ width: 1, height: height, color: "transparent", css: { flexShrink: "0" } });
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

    // GROUP: The sheets, one under the other (the printer gets this group)
    Paper.stack = VGroup({ width: Paper.WIDTH, height: "auto", align: "left top", gap: Paper.SHEET_GAP, clipContent: 0, css: { flexShrink: "0" } });
    Paper.stack.elem.classList.add(Paper.PRINT_CLASS);
        Paper.sheets.push(Paper.createSheet(0));
    endGroup();

    // The rows and the totals are made in the first sheet; paginate() moves them.
    createIn(Paper.sheets[0].grpRows, function () {
        Paper.lblEmpty = Paper.text({ text: "No lines yet.", width: "100%", textColor: Paper.SOFT_TEXT, padding: Paper.ROW_PADDING });
    });
    createIn(Paper.sheets[0].grpEnd, Paper.createEnd);

    return Paper.stack;
};

Paper.createSheet = function (index) {
    // GROUP: One sheet of paper
    const sheet = VGroup({
        width: Paper.WIDTH, height: Paper.HEIGHT, align: "left top",
        padding: [Paper.MARGIN.side, Paper.MARGIN.top, Paper.MARGIN.side, Paper.MARGIN.bottom],
        color: "white", boxShadow: "0 1px 3px rgba(0,0,0,0.12), 0 12px 32px rgba(0,40,20,0.12)",
        css: { flexShrink: "0" },
    });
    sheet.elem.classList.add(Paper.SHEET_CLASS);

        if (index === 0) sheet.grpHeader = Paper.createFirstHeader();
        else Paper.createNextHeader(sheet);

        Paper.createColumnHeader();
        sheet.grpRows = VGroup({ width: "100%", height: "auto", align: "left top", css: { flexShrink: "0" } });
        endGroup();
        sheet.grpEnd = VGroup({ width: "100%", height: "auto", align: "left top", css: { flexShrink: "0" } });
        endGroup();

        Box({ width: 1, height: 0, grow: 1, color: "transparent" });
        Paper.createFooter(sheet);

    endGroup();
    return sheet;
};

Paper.createFirstHeader = function () {
    // GROUP: The shop, the title, who it is for (only on the first sheet)
    const header = VGroup({ width: "100%", height: "auto", align: "left top", css: { flexShrink: "0", paddingBottom: "28px" } });

        HGroup({ width: "100%", height: "auto", align: "left top", justify: "space-between" });
            VGroup({ width: 0, grow: 1, height: "auto", align: "left top", gap: 2, css: { minWidth: "0px" } });
                Paper.lblShopName = Paper.text({ width: "100%", text: "", fontSize: 24, bold: 1, textColor: Paper.INK, lineHeight: "1.25" });
                Paper.spacer(6);
                Paper.lblShopStreet = Paper.text({ width: "100%", text: "", textColor: Paper.SOFT_TEXT });
                Paper.lblShopCity = Paper.text({ width: "100%", text: "", textColor: Paper.SOFT_TEXT });
                Paper.lblShopContact = Paper.text({ width: "100%", text: "", textColor: Paper.SOFT_TEXT });
            endGroup();
            VGroup({ width: 260, height: "auto", align: "right top", gap: 2, css: { flexShrink: "0" } });
                Paper.text({ text: "INVOICE", fontSize: 30, bold: 1, textColor: Paper.INK, lineHeight: "1.1", css: { letterSpacing: "0.14em" } });
                Paper.spacer(10);
                Paper.lblNumber = Paper.text({ text: "", textAlign: "right" });
                Paper.lblDate = Paper.text({ text: "", textAlign: "right", textColor: Paper.SOFT_TEXT });
            endGroup();
        endGroup();

        Box({ width: "100%", height: 3, color: Paper.INK, css: { margin: "28px 0 28px 0", flexShrink: "0" } });

        HGroup({ width: "100%", height: "auto", align: "left top", gap: 40 });
            VGroup({ width: 0, grow: 1, height: "auto", align: "left top", gap: 2, css: { minWidth: "0px" } });
                Paper.caption("BILL TO");
                Paper.spacer(4);
                Paper.lblCustomerName = Paper.text({ width: "100%", text: "", fontSize: 15, bold: 1 });
                Paper.lblCustomerPhone = Paper.text({ width: "100%", text: "", textColor: Paper.SOFT_TEXT });
                Paper.lblCustomerEmail = Paper.text({ width: "100%", text: "", textColor: Paper.SOFT_TEXT });
            endGroup();
            Paper.grpBike = VGroup({ width: 260, height: "auto", align: "left top", gap: 2, css: { flexShrink: "0" } });
                Paper.caption("BICYCLE");
                Paper.spacer(4);
                Paper.lblBike = Paper.text({ width: "100%", text: "", fontSize: 15 });
            endGroup();
        endGroup();

    endGroup();
    return header;
};

Paper.createNextHeader = function (sheet) {
    // GROUP: The short header of the next sheets: the shop and the invoice
    HGroup({ width: "100%", height: Paper.NEXT_HEADER_HEIGHT, align: "left top", justify: "space-between", css: { flexShrink: "0" } });
        sheet.lblShop = Paper.text({ width: 0, grow: 1, text: "", fontSize: 16, bold: 1, textColor: Paper.INK, ellipsis: 1, css: { minWidth: "0px" } });
        sheet.lblInvoice = Paper.text({ text: "", textAlign: "right", textColor: Paper.SOFT_TEXT, css: { flexShrink: "0" } });
    endGroup();
};

Paper.createColumnHeader = function () {
    // GROUP: The names of the columns, on every sheet
    const titleProps = { fontSize: 10, bold: 1, textColor: Paper.INK, css: { letterSpacing: "0.12em", flexShrink: "0" } };
    HGroup({ width: "100%", height: Paper.COLUMN_HEADER_HEIGHT, align: "left center", padding: [Paper.ROW_PADDING[0], 0], border: [0, 0, 0, 2], borderColor: Paper.INK, css: { flexShrink: "0" } });
        Paper.text(Object.assign({}, titleProps, { text: "DESCRIPTION", width: 0, grow: 1 }));
        Paper.cell(Paper.COLUMN.kind, "left", Object.assign({}, titleProps, { text: "TYPE" }));
        Paper.cell(Paper.COLUMN.quantity, "right", Object.assign({}, titleProps, { text: "QTY" }));
        Paper.cell(Paper.COLUMN.price, "right", Object.assign({}, titleProps, { text: "UNIT PRICE" }));
        Paper.cell(Paper.COLUMN.amount, "right", Object.assign({}, titleProps, { text: "AMOUNT" }));
    endGroup();
};

Paper.createEnd = function () {
    // GROUP: The totals, the note and the tax line: they stay together, under the last lines
    Paper.grpEndBlock = VGroup({ width: "100%", height: "auto", align: "left top", css: { flexShrink: "0", paddingTop: "20px" } });

        HGroup({ width: "100%", height: "auto", align: "right top" });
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

        VGroup({ width: "100%", height: "auto", align: "left top", gap: 6, css: { marginTop: "36px" } });
            Paper.lblNote = Paper.text({ width: "100%", text: "", fontSize: 14, textColor: Paper.INK });
            Box({ width: "100%", height: 1, color: Paper.LINE, css: { margin: "10px 0 4px 0", flexShrink: "0" } });
            Paper.text({ width: "100%", fontSize: 11, textColor: Paper.SOFT_TEXT, text: "Sales tax of 8.25% is charged on parts only. Labor is not taxed." });
        endGroup();

    endGroup();
};

Paper.createFooter = function (sheet) {
    // GROUP: The number of the invoice and of the sheet, at the bottom of every sheet
    HGroup({ width: "100%", height: Paper.FOOTER_HEIGHT, align: "left bottom", justify: "space-between", border: [0, 1, 0, 0], borderColor: Paper.LINE, css: { flexShrink: "0" } });
        sheet.lblFooterInvoice = Paper.text({ text: "", fontSize: 11, textColor: Paper.SOFT_TEXT });
        sheet.lblFooterPage = Paper.text({ text: "", fontSize: 11, textColor: Paper.SOFT_TEXT, textAlign: "right" });
    endGroup();
};

// *** THE LINES

Paper.addLine = function (line) {
    const row = createIn(Paper.sheets[0].grpRows, function () {
        const group = HGroup({ width: "100%", height: "auto", align: "left top", padding: Paper.ROW_PADDING, border: [0, 0, 0, 1], borderColor: Paper.LINE, css: { flexShrink: "0" } });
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

// *** THE SHEETS

// px of the sheet per px of the screen: the sheets are made smaller on the screen (zoom). 0: they are not shown.
Paper.measureScale = function () {
    return Paper.sheets[0].elem.getBoundingClientRect().height / Paper.HEIGHT;
};

Paper.measure = function (obj, scale) {
    return obj.elem.getBoundingClientRect().height / scale;
};

// The height the lines may take on a sheet
Paper.rowSpace = function (sheetIndex, firstHeaderHeight) {
    const headerHeight = (sheetIndex === 0) ? firstHeaderHeight : Paper.NEXT_HEADER_HEIGHT;
    return Paper.HEIGHT - Paper.MARGIN.top - Paper.MARGIN.bottom - headerHeight - Paper.COLUMN_HEADER_HEIGHT
        - Paper.FOOTER_GAP - Paper.FOOTER_HEIGHT - Paper.SAFETY;
};

// Which line goes on which sheet: [[0, 1, 2], [3, 4]] (the places in the list of the shown lines).
Paper.planSheets = function (lineHeights, endHeight, firstHeaderHeight) {
    const space = function (index) { return Paper.rowSpace(index, firstHeaderHeight); };
    const sheets = [[]];
    const used = [0];

    // 1. The lines, one after the other, as many as fit on a sheet
    lineHeights.forEach(function (height, place) {
        const last = sheets.length - 1;
        if (sheets[last].length > 0 && used[last] + height > space(last)) {
            sheets.push([]);
            used.push(0);
        }
        sheets[sheets.length - 1].push(place);
        used[used.length - 1] += height;
    });

    // 2. The totals go on the last sheet, with at least two lines over them
    const linesWithTotal = Math.min(Paper.MIN_LINES_WITH_TOTAL, lineHeights.length);
    const last = sheets.length - 1;
    if (used[last] + endHeight <= space(last) && sheets[last].length >= linesWithTotal) return sheets;

    // A last sheet of its own: the last lines move to it from the sheets before
    const lastLines = [];
    while (lastLines.length < linesWithTotal) {
        const from = sheets[sheets.length - 1];
        lastLines.unshift(from.pop());
        if (from.length === 0 && sheets.length > 1) sheets.pop();
    }
    if (sheets.length === 1 && sheets[0].length === 0) return [lastLines];
    sheets.push(lastLines);
    return sheets;
};

// Moves every row and the totals to their sheet. Called after every change of the paper.
Paper.paginate = function () {
    const scale = Paper.measureScale();
    if (!scale) {
        Paper.isLayoutStale = 1;
        return;
    }
    Paper.isLayoutStale = 0;

    const rows = Paper.lineIds.map(function (id) { return Paper.rows[id]; });
    const shownRows = rows.filter(function (row) { return row.visible; });
    const lineHeights = shownRows.map(function (row) { return Paper.measure(row, scale); });
    const endHeight = Paper.measure(Paper.grpEndBlock, scale);
    const firstHeaderHeight = Paper.measure(Paper.sheets[0].grpHeader, scale);

    const plan = Paper.planSheets(lineHeights, endHeight, firstHeaderHeight);
    Paper.showSheets(plan.length);

    // WHY the elements are moved: a row is made once and keeps what it shows; only its sheet changes. (remove()
    // follows the DOM, so a moved row is removed from the sheet it is on.)
    const sheetOfShownRow = [];
    plan.forEach(function (places, sheetIndex) {
        places.forEach(function (place) { sheetOfShownRow[place] = sheetIndex; });
    });
    let sheetIndex = 0;
    let shownPlace = 0;
    rows.forEach(function (row) {
        if (row.visible) {
            sheetIndex = sheetOfShownRow[shownPlace];
            shownPlace++;
        }
        Paper.sheets[sheetIndex].grpRows.elem.appendChild(row.elem);
    });
    Paper.sheets[plan.length - 1].grpEnd.elem.appendChild(Paper.grpEndBlock.elem);
    Paper.paintSheetNumbers();
};

// Makes the sheets that are missing (once), and shows as many as the invoice needs.
Paper.showSheets = function (count) {
    while (Paper.sheets.length < count) {
        const index = Paper.sheets.length;
        Paper.sheets.push(createIn(Paper.stack, function () { return Paper.createSheet(index); }));
    }
    Paper.sheets.forEach(function (sheet, index) {
        sheet.visible = (index < count) ? 1 : 0;
    });
    Paper.sheetCount = count;
};

Paper.paintSheetNumbers = function () {
    const invoiceText = Paper.invoiceNumber ? "Invoice No. " + Paper.invoiceNumber : "Invoice";
    Paper.sheets.forEach(function (sheet, index) {
        sheet.lblFooterInvoice.plainText = invoiceText;
        sheet.lblFooterPage.text = "Page " + (index + 1) + " of " + Paper.sheetCount;
        if (index === 0) return;
        sheet.lblShop.plainText = Paper.shopName;
        sheet.lblInvoice.plainText = invoiceText + ", continued";
    });
};

// *** PUBLIC FUNCTIONS

Paper.paint = function (data) {
    const shop = data.shop;
    Paper.shopName = shop.name;
    Paper.invoiceNumber = data.number;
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

    Paper.lineIds = data.lines.map(function (line) { return line.id; });
    data.lines.forEach(Paper.paintLine);
    Paper.lblEmpty.visible = data.lines.every(Paper.isLineEmpty) ? 1 : 0;

    Paper.paintTotals(data);
    Paper.lblNote.plainText = data.note;
    Paper.paginate();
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

// The sheets keep their real size for print; on the screen they are made smaller to fit their column.
Paper.fitTo = function (availableWidth) {
    const scale = Math.min(1, Math.max(0.3, availableWidth / Paper.WIDTH));
    Paper.stack.css = { zoom: String(scale) };
    if (Paper.isLayoutStale) Paper.paginate();
};
