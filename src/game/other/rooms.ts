import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn, State } from '../state';
import { guestArea, hersArea, kitchenArea, studyArea } from './layout';
import { openDoor, putOut, ring, turnCup } from './night';
import { below } from './state';

type Spot = HotspotDef<HouseFlags>;
type Here = Omit<Spot, 'view'>;

const inside = ({ flags }: State): boolean => flags.other === 'inside';
const open = ({ flags }: State): boolean => flags.greenDoor === 'open';

const meets = (turn: HouseTurn) => {
  if (!turn.state.flags.metHimself) turn.set({ metHimself: true });
};

const study: Here[] = [
  {
    id: 'there-mirror',
    area: studyArea('room', 'mirror', 0),
    label: 'The mirror',
    kind: 'look',
    click: (turn) =>
      turn.vary('there-mirror', [
        'It is stone like the rest, only polished. There is a dim room in it, and a table, and the back of a chair. I am not in it. I had not expected to be.',
        'I go so close that I should have to touch it with my nose. It stays a room with one man in it.',
      ]),
  },
  {
    id: 'there-clock',
    area: studyArea('room', 'clock', 0),
    label: 'The clock',
    kind: 'look',
    click: (turn) =>
      turn.vary('there-clock', [
        'Eleven. It has stood at eleven ever since he sat down. I take hold of the hand, and my own hand knows how it goes, round, and round. It does not go. It is one piece with the dial.',
        'In this house there is nothing to turn. It has never been any other time.',
      ]),
  },
  {
    id: 'there-shelf',
    area: studyArea('room', 'shelf', 0),
    label: 'Books',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'They are of stone, and can not be opened. One of them stands out by a finger\u2019s width. That is the one that she took down in the first winter, and put back in a hurry. I had always wondered which.',
      ),
  },
  {
    id: 'there-blind',
    area: studyArea('room', 'endWindow', 0),
    label: 'The blind. It is down',
    kind: 'act',
    click: (turn) => {
      meets(turn);
      turn.vary('there-blind', [
        [
          'My hand takes hold of the cord, and knows it well. It has pulled this blind down in so many nights. It pulls. The blind is down already.',
          'It ought to go up. Then he would have light on his eyes. But my hand has never done that. It knows only what it has done.',
        ],
        'Downwards. There is only the one way that my hand knows with this blind. Somebody else would have to run it up, and it would have to be somebody who does that.',
      ]);
    },
  },
  {
    id: 'there-cabinet',
    area: studyArea('room', 'cabinet', 0),
    label: 'The cabinet',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It stands open, and it is empty. On the back of it one can still read what was written there in chalk. There is no chalk any more. It has been cut.',
      ),
  },
  {
    id: 'there-garden-door',
    area: studyArea('room', 'gardenDoor', 0),
    label: 'The garden door',
    kind: 'look',
    click: (turn) =>
      turn.vary('there-garden-door', [
        'Boards, and two props, and a stone in the floor. I have just been on the other side of it, and I can say that it holds.',
        'I leave it as it is. My hand does not so much as go up. It has worked hard for that.',
      ]),
  },
  {
    id: 'there-wall',
    area: studyArea('room', ['markedStone', 'keyWall'], 0),
    label: 'The wall where the key was',
    kind: 'look',
    click: (turn) =>
      turn.vary('there-wall', [
        'The plaster is as clear as bottle glass here, and I can see the stones behind it. There is the one that my key lay behind. I look for the flame on it.',
        'There is no flame on it. Everything that has been done to my house has been done to this one. Every nail. That stone is blank. Nobody has cut anything in it yet.',
      ]),
  },
  {
    id: 'there-slit',
    area: studyArea('room', 'sideWindow', 12),
    label: 'The small window',
    kind: 'look',
    click: (turn) =>
      turn.vary('there-slit', [
        'Red haze, and bars. There is nobody out there. That was I.',
        'I look out at where I stood. One can see nothing from here. He can not have known.',
      ]),
  },
  {
    id: 'there-hearth',
    area: studyArea('room', 'hearth', 0),
    label: 'The hearth',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Black coals, with edges that shine. There has never been a fire in it. I hold my hand there nevertheless, and it is his fire that I think of.',
      ),
  },
  {
    id: 'there-door',
    area: studyArea('room', 'innerDoor', 0),
    label: (s) =>
      open(s) ? 'The door to the passage. It stands open' : 'The door to the passage. It is shut',
    kind: 'go',
    click: (turn) => turn.talk(open(turn.state) ? 'door-open' : 'door-shut'),
  },
  {
    id: 'there-argus',
    area: { x: 272, y: 812, w: 248, h: 112 },
    label: 'Argus, in stone',
    kind: 'look',
    click: (turn) =>
      turn.vary('there-argus', [
        'There he lies, every hair of him. I put my hand on his side, and wait, and it does not go up.',
        'He would have waked him. He would have put his nose in his hand. I say his name, and I know that it is no use, and I say it again.',
      ]),
  },
  {
    id: 'there-diary',
    area: studyArea('room', 'diary', 0),
    label: 'The diary',
    kind: 'look',
    click: (turn) =>
      turn.vary('there-diary', [
        'It lies open, and it is being written in. Nobody is writing. The letters come up out of the page, in my hand: \u201cI have only to get up.\u201d',
        '\u201cIt is only that my feet have gone to sleep.\u201d It takes a long time to get to the full stop.',
        '\u201cThere is somebody in the room.\u201d And then, in the margin, in the other hand, and much quicker: \u201cYes.\u201d',
      ]),
  },
  {
    id: 'there-candles',
    area: studyArea('room', 'candleB', 14),
    label: 'A candle of stone',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It has a flame of stone as well, no bigger than a fingernail. It does not sink. There is nothing here for it to be afraid of, or else it has had time to get used to it.',
      ),
  },
  {
    id: 'himself',
    area: { x: 1390, y: 500, w: 480, h: 420 },
    label: 'The man in the chair',
    kind: 'act',
    click: (turn) => {
      meets(turn);
      turn.vary('himself', [
        [
          'I call him by his name, and it is mine, and it makes no sound.',
          'I take him by the shoulder. That is, my hand goes to his shoulder, and it does not arrive. I have hold of doors, and bolts, and a dog\u2019s collar. I have never once laid a hand on myself, and it does not know how.',
          'I can not see his face from here. One would have to have some light on it. One would have to run up the blind.',
        ],
        [
          'He breathes. I can see it on the collar. He has sat down to see who puts the clock forward, and somebody will have to wake him.',
          'Hester has always gone up to see. If anybody were to fetch her.',
        ],
        'I stand behind my own chair, and do not know what to do with my hands. It is what she used to say of me, when there were visitors.',
      ]);
    },
  },
];

const kitchen: Here[] = [
  {
    id: 'there-stairs',
    area: kitchenArea('kitchen', 'steps', 0),
    label: 'The stairs',
    kind: 'go',
    click: (turn) => turn.talk('upstairs'),
  },
  {
    id: 'there-buttery',
    area: kitchenArea('kitchen', 'butteryDoor', 0),
    label: 'The buttery',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Shut. It is the door that said \u201cIs it you?\u201d I do not say anything to it, and it does not say anything to me.',
      ),
  },
  {
    id: 'there-cellar',
    area: kitchenArea('kitchen', 'cellarDoor', 0),
    label: 'The cellar door',
    kind: 'look',
    click: (turn) =>
      turn.vary('there-cellar', [
        'It is the same door as at home. I do not mean that it looks like it. When something leans on this one, that one creaks.',
        turn.state.flags.nearer >= 2
          ? 'It is behind it now. It has sat down on the top step, I think, and it is trying to be quiet, and it can not.'
          : 'I listen. A long way down somebody has been told something funny.',
      ]),
  },
  {
    id: 'there-kitchen-fire',
    area: kitchenArea('kitchen', 'hearth', 0),
    label: (s) => (below(s.flags) ? 'The kitchen fire, and her light' : 'The kitchen fire'),
    kind: 'look',
    click: (turn) =>
      turn.say(
        below(turn.state.flags)
          ? 'There is light here, and there is nothing that it comes from. It is as high as a candle in somebody\u2019s hand. I hear wood being laid on wood. She is down here, and she is going to stay until it burns.'
          : 'Out. She banks it at ten, and it is past eleven.',
      ),
    use: {
      'green-ewer': (turn) => turn.say('It is out already. I shall not do her two bad turns with one ewer.'),
    },
  },
  {
    id: 'there-white-wall',
    area: kitchenArea('kitchen', 'whiteWall', 0),
    label: (s) => (s.flags.asksWhere ? 'The white wall: WHERE IS HE?' : 'The white wall'),
    kind: 'look',
    click: (turn) =>
      turn.say(
        turn.state.flags.asksWhere
          ? 'WHERE IS HE? The pencil has gone over it twice. In this house it shines. I know where he is, and there is no pencil in this house that is not of stone.'
          : 'It is white even here. There has been writing on it before. That was under the whitewash, and it was not meant for me.',
      ),
  },
  {
    id: 'there-back-door',
    area: kitchenArea('kitchen', ['backDoor', 'houseBolts'], 0),
    label: 'The back door',
    kind: 'look',
    click: (turn) =>
      turn.vary('there-back-door', [
        'All three are home. My hands know these bolts, and they know them from a night that I can not remember at all.',
        'They are to stay as they are. Nobody is to come in, and she is not to go out. Not tonight.',
      ]),
  },
  {
    id: 'there-bell',
    area: kitchenArea('kitchen', 'bell', 12),
    label: 'The bell',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'It hangs over the back door, on its spring, and there is a wire in the wall that goes up to the empty bedroom. I can not ring it from here. One never can. That is what a bell is for.',
      ),
  },
  {
    id: 'there-dresser',
    area: kitchenArea('kitchen', 'dresser', 0),
    label: 'The dresser',
    kind: 'look',
    click: (turn) => turn.say('Nine plates. One of them has been mended. It has been mended here as well.'),
  },
  {
    id: 'there-cup',
    area: kitchenArea('kitchen', 'herCup', 26),
    label: (s) => (s.flags.greenCup === 'over' ? 'Her cup, on its head' : 'Her cup, on its saucer'),
    kind: 'act',
    click: turnCup,
  },
];

const guest: Here[] = [
  {
    id: 'there-empty-window',
    area: guestArea('bedroom', 'window', 20),
    label: 'The window',
    kind: 'look',
    click: (turn) =>
      turn.vary('there-empty-window', [
        'There is no glass left, and the bars are bent outwards. It looks out on the mountains, and they look in.',
        'I keep to the side of it.',
      ]),
  },
  {
    id: 'there-candle-ends',
    area: guestArea('bedroom', 'sill', 0),
    label: 'Candle ends, on the sill',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Somebody has sat here in the evenings, and has burned them down one after another. I never heard her come up. I never asked, either, where the candles went.',
      ),
  },
  {
    id: 'there-grate',
    area: guestArea('bedroom', 'grate', 0),
    label: 'A small grate',
    kind: 'look',
    click: (turn) =>
      turn.say('There has never been a fire in it, here or there. It was to have been a room for visitors.'),
  },
  {
    id: 'there-bedstead',
    area: guestArea('bedroom', 'bedstead', 0),
    label: 'A bedstead, taken apart',
    kind: 'look',
    click: (turn) => turn.say('It was never put together. I had thought that somebody might come.'),
  },
  {
    id: 'there-guest-door',
    area: guestArea('bedroom', 'stairDoor', 0),
    label: 'The stairs',
    kind: 'go',
    click: (turn) => turn.talk('from-guest'),
  },
  {
    id: 'there-crank',
    area: guestArea('bedroom', 'crank', 30),
    label: 'The brass crank',
    kind: 'act',
    click: ring,
  },
];

const hers: Here[] = [
  {
    id: 'there-her-blind',
    area: hersArea('hers', ['window', 'blind'], 0),
    label: 'Her blind. It is down',
    kind: 'act',
    click: (turn) => {
      if (below(turn.state.flags)) {
        turn.say('There is nobody in the bed any more that it could wake.');
        return;
      }
      turn.cue('her-blind-there');
      turn.tell(
        'My hand knows this cord, and only upwards. It runs up. The red comes in, and lies on the bed.',
      );
      turn.cue('she-turns-over');
      turn.tell(
        'The quilt moves. Two steps of bare feet, and the blind comes down again. Then the bed creaks.',
      );
      turn.vary('there-her-blind', [
        [
          'She has pulled it down, and lain down again, and she is asleep before I have got over it.',
          'So that is how it is. What I do here is done there. And what she can mend with two steps does not wake her up. It would have to be something that she must go downstairs for.',
        ],
        'She does it in her sleep. She has had practice. It would have to be something that can not be mended from up here.',
      ]);
    },
  },
  {
    id: 'there-wardrobe',
    area: hersArea('hers', 'wardrobe', 0),
    label: 'Her wardrobe',
    kind: 'look',
    click: (turn) =>
      turn.say('My hand does not go out to it. Good. It has been better brought up than I thought.'),
  },
  {
    id: 'there-sampler',
    area: hersArea('hers', 'sampler', 0),
    label: 'A sampler',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Every stitch of it is in the stone. She was nine. There is a house on it, with smoke, and a dog in front of it, and two people who hold each other by the hand. One of them is I.',
      ),
  },
  {
    id: 'there-her-door',
    area: hersArea('hers', 'door', 0),
    label: 'The stairs',
    kind: 'go',
    click: (turn) => turn.talk('from-hers'),
  },
  {
    id: 'there-her-fire',
    area: hersArea('hers', 'hearth', 0),
    label: (s) => (below(s.flags) ? 'Her grate. It is cold' : 'Her fire'),
    kind: 'look',
    click: (turn) => {
      if (below(turn.state.flags)) {
        turn.say('Wet ashes, and green stone. I am sorry about it. I am sorrier than I had thought.');
        return;
      }
      turn.vary('there-her-fire', [
        'It is not of this place. It burns at home, and one can see it from here. It is the only warm thing in the whole of this house, and she sleeps beside it.',
        'If it went out, she would be cold in a quarter of an hour. And she keeps her dry wood down in the kitchen.',
      ]);
    },
    use: { 'green-ewer': putOut },
  },
  {
    id: 'there-ewer',
    when: (s) => s.flags.greenEwer === 'stand',
    area: hersArea('hers', ['ewer'], 20),
    label: 'Her big ewer',
    kind: 'take',
    click: (turn) => {
      turn.set({ greenEwer: 'carried' });
      turn.give('green-ewer');
      turn.cue('takes-ewer');
      turn.say(
        'My hands go to it by themselves, both of them, and lift it. It is full, and as heavy as it is at home. They have carried this before. I do not know when that can have been.',
      );
    },
  },
  {
    id: 'there-bed',
    area: { x: 560, y: 730, w: 760, h: 330 },
    label: (s) => (below(s.flags) ? 'Her bed. It is empty' : 'Hester, asleep'),
    kind: 'look',
    click: (turn) => {
      if (below(turn.state.flags)) {
        turn.say(
          'She has thrown back the quilt, and gone down in bare feet. She will catch her death, and that will be my doing as well.',
        );
        return;
      }
      turn.vary('there-hester', [
        [
          'There is a quilt, and under the quilt there is the shape of somebody who sleeps on her side. It goes up, and down. In this house it is the only thing that does.',
          'I say her name. She has never heard me when I did not speak up.',
        ],
        'I do not lay a hand on her. My hands have frightened her enough, I do not know with what.',
      ]);
    },
    use: {
      'green-ewer': (turn) => turn.say('I have done a good deal to her, in eleven years. Not that.'),
    },
  },
  {
    id: 'there-basket',
    area: hersArea('hers', 'basket', 0),
    label: 'The clothes basket',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'There is a hollow in the blanket, as large as a dog. He slept up here for two weeks, when I was ill. Nobody had told me.',
      ),
  },
];

const inView = (view: string, spots: Here[]): Spot[] =>
  spots.map((spot) => ({ ...spot, view, when: (s) => inside(s) && (spot.when?.(s) ?? true) }));

export const roomSpots: Spot[] = [
  ...inView('gstudy', study),
  ...inView('gkitchen', kitchen),
  ...inView('gguest', guest),
  ...inView('ghers', hers),
];

/** The ewer can be tried on everything, and on him as well. */
export function useAnything(turn: HouseTurn, item: string): boolean {
  if (item !== 'green-ewer') return false;
  if (turn.state.view === 'gstudy')
    turn.vary('green-ewer-study', [
      'It would be water there as well, and he would sit in it with his eyes open. No.',
      'I have carried it down two flights of stairs to look at it here. It belongs upstairs.',
    ]);
  else
    turn.vary('green-ewer-anything', [
      'It is water, and that does not want any.',
      'There is only one thing in this house that water could do anything to.',
    ]);
  return true;
}

const goTo = (view: string, cue: string) => (turn: HouseTurn) => {
  turn.cue(cue);
  turn.go({ view });
};
export const ways = {
  kitchen: goTo('gkitchen', 'drifts'),
  guest: goTo('gguest', 'drifts'),
  hers: goTo('ghers', 'drifts'),
  study: goTo('gstudy', 'drifts'),
  open: openDoor,
  shut: (turn: HouseTurn) => {
    turn.cue('shuts-it-gently');
    turn.set({ greenDoor: 'shut' });
    turn.say('My hand can do that as well. It has shut this door behind me for eleven years.');
  },
};
