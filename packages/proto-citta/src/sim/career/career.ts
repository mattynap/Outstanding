import type { Skills } from '../types';
import {
  CAREER,
  ITEMS,
  PICKUP,
  SKILL_IDS,
  STAGES,
  TIERS,
  type ItemDef,
  type ItemKind,
  type SkillId,
  type StageDef,
} from './content';
import { newStory, sceneAfter, type SceneId, type StoryState } from './story-content';

export const SAVE_VERSION = 2;

export interface CareerState {
  version: number;
  /** Abilità allenate, senza il bonus delle scarpe. */
  skills: Skills;
  money: number;
  fame: number;
  /** Indice in `STAGES` della prossima tappa da vincere; uguale alla lunghezza a scala finita. */
  ladder: number;
  record: Record<string, { played: number; won: number }>;
  owned: string[];
  equipped: Partial<Record<ItemKind, string>>;
  trophies: string[];
  /** Luoghi della città già scoperti. */
  places: string[];
  totals: { matches: number; wins: number; goals: number; assists: number; drills: number };
  endingSeen: boolean;
  story: StoryState;
}

export function newCareer(): CareerState {
  const s = CAREER.startSkill;
  return {
    version: SAVE_VERSION,
    skills: { shooting: s, dribbling: s, passing: s, control: s },
    money: CAREER.startMoney,
    fame: 0,
    ladder: 0,
    record: {},
    owned: [CAREER.startHome],
    equipped: { home: CAREER.startHome },
    trophies: [],
    places: [],
    totals: { matches: 0, wins: 0, goals: 0, assists: 0, drills: 0 },
    endingSeen: false,
    story: newStory(),
  };
}

export function stageById(id: string): StageDef | undefined {
  return id === PICKUP.id ? PICKUP : STAGES.find((s) => s.id === id);
}

export function itemById(id: string): ItemDef | undefined {
  return ITEMS.find((i) => i.id === id);
}

/** La prossima tappa della scala; nessuna a scala finita. */
export function nextStage(c: CareerState): StageDef | undefined {
  return STAGES[c.ladder];
}

/** Livello di carriera: quello della prossima tappa, l'ultimo a scala finita. */
export function tierOf(c: CareerState): number {
  return STAGES[Math.min(c.ladder, STAGES.length - 1)]!.tier;
}

export function hasWon(c: CareerState, stageId: string): boolean {
  const i = STAGES.findIndex((s) => s.id === stageId);
  return i >= 0 && i < c.ladder;
}

/** Tutto ciò che si può giocare adesso: la partitella, le tappe già vinte e la prossima. */
export function playableStages(c: CareerState): StageDef[] {
  return [PICKUP, ...STAGES.slice(0, c.ladder + 1)];
}

/** Con una scena della trama in sospeso non si gioca: la scena viene prima. */
export function canPlay(c: CareerState, stageId: string): boolean {
  return !c.story.pending && playableStages(c).some((s) => s.id === stageId);
}

function equippedItem(c: CareerState, kind: ItemKind): ItemDef | undefined {
  const id = c.equipped[kind];
  return id ? itemById(id) : undefined;
}

/** Abilità in campo: quelle allenate più le scarpe ai piedi. */
export function effectiveSkills(c: CareerState): Skills {
  const boots = equippedItem(c, 'boots');
  const out = { ...c.skills };
  if (boots?.skill)
    out[boots.skill] = Math.min(CAREER.maxEffectiveSkill, out[boots.skill] + (boots.bonus ?? 0));
  return out;
}

/** Tetto dell'allenamento: livello di carriera più la casa. */
export function skillCap(c: CareerState): number {
  const home = equippedItem(c, 'home');
  return Math.min(CAREER.maxSkill, TIERS[tierOf(c)]!.skillCap + (home?.cap ?? 0));
}

export function sponsorShare(c: CareerState): number {
  return equippedItem(c, 'shirt')?.sponsor ?? 0;
}

export function citySpeed(c: CareerState): number {
  return equippedItem(c, 'car')?.speed ?? 1;
}

export interface MatchResult {
  goals: number;
  assists: number;
}

export interface MatchReport {
  stage: StageDef;
  won: boolean;
  /** Prima vittoria su una tappa della scala: si sale. */
  advanced: boolean;
  money: number;
  /** Parte di `money` pagata dallo sponsor. */
  sponsorMoney: number;
  fame: number;
  trophy?: string;
  tierUp: boolean;
  /** Il traguardo è stato raggiunto con questa partita. */
  goalReached: boolean;
  /** Scena della trama da mostrare dopo questa vittoria. */
  scene?: SceneId;
}

/** Premio in soldi per un esito, senza sponsor. */
export function prize(c: CareerState, stage: StageDef, won: boolean): number {
  if (!won) return stage.kind === 'pickup' ? 0 : Math.round(stage.money * CAREER.lossShare);
  const replay = stage.kind !== 'pickup' && hasWon(c, stage.id);
  return replay ? Math.round(stage.money * CAREER.replayShare) : stage.money;
}

/** Chiude una partita. Una tappa non giocabile lascia tutto com'è. */
export function finishMatch(
  c: CareerState,
  stageId: string,
  result: MatchResult,
): { career: CareerState; report: MatchReport } | undefined {
  const stage = stageById(stageId);
  if (!stage || !canPlay(c, stageId)) return undefined;
  const won = result.goals >= stage.target;
  const advanced = won && nextStage(c)?.id === stage.id;
  const base = prize(c, stage, won);
  const sponsorMoney = won ? Math.round(base * sponsorShare(c)) : 0;
  const fame = advanced ? stage.fame : 0;
  const trophy =
    advanced && stage.trophy && !c.trophies.includes(stage.trophy) ? stage.trophy : undefined;
  const before = { tier: tierOf(c), goal: goalReached(c) };
  const scene = advanced ? sceneAfter(c.story, stage.id) : undefined;
  const old = c.record[stage.id] ?? { played: 0, won: 0 };
  const career: CareerState = {
    ...c,
    money: c.money + base + sponsorMoney,
    fame: c.fame + fame,
    ladder: advanced ? c.ladder + 1 : c.ladder,
    record: { ...c.record, [stage.id]: { played: old.played + 1, won: old.won + (won ? 1 : 0) } },
    trophies: trophy ? [...c.trophies, trophy] : c.trophies,
    // `canPlay` esclude già le partite con una scena in sospeso: qui non c'è nulla da sovrascrivere.
    story: scene ? { ...c.story, pending: scene } : c.story,
    totals: {
      ...c.totals,
      matches: c.totals.matches + 1,
      wins: c.totals.wins + (won ? 1 : 0),
      goals: c.totals.goals + result.goals,
      assists: c.totals.assists + result.assists,
    },
  };
  return {
    career,
    report: {
      stage,
      won,
      advanced,
      money: base + sponsorMoney,
      sponsorMoney,
      fame,
      trophy,
      tierUp: tierOf(career) > before.tier,
      goalReached: !before.goal && goalReached(career),
      scene,
    },
  };
}

/** Punti di abilità per un esercizio con `successes` riuscite, prima del tetto. */
export function drillGain(successes: number): number {
  const d = CAREER.drill;
  if (successes < d.needed) return 0;
  return d.gain + (Math.min(successes, d.tries) - d.needed) * d.extraGain;
}

export interface DrillReport {
  skill: SkillId;
  before: number;
  after: number;
  cap: number;
  passed: boolean;
}

export function finishDrill(
  c: CareerState,
  skill: SkillId,
  successes: number,
): { career: CareerState; report: DrillReport } {
  const cap = skillCap(c);
  const before = c.skills[skill];
  const after = Math.max(before, Math.min(cap, before + drillGain(successes)));
  return {
    career: {
      ...c,
      skills: { ...c.skills, [skill]: after },
      totals: { ...c.totals, drills: c.totals.drills + 1 },
    },
    report: { skill, before, after, cap, passed: successes >= CAREER.drill.needed },
  };
}

export type BuyCheck = 'ok' | 'owned' | 'money' | 'locked' | 'unknown';

export function checkBuy(c: CareerState, itemId: string): BuyCheck {
  const item = itemById(itemId);
  if (!item) return 'unknown';
  if (c.owned.includes(itemId)) return 'owned';
  if (item.minTier > tierOf(c)) return 'locked';
  return c.money >= item.price ? 'ok' : 'money';
}

/** In vendita adesso, di un certo tipo: aperti dal livello di carriera, posseduti compresi. */
export function shopItems(c: CareerState, kind: ItemKind): ItemDef[] {
  return ITEMS.filter((i) => i.kind === kind && i.minTier <= tierOf(c));
}

/** Compra e mette subito in uso. Se non si può, lo stato non cambia. */
export function buy(c: CareerState, itemId: string): CareerState {
  if (checkBuy(c, itemId) !== 'ok') return c;
  const item = itemById(itemId)!;
  return {
    ...c,
    money: c.money - item.price,
    owned: [...c.owned, itemId],
    equipped: { ...c.equipped, [item.kind]: itemId },
  };
}

export function equip(c: CareerState, itemId: string): CareerState {
  const item = itemById(itemId);
  if (!item || !c.owned.includes(itemId) || c.equipped[item.kind] === itemId) return c;
  return { ...c, equipped: { ...c.equipped, [item.kind]: itemId } };
}

export function discover(c: CareerState, place: string): CareerState {
  return c.places.includes(place) ? c : { ...c, places: [...c.places, place] };
}

/** Patrimonio: soldi più il prezzo di tutto ciò che si possiede. Comprare non lo abbassa. */
export function netWorth(c: CareerState): number {
  return c.money + c.owned.reduce((sum, id) => sum + (itemById(id)?.price ?? 0), 0);
}

export interface RankRow {
  id: string;
  value: number;
  me: boolean;
}

function ranking(rivals: readonly { id: string; value: number }[], mine: number): RankRow[] {
  const rows = [...rivals.map((r) => ({ ...r, me: false })), { id: 'me', value: mine, me: true }];
  // A pari valore il giocatore sta sotto: per passare bisogna superare.
  return rows.sort((a, b) => b.value - a.value || Number(a.me) - Number(b.me));
}

export function richRanking(c: CareerState): RankRow[] {
  return ranking(
    CAREER.richRivals.map((r) => ({ id: r.id, value: r.worth })),
    netWorth(c),
  );
}

const RIVAL_ID = 'strong_6';

export function strongRanking(c: CareerState): RankRow[] {
  return ranking(
    CAREER.strongRivals.map((r) => ({
      id: r.id,
      value: r.id === RIVAL_ID ? CAREER.rivalFameByTier[tierOf(c)]! : r.fame,
    })),
    c.fame,
  );
}

/** Quanto manca per superare il più ricco; zero quando si è già primi. */
export function missingToRichest(c: CareerState): number {
  const top = Math.max(...CAREER.richRivals.map((r) => r.worth));
  return Math.max(0, top + 1 - netWorth(c));
}

export const isRichest = (c: CareerState): boolean => richRanking(c)[0]!.me;
export const isStrongest = (c: CareerState): boolean => strongRanking(c)[0]!.me;

/** Il traguardo: primo in tutte e due le classifiche. */
export function goalReached(c: CareerState): boolean {
  return isRichest(c) && isStrongest(c);
}

/**
 * La scheda del finale: traguardo raggiunto, scala finita e ultima scena risposta. Così non
 * compare mai prima della scena della finale, e dopo di lei si raggiunge col traguardo.
 */
export function endingDue(c: CareerState): boolean {
  return goalReached(c) && !c.endingSeen && !c.story.pending && nextStage(c) === undefined;
}

export function markEndingSeen(c: CareerState): CareerState {
  return c.endingSeen ? c : { ...c, endingSeen: true };
}

export { SKILL_IDS };
