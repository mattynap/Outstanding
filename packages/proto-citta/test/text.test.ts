import { describe, expect, it } from 'vitest';
import { ALL_CAUSES, SHOT_CAUSES } from '../src/sim/types';
import {
  CAUSE_TEXT,
  DRIBBLE_TEXT,
  MATE_GOAL_TEXT,
  MATE_SHOT_TEXT,
  outcomeText,
} from '../src/text/it';

describe('text', () => {
  it('every cause has a text', () => {
    for (const c of ALL_CAUSES) expect(CAUSE_TEXT[c]?.trim().length).toBeGreaterThan(0);
  });

  it('every shot cause has a text for the mate, never «hai calciato»', () => {
    for (const c of SHOT_CAUSES) {
      expect(MATE_SHOT_TEXT[c]?.trim().length).toBeGreaterThan(0);
      expect(MATE_SHOT_TEXT[c]).not.toMatch(/\bhai\b|\btuo\b/i);
    }
  });

  it('the outcome line says whose shot and whose goal it was', () => {
    expect(outcomeText({ kind: 'goal', cause: 'goal', scorer: 'player', shotBy: 'player' })).toBe(
      CAUSE_TEXT.goal,
    );
    const assist = outcomeText({
      kind: 'goal',
      cause: 'goal_post',
      scorer: 'mate',
      shotBy: 'mate',
      assist: true,
    });
    expect(assist.startsWith(MATE_GOAL_TEXT.assist)).toBe(true);
    expect(assist).toContain(MATE_SHOT_TEXT.goal_post);
    const plain = outcomeText({ kind: 'goal', cause: 'goal', scorer: 'mate', shotBy: 'mate' });
    expect(plain.startsWith(MATE_GOAL_TEXT.plain)).toBe(true);
    expect(plain).not.toContain('assist');
    // Gol del compagno che non è la fine di un tiro: resta il solo titolo.
    expect(outcomeText({ kind: 'goal', cause: 'goal_tackled', scorer: 'mate' })).toBe(
      MATE_GOAL_TEXT.plain,
    );
    expect(outcomeText({ kind: 'saved', cause: 'shot_saved', shotBy: 'mate' })).toBe(
      MATE_SHOT_TEXT.shot_saved,
    );
    expect(outcomeText({ kind: 'saved', cause: 'shot_saved', shotBy: 'player' })).toBe(
      CAUSE_TEXT.shot_saved,
    );
    expect(outcomeText({ kind: 'timeout', cause: 'time_up' })).toBe(CAUSE_TEXT.time_up);
  });

  it('every dribble result has a text', () => {
    for (const r of ['beaten', 'early', 'late'] as const) {
      expect(DRIBBLE_TEXT[r].trim().length).toBeGreaterThan(0);
    }
  });
});
