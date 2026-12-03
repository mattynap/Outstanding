import { describe, expect, it } from 'vitest';
import { createAction, step } from '../src/sim/action';
import { PARAMS } from '../src/sim/params';
import type { ActionSetup, ActionState, Skills, TickInput, Vec } from '../src/sim/types';

/**
 * Sonde: descrivono cosa succede con tre copioni fissi sui cinque scenari della sfida.
 * Non tarano nulla e non affermano chi segna.
 */
const SKILLS: Skills = { shooting: 40, dribbling: 40, passing: 40, control: 40 };
const SCENARIOS: { name: string; setup: ActionSetup }[] = [
  { name: '1 contropiede', setup: at([0, 4], [6, 18], [0, 16]) },
  { name: '2 fascia', setup: at([-15, 16], [-2, 24], [-11, 20]) },
  { name: '3 tra le linee', setup: at([0, 12], [-7, 17], [0, 17]) },
  { name: '4 tiro da fuori', setup: at([3, 9], [-9, 20], [2, 19]) },
  { name: '5 occasione in area', setup: at([4, 21], [-4, 23], [2, 25]) },
];
/** Costanti dei copioni, non del gioco: da dove si tira, con che forza, quanto dentro il palo. */
const SCRIPT = { shootDistance: 12, power: 0.8, postMargin: 0.6 };

function at(p: [number, number], m: [number, number], d: [number, number]): ActionSetup {
  const v = ([x, y]: [number, number]) => ({ x, y });
  return { player: v(p), mate: v(m), defenders: [v(d)] };
}
const STILL: Vec = { x: 0, y: 0 };
const GOAL: Vec = { x: 0, y: PARAMS.field.goalLineY };
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = (from: Vec, to: Vec): Vec => {
  const d = dist(from, to) || 1;
  return { x: (to.x - from.x) / d, y: (to.y - from.y) / d };
};
/** Tiro verso il lato della porta lontano dal portiere. */
function farShot(s: ActionState): TickInput {
  const side = s.keeper.pos.x > 0 ? -1 : 1;
  const target = { x: side * (PARAMS.field.goalHalfWidth - SCRIPT.postMargin), y: GOAL.y };
  return { move: STILL, shoot: { dir: unit(s.ball.pos, target), power: SCRIPT.power, curve: 0 } };
}

type Policy = (s: ActionState, i: number) => TickInput;
const SCRIPTS: Record<'solitaria' | 'uno-due' | 'assist', () => Policy> = {
  solitaria: () => (s) =>
    dist(s.player.pos, GOAL) <= SCRIPT.shootDistance
      ? farShot(s)
      : { move: unit(s.player.pos, GOAL) },
  'uno-due': () => {
    let recalled = false;
    return (s, i) => {
      if (i === 0) return { move: STILL, pass: true };
      // L'evento `pass` segna la palla davvero in volo: il richiamo parte al tick dopo.
      if (!recalled && s.events.some((e) => e.type === 'pass')) {
        recalled = true;
        return { move: { x: 0, y: 1 }, pass: true };
      }
      if (recalled && s.ball.owner === 'player') return farShot(s);
      return { move: recalled ? { x: 0, y: 1 } : STILL };
    };
  },
  assist: () => (_s, i) => (i === 0 ? { move: STILL, pass: true } : { move: STILL }),
};

function run(setup: ActionSetup, policy: Policy) {
  let s = createAction(setup, SKILLS);
  let nearMine = 0;
  let nearMate = 0;
  let received = -1;
  let mateShot = -1;
  let minDefToMate = Infinity;
  let mateReturn = false;
  for (let i = 0; i < PARAMS.maxTicks + 5 && !s.outcome; i++) {
    const wasMine = s.ball.owner === 'mate';
    s = step(s, policy(s, i));
    const standing = s.defenders.filter((d) => d.stunnedTicks === 0);
    const close = standing.some((d) => dist(d.pos, s.ball.pos) <= PARAMS.defender.tackleRange);
    if (close && s.ball.owner === 'player') nearMine++;
    if (close && s.ball.owner === 'mate') nearMate++;
    for (const e of s.events) {
      if (e.type === 'received' && e.by === 'mate' && received < 0) received = s.tick;
      if (e.type === 'shot' && e.by === 'mate' && mateShot < 0) mateShot = s.tick;
    }
    if (wasMine && s.events.some((e) => e.type === 'pass') && received >= 0) mateReturn = true;
    // Finestra del richiamo: dalla ricezione finché la palla è ancora sua e non ha tirato.
    if (s.ball.owner === 'mate' && mateShot < 0) {
      for (const d of s.defenders) minDefToMate = Math.min(minDefToMate, dist(d.pos, s.mate.pos));
    }
  }
  const o = s.outcome;
  return {
    esito: o?.kind,
    causa: o?.cause,
    segna: o?.scorer ?? '',
    assist: o?.assist ? 'sì' : '',
    tick: s.tick,
    compagno: mateShot >= 0 ? 'tira' : mateReturn ? 'restituisce' : '',
    'dif. su palla mia': nearMine,
    'dif. su palla compagno': nearMate,
    'ricezione→tiro': received >= 0 && mateShot >= 0 ? mateShot - received : '',
    'dif.–compagno min (m)': Number.isFinite(minDefToMate) ? Number(minDefToMate.toFixed(2)) : '',
  };
}

describe('assist probes (descriptive, no tuning)', () => {
  it('every script ends within the time limit and repeats exactly', () => {
    const rows: Record<string, ReturnType<typeof run>> = {};
    for (const { name, setup } of SCENARIOS) {
      for (const key of Object.keys(SCRIPTS) as (keyof typeof SCRIPTS)[]) {
        const a = run(setup, SCRIPTS[key]());
        const b = run(setup, SCRIPTS[key]());
        expect(a.esito, `${name} / ${key}`).toBeDefined();
        expect(a.tick).toBeLessThanOrEqual(PARAMS.maxTicks);
        expect(b).toEqual(a);
        rows[`${name} / ${key}`] = a;
      }
    }
    console.table(rows);
  });
});
