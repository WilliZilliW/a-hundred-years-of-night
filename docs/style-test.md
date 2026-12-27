# Style test: the study in four looks

Charcoal and ink was dropped on 27 December 2026, and the ageing painting was added the same day. The choice between the four is open.

The same scene can be played in four looks. The button in the upper right corner, or the key `L`, changes between them while the game runs. The choice is remembered.

All of them come from one Blender model, `art/study/`, built entirely by script. Every light in the room is rendered on its own, so that the candles and the fire flicker and move their shadows in every look.

| Look | How it is made | What makes it |
|---|---|---|
| Oil painting | Brush strokes laid by a script, in five sizes from broad to fine, along the shapes in the picture. A set of files of its own. | The relief of the paint catches the light, canvas, thin cracks in the varnish |
| Ageing painting | The files of the oil painting, and one map for each view in the past and in the future. A shader puts them together. | One painting in three ages, see below |
| Old photograph | A shader, from the plain renders | Silver and brown tones, grain, a lens that is sharp only in the middle, scratches and dust |
| No effect | The plain renders | Asked for by Vili as a comparison. Nothing on top but flames, dust and steam |

## What each look is good at, and what it costs

Judged after playing the whole scene through in every look.

**Oil painting.** The strongest night: warm, dark and heavy, and the paint hides that the room is a simple model. It is also easy to read, because colour is left. In flat daylight the strokes on the empty walls show that a script made them, not a hand. Its pictures (16.5 MB) are the largest download but one, and they are files of its own: every changed picture has to be painted again, about six minutes of computing for a room in its three times.

**Ageing painting.** The same oil painting, but its age tells the time.

- *Before* it is not finished. The door, the wall with the marked stone, the niche and the clock are painted. Further out there is only a brown wash, then the drawing with its ruled lines, then bare canvas.
- *Now* it is whole. No crack runs through the paint, so the crack in the plaster, which is a clue, is the only one.
- *A hundred years later* the colours have faded, the varnish is brown, and fine cracks run through the paint. Pieces have fallen off only at the edges of the canvas. The first version flaked all over, and Vili found that it got in the way of the play.

No look tells the three times apart as clearly, even in a small picture. The unfinished canvas also solves what was weakest in the oil painting: the empty walls at noon. No paint falls off a clue, and hardly any crack runs through a mark or a sign. The damage must stay quieter than the ruin itself. Every new view needs a list of what was painted first and what must stay readable.

**Old photograph.** Fits the age of the story best and hides the model best of all. The cheapest to extend, because it is made while the game runs. It gives up colour, so the three times differ less from each other: noon and the grey future are told apart only by the damage. The corners of the night are so dark that things there have to be found by hovering or with `H`.

**No effect.** The clearest to play, with the best view of light and shadow. It looks like what it is, a tidy 3D render: smooth surfaces, few small things, no hand behind it. It would need far more detail in the models before it could be sold as a style.

| | Oil painting | Ageing painting | Old photograph | No effect |
|---|---|---|---|---|
| Pictures to download before the start | 16.5 MB | 18.9 MB | 8.8 MB | 8.8 MB |
| Time to draw a frame, 1920 x 1080 | 17 ms | 17 ms | 17 ms | 17 ms |
| Flashes in a second, at most (limit 3) | 1.5 | 1 | 1.5 | 1.5 |
| Clues readable without help | good | good | good, dark corners | best |
| Work for each new room | render and paint | render, paint and choose what is finished and what is kept | render | render, and much more detail |

17 ms is the refresh rate of the screen it was measured on. Slower computers have not been tried.

## Dropped: charcoal and ink

It was the most original of the four and the hardest to read. The walls were busy, the boards across the door hardly stood out at night, and small clues needed a special rule each. Every new room would have needed the same care. The last version that has it is commit `8453a51`.

## What moves

- Two candles and the fire, each on its own. Every candle has two places for its light, so the shadows sway.
- The pendulum, when the clock is going. It is a picture of its own that turns over a clock without one, so nothing behind it moves. Steam from the builders' tea. Dust in the air.
- The days that run past the window when the clock runs away.
- Near things move a little more than far ones when the mouse moves. "Still picture" in the settings turns this off, and also holds the grain of the photograph still.

## Making it again

The commands are in the README. Every external thing is in `CREDITS.md`. No picture, texture or model comes from outside.
