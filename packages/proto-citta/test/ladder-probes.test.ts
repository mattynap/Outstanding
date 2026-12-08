import { describe, expect, it } from 'vitest';
import {
  buy,
  checkBuy,
  effectiveSkills,
  finishDrill,
  finishMatch,
  goalReached,
  newCareer,
  nextStage,
  playableStages,
  skillCap,
  type CareerState,
} from '../src/sim/career/career';
import {
  CAREER,
  ITEMS,
  PICKUP,
  SKILL_IDS,
  STAGES,
  TIERS,
  type StageDef,
} from '../src/sim/career/content';
import { matchParams } from '../src/sim/career/match';
import { answerScene } from '../src/sim/career/story';
import { SCENES, type SceneId } from '../src/sim/career/story-content';
import type { Skills } from '../src/sim/types';
import { findPlan, lcg, randomPlan, runPlan } from './support/search-bot';
import { skipScene } from './support/story';

const flat = (v: number): Skills => ({ shooting: v, dribbling: v, passing: v, control: v });
const PLANS = 100;
/** Piani provati per azione prima di darla per persa. */
const SEARCH = 200;

/** Per ogni azione della tappa: quota dei piani estratti che segna. */
function width(stage: StageDef, skills: Skills): number[] {
  const params = matchParams(stage);
  return params.challenge.scenarios.map((sc) => {
    const rnd = lcg(7);
    let goals = 0;
    for (let i = 0; i < PLANS; i++) if (runPlan(sc.setup, skills, params, randomPlan(rnd))) goals++;
    return goals / PLANS;
  });
}

/** Gol di chi, per ogni azione, trova un piano che segna: le azioni sono giocate davvero. */
function searchedGoals(stage: StageDef, skills: Skills): number {
  const params = matchParams(stage);
  return params.challenge.scenarios.filter((sc) => findPlan(sc.setup, skills, params, SEARCH))
    .length;
}

/** Una carriera intera: l'esito di ogni partita viene dalle azioni simulate, non da un copione. */
function playLadder(prepares: boolean, maxMatches: number, answers = true) {
  let c: CareerState = newCareer();
  const lost: string[] = [];
  /** Scene diventate dovute, nell'ordine; ogni scena in attesa riceve la risposta 0, 1, 2, 0... */
  const due: SceneId[] = [];
  let matches = 0;
  while (!goalReached(c) && matches < maxMatches) {
    if (prepares) {
      for (const k of SKILL_IDS) while (c.skills[k] < skillCap(c)) c = finishDrill(c, k, 4).career;
      const wanted = [...ITEMS].sort((a, b) => b.price - a.price);
      for (const item of wanted) if (checkBuy(c, item.id) === 'ok') c = buy(c, item.id);
    }
    const stage = nextStage(c) ?? playableStages(c).at(-1)!;
    const goals = searchedGoals(stage, effectiveSkills(c));
    if (goals < stage.target) lost.push(stage.id);
    c = finishMatch(answers ? c : skipScene(c), stage.id, { goals, assists: 0 })!.career;
    matches++;
    while (answers && c.story.pending) {
      due.push(c.story.pending);
      c = answerScene(c, (due.length - 1) % 3)!.career;
    }
  }
  return { career: c, matches, lost, due };
}

const pct = (v: number) => `${Math.round(v * 100)}%`;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe('sonde della scala', () => {
  // Una riga per combinazione di livello e difensori: le tappe uguali danno gli stessi numeri.
  const seen = new Map<string, StageDef>();
  for (const s of [PICKUP, ...STAGES]) {
    const key = `${s.tier}/${s.defenders}`;
    if (!seen.has(key)) seen.set(key, s);
  }
  const rows = [...seen.values()].map((stage) => ({
    stage,
    start: width(stage, flat(CAREER.startSkill)),
    capped: width(stage, flat(TIERS[stage.tier]!.skillCap)),
  }));

  it('descrive la larghezza della strada a ogni livello', () => {
    console.table(
      rows.map((r) => ({
        'da tappa': r.stage.id,
        livello: r.stage.tier,
        dif: r.stage.defenders,
        'a 40': r.start.map(pct).join(' '),
        'media a 40': pct(mean(r.start)),
        'al tetto': r.capped.map(pct).join(' '),
        'media al tetto': pct(mean(r.capped)),
      })),
    );
    expect(rows.length).toBeGreaterThan(0);
  });

  it('ogni azione di ogni livello ha almeno una strada, anche senza allenarsi', () => {
    for (const r of rows) {
      for (const w of r.start) expect(w, r.stage.id).toBeGreaterThan(0);
      for (const w of r.capped) expect(w, r.stage.id).toBeGreaterThan(0);
    }
  });

  it('la strada si stringe salendo e più difensori la stringono di più', () => {
    const at = (tier: number, defenders: number) =>
      mean(rows.find((r) => r.stage.tier === tier && r.stage.defenders === defenders)!.start);
    expect(at(0, 1)).toBeGreaterThan(at(0, 2));
    expect(at(2, 2)).toBeGreaterThan(at(2, 3));
    expect(at(0, 2)).toBeGreaterThan(at(4, 3));
  });

  it("ai livelli alti l'allenamento allarga la strada", () => {
    for (const r of rows.filter((x) => x.stage.tier >= 3)) {
      expect(mean(r.capped), r.stage.id).toBeGreaterThan(mean(r.start));
    }
  });
});

describe('carriera giocata azione per azione', () => {
  it('chi si allena e compra arriva al traguardo senza perdere una tappa', () => {
    const { career, matches, lost } = playLadder(true, 60);
    expect(lost).toEqual([]);
    expect(goalReached(career)).toBe(true);
    expect(career.ladder).toBe(STAGES.length);
    expect(matches).toBeLessThanOrEqual(STAGES.length + 6);
  });

  it('chi non si allena e non compra ha comunque una strada fino al traguardo', () => {
    // Senza rispondere alle scene: le risposte di mestiere danno punti di abilità.
    const { career, lost } = playLadder(false, 60, false);
    expect(lost).toEqual([]);
    expect(goalReached(career)).toBe(true);
    expect(career.skills).toEqual(newCareer().skills);
  });

  it.each([true, false])(
    'rispondendo a ogni scena (si allena: %s) la trama si chiude con le diciannove scene in ordine',
    (prepares) => {
      const { career, due, lost } = playLadder(prepares, 60);
      expect(lost).toEqual([]);
      expect(goalReached(career)).toBe(true);
      const ids = SCENES.map((x) => x.id);
      expect(due).toEqual(ids);
      expect(Object.keys(career.story.answers)).toEqual(ids);
      expect(career.story.pending).toBeUndefined();
    },
  );
});
