import { apart } from '../../engine/core/apart';
import type { Reply } from '../../engine/core/types';
import type { HouseTurn } from '../state';
import { GONE } from './sight';
import { ELEVEN, RUN, type RunFlags, SLEEPS } from './state';

const ITEMS = ['scissors', 'bell-wire', 'dog-ring', 'weight'];

/** The eighth page. He has made up his mind to see who it is that puts the clock forward. */
export function openEighth(turn: HouseTurn): void {
  turn.cue('page-turns');
  for (const item of turn.state.items) turn.drop(item);
  turn.set({ ...RUN, ...ELEVEN, chapter: 8 });
  turn.go({ view: 'room', variant: 'now' });
  turn.cue('page-opens');
  const { must } = turn.state.flags;
  turn.tell('16 December. Eleven at night. I have sat down where I can see the clock.');
  turn.say(
    'It has gained forty minutes since October, and nobody has touched it. I mean to sit here until I have seen who does.',
    must === 'go'
      ? 'I have been told to go from here before the year is out. There are fifteen days left of it. I have not told Hester yet. I wanted to choose a good moment.'
      : must === 'stay'
        ? 'I have been told to stay where I am. I have seldom had a piece of advice that was so easy to follow.'
        : 'I have been told that I must do something before the year is out, and not what. I have decided to begin with the clock.',
  );
  turn.cue('whirr');
  turn.tell('High up over the house a wheel is let go. It whirrs, and then it screams, a long way off.');
  turn.say(
    'The floor has given a jerk. Argus has not woken.',
    'And the clock has begun to buzz, like a gnat in a bottle. I have got up, to see what is the matter with it.',
  );
}

/**
 * He has done something, and it has cost him a year. Comes after what he has done has been told. Looking is free, and
 * so is whatever comes to nothing.
 */
export function aYear(turn: HouseTurn, to?: 'runkitchen'): void {
  const years = turn.state.flags.years + 1;
  if (years >= SLEEPS) {
    fallAsleep(turn);
    return;
  }
  turn.cue(years === 1 ? 'it-begins' : 'year-goes');
  const below = (to ?? turn.state.view) === 'runkitchen';
  // He is touched before he falls.
  if (years === GONE && !below)
    turn.vary('calls-argus', [
      apart('I call Argus. He does not come. I go to him, and touch him with one finger.'),
      apart('I do not touch him this time. I only look at him, and say his name.'),
    ]);
  turn.set({ years });
  // The picture comes out of the dark when the place changes, so the year comes first.
  if (to) turn.go({ view: to });
  else if (years === 1 && !below) turn.go({ view: 'run' });
  EVENTS[years]?.(turn, below);
}

type Event = (turn: HouseTurn, below: boolean) => void;

/** What each of the years brings, and what it brings when he has seen it before. */
const EVENTS: Record<number, Event> = {
  1: (turn, below) => {
    if (below)
      turn.vary('year-1-below', [
        [
          apart('Halfway down it gets dark. Before my foot has found the next step, it is morning.'),
          'It is a grey morning, and it goes out as well. When I am at the bottom of the stairs it is the third one.',
        ],
        apart('Halfway down it gets dark, and light, and dark. I do not stop for it this time.'),
      ]);
    else
      turn.vary('year-1', [
        [
          apart('The candles go out, both at once. And then it is morning.'),
          'The sun comes up as one lifts a lamp, and is carried over the house, and is set down on the other side. Then it is night, and then it comes up again.',
          'I have counted four days. I have not had time to be afraid of the first one yet.',
        ],
        [
          apart('The candles go out, both at once. And then it is morning.'),
          'I know that morning. It is the 17th, and it does not last.',
        ],
      ]);
    turn.cue('shoulder');
    turn.vary('year-1-shoulder', [
      [
        apart('Something takes me by the shoulder, and has gone again before I have turned round.'),
        'It was light, and warm, and in a great hurry. There was a gnat at my ear at the same time, and it sounded anxious.',
      ],
      apart('Something takes me by the shoulder, and has gone again. I say that I am coming.'),
    ]);
  },
  2: (turn) =>
    turn.vary('year-2', [
      [
        apart('There was snow on the bars, and then leaves, and now it is snow again.'),
        'I have only put out my hand, and it has taken a year.',
        'I try it. I stand still, and look about me. The sun goes over, and comes again, and no harm is done. It is when I have done something that a year has gone.',
        'I had better think first, then, and look as long as I like. It is a thing that I have often been told.',
      ],
      apart('Snow, and leaves, and snow. I have done two things. I might have done them in a minute.'),
    ]),
  3: (turn) =>
    turn.vary('year-3', [
      [
        apart('Nobody has dusted here. It lies on everything, as thick as a cloth.'),
        'I call Hester. I call quite loudly. Nobody is annoyed.',
        'By the watch in my pocket it is four minutes past eleven. It goes, and it is bright, and it has no opinion about the rest.',
      ],
      [
        apart('The dust comes, as thick as a cloth.'),
        'My watch says four minutes past eleven. Whatever I have about me keeps the time that I keep.',
      ],
    ]),
  4: (turn, below) => {
    if (below) {
      turn.vary('year-4-below', [
        apart('The cups on the dresser have gone grey. The swallows have been in, and have moved out again.'),
      ]);
      return;
    }
    turn.cue('dog-falls');
    turn.vary('year-4', [
      [
        'He falls in. He does it quite quietly, as a log does in the morning, when one opens the door of the stove.',
        'He was asleep. I was in the room with him the whole time, and I did not see it.',
      ],
      'He falls in all the same.',
    ]);
  },
  5: (turn, below) => {
    turn.cue(below ? 'chains-break-far' : 'chains-break');
    if (below)
      turn.vary('year-5-below', [
        [
          apart('From the study comes iron, and then brass on wood, and then a long slide of plaster.'),
          'That was the clock. Something in it has let go.',
        ],
        apart('From the study comes iron, and brass, and plaster. That is the chains.'),
      ]);
    else
      turn.vary('year-5', [
        [
          apart(
            'In the clock both the chains break. They were nothing but rust. The weights go to the bottom.',
          ),
          apart(
            'It shakes the wall. Beside the old door the plaster comes down, from the ceiling to the floor.',
          ),
        ],
        apart('The chains break, and the weights go to the bottom, and the plaster comes off the wall.'),
      ]);
    turn.vary('year-5-runs', [
      [
        'And now it really runs. I had thought that it did so before. Something has held it back until now, with all its might, and that is lying on the floor of the case.',
        'There are no days any more. It flickers, like a lamp with water in the oil.',
      ],
      'Now nothing holds it. I had better see to that.',
    ]);
  },
  6: (turn, below) => {
    turn.cue('passage-falls');
    if (below) {
      turn.go({ view: 'run' });
      turn.vary('year-6-below', [
        [
          apart('The passage is coming down. I run through it with my arms over my head.'),
          'The last of it has shut behind me. I had meant to go back for something, and now I do not remember for what.',
        ],
        apart('The passage comes down behind my heels. I had left it rather late.'),
      ]);
    } else
      turn.vary('year-6', [apart('Behind the old door the passage comes down. Nobody will use it again.')]);
    turn.vary('year-6-river', [
      [
        apart(
          'The flicker has died out. There is one light, and over the house there hangs a river of fire.',
        ),
        'It swings, to the south, and back. I have worked it out. It is the sun. One can not see the gaps any more.',
        'My watch says six minutes past eleven.',
      ],
      apart('The flicker dies out, and the river of fire hangs over the house.'),
    ]);
  },
  7: (turn) => {
    turn.cue('shelf-falls');
    turn.vary('year-7', [
      [
        apart('The bookshelf lets go. Four hundred volumes come down as one, and go up as dust.'),
        'I had meant to read a good many of them.',
        'The table has gone down on its knees to look. My chair must have gone before that. I did not see it. I was looking the other way, and I have gone on looking the other way.',
      ],
      apart('The bookshelf lets go, and the table kneels down. I have moved out of the way in good time.'),
    ]);
  },
  8: (turn) =>
    turn.vary('year-8', [
      [
        apart('I put one finger to a bar in the window, and the finger goes through it.'),
        turn.has('scissors')
          ? 'They only stand there from habit. I do not think that there is any iron left on the whole earth, but Hester\u2019s scissors. I hold them tight.'
          : 'They only stand there from habit. So do the fender, and the locks, and the nails. I do not think that there is a sound piece of iron left on the earth.',
      ],
      apart(
        'The bars in the window are brown dust, and stand there from habit. That was the last of the iron.',
      ),
    ]),
  9: (turn) => {
    turn.cue('room-goes');
    turn.vary('year-9', [
      [
        apart('Now they go one after another, the table, and the doors, and the bars, and the glass.'),
        'They do it quietly. There is only the clock left, and what is made of stone.',
        'My diary lies in the middle of the floor, on top of everything, and it is open. I do not know who has put it there.',
      ],
      apart('Table, and doors, and bars, and glass. The clock stays. It has always had its own way.'),
    ]);
  },
  10: (turn) =>
    turn.vary('year-10', [
      [
        apart(
          'Outside it is white, and then it is not, and then it is white. Somebody is shaking out a sheet.',
        ),
        'That is snow. A winter is over before I have said the word.',
      ],
      apart('Outside somebody is shaking out a white sheet. Those are the winters.'),
    ]),
  11: (turn) => {
    turn.cue('mortar-runs');
    turn.vary('year-11', [
      [
        apart('The mortar runs out of the wall in the corner. It goes on for about ten thousand years.'),
        'I have sat down twice without noticing, and got up again. I am so tired.',
      ],
      apart('The mortar runs out of the wall. I am so tired.'),
    ]);
  },
  12: (turn) =>
    turn.vary('year-12', [
      [
        apart('The dust is up to my knees. It is soft, and it looks warm.'),
        'I can do one thing more, I think. Then I must sit down for a moment.',
      ],
      apart('The dust is up to my knees. One thing more, and then I shall fall asleep.'),
    ]),
};

/** He sleeps, and it was all for nothing, and nothing is lost. He has seen it now. */
export function fallAsleep(turn: HouseTurn): void {
  turn.cue('falls-asleep');
  for (const item of ITEMS) turn.drop(item);
  const slept = Math.min(turn.state.flags.slept + 1, 3) as RunFlags['slept'];
  turn.set({ ...ELEVEN, slept });
  turn.go({ view: 'room' });
  turn.cue('wakes-at-eleven');
  turn.vary('wakes', [
    [
      apart('I wake in my chair. It is eleven at night.'),
      'The candles stand straight. Argus is asleep. Hester has gone up. My neck is stiff. So it was a dream, and I am just about to say so aloud.',
      apart('There is grey dust on my sleeve, as far up as the elbow.'),
      'It is fine, and very soft. I know what it is made of. Some of it is the table.',
    ],
    [
      apart('I wake in my chair. It is eleven at night, and there is dust on my sleeve.'),
      'Argus is asleep. I go over and make quite sure of that.',
    ],
    apart('Eleven at night. I do not brush my sleeve any more.'),
  ]);
  turn.cue('whirr-again');
  turn.vary('whirrs-again', [
    [
      apart('And high up over the house a wheel is let go.'),
      'It has not begun yet, then. I have got up already.',
      { speaker: 'In the margin', text: 'Once.' },
    ],
    [
      apart('And high up over the house a wheel is let go. It is only waiting for me.'),
      { speaker: 'In the margin', text: 'Twice.' },
    ],
    [
      apart('And high up over the house a wheel is let go.'),
      { speaker: 'In the margin', text: 'I have stopped counting. He need not know that.' },
    ],
    apart('And high up over the house a wheel is let go.'),
  ] satisfies Reply[]);
}

/** One weight hangs again, and the years have something that holds them. */
export function holds(turn: HouseTurn): void {
  turn.say(
    'I put the ring through the slit in the eye. It goes in with some trouble, and it will not come out again. Then I take away my hands.',
  );
  turn.cue('wheel-holds');
  for (const item of ITEMS) turn.drop(item);
  turn.set({ hung: 'weight', run: 'held' });
  turn.go({ view: 'run' });
  turn.cue('stands-still');
  turn.tell(
    'The wheel takes hold. One tick, as slow as a step on the stairs. And then everything stands still.',
  );
  turn.say(
    'I have stopped it. I did that with a bell wire, and a dog\u2019s ring.',
    'I had only not thought about where.',
  );
}

/** A dog that is alive lifts his chin for him. Later there is only the ring. */
export const dogIsDust = ({ years }: Pick<RunFlags, 'years'>): boolean => years >= GONE;
