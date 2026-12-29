# The style: an oil painting that ages

Chosen by the maker on 27 December 2026, after the same scene had been played in five styles. The others have been removed from the game. The last version where they can be compared is commit `978acb7`, and the last one with charcoal is `8453a51`.

## How it looks

One painting in three ages. Its age tells the time, quietly.

- *Before* it has just been painted. The colours are clean, nothing has yellowed, and there is a wet shine on the ridges of the paint that moves a little with the mouse.
- *Now* it is dry and whole: warm, dark and heavy. No crack runs through the paint, so the crack in the plaster, which is a clue, is the only one.
- *A hundred years later* the colours have faded and there are fine cracks in the varnish.

Effects stay quiet, above all where the player looks and clicks. In the first version half of the past was bare canvas and the future flaked all over. In the second, both stayed at the edges (commit `a9dc528`). In the third, the future had stronger cracks of its own (commit `62afc60`). The maker found the first two in the way of the play, and chose these fine cracks over the third.

## How it is made

Everything comes from one Blender model, `art/study/`, built entirely by script. Every light in the room is rendered on its own, so that the candles and the fire flicker and move their shadows. A script then lays brush strokes in five sizes from broad to fine, along the shapes in the picture, and stores the relief of the paint. The shader in `src/game/study/looks.ts` adds the light on the relief, the canvas and the age.

| | |
|---|---|
| Pictures to download before the start | 16.5 MB |
| Time to draw a frame, 1920 x 1080 | 17 ms, the refresh rate of the screen. Slower computers have not been tried |
| Painting a room again in its three times | about six minutes of computing |

Known weakness: in flat daylight the strokes on the empty walls show that a script made them, not a hand.

## What was tried and dropped

| Style | For | Against |
|---|---|---|
| Oil painting, the same in every time | The strongest night. Hides that the room is a simple model | Did not tell the times apart. Its future lives on in the chosen style |
| Old photograph | Fits the age of the story, hides the model best, cheapest to extend | No colour, so the times differ less. Dark corners hide things |
| No effect | The clearest to play | Looks like a tidy 3D render, and would need far more detail in the models |
| Charcoal and ink | The most original | The hardest to read. Small clues needed a special rule each |

## What moves

- Two candles and the fire, each on its own. Every candle has two places for its light, so the shadows sway.
- The pendulum, when the clock is going. It is a picture of its own that turns over a clock without one, so nothing behind it moves. Steam from the builders' tea. Dust in the air.
- The days that run past the window when the clock runs away.
- Near things move a little more than far ones when the mouse moves. "Still picture" in the settings turns this off.

## Making it again

The commands are in the README. Every external thing is in `CREDITS.md`. No picture, texture or model comes from outside.
