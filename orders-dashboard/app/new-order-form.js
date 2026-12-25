"use strict";

// The form of a new order in a dialog: the customer, the items (a name, a count, a price each), the delivery day.
// The total follows the typing. Save says what is missing, by name: in a list above the buttons and in red under
// each field that needs something; after that first try both follow the typing. A count goes up to 999, a price
// up to $9,999.99. A saved order goes into the store at once (localStorage), so it is there after the page is closed.
// The order date is today and the status is "new".

const NEW_ORDER_DIALOG_WIDTH = 600;
const ITEM_NAME_MIN_WIDTH = 200;
const ITEM_COUNT_WIDTH = 100;
const ITEM_PRICE_WIDTH = 150;
const TEXT_MAX_LENGTH = 60;
const MAX_ITEM_COUNT = 999;
const MAX_ITEM_PRICE = 9999.99;
const PRICE_MAX_LENGTH = 8; // "9,999.99"
const FIELD_ERROR_COLOR = "#C0392B";

const NewOrderForm = {};

// LABEL: what a field needs, in red under it; hidden until Save was tried
NewOrderForm.createFieldError = function () {
    return Label({ text: "", width: "100%", visible: 0, fontSize: 13, bold: 1, textColor: FIELD_ERROR_COLOR, css: { whiteSpace: "normal" } });
};

// USAGE: NewOrderForm.open(store, { onSave: function (order) { } });
NewOrderForm.open = function (store, options) {

    const form = { itemRows: [], hasTriedSave: 0 };

    // *** PRIVATE FUNCTIONS:

    // WHY the cut: maxLength stops the typing, but a value can still come in another way (a paste in some browsers).
    const readText = function (field) {
        return String(field.getValue() || "").trim().slice(0, TEXT_MAX_LENGTH);
    };

    const readCount = function (row) {
        const text = readText(row.countField);
        return text === "" ? null : Number(text);
    };

    const isRowEmpty = function (row) {
        return readText(row.nameField) === "" && readText(row.priceField) === "";
    };

    // The items as the store keeps them; a row with nothing typed is left out.
    const readItems = function () {
        return form.itemRows.filter(function (row) { return !isRowEmpty(row); }).map(function (row) {
            return { name: readText(row.nameField), count: readCount(row), price: row.priceField.getValueAsNumber() };
        });
    };

    const lineTotal = function (row) {
        const count = readCount(row);
        const price = row.priceField.getValueAsNumber();
        if (!count || price === null) return 0;
        return count * price;
    };

    // What one item needs: [{ field, text }]. The only empty row of the form needs a name and a price.
    const findRowProblems = function (row) {
        const problems = [];
        if (isRowEmpty(row) && form.itemRows.length > 1) return problems;
        const count = readCount(row);
        const price = row.priceField.getValueAsNumber();
        if (readText(row.nameField) === "") problems.push({ field: row.nameField, text: "a name" });
        if (!Number.isInteger(count) || count < 1) problems.push({ field: row.countField, text: "a count of 1 or more" });
        if (count > MAX_ITEM_COUNT) problems.push({ field: row.countField, text: "a count up to " + MAX_ITEM_COUNT });
        if (price === null) problems.push({ field: row.priceField, text: "a price" });
        if (price > MAX_ITEM_PRICE) problems.push({ field: row.priceField, text: "a price up to " + FlowerStore.formatMoney(MAX_ITEM_PRICE) });
        return problems;
    };

    // Everything the form needs, in the order of the form: [{ field, text, row }]
    const findProblems = function () {
        const problems = [];
        if (readText(form.customerField) === "") problems.push({ field: form.customerField, text: "the customer's name" });
        form.itemRows.forEach(function (row, index) {
            findRowProblems(row).forEach(function (problem) {
                problems.push({ field: problem.field, text: "item " + (index + 1) + ": " + problem.text, row: row, rowText: problem.text });
            });
        });
        // WHY: with more rows every empty one is skipped; when all of them are empty the order has no item at all.
        const hasItem = form.itemRows.some(function (row) { return !isRowEmpty(row); });
        if (!hasItem && form.itemRows.length > 1) {
            const firstRow = form.itemRows[0];
            problems.push({ field: firstRow.nameField, text: "at least one item", row: firstRow, rowText: "a name and a price" });
        }
        if (!form.deliveryPicker.value) problems.push({ field: null, text: "the delivery day" });
        return problems;
    };

    // WHY at the fields too: on a phone the list above the buttons is out of sight while the cursor is at the top.
    const showProblemsAtFields = function (problems) {
        const customerProblem = problems.find(function (p) { return p.field == form.customerField; });
        form.lblCustomerError.text = customerProblem ? "Needed: " + customerProblem.text : "";
        form.lblCustomerError.visible = !!customerProblem;
        form.itemRows.forEach(function (row) {
            const texts = problems.filter(function (p) { return p.row == row; }).map(function (p) { return p.rowText; });
            row.lblError.text = texts.length ? "Needed: " + texts.join(", ") : "";
            row.lblError.visible = texts.length > 0;
        });
    };

    const showProblems = function () {
        const problems = findProblems();
        showProblemsAtFields(problems);
        if (problems.length == 0) {
            form.dialog.setStatus("", "info");
            return problems;
        }
        const texts = problems.map(function (p) { return p.text; });
        form.dialog.setStatus("Still missing: " + texts.join(" · "), "error");
        return problems;
    };

    // Every change: the total again, and the missing list again once Save was tried.
    const onFormChange = function () {
        let total = 0;
        form.itemRows.forEach(function (row) { total += lineTotal(row); });
        form.lblTotal.text = FlowerStore.formatMoney(FlowerStore.roundMoney(total));
        form.itemRows.forEach(function (row, index) {
            row.lblLine.text = "Item " + (index + 1) + (lineTotal(row) ? " · " + FlowerStore.formatMoney(FlowerStore.roundMoney(lineTotal(row))) : "");
            row.btnRemove.visible = form.itemRows.length > 1;
        });
        if (form.hasTriedSave) showProblems();
    };

    const removeItemRow = function (row) {
        form.itemRows.splice(form.itemRows.indexOf(row), 1);
        row.group.remove();
        onFormChange();
    };

    // GROUP: one item: its name, its count, its price each, and a Remove button
    const createItemRow = function () {
        const row = {};
        row.group = VGroup({ width: "100%", height: "auto", align: "left top", gap: 4, clipContent: 0 });
            row.lblLine = Label({ text: "", fontSize: 13, bold: 1, textColor: Black(0.55) });
            HGroup({ width: "100%", height: "auto", align: "left top", gap: 10, wrap: 1, clipContent: 0 });
                VGroup({ width: 0, grow: 1, height: "auto", align: "left top", clipContent: 0, css: { minWidth: ITEM_NAME_MIN_WIDTH + "px" } });
                    row.nameField = TextField({
                        width: "100%", titleText: "ITEM", placeholder: "Red rose",
                        maxLength: TEXT_MAX_LENGTH, onChange: onFormChange,
                    });
                endGroup();
                row.countField = NumberField({
                    width: ITEM_COUNT_WIDTH, titleText: "COUNT", placeholder: "1", value: "1",
                    maxLength: String(MAX_ITEM_COUNT).length, allowNegative: 0, allowDecimal: 0, onChange: onFormChange,
                });
                row.priceField = CurrencyField({
                    width: ITEM_PRICE_WIDTH, titleText: "PRICE EACH", placeholder: "0.00",
                    maxLength: PRICE_MAX_LENGTH, allowNegative: 0, showUnit: 1, unitText: CURRENCY, onChange: onFormChange,
                });
                row.btnRemove = SmartButton({ styleName: "ozden4", labelText: "Remove", onClick: function () { removeItemRow(row); } });
            endGroup();
            row.lblError = NewOrderForm.createFieldError();
        endGroup();
        form.itemRows.push(row);
        return row;
    };

    const addItemRow = function () {
        const row = createIn(form.itemsBox, createItemRow);
        onFormChange();
        row.nameField.input.focus();
    };

    const createSectionTitle = function (text) {
        Label({ text: text, fontSize: 13, bold: 1, textColor: Black(0.55), css: { textTransform: "uppercase", letterSpacing: "0.04em" } });
    };

    const createContent = function () {
        VGroup({ width: "100%", height: "auto", align: "left top", gap: 16, clipContent: 0 });

            VGroup({ width: "100%", height: "auto", align: "left top", gap: 4, clipContent: 0 });
                form.customerField = TextField({
                    width: "100%", titleText: "CUSTOMER", placeholder: "Name of the customer",
                    maxLength: TEXT_MAX_LENGTH, required: 1, requiredText: "The customer's name is needed",
                    onChange: onFormChange,
                });
                form.lblCustomerError = NewOrderForm.createFieldError();
            endGroup();

            createSectionTitle("Items");
            form.itemsBox = VGroup({ width: "100%", height: "auto", align: "left top", gap: 14, clipContent: 0 });
                createItemRow();
            endGroup();
            HGroup({ width: "100%", height: "auto", align: "left center", clipContent: 0 });
                SmartButton({ labelText: "+ Add item", onClick: addItemRow });
            endGroup();

            // GROUP: the total of all the items
            HGroup({ width: "100%", height: "auto", align: "left center", justify: "space-between", gap: 12, padding: [0, 10], border: [0, 1, 0, 0], borderColor: Black(0.1) });
                Label({ text: "Total", fontSize: 17, bold: 1, textColor: Black(0.85) });
                form.lblTotal = Label({ text: FlowerStore.formatMoney(0), fontSize: 22, bold: 1, textColor: Black(0.85) });
            endGroup();

            createSectionTitle("Delivery day");
            form.deliveryPicker = DatePicker({
                width: 260,
                date: FlowerStore.todayKey(),
                minDate: FlowerStore.todayKey(),
                format: "dddd, MMM D, YYYY",
                showClearButton: 0,
                onChange: onFormChange,
            });

        endGroup();
        onFormChange();
    };

    const save = function () {
        form.hasTriedSave = 1;
        const problems = showProblems();
        if (problems.length) {
            const first = problems.find(function (p) { return p.field; });
            if (first) first.field.input.focus();
            return false; // WHY: false keeps the dialog open, with the list of what is missing
        }
        const order = store.addOrder({
            date: FlowerStore.todayKey(),
            deliveryDate: form.deliveryPicker.value,
            customer: readText(form.customerField),
            items: readItems(),
            status: "new",
            note: "",
        });
        options.onSave(order);
    };

    // *** OBJECT VIEW:

    form.dialog = Dialog({
        width: NEW_ORDER_DIALOG_WIDTH,
        titleText: "New order",
        content: createContent,
        closeOnCover: 0, // WHY: a click beside the form must not throw away what was typed
        buttons: [
            { key: "cancel", text: "Cancel", type: "secondary" },
            { key: "save", text: "Save order", type: "primary", onClick: save },
        ],
    });

    return form;

};
