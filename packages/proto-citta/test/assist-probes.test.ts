import { describe, expect, it } from 'vitest';
import { PARAMS } from '../src/sim/params';
import { run, SCRIPTS } from './support/probe-scripts';

/**
 * Sonde: descrivono cosa succede con tre copioni fissi sui cinque scenari della sfida.
 * Non tarano nulla e non affermano chi segna.
 */
const SCENARIOS = PARAMS.challenge.scenarios.map(({ id, setup }, i) => ({
  name: `${i + 1} ${id}`,
  setup,
}));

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
