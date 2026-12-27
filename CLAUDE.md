# A Hundred Years of Night: plan

Working title. The game, code, comments and docs are in English. Talk with Vili in Finnish.

## Quality before speed

The end result matters more than finishing quickly. Take no shortcuts, however much work there is.

- Do the whole job. Do not trim scope, simplify a puzzle or lower the art quality to finish sooner.
- If something turns out too big for one session, split it into steps and list what is left. Do not deliver a thinner version.
- Placeholders are allowed only as a step on the way. Mark each one and keep a list until it is replaced.
- Say plainly what is unfinished, untested or not good enough. Never call partial work done.
- Before calling something done, play it through in a browser, look at it critically and fix what falls short.
- If a real compromise seems necessary, ask Vili first.

## The game

- Genre: point-and-click horror adventure with escape-room chapters
- Platform: browser game, desktop first (mouse). Touch is a bonus, not a requirement.
- Scope: a full-length adventure with one continuous story, not a short casual game. Target length is not yet decided (proposed: 5-8 hours).
- Source: William Hope Hodgson, *The House on the Borderland* (1908). Do not name the book in the title, README or store texts.
- Hook: a clock that switches the room between three times: before, now and a hundred years later.
- Structure: each diary page is a chapter of one complete game. The same rooms change from chapter to chapter, and consequences carry over.

## First milestone (not the whole game): the study

1. Now: the cabinet is locked and the key is missing.
2. Future: the wall has crumbled and the key is visible inside it, rusted through.
3. Past: the wall is still being built, so the key can be taken intact.
4. The cabinet holds planks for the window, but something is already knocking on the glass.

Done when the room can be played start to finish in a desktop browser. Placeholder art is fine.

## Later

- Siege: doors and windows are blocked with whatever the house contains.
- Final twist: the last pages of the diary are in the player's own handwriting.

## Decisions

- Tech: TypeScript + Phaser + Vite.
- Developed in parallel with `the-wrong-tree`. Both games use the same base.
- Keep the shared base (hotspots, inventory, dialogue, saves, hints) in `src/engine/`, with no game-specific content in it.

## Art

- Goal: graphics are a main selling point. High-quality, detailed scenes with one consistent style.
- Every scene is built in layers so it can have depth, light and ambient movement.
- Art loads per chapter so the browser game still starts fast.
- Art is made with AI, without new subscriptions or paid APIs. Use free tools only.
- Style test first: make the first scene (the study) in three styles and compare them in the browser: dark oil painting, photorealistic like an old photograph, charcoal and ink with one accent colour.
- After the choice, write a style guide with reference images and fixed prompts so characters and rooms stay consistent.
- Make one finished-quality scene before producing the rest. It sets the bar for style and workload.

## Design principles

- Three layers of horror: slow dread, constant pressure, and jump scares.
- Slow dread: small things in familiar rooms change when the player is not looking.
- Pressure: something is always getting closer, but the player is never rushed while reading or thinking.
- Jump scares: few, earned and unpredictable. Build tension first, sometimes let it pass without a scare, and never repeat the same trick.
- Offer a setting that softens sudden sounds and flashes, and warn about them at the start.
- Every room needs three versions, so keep rooms few and reuse them.
- A change in one time shows consistently in later times.
- No pixel hunting: hotspots are generous and highlight on hover.

## Rights

- Use the original English text. Comics and other adaptations have their own rights.
- Write all game text from scratch.
- The complete source text is in `docs/source/`. Read `docs/research.md` before designing scenes, puzzles or art, and check details against the text.
- `docs/` is background material. Never ship it with the game.

## Open questions

- Final art style (chosen after the style test)
- How to stand apart from the 2026 Commodore 64 siege game based on the same book (see `docs/research.md`)
- Whether the title is already used by another game
- Where to publish (e.g. itch.io or GitHub Pages)
