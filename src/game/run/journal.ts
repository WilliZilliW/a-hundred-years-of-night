import type { JournalPage } from '../../engine/play';
import type { State } from '../state';
import { BREAKS } from './state';

const COUNTED = ['', 'Once.', 'Twice.', 'I have stopped counting.'] as const;

export function journal({ flags }: State): JournalPage {
  const title = 'The sixteenth of December';
  if (flags.sixteenthWritten)
    return {
      title,
      paragraphs: [
        'The clock has run away with me. I do not know how far. I have seen the sun go over the house like a ball that somebody has thrown, and after that like a river, and the years went by as the railings do when one sits in a train.',
        flags.collar === 'alive'
          ? 'Argus is gone. I took the ring off his collar while he slept, and he lifted his chin for me. I should like that to be written down somewhere.'
          : 'Argus is gone. I found the ring from his collar in what there was left of him. I had been in the room with him the whole time.',
        'I hung one of the weights up again, on a bell wire, and on that ring. It held. Everything stands still now. The sun is red, and does not go down.',
        'I had only not thought about where I was stopping it. There is nobody here. There is nothing here, but the clock, and the walls, and the dust. And where my chair was there is somebody lying on his side, with my coat over him. Hester has mended the elbow.',
        'He has been sitting there since eleven o\u2019clock. I do not know, then, who it is that got up. I do not know who is writing this.',
      ],
      margin: ['I do.'],
      footer: 'There is no date on the next page.',
      action: { name: 'turn-page', label: 'Turn the page' },
    };
  const paragraphs = [
    '16 December. Eleven at night. I have sat down where I can see the clock. I mean to see who it is that puts it forward.',
  ];
  if (flags.slept > 0)
    paragraphs.push(
      'I have been through it already, to the end, and I woke in my chair, and it was eleven. There was dust on my sleeve.',
    );
  if (flags.run === 'held')
    paragraphs.push(
      'It stands still. I have hung a weight on it. I do not know what day it is, nor whether it is one.',
    );
  else {
    if (flags.years > 0)
      paragraphs.push(
        'Something has been let go, high up, and now the years run. To look about me costs nothing. But whenever I have done something, another one of them has gone.',
      );
    if (flags.years >= BREAKS)
      paragraphs.push(
        'The chains of the clock were iron, and they have broken. Ever since the weights came down there is nothing that holds it.',
      );
    if (flags.years >= 9) paragraphs.push('The ink has gone brown, and I am still writing with it.');
  }
  return { title, paragraphs, ...(flags.slept > 0 && { margin: [COUNTED[flags.slept]] }) };
}
