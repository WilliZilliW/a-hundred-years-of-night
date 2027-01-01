import type { JournalPage } from '../../engine/play';
import type { State } from '../state';

/** Her book. Prices at one end, and at the other what there is no price for. */
export function journal({ flags }: State): JournalPage {
  const title = 'Hester\u2019s household book';
  const { watch } = flags;
  const first =
    '21 November. Candles 2 lb., 1s. 4d. Beef for broth, 9d. Found him at six on the 19th, on the grass, with the dog on his arm. He has not known me since.';
  if (watch === 'over')
    return {
      title,
      paragraphs: [
        first,
        '28 November. Goose fat, one pot, used up. The carrier, nothing. I did not go.',
        '2 December. Eggs, 6, and he ate one. I asked nine questions, and was answered. It is not he. It is not the wind either. It reads him, as far as I can understand, and it means well, and it has been here since October.',
        flags.advice === 'tell'
          ? 'It thinks that he ought to be told. I have said no, and I have written that down here as well, in case I was wrong.'
          : 'It thinks as I do, that he ought not to be told. So that is two against one, and the one is asleep.',
        flags.keySafe === 'no'
          ? 'The key of the great cellar is in the lake. I asked if nobody could get at it, and it put out the right candle.'
          : 'The key of the great cellar is in the lake, and nobody can get at it. I asked.',
        'A cup upside down on its saucer: that is how I shall know it from the other. I have turned it up again, and washed it.',
        '5 December. He woke, and was himself, and complained of the pillow. He asked if he had been talking. I said that he had been no trouble. H.',
      ],
      margin: ['Thank you for the water. And for the chair.'],
      footer: 'The next page is his again.',
      action: { name: 'turn-page', label: 'Turn the page' },
    };
  const paragraphs = [first];
  if (watch === 'first') {
    paragraphs.push(
      !flags.risen
        ? 'He lies with his eyes shut. I sit here and sew. Something knocks downstairs.'
        : 'He has got up. His eyes are open, and there is nobody behind them that I know.',
    );
    if (flags.ewer === 'carried') paragraphs.push('He has got hold of my ewer. I have let him keep it.');
    if (flags.hester === 'below')
      paragraphs.push(
        'He has put out my fire. I have gone down for wood, and I have left my book on the chair.',
      );
  } else {
    paragraphs.push(
      'The back door had stood open since the 19th. He can not have known it, and he sent me down to shut it. He looked at me, and it was not he.',
    );
    if (watch === 'second') {
      paragraphs.push(
        '28 November. I was going to leave him. I fell asleep in my chair, with the bolts drawn.',
      );
      if (flags.backDoor !== 'ajar')
        paragraphs.push(
          flags.backDoor === 'shut'
            ? 'My bag was in the kitchen, and the door was shut, and nothing held it.'
            : flags.backDoor === 'outer'
              ? 'Two of the bolts were home. The middle one sticks, and he had no strength. My goose fat was still in the study.'
              : 'I am on the stairs with the poker. He is standing between me and the door.',
        );
    } else
      paragraphs.push(
        '28 November. I was going to leave him. Something did his voice at the back door, and it was he, or what is in him, who had shut it. Then he stood aside for me.',
        flags.asked < 10
          ? '2 December. I have my book open on the table. I am going to ask it.'
          : '2 December. I have asked, and I have been answered. Now he ought to be in bed.',
      );
  }
  return { title, paragraphs };
}
