import { describe, expect, it } from 'vitest';
import { ALL_CAUSES } from '../src/sim/types';
import { CAUSE_TEXT, DRIBBLE_TEXT } from '../src/text/it';

describe('text', () => {
  it('every cause has a text', () => {
    for (const c of ALL_CAUSES) expect(CAUSE_TEXT[c]?.trim().length).toBeGreaterThan(0);
  });

  it('every dribble result has a text', () => {
    for (const r of ['beaten', 'early', 'late'] as const) {
      expect(DRIBBLE_TEXT[r].trim().length).toBeGreaterThan(0);
    }
  });
});
