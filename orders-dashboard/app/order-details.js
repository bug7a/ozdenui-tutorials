"use strict";

// The details of one order in a panel at the right: the customer, the dates, the items, the total, the note,
// and buttons that change the status. The content is made again at every open: it must show the order of now.

const DETAILS_PANEL_WIDTH = 420;

const OrderDetails = {};

OrderDetails.colors = {
    text: Black(0.85),
    softText: Black(0.55),
    line: Black(0.1),
};

// The status that usually comes next: its button is the main one (cyan).
OrderDetails.nextStatus = {
    new: "ready",
    ready: "delivered",
};

OrderDetails.forwardTexts = {
    ready: "Mark as ready",
    delivered: "Mark as delivered",
    cancelled: "Cancel order",
};

OrderDetails.backTexts = {
    new: "Back to new",
    ready: "Back to ready",
};

// "Mark as delivered" goes forward, "Back to new" goes back (the order of ORDER_STATUSES)
OrderDetails.statusButtonText = function (fromStatus, toStatus) {
    const isBack = ORDER_STATUSES.indexOf(toStatus) < ORDER_STATUSES.indexOf(fromStatus);
    return isBack ? OrderDetails.backTexts[toStatus] : OrderDetails.forwardTexts[toStatus];
};

// USAGE: const details = OrderDetails.create(store, { onStatusChange: function (order) { } }); details.open(order);
OrderDetails.create = function (store, options) {

    const details = { order: null };

    // *** PRIVATE FUNCTIONS:

    const createSectionTitle = function (text) {
        Label({ text: text, fontSize: 13, bold: 1, textColor: OrderDetails.colors.softText, css: { textTransform: "uppercase", letterSpacing: "0.04em" } });
    };

    const createLine = function () {
        Box({ width: "100%", height: 1, color: OrderDetails.colors.line, position: "relative" });
    };

    // GROUP: a text at the left and a value at the right, on one row
    const createInfoRow = function (labelText, valueText, isBold) {
        HGroup({ width: "100%", height: "auto", align: "left top", gap: 12 });
            VGroup({ width: 0, grow: 1, height: "auto", align: "left top", css: { minWidth: "0px" } });
                Label({ plainText: labelText, width: "100%", fontSize: 15, bold: isBold ? 1 : 0, textColor: OrderDetails.colors.text, css: { whiteSpace: "normal" } });
            endGroup();
            Label({ plainText: valueText, fontSize: 15, bold: isBold ? 1 : 0, textColor: OrderDetails.colors.text });
        endGroup();
    };

    const createItemRow = function (item) {
        HGroup({ width: "100%", height: "auto", align: "left top", gap: 12 });
            VGroup({ width: 0, grow: 1, height: "auto", align: "left top", gap: 2, css: { minWidth: "0px" } });
                Label({ plainText: item.name, width: "100%", fontSize: 15, textColor: OrderDetails.colors.text, css: { whiteSpace: "normal" } });
                Label({ plainText: item.count + " × " + FlowerStore.formatMoney(item.price), fontSize: 13, textColor: OrderDetails.colors.softText });
            endGroup();
            Label({ plainText: FlowerStore.formatMoney(item.count * item.price), fontSize: 15, textColor: OrderDetails.colors.text });
        endGroup();
    };

    const changeStatus = function (status) {
        details.setStatus(status);
    };

    const createStatusButton = function (status) {
        const isNext = OrderDetails.nextStatus[details.order.status] == status;
        const isCancel = status == "cancelled";
        const params = {
            labelText: OrderDetails.statusButtonText(details.order.status, status),
            onClick: function () { changeStatus(status); },
        };
        if (isNext) params.tone = "cyan";
        if (isCancel) params.ask = "Click again to cancel this order.";
        SmartButton(params);
    };

    const statusButtonsFor = function (status) {
        if (status == "cancelled") return [];
        return ORDER_STATUSES.filter(function (s) { return s != status; });
    };

    const createStatusActions = function () {
        const order = details.order;
        createSectionTitle("Status");
        HGroup({ width: "100%", height: "auto", align: "left center", gap: 10 });
            OrdersView.createStatusPill(order.status);
        endGroup();
        if (order.status == "cancelled") {
            HGroup({ width: "100%", height: "auto", align: "left top", gap: 8, wrap: 1, clipContent: 0 });
                SmartButton({ labelText: "Take the order back", onClick: function () { changeStatus("new"); } });
            endGroup();
            return;
        }
        HGroup({ width: "100%", height: "auto", align: "left top", gap: 8, wrap: 1, clipContent: 0 });
            statusButtonsFor(order.status).forEach(createStatusButton);
        endGroup();
    };

    const createContent = function () {
        const order = details.order;
        const content = VGroup({ width: "100%", height: "auto", align: "left top", gap: 14, clipContent: 0, css: { alignItems: "stretch" } });

            // LABEL: the customer
            Label({ plainText: order.customer, width: "100%", fontSize: 24, bold: 1, textColor: OrderDetails.colors.text, css: { whiteSpace: "normal" } });

            VGroup({ width: "100%", height: "auto", align: "left top", gap: 6 });
                createInfoRow("Ordered", FlowerStore.formatLongDay(order.date));
                createInfoRow("Delivery", FlowerStore.formatLongDay(order.deliveryDate));
            endGroup();

            createLine();
            createSectionTitle("Items");
            VGroup({ width: "100%", height: "auto", align: "left top", gap: 10 });
                order.items.forEach(createItemRow);
            endGroup();
            createLine();
            createInfoRow("Total", FlowerStore.formatMoney(FlowerStore.orderTotal(order)), 1);

            if (order.note) {
                createLine();
                createSectionTitle("Note");
                Label({ plainText: order.note, width: "100%", fontSize: 15, textColor: OrderDetails.colors.text, css: { whiteSpace: "normal" } });
            }

            createLine();
            createStatusActions();

        endGroup();
        return content;
    };

    // *** PUBLIC FUNCTIONS:

    // USAGE: details.open(order): shows that order (also when the panel is open already)
    details.open = function (order) {
        details.order = order;
        if (details.content) details.content.remove();
        details.content = createIn(details.holder, createContent);
        details.panel.open();
    };

    // USAGE: details.setStatus("delivered"): saves the status of the open order and shows it
    details.setStatus = function (status) {
        if (!details.order) return;
        const changed = store.setStatus(details.order.id, status);
        if (!changed) return;
        details.open(changed);
        options.onStatusChange(changed);
    };

    // *** OBJECT VIEW:

    details.panel = SidePanel({
        side: "right",
        panelSize: DETAILS_PANEL_WIDTH,
        titleText: "Order details",
        ariaLabel: "Order details",
        // WHY: no backdrop, so a click on another row of the table opens that order while the panel is open.
        showBackdrop: 0,
        onClose: function () {
            if (options.onClose) options.onClose();
        },
    });
    details.panel.startBody();
        // GROUP: the place of the content, made again at every open
        details.holder = VGroup({ width: "100%", height: "auto", align: "left top", clipContent: 0 });
        endGroup();
    details.panel.endBody();

    return details;

};
