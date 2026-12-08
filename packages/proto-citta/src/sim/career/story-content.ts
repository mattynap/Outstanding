import type { SkillId } from './content';

export type Voice = 'heart' | 'rebel' | 'pro';
export type BondId = 'coach' | 'rival' | 'press';
export const BOND_IDS: readonly BondId[] = ['coach', 'rival', 'press'];
export type SceneId =
  'campetto' | 'bell' | 'contract' | 'outburst' | 'zero' | 'pendulum' | 'airport' | 'tunnel';
export type PlaceKind = 'street' | 'locker' | 'press' | 'tv' | 'airport' | 'tunnel';
export type CastId = 'rival' | 'coach' | 'agent' | 'pundit';

/** `share` è una quota del premio della tappa appena vinta, fra -1 e 1. */
export type Effect = { kind: 'money'; share: number } | { kind: 'skill'; skill: SkillId };

export interface ChoiceDef {
  voice: Voice;
  bonds: Partial<Record<BondId, 1 | -1>>;
  /** Al massimo un effetto `money` e uno `skill`, applicati nell'ordine. */
  effects?: readonly Effect[];
}

export interface SceneDef {
  id: SceneId;
  after: string;
  place: PlaceKind;
  cast: readonly CastId[];
  /** Rapporto che sceglie la versione della prima battuta. */
  openBy?: BondId;
  /** Idem per la seconda battuta; senza, la seconda battuta non c'è o è unica. */
  secondBy?: BondId;
  /** Sempre nell'ordine [heart, rebel, pro]. */
  choices: readonly [ChoiceDef, ChoiceDef, ChoiceDef];
}

export interface StoryState {
  bonds: Record<BondId, number>;
  answers: Partial<Record<SceneId, number>>;
  pending?: SceneId;
}

// Qui perché career.ts ne ha bisogno e story.ts importa da career.ts: evita il ciclo.
export function newStory(): StoryState {
  return { bonds: { coach: 0, rival: 0, press: 0 }, answers: {} };
}

// Valori dimostrativi, da tarare dopo la prova.
export const SCENES: readonly SceneDef[] = [
  {
    id: 'campetto',
    after: 'rival',
    place: 'street',
    cast: ['rival'],
    choices: [
      { voice: 'heart', bonds: { rival: 1 }, effects: [{ kind: 'money', share: -0.3 }] },
      { voice: 'rebel', bonds: { rival: -1, press: 1 } },
      { voice: 'pro', bonds: { press: -1 }, effects: [{ kind: 'skill', skill: 'control' }] },
    ],
  },
  {
    id: 'bell',
    after: 'youth_trial',
    place: 'locker',
    cast: ['coach'],
    openBy: 'rival',
    choices: [
      { voice: 'heart', bonds: { coach: 1, press: -1 } },
      { voice: 'rebel', bonds: { coach: -1, press: 1 } },
      { voice: 'pro', bonds: {}, effects: [{ kind: 'money', share: -0.2 }, { kind: 'skill', skill: 'control' }] },
    ],
  },
  {
    id: 'contract',
    after: 'youth_cup',
    place: 'locker',
    cast: ['agent'],
    openBy: 'coach',
    choices: [
      { voice: 'heart', bonds: { coach: 1 }, effects: [{ kind: 'money', share: -0.3 }] },
      { voice: 'rebel', bonds: { coach: -1 }, effects: [{ kind: 'money', share: 1.0 }] },
      { voice: 'pro', bonds: { press: -1 }, effects: [{ kind: 'money', share: 0.4 }] },
    ],
  },
  {
    id: 'outburst',
    after: 'pro_2',
    place: 'press',
    cast: ['coach'],
    openBy: 'coach',
    choices: [
      { voice: 'heart', bonds: { coach: 1 }, effects: [{ kind: 'money', share: -0.3 }] },
      { voice: 'rebel', bonds: { coach: -1, press: 1 } },
      { voice: 'pro', bonds: { press: -1 }, effects: [{ kind: 'skill', skill: 'shooting' }] },
    ],
  },
  {
    id: 'zero',
    after: 'top_1',
    place: 'tv',
    cast: ['rival'],
    openBy: 'rival',
    choices: [
      { voice: 'heart', bonds: { rival: 1, press: -1 } },
      { voice: 'rebel', bonds: { rival: -1, press: 1 } },
      { voice: 'pro', bonds: {}, effects: [{ kind: 'money', share: -0.2 }, { kind: 'skill', skill: 'control' }] },
    ],
  },
  {
    id: 'pendulum',
    after: 'top_3',
    place: 'tv',
    cast: ['pundit'],
    openBy: 'press',
    choices: [
      { voice: 'heart', bonds: { press: 1, coach: -1 } },
      { voice: 'rebel', bonds: { press: -1 }, effects: [{ kind: 'money', share: 0.5 }] },
      { voice: 'pro', bonds: { coach: 1, press: -1 } },
    ],
  },
  {
    id: 'airport',
    after: 'continental',
    place: 'airport',
    cast: ['agent'],
    openBy: 'coach',
    choices: [
      { voice: 'heart', bonds: { coach: 1, press: 1 }, effects: [{ kind: 'money', share: -0.6 }] },
      { voice: 'rebel', bonds: { coach: -1, press: -1 }, effects: [{ kind: 'money', share: 1.0 }] },
      { voice: 'pro', bonds: { press: -1 }, effects: [{ kind: 'money', share: 0.5 }] },
    ],
  },
  {
    id: 'tunnel',
    after: 'world_cup',
    place: 'tunnel',
    cast: ['rival', 'coach'],
    openBy: 'coach',
    secondBy: 'rival',
    choices: [
      { voice: 'heart', bonds: { rival: 1, coach: -1 } },
      { voice: 'rebel', bonds: { rival: -1, press: 1 } },
      { voice: 'pro', bonds: { rival: -1 }, effects: [{ kind: 'skill', skill: 'shooting' }] },
    ],
  },
];

export function sceneAfter(s: StoryState, stageId: string): SceneId | undefined {
  const scene = SCENES.find((d) => d.after === stageId);
  return scene && s.answers[scene.id] === undefined ? scene.id : undefined;
}
