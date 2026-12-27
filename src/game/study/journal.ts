import type { JournalPage } from '../../engine/play';
import type { State } from './state';

/** The left page of the diary. It grows with what he has found out, so it is also a memory aid. */
export function journal({ flags, variant }: State): JournalPage {
  if (flags.written)
    return {
      title: 'The same night, later',
      paragraphs: [
        'Something leaned on the garden door tonight, and the door held. I have braced it with the builders\u2019 own props, against a stone that I once told them to leave out.',
        'I do not know what stood at the small window. I know that it was there before I lit the candles.',
        'The clock is ticking. I have lost nothing that I know of.',
      ],
      margin: ['That was the easy door.'],
      footer: 'The next page is still blank. This is where the first scene ends.',
    };

  const paragraphs = [
    'The clock ran away last night. I can find no better words for it. The hands went round until they were a grey disc, and when it stopped, two new candles had burnt out. My watch said a quarter of an hour.',
    'The garden door is bolted. It is the newest door in this house, and the only one I am ashamed of.',
  ];
  if (flags.bent)
    paragraphs.push('Ten past two. The door is bending inwards. The clock stopped as it began.');
  if (flags.ran && !flags.understood)
    paragraphs.push(
      'The clock ran on. I do not know what has happened. This is my room, and it is a ruin, and nobody answers.',
    );
  else if (flags.ran)
    paragraphs.push(
      flags.sawBefore
        ? 'The clock goes to three marks. A ring: a hundred years from now. A flame: tonight. A stone on a stone: the summer the builders were here.'
        : 'The clock ran on, and I stood in this room a hundred years from now, and shouted for my sister. Nobody came. The garden door was lying on the floor. There are two marks on the dial besides that one.',
    );
  if (flags.ran && flags.keyStone !== 'empty' && !flags.cabinetOpen)
    paragraphs.push('A key, in the wall beside the door, behind a stone with a flame cut in it.');
  if (flags.keyStone === 'empty' && !flags.cabinetOpen)
    paragraphs.push('I have the key to the cabinet. It was wrapped in paper ruled like this.');
  if (flags.cabinetOpen && flags.braced < 3)
    paragraphs.push('The builders\u2019 boards and props were in the cabinet the whole time.');
  if (flags.stop === 'set' && flags.braced < 3)
    paragraphs.push(
      'There is a stone in the floor behind the garden door. I put it there. It has always been there.',
    );
  if (flags.braced === 3) paragraphs.push('It holds.');

  return {
    title: 'Tonight',
    paragraphs,
    action: { name: 'write', label: variant === 'now' ? 'Write the page' : 'Write' },
  };
}
