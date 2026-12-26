# An invoice maker for a bicycle repair shop

An invoice maker, made with seven requests and no line of code by hand. The page was good at once; the money was the hard part. Give the rule as numbers, ask where two right answers differ, let it count a second way, and look at the paper.

- **Try it:** https://bug7a.github.io/ozdenui-tutorials/invoice-maker/
- **The video:** "My AI-built invoice app was 7 dollars off, and it made no mistake", soon on [@js-components](https://www.youtube.com/@js-components)

An AI coding tool (Claude Code, Opus) wrote the code with the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills): 7 requests, 33 minutes of its work. The code is as the tool left it; only this README and the license were added, and by hand: the made-up e-mail address of the shop in the first request (now `hello@example.com`).

## The requests

Each request is one commit, so you can see what it changed.

**1.** Build an invoice maker with OzdenUI. I repair bicycles, alone, and I write the invoice while the customer waits. The form is on the left. The invoice is on the right, as the paper will look, and it changes while I type. Who it is for, then the lines: what I did, how many, the price of one. I can give a discount in percent. The sales tax is 8.25 percent, on parts, not on my work. Racing green on white paper. Fill it with one example, and keep what I type in the browser. I use it on my computer. No questions.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/658d8399a1f5e35f04568a8600477623c468d2d9) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/658d8399a1f5e35f04568a8600477623c468d2d9/invoice-maker)

**2.** The page is right. The total is not the one I would write, and that is my fault: I said discount, and I never said on what. So here is one invoice that I worked out on paper. New chain, 1 at 38.50. Brake pads, 2 at 14.25. These are parts, together 67.00. My work, 1.5 hours at 46.00, is 69.00. The discount is 10 percent, only off my work, because I pay for the parts myself: 6.90. The tax is 8.25 percent of 67.00: 5.53. The total is 134.63. Make this invoice the example. And make it a test that stays in the project, with my numbers, so that no later change can break them. The customer is Nora Field with a blue city bike. My shop is Sample Street Bicycles, 12 Sample Street, Springfield, hello@example.com. No brand names, please.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/f72197ae4ab11e70304d6b322491db05519586f8) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/f72197ae4ab11e70304d6b322491db05519586f8/invoice-maker)

**3.** My numbers are right now. Before I send one to a customer, I have a question. Don't change anything, only answer. Where can this app still write a total that is wrong by a cent, or where would two careful people get two different totals from the same lines? At most six, the worst one first. For each one: the line, the total you write, and the other one.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/6cb469ee12fc04e82b9e745c36945929b9cbb703) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/6cb469ee12fc04e82b9e745c36945929b9cbb703/invoice-maker)

**4.** Good list. Repair number 1. The rest are my decisions, so write them down in AGENTS.md: every line is rounded to the cent, half a cent goes up, then the lines are added. The discount is one sum on all my work, the tax is one sum on all the parts. Now I want proof, not one more example. Write a second way to count the same invoice, the way I do it with a pencil: only whole numbers, nothing shared with the code of the app. Make up 100,000 invoices and let both ways count them. How many are different before your repair, and how many after it? Keep it as a test.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/d42a589266671b58849153e3fe887cf810696ce4) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/d42a589266671b58849153e3fe887cf810696ce4/invoice-maker)

**5.** The numbers are right. Now the paper. I printed a long invoice, 38 lines, and looked at the sheets, not at the screen. There are three. The second one begins at the very edge of the paper, with no names over the columns. The third one says thank you, and nothing else. The paper is a design of its own. Every sheet has a margin on all four sides, the names of the columns, the number of the invoice, and which sheet it is, like 2 of 3. A line is never cut in two. The total never stands on a sheet alone: at least two lines go with it. A short invoice stays on one sheet, as it is now. Print it with 3, 20, 38 and 90 lines, and look at every sheet yourself.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/65fe73dc19d7f27bb33ce31cf859159ab5057b4d) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/65fe73dc19d7f27bb33ce31cf859159ab5057b4d/invoice-maker)

**6.** All sheets are right. Yes, write the sheet rules into AGENTS.md too. Then I pressed New for the next customer, and the invoice before it was gone. I need every one of them. Keep them all, and show me a list: number, customer, date, total, the newest on top. I find one by a few letters of the name, and a click opens it. An invoice that I have printed is a document. It can never change again: not by my typing, not by a new address of my shop, not by a new rule in a later version. If I want to change it, I make a copy with a new number. What I have in the browser now must still be there.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/7a46ab8e03b63e16c7f55dcc82b27f264a62024b) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/7a46ab8e03b63e16c7f55dcc82b27f264a62024b/invoice-maker)

**7.** I used it for a day, and I saw four small things. One: when I open an invoice, the amounts beside my lines are gone until I type something, and the only line can be deleted. It was right before the last change. Two: a new line says Labor before I choose, so a part can go out with no tax. Let nothing be chosen at first, say it in red on that line, and don't print until I choose. Three: when I write a line that is on the second sheet, the paper stays on the first one. Bring it to the line I write. Four: on a phone the amounts beside the lines are cut. Then write a short README.md for this app: what it is, how to open it, how it counts, and that the invoices are only in this browser. Run the tests once, at the end.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/04c12bd8596de037946fe140fd35f16065bdfbb6) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/04c12bd8596de037946fe140fd35f16065bdfbb6/invoice-maker)

## Run it

It needs Node.js and nothing else.

```sh
npx degit bug7a/ozdenui-tutorials/invoice-maker invoice-maker
cd invoice-maker
node _basic/tools/serve.js
```

To go on with it, open the folder in your AI coding tool and ask for the next thing. The tool reads `AGENTS.md`; the library, the components and their documents are in `_basic/`.

[PROJECT.md](PROJECT.md) is the README the project had. License: [Apache 2.0](LICENSE).
