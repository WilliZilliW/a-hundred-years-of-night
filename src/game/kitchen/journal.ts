import type { JournalPage } from '../../engine/play';
import type { State } from '../state';
import { heardVoice, leaded, wished } from './state';

/** The page of the ninth of November. It grows with what he has found out. */
export function journal({ flags, variant, view }: State): JournalPage {
  if (flags.ninthWritten)
    return {
      title: 'The ninth of November',
      paragraphs: [
        'It is my sister\u2019s birthday. She is sixty-eight. I wished her many happy returns tonight, eleven years ago, and she has had the good of it ever since.',
        'The bar in the buttery window stands in lead. I burnt my thumb on it. The scar is old.',
        flags.voice === 'answered'
          ? 'Something in the buttery asked me whether it was I, and I said yes. I was surer of it before I had said it.'
          : 'Something in the buttery asked me whether it was I. I did not answer. I should have liked to know what I would have said.',
        'She says that somebody goes about the house at night in my coat. She does not mind what is at the windows. It is the floor that she does not like.',
      ],
      margin: ['I only looked at the lamp because it was lit.'],
      footer: 'The next page is still blank. This is where the second chapter ends.',
    };

  const paragraphs = [
    'I have slept the day away in my chair. The garden door has held. The clock is ticking, and it still goes to its three marks.',
  ];
  if (!flags.kitchenMet)
    paragraphs.push(
      'Somebody went past my door just now, and down. A bolt was drawn in the kitchen, and then another.',
    );
  else if (!flags.bolted)
    paragraphs.push('The back door is hanging on one bolt, and somebody has shut herself in the buttery.');
  else if (!flags.hesterOut)
    paragraphs.push('The back door is bolted. Hester has shut herself in the buttery.');
  if (!flags.hesterOut) {
    if (leaded(flags))
      paragraphs.push(
        'The middle bar of the buttery window stands in lead. I have seen to that, eleven years ago.',
      );
    else if (flags.barMet && flags.barSeen)
      paragraphs.push(
        'The middle bar of the buttery window turns in its hole, and she is holding it. In the end it will lie on the slab. The two beside it are set in lead, and they will stand.',
      );
    else if (flags.barMet)
      paragraphs.push(
        'The middle bar of the buttery window turns in its hole, and she is holding it with both hands.',
      );
    else if (flags.barSeen)
      paragraphs.push(
        'A hundred years from now the middle bar of the buttery window has come out of the wall. The two beside it are set in lead, and stand.',
      );
    if (wished(flags))
      paragraphs.push(
        'It is on the wall by the hearth, in my hand. It has been there since before she saw the house.',
      );
    else if (flags.told)
      paragraphs.push(
        'I have told her that it is her birthday. It was eleven years late. She says that the first year would have done.',
      );
    else if (flags.dayKnown)
      paragraphs.push(
        'It is her birthday. It has been her birthday every year, and every year she has written down that I did not say so.',
      );
    else if (flags.dayMet)
      paragraphs.push('She asked me what day it is. I gave her the date. It was not what she wanted.');
  } else if (!heardVoice(flags)) {
    paragraphs.push('Hester is sitting by the fire. There are two cups.');
    if (!flags.barred) paragraphs.push('I should bar the buttery door before I come up.');
  } else paragraphs.push('Something in the buttery has learnt her voice.');

  const atHome = variant === 'now' && view === 'room';
  return {
    title: 'The ninth of November',
    paragraphs,
    ...(heardVoice(flags) && !atHome ? { footer: 'The pen is upstairs, on the study table.' } : {}),
    action: { name: 'write', label: 'Write the page' },
  };
}
