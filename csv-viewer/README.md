# A viewer for very large CSV files

A desktop app for very large CSV files, made with four requests and no line of code by hand. It opens five million rows in a tenth of a second. Then one quote mark in one note hid four million of them, with no error. Four rules: the large file first, say fast as a number, measure before you repair, never silent.

- **Its window in your browser:** https://bug7a.github.io/ozdenui-tutorials/csv-viewer/ (sample data: only the real app reads and writes files)
- **The video:** "One quote mark hid 4 million rows. My AI-built app said nothing", soon on [@js-components](https://www.youtube.com/@js-components)

An AI coding tool (Claude Code, Opus) wrote the code with the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills): 4 requests, 70 minutes of its work. The code is as the tool left it; only this README and the license were added.

## The requests

Each request is one commit, so you can see what it changed.

**1.** Build a desktop app with OzdenUI that opens very large CSV files. I work on Windows. I rent out bicycles in a city, my file has five million rides, and my spreadsheet stops at one million rows. So make the large file first, before the app: a small program in the project that writes five million rides into the temp folder of the computer, never into the project. Ride number, start, from, to, bicycle, minutes, price, note. Everything in it is made up: no real place, no person, no brand, no e-mail. Bicycle 0417 is lost, and you know the row of its last ride. Then the app, called Long Table: I open the file, I see its first rows at once, and I can scroll to the very last one. It never changes my file. No search yet. No questions.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/766df9813428f638681d698c02285f8cdcd72b1e) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/766df9813428f638681d698c02285f8cdcd72b1e/csv-viewer)

**2.** Five million rides open in a tenth of a second, and the last one is there. Now find my bicycle. Over the table I write 0417, and only the rides that match stay, each with its own row number in the file. I can look in one column or in all of them. I can put a second condition on top: minutes over 60, or a start between two days. One line says how many were found. I can go on typing at any moment, and the search never stops my window. A click on a ride that was found shows it in its place, between the rides before and after it. The identifier is io.github.bug7a.long-table. Change nothing else, and run the checks once, at the end.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/4f46300962356bc5c56091eefc7b021b269b78ff) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/4f46300962356bc5c56091eefc7b021b269b78ff/csv-viewer)

**3.** I measured it in the built app. 0417 takes a tenth of a second in five million rides. But the rides of two days, start between 2026-02-25 and 2026-02-26 with no text, take 5.3 seconds, and the first one shows up after 5.1. Fast is a number: I want every search to end in one second, with less than 100 MB of memory. Don't guess, and don't repair anything yet. Measure first where the five seconds go, step by step, and write the list with its times into your answer. Then change only the largest piece, measure again, and stop as soon as my number is there. The rides that are found must stay the same, to the last one: show me the count before and after.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/a20b968e17f7dd12b322782780f44a511b1de144) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/a20b968e17f7dd12b322782780f44a511b1de144/csv-viewer)

**4.** Fast enough, leave the rest. Now the files that people make. In row 1,000,000 of the large file I typed one quote mark into a note: New tyre 26" wide. The app says 1,000,000 rows, and nothing else. Four million rides are gone, with no error. A mark that opens a note and never closes does the same. One wrong mark may spoil one row, never the rest of my file. And the app must never be silent: when a row does not look like the others, count it, say so beside the number of rows, and a click brings me to the first one. I know the answer: 5,000,000 rides. Then three small things. A file with only six rides says "Counting the rows... 100%" and never ends. A file from an old Windows program shows Caf� instead of Café. And on my Windows the title minutes is cut: "minut...". Run the checks once, at the end.<br>
[What it changed](https://github.com/bug7a/ozdenui-tutorials/commit/b4e93f53bc664a2cf70d9c14e5144275ee12cc6e) · [The project after it](https://github.com/bug7a/ozdenui-tutorials/tree/b4e93f53bc664a2cf70d9c14e5144275ee12cc6e/csv-viewer)

## Run it

It needs [Rust and the tools of Tauri](https://tauri.app/start/prerequisites/) and the Tauri CLI (`cargo install tauri-cli --locked`).

```sh
npx degit bug7a/ozdenui-tutorials/csv-viewer csv-viewer
cd csv-viewer
cargo tauri dev
```

Only the page, in a browser, with sample data: `node _basic/tools/serve.js`.

To go on with it, open the folder in your AI coding tool and ask for the next thing. The tool reads `AGENTS.md`; the library, the components and their documents are in `_basic/`.

[PROJECT.md](PROJECT.md) is the README the project had. License: [Apache 2.0](LICENSE).
