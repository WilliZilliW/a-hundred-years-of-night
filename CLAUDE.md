# A Hundred Years of Night: plan

Working title. The game, code, comments and docs are in English. Talk with the maker in Finnish.

## Quality before speed

The end result matters more than finishing quickly. Take no shortcuts, however much work there is.

- Do the whole job. Do not trim scope, simplify a puzzle or lower the art quality to finish sooner.
- If something turns out too big for one session, split it into steps and list what is left. Do not deliver a thinner version.
- Placeholders are allowed only as a step on the way. Mark each one and keep a list until it is replaced.
- Say plainly what is unfinished, untested or not good enough. Never call partial work done.
- Before calling something done, play it through in a browser, look at it critically and fix what falls short.
- If a real compromise seems necessary, ask the maker first.

## The game

- Genre: point-and-click horror adventure with escape-room chapters
- Platform: browser game, desktop first (mouse). Touch is a bonus, not a requirement.
- Scope: a full-length adventure with one continuous story, not a short casual game. Target length: 5-8 hours, without padding.
- Source: William Hope Hodgson, *The House on the Borderland* (1908). Do not name the book in the title, README or store texts.
- Hook: a clock that switches the house between three times: before (the renovation, just before the old man moves in), now, and a hundred years later (a vision that never comes true).
- Structure: each diary page is a chapter of one complete game. The same rooms change from chapter to chapter, and consequences carry over.

## First milestone (not the whole game): the study

The full plan, with puzzle cards, consequences and scares, is in `docs/study-scene.md`.

1. Now: the garden door is bending inward and must be shored up. The cabinet is locked and the key is missing.
2. Future: the wall has crumbled and the key is visible inside it, rusted through.
3. Past: the wall is still being built, so the key can be taken intact. The cabinet is an empty niche, and the planks are in use.
4. Now: the cabinet holds the planks for the door, but something is already looking in through the barred window.

Done when the room can be played start to finish in a desktop browser. Placeholder art is fine.

## The chapters

The whole story, chapter by chapter with its places in the book, is in `docs/chapters.md`. Chapter 1 (the study), chapter 2 (the back door, `docs/kitchen-scene.md`), chapter 3 (the trap, `docs/cellar-scene.md`), chapter 4 (the night of the wind, `docs/wind-scene.md`), chapter 5 (the ravine, `docs/ravine-scene.md`), chapter 6 (the household book, `docs/household-scene.md`), chapter 7 (the pages that are missing, `docs/shore-scene.md`), chapter 8 (the long run, `docs/run-scene.md`), chapter 9 (the other house, `docs/other-scene.md`), chapter 10 (the steps, `docs/steps-scene.md`) and chapter 11 (the last pages, with the prologue that the game begins with, `docs/last-scene.md`) are built. That is the whole story.

## The ending

The last pages of the diary are in the player's own handwriting. So are the hints in the margin, and it was the player who hid the key in the wall.

## Decisions

- Tech: TypeScript + Phaser + Vite, with our own engine. The ready-made tool Quest-n-Click was tried with the same scene, and our own version was better. The trial has been removed, and its last version is in commit `48c3a06`. ScummVM was considered and not used.
- Developed in parallel with `the-wrong-tree`. Both games use the same engine, which is a repository of its own (see "The engine").
- Test versions are on GitHub Pages. **A push to `main` publishes the game by itself** (`.github/workflows/publish.yml`), if the checks and the unit tests succeed. The workflow does not play the game, so run `npm run playtest` before pushing, and look afterwards that the run succeeded and the page has the new version. `npm run publish-pages` does the same by hand, and refuses any other branch and anything that is not committed. The repository is public. Commits are made as `WilliZilliW`, set in this repository's own git config. The submodule `src/engine` has a git config of its own: check both in a new clone. The branch `main` is on GitHub with all the sources, and finished work goes there. Do not push other branches without asking the maker.

## The engine

The shared base (hotspots, inventory, dialogue, saves, hints) is the repository `adventure-engine`, here as the git submodule `src/engine`. It has its own README, CLAUDE.md, tests and versions. Read `src/engine/CLAUDE.md` before changing anything there. Nothing of this game goes into it: what the game wants to word itself is a setting in `src/game/presentation.ts`.

1. **The engine is always pushed before the game.** Otherwise the game points at a commit that nobody else can get. `git config push.recurseSubmodules check` makes git refuse the wrong order. Set it in every new clone.
2. **The game is locked to a version.** The submodule stands on a commit with a version tag, never on whatever is newest. Publishing refuses anything else.
3. **An update is accepted only when the tests and the play-through succeed with it:** `npm run check` and `npm run playtest`. Until then the game stays on the version it has.

Taking a new version into use:

1. Read what it means for a game in `src/engine/CHANGELOG.md`.
2. `git -C src/engine fetch --tags`, then `git -C src/engine checkout` with the tag of the version, such as `v0.18.3`.
3. `npm run check`, and `npm run playtest` while the dev server runs. If something fails, go back with `git submodule update`.
4. Commit `src/engine` by itself, with the version in the message. Then push.

Do not run `npm install` in `src/engine`: it uses the packages of the game.

## Art

- Goal: graphics are a main selling point. High-quality, detailed scenes with one consistent style.
- Every scene is built in layers so it can have depth, light and ambient movement.
- Art loads per chapter so the browser game still starts fast.
- Art is made with AI, without new subscriptions or paid APIs. Use free tools only.
- Style: an oil painting whose age tells the time. Freshly painted in the past, dry and whole now, faded and finely cracked in the future. Chosen by the maker on 27 December 2026 after a test of several styles (`docs/style-test.md`). The others have been removed.
- Next: write a style guide with reference images and fixed prompts so characters and rooms stay consistent.
- Make one finished-quality scene before producing the rest. It sets the bar for style and workload.

## Design principles

The full rules, with reasons and sources, are in two files. `src/engine/docs/game-design.md` has the rules for any point-and-click adventure, and `docs/game-design.md` has the rules of this game, the puzzle card and the checklists. Read both before designing or building any puzzle, room or scare. The core:

Puzzles
- Problem before solution: the player sees the locked thing before the key, and always knows what they are trying to do and why.
- Fair: every clue is in the game, at least two per puzzle. The answer feels obvious afterwards and is never found by guessing.
- The obvious try works, or the game gives a believable reason why not. "That doesn't work" is never a reply.
- Every puzzle tells something about the house or its people. Every object has a reason to be there. No number locks, sliding tiles or mazes for their own sake.
- Never unwinnable, in any order of actions. No waiting, luck, reflexes or walking as difficulty.
- Draw the dependency chart and fill in a puzzle card before building. Two or three problems open at a time, narrowing to one at the end of a chapter.
- Hints are free, asked for and given one nudge at a time. They appear in the diary's margin and are written together with the puzzle.

Time
- A change in one time shows consistently in later times, and never flows back. A new kind of cause shows its first effect at once.
- Time changes only at the study clock, for the whole house at once. The study is one click away from anywhere.
- Things can be carried forward from the past. From the future, only knowledge comes back. What is left behind ages where it was left.
- Changing time is the puzzle itself, never only a way around a door.
- For every item, decide what happens in all three times. Players will try them all.
- Every lasting change goes into one table of consequences that art, text, hints and saves follow.

Horror
- Three layers of horror: slow dread, constant pressure, and jump scares.
- Slow dread: small things in familiar rooms change when the player is not looking.
- Pressure: something is always getting closer, but the player is never rushed while reading or thinking. It moves when the player acts, not by a timer.
- Jump scares: few, earned and unpredictable. Build tension first, sometimes let it pass without a scare, and never repeat the same trick.
- Offer a setting that softens sudden sounds and flashes, and warn about them at the start.
- Never punish curiosity: a click may cause a scare, but never costs an item, progress or a life.
- The player can fail but loses nothing: the diary breaks off and they wake in the study a little later. Real death comes once, at the end.
- The house's own changes never touch anything a puzzle needs and never look like clues.

Rooms and interface
- Every room needs three versions, so keep rooms few and reuse them.
- No pixel hunting: hotspots are generous, their name shows beside the cursor on hover (no frame), and one key shows them all.
- What happens (sounds, movements, a change of time) stands at the top of the picture without a box, in two rows at most. Replies to clicks, also those with a clue, come in the dark box.
- Nothing important is told by colour alone or sound alone. Never more than three flashes in a second, in any mode.

## Rights

- Use the original English text. Comics and other adaptations have their own rights.
- Write all game text from scratch.
- The complete source text is in `docs/source/`. Read `docs/research.md` before designing scenes, puzzles or art, and check details against the text.
- `docs/` is background material. Never ship it with the game.

## Open questions

- How to stand apart from the 2026 Commodore 64 siege game based on the same book (see `docs/research.md`)
- Whether the title is already used by another game
- Where to publish the finished game (e.g. itch.io). Decided later. Until then the test versions are on GitHub Pages.
