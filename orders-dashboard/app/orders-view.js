"use strict";

// The orders card: a status filter (pill tabs with counts) over a table that sorts and searches.
// A click on a row (or Enter on the selected row) calls onOrderClick(order).

const ORDERS_TABLE_HEIGHT = 520;

const OrdersView = {};

OrdersView.statuses = {
    new: { text: "New", color: "#E3EEFB", textColor: "#1F5FA8" },
    ready: { text: "Ready", color: "#FDF1D8", textColor: "#8A5A00" },
    delivered: { text: "Delivered", color: "#E2F4E8", textColor: "#1E7B45" },
    cancelled: { text: "Cancelled", color: "#EEEEEC", textColor: "#6B6B6B" },
};

// LABEL: a small colored status pill (the table and the details panel use it)
OrdersView.createStatusPill = function (status) {
    const look = OrdersView.statuses[status];
    return Label({
        text: look.text,
        fontSize: 13,
        bold: 1,
        color: look.color,
        textColor: look.textColor,
        round: 10,
        padding: [10, 3],
    });
};

OrdersView.summarizeItems = function (items) {
    return items.map(function (item) { return item.count + " × " + item.name; }).join(", ");
};

OrdersView.toRow = function (order) {
    return {
        id: order.id,
        date: order.date,
        deliveryDate: order.deliveryDate,
        customer: order.customer,
        items: OrdersView.summarizeItems(order.items),
        total: FlowerStore.orderTotal(order),
        status: order.status,
        statusOrder: OrdersView.toStatusOrder(order.status),
    };
};

// WHY "1 new", "2 ready"...: the Status column sorts on it in the order of the work (not a, b, c), and the search
//     still finds the word.
OrdersView.toStatusOrder = function (status) {
    return (ORDER_STATUSES.indexOf(status) + 1) + " " + status;
};

// It starts empty: view.refresh(orders) fills it, with the same list the cards and the chart get.
// USAGE: const view = OrdersView.create(store, { onOrderClick: function (order) { } }); view.refresh(orders);
OrdersView.create = function (store, options) {

    const view = { store: store };

    // *** PRIVATE FUNCTIONS:

    const showDay = function (cell, value) {
        cell.label.plainText = FlowerStore.formatDay(value);
    };

    const showMoney = function (cell, value) {
        cell.label.plainText = FlowerStore.formatMoney(value);
    };

    const createStatusCell = function (cell, value, row) {
        OrdersView.createStatusPill(row.data.status);
    };

    const countByStatus = function (orders) {
        const counts = { all: 0, new: 0, ready: 0, delivered: 0, cancelled: 0 };
        orders.forEach(function (order) {
            counts.all++;
            counts[order.status]++;
        });
        return counts;
    };

    const makeStatusTabs = function (orders) {
        const counts = countByStatus(orders);
        const tabs = [{ key: "all", text: "All", count: counts.all }];
        ORDER_STATUSES.forEach(function (status) {
            tabs.push({ key: status, text: OrdersView.statuses[status].text, count: counts[status] });
        });
        return tabs;
    };

    const applyStatusFilter = function (status) {
        if (status == "all") {
            view.table.setRowFilter(null);
            return;
        }
        view.table.setRowFilter(function (row) { return row.status == status; });
    };

    // *** PUBLIC FUNCTIONS:

    // The counts of the tabs and the rows of the table from this list of orders (sort, search and filter stay).
    // USAGE: view.refresh(store.loadOrders())
    view.refresh = function (orders) {
        const counts = countByStatus(orders);
        Object.keys(counts).forEach(function (key) {
            view.tabs.setCount(key, counts[key]);
        });
        // WHY reversed: the store adds an order at the end, and the table keeps the given order between rows of
        //     the same day. Newest added first: an order saved now is the first row of today, not the last one.
        view.table.updateRows(orders.slice().reverse().map(OrdersView.toRow));
    };

    // *** OBJECT VIEW:

    view.tabs = Tabs({
        width: "100%",
        variant: "pill",
        tabs: makeStatusTabs([]),
        value: "all",
        ariaLabel: "Order status",
        onChange: function (self) { applyStatusFilter(self.value); },
    });

    view.table = DataTable({
        width: "100%",
        height: ORDERS_TABLE_HEIGHT,
        showSearch: 1,
        // WHY: the table keeps its search box under 60% of its width; 180 px fits that on a phone too.
        searchParams: { placeholder: "Search orders", width: 180 },
        // WHY: on a phone only Customer, Total and Status fit; the hidden columns still sort and search.
        // WHY sortable: 1 on each: a column of DataTable does not sort unless it says so (its default is 0).
        //     Items does not sort: "12 × Red rose, 1 × Glass vase" has no order a reader would expect.
        // WHY the widths: a sortable title needs its text (13 px), 20 px of padding, a 4 px gap and its 16 px arrow:
        //     measured, Customer 71 + 40 = 111, Delivery and Ordered 61 + 40 = 101, Status 88, Total 82. Beside the
        //     chart the table is about 750 px wide (the six columns need 732); on a phone 330 (Customer, Total,
        //     Status need 322).
        columns: [
            { key: "date", title: "Ordered", width: 108, hideBelow: 600, sortable: 1 },
            { key: "deliveryDate", title: "Delivery", width: 112, hideBelow: 480, sortable: 1 },
            { key: "customer", title: "Customer", minWidth: 116, sortable: 1 },
            { key: "items", title: "Items", minWidth: 190, hideBelow: 730, sortable: 0 },
            { key: "total", title: "Total", type: "number", width: 96, align: "right", sortable: 1 },
            { key: "statusOrder", title: "Status", width: 110, createView: createStatusCell, sortable: 1 },
        ],
        style: { titleCell: { fontSize: 13, gap: 4 } },
        rows: [],
        sortKey: "date",
        sortDirection: "desc",
        emptyText: "No orders yet. Click New order to add one.",
        noResultText: "No orders match.",
        paintCell: function (cell, value) {
            const key = cell.column.key;
            if (key == "date" || key == "deliveryDate") showDay(cell, value);
            if (key == "total") showMoney(cell, value);
        },
        onRowClick: function (self, row) {
            const order = store.getOrder(row.data.id);
            if (order) options.onOrderClick(order);
        },
    });

    return view;

};
