import { isOpen, objective } from '../city/guide';
import type { PlaceDef, PlaceId } from '../city/map';
import { session } from '../game/session';
import {
  buy,
  equip,
  endingDue,
  markEndingSeen,
  missingToRichest,
  type CareerState,
} from '../sim/career/career';
import { TIERS, type SkillId } from '../sim/career/content';
import { CITY_TEXT as T, moneyText, PLACE_TEXT, STAGE_TEXT, TIER_TEXT } from '../text/it';
import { button, el } from './dom';
import { endingBody, sheetBody, sheetTitle, type SheetId } from './sheets';
import { title } from './title';

function objectiveText(c: CareerState): string {
  const o = objective(c);
  if (o.kind === 'stage') {
    return T.goal(PLACE_TEXT[o.place], STAGE_TEXT[o.stage.id]?.name ?? o.stage.id);
  }
  return o.kind === 'rich'
    ? T.goalRich(PLACE_TEXT[o.place], moneyText(missingToRichest(c)))
    : T.goalDone;
}

/** L'interfaccia della città sopra il canvas: barra in alto, invito a entrare, schede dei luoghi. */
class CityHud {
  private root = el('div', 'hud');
  private goal = el('div', 'hud-goal');
  private money = el('span', 'hud-money');
  private fame = el('span', 'hud-fame');
  private warn = el('div', 'hud-warn', T.saveFailed);
  private prompt = button('btn btn-main hud-prompt', '', () => this.enter());
  private sheet = el('div', 'sheet');
  private sheetName = el('h2', 'sheet-title');
  private sheetBox = el('div', 'sheet-body');
  private bar = el('div', 'hud-bar');
  private ending = el('div', 'sheet ending');
  private endingBox = el('div', 'sheet-body');
  private near: PlaceDef | undefined;
  private open: SheetId | undefined;
  private stop: (() => void) | undefined;

  /** Chi ospita l'interfaccia decide cosa succede fuori da essa. */
  onPlay: (stageId: string) => void = () => {};
  onTravel: (place: PlaceId) => void = () => {};
  onDrill: (skill: SkillId) => void = () => {};

  constructor() {
    this.warn.hidden = true;
    this.bar.append(
      this.goal,
      this.warn,
      el(
        'div',
        'hud-stats',
        this.money,
        this.fame,
        button('btn btn-small', T.map, () => this.show('map')),
      ),
    );
    this.sheet.setAttribute('role', 'dialog');
    this.sheet.setAttribute('aria-modal', 'true');
    this.sheet.append(
      el(
        'div',
        'sheet-head',
        this.sheetName,
        button('btn', T.close, () => this.close()),
      ),
      this.sheetBox,
    );
    this.sheet.hidden = true;
    this.ending.setAttribute('role', 'dialog');
    this.ending.setAttribute('aria-modal', 'true');
    this.ending.setAttribute('aria-label', T.ending.title);
    this.ending.append(
      el('div', 'sheet-head', el('h2', 'sheet-title', T.ending.title)),
      this.endingBox,
      button('btn btn-main ending-go', T.ending.go, () => session.update(markEndingSeen)),
    );
    this.ending.hidden = true;
    this.prompt.hidden = true;
    this.root.append(this.bar, this.prompt, this.sheet, this.ending);
    this.root.hidden = true;
    document.getElementById('ui')!.append(this.root);
    title.onToggle = () => {
      // Sotto il titolo la città non si tocca e non si legge.
      this.root.inert = title.open;
      this.refresh();
      if (!title.open) this.bar.querySelector('button')?.focus({ preventScroll: true });
    };
  }

  mount(): void {
    this.root.hidden = false;
    this.stop = session.onChange(() => this.refresh());
    this.refresh();
  }

  unmount(): void {
    this.stop?.();
    this.stop = undefined;
    this.close();
    this.setNear(undefined);
    this.ending.hidden = true;
    this.bar.inert = false;
    this.root.hidden = true;
  }

  /** Una scheda o il finale coprono la città: il giocatore non si muove. */
  get sheetOpen(): boolean {
    return this.open !== undefined || !this.ending.hidden || title.open;
  }

  /** Il luogo alla cui porta si trova il giocatore: compare l'invito a entrare. */
  setNear(place: PlaceDef | undefined): void {
    if (place === this.near) return;
    this.near = place;
    this.refreshPrompt();
  }

  show(id: SheetId): void {
    if (!this.ending.hidden || title.open) return;
    this.open = id;
    this.sheet.hidden = false;
    this.sheetBox.scrollTop = 0;
    this.refresh();
    this.sheet.querySelector('button')?.focus({ preventScroll: true });
  }

  close(): void {
    this.open = undefined;
    this.sheet.hidden = true;
    this.refreshPrompt();
  }

  private enter(): void {
    if (this.near && isOpen(session.career, this.near)) this.show(this.near.id);
  }

  private refreshPrompt(): void {
    const p = this.near;
    this.prompt.hidden = !p || this.sheetOpen;
    if (!p) return;
    const open = isOpen(session.career, p);
    this.prompt.disabled = !open;
    this.prompt.textContent = open
      ? T.enter(PLACE_TEXT[p.id])
      : T.closed(PLACE_TEXT[p.id], TIER_TEXT[TIERS[p.minTier]!.id]);
  }

  private refreshEnding(c: CareerState): void {
    // Il finale aspetta che il titolo sia chiuso e che la scena della finale abbia risposta.
    const due = endingDue(c) && !title.open;
    if (due === !this.ending.hidden) return;
    this.ending.hidden = !due;
    // Sotto il finale la barra non si raggiunge, nemmeno da tastiera o lettore di schermo.
    this.bar.inert = due;
    if (!due) {
      this.bar.querySelector('button')?.focus({ preventScroll: true });
      return;
    }
    // Il finale prende il posto di qualunque scheda aperta.
    this.open = undefined;
    this.sheet.hidden = true;
    this.endingBox.replaceChildren(...endingBody(c));
    this.endingBox.scrollTop = 0;
    this.ending.querySelector('button')?.focus({ preventScroll: true });
  }

  private refresh(): void {
    const c = session.career;
    this.goal.textContent = objectiveText(c);
    this.money.textContent = moneyText(c.money);
    this.fame.textContent = T.fame(c.fame);
    this.warn.hidden = session.saved;
    this.refreshEnding(c);
    this.refreshPrompt();
    if (!this.open) return;
    const top = this.sheetBox.scrollTop;
    this.sheetName.textContent = sheetTitle(this.open);
    this.sheet.setAttribute('aria-label', sheetTitle(this.open));
    this.sheetBox.replaceChildren(
      ...sheetBody(
        this.open,
        c,
        this.near?.id,
        {
          play: (stageId) => {
            this.close();
            this.onPlay(stageId);
          },
          buy: (id) => session.update((s) => buy(s, id)),
          equip: (id) => session.update((s) => equip(s, id)),
          travel: (place) => {
            this.close();
            this.onTravel(place);
          },
          drill: (skill) => {
            this.close();
            this.onDrill(skill);
          },
          menu: () => {
            this.close();
            title.show();
          },
        },
        session.saved,
      ),
    );
    this.sheetBox.scrollTop = top;
  }
}

export const hud = new CityHud();
