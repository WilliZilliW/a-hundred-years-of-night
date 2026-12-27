import './engine/engine.css';
import { play } from './engine/play';
import { presentation } from './game/presentation';
import { house } from './game/rules';

const running = await play(house, presentation, document.querySelector('#app') as HTMLElement);

// The scripts in tools/ play the published game too, and look at its state through this.
Object.assign(window, { running });
