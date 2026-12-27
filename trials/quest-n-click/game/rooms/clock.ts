import type { Cmd } from '@quest-n-click/engine/content';
import { all, any, change, heard, is, type Spot, type Time, throughTheDark, under, when } from '../kit';

/** The clock is the same in every time, and so are its three marks. */

const MARKS: Record<Time, { name: string; look: string }> = {
  before: {
    name: 'Mark: a stone laid on a stone{sawBefore?true= (the builders)|*=}',
    look: 'A small stone, cut as if it had been laid on another. A builder would know it.',
  },
  now: {
    name: 'Mark: a flame (tonight)',
    look: 'A flame, cut where the twelve ought to be.',
  },
  later: {
    name: 'Mark: an empty ring (a hundred years on)',
    look: 'A ring, with nothing in it at all.',
  },
};

const HALF_DONE = any(is('braced', 1), is('braced', 2));

const whirr = (to: Time): Cmd[] =>
  to === 'before'
    ? [{ sfx: 'clock-back', caption: 'The clock whirrs backwards' }]
    : [{ sfx: 'clock-forward', caption: to === 'now' ? 'The clock whirrs' : 'The clock whirrs forwards' }];

const dark = (to: Time) => throughTheDark(`room-${to}`, 500, 550);

function goBefore(): Cmd[] {
  return [
    when(
      'sawBefore',
      [...dark('before'), { emit: 'arrive-before' }],
      [
        ...change({ sawBefore: true, 'page.marks': 'three' }),
        ...dark('before'),
        'Daylight. Lime, and sawn wood, and rooks somewhere.',
        'This is the summer the builders were in. The garden door has not been hung yet. They have gone out to their dinner, and I have the room to myself.',
      ],
    ),
  ];
}

function goLater(): Cmd[] {
  return [
    ...dark('later'),
    when(is('braced', 3), [{ emit: 'arrive-held' }], [{ emit: 'arrive-later' }]),
  ];
}

/** Coming back from the builders for the first time is what bends the door further and brings the steps. */
function comeBack(from: Time): Cmd[] {
  const found = any(is('keyStone', 'empty'), is('stop', 'set'));
  const creak = heard('creak', 'Wood creaks, and gives', { wait: 1500 });
  return [
    when(under('blind', 3), [{ inc: 'blind' }]),
    ...(from === 'before'
      ? [when(all('!returned', is('alarm', 'none')), [{ set: ['alarm', 'due'] }]), { set: 'returned' }]
      : []),
    when(
      all('returned', under('pressure', 3), found),
      [
        { set: ['pressure', 3] },
        ...dark('now'),
        'Tonight, and no later than when I left it.',
        ...creak,
        'There is a gap down the edge of the garden door. Cold air comes through it, and stops, and comes again.',
      ],
      [
        when(
          all('returned', under('pressure', 2)),
          [
            { set: ['pressure', 2] },
            ...dark('now'),
            'Tonight. By my watch I have been gone for no time at all.',
            ...creak,
            'The top bolt has bent since I last looked.',
          ],
          [
            ...dark('now'),
            when(
              'sawBefore',
              [{ emit: 'arrive-now' }],
              [
                'Tonight. The same candles, the same door, leaning. By my watch I have been gone for no time at all.',
              ],
            ),
          ],
        ),
      ],
    ),
    { emit: 'arrived' },
  ];
}

function turnTo(to: Time, from: Time): Cmd[] {
  if (to === from) return ['The hand is on that mark already.'];
  const go = to === 'now' ? comeBack(from) : to === 'before' ? goBefore() : goLater();
  return [
    when(
      HALF_DONE,
      [
        'Not with the door half done. There is a board across it, and nothing behind the board.',
        ...(from === 'now' ? [{ emit: 'acted' }] : []),
      ],
      [...whirr(to), ...go],
    ),
  ];
}

export const marks = (from: Time): Spot[] =>
  (['before', 'now', 'later'] as const).map((to) => ({
    id: `mark-${to}`,
    name: MARKS[to].name,
    if: 'ran',
    use: turnTo(to, from),
    look: [MARKS[to].look],
    // The house only stirs if he is still in it, and leaves him alone while he arrives.
    after: to === 'now' ? 'arrived' : null,
  }));
