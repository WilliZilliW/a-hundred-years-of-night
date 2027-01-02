import type { JournalPage } from '../../engine/play';
import type { State } from '../state';
import { tied } from './state';

const TOOLS = 'Hammer, one. Nails, four-inch, two pounds. String.';

export function journal({ flags }: State): JournalPage {
  const title = 'The twentieth of December';
  const { herWay } = flags;
  if (flags.twentiethWritten)
    return {
      title,
      paragraphs: [
        'I am writing this on the 21st, at seven in the morning. My wrists are sore, and everything is shut.',
        'It had me by the hands, and it tried them on the door, and on the chair, and then on my voice. It was very patient. At about three it gave it up, and wrote me a line.',
        herWay === 'cart'
          ? 'Hester has gone with the carrier. I have asked her to for eleven years. I do not know who it was that she did it for. She comes back tonight, and brings somebody. I hope that the somebody will be large.'
          : 'Hester has sat upstairs all night, with the door locked, and has read my book to the end. She says that it turns out well, for him. She is still shouting.',
        'I have a key. That is what it says. I have only ever lost one, and I know where I lost it, and there are a hundred fathoms of water on top of it. And water goes down.',
        'It has left the garden door alone since then. I have been sitting here and trying to be glad of that.',
      ],
      margin: ['I pulled the other way.'],
      footer: 'There is one more page with writing on it.',
      action: { name: 'turn-page', label: 'Turn the page' },
    };
  if (flags.steps === 'evening')
    return {
      title,
      paragraphs: [
        TOOLS,
        'It is still the 19th. I have put the date for tomorrow, because I should like it to be tomorrow.',
        flags.latchLifted
          ? 'The latch has gone up, and come down. I have been through the bolts, and the boards, and the props. Nobody can get in.'
          : 'Something walks on the path. Three nights now.',
      ],
    };
  const paragraphs = [
    TOOLS,
    'I have been at the garden door in my sleep. I had taken away the props, and the boards, and two of the bolts, and was at work on the third. I did it very neatly.',
  ];
  if (flags.steps === 'standing') return { title, paragraphs };
  paragraphs.push(
    'I have shut it again. What I can shut by day, I can open by night. It is the same hands. So it is no use thinking about the door.',
  );
  const crossed = [
    flags.sawHands && 'It stood them side by side again.',
    flags.sawDown && 'It did not even try the nails.',
    flags.sawChair && 'We went for a walk, the chair and I.',
    flags.sawCall && 'I said please.',
  ].filter((line): line is string => line !== false);
  if (crossed.length > 0)
    paragraphs.push(
      `Crossed out, and one can only read the last of it: ${crossed.map((line) => `\u201c${line}\u201d`).join(' ')}`,
    );
  if (flags.mast)
    paragraphs.push(
      'There is a man in one of my books who knew that he would want to go. He had himself tied to the mast while he was still in his right mind, and he had wax put in the ears of the others.',
    );
  if (flags.knot)
    paragraphs.push(
      'The carrier\u2019s knot. It closes when one pulls, and opens when somebody else pulls at the short end.',
    );
  if (tied(flags))
    paragraphs.push('My hands to the chair, and the short end to the clock. At seven it will let me go.');
  else if (flags.line === 'chair')
    paragraphs.push('There are two loops on my chair. I do not know yet who is to undo me.');
  if (flags.chairNails) paragraphs.push('The chair has a nail through each of its feet.');
  if (flags.askedHer && herWay === 'none')
    paragraphs.push(
      'Hester will not go. If somebody else were to ask her, she says, she might think about it.',
    );
  if (herWay === 'cart') paragraphs.push('Hester is going with the carrier at two. It was about some wool.');
  if (herWay === 'wax')
    paragraphs.push(
      'Hester stays, and is going to lock herself in. It was about some wool. I have not been told.',
    );
  return { title, paragraphs };
}
