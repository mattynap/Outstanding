import type { SkillId } from './content';

export type Voice = 'heart' | 'rebel' | 'pro';
export type BondId = 'coach' | 'rival' | 'press';
export const BOND_IDS: readonly BondId[] = ['coach', 'rival', 'press'];
export type SceneId =
  | 'campetto'
  | 'delivery'
  | 'selfie'
  | 'bell'
  | 'socks'
  | 'switch'
  | 'contract'
  | 'connection'
  | 'receipt'
  | 'outburst'
  | 'chalk'
  | 'pasta'
  | 'zero'
  | 'replay'
  | 'pendulum'
  | 'dedication'
  | 'airport'
  | 'tunnel'
  | 'echo';
export type PlaceKind =
  'street' | 'locker' | 'press' | 'tv' | 'airport' | 'tunnel' | 'trattoria' | 'podium';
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
    id: 'delivery',
    after: 'scout',
    place: 'street',
    cast: ['coach'],
    openBy: 'coach',
    choices: [
      { voice: 'heart', bonds: { coach: 1, press: -1 } },
      { voice: 'rebel', bonds: { coach: -1, press: 1 } },
      { voice: 'pro', bonds: { press: -1 }, effects: [{ kind: 'skill', skill: 'control' }] },
    ],
  },
  {
    id: 'selfie',
    after: 'street_cup',
    place: 'street',
    cast: ['rival'],
    choices: [
      { voice: 'heart', bonds: { rival: 1 }, effects: [{ kind: 'money', share: -0.1 }] },
      { voice: 'rebel', bonds: { rival: -1, press: 1 } },
      { voice: 'pro', bonds: { rival: -1 }, effects: [{ kind: 'skill', skill: 'dribbling' }] },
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
    id: 'socks',
    after: 'youth_1',
    place: 'locker',
    cast: ['rival', 'coach'],
    openBy: 'rival',
    choices: [
      { voice: 'heart', bonds: { rival: 1 }, effects: [{ kind: 'money', share: -0.1 }] },
      { voice: 'rebel', bonds: { rival: 1, coach: -1 } },
      { voice: 'pro', bonds: { rival: -1 }, effects: [{ kind: 'skill', skill: 'passing' }] },
    ],
  },
  {
    id: 'switch',
    after: 'youth_2',
    place: 'locker',
    cast: ['coach'],
    openBy: 'coach',
    choices: [
      { voice: 'heart', bonds: { coach: 1 }, effects: [{ kind: 'money', share: -0.1 }] },
      { voice: 'rebel', bonds: { coach: -1, press: 1 } },
      { voice: 'pro', bonds: { press: -1 }, effects: [{ kind: 'skill', skill: 'control' }] },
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
    id: 'connection',
    after: 'pro_trial',
    place: 'press',
    cast: ['pundit', 'agent'],
    choices: [
      { voice: 'heart', bonds: { press: 1 }, effects: [{ kind: 'money', share: -0.1 }] },
      { voice: 'rebel', bonds: { press: -1 }, effects: [{ kind: 'money', share: 0.2 }] },
      { voice: 'pro', bonds: { coach: 1, press: -1 } },
    ],
  },
  {
    id: 'receipt',
    after: 'pro_1',
    place: 'trattoria',
    cast: ['agent', 'coach'],
    openBy: 'coach',
    choices: [
      { voice: 'heart', bonds: { coach: 1 }, effects: [{ kind: 'money', share: -0.2 }] },
      { voice: 'rebel', bonds: { coach: -1, press: 1 } },
      { voice: 'pro', bonds: { press: -1 }, effects: [{ kind: 'skill', skill: 'shooting' }] },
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
    id: 'chalk',
    after: 'pro_3',
    place: 'locker',
    cast: ['coach', 'rival'],
    openBy: 'coach',
    choices: [
      { voice: 'heart', bonds: { rival: 1, press: -1 } },
      { voice: 'rebel', bonds: { coach: -1, press: 1 } },
      { voice: 'pro', bonds: { coach: 1 }, effects: [{ kind: 'money', share: -0.2 }, { kind: 'skill', skill: 'passing' }] },
    ],
  },
  {
    id: 'pasta',
    after: 'province_cup',
    place: 'trattoria',
    cast: ['rival', 'agent'],
    choices: [
      { voice: 'heart', bonds: { rival: 1 }, effects: [{ kind: 'money', share: -0.2 }] },
      { voice: 'rebel', bonds: { rival: -1, press: 1 } },
      { voice: 'pro', bonds: { press: -1 }, effects: [{ kind: 'money', share: 0.2 }] },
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
    id: 'replay',
    after: 'top_2',
    place: 'tv',
    cast: ['pundit', 'coach'],
    openBy: 'press',
    choices: [
      { voice: 'heart', bonds: { coach: 1, press: -1 } },
      { voice: 'rebel', bonds: { press: 1, coach: -1 } },
      { voice: 'pro', bonds: { press: -1 }, effects: [{ kind: 'skill', skill: 'passing' }] },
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
    id: 'dedication',
    after: 'title',
    place: 'locker',
    cast: ['rival', 'agent'],
    openBy: 'rival',
    choices: [
      { voice: 'heart', bonds: { rival: 1 }, effects: [{ kind: 'money', share: -0.1 }] },
      { voice: 'rebel', bonds: { rival: -1, press: 1 } },
      { voice: 'pro', bonds: { press: -1 }, effects: [{ kind: 'money', share: 0.2 }] },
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
  {
    id: 'echo',
    after: 'final',
    place: 'podium',
    cast: ['pundit', 'coach', 'rival', 'agent'],
    openBy: 'press',
    choices: [
      { voice: 'heart', bonds: { coach: 1, press: -1 } },
      { voice: 'rebel', bonds: { press: 1, rival: -1 } },
      { voice: 'pro', bonds: { rival: 1 }, effects: [{ kind: 'money', share: -0.2 }] },
    ],
  },
];

export function sceneAfter(s: StoryState, stageId: string): SceneId | undefined {
  const scene = SCENES.find((d) => d.after === stageId);
  return scene && s.answers[scene.id] === undefined ? scene.id : undefined;
}
