import { session } from '../game/session';
import { tierOf } from '../sim/career/career';
import { STAGES, TIERS } from '../sim/career/content';
import { CITY_TEXT, moneyText, TIER_TEXT, TITLE_TEXT as T } from '../text/it';
import { button, el } from './dom';

const TROPHIES = STAGES.filter((s) => s.trophy).length;

/** La schermata del titolo: continua la carriera salvata o ne comincia una nuova. */
class TitleScreen {
  private root = el('div', 'title');
  private box = el('div', 'title-box');

  /** Chiamata dopo «nuova carriera»: chi disegna la città riporta il giocatore a casa. */
  onNew: () => void = () => {};
  /** Chiamata quando il titolo compare o scompare. */
  onToggle: () => void = () => {};

  constructor() {
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', T.name);
    this.root.append(this.box);
    this.root.hidden = true;
    document.getElementById('ui')!.append(this.root);
  }

  get open(): boolean {
    return !this.root.hidden;
  }

  show(): void {
    this.root.hidden = false;
    this.render(false);
    this.onToggle();
  }

  private hide(): void {
    this.root.hidden = true;
    this.onToggle();
  }

  private start(fresh: boolean): void {
    if (fresh) {
      session.restart();
      this.onNew();
    }
    this.hide();
  }

  private render(confirming: boolean): void {
    const c = session.career;
    const row = (label: string, value: string) =>
      el('div', 'row', el('span', 'row-label', label), el('span', 'row-value', value));
    const actions = !session.started
      ? [button('btn btn-main', T.begin, () => this.start(false))]
      : confirming
        ? [
            el('p', 'title-warn', T.confirm),
            button('btn btn-danger', T.erase, () => this.start(true)),
            button('btn', T.cancel, () => this.render(false)),
          ]
        : [
            button('btn btn-main', T.resume, () => this.start(false)),
            button('btn', T.fresh, () => this.render(true)),
          ];
    const parts: (Node | false)[] = [
      el('div', 'title-head', el('h1', 'title-name', T.name), el('p', 'title-line', T.line)),
      session.started &&
        el(
          'div',
          'title-save',
          el('h2', 'sec-title', T.saved),
          row(CITY_TEXT.level, TIER_TEXT[TIERS[tierOf(c)]!.id]),
          row(CITY_TEXT.worthNow, moneyText(c.money)),
          row(CITY_TEXT.fameLabel, String(c.fame)),
          row(T.trophies, `${c.trophies.length}/${TROPHIES}`),
        ),
      el(
        'div',
        'title-actions',
        ...actions,
        el('p', session.canSave ? 'note' : 'title-warn', session.canSave ? T.autosave : T.noSave),
      ),
    ];
    this.box.replaceChildren(...parts.filter((p): p is Node => p !== false));
    this.box.querySelector('button')?.focus({ preventScroll: true });
  }
}

export const title = new TitleScreen();
