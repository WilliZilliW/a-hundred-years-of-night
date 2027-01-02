import type { Line, TalkDef, TalkOption } from '../../engine/core/types';
import type { HouseFlags, State } from '../state';
import { ways } from './rooms';

type Option = TalkOption<HouseFlags>;

const hester = (text: string): Line => ({ speaker: 'Hester', text });
const says = (...lines: (string | Line)[]): Line[] =>
  lines.map((line) => (typeof line === 'string' ? { text: line } : line));

/** What the player has advised her to do, when she asked at her table: to tell him, or not. */
const advised = (advice: HouseFlags['advice']) => (s: State) => s.flags.advice === advice;

const questions: Option[] = [
  { text: '\u201cWho ran up the blind?\u201d', when: advised('tell'), next: 'blind-tell' },
  { text: '\u201cWho ran up the blind?\u201d', when: advised('keep'), next: 'blind-keep' },
  { text: '\u201cWho ran up the blind?\u201d', when: advised('none'), next: 'blind-none' },
  { text: '\u201cThere was a bell.\u201d', when: advised('tell'), next: 'bell-tell' },
  { text: '\u201cThere was a bell.\u201d', when: advised('keep'), next: 'bell-keep' },
  { text: '\u201cThere was a bell.\u201d', when: advised('none'), next: 'bell-none' },
  { text: '\u201cArgus is dead.\u201d', next: 'argus' },
];
const comeIn: Option = { text: '\u201cCome in, Hester.\u201d', next: 'in' };
const options = [...questions, comeIn];

/** She stands outside, and the door is shut. She does not come in when it is shut. She has done it once. */
const morning: TalkDef<HouseFlags> = {
  start: 'tray',
  nodes: {
    tray: {
      lines: says(
        hester('There is tea. I am putting it down out here.'),
        'She does not put it down. I can hear that she does not.',
      ),
      options,
    },
    'blind-tell': {
      lines: says(
        hester('I did. Somebody asked me to.'),
        '\u201cWho?\u201d',
        hester('He has not told me what he is called. He has very good manners. I have had him to tea.'),
        'She says it in the voice in which she says what the butcher wants. I do not ask any further. I find that I had rather not know that she means it.',
      ),
      options,
    },
    'blind-keep': {
      lines: says(
        hester('It was morning. Somebody has to.'),
        '\u201cThe door was shut.\u201d',
        hester(
          'It was not. It was wide open, and there was a draught on the stairs that one could have hung washing in.',
        ),
        'That is all she says. She says it like somebody who has promised to say no more than that.',
      ),
      options,
    },
    'blind-none': {
      lines: says(
        hester('I did. You sat there with your eyes open, and looked at the blind as if it had been a view.'),
        hester('I thought you had better have the view.'),
      ),
      options,
    },
    'bell-tell': {
      lines: says(
        hester('There was, and I went.'),
        '\u201cThere is nobody in that room to ring it.\u201d',
        hester('No. And you were sitting down here in your chair. That is how I knew who it was.'),
        'I turn this over, and it is the same on both sides.',
      ),
      options,
    },
    'bell-keep': {
      lines: says(
        hester('The wind.'),
        'There has been no wind. The trees stand in the garden as if they had been drawn there.',
        hester('Well, I know that. You asked what it was, and I have told you what I say.'),
      ),
      options,
    },
    'bell-none': {
      lines: says(
        hester('So I thought. I was on my way up to look. And your door stood open.'),
        hester('You never leave it open. So I thought that I had better see who had.'),
      ),
      options,
    },
    argus: {
      lines: says(
        'It is quiet out there. Then a tray is put down after all.',
        hester('I know. I saw it when I went to the window. I did not like to touch it.'),
        '\u201cNobody is to touch it. Let him lie where he is.\u201d',
        hester('I had not meant to sweep him up.'),
        'I have heard her cry only once before, and that was through a door as well.',
      ),
      options,
    },
    in: {
      lines: says(
        hester('The door is shut.'),
        '\u201cIt is not shut for you.\u201d',
        'For some time nothing comes at all. One could believe that she had gone.',
      ),
      options: [
        {
          text: 'Get up, and open it.',
          run: (turn) => {
            turn.cue('opens-for-her');
            turn.set({ homeDoor: 'ajar' });
            turn.say(
              'I open it. She stands there with the tray, and has put on her good collar, at half past eight in the morning.',
              'She comes in. She sets down the tray where there is room for it, and she looks at the heap, and then at me. She does not say anything about my eyes.',
              'We drink it standing. It is nearly cold. I have not had anything so good since October.',
              'Then she goes, and leaves the door open behind her, and I leave it open.',
            );
          },
        },
      ],
    },
  },
};

/** He has no feet, and has only to want to be somewhere. But the door he can open, and that is another thing. */
const way = (line: string, to: Option[]): TalkDef<HouseFlags> => ({
  start: 'where',
  nodes: { where: { lines: [{ text: line }], options: to } },
});
const toKitchen: Option = { text: 'Down to the kitchen.', run: ways.kitchen };
const toGuest: Option = { text: 'Up to the empty bedroom.', run: ways.guest };
const toHers: Option = { text: 'Up to Hester\u2019s room.', run: ways.hers };
const toStudy: Option = { text: 'Back to the man in the chair.', run: ways.study };
const stay: Option = { text: 'Stay here.' };

export const talks: Record<string, TalkDef<HouseFlags>> = {
  morning,
  'door-shut': way('It is shut. That does not keep me in. I have only to want to be on the other side.', [
    toKitchen,
    toGuest,
    toHers,
    { text: 'Lay my hand on the latch, and open it.', run: ways.open },
    stay,
  ]),
  'door-open': way('It stands wide open. Behind it are the passage, and the stairs, and the dark.', [
    toKitchen,
    toGuest,
    toHers,
    { text: 'Shut it.', run: ways.shut },
    stay,
  ]),
  upstairs: way('There is no light on the stairs, and I do not need any.', [toHers, toGuest, toStudy, stay]),
  'from-guest': way('The stairs go down to her floor, and to mine, and to the kitchen.', [
    toHers,
    toStudy,
    toKitchen,
    stay,
  ]),
  'from-hers': way('The stairs.', [toGuest, toStudy, toKitchen, stay]),
};
