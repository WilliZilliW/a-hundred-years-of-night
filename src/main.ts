import './engine/engine.css';
import { play } from './engine/play';
import { presentation } from './game/study/presentation';
import { study } from './game/study/rules';

const running = await play(study, presentation, document.querySelector('#app') as HTMLElement);

if (import.meta.env.DEV) Object.assign(window, { running });
