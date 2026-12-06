import { describe, expect, it } from 'vitest';
import {
  acceptProposal,
  activeChallenge,
  advanceTransition,
  createCampaign,
  isFinal,
  restartCampaign,
  retryChallenge,
  toProposal,
  withChallenge,
  createChallenge,
  currentScenario,
  familyOf,
  OBSTACLE_FAMILIES,
  points,
  recordOutcome,
  skipTransition,
  startChallenge,
  summarize,
} from '../src/sim/challenge';
import { PARAMS } from '../src/sim/params';
import { ALL_CAUSES } from '../src/sim/types';
import type { CauseCode, Outcome } from '../src/sim/types';

const GOAL: Outcome = { kind: 'goal', cause: 'goal', scorer: 'player', shotBy: 'player' };
const MISS: Outcome = { kind: 'wide', cause: 'shot_wide_left', shotBy: 'player' };
const play = (outs: Outcome[]) =>
  outs.reduce((c, o) => skipTransition(recordOutcome(c, o)), startChallenge(createChallenge()));

describe('challenge sequence', () => {
  it('starts on the intro and plays the five scenarios in the spec order', () => {
    expect(createChallenge()).toMatchObject({ phase: 'intro', index: 0, results: [] });
    const ids: string[] = [];
    let c = startChallenge(createChallenge());
    while (c.phase === 'action') {
      ids.push(currentScenario(c).id);
      c = skipTransition(recordOutcome(c, MISS));
    }
    expect(ids).toEqual(['counter', 'wing', 'between', 'longshot', 'box']);
    expect(c.phase).toBe('summary');
  });

  it('uses the positions of the spec', () => {
    const at = (p: number[], m: number[], d: number[]) => ({
      player: { x: p[0], y: p[1] },
      mate: { x: m[0], y: m[1] },
      defenders: [{ x: d[0], y: d[1] }],
    });
    expect(PARAMS.challenge.scenarios.map((s) => s.setup)).toEqual([
      at([0, 4], [6, 18], [0, 16]),
      at([-15, 16], [-2, 24], [-11, 20]),
      at([0, 12], [-7, 17], [0, 17]),
      at([3, 9], [-9, 20], [2, 19]),
      at([4, 21], [-4, 23], [2, 25]),
    ]);
    expect(PARAMS.challenge).toMatchObject({ target: 3, skill: 40, transitionMs: 1500 });
  });

  it('counts an outcome once, however many times it is read', () => {
    const a = recordOutcome(startChallenge(createChallenge()), GOAL);
    expect(recordOutcome(a, GOAL)).toBe(a);
    expect(a.results).toHaveLength(1);
    expect(points(a)).toBe(1);
  });

  it('ignores outcomes outside the action phase', () => {
    const intro = createChallenge();
    expect(recordOutcome(intro, GOAL)).toBe(intro);
    const done = play([GOAL, GOAL, GOAL, GOAL, GOAL]);
    expect(recordOutcome(done, GOAL)).toBe(done);
  });

  it('gives at most one point per action', () => {
    expect(points(play([GOAL, GOAL, GOAL, GOAL, GOAL]))).toBe(5);
  });

  it('runs the transition for 1.5 s of game time, then moves on', () => {
    const t = recordOutcome(startChallenge(createChallenge()), MISS);
    expect(t).toMatchObject({ phase: 'transition', index: 0, transitionMsLeft: 1500 });
    const mid = advanceTransition(t, 1499);
    expect(mid.phase).toBe('transition');
    expect(advanceTransition(mid, 1)).toMatchObject({ phase: 'action', index: 1 });
    expect(advanceTransition(t, 0)).toBe(t);
    expect(advanceTransition(t, Number.NaN)).toBe(t);
  });

  it('skipping the transition goes straight to the next action', () => {
    const t = recordOutcome(startChallenge(createChallenge()), MISS);
    expect(skipTransition(t)).toMatchObject({ phase: 'action', index: 1 });
  });

  it('skip and advance do nothing outside the transition', () => {
    const a = startChallenge(createChallenge());
    expect(skipTransition(a)).toBe(a);
    expect(advanceTransition(a, 5000)).toBe(a);
  });

  it('shows the transition after the fifth action too, then the summary', () => {
    const c = recordOutcome(play([MISS, MISS, MISS, MISS]), GOAL);
    expect(c).toMatchObject({ phase: 'transition', index: 4 });
    expect(skipTransition(c).phase).toBe('summary');
    expect(advanceTransition(c, 1500).phase).toBe('summary');
  });

  it('start works only from the intro', () => {
    const a = startChallenge(createChallenge());
    expect(startChallenge(a)).toBe(a);
  });
});

describe('challenge summary', () => {
  it('every cause that is not a goal belongs to exactly one family', () => {
    const all = Object.values(OBSTACLE_FAMILIES).flat();
    expect(new Set(all).size).toBe(all.length);
    const goals = ['goal', 'goal_carried', 'goal_post', 'goal_parried', 'goal_tackled'];
    expect([...all].sort()).toEqual(ALL_CAUSES.filter((c) => !goals.includes(c)).sort());
    for (const g of goals) expect(familyOf(g as CauseCode)).toBeUndefined();
  });

  it('wins at 3 and loses at 2', () => {
    expect(summarize(play([GOAL, GOAL, GOAL, MISS, MISS]))).toMatchObject({ won: true, points: 3 });
    expect(summarize(play([GOAL, GOAL, MISS, MISS, MISS]))).toMatchObject({
      won: false,
      points: 2,
    });
  });

  it('tells own goals, mate goals and assists apart', () => {
    const ASSIST: Outcome = {
      kind: 'goal',
      cause: 'goal',
      scorer: 'mate',
      shotBy: 'mate',
      assist: true,
    };
    const MATE: Outcome = { kind: 'goal', cause: 'goal_parried', scorer: 'mate', shotBy: 'mate' };
    expect(summarize(play([GOAL, ASSIST, MATE, MISS, MISS]))).toMatchObject({
      points: 3,
      ownGoals: 1,
      mateGoals: 2,
      assists: 1,
    });
  });

  it('lists the five actions with scenario, outcome and point', () => {
    const s = summarize(play([GOAL, MISS, MISS, MISS, MISS]));
    expect(s.rows.map((r) => r.scenario)).toEqual([
      'counter',
      'wing',
      'between',
      'longshot',
      'box',
    ]);
    expect(s.rows.map((r) => r.point)).toEqual([true, false, false, false, false]);
    expect(s.rows[1]!.outcome).toBe(MISS);
  });

  it('names the most frequent obstacle among the actions without a point', () => {
    const TACKLED: Outcome = { kind: 'lost', cause: 'tackled_closed_down' };
    const TIME: Outcome = { kind: 'timeout', cause: 'time_up' };
    expect(summarize(play([MISS, MISS, TACKLED, TIME, GOAL])).obstacles).toEqual(['shot']);
  });

  it('shows every tied family, in the fixed order', () => {
    const TACKLED: Outcome = { kind: 'lost', cause: 'mate_tackled' };
    const PASS: Outcome = { kind: 'intercepted', cause: 'pass_slow' };
    expect(summarize(play([PASS, TACKLED, MISS, GOAL, GOAL])).obstacles).toEqual([
      'shot',
      'pass',
      'possession',
    ]);
  });

  it('has no obstacle with five points', () => {
    expect(summarize(play([GOAL, GOAL, GOAL, GOAL, GOAL])).obstacles).toEqual([]);
  });

  it('a shot missed by the mate is still «shot»', () => {
    const MATE_MISS: Outcome = { kind: 'saved', cause: 'shot_saved', shotBy: 'mate' };
    expect(summarize(play([MATE_MISS, GOAL, GOAL, GOAL, GOAL])).obstacles).toEqual(['shot']);
  });

  it('describes a challenge still in progress', () => {
    const c = recordOutcome(startChallenge(createChallenge()), GOAL);
    expect(summarize(c)).toMatchObject({ points: 1, won: false });
    expect(summarize(c).rows).toHaveLength(1);
  });
});

describe('campaign', () => {
  const round = (r: 0 | 1, outs: Outcome[]) =>
    outs.reduce((c, o) => skipTransition(recordOutcome(c, o)), startChallenge(createChallenge(r)));
  const FIVE = [GOAL, MISS, MISS, MISS, MISS];
  const firstDone = () => withChallenge(createCampaign(), round(0, FIVE));
  const finalState = () =>
    withChallenge(
      acceptProposal(toProposal(firstDone())),
      round(1, [GOAL, GOAL, GOAL, MISS, MISS]),
    );

  it('the second challenge has the same scenarios and target, with one more defender', () => {
    const { scenarios, secondScenarios } = PARAMS.challenge;
    expect(secondScenarios.map((s) => s.id)).toEqual(scenarios.map((s) => s.id));
    secondScenarios.forEach((s, i) => {
      const base = scenarios[i]!.setup;
      expect(s.setup.player).toEqual(base.player);
      expect(s.setup.mate).toEqual(base.mate);
      expect(s.setup.defenders).toHaveLength(base.defenders.length + 1);
      expect(s.setup.defenders.slice(0, -1)).toEqual(base.defenders);
    });
    expect(currentScenario(startChallenge(createChallenge(1))).setup.defenders).toHaveLength(2);
    expect(summarize(round(1, [GOAL, GOAL, GOAL, MISS, MISS])).won).toBe(true);
    expect(summarize(round(1, [GOAL, GOAL, MISS, MISS, MISS])).won).toBe(false);
  });

  it('every second defender starts inside the pitch, away from the others', () => {
    const { halfWidth, goalLineY } = PARAMS.field;
    for (const { setup } of PARAMS.challenge.secondScenarios) {
      const d = setup.defenders.at(-1)!;
      expect(Math.abs(d.x)).toBeLessThan(halfWidth);
      expect(d.y).toBeGreaterThan(0);
      expect(d.y).toBeLessThan(goalLineY);
      for (const other of [setup.player, setup.mate, ...setup.defenders.slice(0, -1)]) {
        expect(Math.hypot(d.x - other.x, d.y - other.y)).toBeGreaterThan(1);
      }
    }
  });

  it('goes first challenge → proposal → second challenge → final summary', () => {
    let k = createCampaign();
    expect(k.stage).toBe('first');
    expect(activeChallenge(k).round).toBe(0);
    k = firstDone();
    k = toProposal(k);
    expect(k.stage).toBe('proposal');
    k = acceptProposal(k);
    expect(k.stage).toBe('second');
    expect(activeChallenge(k)).toMatchObject({ round: 1, phase: 'intro', results: [] });
    expect(isFinal(k)).toBe(false);
    expect(isFinal(finalState())).toBe(true);
  });

  it('a lost first challenge does not block the second', () => {
    const k = acceptProposal(toProposal(firstDone()));
    expect(summarize(k.first).won).toBe(false);
    expect(k.stage).toBe('second');
  });

  it('the proposal opens only from the first summary', () => {
    const k = createCampaign();
    expect(toProposal(k)).toBe(k);
    const playing = withChallenge(k, startChallenge(k.first));
    expect(toProposal(playing)).toBe(playing);
    expect(acceptProposal(firstDone()).stage).toBe('first');
    const done = finalState();
    expect(toProposal(done)).toBe(done);
  });

  it('retry resets only the challenge just played', () => {
    const first = retryChallenge(firstDone());
    expect(first).toMatchObject({ stage: 'first', first: { phase: 'intro', results: [] } });
    const done = finalState();
    const again = retryChallenge(done);
    expect(again.second).toMatchObject({ round: 1, phase: 'intro', results: [] });
    expect(again.first).toBe(done.first);
    expect(again.stage).toBe('second');
  });

  it('retry does nothing outside a summary or during the proposal', () => {
    const k = createCampaign();
    expect(retryChallenge(k)).toBe(k);
    const p = toProposal(firstDone());
    expect(retryChallenge(p)).toBe(p);
  });

  it('nothing reaches the frozen first challenge during the proposal', () => {
    const p = toProposal(firstDone());
    expect(withChallenge(p, createChallenge())).toBe(p);
  });

  it('restart works only from the final summary', () => {
    const mid = firstDone();
    expect(restartCampaign(mid)).toBe(mid);
    expect(restartCampaign(finalState())).toEqual(createCampaign());
  });

  it('the proposal follows the last attempt played, not an earlier one', () => {
    const retried = withChallenge(
      retryChallenge(firstDone()),
      round(0, [GOAL, GOAL, GOAL, GOAL, MISS]),
    );
    expect(summarize(toProposal(retried).first).won).toBe(true);
  });
});
