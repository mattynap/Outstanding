import { PARAMS, type Params } from './params';
import type { CauseCode, Outcome, Scenario, ScenarioId } from './types';

export type ChallengePhase = 'intro' | 'action' | 'transition' | 'summary';

export interface ChallengeState {
  phase: ChallengePhase;
  /** Indice dell'azione corrente (in transizione: quella appena conclusa). */
  index: number;
  /** Un esito per azione conclusa, nell'ordine. */
  results: Outcome[];
  /** Solo in transizione. */
  transitionMsLeft: number;
}

export function createChallenge(): ChallengeState {
  return { phase: 'intro', index: 0, results: [], transitionMsLeft: 0 };
}

export function startChallenge(c: ChallengeState): ChallengeState {
  return c.phase === 'intro' ? { ...c, phase: 'action' } : c;
}

/** Conta l'azione una volta sola: fuori dalla fase di gioco l'esito non cambia nulla. */
export function recordOutcome(
  c: ChallengeState,
  o: Outcome,
  params: Params = PARAMS,
): ChallengeState {
  if (c.phase !== 'action') return c;
  return {
    ...c,
    phase: 'transition',
    results: [...c.results, o],
    transitionMsLeft: params.challenge.transitionMs,
  };
}

export function skipTransition(c: ChallengeState, params: Params = PARAMS): ChallengeState {
  if (c.phase !== 'transition') return c;
  const done = c.results.length >= params.challenge.scenarios.length;
  return done
    ? { ...c, phase: 'summary', transitionMsLeft: 0 }
    : { ...c, phase: 'action', index: c.index + 1, transitionMsLeft: 0 };
}

/** ms è tempo di gioco: chi chiama lo limita, così una pausa lunga non salta la transizione. */
export function advanceTransition(
  c: ChallengeState,
  ms: number,
  params: Params = PARAMS,
): ChallengeState {
  if (c.phase !== 'transition' || !(ms > 0)) return c;
  const left = c.transitionMsLeft - ms;
  return left > 0 ? { ...c, transitionMsLeft: left } : skipTransition(c, params);
}

export function points(c: ChallengeState): number {
  return c.results.filter((o) => o.kind === 'goal').length;
}

export function currentScenario(c: ChallengeState, params: Params = PARAMS): Scenario {
  const list = params.challenge.scenarios;
  return list[Math.min(c.index, list.length - 1)]!;
}

export type ObstacleFamily = 'shot' | 'dribble' | 'pass' | 'possession' | 'loose' | 'time';

/** Ogni causa senza gol sta in una sola famiglia (spec del 2026-12-03, §5). */
export const OBSTACLE_FAMILIES: Record<ObstacleFamily, readonly CauseCode[]> = {
  shot: [
    'shot_wide_left',
    'shot_wide_right',
    'shot_post',
    'shot_saved',
    'parried_out',
    'shot_too_weak',
    'shot_blocked',
    'shot_backward',
  ],
  dribble: ['dribble_early', 'dribble_late'],
  pass: ['pass_lane_blocked', 'pass_slow', 'pass_out', 'return_missed', 'return_intercepted'],
  possession: [
    'tackled_ball_far',
    'tackled_closed_down',
    'tackled_out',
    'carried_out',
    'carried_saved',
    'mate_tackled',
  ],
  loose: ['loose_ball_lost', 'rebound_saved'],
  time: ['time_up'],
};
const FAMILY_ORDER = Object.keys(OBSTACLE_FAMILIES) as ObstacleFamily[];
const FAMILY_OF = new Map<CauseCode, ObstacleFamily>(
  FAMILY_ORDER.flatMap((f) => OBSTACLE_FAMILIES[f].map((c) => [c, f] as const)),
);

export function familyOf(cause: CauseCode): ObstacleFamily | undefined {
  return FAMILY_OF.get(cause);
}

export interface ChallengeSummary {
  won: boolean;
  points: number;
  ownGoals: number;
  /** Gol del compagno, assist compresi. */
  mateGoals: number;
  assists: number;
  rows: { scenario: ScenarioId; outcome: Outcome; point: boolean }[];
  /** Famiglie più frequenti fra le azioni senza punto, in ordine fisso. Vuoto con tutti i punti. */
  obstacles: ObstacleFamily[];
}

/** Vale in ogni fase: descrive le azioni giocate fin lì. */
export function summarize(c: ChallengeState, params: Params = PARAMS): ChallengeSummary {
  const goals = c.results.filter((o) => o.kind === 'goal');
  const mateGoals = goals.filter((o) => o.scorer === 'mate').length;
  const count = new Map<ObstacleFamily, number>();
  for (const o of c.results) {
    const f = o.kind === 'goal' ? undefined : familyOf(o.cause);
    if (f) count.set(f, (count.get(f) ?? 0) + 1);
  }
  const top = Math.max(0, ...count.values());
  return {
    won: goals.length >= params.challenge.target,
    points: goals.length,
    ownGoals: goals.length - mateGoals,
    mateGoals,
    assists: goals.filter((o) => o.assist).length,
    rows: c.results.map((outcome, i) => ({
      scenario: params.challenge.scenarios[i]!.id,
      outcome,
      point: outcome.kind === 'goal',
    })),
    obstacles: FAMILY_ORDER.filter((f) => top > 0 && count.get(f) === top),
  };
}
