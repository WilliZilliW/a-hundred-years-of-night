# A Hundred Years of Night

A point-and-click horror adventure for the browser.

A diary turns up in the ruins of a house. Every page takes you back inside, where an old man is trying to survive the night.

Status: first scene in progress. See [CLAUDE.md](CLAUDE.md) for the plan and [docs/study-scene.md](docs/study-scene.md) for the scene.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

`npm run build` checks types, lint and tests, then writes the game to `dist/`.

`npm run playtest` plays the scene from start to finish in Chrome without a window, with a real mouse and with the keyboard only, and saves pictures to `screenshots/`. The dev server must be running. Set `CHROME` if Chrome is somewhere else than in its usual place on a Mac.
