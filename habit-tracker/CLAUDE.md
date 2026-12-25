@AGENTS.md

# This project

- **Publish with `node tools/publish.js`, never with `_basic/tools/build.js` alone.** It writes `dist/sw.js`, the
  offline worker. A site without `sw.js` leaves every phone on its old version.
- The saved data (`app/habit-store.js`) keeps its form: the phones of the users have days in it. Never rename the keys
  `small-steps` and `small-steps-test-copy`.
- After a change: `node _basic/tools/check.js`, `node --experimental-websocket tests/nights.js` and, after
  `node tools/publish.js`, `node --experimental-websocket tests/offline.js` (Node 22 and newer: without the flag).
