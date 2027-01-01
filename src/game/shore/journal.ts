import type { JournalPage } from '../../engine/play';
import type { State } from '../state';
import { bare } from './state';

const MUST = {
  none: '\u2026',
  go: 'go from here',
  stay: 'stay where I am',
  torn: '\u2026',
} as const;
const TRUST = { none: '\u2026', hester: 'Hester', hand: 'the hand in the margin', torn: '\u2026' } as const;
const AGAIN = { none: '\u2026', yes: 'Yes', no: 'No', torn: '\u2026' } as const;

export function journal({ flags }: State): JournalPage {
  const title = 'The eleventh of December';
  if (flags.decemberWritten)
    return {
      title,
      paragraphs: [
        'She took the pin, and had hold of my sleeve, and said three things.',
        `The first was that I must ${MUST[flags.must]}, before the year is out. I said that I have paid for the house, and that I have only just got the doors in order.`,
        `She laughed, and said that I had always been good at doors. But that there are things in that house which I shall not see to by myself, and that I had better trust ${TRUST[flags.trust]}, who has never asked me for anything.`,
        `Then I asked what I had wanted to ask for forty years, and that was whether I should see her again. She did not answer that at once. And then, quite quietly, she said: ${AGAIN[flags.again]}.`,
        'And the clock struck five.',
      ],
      margin: ['I was not there. I have only his word for it, and some of mine.'],
      footer: 'The next page is dated five days later, and the ink has been dry for longer than that.',
      action: { name: 'turn-page', label: 'Turn the page' },
    };
  const paragraphs = ['11 December. I sat up late over a book, and woke, and there was mist in the room.'];
  if (flags.mist === 'rising') {
    paragraphs.push(
      'It takes the things, one after another, when I have looked at them for long enough. I have not stopped it. I want to hear what there is behind the wall.',
    );
    if (flags.pane === 'left' || flags.pane === 'bare')
      paragraphs.push('My candles have gone, and there are still two lights in the side window.');
    if (bare(flags) && flags.well !== 'none')
      paragraphs.push('There is somebody behind the garden door, who says: Well?');
  } else {
    paragraphs.push('There was a shore, where the garden ought to have been, and a sea that was asleep.');
    if (flags.her !== 'none') paragraphs.push('And she was there. I do not write down who.');
    if (flags.her === 'asked')
      paragraphs.push('She asked me how the book ended. I have never read further than she had.');
    if (flags.novel === 'finished')
      paragraphs.push('They marry. The uncle had had the money the whole time.');
    if (flags.mist === 'home')
      paragraphs.push(
        'She said three things to me, and I wrote them down at once. \u2026 and here it is torn.',
      );
  }
  return { title, paragraphs };
}
