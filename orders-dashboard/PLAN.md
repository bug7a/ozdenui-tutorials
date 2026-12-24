# Flower Shop Dashboard: Plan

A small dashboard in the browser for one person. It shows the orders in a table, the sales of the
last 30 days and a way to add an order. Orders stay saved on this computer. It is built with
OzdenUI (the web kit, basic.js), with no server and no build step.

Each step ends with something you can look at. Run `node _basic/tools/check.js` after every step
that changes code, and look at the pictures in `.check/`.

---

## Step 1: Start the project
- Run `npm create basicjs@latest .` in this folder. The folder only has `.git` and `.claude/`, so
  the project goes here, next to the skill. Use no template.
- Read the whole `AGENTS.md`, plus `_basic/docs/component-index.md`. Check the component names
  used below (`SmartTable`, `GraphBox`, `Dialog`, `TextField`, `DatePicker`, `SelectBox`, `Toast`)
  against them. Where they differ, the installed docs are right, and this plan gets corrected.
- Turn on the **minimal light** look, the way `AGENTS.md` describes it.
- **To look at:** `node _basic/tools/serve.js` opens the empty page with no errors in the console.

## Step 2: The page layout (plain objects, no data yet)
- A header with the shop name "Flower Shop" and a button on the right: "New order".
- Under it, a row of 3 stat tiles: **Sales (30 days)**, **Orders (30 days)**, **Average order**.
- Under the tiles, a chart area for the last 30 days.
- Under the chart, the orders table area.
- Build these with `Box`, `Label`, `HGroup` and `VGroup`. For now the content is placeholder text.
- **To look at:** check.js pictures at 1200 px (the main screen) and at 390 px (everything stacks into
  one column, no text cut off).

## Step 3: The data layer (`store.js`, no UI)
- One order: `{ id, date, customer, items, amount, status, note }`
  - `id`: made with `crypto.randomUUID()`
  - `date`: `"YYYY-MM-DD"`, local date
  - `customer`, `items`, `note`: text (`items` is free text, like "12 red roses, 1 vase")
  - `amount`: a number, the order total
  - `status`: `"new" | "ready" | "delivered" | "cancelled"`
- Functions: `loadOrders()`, `saveOrders(list)`, `addOrder(order)`, `salesByDay(days = 30)`
  (returns 30 `{ date, total }` rows, with 0 for days that had no sales), and `stats(days = 30)`.
- Storage: `localStorage`, key `flowerShop.orders.v1`, the list saved as JSON.
  Bad or missing data gives an empty list, and the page still opens.
- Cancelled orders stay in the table but are left out of sales and stats.
- **To look at:** a short `store.test.htm` (or console checks) that adds 3 orders, reloads the
  page and finds them again. `salesByDay` returns exactly 30 rows, and today is the last one.

## Step 4: Sample data (first open only)
- When storage is empty on the first open, add about 25 sample orders spread over the last 30 days,
  so the table and the chart have something to show. Set a flag (`flowerShop.seeded`) so the samples
  never come back after you delete your data.
- A small "Clear sample data" link in the footer.
- **To look at:** the first open fills the store. A reload doesn't add the samples a second time.

## Step 5: The orders table
- `SmartTable` with the columns: Date, Customer, Items, Amount, Status.
- Newest first by default. Sorting by clicking a column, and the table's own search/filter box.
- Amount is right-aligned with 2 decimals. Status is shown as a word (a small colored label if the
  table supports a cell renderer, otherwise plain text).
- An empty state: "No orders yet. Click New order to add one."
- **To look at:** the 25 sample rows show up, sorting by Amount works, and a search for a customer
  name filters the rows.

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
  - Date: `DatePicker`, today by default
  - Customer: `TextField`, required
  - Items: `TextField` (or `TextAreaField`), required
  - Amount: `TextField` with the currency/number variant, required, > 0
  - Status: `SelectBox`, "new" by default
  - Note: `TextAreaField`, optional
- Buttons: "Cancel" and "Save". Enter saves, Escape cancels (the dialog's own keys).
- Errors show next to the field. Save stays disabled until the form is valid.
- **To look at:** open the dialog, try to save an empty form (you see errors), fill it in, save it.

## Step 9: Wire it together
- Save → `addOrder()` → the table, the tiles and the chart all refresh from the store. Then the
  dialog closes and a `Toast` says "Order saved".
- One `refresh()` function redraws all three from the store, and nothing keeps its own copy of the data.
- **To look at:** add an order dated today. It appears at the top of the table, today's bar gets
  taller and the tiles change. Reload the page and it's all still there.

## Step 10: Backup (export / import)
- `localStorage` belongs to this browser on this computer, so clearing the browser data erases it.
  Add two small buttons in the footer:
  - **Export:** downloads `flower-shop-orders-YYYY-MM-DD.json`
  - **Import:** picks a JSON file (`FilePicker`), checks it, and **replaces** the orders after a
    confirm `Dialog`
- **To look at:** export, clear the data, import the file, and the same orders come back.

## Step 11: Final check
- `node _basic/tools/check.js` passes with no lines to fix, at 390 px and at 1200 px.
- Keyboard only: Tab reaches "New order", the dialog fields, Save, the table and the footer buttons.
- Add a short `README.md` that says how to open it (`node _basic/tools/serve.js`) and where the data
  lives.

---

## Choices made (where the request was open)

1. **Kit:** the web kit (`npm create basicjs`), because it runs in the browser. Empty project, no
   template: `panel` brings a side menu and pages that a one-screen dashboard doesn't need.
2. **Look:** minimal, light. The app manages data and gets used at a computer, and minimal gives
   small controls and fits more rows on a screen. The default look is bigger and softer, and it can
   be switched in one place.
3. **Screen:** desktop first. On a phone it still works, in one column.
4. **Storage:** browser `localStorage`, with no server and no database. That's plenty for one
   person and a few thousand orders. The risk is that clearing the browser data deletes the orders,
   so Step 10 adds a JSON export/import as the backup.
5. **"Sales" means** the sum of `amount` for orders that aren't cancelled, grouped by the order
   `date` (local time). "Last 30 days" means today and the 29 days before it.
6. **An order** is one line of free text for the items, plus one total amount. There's no product
   catalog, no stock and no line items. This keeps adding an order fast, and a catalog can come later.
7. **Statuses:** new, ready, delivered, cancelled.
8. **Currency:** one constant, `CURRENCY = "$"`, in `store.js`, with 2 decimals. Change it once and
   it changes everywhere.
9. **Editing and deleting orders:** left out, because the request asks only for adding. The table
   and the store are built so that "edit" and "delete" can be added as one more step each.
10. **Sample data:** shown on the first open, so the chart isn't empty on day one, and it can be
    cleared with one click.
11. **Chart:** bars, because the data is a daily total and each day stands on its own. A line chart
    would suggest a trend between the days.
