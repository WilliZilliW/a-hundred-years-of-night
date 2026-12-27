# A Hundred Years of Night

A point-and-click horror adventure for the browser.

A diary turns up in the ruins of a house. Every page takes you back inside, where an old man is trying to survive the night.

Status: first scene in progress. See [CLAUDE.md](CLAUDE.md) for the plan and [docs/study-scene.md](docs/study-scene.md) for the scene.

## Play it

- The game: https://willizilliw.github.io/a-hundred-years-of-night/
- The same scene made with a ready-made tool, for comparison: https://willizilliw.github.io/a-hundred-years-of-night/quest-n-click/

`npm run publish-pages` builds both, checks them and replaces what is there. Only the finished files are published, in the branch `gh-pages`.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

`npm run build` checks types, lint and tests, then writes the game to `dist/`.

`npm run playtest` plays the scene from start to finish in Chrome without a window, with a real mouse and with the keyboard only, and saves pictures to `screenshots/`. The dev server must be running. Set `CHROME` if Chrome is somewhere else than in its usual place on a Mac.

`node tools/looks.mjs` photographs every view in all four looks.

`LOOKS=oil,charcoal node tools/flashes.mjs` films the scares and counts how often the picture flashes. The limit is three in a second. `LOOK=charcoal` in front of a playthrough chooses its look.

`trials/quest-n-click/` is the same scene made with a ready-made tool, for comparison. It has its own [README](trials/quest-n-click/README.md).

## Make the art

The pictures in `public/art/` are made from one Blender model that is built by script. The game runs without any of this. Needs Blender 5.2 and `cwebp`.

```bash
python3 art/study/jobs.py art/cache/study
blender -b --factory-startup --python art/study/render.py -- art/cache/study art/cache/study/jobs.json
<the Python inside Blender> art/study/paint.py art/cache/study public/art/study
blender -b --factory-startup --python art/study/icons.py -- art/cache/study/icons
```

1. `jobs.py` lists every view, time and changing part.
2. `render.py` renders each of them, with the light of every candle in a layer of its own.
3. `paint.py` turns the renders into the painted set and the plain set, and writes `index.json`. The photograph, the charcoal drawing and the look without effects are made from the plain set while the game runs, in `src/game/study/looks.ts`.
4. `icons.py` renders the things that can be carried.

`paint.py` takes names or patterns at the end, such as `'door-now*'`, to redo only some of them.
