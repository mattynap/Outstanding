import {
  activeChallenge,
  currentScenario,
  isFinal,
  points,
  scenariosOf,
  summarize,
  type CampaignState,
  type ChallengeState,
  type ChallengeSummary,
} from '../sim/challenge';
import { PARAMS, type Params } from '../sim/params';
import { CHALLENGE_TEXT as T, OBSTACLE_TEXT, outcomeText, SCENARIO_TITLE } from '../text/it';

export type ButtonId = 'start' | 'forward' | 'retry' | 'accept' | 'restart' | 'back' | 'again';
export interface PanelButton {
  id: ButtonId;
  label: string;
}

export type Panel =
  | { kind: 'intro'; title: string; lines: string[]; buttons: PanelButton[] }
  | { kind: 'transition'; title: string; lines: string[]; hint: string; goal: boolean }
  | { kind: 'proposal'; title: string; lines: string[]; buttons: PanelButton[] }
  | {
      kind: 'summary' | 'final';
      title: string;
      won: boolean;
      lines: string[];
      rows: string[];
      buttons: PanelButton[];
    };

const obstacleNames = (s: ChallengeSummary) =>
  s.obstacles.length ? s.obstacles.map((f) => OBSTACLE_TEXT[f]).join(' e ') : '';

/** Cosa scrivere nel pannello della fase. Mentre si gioca non c'è pannello. */
export function challengePanel(c: ChallengeState, params: Params = PARAMS): Panel | undefined {
  const { target } = params.challenge;
  const scenarios = scenariosOf(c, params);
  if (c.phase === 'action') return undefined;
  if (c.phase === 'intro') {
    return {
      kind: 'intro',
      title: c.round === 1 ? T.secondTitle : T.introTitle,
      lines: [T.introTarget(target, scenarios.length), c.round === 1 ? T.secondBody : T.introBody],
      buttons: [{ id: 'start', label: T.start }],
    };
  }
  if (c.phase === 'transition') {
    const outcome = c.results[c.results.length - 1]!;
    const next = scenarios[c.index + 1];
    return {
      kind: 'transition',
      title: SCENARIO_TITLE[currentScenario(c, params).id],
      lines: [
        outcomeText(outcome),
        T.score(points(c), target),
        next ? T.next(SCENARIO_TITLE[next.id]) : T.last,
      ],
      hint: T.skip,
      goal: outcome.kind === 'goal',
    };
  }
  const s = summarize(c, params);
  const names = obstacleNames(s);
  return {
    kind: 'summary',
    title: s.won ? T.won : T.lost,
    won: s.won,
    lines: [
      T.total(s.points, scenarios.length),
      T.goals(s.ownGoals, s.mateGoals, s.assists),
      names ? T.obstacle(names) : T.noObstacle,
    ],
    rows: s.rows.map(
      (r) =>
        `${r.point ? T.point : T.noPoint} ${SCENARIO_TITLE[r.scenario]}: ${outcomeText(r.outcome)}`,
    ),
    buttons: [
      ...(c.round === 0 ? [{ id: 'forward' as const, label: T.forward }] : []),
      { id: 'retry', label: T.retry },
    ],
  };
}

/** Pannello del ciclo completo: proposta e riepilogo finale oltre a quelli della sfida in corso. */
export function campaignPanel(k: CampaignState, params: Params = PARAMS): Panel | undefined {
  if (k.stage === 'proposal') {
    // La proposta dipende dall'ultimo tentativo giocato; porta sempre alla seconda sfida.
    const won = summarize(k.first, params).won;
    return {
      kind: 'proposal',
      title: won ? T.observer : T.rival,
      lines: [won ? T.observerLine : T.rivalLine, T.secondBody],
      buttons: [{ id: 'accept', label: T.accept }],
    };
  }
  if (!isFinal(k)) return challengePanel(activeChallenge(k), params);
  const a = summarize(k.first, params);
  const b = summarize(k.second, params);
  const total = params.challenge.scenarios.length;
  const mark = (point: boolean | undefined) => (point ? T.point : T.noPoint);
  const obstacles = [
    [T.firstName, obstacleNames(a)],
    [T.secondName, obstacleNames(b)],
  ].filter(([, names]) => names);
  return {
    kind: 'final',
    title: T.finalTitle,
    won: b.won,
    lines: [
      T.finalLine(T.firstName, a.points, total, a.won),
      T.finalLine(T.secondName, b.points, total, b.won),
      ...obstacles.map(([name, names]) => T.finalObstacle(name!.toLowerCase(), names!)),
    ],
    rows: [
      T.finalHeader,
      ...params.challenge.scenarios.map(
        (s, i) => `${mark(a.rows[i]?.point)}  ${mark(b.rows[i]?.point)}  ${SCENARIO_TITLE[s.id]}`,
      ),
    ],
    buttons: [
      { id: 'retry', label: T.retrySecond },
      { id: 'restart', label: T.restart },
    ],
  };
}

/** Riga di stato durante l'azione. */
export function statusLine(c: ChallengeState, params: Params = PARAMS): string {
  const line = T.status(
    c.index + 1,
    scenariosOf(c, params).length,
    SCENARIO_TITLE[currentScenario(c, params).id],
    points(c),
  );
  return c.round === 1 ? T.secondMark + line : line;
}
