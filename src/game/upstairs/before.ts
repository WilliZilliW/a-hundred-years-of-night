import type { HotspotDef } from '../../engine/core/types';
import type { HouseFlags, HouseTurn } from '../state';
import { areaOf } from './layout';
import { goDown } from './now';
import { crept, grown } from './state';

type Spot = HotspotDef<HouseFlags>;

const before = (spot: Omit<Spot, 'variants'>): Spot => ({ ...spot, variants: ['before'] });

/** The same noon, two floors higher up. */
export const beforeSpots: Spot[] = [
  before({
    id: 'stair-door-before',
    view: 'bedroom',
    area: areaOf('bedroom', 'stairDoor'),
    label: 'Stairs down to the study',
    kind: 'go',
    click: goDown,
  }),
  before({
    id: 'rungs-before',
    view: 'bedroom',
    area: areaOf('bedroom', 'rungs'),
    label: 'Iron rungs, and the hatch to the roof',
    kind: 'go',
    click: (turn) => {
      turn.go({ view: 'roof' });
      turn.vary('roof-before', [
        'The hatch stands open, and the leads are hot under my slippers. They are laying the coping, and have stopped in the middle of it.',
        'Noon, on the roof.',
      ]);
    },
  }),
  before({
    id: 'window-before-up',
    view: 'bedroom',
    area: areaOf('bedroom', 'window'),
    label: 'Window, without glass',
    kind: 'go',
    click: (turn) => {
      turn.go({ view: 'ledge' });
      turn.vary('lean-out-before', [
        'There is no glass in it yet. I lean out, and smell earth.',
        'I lean out into the sun.',
      ]);
    },
    use: {
      rose: (turn) => {
        turn.go({ view: 'ledge' });
        plant(turn);
      },
    },
  }),
  before({
    id: 'grate-before',
    view: 'bedroom',
    area: areaOf('bedroom', 'grate'),
    label: 'Grate',
    kind: 'look',
    click: (turn) =>
      turn.vary('grate-before', [
        'A new grate, blacked and ready. Somebody has laid paper and sticks in it, as a kindness to whoever sleeps here first.',
        'The paper is a newspaper. I read the date, and put it back as I found it.',
      ]),
  }),
  before({
    id: 'crank-before',
    view: 'bedroom',
    area: areaOf('bedroom', 'crank'),
    label: 'Bell crank',
    kind: 'act',
    click: (turn) => {
      turn.cue('crank');
      if (turn.state.flags.bell === 'hung') {
        turn.vary('crank-before-hung', [
          'I turn it. Two floors down, in a kitchen with nobody in it, a bell rings. I do it again. I had forgotten that one could do a thing because it was pleasant.',
          'It rings. Nobody comes. Nobody has moved in yet.',
        ]);
        return;
      }
      turn.vary('crank-before', [
        'It is new, and turns like a well-oiled thought. The wire goes into the wall, and down. They had got as far as that when my letter came.',
        'I turn it, and somewhere below me the end of a wire wags at nobody.',
      ]);
    },
    use: {
      bell: (turn) => turn.say('This is the end that one pulls. The bell goes where it is to be heard.'),
    },
  }),
  before({
    id: 'rose-sack',
    view: 'bedroom',
    when: (s) => s.flags.rose === 'sack',
    area: areaOf('bedroom', 'sack'),
    label: 'Wet sack, with a label',
    kind: 'take',
    click: (turn) => {
      turn.set({ rose: 'carried' });
      turn.give('rose');
      turn.cue('take-rose');
      turn.say(
        'THE ROSE FROM HOME. TO GO IN THE GROUND AT ONCE. It is my sister\u2019s hand. The sacking is wet, and there is a red shoot on it as long as my thumb.',
        'She has sent it on ahead by the carrier, and wrapped it better than she wrapped the plates. They have stood it in a corner, out of the way.',
      );
    },
  }),
  before({
    id: 'bell-box',
    view: 'bedroom',
    when: (s) => s.flags.bell === 'box',
    area: areaOf('bedroom', 'box'),
    label: 'Box, with a ticket on it',
    kind: 'take',
    click: (turn) => {
      turn.set({ bell: 'carried' });
      turn.give('bell');
      turn.cue('take-bell');
      turn.say(
        'KITCHEN, says the ticket, and under that, in red: NOT WANTED. That was my letter. He has left his box standing and gone home.',
        'There is one bell in it, on a coiled spring. It speaks when I lift it, and I put my hand round it.',
      );
    },
  }),
  before({
    id: 'lumber',
    view: 'bedroom',
    area: areaOf('bedroom', 'bedstead'),
    label: 'Laths',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'Laths, and a bag of horsehair for the plaster. In four months there will be a bedstead leaning there instead, and it will never be put together.',
      ),
  }),

  // Leaning out
  before({
    id: 'trench',
    view: 'ledge',
    area: areaOf('ledge', 'trench', 0),
    label: (s) => (grown(s.flags) ? 'The rose, in the trench' : 'Open trench'),
    kind: 'look',
    click: (turn) => {
      if (grown(turn.state.flags))
        turn.vary('trench-rose', [
          'It is standing in the trench, a little to one side, with its label on. It looks as if it had been put there by somebody who knew how.',
          'They will fill it in after dinner, and not one of them will look what is in it. I know them by now.',
        ]);
      else
        turn.vary('trench', [
          'They have dug a trench along the foot of the wall, for the drain. It is good black earth, and there is a heap of it waiting to go back.',
          'They will fill it in when they have eaten. Whatever is in it by then will stay in it.',
        ]);
    },
    use: { rose: plant },
  }),
  before({
    id: 'bare-outer-wall',
    view: 'ledge',
    area: areaOf('ledge', 'pipe', 30),
    label: 'Bare wall',
    kind: 'look',
    click: (turn) =>
      turn.vary('bare-outer-wall', [
        'New lime between old stones, and not a crack to put a finger in. There is no pipe on it. That was my own idea, in the third year.',
        'I look down it. A cat would think twice.',
      ]),
    use: { rose: plant },
  }),

  // The roof
  before({
    id: 'hatch-before',
    view: 'roof',
    area: areaOf('roof', 'hatch'),
    label: 'Hatch, and the rungs down',
    kind: 'back',
    click: (turn) => turn.go({ view: 'bedroom' }),
  }),
  before({
    id: 'corner-before',
    view: 'roof',
    area: areaOf('roof', ['cornerStone', 'cornerWord'], 0),
    label: (s) => (crept(s.flags) ? 'Corner of the parapet' : 'Two words in chalk, at the corner'),
    kind: 'look',
    click: (turn) => {
      if (crept(turn.state.flags))
        turn.say(
          'There is a white smear on it, in the shape of a sleeve. This one will get lime, like the others.',
        );
      else
        turn.vary('lead-here', [
          'LEAD HERE, and an arrow. That is the foreman\u2019s hand, and the corner is to be laid on lead. It is the corner that gets the weather.',
          'They do what is written in chalk. I have seen that in every room of this house. I do not think that they have ever asked who wrote it.',
        ]);
    },
    use: { lump: (turn) => turn.say('It says so here already. Twice would only worry them.') },
  }),
  before({
    id: 'place-over-door',
    view: 'roof',
    area: areaOf('roof', ['doorStone', 'doorWord'], 0),
    label: (s) =>
      crept(s.flags) ? 'Two words in chalk, over the garden door' : 'Parapet over the garden door',
    kind: 'look',
    click: (turn) => {
      if (crept(turn.state.flags))
        turn.vary('forged', [
          'LEAD HERE. I have given it his arrow, and the bend in his R. He will stand before it after dinner and wonder when he wrote that.',
          'It is a good likeness. I seem to have a gift for it.',
        ]);
      else
        turn.vary('place-over-door', [
          'Straight below me is the opening where the garden door will be, and a new step in front of it. The coping is not laid here yet.',
          'This stretch will be laid in lime, after dinner. Nobody has written anything on it.',
        ]);
    },
    use: {
      lump: (turn) => {
        turn.drop('lump');
        turn.set({ word: 'door', lump: 'back' });
        turn.cue('chalk');
        turn.say(
          'There is lead for one stone. So I rub out the words at the corner with my sleeve, and write them here. LEAD HERE. I give it his arrow, too.',
          'Then I put the chalk back where I found it. I am not a thief. I am a forger.',
        );
      },
    },
  }),
  before({
    id: 'lump',
    view: 'roof',
    when: (s) => s.flags.lump === 'roof',
    area: areaOf('roof', 'lump', 0),
    label: 'Lump of chalk',
    kind: 'take',
    click: (turn) => {
      turn.set({ lump: 'carried' });
      turn.give('lump');
      turn.cue('take-pencil');
      turn.say(
        'A lump of chalk, worn to the shape of somebody else\u2019s thumb. This is what the house is governed by.',
      );
    },
  }),
  before({
    id: 'sheet-lead',
    view: 'roof',
    area: areaOf('roof', 'sheet'),
    label: 'Roll of sheet lead',
    kind: 'look',
    click: (turn) =>
      turn.vary('sheet-lead', [
        'One sheet, rolled up, and cut to the width of a stone. There is enough for one, and no more. I seem to remember that they were always short of lead.',
        'It is warm from the sun already. I lay my palm on it, and it takes the print.',
      ]),
  }),
  before({
    id: 'ready-stones',
    view: 'roof',
    area: areaOf('roof', 'ready'),
    label: 'Coping stones, ready to be laid',
    kind: 'look',
    click: (turn) =>
      turn.vary('ready-stones', [
        'I try the nearest with both arms. I can lift one end of it. I can also put it down again, and I do.',
        'I could tip one over the edge now. They would fetch it up again after dinner, and swear, and use more lime.',
      ]),
  }),
  before({
    id: 'turret-before',
    view: 'roof',
    area: areaOf('roof', 'turret', 0),
    label: 'Turret',
    kind: 'look',
    click: (turn) =>
      turn.say(
        'The builders have put up a scaffold to it, and taken it down again. They write that it does not need anything done to it. They would rather not say how old it is.',
      ),
  }),
  before({
    id: 'beyond-before',
    view: 'roof',
    area: areaOf('roof', 'beyond', 0),
    label: 'Beyond the gardens',
    kind: 'look',
    click: (turn) =>
      turn.vary('beyond-before', [
        'Gardens, or what will be gardens. Behind them the river glitters, and then it goes in under a green bank and is not seen again.',
        'There is nobody there. I look for some time, to be able to say that I did.',
      ]),
  }),
];

function plant(turn: HouseTurn): void {
  turn.drop('rose');
  turn.set({ rose: 'planted' });
  turn.cue('sack-falls');
  turn.say(
    'I hold it out over the trench, and say something to it, and let go. It lands on its feet, as she would have told me that it would.',
    'They will fill that in after dinner, and never look what is in it. At once, she wrote. It is four months early.',
  );
}
