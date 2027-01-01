import type { Action } from '../../engine/core/types';
import type { HouseFlags, HouseTurn } from '../state';
import { HOUSEHOLD } from './state';

/** The sixth page. The diary is silent, and another book is open. */
export function openSixth(turn: HouseTurn): void {
  turn.cue('page-turns');
  for (const item of turn.state.items) turn.drop(item);
  turn.set({ ...HOUSEHOLD, chapter: 6, watch: 'first', nineteenthWritten: true });
  turn.go({ view: 'hers', variant: 'now' });
  turn.cue('page-opens');
  turn.tell(
    '21 November. Found him at six on the 19th, out on the grass, with the dog on his arm.',
    'I have put him in my own bed, because the kitchen chimney goes up behind it.',
  );
  turn.say(
    'This is Hester\u2019s book, and she keeps it. Eggs, candles, washing. I put things down as they are, and in the order in which they come.',
    'He has lain for two days and not known me. I have locked the door, and I have the key in my pocket, and I sit here and sew.',
  );
  turn.cue('knocks-below');
  turn.tell('Something knocked against something, downstairs. Not hard. I thought: That is the wind.');
}

/** The first time that he does anything at all. */
export function rise(turn: HouseTurn): void {
  if (turn.state.flags.risen) return;
  turn.set({ risen: true });
  turn.cue('bed-creaks');
  turn.tell('At ten past two he sat up. His eyes were open. He put his feet on the floor, and stood.');
  turn.say('I said his name. It went past him, or he went past it.');
}

/** She can only be in one place. When he has done the next thing she is back in her chair. */
export function afterwards(turn: HouseTurn, action: Action): void {
  const { hester, yard, watch } = turn.state.flags;
  if (watch !== 'first' || hester !== 'window' || action.type === 'hint') return;
  if (action.type === 'click' && action.hotspot === 'her-blind') return;
  turn.set({ hester: 'chair', yard: false });
  turn.cue('blind');
  if (yard) turn.tell('I drew the blind down, and went back and sat down by him.');
}

/** What the reader has wanted all along: that she goes down and looks. */
export function goBelow(turn: HouseTurn): void {
  turn.cue('fire-hisses');
  turn.drop('ewer');
  turn.set({ ewer: 'poured', hester: 'below', yard: false });
  turn.tell('He poured it on my fire. All of it, and quite carefully, so that none was spilt.');
  turn.say(
    'He has put out a fire once before, when he was four. That was temper. This was not. He stood and looked at it until it was quite black, and then he looked at me.',
  );
  turn.cue('her-door-locks');
  turn.tell('There was not a dry stick left up here. I took the basket, and locked him in, and went down.');
}

/** She comes up again, and knows something that he can not have known. */
export function comeUp(turn: HouseTurn): void {
  turn.cue('three-bolts-below');
  turn.set({ hester: 'chair', yard: false, ewer: 'stand' });
  turn.tell('The back door was standing open. It had been standing open for two nights.');
  turn.say(
    'I had gone out to him on the 19th, and I had both arms full when I came in, and I had never gone back to shut it.',
    'He could not have known that. He had his face in my shoulder.',
    'I shot all three bolts. Then I went up, and made the fire, and did not say anything for a while.',
  );
  turn.cue('candle-near');
  turn.tell('Then I took the candle, and held it close to his eyes.');
  turn.cue('it-looks');
  turn.tell('It looked at me. It was quite friendly. It was not he.');
  secondNight(turn);
}

function secondNight(turn: HouseTurn): void {
  turn.cue('her-page');
  turn.set({ watch: 'second', hester: 'door', yard: false, ewer: 'stand', backDoor: 'ajar', fat: 'study' });
  turn.go({ view: 'hers' });
  turn.cue('page-opens');
  turn.tell('28 November. I have my chair by the door now, and he may have the rest of the room.');
  turn.say(
    'I have hardly slept since the 21st. The carrier goes past the end of the lane at five in the morning. Last night I put my bag out on the step, and drew the bolts, so that it should make no noise.',
    'I was going to leave him. I write it down because it is true.',
    'At one o\u2019clock I sat down for a moment, with my coat over my knees, to rest my eyes. What comes now I did not see. I have put it together from what I found in the morning.',
  );
  turn.cue('argus-hoarse');
  turn.tell('Argus heard it first. He had no voice left, so he used what he had.');
}

/** All three bolts are home, and it woke her. */
export function wakeHer(turn: HouseTurn): void {
  turn.set({ backDoor: 'home', fat: 'used' });
  turn.drop('fat');
  turn.cue('bolt-greased');
  turn.tell('That is what woke me. Not the dog, and not the other thing. A bolt.');
  turn.cue('her-steps-down');
  turn.set({ hester: 'stairs' });
  turn.tell('I came down with a candle and the poker. He was at the back door, with his hand on the bolts.');
  turn.say(
    'Somebody who stands there with a hand on the bolts is letting something in, or he is keeping something out. From behind one can not see which.',
    'I said: Come away from that door.',
  );
}

/** The only thing that he could do that her brother never would. */
export function standAside(turn: HouseTurn): void {
  turn.cue('bare-feet');
  turn.set({ hester: 'backdoor' });
  turn.tell('He took his hand away. He went over to the hearth, and stood there with his back to me.');
  turn.say('He stood aside. My brother has never in his life stood aside for anybody.');
  turn.cue('feels-bolts');
  turn.tell('I felt along the bolts. All three were home, and the middle one was greased.');
  turn.cue('own-voice');
  turn.say({ speaker: 'Outside, at the door', text: 'Hester. It is cold. Let me in.' });
  turn.tell('That was my brother\u2019s voice. My brother was standing at the hearth, with his mouth shut.');
  turn.say(
    'So then I had them both before me, one on each side of a door. The one wanted it open. The other had shut it. And neither of them was he.',
    'I sat down on my bag, with my back to the door. After a time I heard the carrier go by.',
  );
  turn.cue('carrier');
  thirdNight(turn);
}

function thirdNight(turn: HouseTurn): void {
  turn.cue('her-page');
  turn.set({ watch: 'third', hester: 'table', asked: 0 });
  turn.go({ view: 'hers' });
  turn.cue('page-opens');
  turn.tell('2 December. The fever went down at noon. He does not know me yet, but he has asked for an egg.');
  turn.say(
    'I have thought about it for four days, over the washing. It can raise a blind, and pour out water, and shut a door. It can not speak. But I can.',
    'So I have laid a few things on the table tonight, and opened my book where anybody can see it. I am going to ask.',
  );
}

/** He lies down, and the page is hers to end. */
export function putToBed(turn: HouseTurn): void {
  turn.cue('bed-creaks');
  turn.tell('He lay down, and turned to the wall, and drew up his knees as he did when he was six.');
  turn.say(
    'On the 5th he woke, and it was he. He asked if he had been talking. I said no. I said that he had been no trouble.',
  );
  turn.set({ watch: 'over', sixthWritten: true });
  turn.cue('write');
  turn.cue('journal');
}

export const sick = ({ chapter, watch }: HouseFlags): boolean => chapter === 6 && watch !== 'over';
