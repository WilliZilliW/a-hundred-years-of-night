# Game design rules

How we design puzzles, rooms and scares. Read this before designing or building any of them.

- Part 1 applies to any point-and-click adventure and can be copied to `the-wrong-tree`.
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

## Puzzles

**P1. Problem first.** Show the locked cabinet before the key. A solution found first is only clutter, and its use feels like an accident. [Gilbert]

**P2. Clear goal.** At any moment the player can finish the sentence "I am trying to ... because ...". Give the big goal at the start of the chapter and the first small step soon after. [Gilbert] [Nelson]

**P3. Fair clues.** Everything needed is inside the game: no outside knowledge, no in-jokes, nothing the character could not know. Give each puzzle at least two independent clues, so missing one does not stop the player. [Nelson] [Gilbert]; the number two is [ours]

**P4. The obvious answer works, or the game says why not.** List the first things a sensible player will try. Each one either works or gets a believable refusal that points onward. An obvious fix that fails for no reason is the most common and most annoying puzzle fault. [Grip-puzzles]

**P5. No guessing.** The player can be sure of the answer before trying it. If trying everything on everything is the fastest route, redesign the puzzle. [Gilbert] [Nicholson] [Bycer-puzzles]

**P6. Cause and effect are visible.** The player sees what their action did and understands why it worked. If something changes elsewhere, show it or let it be heard. [Gilbert] [Nelson]

**P7. Every puzzle moves the story.** Solving it reveals something about the house or a person, opens a place, or changes the situation. A puzzle that only hands over the next key is cut or rebuilt. [Gilbert] [Grip-layers]

**P8. Ask why.** For every puzzle and object: who put it here, and what for? "Because adventure games have them" is not an answer. That rules out number locks, sliding tiles and ciphers nobody in the house had a reason to make. [Nicholson]

**P9. More than one item for one lock.** Mix in items with several uses, several items for one solution, and puzzles solved by observing, comparing or arranging. Do not repeat a puzzle type within a chapter. [Nelson]; the chapter limit is [ours]

**P10. Everything needed is within reach.** Keep all parts of a puzzle in one small area. Links between areas are few and obvious. Never require an item the player could have missed and cannot go back for. [Grip-puzzles] [Gilbert]

**P11. Long puzzles have checkpoints.** If a puzzle has more than one step, a correct step looks and sounds correct. [Nicholson]

**P12. Few false leads.** One may exist if the story explains it. If one can take up real time, remove it or give it a line that closes it. [Nelson] [Nicholson]

**P13. Reward the intention.** If the player clearly means the right thing, let it happen. If another solution is just as sensible, consider adding it. [Gilbert] [Bäumer-flaws]

**P14. Not in our games:**
- mazes
- carrying limits, hunger, or candles and lamps that run out
- puzzles solved by waiting
- puzzles that depend on luck
- reflex tests and timed action scenes
- busywork that repeats a step already understood

[Nelson] [Gilbert] [Bäumer-flaws] [Thimbleweed-playtest]

## Structure

**S1. Draw the dependency chart first.** One box per puzzle step, one line per requirement. Start from the end of the chapter and work backwards. Build nothing before the chart holds. [Gilbert-charts]

**S2. Small diamonds.** Solving one thing opens two or three others. They narrow to one bottleneck that ends the chapter, and the next one opens. A single chain leaves a stuck player with nothing to do. Too much open at once is paralysing. [Gilbert-charts] [Falstein] [Maher]

**S3. Never unwinnable.** No sequence of actions, in any order, may block the ending. Warn before any point of no return. [Nelson]

**S4. A chapter has a curve.** Start with an easy win that teaches the chapter's new idea, build up, then ease towards the end so the finish has momentum. The hardest puzzle is never first and never last. [Nelson-structure] [Rusty Lake]; "never last" is our reading of Nelson

**S5. Bottlenecks clear the table.** At the end of a chapter, used items leave the inventory and finished threads are visibly finished. [Gilbert-charts]

**S6. Every return shows something new.** Walking back is fine when the place has changed or the player understands it differently. Otherwise bring the two ends closer. [SH4-postmortem] [Silent Age]

**S7. Length comes from content.** Never add steps, walking or repetition to reach a target length. [Gilbert] [Silent Age]

## Interaction and interface

**I1. Few actions, the same everywhere.** Anything the player can do once, they can do wherever it makes sense. Teach a new action in an easy place before a puzzle needs it. [Grip-puzzles]

**I2. No pixel hunting.** The cursor changes and the name of the hotspot shows beside it on hover, without a frame on the picture. One key or button shows them all with frames. Nothing required is hidden by being small, dark or behind something without a visible reason to look. [Bäumer-flaws]

**I3. Big targets.** Aim for at least 44 × 44 CSS pixels, never below 24 × 24, measured in the smallest supported window. Hotspots do not overlap. [WCAG-target]; no overlap is [ours]

**I4. No waiting for the interface.** No slow walking and no unskippable animation the player has already seen. Changing rooms takes one click. [Bäumer-flaws] [Silent Age]

**I5. No difficult input.** Nothing needs holding, dragging, fast clicking or exact timing without a plain-click alternative. [GAG]

**I6. Closing the tab costs nothing.** Save automatically after every change of state. Give the save format a version number from the first build, because hints and later chapters will need state that old saves lack. [GAG] [Thimbleweed-hints]

**I7. Start with a click.** Browsers block sound until the player has clicked or pressed a key. The opening screen with warnings and settings collects that click. [MDN-autoplay]; the use of the opening screen is [ours]

## Responses and text

**R1. Write the wrong answers first.** Most of what players try is wrong, so those replies are most of the game's text. [Maher]

**R2. "That doesn't work" is banned.** A reply says why, in the character's voice, and nudges when the idea is close. Plausible wrong tries get their own line. General lines are varied and few players should see them often. [Maher] [Silent Age]; the ban is [ours]

**R3. Descriptions follow the state.** After a change, everything it touches is described differently. [ours]

**R4. Short.** One or two sentences per look. Long text belongs in the diary, where the player chooses to read. [ours]

**R5. Do it, then show it, then tell it.** Let the player act out a story point if possible, show it if not, and explain it in text only as a last resort. [Nicholson]

**R6. What happens does not look like a reply.** Replies to clicks come in the dark box, and players learn to skim them. An event stands on the picture itself, at the top, away from the box: larger leaning letters, a soft shadow behind them, no box. An event is something that happens to the house or to the old man, such as a sound, a movement or a change of time. What a click tells about a thing stays in the box, also when there is a clue in it.
- an event text takes two rows at most, so that it covers little. A longer one is split
- it can not be clicked away before it has been seen
- it stays rare. If everything looks like an event, nothing does
- no coloured key words: they give the answer away, and colour alone is not enough (A2)

[ours], after Vili's own playing. A strip of the diary's paper was tried first, with the clues on it too. It covered too much of the picture. That players overlook text which does not stand out is also what [Liu-attention] saw with eye tracking, without giving numbers

## Hints

**H1. Asked for, free and always there.** Hints never interrupt. No currency, no waiting time, no score penalty. Thimbleweed Park tried a cooldown and considered a currency, and dropped both. [Thimbleweed-hints]

**H2. By topic, not by object.** A stuck player often does not know what to click. Offer the open problems as a list, in words that spoil nothing. [Thimbleweed-hints] [O'Neill]

**H3. One nudge at a time.** Three to five steps per problem: where to think, what matters, how it connects, the exact answer. Each step names the problem again so it makes sense on its own. The last step always solves it, and is marked as the answer. [O'Neill]; the step count is [ours]

**H4. Knows the situation.** Hints follow what the player has and has seen. They never mention a problem, place or item not yet met. [O'Neill] [Thimbleweed-hints]

**H5. Part of the world.** The hint system belongs to the story and is designed with it, not added at the end. [Bäumer-flaws] [Nicholson]

**H6. Written with the puzzle.** A puzzle without its hints is not finished. If the hints are hard to write, the puzzle is unclear. [ours]

## Comfort and access

**A1. Flashes.** Never more than three in any one second, and avoid large areas of saturated red. This is a hard limit in every mode, not a setting. [WCAG-flash] [XAG-118]

**A2. Never by colour alone.** Anything the player must notice also differs in shape, brightness, movement or text. [GAG]

**A3. Never by sound alone.** Every sound that carries meaning has a caption, including where it comes from. [GAG]

**A4. Readable text.** Large by default, high contrast, resizable. Handwriting always has a plain-text view. The player sets the pace and can read everything again. [GAG] The game never stops to wait for a click without saying so: text that has more after it goes on by itself after ample time to read, a click anywhere is faster, a hurried second click does not skip a line, and a setting turns the timing off. The rules on handwriting and waiting are [ours]

**A5. Settings before the first sound.** Content warnings, captions, volumes and the softer mode come up before anything else. Separate volumes for music, effects and speech. [GAG]; content warnings are [ours]

**A6. Remind.** Current goals and a summary of the story so far are one click away, for players who return after a week. [GAG]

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
| Length | Gilbert wanted 4-5 hours without padding | 5-8 hours, decided by Vili. S7 applies: if the content runs out earlier, the game is shorter |
| Showing all hotspots | Some players feel it spoils the search | Include it. Searching is not our puzzle |
| Hints | Grip admits overusing them himself, Gilbert made them free | Free, but in small steps |
| False leads | Nelson uses some, Nicholson advises against them | Few, and explained |
| Many open puzzles or short chains | Falstein wants many, Grip wants short | Two or three short ones at a time |
| Sudden events | Accessibility guidelines advise against them | Keep a few, with warnings and a softer mode |

# Sources

Read in December 2026, some through summaries. Check the original before quoting. Copy nothing from them into the game.

| Tag | Source |
|---|---|
| Gilbert | Ron Gilbert, "Why Adventure Games Suck", 1989: https://grumpygamer.com/why_adventure_games_suck |
| Gilbert-charts | Ron Gilbert, "Puzzle Dependency Charts", 2014: https://grumpygamer.com/puzzle_dependency_charts |
| Falstein | Report on Noah Falstein's GDC 2013 talk: https://gamedeveloper.com/design/the-technique-lucasarts-used-to-design-its-classic-adventure-games |
| Nelson | Graham Nelson, "A Bill of Player's Rights": https://www.agiwiki.sierrahelp.com/index.php/The_Craft_of_Adventure_-_A_Bill_of_Player%27s_Rights (same essay as PDF: https://ifarchive.org/if-archive/info/Craft.Of.Adventure.pdf) and "The design of puzzles": https://inform-fiction.org/manual/html/s50.html |
| Nelson-structure | Graham Nelson, "Structure": https://inform-fiction.org/manual/html/s49.html |
| Nicholson | Scott Nicholson, "Ask Why", 2016: https://scottnicholson.com/pubs/askwhy.pdf |
| Grip-puzzles | Thomas Grip, "Puzzles in horror games", parts 1-7, 2009: https://frictionalgames.com/category/blog/puzzles |
| Grip-layers | Thomas Grip, "4-Layers", 2014 (second half only as a summary): https://gamedeveloper.com/design/4-layers-a-narrative-design-approach |
| Bäumer-flaws | Marcus Bäumer on the genre's flaws, 2018: https://www.gamedeveloper.com/design/flaws-of-an-undead-genre---what-s-wrong-with-point-click-adventures- |
| Bycer-puzzles | Josh Bycer, "A Puzzled Look at the Adventure Genre", 2011: https://www.gamedeveloper.com/design/a-puzzled-look-at-the-adventure-genre- |
| Bycer-SH4 | Josh Bycer on *Silent Hill 4*, 2021: https://www.gamedeveloper.com/design/the-scary-secrets-of-horror-design-from-silent-hill-4-the-room |
| Maher | Jimmy Maher on *Day of the Tentacle*, 2019: https://www.filfre.net/?p=3960 |
| O'Neill | Meghann O'Neill on low-spoiler hints, 2021: https://gamedeveloper.com/design/how-and-why-to-write-low-spoiler-hints-for-adventure-games- |
| Thimbleweed-hints | https://blog.thimbleweedpark.com/hints_and_dialogs.html |
| Thimbleweed-playtest | https://blog.thimbleweedpark.com/playtest.html |
| Golden Idol | Interview on testing, 2023: https://gamedeveloper.com/business/-the-case-of-the-golden-idol-i-used-frequent-testing-to-improve-its-mystery-solving |
| Rusty Lake | Interview with Robin Ras, 2026: https://80.lv/articles/puzzles-lore-inspiration-get-glimpse-of-rusty-lake-development |
| Silent Age | Reviews: https://www.pocketgamer.com/the-silent-age/the-silent-age-episode-two-review/ and https://www.cubed3.com/games/reviews/pc/the-silent-age |
| SH4-postmortem | Yamaoka and Imamura, 2005: https://www.gamedeveloper.com/audio/classic-postmortem-i-silent-hill-4-the-room-i- |
| Layers of Fear | Interview with Rafal Basaj, 2016: https://gamedeveloper.com/audio/terrifying-players-with-unstable-level-design-in-i-layers-of-fear-i- |
| Darkness | Interview on *I Can't Escape: Darkness*, 2015: https://gamedeveloper.com/design/creating-player-paranoia-through-misdirection-in-i-i-can-t-escape-darkness-i- |
| Jump scares | Lay, Grip and Morin, 2018: https://gamedeveloper.com/design/the-time-and-place-for-jump-scares-according-to-horror-devs |
| Liu-attention | Yongcheng Liu on tutorials and selective attention, 2023 (read through a summary): https://www.gamedeveloper.com/design/why-do-players-turn-a-blind-eye-tutorial-design-and-selective-attention- |
| GAG | Game Accessibility Guidelines: https://gameaccessibilityguidelines.com/full-list/ |
| XAG-118 | Xbox guideline on photosensitivity: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118 |
| WCAG-flash | https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html |
| WCAG-target | https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html and https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html |
| MDN-autoplay | https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay |
| MDN-pointer | https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API |
