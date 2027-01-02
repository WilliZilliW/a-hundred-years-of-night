import type { Point2 } from '../layout';

/** How far somebody who pulls can move it, in units of the picture, and how much of each pull arrives. */
const REACH = 64;
const GIVES = 0.3;
/** How quickly it goes back to what it was doing, in seconds. */
const BACK = 0.55;

const OPEN_HAND =
  '<path d="M11 28v-6l-5-6c-1-2 1-3 2-2l4 3V6c0-2 3-2 3 0v8-10c0-2 3-2 3 0v10-9c0-2 3-2 3 0v10-6c0-2 3-2 3 0v11l-3 8z" fill="none"/>';
const GO_ON = '<path d="M7 34l9 7 9-7" fill="none"/>';

/** Whether the player has asked to skip the whole scene, and not only hurried it. The engine marks the stage for that. */
export const skipsAll = (stage: HTMLElement): boolean => stage.classList.contains('skipping');

const ease = (t: number): number => t * t * (3 - 2 * t);

/**
 * The cursor, for as long as it is not the player who moves it. The real one is hidden, and this one is put in its place. It
 * can be pulled at, and gives a little, and goes on. Nothing depends on how hard anybody pulls.
 */
export class Hand {
  private readonly real: HTMLElement | null;
  private readonly root = document.createElement('div');
  private readonly shape = document.createElement('div');
  private readonly label = document.createElement('div');
  private at: Point2;
  private pull: Point2 = [0, 0];
  private last?: Point2;
  private frame = 0;
  private time = 0;
  private way?: { from: Point2; to: Point2; bend: number; ms: number; passed: number; done: () => void };
  /** It trembles, and more so the harder it has to work. */
  private strain = 0;
  /** As far as it can get from the chair. */
  private tether?: { to: Point2; long: number };

  constructor(
    private readonly stage: HTMLElement,
    from: Point2,
  ) {
    this.real = stage.parentElement?.querySelector<HTMLElement>('.cursor') ?? null;
    const box = stage.getBoundingClientRect();
    const seen = this.real?.hidden === false ? this.real.style.transform.match(/-?[\d.]+/g) : null;
    const unit = box.width / 1920;
    // It begins where the cursor of the player is, if there is one.
    this.at = seen
      ? [(Number(seen[0]) - box.left) / unit, (Number(seen[1]) - box.top) / unit]
      : ([...from] as Point2);
    this.root.className = 'cursor taken';
    this.root.setAttribute('aria-hidden', 'true');
    this.shape.className = 'shape';
    this.label.className = 'label';
    this.label.hidden = true;
    this.root.append(this.shape, this.label);
    this.rest(false);
    stage.parentElement?.append(this.root);
    if (this.real) this.real.style.visibility = 'hidden';
    window.addEventListener('pointermove', this.pulls);
    this.frame = requestAnimationFrame(this.step);
  }

  /** Lets go. The cursor is the player's again, and is where the mouse is. */
  release(): void {
    cancelAnimationFrame(this.frame);
    window.removeEventListener('pointermove', this.pulls);
    this.way?.done();
    this.way = undefined;
    this.root.remove();
    if (this.real) this.real.style.visibility = '';
  }

  /** Whether it waits, so that a click anywhere moves the text on. */
  rest(waits: boolean): void {
    this.shape.innerHTML = `<svg viewBox="0 0 32 44">${OPEN_HAND}${waits ? GO_ON : ''}</svg>`;
  }

  names(label: string): void {
    this.label.textContent = label;
    this.label.hidden = label === '';
  }

  strains(much: number): void {
    this.strain = much;
  }

  ties(to: Point2 | undefined, long = 0): void {
    this.tether = to && { to, long };
  }

  /** Goes there. It does not hurry, and it does not lose its way. */
  to(to: Point2, ms: number, bend = 0.12): Promise<void> {
    this.way?.done();
    this.way = undefined;
    if (skipsAll(this.stage)) {
      this.at = to;
      return Promise.resolve();
    }
    return new Promise((done) => {
      this.way = { from: this.at, to, bend, ms, passed: 0, done };
    });
  }

  private readonly pulls = (event: PointerEvent): void => {
    const unit = this.stage.getBoundingClientRect().width / 1920;
    if (this.last) {
      const [x, y] = [event.clientX - this.last[0], event.clientY - this.last[1]];
      this.pull = [this.pull[0] + (x / unit) * GIVES, this.pull[1] + (y / unit) * GIVES];
      const far = Math.hypot(...this.pull);
      if (far > REACH) this.pull = [(this.pull[0] * REACH) / far, (this.pull[1] * REACH) / far];
    }
    this.last = [event.clientX, event.clientY];
  };

  private readonly step = (now: number): void => {
    const passed = Math.min(now - (this.time || now), 100);
    this.time = now;
    const { way } = this;
    if (way) {
      way.passed += passed;
      const t = ease(Math.min(way.passed / way.ms, 1));
      const [dx, dy] = [way.to[0] - way.from[0], way.to[1] - way.from[1]];
      const side = Math.sin(Math.PI * t) * way.bend;
      this.at = [way.from[0] + dx * t - dy * side, way.from[1] + dy * t + dx * side];
      if (way.passed >= way.ms || skipsAll(this.stage)) {
        this.at = way.to;
        this.way = undefined;
        way.done();
      }
    }
    const back = Math.exp(-passed / (BACK * 1000));
    this.pull = [this.pull[0] * back, this.pull[1] * back];
    this.draw(now / 1000);
    this.frame = requestAnimationFrame(this.step);
  };

  private draw(seconds: number): void {
    const box = this.stage.getBoundingClientRect();
    const unit = box.width / 1920;
    const shiver = 0.8 + this.strain * 5;
    let x = this.at[0] + this.pull[0] + Math.sin(seconds * 31) * shiver * 0.5;
    let y = this.at[1] + this.pull[1] + Math.sin(seconds * 23 + 1) * shiver * 0.5;
    if (this.tether) {
      const [tx, ty] = this.tether.to;
      const far = Math.hypot(x - tx, y - ty);
      if (far > this.tether.long) {
        x = tx + ((x - tx) * this.tether.long) / far;
        y = ty + ((y - ty) * this.tether.long) / far;
      }
    }
    this.root.style.transform = `translate(${box.left + x * unit}px, ${box.top + y * unit}px)`;
    this.root.classList.toggle('near-right', x > 1440);
  }
}
