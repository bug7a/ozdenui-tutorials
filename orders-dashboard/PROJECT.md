# Flower Shop

A small dashboard for a flower shop, for one person, in the browser: the orders in a table (sort, search, a status
filter, the details of an order with buttons for its status), three cards (orders today, open orders, the income of
the last 7 days against the 7 days before), the sales of the last 30 days as a chart, and a form for a new order.

Made with [basic.js](https://bug7a.github.io/basic.js/) and OzdenUI: the whole interface is written in plain JavaScript.
There is no server and no build step while working on it.

## Open it

```sh
node _basic/tools/serve.js
```

Open the address it prints. It needs Node.js and nothing else. (Opening `index.htm` by double click is not enough.)

## Where the orders are kept

In this browser on this computer (`localStorage`, key `flowerShop.orders.v1`). They stay when the page or the browser
is closed. They are lost when the site data of the browser is cleared, and another browser or computer does not see
them.

On the first open the page adds 40 sample orders, so there is something to look at. **Clear sample data** at the
bottom of the page removes them, and only them; they do not come back.

## Publish it

```sh
node _basic/tools/build.js
```

This makes the ready site in `dist/`. Upload the files inside `dist/` to any web host. Each browser that opens it
keeps its own orders.

## Check it

- `node _basic/tools/check.js`: opens every view at 390 px and 1200 px and lists errors and cut texts (pictures in
  `.check/`).
- `store.test.htm` (open it through the server): the checks of the numbers and the storage. It uses its own
  storage key, so the orders of the shop stay as they are.

## Where things are

| Path | What it holds |
| :--- | :--- |
| `index.htm` | The page: it loads the library, the components and the app files |
| `app/store.js` | The orders, their storage and every number the page shows |
| `app/samples.js` | The sample orders of the first open |
| `app/orders-view.js` | The table and the status filter |
| `app/order-details.js` | The details of an order, at the right |
| `app/sales-chart.js` | The chart of the last 30 days |
| `app/new-order-form.js` | The form of a new order |
| `app/app.js` | The page: the layout, the cards, and the refresh that gives the same orders to all of them |
| `PLAN.md` | The steps it was built in, and the choices made on the way |
| `_basic/` | The library, the components and their documents. Do not change it: an update replaces this folder |
| `dist/` | The ready site, made by the build. Do not change it by hand |
