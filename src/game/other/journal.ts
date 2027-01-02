import type { JournalPage } from '../../engine/play';
import type { State } from '../state';
import { below } from './state';

export function journal({ flags }: State): JournalPage {
  if (flags.seventeenthWritten)
    return {
      title: 'The seventeenth of December',
      paragraphs: [
        'I have been away, and I have been sitting in my chair. Both are true, and I have stopped minding that.',
        'There is another house. It stands where there is nothing else, and it is this one. What was done to mine has been done to it. I have knocked at my own door there, and looked in at my own window, and I have begged my own pardon.',
        'Somebody rang, and Hester came. She says so herself. She came in through that door, which I have asked her for eleven years to let alone, and she ran up the blind. I do not think that I have ever thanked her for anything. I did it standing, and with a cup in my hand, and I did it badly.',
        'Argus is dead. He is all that I have brought back with me. Nobody is to sweep there.',
        'There was something else on the stairs. It was behind her, and it had come up from below. I have not told her. It was in the other house. But I have seen now how far it is from that one to this.',
      ],
      margin: ['She heard.'],
      footer: 'The next page is from the 20th. It begins with a list of tools.',
      action: { name: 'turn-page', label: 'Turn the page' },
    };
  if (flags.other === 'home')
    return {
      title: 'The seventeenth of December',
      paragraphs: [
        'It is morning. The blind is up, and I did not do that.',
        ...(flags.heap ? ['Argus.'] : []),
      ],
    };
  const paragraphs = [
    'There is no date on this page. It has not been written with a pen. The letters stand in the paper as if they had been under it all the time.',
    flags.other === 'front'
      ? 'I stand before my own house, and it is green, and nobody opens.'
      : 'I am in my own house. I am sitting in my chair, and I am standing behind it. I have to be waked, and I can not do it.',
  ];
  if (flags.metHimself)
    paragraphs.push(
      'My hands can do whatever they have done before, and nothing else. They have done more than I knew.',
    );
  if (below(flags))
    paragraphs.push(
      'Hester is up. I have put out her fire. She is in the kitchen now, and that is where the bell hangs.',
    );
  if (flags.blamedWind && !flags.asksWhere)
    paragraphs.push(
      'She took the bell for the wind. There is some way of saying that it is not the wind, and I do not know it.',
    );
  if (flags.asksWhere) paragraphs.push('She has written on the kitchen wall: WHERE IS HE?');
  if (flags.wentPast && flags.greenDoor === 'shut')
    paragraphs.push('She stood outside this room, and did not come in, because the door is shut.');
  return { title: 'No date', paragraphs };
}
