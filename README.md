# A Hundred Years of Night

A point-and-click horror adventure for the browser.

A diary turns up in the ruins of a house. Every page takes you back inside, where an old man is trying to survive the night.

Status: the whole game can be played, from the ruin to the ruin: a prologue and eleven chapters. See [CLAUDE.md](CLAUDE.md) for the plan, [docs/chapters.md](docs/chapters.md) for the whole story, and [docs/study-scene.md](docs/study-scene.md), [docs/kitchen-scene.md](docs/kitchen-scene.md), [docs/cellar-scene.md](docs/cellar-scene.md), [docs/wind-scene.md](docs/wind-scene.md), [docs/ravine-scene.md](docs/ravine-scene.md), [docs/household-scene.md](docs/household-scene.md), [docs/shore-scene.md](docs/shore-scene.md), [docs/run-scene.md](docs/run-scene.md), [docs/other-scene.md](docs/other-scene.md), [docs/steps-scene.md](docs/steps-scene.md) and [docs/last-scene.md](docs/last-scene.md) for the chapters. The last of these gives away the ending.

## Play it

https://willizilliw.github.io/a-hundred-years-of-night/

Every push to `main` publishes itself: GitHub builds the game, checks it and replaces what is there ([publish.yml](.github/workflows/publish.yml)). If a check or a test fails, the old version stays. A push that changes nothing but documents or the sources of the art is not published. Only the finished files go out, in the branch `gh-pages`.

`npm run publish-pages` does the same by hand. It refuses any other branch, anything that is not committed, and an engine that is not a pushed version.

## Run it

Needs Node 22 or newer. The engine is a repository of its own, [adventure-engine](https://github.com/WilliZilliW/adventure-engine), and comes along as a git submodule.

```bash
git clone --recurse-submodules https://github.com/WilliZilliW/a-hundred-years-of-night.git
cd a-hundred-years-of-night
npm install
npm run dev
```

If `src/engine` is empty, or after pulling a change that has a new version of the engine: `git submodule update --init`.

`npm run build` checks types, lint and tests, those of the engine too, then writes the game to `dist/`.

`npm run playtest` plays every chapter from start to finish in Chrome without a window, with a real mouse and with the keyboard only, and saves pictures to `screenshots/`. The dev server must be running. It fails if either part fails. Set `CHROME` if Chrome is somewhere else than in its usual place on a Mac.

`node tools/views.mjs` photographs every view in every time. `node tools/views.mjs screenshots 'kitchen-*'` takes only some of them.

`node tools/flashes.mjs` films the scares and counts how often the picture flashes. The limit is three in a second.

## Make the art

The pictures in `public/art/` are made from one Blender model for each room, built by script. The game runs without any of this. Needs Blender 5.2 and `cwebp`.

```bash
python3 art/study/jobs.py art/cache/study
blender -b --factory-startup --python art/study/render.py -- art/cache/study art/cache/study/jobs.json
<the Python inside Blender> art/study/paint.py art/cache/study public/art/study
blender -b --factory-startup --python art/study/icons.py -- art/cache/study/icons
```

1. `jobs.py` lists every view, time and changing part.
2. `render.py` renders each of them, with the light of every candle in a layer of its own.
3. `paint.py` turns the renders into painted pictures and writes `index.json`. The age of the painting is added while the game runs, in `src/game/looks.ts`. The pendulum is cut out here too, so that the game can swing it over a clock that has none.
4. `icons.py` renders the things that can be carried.

`paint.py` takes names or patterns at the end, such as `'door-now*'`, to redo only some of them.

The kitchen is made in the same way by its own scripts, which borrow the study's materials and brushes:

```bash
python3 art/kitchen/jobs.py art/cache/kitchen
blender -b --factory-startup --python art/kitchen/render.py -- art/cache/kitchen art/cache/kitchen/jobs.json
<the Python inside Blender> art/kitchen/pictures.py art/cache/kitchen public/art/kitchen
blender -b --factory-startup --python art/kitchen/icons.py -- art/cache/kitchen/icons
```

And so is the great cellar. It has one candle and one time, so it needs far fewer pictures:

```bash
python3 art/cellar/jobs.py art/cache/cellar
blender -b --factory-startup --python art/cellar/render.py -- art/cache/cellar art/cache/cellar/jobs.json
<the Python inside Blender> art/cellar/pictures.py art/cache/cellar public/art/cellar
```

The empty bedroom, the wall outside it and the roof are made in the same way from `art/upstairs/`, the ravine and what is under it from `art/ravine/`, Hester's room from `art/household/`, and the shore and the torn leaf from `art/shore/`. The mist has to know where each thing of the study is: `art/study/masks.py` makes that picture, and has to run again if the study is changed.

The years that run away are in `art/run/`. They use the study and the kitchen as they are and let them fall to pieces, so a change in either of those rooms has to be rendered here as well: `jobs.py` writes two lists, `render.py` takes the one for the study and `render_kitchen.py` the one for the kitchen.

The other house is in `art/other/`: the same rooms again, in green stone. What the tenth chapter adds is in `art/steps/`. Both borrow from the folders above, and a change there may have to be rendered here too.

The last pages and the ruin are in `art/last/`. Here `jobs.py` writes one list for each of four places, and `render.py` is told which one it is: `ROOM=ruin blender -b … art/last/render.py -- art/cache/last art/cache/last/ruin.json`. The handwriting on the pages comes from `src/game/last/pages.json`, and the game reads the same file.

`jobs-0.json` and `jobs-1.json` hold half of the list each, for two renders at the same time.
