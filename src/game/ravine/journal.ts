import type { JournalPage } from '../../engine/play';
import type { State } from '../state';

/** The page of the nineteenth of November. It is the only one that he does not write at his table. */
export function journal({ flags, view }: State): JournalPage {
  const title = 'The nineteenth of November';
  if (flags.nineteenthWritten)
    return {
      title,
      paragraphs: [
        'It is under the house. I walked to it in a straight line, under my own lawn. It is as round as a well, and I threw a stone into it, and the stone is still on its way.',
        'There is a lid over it. I have knelt on it. Nine days ago it knocked, and I knocked, and I was pleased with myself. There is nothing under that lid that anybody could have been standing on.',
        'There were fifteen niches for lights, and I had fifteen lights. When the last of them was lit, something went round on the inside, and tried them, one after another. I do not know who counted the niches. I do not know who counted my candles.',
        'Then the river came. I had no light. I was called by two voices, and I went with the one that did not know how to ask nicely.',
        'I have lost the key to the cellar. I have got the dog up. He is lying on my arm. I tell him that I did not mean it, what I sai',
      ],
      margin: [
        'Found at six. H.',
        'I had only his voice to go by, and then only his teeth. They were enough.',
      ],
      footer: 'The next pages are empty. But there is another book in this house.',
      action: { name: 'turn-page', label: 'Open the other book' },
    };

  const paragraphs = [
    'The side of the ravine has come down, and stopped the river, and opened a hole in the rock. By tomorrow it will be under water.',
  ];
  if (flags.echo === 'none')
    paragraphs.push(
      flags.rope === 'coil'
        ? 'I have a rope, and fifteen candles, and a dog who does not approve.'
        : flags.sleeve === 'let-go'
          ? 'The rope is tied. I have said something to Argus that I should like to have back.'
          : 'The rope is tied to the oak. Argus has his own opinion about the rest of it.',
    );
  else paragraphs.push('I said something to Argus, and then I climbed down.');
  if (flags.echo === 'heard')
    paragraphs.push('Something in there is breathing. I have to go past it, whatever it is.');
  else if (flags.echo === 'known')
    paragraphs.push('What breathed in there was I. The candle did not think that it was anybody.');
  if (flags.feet === 'past') paragraphs.push('Argus came after me all the same. He goes in front.');
  if (flags.fathom)
    paragraphs.push(
      'The passage goes straight home, and ends at a pit. I threw a stone in, and counted to sixty.',
    );
  if (flags.lights >= 1 && flags.lights < 4)
    paragraphs.push(
      flags.lights === 3
        ? 'There are fourteen candles burning round it, and one in my hand, and it is the one in my hand that I see.'
        : 'There are niches all round the edge. I have begun to put candles in them.',
    );
  if (flags.cellarKey === 'lost')
    paragraphs.push('I have lost the key to the cellar. It fell, and it has not stopped.');
  if (flags.squareSeen)
    paragraphs.push(
      'There is a square of black oak in the roof. I have knelt on it. There is nothing under it at all.',
    );
  if (flags.river === 'comes') paragraphs.push('Something is humming in the passage.');
  else if (flags.river === 'in' && flags.way < 4)
    paragraphs.push('The lake is in the passage. I have no light that I can carry.');
  else if (flags.way === 4)
    paragraphs.push(
      view === 'edge'
        ? 'I am up. He is not.'
        : 'We are out of the dark. Now there are twenty feet of wet rock, and two of us.',
    );
  return { title, paragraphs };
}
