# The long run: plan of chapter 8

**Status: built.** What could still be better is listed at the end. Change the plan here first, then the code. The place of this chapter in the whole game is in `chapters.md`.

Line numbers (l. 3009) refer to `docs/source/hodgson-borderland-1908-en.txt`. **[ours]** marks what the book does not have. Sample lines show the tone and are not final.

## In one paragraph

On 16 December at eleven at night he sits down where he can see the clock, because it has gained forty minutes since October and nobody has touched it. High up over the house something is let go, and it screams. He gets up to see what is the matter, and from then on everything that he does costs a year. The sun goes over the house like a thrown ball and then like a river of fire. Argus is a dog, and then a little heap. The chains of the clock break, the weights fall, and now it really runs: the passage to the kitchen falls in, the bookshelf, the table, the doors, the glass. He can hold out for thirteen years. Then he falls asleep and wakes in his chair, and it is eleven. Whoever has seen it once knows what will be wanted, and that most of it can only be had before it breaks. He hangs one of the weights up again, on the bell wire that he put in the wall in chapter 4, and on the ring from the dog's collar, and time stands still. The sun is red and does not set. He has stopped it where there is nobody left. And where his chair was, somebody lies under a coat.

## What is new

- **Time is what one pays with.** In seven chapters he has gone to a time and come back. Here every deed moves it on by one, and nothing moves it back.
- **One learns a night by losing it.** Falling asleep is not a failure: it is how one finds out what breaks when. Nothing is lost but what was done that night.
- **The room falls to pieces,** and every room that the player has tidied for seven chapters does it in six pictures.

**What is never said:** what was let go over the house, or who it is that walks about while he sits in the chair. He asks, and the margin answers "I do."

## The rules of the night

1. **Looking is free, and so is whatever comes to nothing.** Only what is *done* costs a year: taking, hanging, going down and up, hanging on to a weight, standing at the window. The game says so in the second year, and the hints say it again.
2. **No clock on the wall runs while the player thinks.** The sun goes round for as long as one likes, and it stays the same year.
3. **Thirteen years.** The shortest way through needs nine of them, so there are three to spare.
4. **What he has hold of stays as it is,** and so does what is made of stone, brass or copper. Iron goes, unless he holds it. This is told by his watch in the third year, by Hester's scissors, by the fender, by the bars.
5. **Waking at eleven puts everything back,** and only that he has slept (`slept`) is remembered. The texts get shorter, and it is always one click more that gets skipped.

## The rooms

| View | What is there |
|---|---|
| The study at eleven | The room of every other chapter. The last time that it is as it was |
| The study in six ages | Years 1-2, 3-4, 5-6, 7-8, 9-12, and the end |
| The clock, close | The case is open. Two weights on iron chains, and the marks on the dial |
| The kitchen | Hester has gone. A note under a cup, her scissors, the bell. Until year 5 |

| Object | From the book | Our use |
|---|---|---|
| The whirring and the scream | l. 3009-3027 | The beginning |
| Days, then a river of fire, and the seasons as a swing | l. 3087-3295 | The light. It is made while the game runs |
| The dog that is dust when he is touched | l. 3189-3199 | Year 4 |
| The chains that have rusted through, the weights, the fender | l. 3242-3244 | Year 5 |
| Dust without tracks, and the shape in it | l. 3397-3422 | The end |
| The wire, the ring, the slit in the eye, and the clock held back | [ours] | The puzzle |
| Hester's note, the coat, the mended elbow | [ours] | He is being looked for |

## The puzzle

```
         early (years 1-4)                         late (years 5-12)

 the kitchen -> scissors --------------+
        \                               +-> the wire in the wall -> over the wheel -> the ring on it -> the weight -> it stands still
         +--> the bell off its wire ----+                                               |               |
 Argus, alive -> the ring -------------------------------------------------------------+               |
 Argus, dust ---> the ring ------------------------------------------------------------+               |
 the chains break (year 5) -> the weights are on the floor --------------------------------------------+
```

### Card A: a clock that runs away
- **Goal:** I am trying to hold it.
- **The obvious try:** the pendulum, and then the weights. He hangs on to one with both hands, and for a moment the sun stands still over the trees. It works, and it can not be kept up. This is where the player learns what the weights are for: the years drive this clock, and the weights hold it back.
- **Two clues at least:** the weights go up instead of down, and it only really runs away when they have fallen.

### Card B: something that does not rust
- **Goal:** I am trying to hang one weight up again.
- **Solution:** the bell wire. When the chains break, the plaster comes off beside the old door, and there it is, green and sound. He hung it there himself in chapter 4.
- **The obvious try:** to pull it out. Far down under the stones a bell rings, and nobody comes. It is fast at the other end.
- **Two ways:** cut it with Hester's scissors, or let go of the other end in the kitchen. Both are done in the kitchen, in the first years.

### Card C: a slit in the eye
- **Goal:** I am trying to make the weight stay on the wire.
- **Solution:** the ring from Argus's collar, between the two.
- **Two ways:** he gives it up while he is alive and lifts his chin for it, or it lies in the little heap. What was done is written in the diary, and chapter 9 remembers it.

### Card D: who is writing
- **Goal:** I am trying to write it down.
- **Solution:** to look at the one place in the dust that is not smooth.

## Table of consequences

| Cause | Comes back in |
|---|---|
| `collar`: taken from a living dog, or out of the dust | 9 |
| He has left no tracks, and somebody has lain in his chair | 9, 10 |
| Argus is dust when he comes home | 9, 10, 11 |
| `slept`: how often he has woken at eleven | the diary, the margin |
| Hester has gone with the carrier for help | 9 |

## Fear

**Loss.** Nothing chases him. Things are only gone when he looks up. The dog is the one that hurts, and he falls in without a sound.

**The one loud moment** is the chains. It comes in the same year every time, and after the first time the player knows when.

**The chair.** From the first morning somebody's coat is over it, and he says every time that he does not go round to the other side. The player may guess long before he does.

## The light

The sun stands in four places, and each has been rendered by itself. `src/game/run/sky.ts` lays them over one another while the game runs, so a day is a real day. They get shorter from nine seconds to one, and the nights get shallower as they do, so that nothing ever flashes more than three times in a second: by year 6 the river of fire swings slowly and nothing flickers. In gentle mode no day is shorter than five seconds. `tests/run.test.ts` measures it in every year.

The fine cracks of the future come into the painting year by year.

## Hints

In the margin, as always. Only for problems already met. The last line is always the answer.

## What is still missing

Nothing that the chapter needs. For later:

- The sounds are made from arithmetic like all the others. Nobody has compared them with real ones.
- Only Chrome on a desktop has been tried.
