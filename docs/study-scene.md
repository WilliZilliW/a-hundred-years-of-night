# The study: scene plan

**Status: approved by the maker on 27 December 2026.** Change the plan here first, then the code.

Line numbers (l. 1539) refer to `docs/source/hodgson-borderland-1908-en.txt`. **[ours]** marks what the book does not have. Sample lines show the tone and are not final.

## In one paragraph

Night. The old man sits in his study with two candles. The garden door bends inward without a sound. He needs timber and something for it to stand against. The tall clock runs forward and shows him the room a hundred years on: the door lies broken on the floor. Turned back, it shows the room while the builders were still in it. With what he learns in one and does in the other, he shuts the door for good. Then he sees what has been watching him from the start.

## The room

One fixed picture, seen from beside the armchair towards the end window. The same camera in all three times.

```
                      END WINDOW (bay, seat, bars, blind)
          +-------------[=================]-------------+
          | CLOCK    pier-glass            CABINET      |
          | (corner)                       (in a niche) |
          |                                             |
 bookshelf|                                             | GARDEN DOOR
          |                                             | (3 bolts)
   HEARTH |              carpet                         |
   + rug  |                                             | WALL with the
          |          TABLE: diary, 2 candles            | hidden key
INNER DOOR|                                             |
 + stone  |               ARMCHAIR                      | SIDE WINDOW
   stop   +---------------- camera ---------------------+ (small, barred)
```

**As built.** The side walls are splayed outwards like a stage set, so that the garden door, the wall and the small window can all be seen and clicked from one place. The house is round in the book (chapter 2), so a room without right angles belongs there. The bookshelf stands between the clock and the window, and the pier-glass hangs over the hearth. All measurements are in `src/game/study/layout.json`, which the hotspots and the Blender model share. The art is described in `docs/style-test.md`.

There are four pictures in each time: the whole room, the corner by the garden door, the cabinet and the clock.

| Object | From the book | Our use |
|---|---|---|
| Garden door | Newer and weaker than the others, three bolts, opens to a raised lawn (l. 1539, 1543, 4828) | The threat |
| End window | Bay that looks east and west, seat, diamond panes, blind, bars (l. 3023, 3379, 3449, 1545) | Time passing, slow dread |
| Side window | Small, looks out on the garden path (l. 4707, 4725) | The scare. Its place beside the garden door is [ours] |
| Tall clock | In the corner, brass weights on chains (l. 957, 3243) | Changes the time |
| Cabinet | "Cupboards" in the study (l. 946, 3323) | The builders' niche, lock and contents are [ours] |
| Inner door | Opposite the garden door, leads to the passage and stairs (l. 4864) | Clue, false alarm |
| Hearth | Rusted fender (l. 3243) | Light, warmth, the dog's rug |
| Bookshelf, pier-glass, table, armchair, two candles | l. 3249, 3221, 556-559 | Room, ageing, replies |

**Left out on purpose:** the gun rack (every player would reach for it, and this game is not about shooting) and the dog itself. As in the book during the siege, he is upstairs with the sister (l. 1824). His dust is saved for a later chapter.

## The three times

| | Before | Now | A hundred years later |
|---|---|---|---|
| When | The renovation, noon break | Night, the first page of the diary | No date |
| Light | Flat daylight through an open doorway | Two candles and embers | Grey, even, no source |
| Sound | Rooks, a sheet flapping, dripping mortar | Clock, fire, wind | Nothing except the clock |
| Outside | An empty garden | Something | Nothing at all |
| Feeling | Safe | Under siege | Over |

Nobody is ever seen in the past. The builders' tea is always still steaming.

| Place | Before | Now | Later |
|---|---|---|---|
| Garden door | An opening held up by props, a sheet across it | Shut, bolted, bending | Broken in, flat on the floor. After the solution: standing |
| Wall beside it | Half-built, loose top course | Plastered | Plaster gone, one stone out, a hollow |
| Floor behind it | One flag missing, wet mortar | Smooth flags | Smooth flags under dust |
| Cabinet | Open niche, no door | Locked | Fallen in, iron shoes in the rubble |
| Clock | Under a dust sheet. It was here before anyone | Ticking, then stopped | Weights on the floor as two green cones, still ticking |
| Inner door and its stone | The same | The same | Door leaning, stone unchanged |
| Hearth, shelf, chair, table | Cold hearth, a trestle, nothing else | In use | Rust, a heap of paper, a collapsed frame |
| End window | No blind, bars being painted | Blind down | Blind gone, some panes out |
| Side window | Clean | Black, two points of light | Blind with dirt |

## The clock

1. **First time.** The clock stops the moment the door first bends, and the room goes quiet. The hands are stiff, but the pendulum can be set going. Then the clock runs away. The window flickers between day and night, slowly enough to be safe (A1), the candles go out together, and dust falls. The room stops a hundred years on.
   - **It is the biggest thing that has ever happened to him**, and he does not understand it. The ruin comes slowly out of the dark, there is no sound but his heart, and he nearly faints. He denies it, takes it for a dream or a fever, bites his hand, and shouts for his sister. Nobody answers.
   - **He understands it only when the player looks closer:** at the paper, the rusted key or the clock, whichever comes first. The way home goes by the clock, so nobody misses it. Only then does he say "a hundred years", and that everyone he knows must be dead.
   - Until he has got home once, he is not dry about anything in that room. His usual humour comes back on later visits.
   - The first return home and the first noon in the past have their own, shorter shock.
2. **From then on** the hands move. The dial has three large marks, one for each time, one click each.
3. **Rules the player learns:**
   - What he picks up comes with him, but never to a time earlier than the one he took it from. So nothing can exist twice.
   - In the later time his hands are empty. He can look, and he can touch, but nothing there can be kept.
   - What he does earlier has always been so later. He remembers both.

Sample: "I set that stone an hour ago. I have also been stubbing my foot on it for eleven years. Both are true."

4. **While the door is half braced** he will not touch the clock: "Not with the door half done." This keeps the later time from having to show a half-braced door.

No waiting: the first run can be skipped with a click, later changes take about a second.

## The puzzle

Two threads that can be done in either order, and one end.

```
door bends -> pendulum -> LATER: door is down, key in the hollow, iron shoes
                            |
              +-------------+--------------+
              |                            |
     A. what to hold it with       B. what to hold it against
     BEFORE: marked stone, key     BEFORE: set the stone stop
     NOW: cabinet, planks                  |
              |                            |
              +-------------+--------------+
                            |
                 NOW: brace the door -> write the page
```

A model of this chain was run through every order of actions: 82 states, no dead ends, and the later time always comes before the past.

### Card 0: the clock

The easy first win. It teaches the one new idea.

- **Goal:** I am trying to get the clock going again because it stopped when the door moved.
- **Solution:** set the pendulum swinging.
- **Clues:** the ticking stops at the same moment as the door bends, with a caption. The diary page on the table says that the clock ran on by itself last night, and that two new candles had burnt out when it stopped.
- **Before the door has bent** the clock only ticks, a day slow as always. The latch draws the player to the door, and rattles again if they look elsewhere first.
- **What it tells:** the clock and the thing outside have something to do with each other. Never explained.

### Card A: the planks

- **Goal:** I am trying to get into the cabinet because the builders left their props in it, and the door needs them.
- **Seen first:** the cabinet is locked and has been since the day the builders left. He has never had the key and has never seen inside.
- **Solution:** Later, a stone drops from the wall beside the door and shows a key in the hollow behind it. It falls to rust at a touch. Before, the stone with the same mason's mark is still loose. The key is behind it, whole. Now, it opens the cabinet.
- **Clues for the key:** the falling stone; the mark, a small flame; the same place in the same picture.
- **Clues for the planks:** Before, chalk inside the empty niche: "PROPS IN HERE WHEN DONE". Before, the props have iron shoes. Later, four iron shoes lie in a row in the ruined cabinet.
- **How it was locked without a key:** the latch catches when the door is pushed to. The builders put the props away, shut the door, and could not find the key they had left lying about.
- **What it tells:** someone hid that key on purpose. It is wrapped in a scrap of ruled paper, ruled like his diary, which he has not bought yet. He explains it away. The player did it, in the last chapter (B7).

### Card B: the stone stop

- **Goal:** I am trying to find something for the planks to stand against, because the floor is worn smooth.
- **Seen first:** whatever is pushed against the door slides.
- **Solution:** Before, the last flag by the opening is not laid and the mortar is wet. A dressed stone lies next to it. Set it there. In both later times it has always been there.
- **Clues:** the armchair slides on the flags; the inner door has such a stone in the floor behind it, worn hollow by props; in chalk on the loose one, "NOT WANTED".
- **What it tells:** every old door in this house was made to be held shut from inside. He told the builders to leave this one out because he thought it ugly.

### The end

Planks and stone together: boards across the door, then two props. Three clicks, no other thinking. The scare comes at the second prop. The door is pushed once more, for a long time, and holds. Something walks away. The player ends the scene when ready by writing the page. Until then they can still go and look: a hundred years on, the door is standing.

## What the player will try

| Try | Answer |
|---|---|
| Push the door back | It gives under the hand and comes back. Nothing pushes suddenly. It leans |
| Chair against the door | It slides. **Clue for B** |
| Table against the door | Oak. It took four men to bring it in |
| Boards from the bookshelf | Inch pine. They would fold |
| Fetch timber from the cellar | Two floors and two locks away. The top bolt is already moving |
| Break the wall for the key | That wall holds the door frame. He would be digging the door out for them |
| Force the cabinet | He ordered it so that nobody could. He was pleased about that at the time |
| Take the props in the past | They hold up the wall over the opening. It groans and dust falls |
| Pull other stones in the past | Already bedded in. Unmarked |
| Key on the niche in the past | There is no door on it yet |
| Take the rusted key | Flakes. Nothing left to hold |
| Take the planks back to the past | They are already there, holding up a wall |
| Set the stone now | The mortar is eleven years dry |
| Brace without the stone | The props skid. They want something to stand against. **Clue for B** |
| Draw the bolts | Two warnings, then it goes dark mid-word. He wakes in the chair and all three bolts are shut. Nothing is lost, and he did not shut them |

## Table of consequences

| Cause | Now | Later |
|---|---|---|
| Key taken (Before) | Hairline crack in the plaster that has "always" been there | The hollow is empty. A key-shaped clean patch on its back |
| Rusted key touched (Later) | - | A red stain in the shape of the key until the key is taken |
| Stone stop set (Before) | A worn stone behind the door. New text for floor and door | The same stone under dust |
| Cabinet opened (Now) | Door open, planks inside | Its door hangs open instead of lying shut |
| Planks taken (Now) | Empty cabinet, chalk still readable | No iron shoes in the rubble |
| Door braced (Now) | Boards and two props | **The door is standing**, props grey, shoes rusted to the stone |

The first cause shows its effect one click away and in the same place (T3).

## Items in each time

| Item | Before | Now | Later |
|---|---|---|---|
| Key | Taken here. No door to use it on | Opens the cabinet | Not in his hands |
| Stone stop | Set in the mortar | Can be carried, cannot be set | Not in his hands |
| Planks | Cannot come: they are already here | Brace the door | Not in his hands |

## Fear

**Slow dread.** Changes only while the player is in another time, never on anything a puzzle needs:
- The blind of the end window is a hand higher after every return. He can pull it down. It is higher again next time.
- The dog's empty rug has a hollow in it, as if something had just got up. Later in the scene it is warm.
- In the past, the tea is still steaming.

**Pressure.** The door follows progress, never a timer. It stands still during reading, close-ups, the inventory and hints.

| Step | When | What |
|---|---|---|
| 0 | Start | The latch lifts and drops once |
| 1 | First look at the door | It bends, silently. The candles sink and the clock stops |
| 2 | First return | The top bolt is bent |
| 3 | Key or stone done | A gap along the edge, cold air, breathing (captioned) |
| 4 | Cabinet opened | The middle bolt is pulling its screws |
| 5 | Braced | One long push. It holds |

**The honest signal.** The candles sink low and thin only when something is really there: at step 1, and when the planks are taken. Height, movement and sound change, not only colour.

**The false alarm.** After the first return from the past, once the player has done one more thing, steps come along the passage and stop behind the inner door. The handle turns a little. The candles stay calm, which is the clue that it is harmless. Behind the door is an empty passage and a covered plate on the floor. His sister brought supper and did not dare to knock. (The steps are from l. 1769-1776, the plate is [ours].) If the player does not open, the steps go away.

**The scare.** From the first moment the side window shows two small points of light: the two candles, reflected. The blind draws all suspicion to the other window. When the planks are taken the candles sink, but the two points stay bright. At the second prop, a foot from that window, they blink. Then a pale face and a hand hit the bars and a pane breaks. (Built on l. 1423-1428.) It costs nothing and the prop is already in place.

| | Full | Softened |
|---|---|---|
| Scare | Sudden, loud, 0.3 s, pane breaks | The points come slowly closer until there is a face. Low sound, no bang |
| Clock run | Day and night as slow waves | One slow fade |
| Door | Creaks and a camera shake | Creaks only |

No flash anywhere, in either mode. The image darkens, it never lights up. Content warning, captions, volumes and this setting come before the first sound.

## Hints

In the margin of the diary, one line at a time, in the other hand. Only for problems already met. The last line is always the answer.

- **The clock:** 1. It stopped when the door moved. 2. It only needs a push. 3. Set the pendulum swinging.
- **The door:** 1. Look at what the clock can show. 2. It fell because nothing held it. 3. It needs something across it, and something to stand against. 4. Planks from the cabinet, against a stone in the floor.
- **The cabinet:** 1. The key was never far away. 2. Look at the wall when it has fallen. 3. The mark on the stone was there from the beginning. 4. In the past, pull out the stone with the flame beside the opening.
- **The floor:** 1. The chair told you something. 2. Look behind the old door. 3. The builders had one for this door too. 4. In the past, set the stone in the wet mortar.

## Building it

Each step is its own commit, on the branch `study-scene`.

0. The design documents, including this plan.
1. Phaser 4.3, TypeScript, Vite, tests, lint. An empty scene that scales to the window.
2. `src/engine/` (a repository of its own since 28 December 2026): scenes with states, hotspots, inventory, dialogue and captions, saves with version number, hints, settings. A tiny test room with neutral content proves it knows nothing about this game. A check fails the build if the engine imports from the game.
3. The scene with simple drawn placeholders. All rules in plain TypeScript, separate from Phaser, so a test can run every order of actions as the model above did. Then played by hand in the browser.
4. Candlelight, moving shadows, sound made by our own scripts, the softer mode, a measured flash check.
5. One Blender model of the room, built by script, rendered in three styles, and without any style for comparison. The same model gives every state and every time in the same frame. What came of it is in `docs/style-test.md`.

**External material:** none is needed so far except npm packages, three of which are fonts. Everything else is made by script. Whatever is added gets a line in `CREDITS.md` with source and licence before it is used.

## Where this bends our own rules

- **F6, the study is a refuge first.** The milestone starts with the threat, so the order is turned round: the player makes the room safe with their own hands, and later chapters wear that down.
- **P5, no guessing.** A player who missed the key in the later time can still find it by pulling six stones. Allowed, because it is curiosity and costs nothing. The falling stone makes it unlikely.

## Known risks

- **Art quality.** A scripted Blender room can look clean and dead. The looks come from filters and may not be good enough for a game that sells on its pictures. The test is there to find out.
- **The face.** Creatures are the hardest thing to model. It is seen for 0.3 seconds in the dark, which helps in the full mode but not in the softened one.
- **Fairness, fear and length** are our own estimates.
