import { apart } from '../../engine/core/apart';
import type { HouseTurn } from '../state';
import { below, OTHER, ready } from './state';

/** The ninth page. It has no date, and it does not begin anywhere. */
export function openNinth(turn: HouseTurn): void {
  turn.cue('page-turns');
  for (const item of turn.state.items) turn.drop(item);
  turn.set({ ...OTHER, chapter: 9, other: 'front', sixteenthWritten: true });
  turn.go({ view: 'gfront', variant: 'now' });
  turn.cue('page-opens');
  turn.tell(
    'The sun went out as a lamp does that somebody carries into the next room. Then I stood nowhere.',
  );
  turn.say(
    'I do not know how long I drifted. I had no feet to be tired, and no watch. I was not afraid, and I remember that it surprised me a little.',
    'And then there was a plain, and a ring of red fire over it, and in the middle of the plain my house.',
    'It is my house. I have counted the windows. It is only that it is green, and that it glows.',
  );
}

/** Once he has knocked at his own door, and looked in at his own window, the other door opens by itself. */
export function perhapsOpen(turn: HouseTurn): void {
  const { knockedThere, lookedIn } = turn.state.flags;
  if (!knockedThere || !lookedIn) return;
  turn.cue('great-door');
  turn.tell('The great entrance opens, both halves of it, and without a sound. Nobody has touched it.');
  turn.say('I am afraid after all.', 'I do not go in. I am let in, as a draught is, and it shuts behind me.');
  turn.cue('into-the-dark');
  turn.tell('It is quite dark. A long way below me somebody laughs, and then it is as still as before.');
  turn.set({ other: 'inside' });
  turn.go({ view: 'gstudy' });
  turn.cue('white-haze');
  turn.tell('A door has opened somewhere. A white haze. And then a room that I know.');
  turn.say(
    'It is my study, in green stone. It is eleven o\u2019clock in it. In my chair there sits a man, and his eyes are open.',
    'I do not have to go round him to see who it is. I know that coat.',
  );
}

const FLOORS = [
  '',
  'Under the house somebody laughs. It is where the laughing comes from, and always has been.',
  'It laughs again, and it is nearer. That was in the great cellar, under the lid.',
  'That was behind the cellar door. It has not far to go now, and it is in no hurry.',
] as const;

/** Whatever he does here is heard. It comes one floor nearer, and it does nothing else. */
export function nearer(turn: HouseTurn): void {
  const next = Math.min(turn.state.flags.nearer + 1, 3) as 1 | 2 | 3;
  if (turn.state.flags.nearer === 3) return;
  turn.set({ nearer: next });
  turn.cue(`laughs-${next}`);
  turn.tell(FLOORS[next]);
}

/** She can not sleep in a cold room, and she can not make a fire with wet wood. */
export function putOut(turn: HouseTurn): void {
  turn.drop('green-ewer');
  turn.cue('her-fire-hisses');
  turn.set({ greenEwer: 'poured' });
  turn.tell(
    'Her fire goes out. It hisses, a long way off, and the last thing that was warm in here is grey.',
  );
  turn.say('It is water here as well. I had not been sure of that.');
  turn.cue('she-wakes');
  turn.tell('Somebody sits up in the dark, and says something short. Then bare feet, and a door.');
  turn.say(
    'I know what it was that she said. She has told me that she never says it.',
    'She is going down for dry wood. The bed is empty, and the quilt lies as she threw it.',
  );
  const { greenDoor, greenCup } = turn.state.flags;
  if (greenDoor === 'open') {
    turn.cue('shuts-it-gently');
    turn.set({ greenDoor: 'shut' });
    turn.tell('On her way she stops, and shuts a door, quite gently. That was my study.');
    turn.say('There is a draught when it stands open. She has told me so, for eleven years.');
  }
  if (greenCup === 'over') sheSeesIt(turn);
  nearer(turn);
}

/** A cup on its head is of no use to anybody. She sees it from the door. */
function sheSeesIt(turn: HouseTurn): void {
  turn.cue('she-stands-still');
  turn.tell('In the kitchen her light stands still. It stands still for a long time.');
  turn.cue('she-writes');
  turn.set({ asksWhere: true });
  turn.tell('Then a pencil goes over a wall. Three words, and a mark with a dot under it.');
}

export function turnCup(turn: HouseTurn): void {
  const over = turn.state.flags.greenCup === 'over';
  if (over) {
    turn.say('It stands on its head, and there it may stay. It has taken us long enough to agree on that.');
    return;
  }
  turn.cue('cup-turned');
  turn.set({ greenCup: 'over' });
  turn.say(
    'My hand takes it, and turns it over, and sets it down on its saucer on its head. I had not told it to. I should never have thought of it.',
    'It knows what it is doing. I have the feeling that it has done this before, and that somebody was looking on.',
  );
  if (below(turn.state.flags)) {
    sheSeesIt(turn);
    turn.say(
      'It has come out on the wall here as well, and it shines: WHERE IS HE?',
      'She is not asking me. I do not think that she knows that I am here. She is asking somebody whom she knows better.',
    );
  } else turn.say('Nobody has seen it. The kitchen is dark, and she is asleep two floors up.');
  nearer(turn);
}

export function openDoor(turn: HouseTurn): void {
  const { flags } = turn.state;
  turn.cue('inner-door-opens');
  turn.set({ greenDoor: 'open' });
  turn.say(
    'My hand knows this door better than any other thing in the house. It goes to the latch by itself. It stands open, and behind it is the passage.',
  );
  if (below(flags) && !flags.asksWhere) {
    turn.cue('she-comes-by');
    turn.tell('Steps in the passage, and a light with nobody to carry it. It stops outside.');
    turn.cue('shuts-it-gently');
    turn.set({ greenDoor: 'shut' });
    turn.tell('The door is shut again, slowly, and so gently that one could think one had been mistaken.');
    turn.vary('shuts-it', [
      [
        'She thought that it was the draught.',
        'So that is how it is. I open a door in this house, and it has opened in the other one.',
      ],
      'The draught again. She has shut that door after me for eleven years, and has never once looked in to see what I do behind it.',
    ]);
    return;
  }
  if (!below(flags))
    turn.say('Nobody comes to shut it. She is asleep. It will let in the cold, and he will not notice.');
  else
    turn.say(
      'I wait for her to come and shut it. She does not come. I think that she knows by now that it is not the draught.',
    );
  nearer(turn);
}

/** The bell hangs in the kitchen of both of them. What comes of it depends on who is there to hear it. */
export function ring(turn: HouseTurn): void {
  const { flags } = turn.state;
  turn.cue('rings-there');
  turn.tell(
    'Far below a bell rings, and under that one there is another, much further away, and it rings as well.',
  );
  if (!below(flags)) {
    turn.vary('rings-asleep', [
      [
        'I wait. Nothing. The kitchen is at one end of the house, and she sleeps at the other.',
        'The bell is well enough. There would have to be somebody in the kitchen.',
      ],
      'It rings in an empty kitchen. I might as well ring for the worms.',
    ]);
    return;
  }
  if (!flags.asksWhere) {
    turn.set({ blamedWind: true });
    turn.cue('her-voice-far');
    turn.vary('rings-wind', [
      [
        apart('Somebody says, as through a wall: \u201cThat is the wind. It rings when it likes.\u201d'),
        'It is Hester. She has sat down again.',
        apart('And then, more quietly: \u201cIf it is you, you know how to say so.\u201d'),
        'I do not know how to say so. I do not know whom she means, either.',
      ],
      [
        apart('\u201cYes, yes,\u201d somebody says, as through a wall. \u201cAnybody can ring.\u201d'),
        'She wants something that the wind would never think of.',
      ],
    ]);
    return;
  }
  if (!ready(flags)) {
    turn.set({ wentPast: true });
    turn.cue('her-steps-up');
    turn.tell(
      'Her light comes up, one floor and then the other. It stands in the door, and there is nobody under it.',
    );
    turn.cue('light-goes-down');
    turn.tell(
      'It looks into every corner, and through me. Then it goes down again. Outside the study it stops.',
    );
    turn.cue('her-voice-far');
    turn.vary('goes-past', [
      [
        apart(
          '\u201cHe has asked me never to come in when it is shut,\u201d says a voice, as through a wall.',
        ),
        'I have. I have asked her for eleven years, and she never once has. The light goes on, down to the kitchen.',
        'I should like to have some of that back.',
      ],
      [
        apart('\u201cIt is shut,\u201d says the voice. It sounds as if it would rather it were not.'),
        'She stands there for longer than the last time. Then she goes.',
      ],
    ]);
    return;
  }
  comesIn(turn);
}

/** Hers are first. They have always been first. It is only that he has never listened for them. */
function comesIn(turn: HouseTurn): void {
  turn.cue('she-runs');
  turn.tell(
    'She is on the stairs before it has stopped ringing. She is running. I have never heard her run.',
  );
  turn.cue('its-steps-up');
  turn.tell('And there is something else on the stairs, one floor below her, and it has more feet.');
  turn.say('I am back beside the chair. I do not know how. I have only wanted to be.');
  turn.go({ view: 'gstudy' });
  turn.cue('both-in-the-passage');
  turn.tell('There is her light, at the end of the passage. Behind it there is no light at all.');
  turn.say(
    'Hester, I say. Do not look round.',
    'She does not hear me. But she never does look round, when she is carrying something.',
  );
  turn.cue('over-the-threshold');
  turn.tell('Her steps come to the door. They have always stopped there. They do not stop.');
  turn.cue('everything-at-once');
  turn.tell(
    'A scream that is too loud to be heard, and everything that my hands have done, all in one look.',
  );
  turn.set({ other: 'home', homeDoor: 'closing' });
  turn.go({ view: 'dawn' });
  turn.cue('blind-runs-up');
  turn.tell('And a blind, running up.');
  turn.say(
    'I am sitting in my chair.',
    'It is my room, and it is brown, and dusty, and every single thing in it stands still. For a moment I think that I can see through it. Then I can not.',
  );
  turn.cue('door-shuts-at-home');
  turn.set({ homeDoor: 'shut' });
  turn.tell(
    'The door to the passage is being shut. I look at it, and it is shut, and perhaps it always was.',
  );
  turn.say('The blind is up. I did not do that.');
}

/** He has found him. Outside the door somebody has been standing for a while with a tray. */
export function findsHim(turn: HouseTurn): void {
  const { collar } = turn.state.flags;
  turn.set({ heap: true });
  turn.say(
    'Argus, I say. It is morning. Come, and I will let you out.',
    'He does not come. He is lying in the shadow of the table, where I can not see him from here. I get up, and hold on to the table, and go round it, and stoop down to him.',
  );
  turn.cue('silence');
  turn.tell('There is no dog. There is a little heap of grey dust, as long as he was.');
  turn.say(
    collar === 'alive'
      ? 'I put my hand in my waistcoat pocket, because I have to put it somewhere. There is a ring in it, of brass, worn thin on one side. He lifted his chin for me. That was not last night. That was in a year that never came.'
      : 'There is a ring in it, of brass, worn thin on one side. I know how it lies there. I have picked it up once already, in a year that never came.',
    'All of that has not happened. I know it has not. She has waked me, and it is the 17th of December, and nothing is gone.',
    'Only he.',
  );
  turn.cue('outside-the-door');
  turn.tell('Outside the door a cup stirs on its saucer. Somebody has been standing there for some time.');
  turn.talk('morning');
}
