# A Hundred Years of Night: plan

Working title. The game, code, comments and docs are in English. Talk with Vili in Finnish.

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

## Design principles

- Horror comes from anticipation and sound, not gore or constant jump scares.
- Every room needs three versions, so keep rooms few and reuse them.
- A change in one time shows consistently in later times.
- No pixel hunting: hotspots are generous and highlight on hover.

## Rights

- Use the original English text. Comics and other adaptations have their own rights.
- Write all game text from scratch.
- Check details against the original before relying on them. This plan was written without consulting the text.

## Open questions

- Engine or tech (proposed: trial the first milestone with quest'n'click at a pinned version, fall back to TypeScript + Phaser; not yet decided)
- Art style
- Whether games based on the book already exist
- Whether the title is already used by another game
- Where to publish (e.g. itch.io or GitHub Pages)
