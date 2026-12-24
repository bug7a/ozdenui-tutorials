"use strict";

// The sales of the last 30 days as bars, one bar a day, today at the right. The total of the 30 days over it.
// Cancelled orders are left out, and a sale counts on its order date (FlowerStore.salesByDay).

const SALES_BAR_COLOR = "#2a78d6"; // one series: one color, no legend (checked: 3:1 and more on the white card)
const SALES_CHART_MAX_LABELS = 6;
const SALES_CHART_TICK_SPACE = 64;

const SalesChart = {};

// The axis and the tooltip: "$400" for a whole amount, "$80.50" with cents.
SalesChart.formatValue = function (value) {
    if (Number.isInteger(value)) return CURRENCY + value.toLocaleString("en-US");
    return FlowerStore.formatMoney(value);
};

// USAGE: const chart = SalesChart.create({ height: 520 }); chart.refresh(orders);
SalesChart.create = function (options) {

    const chart = {};

    // *** PUBLIC FUNCTIONS:

    // USAGE: chart.refresh(store.loadOrders())
    chart.refresh = function (orders) {
        const days = FlowerStore.salesByDay(orders, SALES_DAYS);
        let total = 0;
        days.forEach(function (day) { total += day.total; });
        chart.lblTotal.text = FlowerStore.formatMoney(FlowerStore.roundMoney(total));
        chart.graph.setData({
            labels: days.map(function (day) { return FlowerStore.formatDay(day.date); }),
            datasets: [{ label: "Sales", data: days.map(function (day) { return day.total; }), color: SALES_BAR_COLOR }],
        });
    };

    // USAGE: chart.setHeight(300)
    chart.setHeight = function (height) {
        chart.graph.height = height;
    };

    // *** OBJECT VIEW:

    // GROUP: the total of the 30 days
    VGroup({ width: "100%", height: "auto", align: "left top", gap: 2 });
        chart.lblTotal = Label({ text: "", fontSize: 24, bold: 1, textColor: Black(0.85) });
        Label({ text: "Cancelled orders are left out", width: "100%", fontSize: 13, textColor: Black(0.55), css: { whiteSpace: "normal" } });
    endGroup();

    chart.graph = GraphBox({
        width: "100%",
        height: options.height,
        type: "bar",
        legend: "none",
        maxLabels: SALES_CHART_MAX_LABELS,
        formatValue: SalesChart.formatValue,
        emptyText: "No sales in the last 30 days",
        // WHY: the card around it is the frame; the chart draws no second card. Labels are skipped, not turned.
        //      tickSpace: a line every 64 px or more, so the grid stays quiet on a tall chart.
        style: {
            box: { color: "transparent", border: 0, padding: 0, round: 0 },
            axis: { labelAngle: 0, tickSpace: SALES_CHART_TICK_SPACE },
        },
    });

    return chart;

};
