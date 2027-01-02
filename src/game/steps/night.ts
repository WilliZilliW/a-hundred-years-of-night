import type { HouseTurn } from '../state';
import { STEPS, tied } from './state';

/** The tenth page. It begins with a list of tools, and he is still writing it. */
export function openTenth(turn: HouseTurn): void {
  turn.cue('page-turns');
  for (const item of turn.state.items) turn.drop(item);
  turn.set({ ...STEPS, chapter: 10, steps: 'evening', seventeenthWritten: true });
  turn.go({ view: 'room', variant: 'now' });
  turn.cue('page-opens');
  turn.tell(
    'The night before the 20th. I go through the list of what the carrier is to bring me. Hammer. Nails.',
  );
  turn.cue('pads');
  turn.tell('Pad. Pad. Pad. Something is walking on the path outside. It is in no hurry.');
  turn.say(
    'Three nights now. It comes round the house from the left, and stops, and goes on. I have given up going to look. I write down the time.',
    'Argus would have growled. There is a little heap of grey dust on the hearthrug, and nobody growls.',
  );
}

/** He has listened at the door for long enough. */
export function latch(turn: HouseTurn): void {
  turn.cue('latch');
  if (turn.state.flags.latchLifted) {
    turn.vary('latch-again', [
      'The latch goes up, and comes down. It does not shake it. It only wants to know.',
      'The latch. I have stopped holding my breath for it.',
    ]);
    return;
  }
  turn.set({ latchLifted: true });
  turn.tell('The latch goes up. It stays up, for as long as one needs to listen. Then it drops.');
  turn.say(
    'Nothing leans on the door. The boards, the props, the three bolts, I go over all of it with the candle. Nobody can get in there, unless somebody lets him in.',
  );
}

/** He only wants to shut his eyes. What comes then is not a dream, and the one who reads can not help him. */
export function onlyForAMinute(turn: HouseTurn): void {
  if (!turn.state.flags.latchLifted) latch(turn);
  turn.say('I sit down. I only want to shut my eyes, and I shall hear it in any case.');
  turn.cue('eyes-shut');
  turn.go({ view: 'door' });
  turn.tell('I am standing at the garden door, in my stockings. I do not know how I have come here.');
  turn.cue('hand-wakes');
  turn.tell('My hand goes out. It is not I who send it.');
  turn.cue('hand-prop');
  turn.set({ undone: 1 });
  turn.tell(
    'It takes away the one prop, and stands it against the wall. It takes care that it makes no noise.',
  );
  turn.cue('hand-other-prop');
  turn.set({ undone: 2 });
  turn.tell(
    'And the other one beside it, quite straight. I pull at my own arm. It gives a little, and goes on.',
  );
  turn.cue('hand-boards');
  turn.set({ undone: 3 });
  turn.tell(
    'The boards are jammed in behind the bolts. It knows how. It is the hand that has put them there.',
  );
  turn.cue('hand-top');
  turn.set({ undone: 4 });
  turn.tell('The top bolt. I shout, and it does not come out of my mouth.');
  turn.cue('hand-foot');
  turn.set({ undone: 5 });
  turn.tell('The lower one. It does that with my foot.');
  turn.cue('hand-middle');
  turn.set({ undone: 6 });
  turn.tell(
    'The middle one goes hard. It goes, a little at a time. I pull the other way with all that I have.',
  );
  turn.cue('hand-held');
  turn.tell('Close behind the wood somebody breathes in.');
  turn.cue('faints');
  turn.set({ steps: 'standing' });
  turn.cue('wake');
  turn.tell('I am lying on the floor. It is past four. Nothing has come in.');
  turn.say(
    'Three parts of the middle bolt are out. There is a finger\u2019s breadth of it left in the stone, and that is all there has been between me and the garden for two hours.',
    'There is dust on my sleeves, and it is the dust from those boards. My hands are quite warm, as they are after work.',
    'There is dust on my knees as well. That is another kind, light grey, and as fine as flour. I have not been anywhere where there is dust like that. Not since I shut it.',
  );
}

/** The three bolts first, and then everything else. He does it himself this time, and it is just as easy. */
export function shutBolts(turn: HouseTurn): void {
  turn.cue('bolts-home-again');
  turn.set({ undone: 3 });
  turn.say(
    'The middle one first, and with both hands. Then the top one. Then I go down on my knees to the lower one, because I do not care to use my foot.',
  );
}

export function putBack(turn: HouseTurn): void {
  turn.cue('boards');
  turn.set({ undone: 2 });
  turn.cue('prop');
  turn.cue('prop');
  turn.set({ undone: 0 });
  turn.say(
    'The boards, the one prop and the other one. They lie ready to hand, in the order in which one wants them. I have hardly to look.',
    'That is what I do not like. What I can put up, I can take down. It is the same hands.',
  );
  turn.cue('grows-light');
  turn.set({ steps: 'day' });
  turn.go({ view: 'grey' });
  turn.cue('day-comes');
  turn.tell('The 20th of December. It is as light as it is going to be.');
  turn.say(
    'I have slept for an hour, with my back against that door. The carrier has been, and has brought what I had on my list. He comes back at two, on his way home.',
    'It will be dark at four. It will want my hands again. I have until then to think of something that I can not undo.',
  );
}

/** He sits down in his chair, and then it is night. If anything has been forgotten, that is what it finds. */
export function sitDown(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (flags.line === 'chair') {
    turn.say(
      'I put my hands through the loops, to try. They close, and they hold, and they will hold in the morning as well. And who is to undo me then?',
      'I get out again, while I still can with my teeth. The other end of the line lies on the floor. Somebody ought to have hold of it who is in no hurry.',
    );
    return;
  }
  if (!tied(flags)) {
    handsAreFree(turn);
    return;
  }
  turn.say(
    'I put my hands through the loops, the left one and then the right one, and pull. They close. It is an odd feeling. It is very nearly a comfort.',
  );
  if (!flags.chairNails) chairWalks(turn);
  else if (flags.herWay === 'none') sheComes(turn);
  else theNight(turn);
}

function handsAreFree(turn: HouseTurn): void {
  turn.say('I sit down in my chair, and take hold of the arms of it, and make up my mind to stay awake.');
  turn.cue('eyes-shut');
  if (turn.state.flags.boltNails) {
    turn.set({ steps: 'bound' });
    turn.go({ view: 'backdoor' });
    turn.tell('It has looked at the nails, and it has not troubled with them. There is another door.');
    turn.cue('hand-back-door');
    turn.tell('Three bolts, and I know them in the dark. The middle one used to stick. It runs like but');
    breaksOff(turn, 'sawDown', 'It did not even try the nails.');
    return;
  }
  turn.set({ steps: 'bound' });
  turn.go({ view: 'door' });
  turn.tell('It has done this before, and is quicker at it.');
  turn.cue('hand-again');
  turn.tell('I hear the middle bolt come out of the stone. It has a small bright sound, like a co');
  breaksOff(turn, 'sawHands', 'It stood them side by side again.');
}

function chairWalks(turn: HouseTurn): void {
  turn.cue('eyes-shut');
  turn.set({ steps: 'bound' });
  turn.go({ view: 'bound' });
  turn.cue('hand-starts');
  turn.tell('My hand starts out for the door, and the line holds it. So it takes hold of the chair instead.');
  turn.cue('chair-walks');
  turn.tell('It rocks it. One leg, and then another. We go over the floor like that, the chair and I.');
  turn.cue('knot-slips');
  turn.tell('And the line to the clock is only so long. It draws tight. The knot does what it is ma');
  breaksOff(turn, 'sawChair', 'We went for a walk, the chair and I.');
}

function sheComes(turn: HouseTurn): void {
  turn.cue('eyes-shut');
  turn.set({ steps: 'bound' });
  turn.go({ view: 'bound' });
  turn.cue('hand-starts');
  turn.tell('The line holds, and the chair. It lets my hands lie. It is thinking.');
  turn.cue('calls-her');
  turn.tell(
    '\u201cHester,\u201d I say. \u201cI am quite well again. Come and undo me.\u201d I have not said it.',
  );
  turn.cue('she-hears');
  turn.tell('She comes. She has never yet heard me call, and not come. And I say please, which I never d');
  breaksOff(turn, 'sawCall', 'I said please.');
}

/** The page breaks off there, as it has before. It is still the 20th, and nothing that he has done is lost. */
function breaksOff(
  turn: HouseTurn,
  seen: 'sawHands' | 'sawDown' | 'sawChair' | 'sawCall',
  line: string,
): void {
  turn.cue('blackout');
  turn.set({ [seen]: true, steps: 'day' });
  turn.go({ view: 'grey' });
  turn.cue('wake');
  turn.tell(
    'I am sitting at my table. It is a quarter past one in the afternoon, and the cart has not come back yet.',
    'Half a page of my diary is crossed out. I can read the last line of it.',
  );
  turn.say(`\u201c${line}\u201d`, AFTERWARDS[seen]);
}

const AFTERWARDS = {
  sawHands:
    'I look at the two props, and at the boards, and at my hands. It does not matter how well I shut that door. I shall be on the inside of it.',
  sawDown:
    'I can nail up every door in this house. I can also pull out nails. It is not the doors that want tying.',
  sawChair:
    'It is oak, and it weighs as much as I do. But it only stands on the floor. Nothing has ever told it to stay there.',
  sawCall:
    'It has me by the hands, and it has my voice. The hands I have thought of. She must not hear me, whatever I say, and however nicely I say it.',
} as const;

/** Everything has been thought of. There is nothing more for him to do, and it is a long night. */
function theNight(turn: HouseTurn): void {
  const { herWay } = turn.state.flags;
  if (herWay === 'cart') {
    turn.cue('cart-goes');
    turn.tell(
      'At two the cart stops at the gate. Somebody shuts the back door from outside. Then it goes on.',
    );
  } else {
    turn.cue('her-door');
    turn.tell('Upstairs a door is shut, and a key is turned. I call her, to try. She does not answer.');
  }
  turn.cue('eyes-shut');
  turn.set({ steps: 'bound' });
  turn.go({ view: 'bound' });
  turn.tell(
    'It is dark. I can hear the clock, and every tooth of the wheel. I have never listened to it so well.',
  );
  turn.cue('pads');
  turn.tell('Pad. Pad. Pad. Then the latch.');
  turn.cue('hand-starts');
  turn.tell('My hand starts out for the props. It gets as far as the line lets it. That is not a foot.');
  turn.cue('hand-pulls');
  turn.tell('It pulls, and the loop draws tighter. It rocks the chair, and the chair stands.');
  turn.cue('calls-her');
  turn.tell('So it takes my voice. \u201cHester. I have fallen, and I can not get up. Please.\u201d');
  turn.cue('nobody-comes');
  turn.tell(
    herWay === 'cart'
      ? 'It says it very well. It says it to an empty house.'
      : 'It says it very well. On the next floor somebody turns over a page, and reads on.',
  );
  turn.cue('hours-pass');
  turn.go({ view: 'arm' });
  turn.tell(
    'Then it is quiet, for hours. And then one finger begins to write, in the dust on the arm of the chair.',
  );
  turn.cue('finger-writes');
  turn.set({ letters: true });
  turn.say('I HAVE A KEY');
  turn.cue('pads-away');
  turn.tell('Outside the latch drops. It goes along the wall, and round the corner, and does not come back.');
  turn.say('It has stopped asking for this door.');
  turn.cue('grows-light');
  turn.set({ steps: 'after' });
  turn.go({ view: 'grey' });
  turn.cue('day-comes');
  turn.cue('knot-opens');
  turn.tell('A little before seven the weight has come down as far as it should, and the knot opens.');
  turn.say(
    'It makes a small sound, like a cup that somebody puts down. I sit there for a while with my hands in my lap. They are mine.',
  );
}
