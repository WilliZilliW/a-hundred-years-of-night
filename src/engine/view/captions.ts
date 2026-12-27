import type { Line } from '../core/types';
import { el } from './dom';

/** Spoken lines, choices in a conversation and descriptions of sounds. */
export class Captions {
  private readonly speaker = el('span', { class: 'speaker' });
  private readonly text = el('span', { class: 'text' });
  private readonly more = el('span', { class: 'more', 'aria-hidden': 'true' }, '▾');
  private readonly options = el('div', { class: 'options' });
  private readonly line = el(
    'div',
    { class: 'line', 'aria-live': 'polite', hidden: true },
    this.speaker,
    this.text,
    this.more,
  );
  private readonly sound = el('div', { class: 'sound', 'aria-live': 'polite', hidden: true });
  readonly root = el('div', { class: 'captions' }, this.sound, this.line, this.options);
  private next?: () => void;
  private soundTimer = 0;
  private soundSince = 0;
  soundsOn = true;

  /** Shows a line and waits until the player moves on. */
  say(line: Line): Promise<void> {
    this.put(line, true);
    return new Promise((done) => {
      this.next = done;
    });
  }

  /** Shows a line without waiting. It stays until something replaces it. */
  leave(line: Line): void {
    this.put(line, false);
  }

  /** Returns true if a line was waiting for the player. */
  advance(): boolean {
    const next = this.next;
    this.next = undefined;
    next?.();
    return next !== undefined;
  }

  get waiting(): boolean {
    return this.next !== undefined;
  }

  /** Makes room for the next action. A sound that has just been described stays readable. */
  clear(): void {
    this.line.hidden = true;
    if (performance.now() - this.soundSince > 2000) this.sound.hidden = true;
  }

  choose(options: string[], pick: (index: number) => void): void {
    this.options.replaceChildren(
      ...options.map((text, i) => el('button', { type: 'button', click: () => pick(i) }, text)),
    );
    if (options.length > 0) this.more.hidden = true;
    (this.options.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true });
  }

  /** Describes a sound, for players who cannot hear it. */
  describe(text: string, ms = 3500): void {
    if (!this.soundsOn) return;
    window.clearTimeout(this.soundTimer);
    this.sound.textContent = `[${text}]`;
    this.sound.hidden = false;
    this.soundSince = performance.now();
    this.soundTimer = window.setTimeout(() => {
      this.sound.hidden = true;
    }, ms);
  }

  private put(line: Line, waits: boolean): void {
    this.speaker.textContent = line.speaker ?? '';
    this.speaker.hidden = !line.speaker;
    this.text.textContent = line.text;
    this.more.hidden = !waits;
    this.line.hidden = false;
  }
}
