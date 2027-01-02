import type { JournalPage } from '../../engine/play';
import type { State } from '../state';
import pages from './pages.json';

/** Before there is a diary there is only what one carries in one's own pocket. */
const notebook: JournalPage = {
  title: 'My own notebook',
  paragraphs: [
    'No fish. There is not a fish in the whole of this river, and nobody had told me.',
    'A ruin, on a rock, where it goes over the edge. It is not on the map. An hour of light left.',
  ],
};

/** The last page of all. What stands beside it has always stood there. */
const theEnd: JournalPage = {
  title: 'Tonight',
  paragraphs: [
    'The clock ran away last night. I can find no better words for it.',
    'A Hundred Years of Night. Freely after a novel of 1908.',
    'Every picture was modelled, lit and painted for this house, and every sound was worked out for it. The letters are IM Fell DW Pica, by Igino Marini, and La Belle Aurore and Nothing You Could Do, by Kimberly Geswein. The pictures are put on the screen by Phaser.',
    'Thank you. I do not know to whom one says it.',
  ],
  margin: [pages.margin.clock.right, pages.margin.door.right, pages.margin.cabinet.right],
  action: { name: 'close-book', label: 'Close the book' },
};

/** He has left off in the middle of the page. From there on it is another hand. */
export function journal({ view, flags }: State): JournalPage {
  if (view === 'ruin') return notebook;
  if (flags.last === 'end') return theEnd;
  const { title } = pages.last;
  const his = pages.last.left;
  if (flags.last === 'evening') return { title, paragraphs: his };
  const paragraphs = [`${his.at(-1)} \u2014`];
  if (flags.last === 'ruin')
    return {
      title,
      paragraphs: [
        ...paragraphs,
        pages.page.start,
        flags.like === 'none' ? '' : pages.page.like[flags.like],
        pages.page.holds,
        flags.lastWord === 'none' ? '' : pages.page.last[flags.lastWord],
      ].filter(Boolean),
      footer: 'There is nothing after it.',
    };
  paragraphs.push('I have the pen now. I write down what there is to do, so that I do not only stand here.');
  if (flags.lock === 'turns')
    paragraphs.push('There is a key in the cellar door, and it is on the wrong side. It is practising.');
  if (flags.lock === 'fell')
    paragraphs.push(
      flags.oldDoor === 0
        ? 'The key has fallen down the cellar stairs. That gives us as long as it takes to find a key in the dark.'
        : 'It has found the key. The needle has come down.',
    );
  if (flags.herWay === 'wax')
    paragraphs.push(
      flags.herPlace === 'fire'
        ? 'Hester is down here, at the fire. She came because she did not have to.'
        : 'Hester is upstairs, behind a locked door, and she does not trust his voice.',
    );
  paragraphs.push(
    flags.oldDoor === 2
      ? 'The old door has two props against it. It has a stone for them, and always had.'
      : flags.oldDoor === 1
        ? 'There is one prop against the old door. It wants two.'
        : 'It will come up, and then it will stand at the old door. He has nothing there but a latch.',
  );
  const written = [flags.noteClock, flags.noteDoor, flags.noteCabinet].filter(Boolean).length;
  paragraphs.push(
    written === 3
      ? 'The margin of his first page is as it always was.'
      : written === 0
        ? 'The margin of his first page is empty. There were three lines in it, and without them he would have sat there until morning.'
        : `There were three lines in the margin of his first page. I have written ${written === 1 ? 'one' : 'two'}.`,
  );
  paragraphs.push(
    flags.keyHidden
      ? 'The key is in the wall. He has found it there, seven weeks ago.'
      : flags.leaf === 'book'
        ? 'And somebody has to hide a key in his wall, in a leaf of this paper, and that has not been done yet.'
        : 'I have a blank leaf from the end of this book. It has been lying in his wall for eleven years.',
  );
  return { title, paragraphs };
}
