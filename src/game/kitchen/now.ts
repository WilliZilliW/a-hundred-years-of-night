import type { HotspotDef } from '../../engine/core/types';
import { comeDownThird, hesterThird } from '../cellar/above';
import { type HouseFlags, type HouseTurn, inChapter, presence, type State, since } from '../state';
import { hesterFourth } from '../upstairs/evening';
import { areaOf } from './layout';
import { heardVoice, leaded, wished } from './state';

type Spot = HotspotDef<HouseFlags>;

const now = (spot: Omit<Spot, 'variants'>): Spot => ({ ...spot, variants: ['now'] });
const out = (s: State) => s.flags.hesterOut;
const within = (s: State) => !s.flags.hesterOut;
const second = inChapter(2);
const third = since(3);
const fourth = since(4);

/** He comes down to the kitchen from the study, tonight. */
export function comeDown(turn: HouseTurn): void {
  if (third(turn.state)) {
    comeDownThird(turn);
    return;
  }
  turn.go({ view: 'kitchen' });
  const { flags } = turn.state;
  if (!flags.kitchenMet) {
    turn.set({ kitchenMet: true });
    turn.cue('buttery-closes');
    turn.tell(
      'The buttery door shuts as I come down. Softly, as one shuts a door on somebody asleep.',
      'The back door is hanging on one bolt. The other two are drawn.',
    );
    return;
  }
  if (flags.hesterOut) return;
  if (flags.wentAway && flags.breath === 'none') {
    turn.set({ breath: 'heard' });
    turn.cue('breathing');
    turn.tell('Breathing. It comes from the keyhole of the back door. The candles burn straight up.');
    return;
  }
  if (flags.breath === 'mine' && (leaded(flags) || wished(flags))) {
    turn.set({ breath: 'again' });
    turn.cue('breathing');
    turn.tell('That breathing again, at the back door. I know that trick by now.');
    return;
  }
  if (!leaded(flags)) {
    turn.cue('bar-turns');
    turn.vary('bar-turns', [
      'Iron turns in stone, behind the buttery door. It stops. Somebody has taken a better hold.',
      'Iron, in stone. A half turn, and a half turn back.',
    ]);
  }
}

/** What happens when he steps back from the back door. */
export function leaveKeyhole(turn: HouseTurn): void {
  if (turn.state.flags.breath !== 'theirs') return;
  turn.set({ breath: 'gone' });
  turn.cue('breath-stops');
  turn.tell('When I step back it stops. Then the candles come up.');
}

export const nowSpots: Spot[] = [
  now({
    id: 'steps-up',
    view: 'kitchen',
    area: areaOf('kitchen', 'steps'),
    label: 'Steps up to the study',
    kind: 'go',
    click: goUp,
  }),
  now({
    id: 'cellar-door',
    view: 'kitchen',
    when: second,
    area: areaOf('kitchen', 'cellarDoor'),
    label: 'Cellar door',
    kind: 'act',
    click: (turn) => {
      turn.cue('locked');
      if (out(turn.state))
        turn.say(
          'Locked. \u201cIs it locked?\u201d says Hester, without turning round. \u201cIt is locked.\u201d \u201cTry it again.\u201d',
        );
      else
        turn.vary('cellar-door', [
          'Locked. The key is in my waistcoat pocket, and it stays there.',
          'Locked. I try it once more than I need to. Something drips behind it, and takes its time.',
        ]);
    },
  }),
  now({
    id: 'buttery-door',
    view: 'kitchen',
    area: areaOf('kitchen', 'butteryDoor'),
    label: (s) =>
      s.flags.barred
        ? 'The buttery door, barred'
        : out(s)
          ? 'The buttery door'
          : 'The buttery door. There is light under it',
    kind: 'go',
    click: (turn) => {
      if (!turn.state.flags.bolted) turn.say(notYet);
      else turn.go({ view: 'butterydoor' });
    },
  }),
  now({
    id: 'dog-far',
    view: 'kitchen',
    when: within,
    area: areaOf('kitchen', 'dog', 0),
    label: 'Argus',
    kind: 'look',
    click: dog,
  }),
  now({
    id: 'kitchen-hearth',
    view: 'kitchen',
    area: areaOf('kitchen', 'hearth'),
    label: 'Kitchen fire',
    kind: 'look',
    click: (turn) =>
      turn.vary('kitchen-hearth', [
        'A good fire. She has built it up as if we expected company.',
        'I had forgotten that a fire could be for cooking.',
      ]),
  }),
  now({
    id: 'her-chair',
    view: 'kitchen',
    when: within,
    area: areaOf('kitchen', 'herChair'),
    label: 'Her chair',
    kind: 'look',
    click: (turn) =>
      turn.vary('her-chair', [
        'Her chair, with its back to the room. Her book is on the seat, face down. She has been reading the same book since spring.',
        'It is a history of bridges. I gave it to her. I was looking for a present for somebody who liked bridges.',
      ]),
  }),
  now({
    id: 'hester',
    view: 'kitchen',
    when: out,
    area: areaOf('kitchen', 'herChair'),
    label: (s) => (s.flags.agreed ? 'Where her chair was' : 'Hester'),
    kind: 'act',
    click: (turn) => {
      const { flags } = turn.state;
      if (flags.agreed)
        turn.say(
          'Four marks in the stone, where her chair has stood for eleven years. I had not known that it could be moved.',
        );
      else if (fourth(turn.state)) hesterFourth(turn);
      else if (third(turn.state)) hesterThird(turn);
      else if (heardVoice(flags))
        turn.vary('hester-after', [
          {
            speaker: 'Hester',
            text: 'Go up and write it down. You will feel better, and I shall have some peace.',
          },
          'She has taken up her book. It is the right way round now. She has not turned the page since.',
        ]);
      else if (!flags.tea) turn.talk('tea');
      else
        turn.vary('hester', [
          { speaker: 'Hester', text: 'Drink it while it is hot.' },
          'She turns a page now and then, for my sake.',
        ]);
    },
  }),
  now({
    id: 'white-wall',
    view: 'kitchen',
    area: areaOf('kitchen', 'whiteWall'),
    label: 'White wall beside the hearth',
    kind: 'go',
    click: (turn) => turn.go({ view: 'whitewall' }),
    use: { pencil: tooLate },
  }),
  now({
    id: 'back-door',
    view: 'kitchen',
    when: (s) => !s.flags.agreed,
    area: areaOf('kitchen', 'backDoor'),
    label: (s) => (s.flags.bolted ? 'Back door' : 'Back door. Two bolts are drawn'),
    kind: 'go',
    click: (turn) => turn.go({ view: 'backdoor' }),
  }),
  now({
    id: 'dresser',
    view: 'kitchen',
    area: areaOf('kitchen', 'dresser'),
    label: 'Dresser',
    kind: 'look',
    click: (turn) =>
      turn.vary('dresser', [
        'Her plates, in their order. There is an order. I was told once that I had got it wrong, and I have not touched them since.',
        'One of them has a crack in it. She keeps that one at the top, where she can see it.',
      ]),
  }),
  now({
    id: 'kitchen-table',
    view: 'kitchen',
    area: areaOf('kitchen', 'table'),
    label: 'Kitchen table',
    kind: 'look',
    click: (turn) => {
      if (fourth(turn.state))
        turn.say('Two cups, upside down, so that the soot shall not get into them. The chimney is singing.');
      else if (third(turn.state)) turn.say('Two cups again. One evening is an accident. Two are a habit.');
      else if (out(turn.state)) turn.say('Two cups. One of them had to be washed first.');
      else
        turn.vary('kitchen-table', [
          'Laid for one. She eats when I have gone up again. It has been so for years, and I do not know which of us began it.',
          'One plate, one cup. The second chair is against the wall, with a basket on it.',
        ]);
    },
  }),
  now({
    id: 'cake',
    view: 'kitchen',
    area: areaOf('kitchen', 'cake', 8),
    label: 'Cake',
    kind: 'look',
    click: (turn) => {
      if (fourth(turn.state))
        turn.say('There is one slice left. Neither of us is going to be the one who takes it.');
      else if (third(turn.state))
        turn.say(
          'Yesterday\u2019s cake. She is keeping the rest of it, she says, until we know whether it is worth keeping.',
        );
      else if (turn.state.flags.dayKnown)
        turn.say('Her birthday cake. She has cut herself one slice of it, and eaten half.');
      else
        turn.vary('cake', [
          'A cake, no bigger than my hand, with one slice out of it. We do not have cake. I wonder what it is for.',
          'She has used the last of the sugar on it. She does not do that for nothing.',
        ]);
    },
  }),
  now({
    id: 'kitchen-candles',
    view: 'kitchen',
    area: areaOf('kitchen', 'candleA'),
    label: 'Candles',
    kind: 'look',
    click: (turn) => {
      if (fourth(turn.state)) {
        turn.vary('kitchen-candles-wind', [
          'They duck, and come up again. That is only the wind. I had not thought that I should ever say only.',
          'As long as they flicker there is nobody here but us.',
        ]);
        return;
      }
      turn.vary('kitchen-candles', [
        'Straight up, and not a flicker. Whatever is in the house tonight, it is not in this room.',
        'Tall and steady. I look at them oftener than I look at the doors.',
      ]);
    },
  }),

  // The back door
  now({
    id: 'studded-door',
    view: 'backdoor',
    area: areaOf('backdoor', 'backDoor', 0),
    label: 'Back door',
    kind: 'look',
    click: (turn) => {
      if (!turn.state.flags.bolted)
        turn.say(
          'One bolt, and the wind leaning on it. If it is the wind. I should shut the other two before I admire it.',
        );
      else
        turn.vary('studded-door', [
          'Oak, a hand thick, with a nail in every square inch of it. Whoever hung this one knew what a door was for.',
          'It does not lean. It does not so much as creak. I have nothing to say against this door.',
        ]);
    },
  }),
  now({
    id: 'house-bolts',
    view: 'backdoor',
    when: (s) => !s.flags.bolted,
    area: areaOf('backdoor', 'houseBolts', 0),
    label: 'Bolts',
    kind: 'act',
    click: (turn) => {
      turn.set({ bolted: true });
      turn.cue('bolts-home');
      turn.say(
        'I shoot them home, top and foot. The middle one has not been moved. It sticks, and you have to know how to lift it.',
        'She has never asked me how. Only the two of us live here, and I did not draw these.',
      );
    },
  }),
  now({
    id: 'keyhole',
    view: 'backdoor',
    when: (s) => s.flags.bolted,
    area: areaOf('backdoor', 'keyhole', 0),
    label: (s) => (breathing(s) ? 'Keyhole. Something is breathing in it' : 'Keyhole'),
    kind: 'act',
    click: keyhole,
  }),
  now({
    id: 'bag',
    view: 'backdoor',
    area: areaOf('backdoor', 'bag', 0),
    label: 'Travelling bag',
    kind: 'look',
    click: (turn) => {
      if (out(turn.state)) turn.say('It is still packed. Neither of us has said anything about it since.');
      else
        turn.vary('bag', [
          'My sister\u2019s bag, strapped, with the good umbrella through the straps. It was not here yesterday.',
          'I lift it. She has packed for longer than a night.',
        ]);
    },
  }),

  // The buttery door
  now({
    id: 'knock',
    view: 'butterydoor',
    when: within,
    area: areaOf('butterydoor', 'butteryDoor', 0),
    label: 'Knock',
    kind: 'act',
    click: knock,
  }),
  now({
    id: 'under-the-door',
    view: 'butterydoor',
    when: within,
    area: areaOf('butterydoor', 'doorLight', 20),
    label: 'Light under the door',
    kind: 'look',
    click: (turn) => {
      if (leaded(turn.state.flags))
        turn.say(
          'Her candle, on the floor. No shadows in it. She is sitting on something, and keeping her feet up out of the cold.',
        );
      else
        turn.vary('under-the-door', [
          'Her candle, on the floor, and two shadows in the light of it. Those are her shoes. She is standing on the tips of them.',
          'The shoes have not moved. She is holding on to something high up, with both arms.',
        ]);
    },
  }),
  now({
    id: 'dog',
    view: 'butterydoor',
    when: within,
    area: areaOf('butterydoor', 'dog', 0),
    label: 'Argus',
    kind: 'look',
    click: dog,
  }),
  now({
    id: 'bar-door',
    view: 'butterydoor',
    when: out,
    area: areaOf('butterydoor', 'butteryDoor', 0),
    label: (s) => (s.flags.barred ? 'The buttery door, barred' : 'The buttery door, and a bar beside it'),
    kind: 'act',
    click: (turn) => {
      const { flags } = turn.state;
      if (presence(turn.state)) turn.say('I do not touch it.');
      else if (heardVoice(flags))
        turn.vary('barred-after', [
          'Oak, and an oak bar across it, and three bars in the window behind it. It asked from in between.',
          'I put my ear to the wood. I take it away again before I have heard anything. I am getting better at this.',
        ]);
      else if (flags.barred) turn.say('The bar lies in its hooks as if it had been cut for them. It was.');
      else {
        turn.set({ barred: true });
        turn.cue('bar-drops');
        turn.say(
          'There are two iron hooks on this side, and a bar in the corner that fits them. I had always taken them for coat hooks.',
          'Somebody built this larder to be shut from the outside. I lay the bar across.',
        );
      }
    },
  }),

  // The wall
  now({
    id: 'whitewash',
    view: 'whitewall',
    area: areaOf('whitewall', 'writing', 0),
    label: (s) => (wished(s.flags) ? 'A window in the whitewash' : 'Whitewash'),
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (wished(flags))
        turn.vary('window-in-white', [
          'There is one place where she has never let the brush go. \u201c9 November. Many happy returns, Hester.\u201d It is in my hand, and it is eleven years old.',
          'She has gone round it every spring. The edges are as straight as a picture frame.',
        ]);
      else if (flags.dayKnown)
        turn.vary('white-known', [
          'It is all under there. Eleven lines, and eleven coats of whitewash. I cannot see one of them.',
          'I put my palm flat on it, about where the first one is.',
        ]);
      else
        turn.vary('whitewash', [
          'She whitewashes it herself every spring, this piece of wall and no other. I have never asked her why.',
          'I press my thumbnail into it. It goes in a good way before it meets the wall. There must be ten coats on it.',
        ]);
    },
    use: { pencil: tooLate },
  }),
  now({
    id: 'string-pencil',
    view: 'whitewall',
    area: areaOf('whitewall', 'stringPencil', 0),
    label: 'Pencil on a string',
    kind: 'look',
    click: (turn) => {
      const { flags } = turn.state;
      if (wished(flags))
        turn.say('Her pencil. It has been sharpened again. There is a year to write tonight.');
      else if (flags.dayKnown) tooLate(turn);
      else
        turn.vary('string-pencil', [
          'A pencil on a string, beside a wall with nothing written on it. I have walked past it for eleven years, and never wondered.',
          'It is worn down to a stub. Something has been written with it, somewhere.',
        ]);
    },
  }),
];

const notYet = 'First the back door. There is one bolt left on it, and it is the one that sticks.';

const breathing = ({ flags }: State): boolean =>
  !flags.hesterOut && (flags.breath === 'heard' || flags.breath === 'again' || flags.breath === 'theirs');

function dog(turn: HouseTurn): void {
  if (!turn.state.flags.bolted) turn.say('Argus has not gone to the back door. He has gone to hers.');
  else
    turn.vary('dog', [
      'Argus, flat against the buttery door, with his nose to the gap. He is not growling. His tail moves when she does.',
      'I say his name. One ear comes round to me. The rest of him stays with her.',
    ]);
}

function tooLate(turn: HouseTurn): void {
  if (wished(turn.state.flags)) turn.say('It has been said. I should only spoil it.');
  else if (turn.state.flags.dayKnown)
    turn.say('I could write it here now. She would find it in the morning, eleven years late.');
  else turn.say('A pencil, a white wall, and nothing to say. It would not be the first time.');
}

function keyhole(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (!breathing(turn.state)) {
    turn.vary('keyhole', [
      'I put my eye to it. It is as dark as the inside of a hat.',
      'Cold air, and the smell of wet leaves. Nothing else that I can put a name to.',
    ]);
    return;
  }
  if (flags.breath === 'heard') {
    turn.set({ breath: 'mine' });
    turn.cue('hold-breath');
    turn.say(
      'I hold my breath to hear it better. It stops. I let go, and it begins again.',
      'It is my own breath, in the keyhole. I have been frightened by a good many things this week. This is the first of them that was wearing my waistcoat.',
    );
    return;
  }
  if (flags.breath === 'again') {
    turn.set({ breath: 'theirs' });
    turn.cue('breath-goes-on');
    turn.say('I hold my breath, to be rid of it.');
    turn.tell('It goes on.');
    return;
  }
  turn.say('In. Out. There is a hand\u2019s thickness of oak between us, and a hole in it.');
}

function knock(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (leaded(flags) && wished(flags)) {
    comeOut(turn);
    return;
  }
  turn.cue('knock');
  if (wished(flags)) turn.talk('known');
  else if (!flags.barMet && !flags.dayMet) turn.talk(leaded(flags) ? 'stranger-sound' : 'stranger');
  else turn.talk(leaded(flags) ? 'again-sound' : 'again');
}

function comeOut(turn: HouseTurn): void {
  turn.set({ barMet: true, dayMet: true, barSeen: true, told: true });
  turn.cue('knock');
  turn.say(
    { speaker: 'Hester', text: 'Is that you?' },
    'I tell her that it is the ninth of November, and that I have it in writing.',
  );
  // It stays dark until she is in her chair.
  turn.cue('buttery-opens');
  turn.tell(
    'The bolt goes back. My sister comes out sideways, with her candle, and pulls the door to behind her.',
  );
  turn.say(
    'She holds the candle up, and looks at my face for some time, as if she had lost her place in it.',
    { speaker: 'Hester', text: 'You look dreadful. Sit down. I will make tea.' },
  );
  turn.set({ hesterOut: true, breath: turn.state.flags.breath === 'none' ? 'none' : 'gone' });
  turn.go({ view: 'kitchen' });
  turn.tell('She sits down by the fire. Argus turns round once, and lies down on her feet.');
}

function goUp(turn: HouseTurn): void {
  const { flags } = turn.state;
  if (!flags.bolted) {
    turn.say('Not with that door hanging on one bolt.');
    return;
  }
  if (!flags.hesterOut || heardVoice(flags)) {
    turn.go({ view: 'room' });
    return;
  }
  if (!flags.tea) {
    turn.say(
      'She has put out two cups. In eleven years I have not seen two cups on that table. I cannot very well go up.',
    );
    return;
  }
  if (!flags.barred) {
    turn.say(
      'Not before that door is barred. There is lead round every bar in there, and I still do not like the look of it.',
    );
    return;
  }
  turn.set({ voice: 'asked' });
  turn.cue('voice-comes');
  turn.tell(
    'I have one foot on the stairs when the candles go down.',
    'Argus is on his feet. He is looking at the buttery door.',
  );
  turn.cue('voice');
  turn.say({ speaker: 'Hester', text: 'Is it you?' });
  turn.tell('It came from behind the bar.', 'Hester is in her chair. She has not opened her mouth.');
  turn.say({ speaker: 'Hester', text: 'Do not answer it.' });
  turn.talk('voice');
}
