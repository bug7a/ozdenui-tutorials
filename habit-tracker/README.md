# A habit tracker for my phone

A habit tracker for my phone, made with ten requests and no line of code by hand. One of them was a bad idea, and it was gone in 24 seconds. Four rules: say what it saves first, say what must not change, save every step, and don't wait for tomorrow.

- **Try it:** https://bug7a.github.io/ozdenui-tutorials/habit-tracker/
- **The video:** "Build a habit tracker with AI, and undo any step in 24 seconds", soon on [@js-components](https://www.youtube.com/@js-components)

An AI coding tool (Claude Code, Opus) wrote the code with the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills): 10 requests, 60 minutes of its work. The code is as the tool left it; only this README and the license were added.

## The requests

Each request is one commit, so you can see what it changed.

**1.** Build a habit tracker for my phone, with OzdenUI. Begin with what it saves, because everything else comes from it: my habits, and the days I did each of them. Nothing else: what can be counted from those days is never saved. On top of it, one plain screen: this week, my habits under each other, a tap marks a day, and I can add, rename and remove a habit. No questions: choose what is open, and tell me. When it works, commit it with one sentence that says what I can do now, and do that after every request.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/1ae13206648374c2b9a39664b3c8a1a60920e337) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/1ae13206648374c2b9a39664b3c8a1a60920e337/habit-tracker)

**2.** Now count. A streak is how many days in a row I did a habit. Not done yet today? The streak still stands, because today is not over. But a day I forgot ends it. Show the streak next to every habit, and above the list how much of this week is done. When the app is empty, let me look around with sample habits, and throw them away with one tap. Don't change what is saved.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/7320617840d3f1a1dd95ee2fb81f0822e827044e) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/7320617840d3f1a1dd95ee2fb81f0822e827044e/habit-tracker)

**3.** One number is not fair. It is Thursday, I did everything, and it says 57 percent, because it counts days that did not come yet. Count only the days so far, and today only when I did it, like the streak. Change nothing else: not the screen, not what is saved.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/53696d43ae7e759100c1ec7a5fa545024b4b15fd) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/53696d43ae7e759100c1ec7a5fa545024b4b15fd/habit-tracker)

**4.** Now the look: dark and calm, every habit in its own color, marks as large as my thumb, and the streak as the largest number in its row. When I mark a day I want to feel it: one small motion, nothing loud. Don't touch what it saves or how it counts, and show me that you didn't.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/c0c53007db9eefcc23f2e9c512efe5a9a6915ba6) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/c0c53007db9eefcc23f2e9c512efe5a9a6915ba6/habit-tracker)

**5.** I want to try an idea: the whole month instead of the week. Every habit gets a calendar of this month, one calendar under the other, and the week is gone. I am not sure that it is better, so keep it in one commit that I can take back.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/f2dbdb10ad5b93257ed69f1e1724a02407c35575) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/f2dbdb10ad5b93257ed69f1e1724a02407c35575/habit-tracker)

**6.** I tried it. The month is nice to look back on, but a phone shows one habit at a time, and to mark today I scroll through four calendars. Bring the week back, exactly as it was. And don't erase the try: I want to find it in the history.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/f5b1d01f1f8663c65f36cda37eed737331d3ae94) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/f5b1d01f1f8663c65f36cda37eed737331d3ae94/habit-tracker)

**7.** One part of that try was good, so take it from the history. When I tap the streak of a habit, its month opens, as it looked in the try, and under it stands the longest streak I ever had. I can go back a month at a time. Nothing else on the week changes.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/7e5a29734b0c38ef8db21f28b3eea39bf69b87fe) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/7e5a29734b0c38ef8db21f28b3eea39bf69b87fe/habit-tracker)

**8.** I can't wait until tomorrow to see if this works, so bring tomorrow here. Give me a test day in the address, like ?now=2027-01-04T08:00, and nothing I do on a test day may touch my real days. Then live through the nights that could break a streak: midnight while the app is open, Sunday to Monday, New Year, a flight to another time zone. Each time, write down what I should see before you look. Tell me what surprised you, and repair it.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/57522d09b2e05a4d72daabec321d8a3bb63fbb72) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/57522d09b2e05a4d72daabec321d8a3bb63fbb72/habit-tracker)

**9.** With your test day I found one more. It is Monday morning. Last night I read my ten pages, but I went to bed without marking them. Now my streak of 26 says 0, and Sunday is not on the screen any more. Give me a way to say that I did it. Don't change how the streak counts.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/cc2e0a27b8766e51af011292c51d88fdc052d2d0) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/cc2e0a27b8766e51af011292c51d88fdc052d2d0/habit-tracker)

**10.** Last one: I want it on my home screen like an app, with its own icon, no browser around it, and it must open with no internet. It will live in a folder of my site, next to other apps of mine, so its saved days and its offline files must never touch theirs. When I publish a new version, nobody may be stuck on the old one, and nobody may lose a day. Don't change what I see. Then build the site, and tell me what you could not try.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/bdf60393acf3ed71bb9da30b4fdd8838b761ceed) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/bdf60393acf3ed71bb9da30b4fdd8838b761ceed/habit-tracker)

## After the video

The same tool changed the project later. The folder has the code after it; the links of the requests show the project of the video.

- **The kit keeps the app on the phone.** For request 10 the tool wrote its own scripts: one for the offline files, one for the icons. The kit does both now, for every app: `node _basic/tools/build.js --installable` once, then a plain build for each new version. So the scripts are gone. A phone that has the first version moves to this one by itself, and its days stay. A button you tapped no longer stays bright. ([what it changed](https://github.com/bug7a/ozdenui-tutorials/commit/513127a795717c11c6137323258dcad0c59c818a))

## Run it

It needs Node.js and nothing else.

```sh
npx degit bug7a/ozdenui-tutorials/habit-tracker habit-tracker
cd habit-tracker
node _basic/tools/serve.js
```

To go on with it, open the folder in your AI coding tool and ask for the next thing. The tool reads `AGENTS.md`; the library, the components and their documents are in `_basic/`.

[PROJECT.md](PROJECT.md) is the README the project had. License: [Apache 2.0](LICENSE).
