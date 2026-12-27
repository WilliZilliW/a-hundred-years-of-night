import { el } from './dom';

/** A page on top of the game: settings, a journal, the opening screen. Only one at a time. */
export class Panels {
  readonly root = el('div', { class: 'panels' });
  private closeCurrent?: () => void;

  constructor(private readonly behind: () => HTMLElement[]) {}

  get open(): boolean {
    return this.closeCurrent !== undefined;
  }

  show(options: { label: string; className: string; body: Node; closable?: boolean; onClose?: () => void }): {
    close: () => void;
  } {
    this.closeCurrent?.();
    const before = document.activeElement as HTMLElement | null;
    const close = () => {
      if (this.closeCurrent !== close) return;
      this.closeCurrent = undefined;
      panel.remove();
      for (const node of this.behind()) node.removeAttribute('inert');
      before?.focus?.({ preventScroll: true });
      options.onClose?.();
    };
    const closable = options.closable !== false;
    const panel = el(
      'div',
      {
        class: `panel ${options.className}`,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': options.label,
      },
      options.body,
      closable && el('button', { type: 'button', class: 'close', 'aria-label': 'Close', click: close }, '×'),
    );
    panel.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && closable) {
        event.stopPropagation();
        close();
      }
    });
    panel.addEventListener('pointerdown', (event) => {
      if (event.target === panel && closable) close();
    });
    for (const node of this.behind()) node.setAttribute('inert', '');
    this.closeCurrent = close;
    this.root.replaceChildren(panel);
    (panel.querySelector<HTMLElement>('[autofocus], button, input') ?? panel).focus({ preventScroll: true });
    return { close };
  }

  close(): void {
    this.closeCurrent?.();
  }
}
