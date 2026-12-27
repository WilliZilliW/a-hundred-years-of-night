import { change, heard, is, not, place, under, vary, when } from '../kit';
import { marks } from './clock';

/** A hundred years on. He can look and touch, and nothing there can be kept. */

const room = place({
  time: 'later',
  view: 'room',
  name: 'The study, a hundred years on',
  description:
    'The same study in ruins, in flat grey light. Dust, a heap of paper, bare springs of a chair. The clock is still going',
  spots: [
    {
      id: 'right-wall-later',
      name: '{braced?3=The garden door. It is standing|*=Where the garden door was}',
      use: [{ goto: 'door-later' }],
      look: [
        when(
          is('braced', 3),
          ['The door is grey, and it is in the wall. I had to look twice.'],
          ['The door is on the floor, and the wall beside it has let go of its plaster.'],
        ),
      ],
    },
    {
      id: 'cabinet-later',
      name: 'What is left of the cabinet',
      use: [{ goto: 'cabinet-later' }],
      look: ['It has gone the way of everything else here, only a little more slowly.'],
    },
    {
      id: 'clock-later',
      name: 'The clock',
      use: [{ goto: 'clock-later' }],
      look: ['No glass, and no chains. It is ticking.'],
    },
    {
      id: 'window-later',
      name: 'Window',
      use: [
        vary(
          'window-later',
          'There is no garden. There is no dark, either. It is the grey you see when you shut your eyes in daylight.',
          'I listen at the gap where a pane is missing. Nothing. Not even the kind of nothing that is somebody holding still.',
        ),
      ],
    },
    {
      id: 'inner-door-later',
      name: 'The old door',
      use: [
        'It leans in its frame. Beyond it there is a passage, and no stairs. I do not call this time.',
      ],
    },
    {
      id: 'inner-stop-later',
      name: 'Stone behind the old door',
      use: [
        'The stone behind the old door has not moved by a hair. That door is still up. The other one had no stone.',
      ],
    },
    { id: 'hearth-later', name: 'Hearth', use: ['Rust, and a bird\u2019s nest. No bird.'] },
    {
      id: 'mirror-later',
      name: 'Pier-glass',
      use: ['The silver has gone. It shows me the wall behind it, and not a great deal of myself.'],
    },
    {
      id: 'shelf-later',
      name: 'Bookshelf',
      use: ['One long heap. The bindings have let go of everything they knew.'],
    },
    { id: 'armchair-later', name: 'Armchair', use: ['Springs. I find that I am a little offended.'] },
    {
      id: 'table-later',
      name: 'Heap of paper',
      use: [
        vary(
          'paper',
          'Paper gone as soft as felt. It comes apart when I breathe on it.',
          'There is one line I can still make out. It is on my own paper, and it is not in my hand.',
        ),
      ],
    },
  ],
});

const door = place({
  time: 'later',
  view: 'door',
  name: 'Where the garden door was',
  description:
    'A ruined wall with its stones showing, and one stone fallen out of it. The garden door lies on the floor. A small barred window, blind with dirt',
  spots: [
    {
      id: 'fallen-door',
      name: 'The garden door',
      if: under('braced', 3),
      use: [
        when(
          is('stop', 'set'),
          [
            vary(
              'fallen-door-stop',
              'It lies tilted, across the stone I set. The stone has not moved. There was nothing between the stone and the door.',
              'The stone held. It had nothing to hold.',
            ),
          ],
          [
            vary(
              'fallen-door',
              'It lies on its face on the flags. All three bolts are still shot. It was not forced. It was leaned on until it lay down.',
              'It fell because nothing held it. I had three bolts, and nothing behind them.',
            ),
          ],
        ),
      ],
    },
    {
      id: 'doorway',
      name: 'Doorway',
      if: under('braced', 3),
      use: [
        'A hole in the wall with grey in it. Whatever came in this way has long since gone out again. I hope that it went out.',
      ],
    },
    {
      id: 'standing-door',
      name: 'The garden door',
      if: is('braced', 3),
      use: [
        vary(
          'standing-door',
          'It is standing. A hundred years, and it is standing.',
          'The boards have gone grey, and the iron feet have rusted to the stone. I did that. Tonight, with my own hands.',
        ),
      ],
    },
    {
      id: 'stop-later',
      name: 'Stone in the floor',
      if: is('braced', 3),
      use: ['The stone, up to its shoulders in dust. It has not given at all.'],
    },
    {
      id: 'hollow',
      name: '{hollow?empty=Empty hollow|stain=Red stain in the hollow|*=A key, in the hollow behind the stone}',
      use: [
        when(
          is('keyStone', 'empty'),
          ['Empty. In the dust there is a clean patch in the shape of a key.'],
          [
            when(
              'rust',
              [
                'A red stain in the shape of a key. It must have been whole once. It must have been put in there whole.',
              ],
              [
                ...change({ rust: true, hollow: 'stain' }),
                ...heard('rust', 'Rust, trickling', { wait: 700 }),
                'A cabinet key. I close my fingers on it, and there is nothing in them but red dust.',
                'A hundred years too late. All that time it was in my own wall.',
              ],
            ),
          ],
        ),
      ],
      look: [
        when(
          is('keyStone', 'empty'),
          ['A hollow where a stone was, and nothing in it.'],
          [
            when(
              'rust',
              ['What is left of the key would not fill a thimble.'],
              ['A key, lying where the stone was. It is all rust, but it has kept its shape.'],
            ),
          ],
        ),
      ],
    },
    {
      id: 'fallen-stone',
      name: 'Fallen stone',
      use: [
        'The stone that fell. There is a mark cut in its face, no longer than my thumb. A small flame. Masons sign their work.',
      ],
    },
    {
      id: 'small-window-later',
      name: 'Small window',
      use: [
        when(
          is('braced', 3),
          [
            'One pane is out. The dirt on the others is a hundred years thick, except for five clean stripes, low down, such as fingers leave.',
          ],
          [
            'Blind with dirt. I can see where somebody has rubbed a place clean to look through. The place is on the outside.',
          ],
        ),
      ],
    },
  ],
});

const cabinet = place({
  time: 'later',
  view: 'cabinet',
  name: 'What is left of the cabinet',
  description: 'A cabinet that has fallen in, with four iron shoes in the rubble, beside a ruined window',
  spots: [
    {
      id: 'ruin',
      name: 'Ruined cabinet',
      use: [
        when(
          not(is('planks', 'inside')),
          [
            'The door hangs open on one hinge. Nothing inside but dust, and four round marks where iron stood for a while.',
          ],
          [
            when(
              'cabinetOpen',
              [
                'The door hangs open. Four iron shoes stand in the dust in a row. The props that wore them have rotted away.',
              ],
              [
                vary(
                  'ruin',
                  'The door has fallen in. Four iron shoes lie in the rubble, side by side, such as you put on the ends of a pair of props.',
                  'Nobody ever opened it. The lock is still locked, on a door that is not there.',
                ),
              ],
            ),
          ],
        ),
      ],
    },
  ],
});

const clock = place({
  time: 'later',
  view: 'clock',
  name: 'The clock, a hundred years on',
  description: 'The tall clock without its glass, grey with dust, its pendulum swinging. Three marks on the dial',
  spots: [
    {
      id: 'pendulum-later',
      name: 'Pendulum',
      use: [
        vary(
          'clock-later',
          'The chains have gone. The weights are two green cones on the floor of the case. It is still ticking.',
          'It has nothing to go by, and it goes. It is the only thing here that does.',
        ),
      ],
    },
    ...marks('later'),
  ],
  onEnter: [{ hide: 'cue-black' }],
});

export const later = [room, door, cabinet, clock];
