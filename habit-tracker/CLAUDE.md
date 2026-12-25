@AGENTS.md

# This project

- **Publish all the files of `dist/`**, made by `node _basic/tools/build.js`, `sw.js` too: a site without it leaves every
  phone on its old version. Never take `"basicjs_offline"` out of `manifest.webmanifest`: it makes `sw.js`.
- The saved data (`app/habit-store.js`) keeps its form: the phones of the users have days in it. Never rename the keys
  `small-steps` and `small-steps-test-copy`.
- After a change: `node _basic/tools/check.js`, `node --experimental-websocket tests/nights.js` and
  `node --experimental-websocket tests/offline.js` (Node 22 and newer: without the flag).
