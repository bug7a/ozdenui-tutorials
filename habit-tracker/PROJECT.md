# small-steps

A web app made with [basic.js](https://bug7a.github.io/basic.js/) and OzdenUI. The whole interface is written in plain JavaScript.

## Run it

Serve this folder with a local web server, then open the address it shows:

```sh
node _basic/tools/serve.js
```

It needs Node.js and nothing else. The VS Code **Live Server** extension works too. Some components read files, so opening `index.htm` by double click is not enough.

## Build with AI

Open this folder in Claude Code, Codex or another AI coding tool and describe your app. The tool reads `AGENTS.md` for the rules of the project.

## Try another day

Add a test day to the address: `index.htm?now=2027-01-04T08:00` (the local time; seconds may follow, `T23:59:56`).
The clock of the app starts there and runs on, so midnight can come while the app is open. A blue band says it is a
test day. Marks go to a test copy of your habits (made from your real days the first time); your real days are never
written. **Start over** makes the copy again from your real days; **Back to the real day** leaves the test day.

`node --experimental-websocket tests/nights.js` (Node 22 and newer: `node tests/nights.js`) lives through the nights
that could break a streak in Chrome: midnight with the app open and with a dialog open, Sunday to Monday, New Year, a
flight west and a flight east, a summer time night, a Sunday forgotten until Monday morning. Each step says what should be seen, then what was seen. Pictures:
`.check/nights/`.

## Publish it

```sh
node _basic/tools/build.js
```

This makes the ready site in `dist/`, with `sw.js`, the worker that keeps the app on the phone for use with no
internet. Upload **all** the files inside `dist/`, `sw.js` too, into the folder of the app on your site
(Ex: `/apps/small-steps/`). Any folder works: every path is relative.

- **A new version:** build and upload again. Every change of a file gives a new version (made from the content of the
  files). A phone finds it when the app is opened or comes back to the screen, and loads it when nothing is lost by it:
  not under the finger, not while something is typed or a dialog is open. The days stay: they are saved at every tap,
  in the same form.
- **Next to your other apps:** its offline files are in caches named `basicjs-offline <its folder> <version>`, and it
  deletes only its own old ones. Its saved days are under the keys `small-steps` and `small-steps-test-copy` of the
  site; another app of the site must not use these two keys. A copy of this app in a second folder of the same site
  shares these days with it.
- `node --experimental-websocket tests/offline.js` (Node 22 and newer: `node tests/offline.js`) tries it in Chrome:
  in a folder next to another app, with no internet, through new versions (one published with a file missing), and a
  phone that refuses to save. It builds its own versions, in a copy of the project. Pictures: `.check/offline/`.
- **The icon:** `assets/icon.svg`. After a change to it: `node _basic/tools/build.js --installable` draws the pictures
  in `assets/icons/` again.
- `"basicjs_offline": true` in `manifest.webmanifest` is what makes `sw.js`. Do not take it out: the phones that have the
  app would stay on their old version.

## Update

```sh
npx create-basicjs@latest update
```

This replaces `_basic/`, and `AGENTS.md` when you have not changed it (when you have, the new one is written as `AGENTS.new.md`). Your own files stay as they are.

## Where things are

| Path | What it holds |
| :--- | :--- |
| `index.htm` | The page: it loads the library, the components and your code |
| `app/` | Your code |
| `assets/` | Your pictures and files; the icon of the app |
| `tests/` | The two tests above. `.distignore` keeps them out of `dist/` |
| `dist/` | The ready site. It is made by the command above: do not change it |
| `_basic/` | The library, the components, examples and documents. Do not change it: an update replaces this folder |

Documents: [Handbook](https://bug7a.github.io/basic.js-handbook/) · [Components](https://bug7a.github.io/js-components/)
