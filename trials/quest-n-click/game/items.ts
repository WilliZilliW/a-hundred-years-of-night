import type { ItemDef, Rule } from '@quest-n-click/engine/content';
import { any, not, TIMES, VIEWS } from './kit';
import { rooms } from './rooms';

export const items: Record<string, ItemDef> = {
  journal: {
    name: 'my diary',
    icon: 'item/diary',
    look: 'My diary. There is writing in the margin, and it is not mine.',
  },
  key: {
    name: 'cabinet key',
    icon: 'item/key',
    look: 'A small steel key, bright, not a scratch on it. I have wanted this for eleven years, and it was a yard from my door.',
  },
  stop: {
    name: 'dressed stone',
    icon: 'item/stop',
    look: 'It weighs about what a dog weighs. NOT WANTED, it says, in chalk. I am beginning to want it.',
  },
  timber: {
    name: 'boards and props',
    icon: 'item/planks',
    look: 'Three boards, two props. The iron on the feet has never touched rust.',
  },
};

const inTime = Object.fromEntries(
  TIMES.map((time) => [time, any(...VIEWS.map((view) => ({ room: `${view}-${time}` })))]),
) as Record<(typeof TIMES)[number], ReturnType<typeof any>>;

const everything = [...new Set(rooms.flatMap((room) => Object.keys(room.hotspots ?? {})))];
const things = ['key', 'stop', 'timber'];

/** Replies that are the same everywhere. A room's own replies come first. */
export const itemRules: Rule[] = [
  // A hundred years on nothing that he carries exists any more.
  { id: 'items.later', verb: ['look', 'use'], a: things, if: inTime.later, do: [{ emit: 'empty-hands' }] },
  {
    id: 'items.later-on',
    verb: 'use',
    a: things,
    b: everything,
    if: inTime.later,
    do: [{ emit: 'empty-hands' }],
  },
  // And in the time of the builders the boards are still a part of the wall.
  ...[undefined, everything].map(
    (b, i): Rule => ({
      id: `items.timber-before-${i}`,
      verb: b ? 'use' : ['look', 'use'],
      a: 'timber',
      ...(b ? { b } : {}),
      if: inTime.before,
      do: ['They are over there, holding up the wall. They can hardly be in my arms as well.'],
    }),
  ),
  ...things.map(
    (id): Rule => ({
      id: `items.look-${id}`,
      verb: ['look', 'use'],
      a: id,
      if: not(inTime.later),
      do: [items[id]?.look as string, { if: inTime.now, then: [{ emit: 'glanced' }] }],
    }),
  ),
  ...Object.entries({
    key: 'It is a cabinet key. It is made for one lock in this house, and that is not here.',
    stop: 'It would only lie there. A stone like this has to be let into a floor.',
    timber: 'No. These are for the garden door, and I have carried them far enough.',
  }).map(
    ([id, line]): Rule => ({
      id: `items.anywhere-${id}`,
      verb: 'use',
      a: id,
      b: everything,
      do: [line, { if: inTime.now, then: [{ emit: 'used' }] }],
    }),
  ),
  { id: 'items.journal', verb: 'use', a: 'journal', do: [{ emit: 'diary' }] },
  {
    id: 'items.journal-anywhere',
    verb: 'use',
    a: 'journal',
    b: everything,
    do: ['I write in it. That is all that it is good for.'],
  },
];
