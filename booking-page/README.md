# A booking page for a barber shop

A booking page for a barber shop, made with one photo, six requests and no line of code by hand. Four rules made it good: tell it like a visit, show a picture, ask for the bad days, and send in three customers.

- **Try it:** https://bug7a.github.io/ozdenui-tutorials/booking-page/
- **The video:** "I gave an AI one photo. Six requests later: a booking page", soon on [@js-components](https://www.youtube.com/@js-components)

An AI coding tool (Claude Code, Opus) wrote the code with the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills): 6 requests, 56 minutes of its work. The code is as the tool left it; only this README and the license were added.

## The requests

Each request is one commit, so you can see what it changed.

**1.** Build a booking page for my barber shop, with OzdenUI. Customers open it on their phone. First they choose a service, then a day, then a time. Then they type a name and a phone number, and at the end they see what they booked. One question on each screen, and always a way back. Use sample services for now, and leave the look plain. No questions: where something is open, choose, and tell me what you chose.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/b7695f5ddd6ed0caabb1e4898c801546e9c015f2) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/b7695f5ddd6ed0caabb1e4898c801546e9c015f2/booking-page)

**2.** board.jpg is a photo of the board on my wall. Take the services, the prices and the opening hours from it. And make the page look like it belongs to the same shop: the colors, the letters, the lines. Don't change the steps.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/f573e6cf5829264c9411ce962d729f4b58fa67df) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/f573e6cf5829264c9411ce962d729f4b58fa67df/booking-page)

**3.** Next, the times. Make sample bookings for the next two weeks, each with its own service, and more of them on Saturday. Offer a start every 15 minutes, but only when the whole service fits: before the next customer, before lunch, and before we close. Show the morning and the afternoon apart.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/707616c893ef170e56dc9cb8f6e4587bbe64432d) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/707616c893ef170e56dc9cb8f6e4587bbe64432d/booking-page)

**4.** Three things I see. The board says 9 to 6, but the page says 15:45: write the times the way the board does, 3:45 pm. The free times are only words in a row: make them look like something a thumb can press. And at two in the afternoon, the page says that the morning is fully booked. It is not booked, it is over. Fix these three, and nothing else.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/0834c36682aa08a0bc809889899f170e01fbee8c) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/0834c36682aa08a0bc809889899f170e01fbee8c/booking-page)

**5.** Now the bad days. Saturday is full. It is a quarter to six, and today is over. The name is missing, or the phone number is too short. Somebody else takes my time while I am typing my name. Each time, the page says what happened, and what the customer can do next. Make every one of them happen yourself, and tell me what the customer sees.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/8ff2cf8298baf5dd7fee83ce1a13a1acaaf084d2) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/8ff2cf8298baf5dd7fee83ce1a13a1acaaf084d2/booking-page)

**6.** One small thing first: 12:15 pm stands under Morning. Call the two groups Before lunch and After lunch. Then try the page as three customers: one with a small phone and a big thumb, one at a computer with no mouse, and one who comes back tomorrow to cancel. Repair what stops them. Then build the site, and tell me what is still missing before real customers can use it.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/60069f78df35fea1d75e002c6b593e59539b3310) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/60069f78df35fea1d75e002c6b593e59539b3310/booking-page)

## Run it

It needs Node.js and nothing else.

```sh
npx degit bug7a/ozdenui-tutorials/booking-page booking-page
cd booking-page
node _basic/tools/serve.js
```

To go on with it, open the folder in your AI coding tool and ask for the next thing. The tool reads `AGENTS.md`; the library, the components and their documents are in `_basic/`.

[PROJECT.md](PROJECT.md) is the README the project had. License: [Apache 2.0](LICENSE).
