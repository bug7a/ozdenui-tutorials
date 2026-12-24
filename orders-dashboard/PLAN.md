# Flower Shop Dashboard: Plan

A small dashboard in the browser for one person. It shows the orders in a table, the sales of the
last 30 days and a way to add an order. Orders stay saved on this computer. It is built with
OzdenUI (the web kit, basic.js), with no server and no build step.

Each step ends with something you can look at. Run `node _basic/tools/check.js` after every step
that changes code, and look at the pictures in `.check/`.

**Progress:** steps 1 to 5 are done (2026-12-24), with the status filter and the details panel
added to step 5. Next: step 6.

**Corrections from the installed docs (step 1):** the kit's default table is `DataTable`
(`SmartTable` is for millions of rows), so step 5 uses `DataTable`. The kit has `NumberField` and
`CurrencyField`, so step 8 uses them for the count and the price.

---

## Step 1: Start the project
- Run `npm create basicjs@latest` and put the project in this folder, next to the skill. Use no
  template. (Done in a temporary subfolder and moved up, because `PLAN.md` made this folder "not empty".)
- Read the whole `AGENTS.md`, plus `_basic/docs/component-index.md`. Check the component names
  used below (`DataTable`, `GraphBox`, `Dialog`, `TextField`, `NumberField`, `CurrencyField`,
  `DatePicker`, `SelectBox`, `Toast`) against them. Where they differ, the installed docs are right,
  and this plan gets corrected.
- Keep the kit's **default look** (light, larger and softer).
- **To look at:** `node _basic/tools/serve.js` opens the empty page with no errors in the console.

## Step 2: The page layout (plain objects, no data yet)
- A header with the shop name "Flower Shop" and a button on the right: "New order".
- Under it, a row of 3 stat tiles: **Sales (30 days)**, **Orders (30 days)**, **Average order**.
- Under the tiles, the orders table area, so the first orders are on the first screen.
- Under the orders, a chart area for the last 30 days.
- Build these with `Box`, `Label`, `HGroup` and `VGroup`. For now the content is placeholder text.
- **To look at:** check.js pictures at 1200 px (the main screen) and at 390 px (everything stacks into
  one column, no text cut off).

## Step 3: The data layer (`store.js`, no UI)
- One order:
  ```
  { id, date, deliveryDate, customer, items: [{ name, count, price }], status, note }
  ```
  - `id`: made with `crypto.randomUUID()`
  - `date`: the day the order was taken, `"YYYY-MM-DD"`, local date
  - `deliveryDate`: the day the flowers are delivered, `"YYYY-MM-DD"`, on or after `date`
  - `items`: one or more lines. `name` is text ("Red rose"), `count` is a whole number ≥ 1, and
    `price` is the price of one piece (≥ 0, 2 decimals)
  - `status`: `"new" | "ready" | "delivered" | "cancelled"`
  - `note`: text, optional
- The order total isn't stored. `orderTotal(order)` works it out as the sum of `count × price`, so it
  can never disagree with the items.
- Functions: `loadOrders()`, `saveOrders(list)`, `addOrder(order)`, `orderTotal(order)`,
  `salesByDay(days = 30)` (returns 30 `{ date, total }` rows, with 0 for days that had no sales),
  `stats(days = 30)`, and (added in step 5) `getOrder(id)` and `setStatus(id, status)`.
- Storage: `localStorage`, key `flowerShop.orders.v1`, the list saved as JSON.
  Bad or missing data gives an empty list, and the page still opens.
- Cancelled orders stay in the table but are left out of sales and stats.
- **To look at:** a short `store.test.htm` that adds 3 orders, reloads the page and finds them again.
  `salesByDay` returns exactly 30 rows, and today is the last one.

## Step 4: Sample data (first open only)
- When storage is empty on the first open, add **40 sample orders** spread over the last 30 days,
  each with 1 to 3 items from a short flower list, so the table and the chart have something to show.
  Set a flag (`flowerShop.seeded`) so the samples never come back after you delete your data.
  Sample orders carry `sample: 1`. They're made from a fixed seed, so they're the same on every
  computer, and the first 2 orders are always from today.
- A sample's status follows its delivery day. Before that day it's New or Ready, on the day it's Ready
  or Delivered, and after it it's Delivered (a few are Cancelled at any time).
- The flag holds the version of the samples (now 2). A store that still has version 1 samples, which
  could be Delivered before their delivery day, gets the new samples once. Your own orders stay, and
  cleared samples stay away.
- A small "Clear sample data" button in the footer. It asks again before it deletes, and it removes
  only the sample orders, never the ones you add.
- **To look at:** the first open fills the store with 40 orders. A reload doesn't add them a second time.

## Step 5: The orders table, the status filter and the details panel
- `DataTable` (`app/orders-view.js`) with the columns: Ordered, Delivery, Customer, Items, Total, Status.
- Items shows a short summary ("12 × Red rose, 1 × Glass vase"). Total is `orderTotal(order)`,
  right-aligned with 2 decimals. The dates show as "Dec 24" but sort by the real day.
- Newest first by default. Every column except Items sorts with a click. The table's own search box
  searches the customer, the items and the status.
- Status is a small colored pill (`createView` of the column).
- **Status filter:** pill `Tabs` over the table: All, New, Ready, Delivered, Cancelled, each with its
  count. It works together with the search (`setRowFilter`).
- **On a phone** only Customer, Total and Status are shown (`hideBelow`). The hidden columns still
  sort and search.
- **Details:** a click on a row (or Enter on the selected row) opens a `SidePanel` at the right
  (`app/order-details.js`): the customer, the order date and the delivery day ("Today", "Tomorrow",
  "Sunday, Dec 27"), each item with count × price and its line total, the total, the note, and the status.
  The panel has no backdrop, so the table stays clickable: a click on another row shows that order in the
  open panel. It closes with its × or Escape.
- **Status buttons** in the panel, one for each other status: the usual next step is the main
  (cyan) button (New → "Mark as ready", Ready → "Mark as delivered"), going backwards says "Back to …",
  and "Cancel order" asks again before it cancels. A cancelled order has one button: "Take the order back"
  (to New). A change saves at once (`store.setStatus`), redraws the panel, and updates the row and the
  tab counts. Sorting, search and filter stay as they were.
- Empty states: "No orders yet. Click New order to add one." and "No orders match."
- **To look at:** the 40 sample rows show up. Sorting by Total and by Delivery works. The Delivered tab
  plus a search for "rose" leaves 6 orders. A click opens the panel, and "Mark as ready" changes the pill
  in the panel, the row and the counts of New and Ready.

## Step 6: The stat tiles
- Fill the 3 tiles from `stats(30)`: total sales, number of orders, average order (total / count,
  or "–" when there are no orders).
- **To look at:** the numbers match a hand count of the sample data (check one by hand).

## Step 7: The 30-day sales chart
- Read the `dataviz` skill before writing this step.
- `GraphBox` as a **bar chart**: one bar per day, 30 bars, in a single color. X axis: the day
  (label every 5th day, like "Dec 1"). Y axis: sales amount. A tooltip on hover shows the date and
  the total.
- Days with no sales show as a zero bar, not as a gap.
- If `GraphBox` can't do bars or tooltips, switch to a line chart, and note that here.
- **To look at:** 30 bars, with today on the right. The tallest bar matches the biggest day in the data.

## Step 8: The "New order" dialog
- The "New order" button opens a `Dialog` with a form:
  - Order date: `DatePicker`, today by default
  - Delivery day: `DatePicker`, today by default, not before the order date
  - Customer: `TextField`, required
  - Items: a list of rows. Each row has a name (`TextField`), a count (`NumberField`, ≥ 1), a price
    (`CurrencyField`, ≥ 0) and a remove button. Under the list, "Add item" adds a
    row. It starts with one empty row, and at least one row is required.
  - The running total under the items (sum of count × price), updated as you type
  - Status: `SelectBox`, "new" by default
  - Note: `TextAreaField`, optional
- Buttons: "Cancel" and "Save". Enter saves, Escape cancels (the dialog's own keys).
- Errors show next to the field. Save stays disabled until the form is valid.
- **To look at:** open the dialog, try to save an empty form (you see errors), add two items and see
  the total change, then save.

## Step 9: Wire it together
- Save → `addOrder()` → the table, the tiles and the chart all refresh from the store. Then the
  dialog closes and a `Toast` says "Order saved".
- One `refresh()` function redraws all three from the store, and nothing keeps its own copy of the data.
- **To look at:** add an order dated today. It appears at the top of the table, today's bar gets
  taller and the tiles change. Reload the page and it's all still there.

## Step 10: Final check
- `node _basic/tools/check.js` passes with no lines to fix, at 390 px and at 1200 px.
- Keyboard only: Tab reaches "New order", the dialog fields, Save, the table and the footer button.
- Add a short `README.md` that says how to open it (`node _basic/tools/serve.js`) and where the data
  lives.

---

## Choices made (where the request was open)

1. **Kit:** the web kit (`npm create basicjs`), because it runs in the browser. Empty project, no
   template: `panel` brings a side menu and pages that a one-screen dashboard doesn't need.
2. **Look:** the kit's default look, light, larger and softer (your choice).
3. **Screen:** desktop first. On a phone it still works, in one column.
4. **Storage:** browser `localStorage`, with no server and no database. That's plenty for one
   person and a few thousand orders. Clearing the browser data deletes the orders; a backup
   (export/import) is left out for now, at your request.
5. **Two dates per order:** the order date (when it was taken) and the delivery day. **Sales are
   counted on the order date**, since that is when the sale happens. "Last 30 days" means today
   and the 29 days before it. Delivery is shown and sortable in the table.
6. **Items:** each order has a list of items with a count and a price per piece. The total is
   always worked out from the items, never typed in or stored. There's no product catalog: an item
   name is free text, and the sample data uses a short flower list.
7. **Statuses:** new, ready, delivered, cancelled.
8. **Currency:** one constant, `CURRENCY = "$"`, in `store.js`, with 2 decimals. Change it once and
   it changes everywhere.
9. **Editing and deleting orders:** left out, because the request asks only for adding. The table
   and the store are built so that "edit" and "delete" can be added as one more step each.
10. **Sample data:** 40 orders on the first open, so the chart isn't empty on day one, and they can
    be cleared with one click.
11. **Chart:** bars, because the data is a daily total and each day stands on its own. A line chart
    would suggest a trend between the days.
