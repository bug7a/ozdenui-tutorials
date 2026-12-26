# Invoice maker

The invoices of a bicycle repair shop, written while the customer waits. The form is on the left. The invoice is on the right, on US Letter sheets, exactly as it will print, and it changes while you type.

- **Who it is for, then the lines:** what was done, Labor or Part, how many, the price of one.
- **Every invoice is kept.** The list shows number, customer, date and total, the newest on top. A few letters of a name find a customer; a click opens the invoice.
- **A printed invoice is a document.** It never changes again: not by typing, not by a new shop address, not by a later version of the app. To change it, make a copy; the copy gets a new number.

## Open it

You need [Node.js](https://nodejs.org). In this folder:

```sh
node _basic/tools/serve.js
```

Then open the address it shows (http://127.0.0.1:3000/) in Chrome, Edge or Safari. Opening `index.htm` with a double click is not enough.

## How it counts

1. Every line: how many × the price of one, rounded to the cent. Half a cent goes up.
2. The lines are added: one sum for labor, one for parts.
3. The discount is a percent of all the labor, one sum, rounded to the cent. It never comes off the parts.
4. The sales tax is 8.25% of all the parts, one sum, rounded to the cent. Labor is never taxed.
5. Total = labor + parts − discount + tax.

Every line must be marked Labor or Part before the invoice can be printed. Money is counted in whole cents, never with decimal numbers, so a total is never off by a cent.

The tests keep these rules, among them an invoice worked out on paper and 100,000 made-up invoices counted a second way:

```sh
node --test tests/
```

## Your invoices are only in this browser

The invoices are kept in this browser, on this computer, and nowhere else. They are not on a server and not in this folder.

- Another browser, another computer or a private window does not have them.
- Clearing the browser's data for this site deletes them all.
- If the browser can not keep a change (its storage is full), a red bar says so at the top of the form.

Keep your printed invoices on paper or as PDF files until the app can make a backup file.
