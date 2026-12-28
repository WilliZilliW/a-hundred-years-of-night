import type { JournalPage } from '../../engine/play';
import type { State } from '../state';
import { sealed } from './state';

/** The page of the tenth of November. It grows with what he has found out. */
export function journal({ flags, variant, view }: State): JournalPage {
  if (flags.tenthWritten)
    return {
      title: 'The tenth of November',
      paragraphs: [
        'There is a trapdoor in the great cellar. I have owned it for eleven years, and tonight I fell over it.',
        'I have shut it three times: once tonight, once eleven years ago, and once in a hundred years. There is only one cellar, whatever the clock says. I do not know who made it so, but he used the same three marks as my clockmaker.',
        flags.confessed === 'told'
          ? 'I told Hester what I heard down there. She said that it knew now that there was somebody at home. It was the nearest thing to a scolding that I got.'
          : 'I told Hester that I had been looking at the wine. Since then she has asked me twice what year it was.',
        'It has stopped knocking. The dog has his chin on the floor, and his eyes are open.',
      ],
      margin: ['There were three stones. I had used one already.'],
      footer: 'The next page is still blank. This is where the third chapter ends.',
    };

  const paragraphs = ['I have slept until dark again. Both doors have held, and so has the bar.'];
  if (!flags.basinMet) paragraphs.push('Something is knocking, a long way down.');
  else if (flags.lid === 'dust')
    paragraphs.push(
      'Something knocks under the kitchen. Hester has put a basin of water on the floor, and there are rings in it.',
    );
  if (flags.lid === 'found' || flags.lid === 'loose')
    paragraphs.push('There is a trapdoor in the floor of the great cellar, with an iron ring in it.');
  if (flags.lid === 'held') {
    paragraphs.push(
      'There is a trapdoor in the floor of the great cellar. I have opened it, and I shall not write down what I heard. I have laid two stones on it. One has a flame cut in it, and the other a stone laid on a stone.',
    );
    if (flags.pair === 'held')
      paragraphs.push(
        'The one with the flame stayed where I laid it tonight. The other stays where I laid it in the summer of the builders.',
      );
    else if (flags.wentBack)
      paragraphs.push(
        'The one with the flame has stayed where I laid it tonight. The other was back by the wall before I was.',
      );
    else if (flags.confessed !== 'no') paragraphs.push('It is still knocking.');
    if (flags.leanSeen && !flags.ring)
      paragraphs.push(
        'It is always the same down there, in all three times. Only a hundred years from now the candle leans, and the lid lifts.',
      );
    if (flags.ring)
      paragraphs.push(
        'I have cut an empty ring in the stone with the flame. A hundred years from now the candle stands up straight.',
      );
    else {
      if (flags.thirdKnown)
        paragraphs.push(
          'There was a third stone. It has an empty ring cut in it. It is in the floor behind my garden door, with two props standing against it, and I put it there.',
        );
      else if (flags.placeSeen)
        paragraphs.push('There was a third stone by that wall. Somebody has had a use for it.');
      if (flags.chalk && !flags.thirdKnown)
        paragraphs.push(
          'The foreman has chalked on the inside of the cellar door. ONE UP FOR THE GARDEN DOOR. THE REST CAN STAY WHERE IT IS.',
        );
    }
    if (flags.quiet) paragraphs.push('Hester has put her foot down, and nothing answered.');
    else if (sealed(flags))
      paragraphs.push('I think that it has stopped. I ought to go down and see what the water says.');
  }

  const atHome = variant === 'now' && view === 'room';
  return {
    title: 'The tenth of November',
    paragraphs,
    ...(flags.quiet && !atHome ? { footer: 'The pen is upstairs, on the study table.' } : {}),
    action: { name: 'write', label: 'Write the page' },
  };
}
