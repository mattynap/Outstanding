import { currentScenario, points, summarize, type ChallengeState } from '../sim/challenge';
import { PARAMS, type Params } from '../sim/params';
import { CHALLENGE_TEXT as T, OBSTACLE_TEXT, outcomeText, SCENARIO_TITLE } from '../text/it';

export type Panel =
  | { kind: 'intro'; title: string; lines: string[]; button: string }
  | { kind: 'transition'; title: string; lines: string[]; hint: string; goal: boolean }
  | {
      kind: 'summary';
      title: string;
      won: boolean;
      lines: string[];
      rows: string[];
      button: string;
    };

/** Cosa scrivere nel pannello della fase. Mentre si gioca non c'è pannello. */
export function challengePanel(c: ChallengeState, params: Params = PARAMS): Panel | undefined {
  const { target, scenarios } = params.challenge;
  if (c.phase === 'action') return undefined;
  if (c.phase === 'intro') {
    return {
      kind: 'intro',
      title: T.introTitle,
      lines: [T.introTarget(target, scenarios.length), T.introBody],
      button: T.start,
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
  return {
    kind: 'summary',
    title: s.won ? T.won : T.lost,
    won: s.won,
    lines: [
      T.total(s.points, scenarios.length),
      T.goals(s.ownGoals, s.mateGoals, s.assists),
      s.obstacles.length
        ? T.obstacle(s.obstacles.map((f) => OBSTACLE_TEXT[f]).join(' e '))
        : T.noObstacle,
    ],
    rows: s.rows.map(
      (r) =>
        `${r.point ? T.point : T.noPoint} ${SCENARIO_TITLE[r.scenario]}: ${outcomeText(r.outcome)}`,
    ),
    button: T.retry,
  };
}

/** Riga di stato durante l'azione. */
export function statusLine(c: ChallengeState, params: Params = PARAMS): string {
  return T.status(
    c.index + 1,
    params.challenge.scenarios.length,
    SCENARIO_TITLE[currentScenario(c, params).id],
    points(c),
  );
}
