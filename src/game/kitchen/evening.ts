import type { HouseTurn } from '../state';

/**
 * The second evening. What the first night left behind is put in one order here, whichever way it went, so that every
 * later chapter begins from one of very few houses.
 */
export function openSecond(turn: HouseTurn): void {
  const { alarm } = turn.state.flags;
  turn.cue('page-turns');
  turn.set({
    chapter: 2,
    rust: true,
    cabinetMet: true,
    floorMet: true,
    returned: true,
    restless: 0,
    bolts: 0,
    blind: 0,
    alarm: alarm === 'opened' ? 'opened' : 'gone',
  });
  turn.go({ view: 'room', variant: 'now' });
  turn.cue('page-opens');
  turn.tell('I wrote until it was light. Then I sat down for a minute, and now it is dark again.');
  turn.cue('steps-down');
  turn.tell('Somebody goes past my door, and down to the kitchen. They are trying not to be heard.');
  turn.cue('bolts-below');
  turn.tell('Below me a bolt is drawn, and then another. That is the back door.');
}
