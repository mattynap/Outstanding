import { PARAMS, type Params } from '../params';
import type { ActionSetup, ActionState, Vec } from '../types';
import { CAREER, type SkillId } from './content';

/** Un tentativo: la situazione di partenza e, nel controllo, le porte da toccare entro il tempo. */
interface DrillTry {
  setup: ActionSetup;
  gates?: readonly Vec[];
  /** Tick a disposizione per chiudere il percorso. */
  ticks?: number;
}

/** Raggio di una porta del percorso, in metri. */
export const GATE_RADIUS = 1.5;

// Il compagno serve solo nel passaggio: negli altri esercizi sta largo, fuori dal gioco.
const WIDE_LEFT: Vec = { x: -17, y: 6 };
const WIDE_RIGHT: Vec = { x: 17, y: 6 };

/**
 * Le situazioni di ogni esercizio; i tentativi le percorrono in ordine e poi ricominciano.
 * Tiro: solo il portiere, il tiro da fermo viene parato. Dribbling: un difensore davanti.
 * Passaggio: la linea è chiusa, va aperta muovendosi. Controllo: percorso a porte, a tempo
 * (chi va dritto da una porta all'altra ci mette circa due terzi del tempo concesso).
 */
const TRIES: Record<SkillId, readonly DrillTry[]> = {
  shooting: [
    { setup: { player: { x: 0, y: 14 }, mate: WIDE_LEFT, defenders: [] } },
    { setup: { player: { x: -7, y: 17 }, mate: WIDE_RIGHT, defenders: [] } },
    { setup: { player: { x: 7, y: 17 }, mate: WIDE_LEFT, defenders: [] } },
  ],
  dribbling: [
    { setup: { player: { x: 0, y: 8 }, mate: WIDE_LEFT, defenders: [{ x: 0, y: 15 }] } },
    { setup: { player: { x: -6, y: 10 }, mate: WIDE_RIGHT, defenders: [{ x: -4, y: 17 }] } },
    { setup: { player: { x: 6, y: 10 }, mate: WIDE_LEFT, defenders: [{ x: 4, y: 17 }] } },
  ],
  passing: [
    {
      setup: { player: { x: 8, y: 10 }, mate: { x: -4, y: 20 }, defenders: [{ x: 3.9, y: 12.4 }] },
    },
    {
      setup: { player: { x: -8, y: 10 }, mate: { x: 4, y: 20 }, defenders: [{ x: -3.9, y: 12.4 }] },
    },
    {
      setup: { player: { x: 0, y: 8 }, mate: { x: 6, y: 20 }, defenders: [{ x: 2.5, y: 11.2 }] },
    },
  ],
  control: [
    {
      setup: { player: { x: 0, y: 5 }, mate: WIDE_RIGHT, defenders: [] },
      gates: [
        { x: -6, y: 11 },
        { x: 6, y: 16 },
        { x: -6, y: 21 },
      ],
      ticks: 480,
    },
    {
      setup: { player: { x: 0, y: 5 }, mate: WIDE_LEFT, defenders: [] },
      gates: [
        { x: 6, y: 11 },
        { x: -6, y: 16 },
        { x: 6, y: 21 },
      ],
      ticks: 480,
    },
    {
      setup: { player: { x: 0, y: 5 }, mate: WIDE_RIGHT, defenders: [] },
      gates: [
        { x: -5, y: 12 },
        { x: 5, y: 12 },
        { x: 0, y: 20 },
      ],
      ticks: 400,
    },
  ],
};

const tryOf = (skill: SkillId, index: number): DrillTry =>
  TRIES[skill][index % TRIES[skill].length]!;

export function drillSetup(skill: SkillId, index: number): ActionSetup {
  return tryOf(skill, index).setup;
}

export function drillGates(skill: SkillId, index: number): readonly Vec[] {
  return tryOf(skill, index).gates ?? [];
}

/** Tick ancora a disposizione nel tentativo; `undefined` se l'esercizio non è a tempo. */
export function ticksLeft(skill: SkillId, index: number, s: ActionState): number | undefined {
  const limit = tryOf(skill, index).ticks;
  return limit === undefined ? undefined : Math.max(0, limit - s.tick);
}

export interface TryStep {
  /** Porte già toccate. */
  gate: number;
  /** Riuscito, fallito, o ancora in corso (`undefined`). */
  result?: boolean;
}

/**
 * Come va il tentativo dopo questo tick. Si legge da eventi, esito e posizioni dell'azione:
 * nessuna regola nuova nella simulazione. `gate` è il conto delle porte arrivato fin qui.
 */
export function stepTry(skill: SkillId, index: number, gate: number, s: ActionState): TryStep {
  const settle = (hit: boolean): TryStep =>
    hit ? { gate, result: true } : s.outcome ? { gate, result: false } : { gate };
  if (skill === 'shooting') {
    if (!s.outcome) return { gate };
    return { gate, result: s.outcome.kind === 'goal' && s.outcome.scorer === 'player' };
  }
  if (skill === 'dribbling') {
    return settle(s.events.some((e) => e.type === 'dribble' && e.result === 'beaten'));
  }
  if (skill === 'passing') {
    return settle(s.events.some((e) => e.type === 'received' && e.by === 'mate'));
  }
  const gates = drillGates(skill, index);
  const next = gates[gate];
  const touched =
    !!next &&
    s.ball.owner === 'player' &&
    Math.hypot(s.player.pos.x - next.x, s.player.pos.y - next.y) <= GATE_RADIUS;
  const done = gate + (touched ? 1 : 0);
  if (done >= gates.length) return { gate: done, result: true };
  if (s.outcome || ticksLeft(skill, index, s) === 0) return { gate: done, result: false };
  return { gate: done };
}

export type DrillPhase = 'intro' | 'action' | 'transition' | 'summary';

/** Una serie di tentativi sullo stesso esercizio; stessa forma della sfida, esiti sì/no. */
export interface DrillState {
  skill: SkillId;
  phase: DrillPhase;
  /** Indice del tentativo corrente (in transizione: quello appena concluso). */
  index: number;
  results: boolean[];
  transitionMsLeft: number;
}

export function createDrill(skill: SkillId): DrillState {
  return { skill, phase: 'intro', index: 0, results: [], transitionMsLeft: 0 };
}

export function startDrill(d: DrillState): DrillState {
  return d.phase === 'intro' ? { ...d, phase: 'action' } : d;
}

/** Conta il tentativo una volta sola. */
export function recordTry(d: DrillState, hit: boolean, params: Params = PARAMS): DrillState {
  if (d.phase !== 'action') return d;
  return {
    ...d,
    phase: 'transition',
    results: [...d.results, hit],
    transitionMsLeft: params.challenge.transitionMs,
  };
}

export function skipDrillTransition(d: DrillState): DrillState {
  if (d.phase !== 'transition') return d;
  return d.results.length >= CAREER.drill.tries
    ? { ...d, phase: 'summary', transitionMsLeft: 0 }
    : { ...d, phase: 'action', index: d.index + 1, transitionMsLeft: 0 };
}

export function advanceDrillTransition(d: DrillState, ms: number): DrillState {
  if (d.phase !== 'transition' || !(ms > 0)) return d;
  const left = d.transitionMsLeft - ms;
  return left > 0 ? { ...d, transitionMsLeft: left } : skipDrillTransition(d);
}

export function successes(d: DrillState): number {
  return d.results.filter(Boolean).length;
}
