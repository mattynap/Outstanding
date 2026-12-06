import { describe, expect, it } from 'vitest';
import { CAREER } from '../src/sim/career/content';
import { createDrill, recordTry, skipDrillTransition, startDrill } from '../src/sim/career/drills';
import { DRILL_TEXT as T } from '../src/text/it';
import { drillOutcomeLine, drillPanel, drillStatus } from '../src/view/drillView';

const played = (hits: boolean[]) => {
  let d = startDrill(createDrill('shooting'));
  for (const h of hits) d = skipDrillTransition(recordTry(d, h));
  return d;
};

describe('pannello dell’esercizio', () => {
  it('presentazione: consiglio, bersaglio, livello e due pulsanti', () => {
    const p = drillPanel(createDrill('control'), 40, 55, undefined)!;
    expect(p.kind).toBe('intro');
    expect(p.lines).toEqual([
      T.tip.control,
      T.target(CAREER.drill.needed, CAREER.drill.tries),
      T.level(40, 55),
    ]);
    expect('buttons' in p && p.buttons.map((b) => b.id)).toEqual(['start', 'back']);
  });

  it('presentazione al tetto: lo dice prima di cominciare', () => {
    const p = drillPanel(createDrill('passing'), 55, 55, undefined)!;
    expect(p.lines[2]).toBe(T.atCap('Passaggio', 55));
  });

  it('mentre si prova non c’è pannello', () => {
    expect(drillPanel(startDrill(createDrill('shooting')), 40, 55, undefined)).toBeUndefined();
  });

  it('transizione: esito dell’ultimo tentativo e quanti ne restano', () => {
    const hit = drillPanel(
      recordTry(startDrill(createDrill('shooting')), true),
      40,
      55,
      undefined,
    )!;
    expect(hit).toMatchObject({ kind: 'transition', title: T.hit, goal: true });
    expect(hit.lines).toEqual([T.score(1, CAREER.drill.needed), T.left(CAREER.drill.tries - 1)]);
    const last = recordTry(played([true, false, false, false, false]), false);
    const miss = drillPanel(last, 40, 55, undefined)!;
    expect(miss).toMatchObject({ title: T.miss, goal: false });
    expect(miss.lines[1]).toBe(T.last);
  });

  it('riepilogo: riuscito o no, con la riga della crescita', () => {
    const won = played([true, true, true, false, false, false]);
    const report = { skill: 'shooting' as const, before: 40, after: 43, cap: 55, passed: true };
    const p = drillPanel(won, 43, 55, report)!;
    expect(p).toMatchObject({ kind: 'summary', title: T.passed, won: true });
    expect(p.lines).toEqual([T.total(3, 6), 'Tiro 40 → 43 · tetto 55']);
    expect('buttons' in p && p.buttons.map((b) => b.id)).toEqual(['back', 'again']);
    const lost = drillPanel(played([true, false, false, false, false, false]), 40, 55, {
      ...report,
      after: 40,
      passed: false,
    })!;
    expect(lost).toMatchObject({ title: T.failed, won: false });
    expect(lost.lines[1]).toBe(T.notEnough(CAREER.drill.needed));
  });

  it('riuscito ma già al tetto: lo spiega', () => {
    const line = drillOutcomeLine({
      skill: 'control',
      before: 55,
      after: 55,
      cap: 55,
      passed: true,
    });
    expect(line).toBe(T.atCap('Controllo', 55));
  });
});

describe('riga di stato dell’esercizio', () => {
  it('tentativo e riuscite; nel percorso anche porte e secondi arrotondati per eccesso', () => {
    const d = played([true]);
    expect(drillStatus(d)).toBe('Tiro · 2/6 · Riusciti 1');
    expect(drillStatus(d, { gate: 1, gates: 3, ticksLeft: 121 })).toBe(
      'Tiro · 2/6 · Riusciti 1\nPorte 1/3 · 2,1 s',
    );
    expect(drillStatus(d, { gate: 3, gates: 3, ticksLeft: 0 })).toContain('0,0 s');
  });
});
