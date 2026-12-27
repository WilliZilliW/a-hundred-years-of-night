# The study, made with Quest-n-Click

A trial: the first scene of the game, made a second time with a ready-made tool,
[quest'n'click](https://github.com/Quest-n-Click/quest-n-click) 4.8.0. The purpose was to compare it with our own engine. Our own version was better, so the game is not made with this.
Same room, same texts, same rules, same sounds. The pictures are the oil painting from our own game.

## Run it

Needs Node 22 or newer, `ffmpeg` and `cwebp`.

```bash
npm install
npm run assets
npm run dev -- --port 5180
```

| Command | What it does |
|---|---|
| `npm run studio` | The tool's own editor, with the rooms and the graph of the puzzles |
| `npm run check` | Types, references, and what a player would trip on |
| `npm test` | Can the night be finished, does a save read back, and is it the same night as in our own game |
| `npm run prove` | Goes through every night that there can be, about 15 minutes. Last result: 540,708 situations, and the end can be reached from all of them. |
| `npm run build` | The game into `dist/` |
| `node tools/play.mjs <folder>` | Plays the scene through with a real mouse, takes pictures and counts the flashes. Needs the dev server. `--soft` chooses the gentler scares. |
| `node tools/checks.mjs <folder>` | A reload in the middle, less motion, a phone on its side, the largest text |

`URL_OF_GAME=http://127.0.0.1:5181/` in front of the last two plays another address, such as the built version.

## Where things are

- `game/rooms/`: the four views in each of the three times, twelve rooms for the tool.
- `game/night.ts`: what happens whenever something is touched, looked at or used, and the big moments.
- `game/kit.ts`: `SHOWN`, the table of consequences, and what every room has in common.
- `game/diary.ts`: the page, the hints in the margin, the warning at the start and the last page.
- `game/tests/same-night.test.ts`: plays the same random moves in this version and in our own rules and compares the lines, the facts, the places that can be clicked and the things carried.

## When our own game changes

`game/art/` is made from the running game, and `game/layout/` from its hotspots.

```bash
node tools/art.mjs                                  # photographs the game on port 5173
<the Python inside Blender> tools/pack.py           # cuts the photographs into pieces
npm run assets                                      # places, pictures and sounds for the tool
```

The tool's own `quest-n-click assets` is not used, because it shrinks the pictures. `npm run build` skips it with
`PYTHON=true`.

## What the tool gave

- Title screen, pause menu, three save slots, settings, captions, touch and a version that works without a network, all ready.
- A checker that finds missing texts and references, and a solver that proves that the scene can always be finished.
- Rules as data, which are quick to write and read.

## What it cost

- **Light.** The tool draws ready-made pictures. Candlelight, shadows and the pendulum are 24 pictures shown one after another, not calculated. In our own game they are calculated for every frame, and all the looks come from the same source. Here there is only one look, and a second one would double the pictures.
- **Left out for the same reason:** the sunlight that dims as a cloud passes, the dust in the air, the steam.
- **Size of the picture.** The tool keeps a panel under the room. In a window of 1440 by 900 the picture is about 1070 pixels wide. In our own game it fills the window.
- **The diary.** The tool has no such thing. It is a list of choices that has been dressed up, and opening it again after a hint uses an entry of the tool that is not in its documentation, so an update may break it.
- **Lines go on by themselves** after a reading time. Our own game waits for the player.
- **A caption stays** on the screen for a moment after the view has changed.
- **Same name, silent mistake.** An item, a picture and a place that share a name get mixed up, and the checker does not say so. It happened twice.

## Not tested

- On a real phone or tablet, in Safari or Firefox, or on a slow computer.
- By ear. The sounds have been measured, not listened to.
