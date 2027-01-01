import type { HouseTurn } from '../state';
import { SHORE } from './state';

/** The seventh page. He reads too late, and the room begins to go. */
export function openSeventh(turn: HouseTurn): void {
  turn.cue('page-turns');
  for (const item of turn.state.items) turn.drop(item);
  turn.set({ ...SHORE, chapter: 7, mist: 'rising' });
  turn.go({ view: 'room', variant: 'now' });
  turn.cue('page-opens');
  turn.tell('11 December. I sat up late over a book, and slept, and woke with a start.');
  turn.say(
    'There is something the matter with the room. It has gone soft at the edges.',
    'It is mist. It has come in without opening anything. It is white, and not cold, and it has a light of its own, like milk in a dark larder.',
  );
  turn.cue('sea-heard');
  turn.tell('And behind the wall something breathes. In, and out.');
  turn.say(
    'I know by now how it sounds when something breathes at that door. This is not it. It is larger than that, and it is asleep.',
    'I should like to hear it better. There is only the room in the way.',
  );
}

/** The last thing has gone, and there is a shore. */
export function cameAshore(turn: HouseTurn): void {
  turn.set({ mist: 'shore' });
  turn.go({ view: 'sea' });
  turn.tell('And there is a shore.');
  turn.say(
    'Grey sand, as smooth as a sheet, to the left and to the right until one can not see any more of it. A sea that is asleep. And low over it a round light that is not the moon. I have seen the moon.',
  );
}

/** Three things are said to him, and he says them after her so as to have them. The leaf on which he wrote them is torn. */
export function sheTells(turn: HouseTurn): void {
  turn.cue('touch');
  turn.tell('There is a hand on my sleeve.');
  turn.say(
    { speaker: 'Close by', text: 'Now listen. You never did, so do it this once.' },
    'She tells me three things. I say each of them after her, so as to have it.',
    'I ask her to say the third one again. She does not. She says that I heard.',
  );
  turn.cue('strikes-five');
  turn.tell('Behind me the clock strikes five. It has the hour right, for once.');
  turn.say('I take hold of what is holding me. And it is foam.');
  turn.set({ her: 'gone' });
  turn.cue('mist-closes');
  turn.set({ mist: 'home' });
  turn.go({ view: 'room' });
  turn.tell('Five in the morning. The room is where it was, and so am I.');
  turn.say(
    'There is a blanket over my knees, and the blind is up by a hand. The fire has been made up. I did not hear anybody.',
    'I write it down at once. I am afraid of losing it.',
  );
  turn.cue('write');
  turn.cue('years-of-rain');
  turn.go({ view: 'leaves' });
  turn.say(
    { speaker: 'In the margin', text: 'And here the leaf is torn across.' },
    {
      speaker: 'In the margin',
      text: 'Six strips. They have lain under a stone for a long time, and the rain has been at them. He wrote down what she told him, and it is this leaf, and no other.',
    },
  );
}

/** The leaf is whole again, and he reads what it says. */
export function readsIt(turn: HouseTurn): void {
  const { must, trust, again } = turn.state.flags;
  turn.cue('leaf-laid-back');
  turn.go({ view: 'room' });
  turn.tell('I have read through what I wrote. I had not remembered that it was so plain.');
  turn.say(
    must === 'go'
      ? 'I must go from here, before the year is out. It says so. I have looked at the calendar, and it is the 11th.'
      : must === 'stay'
        ? 'I must stay where I am. It is what I should have answered myself, and I was glad to find that she had said it.'
        : 'I must do something, before the year is out. The word is not there. There is a brown flower in the paper where it was, and I have been looking at it all morning.',
    trust === 'hester'
      ? 'I had better trust Hester. She was putting down the porridge at the time, and asked me what I was looking at.'
      : trust === 'hand'
        ? 'I had better trust the hand in the margin. I did not know that she had read my margins. I have turned back a few pages since, and looked at it. It is a good plain hand.'
        : 'I had better trust somebody. I have made a list of everybody that I know. It was not a long one, and it did not help.',
    again === 'yes'
      ? 'And I shall see her again. I have read that word more often than is good for the paper.'
      : again === 'no'
        ? 'And I shall not see her again. I knew that. I have known it for forty years. It is another thing to have it in writing.'
        : 'And whether I shall see her again I do not know. There is half a line there that the ink has run out of. I asked, and she answered, and I have lost it.',
  );
  if (must !== 'torn' || trust !== 'torn' || again !== 'torn')
    turn.say('The hand is not quite mine, here and there. I was in a hurry.');
  turn.set({ decemberWritten: true });
  turn.cue('journal');
}
