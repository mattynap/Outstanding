import type { ScenarioId, Skills } from '../types';

export type SkillId = keyof Skills;
export const SKILL_IDS: readonly SkillId[] = ['shooting', 'dribbling', 'passing', 'control'];

/** Quanto è dura una partita: valori che sostituiscono quelli di base di `params.ts`. */
export interface Difficulty {
  defenderSpeed: number;
  tackleDelayTicks: number;
  keeperSpeed: number;
  keeperReactionTicks: number;
  matePassing: number;
  mateShotPower: number;
}

export interface TierDef {
  id: 'street' | 'youth' | 'province' | 'top' | 'world';
  /** Tetto dell'allenamento finché si gioca in questo livello. */
  skillCap: number;
  difficulty: Difficulty;
}

// Il primo livello ha i valori di base del prototipo. Gli altri sono prime proposte.
export const TIERS: readonly TierDef[] = [
  {
    id: 'street',
    skillCap: 55,
    difficulty: {
      defenderSpeed: 5.2,
      tackleDelayTicks: 14,
      keeperSpeed: 3,
      keeperReactionTicks: 8,
      matePassing: 40,
      mateShotPower: 0.7,
    },
  },
  {
    id: 'youth',
    skillCap: 66,
    difficulty: {
      defenderSpeed: 5.35,
      tackleDelayTicks: 13,
      keeperSpeed: 3.2,
      keeperReactionTicks: 7,
      matePassing: 50,
      mateShotPower: 0.72,
    },
  },
  {
    id: 'province',
    skillCap: 77,
    difficulty: {
      defenderSpeed: 5.5,
      tackleDelayTicks: 12,
      keeperSpeed: 3.4,
      keeperReactionTicks: 6,
      matePassing: 60,
      mateShotPower: 0.75,
    },
  },
  {
    id: 'top',
    skillCap: 86,
    difficulty: {
      defenderSpeed: 5.65,
      tackleDelayTicks: 11,
      keeperSpeed: 3.6,
      keeperReactionTicks: 5,
      matePassing: 70,
      mateShotPower: 0.78,
    },
  },
  {
    id: 'world',
    skillCap: 92,
    difficulty: {
      defenderSpeed: 5.8,
      tackleDelayTicks: 10,
      keeperSpeed: 3.8,
      keeperReactionTicks: 4,
      matePassing: 80,
      mateShotPower: 0.8,
    },
  },
];

export type StageKind = 'match' | 'trial' | 'cup' | 'final' | 'pickup';

export interface StageDef {
  id: string;
  tier: number;
  kind: StageKind;
  /** Difensori in campo, portiere escluso. */
  defenders: 1 | 2 | 3;
  /** Gol da fare su cinque azioni. */
  target: number;
  /** Scenario da cui parte la sequenza: cambia l'ordine, non le situazioni. */
  first: ScenarioId;
  /** Premio della prima vittoria. */
  money: number;
  fame: number;
  trophy?: string;
}

/** La scala: si sale vincendo, nell'ordine. */
export const STAGES: readonly StageDef[] = [
  {
    id: 'rival',
    tier: 0,
    kind: 'match',
    defenders: 1,
    target: 3,
    first: 'counter',
    money: 40,
    fame: 5,
  },
  {
    id: 'scout',
    tier: 0,
    kind: 'match',
    defenders: 2,
    target: 3,
    first: 'wing',
    money: 80,
    fame: 10,
  },
  {
    id: 'street_cup',
    tier: 0,
    kind: 'cup',
    defenders: 2,
    target: 3,
    first: 'box',
    money: 200,
    fame: 20,
    trophy: 'street_cup',
  },
  {
    id: 'youth_trial',
    tier: 1,
    kind: 'trial',
    defenders: 2,
    target: 3,
    first: 'between',
    money: 300,
    fame: 25,
  },
  {
    id: 'youth_1',
    tier: 1,
    kind: 'match',
    defenders: 2,
    target: 3,
    first: 'longshot',
    money: 500,
    fame: 30,
  },
  {
    id: 'youth_2',
    tier: 1,
    kind: 'match',
    defenders: 2,
    target: 3,
    first: 'counter',
    money: 700,
    fame: 35,
  },
  {
    id: 'youth_cup',
    tier: 1,
    kind: 'cup',
    defenders: 2,
    target: 3,
    first: 'wing',
    money: 1500,
    fame: 60,
    trophy: 'youth_cup',
  },
  {
    id: 'pro_trial',
    tier: 2,
    kind: 'trial',
    defenders: 2,
    target: 3,
    first: 'box',
    money: 2500,
    fame: 70,
  },
  {
    id: 'pro_1',
    tier: 2,
    kind: 'match',
    defenders: 2,
    target: 3,
    first: 'between',
    money: 4000,
    fame: 80,
  },
  {
    id: 'pro_2',
    tier: 2,
    kind: 'match',
    defenders: 2,
    target: 3,
    first: 'longshot',
    money: 6000,
    fame: 90,
  },
  {
    id: 'pro_3',
    tier: 2,
    kind: 'match',
    defenders: 3,
    target: 3,
    first: 'counter',
    money: 8000,
    fame: 100,
  },
  {
    id: 'province_cup',
    tier: 2,
    kind: 'cup',
    defenders: 3,
    target: 3,
    first: 'wing',
    money: 15000,
    fame: 150,
    trophy: 'province_cup',
  },
  {
    id: 'top_1',
    tier: 3,
    kind: 'match',
    defenders: 3,
    target: 3,
    first: 'box',
    money: 30000,
    fame: 180,
  },
  {
    id: 'top_2',
    tier: 3,
    kind: 'match',
    defenders: 3,
    target: 3,
    first: 'between',
    money: 45000,
    fame: 200,
  },
  {
    id: 'top_3',
    tier: 3,
    kind: 'match',
    defenders: 3,
    target: 3,
    first: 'longshot',
    money: 60000,
    fame: 220,
  },
  {
    id: 'title',
    tier: 3,
    kind: 'cup',
    defenders: 3,
    target: 3,
    first: 'counter',
    money: 120000,
    fame: 350,
    trophy: 'title',
  },
  {
    id: 'continental',
    tier: 4,
    kind: 'cup',
    defenders: 3,
    target: 3,
    first: 'wing',
    money: 250000,
    fame: 450,
    trophy: 'continental',
  },
  {
    id: 'world_cup',
    tier: 4,
    kind: 'cup',
    defenders: 3,
    target: 3,
    first: 'box',
    money: 400000,
    fame: 600,
    trophy: 'world_cup',
  },
  {
    id: 'final',
    tier: 4,
    kind: 'final',
    defenders: 3,
    target: 4,
    first: 'between',
    money: 800000,
    fame: 1000,
    trophy: 'platinum_ball',
  },
];

/** La partitella del campetto: sempre disponibile, paga poco, non dà fama. */
export const PICKUP: StageDef = {
  id: 'pickup',
  tier: 0,
  kind: 'pickup',
  defenders: 1,
  target: 3,
  first: 'counter',
  money: 15,
  fame: 0,
};

export type ItemKind = 'boots' | 'shirt' | 'home' | 'car';

export interface ItemDef {
  id: string;
  kind: ItemKind;
  price: number;
  /** Livello di carriera da cui è in vendita. */
  minTier: number;
  /** Scarpe: punti aggiunti a un'abilità, anche sopra il tetto. */
  skill?: SkillId;
  bonus?: number;
  /** Maglie: quota in più sui premi vinti, pagata dallo sponsor. */
  sponsor?: number;
  /** Case: punti aggiunti al tetto dell'allenamento. */
  cap?: number;
  /** Auto: moltiplicatore della velocità in città. */
  speed?: number;
}

export const ITEMS: readonly ItemDef[] = [
  { id: 'boots_shot_1', kind: 'boots', price: 60, minTier: 0, skill: 'shooting', bonus: 2 },
  { id: 'boots_drib_1', kind: 'boots', price: 60, minTier: 0, skill: 'dribbling', bonus: 2 },
  { id: 'boots_pass_2', kind: 'boots', price: 450, minTier: 1, skill: 'passing', bonus: 3 },
  { id: 'boots_ctrl_2', kind: 'boots', price: 450, minTier: 1, skill: 'control', bonus: 3 },
  { id: 'boots_shot_3', kind: 'boots', price: 3500, minTier: 2, skill: 'shooting', bonus: 4 },
  { id: 'boots_drib_3', kind: 'boots', price: 3500, minTier: 2, skill: 'dribbling', bonus: 4 },
  { id: 'boots_ctrl_4', kind: 'boots', price: 28000, minTier: 3, skill: 'control', bonus: 6 },
  { id: 'boots_shot_5', kind: 'boots', price: 160000, minTier: 4, skill: 'shooting', bonus: 8 },
  { id: 'shirt_1', kind: 'shirt', price: 120, minTier: 0, sponsor: 0.1 },
  { id: 'shirt_2', kind: 'shirt', price: 1800, minTier: 1, sponsor: 0.2 },
  { id: 'shirt_3', kind: 'shirt', price: 22000, minTier: 2, sponsor: 0.3 },
  { id: 'shirt_4', kind: 'shirt', price: 200000, minTier: 3, sponsor: 0.4 },
  { id: 'home_room', kind: 'home', price: 0, minTier: 0, cap: 0 },
  { id: 'home_flat', kind: 'home', price: 5000, minTier: 1, cap: 2 },
  { id: 'home_loft', kind: 'home', price: 80000, minTier: 2, cap: 4 },
  { id: 'home_villa', kind: 'home', price: 900000, minTier: 3, cap: 7 },
  { id: 'car_scooter', kind: 'car', price: 900, minTier: 0, speed: 1.25 },
  { id: 'car_city', kind: 'car', price: 12000, minTier: 1, speed: 1.5 },
  { id: 'car_sport', kind: 'car', price: 250000, minTier: 3, speed: 1.8 },
];

/** I numeri della carriera che non stanno in una tappa o in un oggetto. */
export const CAREER = {
  startSkill: 40,
  startMoney: 20,
  startHome: 'home_room',
  maxSkill: 99,
  /** Con le scarpe si può superare il tetto di allenamento, non questo. */
  maxEffectiveSkill: 100,
  // Tetto di ogni rapporto della trama, in positivo e in negativo.
  bondLimit: 8,
  // Tappa persa: quota del premio pagata comunque. Tappa già vinta e rigiocata: quota del premio.
  lossShare: 0.15,
  replayShare: 0.4,
  // Esercizio: riuscite richieste su `tries` tentativi, punti alla soglia e per ogni riuscita in più.
  drill: { tries: 6, needed: 3, gain: 3, extraGain: 1 },
  // Chi sta in classifica oltre al giocatore. I nomi sono nei testi, per id.
  richRivals: [
    { id: 'rich_1', worth: 2_000_000 },
    { id: 'rich_2', worth: 1_100_000 },
    { id: 'rich_3', worth: 450_000 },
    { id: 'rich_4', worth: 90_000 },
    { id: 'rich_5', worth: 12_000 },
    { id: 'rich_6', worth: 900 },
  ],
  strongRivals: [
    { id: 'strong_1', fame: 3000 },
    { id: 'strong_2', fame: 1900 },
    { id: 'strong_3', fame: 1100 },
    { id: 'strong_4', fame: 500 },
    { id: 'strong_5', fame: 150 },
    { id: 'strong_6', fame: 30 },
  ],
  // Il Rivale è `strong_6`: la sua fama sale con il livello del giocatore (uno per livello).
  rivalFameByTier: [30, 300, 900, 1700, 2600],
} as const;
