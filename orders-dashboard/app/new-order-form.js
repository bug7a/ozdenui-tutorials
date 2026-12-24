"use strict";

// The form of a new order in a dialog: the customer, the items (a name, a count, a price each), the delivery day.
// The total follows the typing. Save says what is missing, by name, and after that first try the list follows the
// typing too. A saved order goes into the store at once (localStorage), so it is there after the page is closed.
// The order date is today and the status is "new".

const NEW_ORDER_DIALOG_WIDTH = 600;
const ITEM_NAME_MIN_WIDTH = 200;
const ITEM_COUNT_WIDTH = 100;
const ITEM_PRICE_WIDTH = 150;
const TEXT_MAX_LENGTH = 60;

const NewOrderForm = {};

// USAGE: NewOrderForm.open(store, { onSave: function (order) { } });
NewOrderForm.open = function (store, options) {

    const form = { itemRows: [], hasTriedSave: 0 };

    // *** PRIVATE FUNCTIONS:

    const readText = function (field) {
        return String(field.getValue() || "").trim();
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

    // What is missing, in words: ["the customer's name", "item 2: a price"]
    const findMissing = function () {
        const missing = [];
        if (readText(form.customerField) === "") missing.push("the customer's name");
        const filledRows = form.itemRows.filter(function (row) { return !isRowEmpty(row); });
        if (filledRows.length == 0) missing.push("at least one item (a name and a price)");
        form.itemRows.forEach(function (row, index) {
            if (isRowEmpty(row)) return;
            const label = "item " + (index + 1) + ": ";
            const count = readCount(row);
            if (readText(row.nameField) === "") missing.push(label + "a name");
            if (!Number.isInteger(count) || count < 1) missing.push(label + "a count of 1 or more");
            if (row.priceField.getValueAsNumber() === null) missing.push(label + "a price");
        });
        if (!form.deliveryPicker.value) missing.push("the delivery day");
        return missing;
    };

    // The first field that needs something, for the focus after a Save that can not save.
    const findFirstMissingField = function () {
        if (readText(form.customerField) === "") return form.customerField;
        for (const row of form.itemRows) {
            if (isRowEmpty(row) && form.itemRows.length > 1) continue;
            if (readText(row.nameField) === "") return row.nameField;
            const count = readCount(row);
            if (!Number.isInteger(count) || count < 1) return row.countField;
            if (row.priceField.getValueAsNumber() === null) return row.priceField;
        }
        return null;
    };

    const showMissing = function () {
        const missing = findMissing();
        if (missing.length == 0) {
            form.dialog.setStatus("", "info");
            return missing;
        }
        form.dialog.setStatus("Still missing: " + missing.join(" · "), "error");
        return missing;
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
        if (form.hasTriedSave) showMissing();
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
                    maxLength: 4, allowNegative: 0, allowDecimal: 0, onChange: onFormChange,
                });
                row.priceField = CurrencyField({
                    width: ITEM_PRICE_WIDTH, titleText: "PRICE EACH", placeholder: "0.00",
                    allowNegative: 0, showUnit: 1, unitText: CURRENCY, onChange: onFormChange,
                });
                row.btnRemove = SmartButton({ styleName: "ozden4", labelText: "Remove", onClick: function () { removeItemRow(row); } });
            endGroup();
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

            form.customerField = TextField({
                width: "100%", titleText: "CUSTOMER", placeholder: "Name of the customer",
                maxLength: TEXT_MAX_LENGTH, required: 1, requiredText: "The customer's name is needed",
                onChange: onFormChange,
            });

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
        const missing = showMissing();
        if (missing.length) {
            const field = findFirstMissingField();
            if (field) field.input.focus();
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
