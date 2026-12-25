# A dashboard for a flower shop

One big prompt gives you a demo. Eight short requests gave this flower shop a dashboard it can really use: orders, sales, a form, a phone view. You do not write the code. Four rules do the work: plan first, ask for one thing at a time, say what you see, and call it done when it was tried.

- **Try it:** https://bug7a.github.io/ozdenui-tutorials/orders-dashboard/
- **The video:** "Why does your AI app fall apart after the first prompt?", soon on [@js-components](https://www.youtube.com/@js-components)

An AI coding tool (Claude Code, Opus) wrote the code with the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills): 8 requests, 56 minutes of its work. The code is as the tool left it; only this README and the license were added.

## The requests

Each request is one commit, so you can see what it changed.

**1.** I want a small dashboard for my flower shop, built with OzdenUI. It runs in the browser, one person uses it, and the orders stay saved on this computer. It needs the orders in a table, the sales of the last 30 days, and a way to add an order. Don't build it yet. Write the steps into PLAN.md, each one small enough to look at. No questions: where something is open, choose, and write your choice down at the end.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/bd0e21c78798fc4c73ad7deaefa2c399c59ffed3) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/bd0e21c78798fc4c73ad7deaefa2c399c59ffed3/orders-dashboard)

**2.** Good plan. Three changes: take the larger, softer look. An order has a delivery day and a list of items, each with a count and a price. And leave the backup out for now. Write that into PLAN.md, then do steps 1 to 4 and stop, so I can look. Make it 40 sample orders.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/af1c64796357ebea97b78762ceb351de0271af94) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/af1c64796357ebea97b78762ceb351de0271af94/orders-dashboard)

**3.** Next, the orders table. I want to sort it, search it, and filter it by status. A click on an order opens its details at the right: the customer, the items, the total, and buttons to change the status.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/83edc45c56d7ca798709681c6ddc09ab2bbb501a) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/83edc45c56d7ca798709681c6ddc09ab2bbb501a/orders-dashboard)

**4.** Three things I see. When I open the page, there is no order on the screen: they start below it. The order of Jonas Weber says Delivered, but its delivery day is tomorrow. And while the details are open, I can't click the next order. Fix these three and nothing else.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/7fdb413636803a3b4c09096c2b8e795d223ec8e3) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/7fdb413636803a3b4c09096c2b8e795d223ec8e3/orders-dashboard)

**5.** Next, the sales. In the three cards: the orders of today, the open orders, and the income of the last 7 days, compared with the 7 days before. Beside the table, the last 30 days as a chart. The numbers must come from the same orders as the table.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/2ae203af33610a6ee92549cf8f9c997ed8003cc0) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/2ae203af33610a6ee92549cf8f9c997ed8003cc0/orders-dashboard)

**6.** Next, adding an order. The New order button opens a form: the customer, the items with a count and a price, and the delivery day. Show the total while I type, say clearly what is missing, and keep the order after the page is closed. Don't change the table.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/137709edd3d61f5ee5f83db35b9d5e4e1418b700) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/137709edd3d61f5ee5f83db35b9d5e4e1418b700/orders-dashboard)

**7.** Last step. On a phone, the three cards push the orders off the screen. And an order I just saved comes third in the table, not first. Fix both. Then try everything yourself once: a form with mistakes, a search that finds nothing, a very long name. Repair what breaks, tell me what you found, and build the site.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/df1e6cb434a7503aacc79a4819d6a4b5f93391bc) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/df1e6cb434a7503aacc79a4819d6a4b5f93391bc/orders-dashboard)

**8.** I clicked the title Total, and nothing was sorted. The other titles do nothing either, but in step 3 you told me that the table sorts. Fix it, then click every title yourself, twice, and tell me what you saw.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/1b27b9c5b8ad66b4bf1f9f05212a84d06e7776ce) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/1b27b9c5b8ad66b4bf1f9f05212a84d06e7776ce/orders-dashboard)

## Run it

It needs Node.js and nothing else.

```sh
npx degit bug7a/ozdenui-tutorials/orders-dashboard orders-dashboard
cd orders-dashboard
node _basic/tools/serve.js
```

To go on with it, open the folder in your AI coding tool and ask for the next thing. The tool reads `AGENTS.md`; the library, the components and their documents are in `_basic/`.

[PROJECT.md](PROJECT.md) is the README the project had. License: [Apache 2.0](LICENSE).
