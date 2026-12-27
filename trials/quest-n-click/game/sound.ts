import type { AudioDef, Cond, ScoreDef, ScoreState } from '@quest-n-click/engine/content';
import { all, any, is, not, presence, stopped, VIEWS } from './kit';

/** All made by `tools/sounds.py` of our own game. `tools/assets.mjs` cuts the loops to one length. */

const EFFECTS = [
  'latch',
  'bend',
  'clock-stops',
  'clock-runs',
  'clock-forward',
  'clock-back',
  'stone-falls',
  'rust',
  'creak',
  'door-leans',
  'chair',
  'blind',
  'wall-groans',
  'stone-scrape',
  'set-stone',
  'paper',
  'locked',
  'unlock',
  'take-planks',
  'skid',
  'boards',
  'prop',
  'bolts-drawn',
  'blackout',
  'steps',
  'steps-away',
  'inner-door',
  'scare',
  'scare-soft',
  'long-push',
  'leaves',
  'pen',
];

const LOOP_SECONDS = 48;
const BPM = 120;

/** Decoded: three stems in stereo, four in mono, four bytes for each of 48 000 samples a second. */
const BYTES = (3 * 2 + 4) * 4 * 48_000 * LOOP_SECONDS;

const score = (stems: string[], states: ScoreState[]): ScoreDef => ({
  stems: Object.fromEntries(stems.map((stem) => [stem, `${stem}.mp3`])),
  bpm: BPM,
  beatsPerBar: 4,
  loop: [0, (LOOP_SECONDS * BPM) / 60 / 4],
  quantize: 'beat',
  fadeBeats: 2,
  pcmBytes: BYTES,
  states,
});

const seen = (time: string, view: string): Cond => ({ room: `${view}-${time}` });
const breathing = any(is('pressure', 3), is('pressure', 4));

/** The tool can only turn a sound on and off, so what is near and what is far are two recordings. */
function tonight(): ScoreState[] {
  const out: ScoreState[] = [{ if: 'hush', stems: [] }];
  for (const place of ['clock', 'door', 'far'] as const)
    for (const ticks of [true, false])
      for (const breath of [true, false])
        for (const watched of [true, false]) {
          const here =
            place === 'far'
              ? any(...VIEWS.filter((v) => v === 'room' || v === 'cabinet').map((v) => seen('now', v)))
              : seen('now', place);
          out.push({
            if: all(
              here,
              ticks ? not(stopped) : stopped,
              breath ? breathing : not(breathing),
              watched ? presence : not(presence),
            ),
            stems: [
              'wind',
              'fire',
              ...(ticks ? [place === 'clock' ? 'clock-near' : 'clock'] : []),
              ...(breath ? [place === 'door' ? 'breath-near' : 'breath'] : []),
              ...(watched ? ['presence'] : []),
            ],
          });
        }
  return out;
}

export const audio: AudioDef = {
  music: { tonight: 'tonight.mp3', noon: 'noon.mp3', grey: 'grey.mp3' },
  sfx: Object.fromEntries(EFFECTS.map((id) => [id, `${id}.mp3`])),
  scores: {
    tonight: score(
      ['wind', 'fire', 'clock', 'clock-near', 'breath', 'breath-near', 'presence'],
      tonight(),
    ),
  },
  maxDecodedMB: 160,
};
