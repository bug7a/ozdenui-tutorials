"use strict";

// The dashboard of the flower shop: a header, three stat tiles, the chart of the last 30 days and the orders.
// Steps 2 to 4 of PLAN.md: the layout with placeholders, the store and the sample data.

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
    App.startCard();
        App.createCardTitle("Orders");
        App.lblOrdersPlaceholder = App.createPlaceholder("");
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

App.showStoreSummary = function () {
    const orderCount = App.store.loadOrders().length;
    const sampleCount = FlowerSamples.countIn(App.store);
    App.lblOrdersPlaceholder.text = orderCount + " orders saved (" + sampleCount + " of them samples). The table comes in step 5.";
    App.btnClearSamples.visible = sampleCount > 0;
};

App.clearSamples = function () {
    FlowerSamples.clearFrom(App.store);
    App.showStoreSummary();
};

const start = function () {

    page.color = App.colors.ground;
    page.title = "Flower Shop";

    App.store = FlowerStore.create(ORDERS_STORAGE_KEY);
    FlowerSamples.addIfFirstOpen(App.store);

    ScrollArea({ align: "center top", padding: [16, 24], clipContent: 0 });
        VGroup({ width: "100%", height: "auto", align: "left top", gap: 16, clipContent: 0, css: { maxWidth: PAGE_MAX_WIDTH + "px" } });
            App.createHeader();
            App.createTiles();
            App.createChartCard();
            App.createOrdersCard();
            App.createFooter();
        endGroup();
    endGroup();

    App.lblToday.text = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    App.showStoreSummary();

};
