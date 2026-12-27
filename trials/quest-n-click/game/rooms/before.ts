import { change, heard, is, place, vary, when } from '../kit';
import { marks } from './clock';

/** The builders' noon break. Nobody is ever seen, and the tea is always hot. */

const room = place({
  time: 'before',
  view: 'room',
  name: 'The study, eleven years ago',
  description:
    'The same study at noon in summer, half built. A trestle with three mugs of tea, a clock under a sheet, and an opening in the right-hand wall where a door will be',
  spots: [
    {
      id: 'right-wall-before',
      name: 'Opening in the wall',
      use: [{ goto: 'door-before' }],
      look: ['No door yet. An opening, two props under the lintel, and a wall half built beside it.'],
    },
    {
      id: 'niche-far',
      name: 'Niche',
      use: [{ goto: 'cabinet-before' }],
      look: ['A niche in the wall, as deep as my arm. That is where the cabinet will be.'],
    },
    {
      id: 'clock-before',
      name: 'The clock, under a sheet',
      use: [{ goto: 'clock-before' }],
      look: ['A sheet, and the shape of a clock under it.'],
    },
    {
      id: 'window-before',
      name: 'Window',
      use: [
        vary(
          'window-before',
          'No blind, and the sun on the seat. One of the bars is still wet with paint.',
          'A garden with nobody in it. I had forgotten that it could look like that.',
        ),
      ],
    },
    {
      id: 'inner-door-before',
      name: 'The old door',
      use: [
        vary(
          'inner-door-before',
          'It was here before the builders. By the look of it, it was here before the wall.',
          'I open it and call. The passage says my own voice back to me, a little late.',
        ),
      ],
    },
    {
      id: 'inner-stop-before',
      name: 'Stone behind the old door',
      use: [
        'The stone behind the old door, worn as hollow as I know it. Whoever wore it had finished long before I came.',
      ],
    },
    {
      id: 'hearth-before',
      name: 'Hearth',
      use: ['Swept and cold. Somebody has hung his cap on the fender. He will be back for that.'],
    },
    {
      id: 'trestle',
      name: 'Trestle',
      use: [
        vary(
          'tea',
          'Three mugs of tea, just poured. They have gone out to eat in the sun.',
          'The tea is still steaming.',
          'Still steaming. I have been away for hours.',
        ),
      ],
    },
  ],
});
room.stage = {
  ...room.stage,
  emitters: [0, 1, 2].map((n) => ({ id: `steam${n}`, kind: 'smoke', color: '#ffffff', rate: 2 })),
};

const door = place({
  time: 'before',
  view: 'door',
  name: 'The opening, eleven years ago',
  description:
    'An opening in the wall, held up by two iron-shod props. Wet mortar in a gap in the floor, a half-built wall on the right, a dressed stone lying about',
  spots: [
    {
      id: 'opening',
      name: 'Props under the lintel',
      use: [
        ...heard('wall-groans', 'The wall groans. Dust falls', { wait: 1500, shake: 350 }),
        vary(
          'props',
          'Two props, shod with iron at both ends, hold up the wall over the opening. I try one. The wall groans, and dust comes down on my sleeve. Not these. Not yet.',
          'They are holding up the wall. When there is a door here they will be put away somewhere, and that is where I want them.',
        ),
      ],
      look: ['Two props, shod with iron. The whole of the wall above is standing on them.'],
    },
    {
      id: 'gap',
      name: '{stop?set=Stone in the floor|*=Gap in the floor, wet mortar}',
      use: [
        when(
          is('stop', 'set'),
          [
            'It sits as if it had been meant to. By the time they are back from their dinner it will not come out again.',
          ],
          [
            'One flag has not been laid yet. The mortar is spread and wet, and marked out for something narrower than a flag.',
          ],
        ),
      ],
      items: {
        stop: [
          { lose: 'stop' },
          ...change({ stop: 'set', 'page.stop': true }),
          ...heard('set-stone', 'Stone settles into wet mortar', { wait: 1100 }),
          'I let it down into the mortar and lean on it until it stops moving.',
          'And now I remember it. Eleven years of it, in the dark, with my bare foot.',
        ],
      },
    },
    {
      id: 'dressed-stone',
      name: 'Dressed stone',
      if: is('stop', 'loose'),
      use: [
        { set: ['stop', 'carried'] },
        { gain: 'stop' },
        ...heard('stone-scrape', 'Stone scrapes on stone'),
        'A squared stone, a hand high. Somebody has chalked NOT WANTED on it. That was my doing. I wrote to them that it would spoil the floor.',
      ],
      look: ['A squared stone, lying by itself, with chalk on it.'],
    },
    {
      id: 'other-stones',
      name: 'Half-built wall',
      use: [
        vary(
          'stones',
          'I try them one by one. Bedded in and set. There is no mark on any of these.',
          'Set hard. Whoever laid these meant them to stay.',
        ),
      ],
      look: ['Good square work. It will be plastered over, and I shall never think of it again.'],
    },
    {
      id: 'marked-stone',
      name: 'Stone with a mark on it',
      if: is('keyStone', 'in'),
      use: [
        ...change({ keyStone: 'out' }),
        ...heard('stone-scrape', 'Stone scrapes on stone', { wait: 800 }),
        'A small flame, cut with a chisel. There is no mortar round this one. It comes out in my hands, and there is something behind it.',
      ],
      look: ['A small flame, no longer than my thumb, cut in the face of the stone.'],
    },
    {
      id: 'packet',
      name: 'Something wrapped in paper',
      if: is('keyStone', 'out'),
      use: [
        ...change({ keyStone: 'empty', hollow: 'empty', 'page.key': 'have' }),
        { gain: 'key' },
        ...heard('paper', 'Paper rustles', { wait: 700 }),
        'The key, as good as new, in a twist of ruled paper.',
        'It is ruled like my diary. I buy those from a man in town whom I have not met yet. I dare say builders use all kinds of paper.',
        'I put the stone back as I found it.',
      ],
      look: ['Something small, in a twist of paper, pushed well in.'],
    },
    {
      id: 'small-window-before',
      name: 'Small window',
      use: [
        'Clean new glass, and bars I asked for myself. I cannot remember now what I told them the bars were for.',
      ],
    },
  ],
});

const cabinet = place({
  time: 'before',
  view: 'cabinet',
  name: 'The niche, eleven years ago',
  description: 'An empty niche in a new wall, between a window and the opening. Chalk writing on its back wall',
  spots: [
    {
      id: 'niche',
      name: 'Niche',
      use: [
        vary(
          'niche',
          'A niche in the wall, and no door to it yet. In chalk, on the back: PROPS IN HERE WHEN DONE.',
          'So that is what they locked in. The props, when the wall no longer needed them. They would only have had to push the door to.',
        ),
      ],
      items: {
        key: [
          'There is no door here to unlock. There will be, and behind it there will be something worth having.',
        ],
      },
    },
  ],
});

const clock = place({
  time: 'before',
  view: 'clock',
  name: 'The clock, eleven years ago',
  description: 'A tall clock in daylight, with a dust sheet over its case. Three marks on the dial',
  spots: [
    {
      id: 'pendulum-later',
      name: 'Dust sheet, and the pendulum under it',
      use: [
        vary(
          'sheet',
          'They have put a sheet over it to keep the lime out. It is going, under there. Nobody has wound it.',
          'I asked the builders about it once, by letter. They wrote back that it had been in the room when they came.',
        ),
      ],
    },
    ...marks('before'),
  ],
  onEnter: [{ hide: 'cue-black' }],
});

export const before = [room, door, cabinet, clock];
