import type { Cmd } from '@quest-n-click/engine/content';
import {
  all,
  any,
  change,
  fadeIn,
  fadeOut,
  heard,
  inHand,
  is,
  not,
  place,
  presence,
  stopped,
  under,
  vary,
  when,
} from '../kit';
import { marks } from './clock';

/** Tonight. Everything that can be won or lost happens here. */

// Longer moments

/** The door moves for the first time, and the clock stops. */
const bend: Cmd[] = [
  'All three bolts are home. I saw to that at dusk, and again at ten.',
  ...change({ hush: true }),
  { sfx: 'bend', caption: 'Every sound in the room sinks' },
  { parallel: [[fadeIn('cue-bend', 1600)], [fadeIn('cue-first', 1600)]] },
  ...change({ bent: true, pressure: 1 }),
  { hide: 'cue-bend' },
  { hide: 'cue-first' },
  { wait: 700 },
  'It is bending. Nothing strikes it, and there is no sound at all. It comes in towards me like a sail.',
  { sfx: 'clock-stops', caption: 'The ticking stops' },
  { wait: 1500 },
  ...change({ hush: false, stopped: true }),
  'And the clock has stopped.',
];

const wave = (half: number): Cmd[] => [fadeIn('cue-day', half), fadeOut('cue-day', half)];

/** The clock runs away with a hundred years. Day and night go by in slow waves. */
const run: Cmd[] = [
  ...change({ hush: true }),
  { play: ['swinging', 'swing'] },
  { sfx: 'clock-runs', caption: 'The clock ticks faster and faster, until it is one long sound' },
  when('soft', wave(1800), [...wave(520), ...wave(520), ...wave(520), ...wave(520)]),
  fadeIn('cue-black', 900),
  { wait: 900 },
  { set: ['running', false] },
  { set: 'ran' },
  { set: ['page.marks', 'one'] },
  { set: ['page.key', 'seen'] },
  { set: ['hush', false] },
  { goto: 'room-later' },
  { hide: 'cue-black' },
  'It has stopped again. So has everything else.',
  'This is my room. That is my table. The dust on it is not a year\u2019s dust, nor ten years\u2019. I would call it a hundred.',
  ...heard('stone-falls', 'A stone drops on the floor', { wait: 1300, shake: 350 }),
  'A stone has come out of the wall, over by the garden door.',
  'The door is not in the wall either. It is lying on the floor.',
];

/** The two lights in the window go out, twice. Then one blow, and it is over in a third of a second. */
const scare: Cmd[] = [
  { wait: 900 },
  { show: 'cue-dark' },
  { wait: 190 },
  { hide: 'cue-dark' },
  { wait: 1100 },
  { show: 'cue-dark' },
  { wait: 700 },
  { sfx: 'scare', caption: 'A hand strikes the bars. Glass breaks' },
  { show: 'cue-face' },
  { hide: 'cue-dark' },
  { shake: 450 },
  { wait: 330 },
  { show: 'cue-broken' },
  { hide: 'cue-face' },
  { wait: 1500 },
];

/** The same thing without the blow: the lights come closer, and there is a face round them. */
const softScare: Cmd[] = [
  { sfx: 'scare-soft', caption: 'Something comes close to the window. A pane cracks, and falls' },
  fadeIn('cue-near', 1500),
  fadeIn('cue-face', 1700),
  { hide: 'cue-near' },
  { wait: 600 },
  fadeIn('cue-broken', 1200),
  { hide: 'cue-face' },
  { wait: 500 },
];

/** The last prop goes in, and whatever is outside notices. */
const lastProp: Cmd[] = [
  ...heard('prop', 'Iron bites on stone', { wait: 1000, shake: 250 }),
  { show: 'cue-held' },
  // It leans against the wall in the picture with one prop, and it is not needed again.
  { hide: 'door-boards1' },
  { show: 'cue-second' },
  ...change({ hush: true }),
  when('soft', softScare, scare),
  ...change({ braced: 3, pressure: 5, 'page.boards': false, 'page.stop': false }),
  { hide: 'cue-held' },
  { hide: 'cue-broken' },
  { parallel: [[fadeOut('cue-second', 1600)], ['The second prop was already in. My hands had done it without me.']] },
  ...heard('long-push', 'The door groans, for a long time', { wait: 5200 }),
  'It pushes. Not hard. Long, as you would lean on a gate and look at a field.',
  'It holds.',
  { sfx: 'leaves', caption: 'Heavy steps go away over the grass' },
  ...change({ hush: false }),
  { wait: 3600 },
  'Something goes away over the lawn. It does not hurry.',
  'I should write this down while I still believe it.',
];

/** Said and done in more than one place, so they are written once, as events of this night. */
export const tonight: Record<string, Cmd[]> = {
  unlock: [
    { lose: 'key' },
    ...change({ cabinetMet: true, cabinetOpen: true, pressure: 4, 'page.key': false, 'page.boards': true }),
    ...heard('unlock', 'A lock turns, and a door swings open', { wait: 1300 }),
    'It turns as if it had been oiled yesterday.',
    'Boards. And two props, shod with iron at both ends. On the back wall, in chalk: PROPS IN HERE WHEN DONE.',
    ...heard('creak', 'Wood creaks, and gives', { wait: 1500 }),
    'Behind me a screw drops on the flags and rolls. The middle bolt.',
  ],
  brace: [
    when(
      is('stop', 'set'),
      [
        { lose: 'timber' },
        ...change({ planks: 'up', braced: 1 }),
        ...heard('boards', 'Three boards knock into place', { wait: 2000 }),
        'Three boards across, jammed in behind the bolts. Now the props.',
      ],
      [
        { set: 'floorMet' },
        ...heard('skid', 'Iron skids over stone, and wood falls', { wait: 1100 }),
        vary(
          'skid',
          'I set a prop against the door, and its iron foot skates away from me over the flags. It wants something to stand against, and this floor is as smooth as a plate.',
          'The prop skids again. There is nothing in this floor to hold it. The builders could have put something here, if anybody had let them.',
        ),
      ],
    ),
  ],
};

const unlock: Cmd = { emit: 'unlock' };
const brace: Cmd = { emit: 'brace' };

/** What the garden door says for itself, by how far it has given in. */
const leaning: [pressure: number, first: string, second: string][] = [
  [
    1,
    'It gives under my hand and comes back. Nobody is pushing. It leans.',
    'I put my shoulder to it. It lets me, the way a big dog lets you. Then it leans again.',
  ],
  [
    2,
    'The top bolt has a bend in it now. It is as thick as my thumb.',
    'It leans. It has all night, and I have a door eleven years old.',
  ],
  [
    3,
    'There is a gap down the edge, as wide as a finger. The air in it is cold, and it comes in breaths.',
    'I hold my hand to the gap. In. Out. I take my hand away.',
  ],
  [
    4,
    'The middle bolt is drawing its screws. One turn. A rest. One turn.',
    'It wants something across it, and it wants it soon.',
  ],
];

const waiting = any(is('alarm', 'here'), is('alarm', 'still'));

const room = place({
  time: 'now',
  view: 'room',
  name: 'The study',
  description:
    'An old man\u2019s study at night, lit by two candles and a low fire. A diary on an oak table, a tall clock, a blind over the end window, a cabinet, and on the right a bolted garden door beside a small barred window',
  spots: [
    {
      id: 'right-wall',
      name: 'The garden door',
      use: [{ goto: 'door-now' }],
      look: ['The newest door in this house, and the only one that opens on the lawn.'],
      items: { timber: [{ goto: 'door-now' }, brace] },
    },
    {
      id: 'cabinet',
      name: 'Cabinet',
      use: [{ goto: 'cabinet-now' }],
      look: ['The cabinet the builders left me. It is a part of the wall, and it is stronger than the wall.'],
      items: { key: [{ goto: 'cabinet-now' }, unlock] },
    },
    {
      id: 'clock',
      name: 'The clock{stopped?true=. It has stopped|*=}',
      use: [{ goto: 'clock-now' }],
      look: [
        when(
          stopped,
          ['Ten past two, and not a sound out of it. I had not known how much of the quiet was the clock.'],
          ['It was in the house before me. I wind it on Sundays, and otherwise we leave each other alone.'],
        ),
      ],
    },
    {
      id: 'end-window',
      name: 'The blind{blind?0=|*=. It has crept up}',
      use: [
        when(
          is('blind', 0),
          [
            vary(
              'blind-down',
              'Down, and hooked. I do that before I light anything.',
              'Down. The hook is on. I have looked at the hook twice.',
            ),
          ],
          [
            ...change({ blind: 0 }),
            ...heard('blind', 'The blind runs down', { wait: 700 }),
            vary(
              'blind-up',
              'It is a hand higher than I left it. I pull it down and set the hook.',
              'Higher again. I pull it down. The hook was on. I would swear to the hook.',
              'I pull it down without looking at what is behind it.',
            ),
          ],
        ),
      ],
      look: [
        when(
          is('blind', 0),
          ['Brown holland, down to the sill. There is a window behind it, and I leave it there.'],
          ['There is a strip of dark under it that was not there before.'],
        ),
      ],
    },
    {
      id: 'inner-door',
      name: '{alarm?here=The handle is turning|still=The handle is turning|*=The old door}',
      use: [
        when(
          is('alarm', 'opened'),
          ['Shut, and the plate is where I left it. I will eat when this is done.'],
          [
            when(
              any(is('alarm', 'none'), is('alarm', 'due')),
              [
                vary(
                  'inner-door',
                  'The passage and the stairs, and my sister asleep at the top of them. I will not be the one to wake her.',
                  'This door is as old as the house, and it has never moved an inch that I did not ask it to.',
                ),
              ],
              [
                ...heard('inner-door', 'The old door opens', { wait: 1500 }),
                when(
                  waiting,
                  [
                    'I pull it open before I can think better of it. Nobody. A skirt going round the turn of the stairs.',
                  ],
                  ['I open it a hand\u2019s width. The passage is empty.'],
                ),
                ...change({ alarm: 'opened' }),
                'There is a plate on the floor with a cloth over it. She has brought me my supper, and not dared to knock.',
              ],
            ),
          ],
        ),
      ],
      look: [
        when(
          waiting,
          ['The handle turns a little way, and turns back. It does it politely.'],
          ['Black oak, and a stone in the floor behind it. It leads to the rest of the house.'],
        ),
      ],
      after: 'glanced',
    },
    {
      id: 'inner-stop',
      name: 'Stone behind the old door',
      use: [
        vary(
          'inner-stop',
          'A stone set in the floor behind the old door, a hand high. Its face is worn hollow. You do not wear a stone like that by opening a door.',
          'You wear it by holding one shut. Something has been stood against it, night after night, by people who are not here to ask.',
        ),
      ],
    },
    {
      id: 'hearth',
      name: 'Hearth',
      use: [
        when(
          '!bent',
          ['Embers, and an empty log basket. I meant to fetch more.'],
          [
            when(
              is('braced', 3),
              ['It has caught again by itself. I will not ask how.'],
              [
                vary(
                  'hearth',
                  'There is timber in the cellar. The cellar is two floors and two locks away, and the door is already moving.',
                  'The basket is empty and the poker is as long as my arm. The door is longer.',
                ),
              ],
            ),
          ],
        ),
      ],
    },
    {
      id: 'mirror',
      name: 'Pier-glass',
      use: [
        when(
          'returned',
          [
            vary(
              'mirror-late',
              'I look for the door in it first, and for myself second.',
              'We are both still here, the old man in the glass and I. He looks as if he knows how it ends.',
            ),
          ],
          ['Old glass. It makes the room deeper than it is, and me thinner.'],
        ),
      ],
    },
    {
      id: 'rug',
      name: 'The dog\u2019s rug',
      use: [
        when(
          'cabinetOpen',
          ['I put my hand in the hollow. It is warm.'],
          [
            when(
              'returned',
              [
                'There is a hollow in it, as if something had just got up. The dog has been upstairs since supper.',
              ],
              [
                'He is upstairs with my sister tonight. He went without being asked. He has more sense than I have.',
              ],
            ),
          ],
        ),
      ],
    },
    {
      id: 'shelf',
      name: 'Bookshelf',
      use: [
        when(
          all('bent', under('braced', 3)),
          [
            vary(
              'shelf-bent',
              'I could have the boards out of it. Inch pine. They would fold.',
              'Books are heavier than the shelf that holds them. Neither is heavier than what is outside.',
            ),
          ],
          ['Histories, mostly. I have stopped reading the last chapters.'],
        ),
      ],
    },
    {
      id: 'armchair',
      name: 'Armchair',
      use: [
        when(
          '!bent',
          ['My chair. It has the shape of me by now, and I of it.'],
          [
            when(
              is('braced', 3),
              ['I could sit down. I believe I will, when I have written this out.'],
              [
                ...heard('chair', 'Chair legs scrape over stone, there and back', { wait: 1500 }),
                { set: 'floorMet' },
                vary(
                  'chair',
                  'I drive the chair up against the door. It comes straight back to me across the flags. They are worn as smooth as soap, and there is nothing for it to catch on.',
                  'The chair slides again. It is not the chair. It is the floor. There is nothing there to hold anything.',
                ),
              ],
            ),
          ],
        ),
      ],
      look: ['Leather, and heavy. It is about as wide as a door.'],
    },
    {
      id: 'table',
      name: 'Table',
      use: [
        when(
          all('bent', under('braced', 3)),
          [
            'Oak. It took four men to bring it in. There is one of me, and I would want it on the other side of the room.',
          ],
          ['Oak. Four men brought it in, and one of them never came back for his money.'],
        ),
      ],
    },
    {
      id: 'candles',
      name: 'Candles',
      use: [
        when(
          presence,
          [
            'They have sunk to two beads. There is no draught. It is as if something else were using up the air.',
          ],
          [
            when(
              is('alarm', 'opened'),
              [
                'Tall and steady. They stood just so when my sister came. They are better judges than I am.',
              ],
              [
                when(
                  'ran',
                  ['Burning straight up. I watch them now more than I watch the door.'],
                  ['New tonight. Last night I put in two new ones as well.'],
                ),
              ],
            ),
          ],
        ),
      ],
    },
    { id: 'diary', name: '{braced?3=Write the page|*=My diary}', use: [{ emit: 'diary' }] },
  ],
  onEnter: [{ hide: 'cue-black' }, when('running', run)],
});

const door = place({
  time: 'now',
  view: 'door',
  name: 'The garden door',
  description:
    'The garden door by candlelight, with three bolts, bending inwards. A small barred window beside it shows two points of light. Smooth flagstones in front',
  spots: [
    {
      id: 'door-floor',
      name: '{stop?set=Stone in the floor|*=Floor}',
      use: [
        when(
          is('stop', 'set'),
          [
            vary(
              'stop-now',
              'I set that stone an hour ago. I have also been stubbing my foot on it for eleven years. Both are true.',
              'It is worn already, on the side towards the door. I do not look into that too closely.',
            ),
          ],
          [
            when(
              'floorMet',
              [
                'Smooth flags. Behind the old door there is a stone to stand things against. There is none here.',
              ],
              ['Flags, worn smooth by a good deal more than eleven years of feet.'],
            ),
          ],
        ),
      ],
      items: {
        stop: [
          'The mortar here has been dry for eleven years. This stone needed to go in while it was wet.',
        ],
        timber: [brace],
      },
    },
    {
      id: 'garden-door',
      name: 'The garden door',
      use: [
        when(
          is('braced', 3),
          [
            vary(
              'door-5',
              'It stands. Boards, two props, and a stone I once told them to leave out.',
              'I lay my hand on the wood. Only wood.',
            ),
          ],
          [
            { sfx: 'door-leans', caption: 'Wood creaks' },
            { wait: 500 },
            ...leaning.map(([pressure, first, second]) =>
              when(is('pressure', pressure), [vary(`door-${pressure}`, first, second)]),
            ),
          ],
        ),
      ],
      look: [
        when(
          is('braced', 3),
          ['Three boards, two props, one stone. I count them again.'],
          ['The boards of it are bowed in the middle, as if something heavy were resting on the far side.'],
        ),
      ],
      items: { timber: [brace] },
    },
    {
      id: 'bolts',
      name: 'Bolts',
      if: is('braced', 0),
      use: [
        when(
          is('bolts', 0),
          [
            { set: ['bolts', 1] },
            'Three bolts, top, middle and foot. They are all that is between us. I leave them alone.',
          ],
          [
            when(
              is('bolts', 1),
              [
                { set: ['bolts', 2] },
                'My hand is on the top bolt. I do not remember putting it there. I take it away.',
              ],
              [
                ...heard('bolts-drawn', 'Three bolts are drawn, one after another', { wait: 2300 }),
                'Top. Middle. Foot. The door swings in, and there is nobody on the lawn. There is noth',
                ...change({ hush: true }),
                { sfx: 'blackout', caption: 'Silence' },
                when('soft', [fadeIn('cue-black', 900)], [{ show: 'cue-black' }]),
                { wait: 1800 },
                { set: ['bolts', 0] },
                { set: ['hush', false] },
                { goto: 'room-now' },
                { hide: 'cue-black' },
                'I am in my chair. The candles are an inch shorter.',
                'All three bolts are shut. I did not shut them.',
              ],
            ),
          ],
        ),
      ],
      look: ['Good iron. It is only as good as the wood that it is screwed to.'],
      items: { timber: [brace] },
    },
    {
      id: 'key-wall',
      name: '{keyStone?empty=Crack in the plaster|*=Wall}',
      use: [
        when(
          is('keyStone', 'empty'),
          [
            'A crack in the plaster, about the size of one stone. I have looked at it every evening for eleven years, since this afternoon.',
          ],
          [
            when(
              all('ran', '!cabinetOpen'),
              [
                vary(
                  'key-wall',
                  'It is in there, a hand\u2019s depth behind the plaster. But this wall holds the door frame. I would be digging the door out for them.',
                  'Not from this side, and not tonight. There was a time when this wall was only half a wall.',
                ),
              ],
              ['Plaster, over the last wall the builders put up. It has always sounded a little hollow.'],
            ),
          ],
        ),
      ],
    },
    {
      id: 'side-window',
      name: 'Small window',
      use: [
        when(
          is('braced', 3),
          [
            vary(
              'window-after',
              'Bars, and one pane gone. The glass is on the floor, on my side.',
              'I hold a candle up to it. One light looks back. That is how many there should be.',
            ),
          ],
          [
            when(
              inHand,
              ['The candles have sunk almost to nothing. The two lights in the glass have not.'],
              [
                vary(
                  'window',
                  'My two candles, looking back at me out of the dark glass.',
                  'Two small lights. They sit rather close together for candles. It is old glass, and does that.',
                ),
              ],
            ),
          ],
        ),
      ],
    },
    {
      id: 'first-prop',
      name: 'First prop',
      if: is('braced', 1),
      use: [
        ...change({ braced: 2 }),
        ...heard('prop', 'Iron bites on stone', { wait: 1000, shake: 250 }),
        'The first one goes in. Head to the board, iron foot to the stone. It bites.',
      ],
      look: ['Shod with iron at both ends. One end wants the board, and the other wants the stone.'],
    },
    {
      id: 'second-prop',
      name: 'Second prop',
      if: is('braced', 2),
      use: lastProp,
      look: ['The second prop. The door has stopped moving. I do not like that it has stopped.'],
    },
  ],
  onEnter: [{ hide: 'cue-black' }, when('!bent', bend)],
});

const cabinet = place({
  time: 'now',
  view: 'cabinet',
  name: 'The cabinet',
  description: 'A tall oak cabinet built into the wall, with one small keyhole, between the blind and the garden door',
  spots: [
    {
      id: 'cabinet-door',
      name: 'Cabinet door',
      if: '!cabinetOpen',
      use: [
        ...heard('locked', 'A lock that does not turn', { wait: 400 }),
        when(
          'cabinetMet',
          [
            vary(
              'cabinet',
              'I ordered it so that nobody could force it. I was pleased about that at the time.',
              'Locked. Whatever they left in there, it is heavy. The floor has sunk a little under it.',
            ),
          ],
          [
            { set: 'cabinetMet' },
            'Locked, as it has been since the day the builders left. They gave me the cabinet and no key, and by the time I wrote to them there was no firm to write to. I have never seen the inside.',
          ],
        ),
      ],
      look: ['Inch oak, and hinges on the inside. The keyhole is for a small key, and a good one.'],
      items: { key: [unlock] },
    },
    {
      id: 'planks',
      name: 'Boards and props',
      if: all('cabinetOpen', is('planks', 'inside')),
      use: [
        { sfx: 'take-planks', caption: 'Wood knocks on wood' },
        fadeIn('cue-second', 1300),
        { set: ['planks', 'carried'] },
        { gain: 'timber' },
        { hide: 'cue-second' },
        'Three boards and two props, shod with iron. I get my arms round them. Behind me the candles go down.',
      ],
      look: ['Three boards and two props. They were cut to hold up a wall, and they have held one.'],
    },
    {
      id: 'empty-cabinet',
      name: 'Empty cabinet',
      if: not(is('planks', 'inside')),
      use: [
        'Empty. On the back wall, in chalk, as fresh as if it were still noon: PROPS IN HERE WHEN DONE.',
      ],
    },
  ],
});

const clock = place({
  time: 'now',
  view: 'clock',
  name: 'The clock',
  description: 'A tall clock by candlelight, its case door open on the pendulum. Three marks on the dial besides the hours',
  spots: [
    {
      id: 'case-now',
      name: 'Pendulum',
      if: '!bent',
      use: ['Going, and I leave it so. It loses a minute a day. Always the same minute.'],
    },
    {
      id: 'hands-now',
      name: 'Hands',
      if: '!ran',
      use: [
        when(
          'bent',
          [
            'Stopped at ten past two, when the door moved. The hands are stiff. They will not be told. The weights are up, though. It only wants starting.',
          ],
          [
            'Ten past two. There are three marks on the dial that have nothing to do with hours. It was in the house before me, and I have never got an answer about them.',
          ],
        ),
      ],
      look: ['Black hands, and three small marks on the dial: a flame, a ring, and one stone on another.'],
    },
    {
      id: 'pendulum',
      name: 'Pendulum. It hangs still',
      if: stopped,
      use: [
        'I give it a push, as you would a child on a swing.',
        { play: ['swinging', 'swing'] },
        ...change({ running: true, stopped: false }),
        { goto: 'room-now' },
      ],
      look: ['It hangs straight down. The weights are wound right up to the top.'],
      after: null,
    },
    {
      id: 'pendulum-later',
      name: 'Pendulum',
      if: 'ran',
      use: [
        when(
          is('braced', 3),
          ['Ticking, a minute slow. I never thought that I should be glad of that minute.'],
          [
            'Going again. The hands move for me now. They stop at the marks as a boat stops at a landing.',
          ],
        ),
      ],
    },
    ...marks('now'),
  ],
  onEnter: [{ hide: 'cue-black' }],
});

export const now = [room, door, cabinet, clock];
