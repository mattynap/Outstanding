import { describe, expect, it } from 'vitest';
import { createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { PARAMS, withParams, type Params } from '../src/sim/params';
import type { ActionSetup, ActionState, TickInput } from '../src/sim/types';
import { mateCue, type MateCue } from '../src/view/mateCue';

const STILL: TickInput = { move: { x: 0, y: 0 } };
const PASS: TickInput = { ...STILL, pass: true };
const NEAR: ActionSetup = { player: { x: 0, y: 12 }, mate: { x: -4, y: 20 }, defenders: [] };

/** Passaggio al primo tick, richiamo al tick `recallAt`; il segnale di ogni tick fino all'esito. */
function cues(setup: ActionSetup, params: Params = PARAMS, recallAt = -1) {
  let s: ActionState = createAction(setup, INITIAL_SKILLS, params);
  const out: (MateCue | undefined)[] = [];
  for (let i = 0; i < params.maxTicks && !s.outcome; i++) {
    s = step(s, i === 0 || i === recallAt ? PASS : STILL, params);
    out.push(mateCue(s, params));
  }
  return { out, end: s };
}
const kinds = (list: (MateCue | undefined)[]) =>
  list.map((c) => c?.kind ?? 'none').filter((k, i, a) => k !== a[i - 1]);

describe('mate cue', () => {
  it('nothing while I have the ball', () => {
    expect(mateCue(createAction(NEAR, INITIAL_SKILLS))).toBeUndefined();
  });

  it('pass, control, windup, then nothing once the shot is gone', () => {
    const { out } = cues(NEAR);
    expect(kinds(out)).toEqual(['none', 'incoming', 'hold', 'windup', 'none']);
  });

  it('the hold ring only closes, and so does the windup', () => {
    const { out } = cues(NEAR);
    for (const kind of ['hold', 'windup'] as const) {
      const p = out.flatMap((c) => (c?.kind === kind ? [c.progress] : []));
      expect(p.length).toBeGreaterThan(2);
      expect(p[0]).toBeGreaterThanOrEqual(0);
      expect(p.at(-1)).toBeLessThanOrEqual(1);
      for (let i = 1; i < p.length; i++) expect(p[i]).toBeGreaterThan(p[i - 1]!);
    }
  });

  it('waits with a fixed sign when neither line is free', () => {
    // Fuori tiro; dopo il passaggio mi sposto dietro un difensore fermo: il ritorno è chiuso.
    const p = withParams({
      maxTicks: 240,
      defender: { ...PARAMS.defender, speed: 0, tackleRange: 0 },
      mate: { ...PARAMS.mate, shootRange: 0 },
    });
    let s: ActionState = createAction(
      { player: { x: 0, y: 6 }, mate: { x: -6, y: 9 }, defenders: [{ x: 0, y: 7.6 }] },
      INITIAL_SKILLS,
      p,
    );
    const out: (MateCue | undefined)[] = [];
    for (let i = 0; i < p.maxTicks && !s.outcome; i++) {
      const move = i > 0 && s.player.pos.x < 4 ? { x: 1, y: 0 } : { x: 0, y: 0 };
      s = step(s, i === 0 ? PASS : { move }, p);
      out.push(mateCue(s, p));
    }
    // L'ultimo «none» è il tick del tempo scaduto.
    expect(kinds(out)).toEqual(['none', 'incoming', 'hold', 'wait', 'none']);
    expect(s.outcome?.cause).toBe('time_up');
    expect(out.at(-2)).toEqual({ kind: 'wait', recalled: false });
  });

  it('the recall shows while the pass flies and while he controls', () => {
    const { out } = cues(NEAR, PARAMS, 25);
    const recalled = out.filter((c) => c && c.kind !== 'windup' && c.recalled);
    expect(recalled.length).toBeGreaterThan(0);
    // Richiamato non tira: nessuna preparazione.
    expect(kinds(out)).not.toContain('windup');
  });

  it('nothing after the outcome', () => {
    const { end } = cues(NEAR);
    expect(end.outcome).toBeDefined();
    expect(mateCue(end)).toBeUndefined();
  });
});
