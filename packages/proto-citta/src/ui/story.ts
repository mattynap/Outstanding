import type { StoryPanel } from '../view/storyView';
import { button, el } from './dom';

/** Il pannello della scena: titolo in alto, centro libero (si vede il canvas), battuta e risposte in basso. */
class StoryUi {
  private root = el('div', 'story');
  private titleEl = el('h2', 'story-title');
  private card = el('div', 'story-card');

  onNext: () => void = () => {};
  onChoose: (index: number) => void = () => {};
  onDone: () => void = () => {};

  constructor() {
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-live', 'polite');
    this.root.append(el('div', 'story-top', this.titleEl), el('div', 'story-gap'), this.card);
    this.root.hidden = true;
    document.getElementById('ui')!.append(this.root);
  }

  get open(): boolean {
    return !this.root.hidden;
  }

  show(panel: StoryPanel): void {
    this.root.hidden = false;
    this.titleEl.textContent = panel.title;
    this.root.setAttribute('aria-label', panel.title);
    const parts: Node[] = [
      el('div', 'story-speaker', panel.speaker),
      el('p', 'story-line', panel.line),
    ];
    if (panel.effects) parts.push(el('p', 'story-effects', panel.effects));
    if (panel.choices) {
      const buttons: HTMLButtonElement[] = [];
      for (const c of panel.choices) {
        const b = button('btn story-choice', c.label, () => {
          for (const x of buttons) x.disabled = true;
          this.onChoose(c.index);
        });
        buttons.push(b);
        parts.push(b);
      }
    } else if (panel.button) {
      // Il pulsante di chiusura è quello della reazione: il solo che non apre un passo nuovo.
      const done = panel.effects !== undefined;
      parts.push(
        button('btn btn-main story-next', panel.button, () =>
          done ? this.onDone() : this.onNext(),
        ),
      );
    }
    this.card.replaceChildren(...parts);
    this.card.querySelector('button')?.focus({ preventScroll: true });
  }

  hide(): void {
    this.root.hidden = true;
    this.card.replaceChildren();
  }
}

export const storyUi = new StoryUi();
