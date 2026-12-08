import { describe, expect, it } from 'vitest';
import {
  canPlay,
  endingDue,
  finishMatch,
  goalReached,
  newCareer,
  skillCap,
  type CareerState,
} from '../src/sim/career/career';
import { CAREER, STAGES } from '../src/sim/career/content';
import { SCENES } from '../src/sim/career/story-content';
import {
  answerScene,
  bondTone,
  newStory,
  profile,
  sceneAfter,
  variant,
} from '../src/sim/career/story';

const WIN = { goals: 9, assists: 0 };
const NEW_SCENES = [
  'delivery', 'selfie', 'socks', 'switch', 'connection', 'receipt',
  'chalk', 'pasta', 'replay', 'dedication', 'echo',
];

describe('SCENES', () => {
  it('has one scene per stage of the ladder, in the order of the ladder', () => {
    expect(SCENES).toHaveLength(19);
    expect(SCENES).toHaveLength(STAGES.length);
    expect(SCENES.map((s) => s.after)).toEqual(STAGES.map((s) => s.id));
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(19);
  });

  it('has the eleven added scenes on the stages the proposal names', () => {
    const after = Object.fromEntries(SCENES.map((s) => [s.id, s.after]));
    expect(NEW_SCENES.map((id) => after[id])).toEqual([
      'scout', 'street_cup', 'youth_1', 'youth_2', 'pro_trial', 'pro_1',
      'pro_3', 'province_cup', 'top_2', 'title', 'final',
    ]);
  });

  it('never has an answer that is at least as good as another in every effect', () => {
    // Il vettore di una risposta: tre rapporti, soldi (quota) e abilità.
    const vector = (c: (typeof SCENES)[number]['choices'][number]) => [
      c.bonds.coach ?? 0,
      c.bonds.rival ?? 0,
      c.bonds.press ?? 0,
      (c.effects ?? []).reduce((n, e) => n + (e.kind === 'money' ? e.share : 0), 0),
      (c.effects ?? []).some((e) => e.kind === 'skill') ? 1 : 0,
    ];
    for (const scene of SCENES) {
      const v = scene.choices.map(vector);
      for (const [i, a] of v.entries()) {
        for (const [j, b] of v.entries()) {
          if (i === j) continue;
          const dominated = a.every((x, k) => x >= b[k]!) && a.some((x, k) => x > b[k]!);
          expect(dominated, `${scene.id}: ${i} domina ${j}`).toBe(false);
        }
      }
    }
  });

  it('has the three voices in order, each with a cost', () => {
    for (const s of SCENES) {
      expect(s.choices.map((c) => c.voice)).toEqual(['heart', 'rebel', 'pro']);
      for (const c of s.choices) {
        const bondCost = Object.values(c.bonds).some((d) => d === -1);
        const effects = c.effects ?? [];
        const moneyCost = effects.some((e) => e.kind === 'money' && e.share < 0);
        expect(bondCost || moneyCost).toBe(true);
        const bondGain = Object.values(c.bonds).some((d) => d === 1);
        const moneyGain = effects.some((e) => e.kind === 'money' && e.share > 0);
        const skillGain = effects.some((e) => e.kind === 'skill');
        expect(bondGain || moneyGain || skillGain).toBe(true);
        expect(Object.keys(c.bonds).length).toBeLessThanOrEqual(2);
        expect(effects.filter((e) => e.kind === 'money').length).toBeLessThanOrEqual(1);
        expect(effects.filter((e) => e.kind === 'skill').length).toBeLessThanOrEqual(1);
        for (const e of effects) {
          if (e.kind === 'money') {
            expect(e.share).toBeGreaterThanOrEqual(-1);
            expect(e.share).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });
});

describe('sceneAfter and finishMatch', () => {
  it('finds the scene of a stage until it is answered', () => {
    expect(sceneAfter(newStory(), 'rival')).toBe('campetto');
    expect(sceneAfter({ ...newStory(), answers: { campetto: 0 } }, 'rival')).toBeUndefined();
    expect(sceneAfter(newStory(), 'scout')).toBe('delivery');
    expect(sceneAfter(newStory(), 'pickup')).toBeUndefined();
  });

  it('sets the pending scene only on a first win', () => {
    const win = finishMatch(newCareer(), 'rival', WIN)!;
    expect(win.report.scene).toBe('campetto');
    expect(win.career.story.pending).toBe('campetto');
    const lost = finishMatch(newCareer(), 'rival', { goals: 0, assists: 0 })!;
    expect(lost.report.scene).toBeUndefined();
    expect(lost.career.story.pending).toBeUndefined();
    const answered = answerScene(win.career, 1)!.career;
    const again = finishMatch(answered, 'rival', WIN)!;
    expect(again.report.scene).toBeUndefined();
    expect(again.career.story.pending).toBeUndefined();
    const pickup = finishMatch(newCareer(), 'pickup', WIN)!;
    expect(pickup.report.scene).toBeUndefined();
  });
});

describe('a pending scene comes first', () => {
  it('no match can be played while a scene waits for an answer', () => {
    const win = finishMatch(newCareer(), 'rival', WIN)!.career;
    expect(win.story.pending).toBe('campetto');
    expect(canPlay(win, 'pickup')).toBe(false);
    expect(canPlay(win, 'rival')).toBe(false);
    expect(canPlay(win, STAGES[1]!.id)).toBe(false);
    expect(finishMatch(win, STAGES[1]!.id, WIN)).toBeUndefined();
    expect(finishMatch(win, 'pickup', WIN)).toBeUndefined();
    const answered = answerScene(win, 0)!.career;
    expect(canPlay(answered, STAGES[1]!.id)).toBe(true);
  });

  it('finishMatch never replaces a pending scene', () => {
    const win = finishMatch(newCareer(), 'rival', WIN)!.career;
    // Una carriera scritta a mano, come un salvataggio vecchio: la scena in sospeso resta.
    const start = { ...win, ladder: 1 };
    const snapshot = structuredClone(start);
    expect(win.story.pending).toBe('campetto');
    expect(finishMatch(start, STAGES[1]!.id, WIN)).toBeUndefined();
    expect(start).toEqual(snapshot);
  });
});

describe('endingDue', () => {
  const RICH = { money: 10 ** 9 };
  /** Tutta la scala vinta, ogni scena risposta con la prima voce. */
  const finished = (): CareerState => {
    let c = newCareer();
    for (const s of STAGES) {
      c = finishMatch(c, s.id, WIN)!.career;
      if (s.id !== 'final') c = answerScene(c, 0)!.career;
    }
    return { ...c, ...RICH };
  };

  it('waits for the final scene to be answered', () => {
    const c = finished();
    expect(c.story.pending).toBe('echo');
    expect(endingDue(c)).toBe(false);
    const done = answerScene(c, 0)!.career;
    expect(endingDue(done)).toBe(true);
    expect(endingDue({ ...done, endingSeen: true })).toBe(false);
  });

  it('never comes before the end of the ladder, even with the goal reached', () => {
    let c = newCareer();
    for (const s of STAGES.slice(0, -1)) {
      c = finishMatch(c, s.id, WIN)!.career;
      c = answerScene(c, 0)!.career;
    }
    const goal = { ...c, ...RICH, fame: 10 ** 9 };
    expect(goalReached(goal)).toBe(true);
    expect(endingDue(goal)).toBe(false);
  });
});

describe('answerScene', () => {
  const pending = () => finishMatch(newCareer(), 'rival', WIN)!.career;

  it('refuses without a scene or with a bad choice', () => {
    expect(answerScene(newCareer(), 0)).toBeUndefined();
    for (const bad of [-1, 3, 0.5, NaN]) expect(answerScene(pending(), bad)).toBeUndefined();
  });

  it('moves bonds, records the answer, keeps fame, and works once', () => {
    const c = pending();
    const r = answerScene(c, 1)!;
    expect(r.career.story.bonds).toEqual({ coach: 0, rival: -1, press: 1 });
    expect(r.career.story.answers.campetto).toBe(1);
    expect(r.career.story.pending).toBeUndefined();
    expect(r.career.fame).toBe(c.fame);
    expect(r.outcome).toMatchObject({ scene: 'campetto', choice: 1, money: 0 });
    expect(answerScene(r.career, 1)).toBeUndefined();
  });

  it('clamps bonds to the limit', () => {
    const c = pending();
    const r = answerScene(
      { ...c, story: { ...c.story, bonds: { coach: 0, rival: CAREER.bondLimit, press: 0 } } },
      0,
    )!;
    expect(r.career.story.bonds.rival).toBe(CAREER.bondLimit);
  });

  it('reports only the bond changes that really happened', () => {
    const c = pending();
    const r = answerScene(
      { ...c, story: { ...c.story, bonds: { coach: 0, rival: CAREER.bondLimit, press: 0 } } },
      0,
    )!;
    expect(r.outcome.bonds.rival).toBeUndefined();
    const free = answerScene(c, 0)!;
    expect(free.outcome.bonds.rival).toBe(1);
  });

  it('clamps bonds to the negative limit', () => {
    const c = pending();
    const r = answerScene(
      { ...c, story: { ...c.story, bonds: { coach: 0, rival: -CAREER.bondLimit, press: 0 } } },
      1,
    )!;
    expect(r.career.story.bonds.rival).toBe(-CAREER.bondLimit);
  });

  it('pays money as a share of the stage prize, never below zero', () => {
    const c = pending();
    const rich = answerScene({ ...c, money: 1000 }, 0)!;
    const stage = STAGES.find((s) => s.id === 'rival')!;
    const effect = SCENES.find((s) => s.id === 'campetto')!.choices[0]!.effects?.[0];
    if (effect?.kind !== 'money') throw new Error('campetto choice 0 must cost money');
    const cost = Math.round(stage.money * effect.share);
    expect(rich.outcome.money).toBe(cost);
    expect(rich.career.money).toBe(1000 + cost);
    const poor = answerScene({ ...c, money: 5 }, 0)!;
    expect(poor.career.money).toBe(0);
    expect(poor.outcome.money).toBe(-5);
  });

  it('adds one skill point unless at the cap', () => {
    const c = pending();
    const r = answerScene(c, 2)!;
    expect(r.career.skills.control).toBe(c.skills.control + 1);
    expect(r.outcome.skill).toBe('control');
    const capped = answerScene({ ...c, skills: { ...c.skills, control: skillCap(c) } }, 2)!;
    expect(capped.career.skills.control).toBe(skillCap(c));
    expect(capped.outcome.skill).toBeUndefined();
  });
});

describe('answerScene with two effects', () => {
  it('bell.pro costs money and adds a control point', () => {
    const c = { ...newCareer(), money: 1000, story: { ...newStory(), pending: 'bell' as const } };
    const r = answerScene(c, 2)!;
    expect(r.outcome.money).toBeLessThan(0);
    expect(r.outcome.skill).toBe('control');
    expect(r.career.skills.control).toBe(c.skills.control + 1);
  });
});

describe('profile, variant, tone', () => {
  it('profile follows the most used voice, ties go to the later scene', () => {
    expect(profile(newStory())).toBeUndefined();
    expect(profile({ ...newStory(), answers: { campetto: 0, bell: 0, contract: 2 } })).toBe(
      'heart',
    );
    expect(profile({ ...newStory(), answers: { campetto: 0, bell: 2 } })).toBe('pro');
    expect(profile({ ...newStory(), answers: { campetto: 2, bell: 0 } })).toBe('heart');
  });

  it('variant is warm from zero up and when there is no bond', () => {
    const s = { ...newStory(), bonds: { coach: -1, rival: 0, press: 3 } };
    expect(variant(s, 'coach')).toBe('cold');
    expect(variant(s, 'rival')).toBe('warm');
    expect(variant(s, 'press')).toBe('warm');
    expect(variant(s, undefined)).toBe('warm');
  });

  it('bondTone splits by sign', () => {
    expect([bondTone(2), bondTone(0), bondTone(-1)]).toEqual(['good', 'flat', 'bad']);
  });
});
