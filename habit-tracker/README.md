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

This makes the ready site in `dist/`, with only the files your pages use. It needs Node.js and nothing else. Upload the files inside `dist/` to your host. When Chrome or Edge is installed, the command also checks the site. You can check any time with `node _basic/tools/check.js`.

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
| `assets/` | Your pictures and files |
| `dist/` | The ready site. It is made by the command above: do not change it |
| `_basic/` | The library, the components, examples and documents. Do not change it: an update replaces this folder |

Documents: [Handbook](https://bug7a.github.io/basic.js-handbook/) · [Components](https://bug7a.github.io/js-components/)
