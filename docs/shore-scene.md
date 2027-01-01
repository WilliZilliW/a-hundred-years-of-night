# The pages that are missing: plan of chapter 7

**Status: built.** What could still be better is listed at the end. Change the plan here first, then the code. The place of this chapter in the whole game is in `chapters.md`.

Line numbers (l. 2883) refer to `docs/source/hodgson-borderland-1908-en.txt`. **[ours]** marks what the book does not have. Sample lines show the tone and are not final.

## In one paragraph

On 11 December a white mist comes into the study. Behind the wall a sea is breathing, and the room is in the way of hearing it. He goes from one thing to the next, and says what each has to do with somebody he lost forty years ago, and the thing is gone. In the end there is the clock, the garden door and the dog, and somebody says "Well?" on the other side. Outside is a shore. She is a voice, and something white in the foam. She wants to know how the novel ended that she was reading when she died. He has never read past the page where her hairpin lies. He sits down and reads her the end. She tells him three things. He wakes at five, and writes them down at once. A hundred years later this is the one leaf of the diary that is torn, and the rain has been at it. The player puts the strips together, and three words are gone for good. Whatever the player writes there is what he reads in the morning.

## What is new

- **Letting go instead of taking.** In six chapters he has shut, braced and kept. Here nothing opens until he has parted with it.
- **The dog knows better.** At this door something has asked to be let in since chapter 2. This time it is not that, and only Argus can tell.
- **The player holds the pen for the first time.** There is no clue and no right answer, and the game says so. It is a preparation for chapter 11.

**What is never said:** who she was to him, what she died of, or what she looked like.

## The rooms

| View | What is there |
|---|---|
| The study, in mist | The room of chapter 1. The mist is painted over it while the game runs, with a mask for each thing |
| The shore | Sand, a sea that is asleep, a round light, a flat stone, the clock with nothing round it |
| Behind him | The garden door in its frame, and no wall. Argus. Black cliffs, and high up a window with a light in it, which is Hester's |
| The novel | Pages 210 and 211 with the hairpin. The rust it has left. The last page |
| The torn leaf | Six strips on a stone, in the future, beside the diary. It is the only view in which the reader is where the reader is |

| Object | From the book | Our use |
|---|---|---|
| The shore, the sea that sleeps, the one he lost | l. 2883-2961 | The chapter |
| Leaves that are crushed and can not be read | l. 2905, 2986 | The torn leaf |
| The sea of sleep seen from the house | l. 2829 | The sound behind the wall |
| The novel, the hairpin, page 211, the uncle | [ours] | |

## The puzzle

```
the sea behind the wall -> look at the things, and they go: mirror, fire, old door, books, window, cabinet, chair
                                                                  |                |
                                                        the novel stays behind     |
the two lights in the side window -> the candles -> are they still there without them? -> look away
                                                                                            |
the garden door: "Well?" -> Argus -> the garden door
                                         |
her voice -> the novel, on the flat stone -> the hairpin -> the last page -> she comes in -> the hairpin
                                                                                                |
six strips, by the ink -> three words -> the morning
```

### Card A: a room that is in the way
- **Goal:** I am trying to hear what breathes behind the wall.
- **Solution:** look at the things. Each says what it has kept of her, and goes.
- **What does not go:** the clock, the dog, and the door, which he keeps for the last. Each has a reason and says it.
- **The two lights:** he has thought for six chapters that they are his own candles in the glass. He puts the candles out of the world, and they are still there. They stay for as long as he looks. The moment he looks at something else, they are gone.

### Card B: "Well?"
- **Goal:** I am trying to find out if I may open.
- **Solution:** Argus. He has never been wrong, and he goes to the door and sits down before it, and his tail strikes the floor twice.
- **The obvious try:** the door. He will not, on his own ears alone: he has been deceived with his own voice.

### Card C: how it ended
- **Goal:** I am trying to get to her, and then: I am trying to answer her.
- **Solution:** the novel, a place to sit, and the pin out of its page. The sea holds its breath for as long as it is out and he has not read.
- **The obvious try:** to wade out. Nine steps, and he is where he was. "Nobody gets any further than they have read."

### Card D: six strips
- **Goal:** I am trying to read what she told him.
- **Solution:** the sentences go on from one strip to the next, and more than one order makes sense. The pen decides: it has to be dipped every few lines, so the ink pales from strip to strip and never jumps, and the tears fit.
- **Always with the one in the hand:** a strip that is laid down takes up the one that lay there. Nothing can be lost or blocked.

### Card E: three words
- **Goal:** none that the game gives.
- "I must ..., before the year is out." "I had better trust ..., who has never asked me for anything." "Whether I should see her again ... she said ...." Each can be filled in two ways or left as it is.

## Table of consequences

| Cause | Comes back in |
|---|---|
| `must`: go, stay or torn | 8, 10, 11 |
| `trust`: Hester, the hand in the margin, or torn | 8, 10, 11 |
| `again`: yes, no or torn | 11 |
| The clock has gained forty minutes, and nobody has touched it | 8 |
| Argus goes to the door for her | 8 |

## Fear

A quiet chapter after a hard one. Nothing jumps and nothing chases.

**Slow dread.** The two lights, when there is nothing left for them to be a reflection of. And to lose a room piece by piece, and to be glad of it.

**The candles** go out because he lets them. They do not sink.

## Art

The mist is a shader. `art/study/masks.py` renders where each thing is, and `src/game/shore/weather.ts` lays the mist over it with the brush strokes of the picture underneath. The sea is one painting, and the swell moves it. The strips are each a picture for each place.

## Hints

In the margin, as always. Only for problems already met. The last line is always the answer, except for the three words, where there is none.

## What is still missing

Nothing that the chapter needs. For later:

- The sounds are made from arithmetic like all the others. Nobody has compared them with real ones, and her voice is the one where it would matter most.
- Only Chrome on a desktop has been tried.
