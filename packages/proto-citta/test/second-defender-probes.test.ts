import { describe, expect, it } from 'vitest';
import { PARAMS } from '../src/sim/params';
import type { ActionSetup, Vec } from '../src/sim/types';
import { run, SCRIPTS } from './support/probe-scripts';

/**
 * Sonde per la seconda sfida (spec del 2026-12-03, §6): due regole candidate per dove parte il
 * secondo difensore, messe accanto alla prima sfida. Descrivono, non scelgono.
 */
const GOAL: Vec = { x: 0, y: PARAMS.field.goalLineY };
/** Costanti delle regole candidate, non del gioco. */
const RULE = { markDistance: 2, grid: 0.5 };
const snap = (v: number) => Math.round(v / RULE.grid) * RULE.grid;
const towards = (from: Vec, to: Vec, metres: number): Vec => {
  const d = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return {
    x: snap(from.x + ((to.x - from.x) / d) * metres),
    y: snap(from.y + ((to.y - from.y) / d) * metres),
  };
};
const mid = (a: Vec, b: Vec): Vec => ({ x: snap((a.x + b.x) / 2), y: snap((a.y + b.y) / 2) });

export const CANDIDATES: Record<'A marca' | 'B copre', (s: ActionSetup) => Vec> = {
  // A: accanto al compagno, dal lato della porta.
  'A marca': (s) => towards(s.mate, GOAL, RULE.markDistance),
  // B: seconda linea, a metà fra il primo difensore e il centro della porta.
  'B copre': (s) => mid(s.defenders[0]!, GOAL),
};

describe('second defender probes (descriptive, no tuning)', () => {
  it('runs the three scripts on the base setup and on both candidates', () => {
    const rows: Record<string, unknown> = {};
    const goals: Record<string, number> = { base: 0, 'A marca': 0, 'B copre': 0 };
    PARAMS.challenge.scenarios.forEach(({ id, setup }, i) => {
      const variants: [string, ActionSetup][] = [
        ['base', setup],
        ...Object.entries(CANDIDATES).map(([k, rule]): [string, ActionSetup] => [
          k,
          { ...setup, defenders: [...setup.defenders, rule(setup)] },
        ]),
      ];
      for (const [variant, s] of variants) {
        for (const key of Object.keys(SCRIPTS) as (keyof typeof SCRIPTS)[]) {
          const a = run(s, SCRIPTS[key]());
          expect(run(s, SCRIPTS[key]())).toEqual(a);
          expect(a.esito, `${id} / ${variant} / ${key}`).toBeDefined();
          if (a.esito === 'goal') goals[variant]!++;
          const second = s.defenders[1];
          rows[`${i + 1} ${id} / ${variant} / ${key}`] = {
            secondo: second ? `(${second.x}, ${second.y})` : '',
            esito: a.esito,
            causa: a.causa,
            segna: a.segna,
            tick: a.tick,
            compagno: a.compagno,
            'dif. su palla mia': a['dif. su palla mia'],
            'dif.–compagno min (m)': a['dif.–compagno min (m)'],
          };
        }
      }
    });
    console.table(rows);
    console.table(goals);
  });
});
