# A drag-and-drop board for a small band

A drag-and-drop board for a small band, made with eight requests and no line of code by hand. Before it built the drag, the AI told me all seventeen ways it can end. Four rules: ask how it can end, describe the move with verbs, try it with your own hands, and give the keys the same verbs.

- **Try it:** https://bug7a.github.io/ozdenui-tutorials/kanban-board/
- **The video:** "Build a drag-and-drop board with AI: first ask how a drag can end", soon on [@js-components](https://www.youtube.com/@js-components)

An AI coding tool (Claude Code, Opus) wrote the code with the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills): 8 requests, 34 minutes of its work. The code is as the tool left it; only this README and the license were added.

## The requests

Each request is one commit, so you can see what it changed.

**1.** Build a task board with OzdenUI. My band plays its first show in three weeks, and four of us share the work: Mia, Leo, Sam and Ada. Four columns: To do, Doing, Waiting, Done. A card has a title, a person and a day it must be ready. I can add a card, open it, change it, and delete it. No dragging yet: a menu on the card moves it. Fill it with twelve sample cards, and keep my changes in the browser. Commit when it works, and after every request. No questions.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/04e5af4a3717fa429fb14cf1e380faeb237c3e62) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/04e5af4a3717fa429fb14cf1e380faeb237c3e62/kanban-board)

**2.** Next I want to drag the cards. Don't build it yet, and don't change a file. First tell me every way a drag can end, not only the good one. One short line for each: how it ends, and what happens to the card.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/54a47a86966bab295894a5ed2bae54eb23c44490) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/54a47a86966bab295894a5ed2bae54eb23c44490/kanban-board)

**3.** Good list, and it found one thing: lines 2 and 3 are not what I want. I decide the order, not the day. A card stays where I drop it. The rest is right, so build it like that. And this is how it should feel: I press a card and move, and it lifts off the board and follows my hand. The cards under it step aside and leave a gap, as tall as my card. I let go, and it settles into the gap. When a drag goes wrong, the card flies back to where it was, so I can see that nothing changed.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/96943a3113fc118f31276c6887611b535a3e57d2) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/96943a3113fc118f31276c6887611b535a3e57d2/kanban-board)

**4.** You can't feel a drag. I can. Give me ten things to try with my own hands, in three minutes, the ones most likely to break first. For each one: what I do, and what I should see. Tell me which of them you could not try yourself. Don't change anything.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/9d3645b6fddec592542da7f63eb0b8406267e882) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/9d3645b6fddec592542da7f63eb0b8406267e882/kanban-board)

**5.** I tried all ten. Eight are right, two are not. Number 2, as you expected: I hold a card, scroll the board with the wheel and let go, and the card lands where my hand was before the scroll, out of my sight. Number 4: I drop a card and take the next one right away, and my hand stays empty. And one that was not on your list: after every drop, the message Moved to Done stands on the New card button for some seconds. I saw where the card went, so I don't need it. Keep it for the menu only.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/e46fc39dc5d9dc8487d3b042e3e1d101a64a3034) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/e46fc39dc5d9dc8487d3b042e3e1d101a64a3034/kanban-board)

**6.** Now all ten are right, and the drag feels good, so leave it alone. The look comes next. The board hangs on a laptop in a dark rehearsal room, and I read it from two steps away. Dark, with larger words, and every card in the color of its person, so I see at once who has too much to do. Keep the same columns, the same words and the same moves.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/a3d96ea65b6b2fc47ad609e88163241e9b1abf7b) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/a3d96ea65b6b2fc47ad609e88163241e9b1abf7b/kanban-board)

**7.** Now the same drag without a mouse. Everything my hand can do, my keys can do too: I press Space on a card and it lifts, the arrows carry it up, down and across the columns, Space puts it down, and Escape flies it home. The same gap, the same motion. After it lands I am still on that card, so I can take it again. And someone who can't see the board hears where the card is.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/8b9b1500e6f6bd9ab36881d00bc19d5f72217153) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/8b9b1500e6f6bd9ab36881d00bc19d5f72217153/kanban-board)

**8.** Last one. Put the four names on top. I press Mia and see only her cards, I press Mia again and see everyone. I can drag in that view too, and the cards I don't see must keep their order. And two small things I saw: the day sits too tight in its dark pill, and when I close the menu of a card with Escape, my keys are lost, they should be back on that card. Then build the site, and tell me what you could not try.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/68c580ffc2feec1abb9975c98783aee6a6dfce5d) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/68c580ffc2feec1abb9975c98783aee6a6dfce5d/kanban-board)

## Run it

It needs Node.js and nothing else.

```sh
npx degit bug7a/ozdenui-tutorials/kanban-board kanban-board
cd kanban-board
node _basic/tools/serve.js
```

To go on with it, open the folder in your AI coding tool and ask for the next thing. The tool reads `AGENTS.md`; the library, the components and their documents are in `_basic/`.

[PROJECT.md](PROJECT.md) is the README the project had. License: [Apache 2.0](LICENSE).
