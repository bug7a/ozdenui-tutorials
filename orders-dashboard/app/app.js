"use strict";

// The dashboard of the flower shop: a header, three cards of numbers, the orders with the chart of the last 30 days
// beside them, and a footer. App.refresh() reads the orders once and gives that one list to the table, the cards and
// the chart, so their numbers always come from the same orders.

const ORDERS_STORAGE_KEY = "flowerShop.orders.v1";
const PAGE_MAX_WIDTH = 1200;
const CARD_PADDING = 20;
const CARD_ROUND = 14;
const TILE_MIN_WIDTH = 220;
const INCOME_DAYS = 7;
const CHART_WIDTH = 360;
const ORDERS_MIN_WIDTH = 560;
const NARROW_PAGE_WIDTH = 700;
const NARROW_CHART_HEIGHT = 300;

const App = {};

App.colors = {
    ground: "#F3F3F1",
    card: "#FFFFFF",
    line: Black(0.08),
    text: Black(0.85),
    softText: Black(0.55),
    up: "#006300",
    down: "#C0392B",
};

// *** VIEW HELPERS:

App.startCard = function (props) {
    return VGroup(Object.assign({
        width: "100%",
        height: "auto",
        align: "left top",
        gap: 12,
        padding: CARD_PADDING,
        color: App.colors.card,
        round: CARD_ROUND,
        border: 1,
        borderColor: App.colors.line,
    }, props));
};

App.createCardTitle = function (text) {
    return Label({ text: text, fontSize: 17, bold: 1, textColor: App.colors.text });
};

// GROUP: a card with a title, a big number and a small line under it
App.createTile = function (titleText) {
    const tile = App.startCard({ width: 0, grow: 1, gap: 6, css: { minWidth: TILE_MIN_WIDTH + "px" } });
        Label({ text: titleText, fontSize: 14, textColor: App.colors.softText });
        tile.lblValue = Label({ text: "–", fontSize: 30, bold: 1, textColor: App.colors.text });
        tile.lblNote = Label({ text: "", width: "100%", fontSize: 14, textColor: App.colors.softText, css: { whiteSpace: "normal" } });
    endGroup();
    return tile;
};

// *** THE PAGE:

App.createHeader = function () {
    HGroup({ width: "100%", height: "auto", align: "left center", justify: "space-between", gap: 16, wrap: 1, clipContent: 0 });
        VGroup({ hug: 1, align: "left top", gap: 2 });
            Label({ text: "Flower Shop", fontSize: 28, bold: 1, textColor: App.colors.text });
            App.lblToday = Label({ text: "", fontSize: 14, textColor: App.colors.softText });
        endGroup();
        HGroup({ hug: 1, clipContent: 0 });
            App.btnNewOrder = SmartButton({ tone: "cyan", labelText: "New order", onClick: App.openNewOrder });
        endGroup();
    endGroup();
};

App.createTiles = function () {
    HGroup({ width: "100%", height: "auto", align: "left top", gap: 16, wrap: 1 });
        App.tileToday = App.createTile("Orders today");
        App.tileOpen = App.createTile("Open orders");
        App.tileIncome = App.createTile("Income, last " + INCOME_DAYS + " days");
    endGroup();
};

// GROUP: the orders and the chart side by side; on a narrow page the chart goes under the orders.
// WHY: flex 999 / 1 gives the free room of the row to the orders; when the chart is alone on its line it fills it.
App.createOrdersAndChart = function () {
    HGroup({ width: "100%", height: "auto", align: "left top", gap: 16, wrap: 1, clipContent: 0 });
        App.ordersCard = App.startCard({ clipContent: 0, css: { flex: "999 1 " + ORDERS_MIN_WIDTH + "px", minWidth: "0px" } });
            App.createCardTitle("Orders");
            App.orders = OrdersView.create(App.store, { onOrderClick: App.openOrder });
        endGroup();
        App.chartCard = App.startCard({ css: { flex: "1 1 " + CHART_WIDTH + "px", minWidth: "0px", alignSelf: "stretch" } });
            App.createCardTitle("Sales, last 30 days");
            App.chart = SalesChart.create({ height: App.chartHeight() });
        endGroup();
    endGroup();
};

App.createFooter = function () {
    HGroup({ width: "100%", height: "auto", align: "left center", gap: 12, clipContent: 0 });
        App.btnClearSamples = SmartButton({
            styleName: "ozden4",
            labelText: "Clear sample data",
            ask: "Click again to delete the sample orders.",
            onClick: App.clearSamples,
        });
    endGroup();
};

// Beside the table the chart is as tall as the table; under it, on a phone, it is shorter.
App.chartHeight = function () {
    return page.width < NARROW_PAGE_WIDTH ? NARROW_CHART_HEIGHT : ORDERS_TABLE_HEIGHT;
};

// *** DATA ON THE PAGE:

App.showTodayTile = function (orders) {
    const today = FlowerStore.todayOrders(orders);
    App.tileToday.lblValue.text = String(today.count);
    App.tileToday.lblNote.text = today.count ? FlowerStore.formatMoney(today.total) + " taken today" : "No orders yet today";
};

App.showOpenTile = function (orders) {
    const open = FlowerStore.openOrders(orders);
    App.tileOpen.lblValue.text = String(open.count);
    App.tileOpen.lblNote.text = open.new + " new · " + open.ready + " ready";
};

// "▲ 12% vs the 7 days before ($420.00)": the sign and the arrow say the direction, the color only repeats it.
App.showIncomeTile = function (orders) {
    const income = FlowerStore.compareIncome(orders, INCOME_DAYS);
    const lblNote = App.tileIncome.lblNote;
    App.tileIncome.lblValue.text = FlowerStore.formatMoney(income.current);
    const before = "the " + INCOME_DAYS + " days before (" + FlowerStore.formatMoney(income.previous) + ")";
    if (income.change === null) {
        lblNote.text = "No income in " + before;
        lblNote.textColor = App.colors.softText;
        return;
    }
    const percent = Math.round(Math.abs(income.change) * 100);
    if (percent == 0) {
        lblNote.text = "Same as " + before;
        lblNote.textColor = App.colors.softText;
        return;
    }
    const isUp = income.change > 0;
    lblNote.text = (isUp ? "▲ +" : "▼ −") + percent + "% vs " + before;
    lblNote.textColor = isUp ? App.colors.up : App.colors.down;
};

App.showSampleButton = function (orders) {
    App.btnClearSamples.visible = orders.some(function (order) { return order.sample == 1; });
};

// USAGE: App.refresh(): after any change of the orders
App.refresh = function () {
    const orders = App.store.loadOrders();
    App.orders.refresh(orders);
    App.showTodayTile(orders);
    App.showOpenTile(orders);
    App.showIncomeTile(orders);
    App.chart.refresh(orders);
    App.showSampleButton(orders);
};

App.clearSamples = function () {
    FlowerSamples.clearFrom(App.store);
    App.refresh();
};

App.openOrder = function (order) {
    App.details.open(order);
};

// The form is made again at every open: a new order starts empty.
App.openNewOrder = function () {
    App.newOrderForm = NewOrderForm.open(App.store, { onSave: App.onOrderSaved });
};

// The order is in the store already: the table, the cards and the chart read it with the others.
App.onOrderSaved = function (order) {
    App.refresh();
    Toast.success("Order of " + order.customer + " saved: " + FlowerStore.formatMoney(FlowerStore.orderTotal(order)));
};

const start = function () {

    page.color = App.colors.ground;
    page.title = "Flower Shop";

    App.store = FlowerStore.create(ORDERS_STORAGE_KEY);
    FlowerSamples.addIfFirstOpen(App.store);

    App.scrollArea = ScrollArea({ align: "center top", padding: [16, 24], clipContent: 0 });
        VGroup({ width: "100%", height: "auto", align: "left top", gap: 16, clipContent: 0, css: { maxWidth: PAGE_MAX_WIDTH + "px" } });
            App.createHeader();
            App.createTiles();
            App.createOrdersAndChart();
            App.createFooter();
        endGroup();
    endGroup();

    // A status changed in the details panel: everything is read again from the same orders.
    App.details = OrderDetails.create(App.store, { onStatusChange: App.refresh });

    App.scrollArea.onPageResize(function () { App.chart.setHeight(App.chartHeight()); });

    App.lblToday.text = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    App.refresh();

};

// WHY: node _basic/tools/check.js opens these views too, so they are checked at 390 and 1200 px.
window.checkViews = {
    orders: function () {
        App.scrollArea.scrollToObject(App.ordersCard);
    },
    chart: function () {
        App.scrollArea.scrollToObject(App.chartCard);
    },
    deliveredRoses: function () {
        App.scrollArea.scrollToObject(App.ordersCard);
        App.orders.tabs.setValue("delivered");
        App.orders.table.search("rose");
    },
    newOrder: function () {
        App.openNewOrder();
    },
    newOrderMissing: function () {
        App.openNewOrder();
        const form = App.newOrderForm;
        form.itemRows[0].nameField.setValue("Red rose");
        form.dialog.getButton("save").press();
    },
    newOrderTyped: function () {
        App.openNewOrder();
        const form = App.newOrderForm;
        form.customerField.setValue("Ada Lindqvist");
        form.itemRows[0].nameField.setValue("Red rose");
        form.itemRows[0].countField.setValue("12");
        form.itemRows[0].priceField.setValue("3.5");
        // WHY: setValue() does not call onChange (as typing does); inputFunc() is what a key runs.
        form.itemRows[0].priceField.inputFunc();
    },
    details: function () {
        const newest = App.orders.table.getRows()[0];
        if (newest) App.openOrder(App.store.getOrder(newest.id));
    },
};
