# Flower Shop Dashboard: Plan

A small dashboard in the browser for one person. It shows the orders in a table, the sales of the
last 30 days and a way to add an order. Orders stay saved on this computer. It is built with
OzdenUI (the web kit, basic.js), with no server and no build step.

Each step ends with something you can look at. Run `node _basic/tools/check.js` after every step
that changes code, and look at the pictures in `.check/`.

**Progress:** all 10 steps are done (2026-12-24), with the status filter and the details panel
added to step 5, and the cards of step 6 and the form of step 8 changed at your request.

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
- Under it, a row of 3 stat tiles (their contents: step 6).
- Under the tiles, the orders table area, so the first orders are on the first screen, and beside
  it the chart of the last 30 days (under it on a narrow page).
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
- Newest first by default. Every column except Items sorts with a click (the first click A→Z / low→high,
  the second the other way). The table's own search box searches the customer, the items and the status.
  - **Correction (after step 10):** the first version did *not* sort on a click. A `DataTable`
    column sorts only with `sortable: 1`, and its default is 0. I read the example in the docs as the
    default and never clicked a title to check. Now every column but Items has `sortable: 1`.
  - Status sorts in the order of the work (New, Ready, Delivered, Cancelled), not alphabetically. Its
    column value is "1 new", "2 ready" and so on, so the search still finds the word.
  - The sort arrows made room tight, so the titles are 13 px, and the widths were measured to hold each
    title and its arrow: 732 px beside the chart, 322 px on a phone (Customer, Total, Status).
  - Items doesn't sort: "12 × Red rose, 1 × Glass vase" has no order a reader would expect.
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
- **To look at:** the 40 sample rows show up. Each sortable title, clicked twice where a mouse would
  click it, puts all 40 rows in order and then in reverse (tested after step 10; the checker view
  `sortedByTotal` repeats it for Total). The Delivered tab
  plus a search for "rose" leaves 6 orders. A click opens the panel, and "Mark as ready" changes the pill
  in the panel, the row and the counts of New and Ready.

## Step 6: The three cards
(Changed at your request: these replace "Sales (30 days)", "Orders (30 days)" and "Average order".)
- **Orders today:** the orders taken today, cancelled ones left out, with their total under the
  number ("$75.00 taken today").
- **Open orders:** the orders that are New or Ready, with the split under it ("2 new · 2 ready").
  It is always the New count plus the Ready count of the table's tabs.
- **Income, last 7 days:** the sales of today and the 6 days before, compared with the 7 days before
  those ("▲ +12% vs the 7 days before ($420.00)"). The sign and the arrow give the direction, and the
  color (green up, red down) only repeats it. With no income in the days before: "No income in …".
- **One list for everything:** `App.refresh()` reads the orders once and gives that list to the
  table, the cards and the chart. The numbers are worked out by `FlowerStore.todayOrders`,
  `openOrders`, `compareIncome` and `salesByDay`, which all take that list. A status change in the
  details panel calls `App.refresh()`.
- **To look at:** the store test checks every number on a small list counted by hand. In the page,
  cancelling a $3 order of today changes Orders today (2 → 1, $75 → $72), Open orders (4 → 3), the
  7-day income and the 30-day total, each by $3.

## Step 7: The 30-day sales chart, beside the table
- `GraphBox` as a **bar chart** (`app/sales-chart.js`): one bar per day, 30 bars, today at the right,
  in one color (`#2a78d6`, which passes the colorblind and contrast checks on white). It has no legend,
  because there's only one series and the title names it. The 30-day total is shown over it.
- It sits **beside the orders**, as tall as the table. When the page is too narrow for both, it goes
  under them, 300 px high.
- Axis: whole dollars, a quiet grid (one line every 64 px or more), and at most 6 day labels.
  GraphBox's tooltip (mouse, touch, or the arrow keys) shows the day and its total with cents.
- Days with no sales show as an empty place on the axis.
- **To look at:** 30 bars, with today on the right. The tallest bar matches the biggest day in the data.

## Step 8: The "New order" dialog
(Changed at your request: the form has only the customer, the items and the delivery day.)
- The "New order" button opens a `Dialog` (`app/new-order-form.js`), made again at every open so it
  starts empty:
  - Customer: `TextField`, required
  - Items: one row per item, with a name (`TextField`), a count (`NumberField`, whole number, 1 by
    default) and a price each (`CurrencyField`, `$`, 0 or more). "+ Add item" adds a row, and
    "Remove" takes one away (hidden while there's only one row). A row with nothing typed in it is
    left out.
  - Each row's title shows its line total ("Item 1 · $42.00"), and the **Total** under the items
    follows every key you press.
  - Delivery day: `DatePicker`, today by default. Days before today can't be chosen.
- The order date is today, and the status is New. There are no fields for them, or for a note.
- **What's missing:** Save stays pressable. If something is missing, it keeps the dialog open and
  writes every missing thing by name above the buttons ("Still missing: the customer's name ·
  item 1: a price"), and the cursor goes to the first one. After that first try, the list follows
  your typing and empties when the form is complete.
- Buttons: "Cancel" and "Save order". Escape closes. A click beside the dialog doesn't, so a stray
  click can't throw away what you typed.
- **To look at:** open the form, press Save with only an item name (you see the list), type
  12 × $3.50 (the total says $42.00), add and remove a row, then save.

## Step 9: Wire it together
- Save → `store.addOrder()`, which writes the order to `localStorage` at once, so it's still there
  after the page is closed → `App.refresh()` → the table, the cards and the chart read it with the
  other orders. The dialog closes and a `Toast` says "Order of Ada Lindqvist saved: $42.00".
- **To look at (tested):** a saved order of 3 × $2 plus 1 × $12, delivered in 2 days, closed the
  dialog, showed up in the table, raised Orders today from 2 to 3 ($75 → $93), was saved with both
  items and the right delivery day, and was still in the store and the table after a reload.

## Step 10: Final check
- **Two fixes you asked for:**
  - On a phone the three cards stand side by side, small (title, number, a short line: "$75",
    "2 new, 2 ready", "▼ −64%", amounts like "$1.5K"), so the orders start on the first screen.
    On a wide page they stay as they were.
  - A just-saved order is the first row of its day. The table keeps the given order between rows of
    the same day, so it now gets the orders newest-added first.
- **Tried by hand (in the checker's browser), and what came out:**
  - A form with mistakes: in the price field, letters can't be typed and a minus is dropped. In the
    count, "2.5" becomes "25", because the field takes whole numbers only and drops the dot. Save then
    named every problem. *Repaired:* on a phone the list above the buttons was out of sight, so each
    field now says what it needs in red under itself. Also, a form whose rows were all empty would
    have reached the store with no items; it now asks for one.
  - No limits: 9999 × $99,999.99 made a $999 million order and "+265577599%" on a card.
    *Repaired:* a count goes up to 999 and a price up to $9,999.99 (the form names it), and a rise of
    1,000% or more shows as "▲ 26534×".
  - A search that finds nothing: "No orders match." It's fine as it is.
  - A very long name (122 letters put in by code, and a 60-letter word with no spaces): the typing
    stops at 60 letters, but a value put in another way went through. *Repaired:* the form cuts
    what it reads to 60. A long name wraps in the table and in the details panel.
  - A name with HTML in it (`<b>…</b>`, `<img onerror=…>`) shows as plain text everywhere.
  - Left as it is: at the very largest amount (999 × $9,999.99) the Total column wraps the number
    onto two lines. Normal amounts fit.
- Not tried: moving through the page with the Tab key only. Every control is a ready component with
  its own keys, but I didn't press Tab through the page.
- `README.md`: how to open it, where the orders are kept, how to publish it, and where things are.
- `node _basic/tools/check.js` passes at 390 px and 1200 px, and `node _basic/tools/build.js` makes
  the site in `dist/`.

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
12. **The cards (step 6):** "Orders today" counts the orders *taken* today, not the deliveries of
    today. Cancelled orders aren't counted. "Open" means New or Ready. "Income" is the sum of the
    orders that aren't cancelled, counted on the order date, as in the chart. Whether an order has
    been delivered or paid doesn't matter, since the store doesn't record payment. "Last 7 days" is
    today and the 6 days before, and the comparison is the 7 days before those.
13. **The form (step 8):** the order date is always today and a new order is always New, since you
    didn't ask for those fields. A note can't be typed yet. Save tells what's missing instead of being
    disabled, because a gray button can't say why. Only a saved order is kept: what's typed in an
    open form is lost if the page is closed before Save.
