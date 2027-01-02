import { question } from './household/questions';
import { below } from './other/state';
import { roomOf, type State } from './state';

/** How strong the two candles and the fire are in themselves, before anything comes near them. */
export interface Own {
  a: number;
  b: number;
  fire: number;
}

const LIT: Own = { a: 1, b: 1, fire: 1 };

/** Which of the lights in a room are lit. On most evenings all of them are. */
export function strengths({ view, flags }: State): Own {
  const room = roomOf(view);
  // The sun that is left does not go anywhere, and is in the picture as it stands.
  if (room === 'run') return { a: 0, b: 0, fire: 0 };
  // `b` is the light that Hester has with her at home: her fire, and then the candle with which she goes down.
  // By day, and in the last night, all of them are as they should be.
  if (room === 'steps') return LIT;
  if (room === 'other') {
    const here =
      view === 'gfront' || (view === 'ghers' && !below(flags)) || (view === 'gkitchen' && below(flags));
    return { a: 1, b: here ? 1 : 0, fire: 1 };
  }
  if (flags.chapter === 7) {
    if (room === 'shore') return { a: 0, b: 0, fire: 0 };
    // Their light outlives them a little, or the last of the room could not be seen.
    if (flags.mist === 'rising')
      return {
        a: flags.candlesGone ? 0.4 : 1,
        b: flags.candlesGone ? 0.4 : 1,
        fire: flags.hearthGone ? 0.35 : 1,
      };
  }
  if (flags.chapter === 6) {
    // Nobody is up. There is the candle that he carries, what is left of the fires, and in the end Hester's candle.
    if (room === 'study') return { a: 0, b: 0, fire: 1 };
    if (room === 'kitchen') return { a: 1, b: flags.backDoor === 'home' ? 1 : 0, fire: 0.85 };
    if (flags.hester === 'below') return { ...LIT, fire: 0 };
    // She blew out the candles on the table when she had asked enough.
    if (flags.watch === 'over' || (flags.watch === 'third' && !question(flags.asked)))
      return { ...LIT, a: 0 };
  }
  return LIT;
}
