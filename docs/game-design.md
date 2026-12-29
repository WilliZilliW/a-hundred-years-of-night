# Game design rules

How we design puzzles, rooms and scares. Read this before designing or building any of them.

- Part 1 applies to any point-and-click adventure. It lives with the engine, in [src/engine/docs/game-design.md](../src/engine/docs/game-design.md), and is changed there. Read it too.
- Part 2 applies only to this game.
- Part 3 is the working method: templates and checklists.
- Part 4 points to the plan of the first milestone.

Tags in brackets point to the source list at the end. **[book]** means the 1908 text, with line numbers in `research.md`. **[ours]** marks our own conclusion, not something a source says. Break a rule only on purpose, and write down why.

## The short version

1. The player always knows what they are trying to do and why.
2. They meet the problem before they find its solution.
3. Afterwards the solution feels obvious. It never comes down to guessing.
4. The game can never become unwinnable, and curiosity is never punished.
5. A stuck player has something else to do, and a hint one click away.
6. Every wrong try gets an answer that helps.
7. Every object has a reason to be in this house.
8. Changing time is the puzzle, not a corridor around a locked door.
9. Fear comes from waiting and from what changes, not from being rushed.

# Part 1: Any point-and-click adventure

In [src/engine/docs/game-design.md](../src/engine/docs/game-design.md), together with the sources it uses. The rules whose numbers begin with P (puzzles), S (structure), I (interface), R (responses), H (hints) and A (access) are there. They are part of the rules of this game like all the others.

# Part 2: This game

## Time

**T1. Always know when you are.** The three times differ at a glance in light, decay and sound, not only in colour. Every object's age follows from these dates. [ours]
- **Before:** the renovation, in the months between buying the house and moving in. The wall is open for the new garden door.
- **Now:** the nights the diary tells about.
- **Later:** the same room a hundred years on. It is a vision that never comes true: the house is gone long before. The vision still obeys T2 in every detail. The ruin where the diary is found contradicts it from the first minute, and the game never points that out until the reveal.

**T2. Change flows one way.** What is done before shows now and later. What is done now shows later. Nothing flows back, with one exception that the story uses once: in the book, what crumbles at his touch in the future is dust in the present as well. [ours, from the plan] [book]

**T3. Show the first consequence at once.** When a cause is new, let the player see its effect in the next time they visit, close to where they acted. Subtler and more distant effects come once the rule is learned. [ours]

**T4. What crosses, and what stays.** Teach each rule once in an easy place and never break it silently.
- From the past, things can be carried forward. [ours; the first milestone needs it]
- From the future, only knowledge comes back. [book]
- What is left behind ages where it was left: iron rusts away, brass turns green, wood collapses, stone stays. [book]
- Things can be left only in a few clear places per room, so the number of pictures stays manageable. [ours]

**The great cellar is the one exception to T1, T2 and T4**, and to nothing else. It looks the same in all three times, so the name of the steps to the kitchen says which of them is up there. It is one room: what is left there does not flow on, it goes back to its place when he leaves, unless it was done in the time whose mark it carries. There he also has his hands in the later time. Each of these is shown once, at once, by something that the player did, so the rule is broken aloud and not silently. No other room may do the same. The details are in `cellar-scene.md`. [ours]

**T5. Time is the puzzle.** Each time puzzle uses at least one of these: a cause planted earlier, a comparison between times, or ageing itself. Changing time only to get round a door does not count. Critics said *The Silent Age* wasted its idea exactly there. [Silent Age]; the three types are [ours]

**T6. Same frame, same places.** All three versions of a room share camera, composition and hotspot positions, so the eye catches what differs. [ours]

**T7. One clock, the whole house, no walking.** Time changes only at the study clock and for every room at once, as in the book. So the study is one click away from anywhere, and a room worth comparing is never far from it. The clock may feel heavier every chapter in sound, weight and result, but never by making the player wait or repeat clicks. [book] [ours]

**T8. Try everything in every time.** For each item, ask what happens in all three times. If the player owns the right key in the past, they will try the cabinet in the past. [ours, follows from P4]

**T9. One table of consequences.** Every lasting change has a row: what, where, and how it looks in each later time and chapter. Art, text, hints and saves all follow the table. Keep changes few per room, since each may need several pictures. [ours]

## Horror and puzzles together

**F1. Puzzles are the quiet between scares.** They let the player breathe and lower their guard. But a stuck player stops being afraid, so scenes with high tension get simple puzzles and hard thinking happens in calm ones. No note-taking while something is at the door. [Grip-puzzles] [Bycer-SH4]; the split by tension is [ours]

**F2. Danger follows progress, not a timer.** What approaches moves when the player acts, and arrives when the scene is ready. It stands still while the player reads, uses the inventory, studies a close-up or asks for a hint. [Gilbert]; the list is [ours]

**F3. Never punish curiosity.** Clicking is the only thing the player can do. A click may cause a scare, but never costs an item, progress or a life. Otherwise players stop clicking, and the game is over. [ours, supported by Darkness]

**F4. The house's changes are not clues.** Slow dread and puzzles must not be confused:
- a dread change never touches anything a puzzle needs
- it never looks like the result of the player's own action
- it is never described as if it were important

[ours]

**F5. Change it out of sight.** Swap things while the player is in another room, another time, a close-up or the diary. Use a sound or a light to draw the eye elsewhere. Not everyone has to notice. [Layers of Fear]; adapted to a fixed camera by us

**F6. Safe first, then not.** The study must feel like a refuge before it is worn down. Take the safety away a little at a time across chapters. [SH4-postmortem]

**F7. Keep a scare list.** For each scare: place, trick, what sets it up, what triggers it, how it is released, and its softer version. No trick appears twice. Some build-ups end in nothing. The threat of a scare does more than the scare. [Lay, Grip, Morin in Jump scares]

**F8. Silence lies, one signal does not.** Music and sound must not announce scares reliably. Keep one honest warning the player learns to fear. **Idea:** the candles, as in the book. [Darkness]; the honest signal is [ours]

**F9. The candles need more than colour.** Green and red are the pair colour-blind players most often confuse. The change must also show in the height, movement and sound of the flame. [ours, from A2]

**F10. No chases.** Persistent enemies annoyed players more than they frightened them, even in *Silent Hill 4*. [SH4-postmortem] [Layers of Fear]

**F11. The softer mode keeps the story.** It replaces sudden sounds and flashes with slower versions of the same moments. No scene is removed. [ours]

**F12. The cursor that moves by itself.** This is the last act's trick, used once, never during a puzzle. A web page can hide the system cursor and read its movement [MDN-pointer], but not push it around, so the game draws its own from the first screen. [ours]

**F13. Failing is a blackout.** The player can fail. The diary breaks off in the middle of a word, and they wake in the study a little later with nothing lost: the door is almost open, and there is just time to bolt it. Real death comes once, at the end. In the future the player may find out that they are already dead, and go on. [book]; nothing lost follows Nelson

## House and story

**B1. A room earns its three pictures.** Each room is used in several chapters, and every visit has a new purpose. [ours, from the plan]

**B2. The house explains itself.** Obstacles are what an old house under siege would have: bolts, warped wood, rust, weight, darkness, fear of another person. [ours, from P8]

**B3. People, not only pages.** A game told only through notes feels empty. The old man's sister is there, reacts to what the player does, and wants things of her own. She needs a name of our own, not the book's. [Bycer-SH4]; her role is [ours]

**B4. Never explain the creatures.** Clear rules for time, none for them. The player should know how the clock works and never quite know what is outside. [ours]

**B5. Write the lore rules down.** Keep a private list of what is true in this story, so chapters never contradict each other. [Rusty Lake]

**B6. The margin is the hint system.** The open problems are listed in the diary (H2). Asking for a hint writes one more line in the margin, in a handwriting that is not the old man's. There is always a plain-text view (A4). Nobody comments on the handwriting, but it never changes and can be compared.

**B7. The player did it.** In the last chapter the player learns that three things are their own doing: the hints in the margin, the last pages of the diary, and the key in the wall, which they put there themselves. Each needs at least two fair clues earlier (P3).

# Part 3: Working method

## Order of work

1. Chapter in one paragraph: what the player wants, what changes, how it ends
2. Dependency chart, backwards from the end
3. A puzzle card for every box
4. Consequence table (T9)
5. The rules in code, without pictures, and a test that plays every order of actions
6. Playable room with placeholder art
7. Play it through in the browser and fix, until it passes
8. Final art and sound
9. Play it through again, because art hides and invents clues

Finding a broken puzzle at step 5 costs a page. At step 8 it costs three pictures. [Golden Idol]; the order is [ours]

## Puzzle card

```
Name:
Goal in the player's words:   I am trying to ... because ...
Where the problem is first seen:
Solution, step by step:
Clues (at least two, and where):
What the player learns about the story:
Why this exists in the house:
Times used, and how (cause / comparison / ageing):
Needs / opens (dependency chart):
First five things players will try, and the reply to each:
What happens with each item in each of the three times:
Can it be made unsolvable? How is that prevented?
Tension level of the scene:
Hints 1-5:
```

## Done when

A finished room meets every line. Prototypes and the first milestone have a lower bar, set in `CLAUDE.md`.

- [ ] Every item was tried on every hotspot, in all three times, and no reply was a dead end
- [ ] Every order of actions leads to the end
- [ ] The hints solve it alone, from the first step to the last
- [ ] It can be played without sound, and without telling colours apart
- [ ] No flash breaks A1, in either mode
- [ ] The save was reloaded in the middle of every puzzle

# Part 4: The study

The first milestone is planned scene by scene in `study-scene.md`: layout, puzzle cards, consequence table, scares, replies and hints. It settles the points that were open here.

# Where the sources disagree

| Question | Views | Our choice |
|---|---|---|
| Length | Gilbert wanted 4-5 hours without padding | 5-8 hours, decided by the maker. S7 applies: if the content runs out earlier, the game is shorter |
| Sudden events | Accessibility guidelines advise against them | Keep a few, with warnings and a softer mode |

# Sources

Read in December 2026, some through summaries. Check the original before quoting. Copy nothing from them into the game. Those of part 1 are listed with it.

| Tag | Source |
|---|---|
| Gilbert | Ron Gilbert, "Why Adventure Games Suck", 1989: https://grumpygamer.com/why_adventure_games_suck |
| Nelson | Graham Nelson, "A Bill of Player's Rights": https://www.agiwiki.sierrahelp.com/index.php/The_Craft_of_Adventure_-_A_Bill_of_Player%27s_Rights |
| Grip-puzzles | Thomas Grip, "Puzzles in horror games", parts 1-7, 2009: https://frictionalgames.com/category/blog/puzzles |
| Bycer-SH4 | Josh Bycer on *Silent Hill 4*, 2021: https://www.gamedeveloper.com/design/the-scary-secrets-of-horror-design-from-silent-hill-4-the-room |
| Golden Idol | Interview on testing, 2023: https://gamedeveloper.com/business/-the-case-of-the-golden-idol-i-used-frequent-testing-to-improve-its-mystery-solving |
| Rusty Lake | Interview with Robin Ras, 2026: https://80.lv/articles/puzzles-lore-inspiration-get-glimpse-of-rusty-lake-development |
| Silent Age | Reviews: https://www.pocketgamer.com/the-silent-age/the-silent-age-episode-two-review/ and https://www.cubed3.com/games/reviews/pc/the-silent-age |
| SH4-postmortem | Yamaoka and Imamura, 2005: https://www.gamedeveloper.com/audio/classic-postmortem-i-silent-hill-4-the-room-i- |
| Layers of Fear | Interview with Rafal Basaj, 2016: https://gamedeveloper.com/audio/terrifying-players-with-unstable-level-design-in-i-layers-of-fear-i- |
| Darkness | Interview on *I Can't Escape: Darkness*, 2015: https://gamedeveloper.com/design/creating-player-paranoia-through-misdirection-in-i-i-can-t-escape-darkness-i- |
| Jump scares | Lay, Grip and Morin, 2018: https://gamedeveloper.com/design/the-time-and-place-for-jump-scares-according-to-horror-devs |
| MDN-pointer | https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API |
