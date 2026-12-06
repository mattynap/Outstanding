import { prize, type CareerState, type MatchReport } from '../sim/career/career';
import type { StageDef } from '../sim/career/content';
import { summarize, type ChallengeState } from '../sim/challenge';
import type { Params } from '../sim/params';
import {
  CHALLENGE_TEXT as C,
  CITY_TEXT,
  MATCH_TEXT as T,
  moneyText,
  outcomeText,
  SCENARIO_TITLE,
  STAGE_TEXT,
  TIER_TEXT,
  TROPHY_TEXT,
} from '../text/it';
import { TIERS } from '../sim/career/content';
import { challengePanel, type Panel } from './challengeView';

/** Le righe dei premi dopo una partita chiusa. */
export function rewardLines(r: MatchReport): string[] {
  const money = !r.money
    ? T.noPrize
    : r.won
      ? T.prize(moneyText(r.money)) +
        (r.sponsorMoney ? ` (${T.sponsor(moneyText(r.sponsorMoney))})` : '')
      : T.consolation(moneyText(r.money));
  return [
    r.fame ? `${money} · ${T.fame(r.fame)}` : money,
    ...(r.trophy ? [T.trophy(TROPHY_TEXT[r.trophy] ?? r.trophy)] : []),
    ...(r.tierUp
      ? [T.tierUp(TIER_TEXT[TIERS[r.stage.tier + 1]?.id ?? TIERS[r.stage.tier]!.id])]
      : []),
    ...(r.goalReached ? [T.goal] : []),
    ...(r.won ? [] : [T.retryNote]),
  ];
}

/** Pannello di una partita di carriera: presentazione della tappa, transizione, esito con i premi. */
export function matchPanel(
  stage: StageDef,
  c: ChallengeState,
  career: CareerState,
  report: MatchReport | undefined,
  params: Params,
): Panel | undefined {
  const total = params.challenge.scenarios.length;
  if (c.phase === 'intro') {
    const text = STAGE_TEXT[stage.id];
    return {
      kind: 'intro',
      title: text?.name ?? stage.id,
      lines: [
        ...(text ? [text.line] : []),
        CITY_TEXT.stageDetail(
          stage.target,
          total,
          stage.defenders,
          moneyText(prize(career, stage, true)),
        ),
      ],
      buttons: [
        { id: 'start', label: C.start },
        { id: 'back', label: T.back },
      ],
    };
  }
  if (c.phase !== 'summary') return challengePanel(c, params);
  const s = summarize(c, params);
  return {
    kind: 'summary',
    title: s.won ? T.won : T.lost,
    won: s.won,
    lines: [
      `${C.total(s.points, total)} · ${C.goals(s.ownGoals, s.mateGoals, s.assists)}`,
      ...(report ? rewardLines(report) : []),
    ],
    rows: s.rows.map(
      (r) =>
        `${r.point ? C.point : C.noPoint} ${SCENARIO_TITLE[r.scenario]}: ${outcomeText(r.outcome)}`,
    ),
    buttons: [
      { id: 'back', label: T.back },
      { id: 'again', label: T.again },
    ],
  };
}
