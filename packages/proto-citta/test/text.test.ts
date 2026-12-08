import { describe, expect, it } from 'vitest';
import { SCENES, type CastId } from '../src/sim/career/story-content';
import { ALL_CAUSES, SHOT_CAUSES } from '../src/sim/types';
import {
  CAUSE_TEXT,
  DRIBBLE_TEXT,
  MATE_GOAL_TEXT,
  MATE_SHOT_TEXT,
  outcomeText,
} from '../src/text/it';
import { CAST_TEXT, STORY_TEXT, STORY_UI } from '../src/text/story.it';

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

describe('story text', () => {
  type Line = string | { warm: string; cold: string };
  const versions = (l: Line): string[] => (typeof l === 'string' ? [l] : [l.warm, l.cold]);
  const words = (t: string) => t.trim().split(/\s+/).length;

  const allText = (): string[] => {
    const out: string[] = Object.values(CAST_TEXT);
    for (const t of Object.values(STORY_TEXT)) {
      out.push(t.title, ...versions(t.open), ...t.choices, ...t.reactions);
      if (t.second) out.push(...versions(t.second));
    }
    out.push(STORY_UI.next, STORY_UI.go, STORY_UI.profileTitle, ...Object.values(STORY_UI.bond));
    for (const p of Object.values(STORY_UI.profile)) out.push(p.name, p.line);
    for (const b of Object.values(STORY_UI.bondLine)) out.push(...Object.values(b));
    return out;
  };

  it('every scene has a title, lines, three answers and three reactions within the limits', () => {
    for (const scene of SCENES) {
      const t = STORY_TEXT[scene.id];
      expect(t, scene.id).toBeDefined();
      expect(words(t.title), t.title).toBeLessThanOrEqual(8);
      const lines = [...versions(t.open), ...(t.second ? versions(t.second) : []), ...t.reactions];
      for (const l of lines) {
        expect(l.trim().length, scene.id).toBeGreaterThan(0);
        expect(l.length, l).toBeLessThanOrEqual(200);
      }
      expect(t.choices).toHaveLength(3);
      expect(t.reactions).toHaveLength(3);
      for (const c of t.choices) {
        expect(c.trim().length).toBeGreaterThan(0);
        expect(words(c), c).toBeLessThanOrEqual(7);
      }
    }
  });

  it('has text for every scene and for no other', () => {
    expect(Object.keys(STORY_TEXT).sort()).toEqual(SCENES.map((s) => s.id).sort());
  });

  it('a line has two versions if and only if a bond chooses it', () => {
    for (const scene of SCENES) {
      const t = STORY_TEXT[scene.id];
      expect(typeof t.open === 'object', `${scene.id} open`).toBe(scene.openBy !== undefined);
      const twoSecond = t.second !== undefined && typeof t.second === 'object';
      expect(twoSecond, `${scene.id} second`).toBe(scene.secondBy !== undefined);
    }
  });

  it('every cast member has a name and the ending has every profile and bond line', () => {
    const cast: CastId[] = ['rival', 'coach', 'agent', 'pundit'];
    for (const c of cast) expect(CAST_TEXT[c]?.trim().length).toBeGreaterThan(0);
    for (const v of ['heart', 'rebel', 'pro'] as const) {
      expect(STORY_UI.profile[v].name.trim().length).toBeGreaterThan(0);
      expect(STORY_UI.profile[v].line.length).toBeLessThanOrEqual(200);
    }
    for (const b of ['coach', 'rival', 'press'] as const) {
      for (const k of ['good', 'flat', 'bad'] as const) {
        expect(STORY_UI.bondLine[b][k].trim().length).toBeGreaterThan(0);
        expect(STORY_UI.bondLine[b][k].length).toBeLessThanOrEqual(200);
      }
    }
  });

  it('the zero scene says «in massima serie»', () => {
    const t = STORY_TEXT.zero;
    const said = [t.title, ...versions(t.open), ...(t.second ? versions(t.second) : [])];
    expect(said.some((l) => l.includes('in massima serie'))).toBe(true);
  });

  it('no text names the real people or clubs behind the parodies', () => {
    // Cognomi e club delle righe C01, C03, C07, C32, C47 del catalogo di cultura pop.
    const banned = [
      'Trapattoni',
      'Strunz',
      'Mourinho',
      'Ranieri',
      'Mosca',
      'Berbatov',
      'Bayern',
      'Leicester',
      'Inter',
      'Fiorentina',
      'Juventus',
      'Fulham',
    ];
    for (const line of allText()) {
      for (const name of banned) {
        expect(line, line).not.toMatch(new RegExp(`\\b${name}\\b`, 'i'));
      }
    }
  });

  it('no text talks about bets or wagers', () => {
    for (const line of allText()) {
      expect(line, line).not.toMatch(/scommess|scommett|puntat|quota|azzard|casin[oò]/i);
    }
  });
});
