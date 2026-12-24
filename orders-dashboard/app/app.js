"use strict";

// The dashboard of the flower shop: a header, three stat tiles, the chart of the last 30 days and the orders.
// Done: steps 1 to 5 of PLAN.md. The tiles and the chart are still placeholders.

const ORDERS_STORAGE_KEY = "flowerShop.orders.v1";
const PAGE_MAX_WIDTH = 1200;
const CARD_PADDING = 20;
const CARD_ROUND = 14;
const TILE_MIN_WIDTH = 220;
const CHART_HEIGHT = 320;

const App = {};

App.colors = {
    ground: "#F3F3F1",
    card: "#FFFFFF",
    line: Black(0.08),
    text: Black(0.85),
    softText: Black(0.55),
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

App.createPlaceholder = function (text) {
    return Label({ text: text, width: "100%", fontSize: 15, textColor: App.colors.softText, css: { whiteSpace: "normal" } });
};

App.createTile = function (titleText) {
    const tile = App.startCard({ width: 0, grow: 1, gap: 6, css: { minWidth: TILE_MIN_WIDTH + "px" } });
        Label({ text: titleText, fontSize: 14, textColor: App.colors.softText });
        tile.lblValue = Label({ text: "–", fontSize: 30, bold: 1, textColor: App.colors.text });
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
            // The form comes in step 8: until then the button is shown but can not be pressed.
            App.btnNewOrder = SmartButton({ tone: "cyan", labelText: "New order", enabled: 0 });
        endGroup();
    endGroup();
};

App.createTiles = function () {
    HGroup({ width: "100%", height: "auto", align: "left top", gap: 16, wrap: 1 });
        App.tileSales = App.createTile("Sales (30 days)");
        App.tileCount = App.createTile("Orders (30 days)");
        App.tileAverage = App.createTile("Average order");
    endGroup();
};

App.createChartCard = function () {
    App.startCard({ height: CHART_HEIGHT });
        App.createCardTitle("Sales, last 30 days");
        App.createPlaceholder("The chart comes in step 7.");
    endGroup();
};

App.createOrdersCard = function () {
    App.ordersCard = App.startCard({ clipContent: 0 });
        App.createCardTitle("Orders");
        App.orders = OrdersView.create(App.store, { onOrderClick: App.openOrder });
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

// *** DATA ON THE PAGE:

App.showSampleButton = function () {
    App.btnClearSamples.visible = FlowerSamples.countIn(App.store) > 0;
};

App.clearSamples = function () {
    FlowerSamples.clearFrom(App.store);
    App.orders.refresh();
    App.showSampleButton();
};

App.openOrder = function (order) {
    App.details.open(order);
};

// A status changed in the details panel: the row, the counts of the tabs (and later the tiles and the chart).
App.onStatusChange = function () {
    App.orders.refresh();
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
            // WHY: the orders are the first thing to work with, so they start on the first screen, over the chart.
            App.createOrdersCard();
            App.createChartCard();
            App.createFooter();
        endGroup();
    endGroup();

    App.details = OrderDetails.create(App.store, { onStatusChange: App.onStatusChange });

    App.lblToday.text = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    App.showSampleButton();

};

// WHY: node _basic/tools/check.js opens these views too, so the details panel is checked at 390 and 1200 px.
window.checkViews = {
    orders: function () {
        App.scrollArea.scrollToObject(App.ordersCard);
    },
    deliveredRoses: function () {
        App.scrollArea.scrollToObject(App.ordersCard);
        App.orders.tabs.setValue("delivered");
        App.orders.table.search("rose");
    },
    details: function () {
        const newest = App.orders.table.getRows()[0];
        if (newest) App.openOrder(App.store.getOrder(newest.id));
    },
};
