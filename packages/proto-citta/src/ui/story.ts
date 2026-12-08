import type { StoryPanel } from '../view/storyView';
import { button, el } from './dom';

/** Lo spazio libero fra titolo e scheda, in pixel CSS: lì si vede la stanza. */
export interface StoryGap {
  top: number;
  bottom: number;
}

/** Il pannello della scena: titolo in alto, centro libero (si vede il canvas), battuta e risposte in basso. */
class StoryUi {
  private root = el('div', 'story');
  private titleEl = el('h2', 'story-title');
  private gap = el('div', 'story-gap');
  private card = el('div', 'story-card');

  onNext: () => void = () => {};
  onChoose: (index: number) => void = () => {};
  onDone: () => void = () => {};

  constructor() {
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-live', 'polite');
    this.root.append(el('div', 'story-top', this.titleEl), this.gap, this.card);
    this.root.hidden = true;
    // Il fuoco va alla scheda, non alla prima risposta: nessuna risposta sembra già scelta.
    this.card.tabIndex = -1;
    document.getElementById('ui')!.append(this.root);
  }

  get open(): boolean {
    return !this.root.hidden;
  }

  show(panel: StoryPanel): void {
    this.render(panel);
    this.card.focus({ preventScroll: true });
  }

  /**
   * Lo spazio libero più stretto fra i pannelli dati: la stanza si sistema una volta sola e non
   * salta da un passo all'altro. Tutto avviene prima del disegno, e alla fine il pannello a schermo
   * torna quello di prima con gli stessi nodi: un ridimensionamento (su iOS anche la barra
   * dell'indirizzo che si ritira) non perde un tocco in corso né riattiva un pulsante già premuto.
   */
  measure(panels: readonly StoryPanel[]): StoryGap {
    const saved = {
      hidden: this.root.hidden,
      title: this.titleEl.textContent,
      label: this.root.getAttribute('aria-label'),
      children: [...this.card.childNodes],
      scroll: this.card.scrollTop,
      focus: document.activeElement,
    };
    // Si misura col vuoto elastico: lo spazio riservato alla stanza lo fissa solo `reserve`.
    this.gap.style.flex = '';
    let gap: StoryGap = { top: 0, bottom: window.innerHeight };
    for (const p of panels) {
      this.render(p);
      const r = this.gap.getBoundingClientRect();
      gap = { top: Math.max(gap.top, r.top), bottom: Math.min(gap.bottom, r.bottom) };
    }
    this.root.hidden = saved.hidden;
    this.titleEl.textContent = saved.title;
    if (saved.label === null) this.root.removeAttribute('aria-label');
    else this.root.setAttribute('aria-label', saved.label);
    this.card.replaceChildren(...saved.children);
    this.card.scrollTop = saved.scroll;
    // Staccare i nodi toglie il fuoco: chi usa la tastiera lo ritrova sullo stesso pulsante.
    const f = saved.focus;
    if (f instanceof HTMLElement && f !== document.activeElement && this.card.contains(f))
      f.focus({ preventScroll: true });
    return gap;
  }

  /**
   * Fissa lo spazio della stanza sotto il titolo: la scheda le sta subito sotto, e il vuoto che
   * avanza finisce in fondo invece di dividersi sopra e sotto la stanza.
   */
  reserve(height: number): void {
    this.gap.style.flex = `0 0 ${height}px`;
  }

  private render(panel: StoryPanel): void {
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
      const done = panel.final === true;
      const b = button('btn btn-main story-next', panel.button, () => {
        // Un solo passo per pulsante, anche col doppio tocco.
        b.disabled = true;
        if (done) this.onDone();
        else this.onNext();
      });
      parts.push(b);
    }
    this.card.replaceChildren(...parts);
  }

  hide(): void {
    this.root.hidden = true;
    this.card.replaceChildren();
  }
}

export const storyUi = new StoryUi();
