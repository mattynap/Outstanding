import { objective, venueOf } from '../city/guide';
import { PLACES, type PlaceId } from '../city/map';
import {
  checkBuy,
  effectiveSkills,
  hasWon,
  missingToRichest,
  netWorth,
  playableStages,
  prize,
  richRanking,
  shopItems,
  skillCap,
  strongRanking,
  tierOf,
  type CareerState,
  type RankRow,
} from '../sim/career/career';
import {
  CAREER,
  ITEMS,
  SKILL_IDS,
  STAGES,
  TIERS,
  type ItemDef,
  type ItemKind,
  type SkillId,
  type StageDef,
} from '../sim/career/content';
import { PARAMS } from '../sim/params';
import {
  CITY_TEXT as T,
  DRILL_TEXT,
  ITEM_TEXT,
  moneyText,
  PLACE_TEXT,
  RIVAL_TEXT,
  SKILL_TEXT,
  STAGE_TEXT,
  TIER_TEXT,
  TROPHY_TEXT,
} from '../text/it';
import { STORY_UI } from '../text/story.it';
import { itemColor } from '../view/look';
import { endingStory } from '../view/storyView';
import { button, el } from './dom';

export type SheetId = PlaceId | 'map';

export interface SheetActions {
  play(stageId: string): void;
  buy(itemId: string): void;
  equip(itemId: string): void;
  travel(place: PlaceId): void;
  drill(skill: SkillId): void;
  menu(): void;
}

const section = (title: string, ...children: (Node | false | undefined)[]) =>
  el('section', 'sec', el('h3', 'sec-title', title), ...children);
const row = (label: string, value: string, cls = '') =>
  el('div', `row ${cls}`, el('span', 'row-label', label), el('span', 'row-value', value));
const note = (text: string) => el('p', 'note', text);

function stageCard(c: CareerState, s: StageDef, a: SheetActions, tag: string, main = false) {
  const text = STAGE_TEXT[s.id];
  const detail = T.stageDetail(
    s.target,
    PARAMS.challenge.scenarios.length,
    s.defenders,
    moneyText(prize(c, s, true)),
  );
  return el(
    'div',
    main ? 'card card-main' : 'card',
    el(
      'div',
      'card-body',
      el('span', 'tag', tag),
      el('strong', 'card-title', text?.name ?? s.id),
      main && text ? el('span', 'card-line', text.line) : undefined,
      el('span', 'card-detail', detail),
    ),
    button(main ? 'btn btn-main' : 'btn', T.play, () => a.play(s.id)),
  );
}

/** Campetto e stadio: le tappe che si giocano qui. */
function venue(c: CareerState, place: PlaceId, a: SheetActions): Node[] {
  const here = playableStages(c).filter((s) =>
    s.kind === 'pickup' ? place === 'pitch' : venueOf(s) === place,
  );
  const next = here.find((s) => s.kind !== 'pickup' && !hasWon(c, s.id));
  const pickup = here.find((s) => s.kind === 'pickup');
  const replays = here.filter((s) => s.kind !== 'pickup' && hasWon(c, s.id)).reverse();
  const goal = objective(c);
  const out: Node[] = [];
  if (next) out.push(stageCard(c, next, a, T.next, true));
  else if (goal.kind === 'stage') out.push(note(T.elsewhere(PLACE_TEXT[goal.place])));
  if (pickup) out.push(stageCard(c, pickup, a, T.pickup));
  if (replays.length) {
    out.push(
      section(T.replays, ...replays.map((s) => stageCard(c, s, a, TIER_TEXT[TIERS[s.tier]!.id]))),
    );
  }
  if (!out.length) out.push(note(T.noStage));
  return out;
}

function skills(c: CareerState): Node {
  const eff = effectiveSkills(c);
  const cap = skillCap(c);
  return section(
    T.skills,
    ...SKILL_IDS.map((id) =>
      el(
        'div',
        'skill',
        el('span', 'row-label', SKILL_TEXT[id]),
        (() => {
          const bar = el('span', 'bar');
          const fill = el('span', 'bar-fill');
          fill.style.width = `${eff[id]}%`;
          const mark = el('span', 'bar-cap');
          mark.style.left = `${cap}%`;
          bar.append(fill, mark);
          return bar;
        })(),
        el('span', 'row-value', T.skillValue(c.skills[id], eff[id] - c.skills[id], cap)),
      ),
    ),
    note(T.capNote(cap)),
  );
}

function effectOf(i: ItemDef): string {
  if (i.kind === 'boots') return T.itemEffect.boots(SKILL_TEXT[i.skill!], i.bonus ?? 0);
  if (i.kind === 'shirt') return T.itemEffect.shirt(Math.round((i.sponsor ?? 0) * 100));
  if (i.kind === 'home') return T.itemEffect.home(i.cap ?? 0);
  return T.itemEffect.car(Math.round(((i.speed ?? 1) - 1) * 100));
}

function itemCard(c: CareerState, i: ItemDef, a: SheetActions): Node {
  const check = checkBuy(c, i.id);
  const used = c.equipped[i.kind] === i.id;
  const action =
    check === 'owned'
      ? used
        ? el('span', 'pill', T.inUse)
        : button('btn', T.use, () => a.equip(i.id))
      : (() => {
          const b = button('btn btn-main', `${T.buy} ${moneyText(i.price)}`, () => a.buy(i.id));
          b.disabled = check !== 'ok';
          return b;
        })();
  const color = itemColor(i.id);
  const swatch = color ? el('span', 'swatch') : undefined;
  if (swatch && color) {
    swatch.style.background = color;
    swatch.setAttribute('aria-hidden', 'true');
  }
  return el(
    'div',
    used ? 'card card-used' : 'card',
    swatch,
    el(
      'div',
      'card-body',
      el('strong', 'card-title', ITEM_TEXT[i.id] ?? i.id),
      el('span', 'card-detail', effectOf(i)),
      check === 'money' ? el('span', 'card-warn', T.tooDear) : undefined,
    ),
    action,
  );
}

/** Negozio, immobiliare, concessionaria: quello che è in vendita a questo livello. */
function store(c: CareerState, kinds: ItemKind[], a: SheetActions): Node[] {
  return kinds.map((k) => section(T.kind[k], ...shopItems(c, k).map((i) => itemCard(c, i, a))));
}

/** Centro di allenamento: un esercizio per abilità, sempre aperto. */
function gym(c: CareerState, a: SheetActions): Node[] {
  const cap = skillCap(c);
  return [
    section(
      T.drills,
      note(T.gymNote),
      ...SKILL_IDS.map((id) =>
        el(
          'div',
          'card',
          el(
            'div',
            'card-body',
            el('strong', 'card-title', SKILL_TEXT[id]),
            el('span', 'card-detail', DRILL_TEXT.what[id]),
            el('span', 'card-detail', DRILL_TEXT.level(c.skills[id], cap)),
          ),
          button('btn btn-main', T.train, () => a.drill(id)),
        ),
      ),
    ),
    skills(c),
  ];
}

/** Tutti i trofei della scala, nell'ordine in cui si vincono. */
const ALL_TROPHIES = STAGES.flatMap((s) => (s.trophy ? [s.trophy] : []));

function home(c: CareerState, a: SheetActions, saved: boolean): Node[] {
  const owned = ITEMS.filter((i) => c.owned.includes(i.id) && i.kind !== 'home');
  return [
    skills(c),
    section(
      T.record,
      row(T.level, TIER_TEXT[TIERS[tierOf(c)]!.id]),
      row(T.matches, String(c.totals.matches)),
      row(T.wins, String(c.totals.wins)),
      row(T.goals, String(c.totals.goals)),
      row(T.assists, String(c.totals.assists)),
      row(T.worth, moneyText(netWorth(c))),
    ),
    section(
      T.trophyCount(c.trophies.length, ALL_TROPHIES.length),
      ...ALL_TROPHIES.map((t) => {
        const won = c.trophies.includes(t);
        return el(
          'div',
          won ? 'trophy' : 'trophy trophy-off',
          el('span', '', TROPHY_TEXT[t] ?? t),
          el('span', 'trophy-state', won ? T.trophyWon : T.trophyMissing),
        );
      }),
    ),
    section(
      T.wardrobe,
      ...(owned.length ? owned.map((i) => itemCard(c, i, a)) : [note(T.nothing)]),
    ),
    section(
      T.saveTitle,
      saved ? note(T.saveOk) : el('p', 'card-warn', T.saveFailed),
      button('btn', T.menu, () => a.menu()),
    ),
  ];
}

function ranking(title: string, rows: RankRow[], money: boolean): Node {
  return section(
    title,
    ...rows.map((r, i) =>
      row(
        `${i + 1}. ${RIVAL_TEXT[r.id] ?? r.id}`,
        money ? moneyText(r.value) : String(r.value),
        r.me ? 'row-me' : '',
      ),
    ),
  );
}

function agent(c: CareerState): Node[] {
  const goal = objective(c);
  const line =
    goal.kind === 'stage'
      ? T.agentLine.stage(STAGE_TEXT[goal.stage.id]?.name ?? goal.stage.id, PLACE_TEXT[goal.place])
      : goal.kind === 'rich'
        ? T.agentLine.rich(PLACE_TEXT[goal.place], moneyText(missingToRichest(c)))
        : T.agentLine.done;
  return [
    el('p', 'quote', line),
    ranking(T.strongest, strongRanking(c), false),
    ranking(T.richest, richRanking(c), true),
  ];
}

function map(c: CareerState, here: PlaceId | undefined, a: SheetActions): Node[] {
  // Un salvataggio vecchio può nominare luoghi che non esistono più.
  const known = PLACES.map((p) => p.id).filter((id) => c.places.includes(id));
  if (!known.length) return [note(T.mapEmpty)];
  return known.map((p) =>
    el(
      'div',
      'card',
      el('div', 'card-body', el('strong', 'card-title', PLACE_TEXT[p])),
      p === here ? el('span', 'pill', T.here) : button('btn', T.go, () => a.travel(p)),
    ),
  );
}

/** Il finale: compare una volta, quando si è primi in tutte e due le classifiche. */
export function endingBody(c: CareerState): Node[] {
  const E = T.ending;
  const story = endingStory(c.story);
  return [
    el('p', 'quote', E.line(moneyText(CAREER.startMoney))),
    ...(story
      ? [
          section(
            STORY_UI.profileTitle,
            story.profile && el('p', 'ending-profile', story.profile.name),
            story.profile && note(story.profile.line),
            ...story.bonds.map(note),
          ),
        ]
      : []),
    section(
      E.numbers,
      row(T.matches, String(c.totals.matches)),
      row(T.wins, String(c.totals.wins)),
      row(T.goals, String(c.totals.goals)),
      row(T.assists, String(c.totals.assists)),
      row(E.drills, String(c.totals.drills)),
      row(E.trophies, `${c.trophies.length}/${ALL_TROPHIES.length}`),
      row(T.fameLabel, String(c.fame)),
      row(T.worth, moneyText(netWorth(c))),
    ),
    note(E.after),
  ];
}

export function sheetTitle(id: SheetId): string {
  return id === 'map' ? T.mapTitle : PLACE_TEXT[id];
}

/** Il contenuto di una scheda, ricostruito a ogni cambiamento della carriera. */
export function sheetBody(
  id: SheetId,
  c: CareerState,
  here: PlaceId | undefined,
  a: SheetActions,
  saved = true,
): Node[] {
  switch (id) {
    case 'map':
      return map(c, here, a);
    case 'pitch':
    case 'stadium':
      return venue(c, id, a);
    case 'home':
      return home(c, a, saved);
    case 'gym':
      return gym(c, a);
    case 'shop':
      return store(c, ['boots', 'shirt'], a);
    case 'estate':
      return store(c, ['home'], a);
    case 'dealer':
      return store(c, ['car'], a);
    case 'agent':
      return agent(c);
  }
}
