import type { JournalPage } from '../../engine/play';
import type { State } from '../state';
import { crept, grown, hung, ready } from './state';

/** The page of the eleventh of November. It grows with what he has found out. */
export function journal({ flags, variant, view }: State): JournalPage {
  if (flags.eleventhWritten)
    return {
      title: 'The eleventh of November',
      paragraphs: [
        'It came tonight, at three places. It went away from all of them.',
        'The stone over the garden door fell on whatever was standing under it. I do not understand how it can have come loose, unless somebody had it laid on lead. My sister has shelled her peas under it for eleven summers.',
        'The pipe is down, and her rose with it. It had grown in behind the irons. She says that it will come again from the root.',
        flags.confessed === 'told'
          ? 'It called to her from the yard, in my voice, that I had fallen. I had told her what it was like, and she was not surprised. She did not open.'
          : 'It called to her from the yard, in my voice, that I had fallen. She drew two bolts before she heard the bell. I ought to have told her more, the other night, than that I had been looking at the wine.',
        'Nineteen times she has gone up to that room, because a bell rang. I never knew. I should have liked to be somebody who would have known.',
      ],
      margin: ['It was I who rang.'],
      footer: 'The next page is still blank. This is where the fourth chapter ends.',
    };

  const paragraphs = ['It has been quiet under the floor since last night. Now there is wind.'];
  if (!flags.eveMet)
    paragraphs.push(
      'Somebody came to the back door this afternoon, and went away again. I ought to go down and ask.',
    );
  else
    paragraphs.push(
      flags.agreed
        ? 'Hester is sitting with her back against the back door. If the bell rings three times, I am upstairs, whatever she hears from outside.'
        : 'Hester thinks that it will try all the ways in tonight. She has taken the back door. I have the rest.',
    );
  if (crept(flags))
    paragraphs.push(
      'The stone over the garden door was laid on lead. It has come out over the edge by the breadth of my hand.',
    );
  else if (flags.doorSeen)
    paragraphs.push(
      'A hundred years from now the garden door has gone in at the top, above my boards. Last night it had not.',
    );
  if (grown(flags))
    paragraphs.push('The rose has got in behind the rainwater pipe. One push, and it will all go down.');
  else if (flags.glassSeen)
    paragraphs.push('The window of the empty bedroom will be broken in. They must have climbed.');
  if (!flags.agreed && flags.openSeen)
    paragraphs.push(
      'The back door will be opened, from inside. Nobody will break it. I have to find out what she will hear.',
    );
  if (hung(flags) && !flags.agreed)
    paragraphs.push(
      'There has always been a bell over the back door. I hung it there today, eleven years ago.',
    );
  if (flags.night === 'none')
    paragraphs.push(
      ready(flags)
        ? 'I think that we are ready. It will come when I sit down in my chair.'
        : 'It will come when I sit down in my chair. I am in no hurry to sit down.',
    );
  else if (flags.night === 'over')
    paragraphs.push('It is over. She is asleep in her chair, and I have not woken her.');
  else paragraphs.push('The wind has dropped.');

  const atHome = variant === 'now' && view === 'room';
  return {
    title: 'The eleventh of November',
    paragraphs,
    ...(flags.night === 'over' && !atHome ? { footer: 'The pen is downstairs, on the study table.' } : {}),
    action: { name: 'write', label: 'Write the page' },
  };
}
