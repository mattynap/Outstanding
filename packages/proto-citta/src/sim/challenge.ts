import { PARAMS, type Params } from './params';
import type { CauseCode, Outcome, Scenario, ScenarioId } from './types';

export type ChallengePhase = 'intro' | 'action' | 'transition' | 'summary';

/** 0: la prima sfida; 1: la seconda, con un difensore in più. */
export type Round = 0 | 1;

export interface ChallengeState {
  round: Round;
  phase: ChallengePhase;
  /** Indice dell'azione corrente (in transizione: quella appena conclusa). */
  index: number;
  /** Un esito per azione conclusa, nell'ordine. */
  results: Outcome[];
  /** Solo in transizione. */
  transitionMsLeft: number;
}

export function createChallenge(round: Round = 0): ChallengeState {
  return { round, phase: 'intro', index: 0, results: [], transitionMsLeft: 0 };
}

export function scenariosOf(c: ChallengeState, params: Params = PARAMS): Scenario[] {
  return c.round === 1 ? params.challenge.secondScenarios : params.challenge.scenarios;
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
  const done = c.results.length >= scenariosOf(c, params).length;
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
  const list = scenariosOf(c, params);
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
      scenario: scenariosOf(c, params)[i]!.id,
      outcome,
      point: outcome.kind === 'goal',
    })),
    obstacles: FAMILY_ORDER.filter((f) => top > 0 && count.get(f) === top),
  };
}

export type CampaignStage = 'first' | 'proposal' | 'second';

/** Il ciclo completo: prima sfida, proposta, seconda sfida. */
export interface CampaignState {
  stage: CampaignStage;
  first: ChallengeState;
  second: ChallengeState;
}

export function createCampaign(): CampaignState {
  return { stage: 'first', first: createChallenge(0), second: createChallenge(1) };
}

/** La sfida che si sta giocando; durante la proposta resta la prima, ferma sul riepilogo. */
export function activeChallenge(k: CampaignState): ChallengeState {
  return k.stage === 'second' ? k.second : k.first;
}

/** Sostituisce la sfida che si sta giocando. Durante la proposta non c'è nulla da cambiare. */
export function withChallenge(k: CampaignState, c: ChallengeState): CampaignState {
  if (k.stage === 'proposal' || c === activeChallenge(k)) return k;
  return k.stage === 'second' ? { ...k, second: c } : { ...k, first: c };
}

/** Riepilogo finale: la seconda sfida è stata giocata tutta. */
export function isFinal(k: CampaignState): boolean {
  return k.stage === 'second' && k.second.phase === 'summary';
}

/** «Avanti» dal riepilogo della prima sfida: la proposta vale per il tentativo appena giocato. */
export function toProposal(k: CampaignState): CampaignState {
  return k.stage === 'first' && k.first.phase === 'summary' ? { ...k, stage: 'proposal' } : k;
}

/** La proposta porta sempre alla seconda sfida, vinta o persa la prima. */
export function acceptProposal(k: CampaignState): CampaignState {
  return k.stage === 'proposal' ? { ...k, stage: 'second', second: createChallenge(1) } : k;
}

/** Dal riepilogo: azzera solo la sfida appena giocata. */
export function retryChallenge(k: CampaignState): CampaignState {
  if (k.stage === 'proposal' || activeChallenge(k).phase !== 'summary') return k;
  return k.stage === 'second'
    ? { ...k, second: createChallenge(1) }
    : { ...k, first: createChallenge(0) };
}

/** «Ricomincia», solo dal riepilogo finale. */
export function restartCampaign(k: CampaignState): CampaignState {
  return isFinal(k) ? createCampaign() : k;
}
