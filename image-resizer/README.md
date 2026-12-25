# A desktop app that makes photos small enough for an email

A desktop app that makes a folder of photos small enough for an email, made with five requests and no line of code by hand. I never said a size or a quality. Four rules did the work: say the goal, let it show you and choose with your eyes, try first what it didn't try, and ask about what you can't see.

- **Its window in your browser:** https://bug7a.github.io/ozdenui-tutorials/image-resizer/ (sample data: only the real app reads and writes files)
- **The video:** "Which photo is 19x smaller? I let AI choose, then used my eyes", soon on [@js-components](https://www.youtube.com/@js-components)

An AI coding tool (Claude Code, Opus) wrote the code with the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills): 5 requests, 139 minutes of its work. The code is as the tool left it; only this README and the license were added.

## The requests

Each request is one commit, so you can see what it changed.

**1.** Build me a desktop app with OzdenUI and its Tauri template: Small Copies. I drop photos or a whole folder on its window, and small copies of them go into a new folder beside my own. I don't know which size or quality I need, so don't ask me: I only say where they go, an email, a web page or a big screen, and you choose the rest and tell me why. My own photos are only read, never changed. While it works, I see every photo with its size before and after, and I can stop.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/a5539bfb51760359e29a0bc0cdac519553fcff93) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/a5539bfb51760359e29a0bc0cdac519553fcff93/image-resizer)

**2.** It works, but is your quality good? A number tells me nothing, so let me choose with my eyes. In photos/ are six photos of mine, only for trying: they stay out of the app. Make a blind test, one picture that I can open: for each photo, cut out the part where a small copy suffers most, and show that part five times beside each other, from my original to a copy that is far too small. Mix them up, and write only a letter on each. I tell you what I see, then you tell me what I picked.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/82b4625d9ff24e9b3d7d351098ca4f3723ccb9dd) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/82b4625d9ff24e9b3d7d351098ca4f3723ccb9dd/image-resizer)

**3.** I looked. One is bad in every row: A on the balloons, B on the harbor, D on the menu, B on the mountains and on the sea, C on the tulips. The other four look the same to me, so if your email copy is one of them, it is good enough. What did I pick? Now put this into the app: I click a finished photo and see my own and its small copy in the same place, with a line between them that I can drag. In a browser, use small versions of my six photos as the samples: those may go into the app.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/99e51c118910d0a293a862f64a717965aa7db843) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/99e51c118910d0a293a862f64a717965aa7db843/image-resizer)

**4.** The line doesn't move with my mouse, and a double click does nothing. You wrote that you hadn't tried it, and that is exactly where it broke. Repair it, and try it the way I do, with a mouse. Then one question, only answer it and change nothing for it: what do my photos carry that I can't see, and what of it goes out with a copy?<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/2dcd4fde7718d66259bb46e3454ab2a572404405) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/2dcd4fde7718d66259bb46e3454ab2a572404405/image-resizer)

**5.** I gave the app photos that I broke on purpose. One is half downloaded: the app says 96% smaller, but half of its copy is gray. Such a photo gets no copy. It and the other broken ones, a web page with the name of a photo and an empty file, say what is wrong in words that I understand. And a photo that is already small leaves my place, my name and the serial number at home too, with its picture untouched. Edit only copies.rs and run nothing: I try it myself.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/186cc93ac5ae21a9a4e6f9eca8ced01994d7f4fd) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/186cc93ac5ae21a9a4e6f9eca8ced01994d7f4fd/image-resizer)

## Run it

It needs [Rust and the tools of Tauri](https://tauri.app/start/prerequisites/) and the Tauri CLI (`cargo install tauri-cli --locked`).

```sh
npx degit bug7a/ozdenui-tutorials/image-resizer image-resizer
cd image-resizer
cargo tauri dev
```

Only the page, in a browser, with sample data: `node _basic/tools/serve.js`.

To go on with it, open the folder in your AI coding tool and ask for the next thing. The tool reads `AGENTS.md`; the library, the components and their documents are in `_basic/`.

[PROJECT.md](PROJECT.md) is the README the project had. License: [Apache 2.0](LICENSE).
