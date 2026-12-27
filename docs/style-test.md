# Style test: the study in three looks

There were four. Vili dropped charcoal and ink on 27 December 2026. The choice between the other three is open.

The same scene can be played in three looks. The button in the upper right corner, or the key `L`, changes between them while the game runs. The choice is remembered.

All of them come from one Blender model, `art/study/`, built entirely by script. Every light in the room is rendered on its own, so that the candles and the fire flicker and move their shadows in every look.

| Look | How it is made | What makes it |
|---|---|---|
| Oil painting | Brush strokes laid by a script, in five sizes from broad to fine, along the shapes in the picture. A set of files of its own. | The relief of the paint catches the light, canvas, thin cracks in the varnish |
| Old photograph | A shader, from the plain renders | Silver and brown tones, grain, a lens that is sharp only in the middle, scratches and dust |
| No effect | The plain renders | Asked for by Vili as a comparison. Nothing on top but flames, dust and steam |

## What each look is good at, and what it costs

Judged after playing the whole scene through in every look.

**Oil painting.** The strongest night: warm, dark and heavy, and the paint hides that the room is a simple model. It is also easy to read, because colour is left. In flat daylight the strokes on the empty walls show that a script made them, not a hand. It is the largest download (14.6 MB) and the only look with files of its own: every changed picture has to be painted again, about six minutes of computing for a room in its three times.

**Old photograph.** Fits the age of the story best and hides the model best of all. The cheapest to extend, because it is made while the game runs. It gives up colour, so the three times differ less from each other: noon and the grey future are told apart only by the damage. The corners of the night are so dark that things there have to be found by hovering or with `H`.

**No effect.** The clearest to play, with the best view of light and shadow. It looks like what it is, a tidy 3D render: smooth surfaces, few small things, no hand behind it. It would need far more detail in the models before it could be sold as a style.

| | Oil painting | Old photograph | No effect |
|---|---|---|---|
| Download before the start | 14.6 MB | 8.3 MB | 8.3 MB |
| Time to draw a frame, 1920 x 1080 | 17 ms | 17 ms | 17 ms |
| Flashes in a second, at most (limit 3) | 1.5 | 1.5 | 1.5 |
| Clues readable without help | good | good, dark corners | best |
| Work for each new room | render and paint | render | render, and much more detail |

17 ms is the refresh rate of the screen it was measured on. Slower computers have not been tried.

## Dropped: charcoal and ink

It was the most original of the four and the hardest to read. The walls were busy, the boards across the door hardly stood out at night, and small clues needed a special rule each. Every new room would have needed the same care. The last version that has it is commit `8453a51`.

## What moves

- Two candles and the fire, each on its own. Every candle has two places for its light, so the shadows sway.
- The pendulum, when the clock is going. Steam from the builders' tea. Dust in the air.
- The days that run past the window when the clock runs away.
- Near things move a little more than far ones when the mouse moves. "Still picture" in the settings turns this off, and also holds the grain of the photograph still.

## Making it again

The commands are in the README. Every external thing is in `CREDITS.md`. No picture, texture or model comes from outside.
