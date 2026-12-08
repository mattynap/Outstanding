import { describe, expect, it } from 'vitest';
import { finishMatch, newCareer, skillCap } from '../src/sim/career/career';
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
describe('SCENES', () => {
  it('has 8 scenes on distinct known stages', () => {
    expect(SCENES).toHaveLength(8);
    const after = SCENES.map((s) => s.after);
    expect(new Set(after).size).toBe(8);
    for (const a of after) expect(STAGES.some((s) => s.id === a)).toBe(true);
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
    expect(sceneAfter(newStory(), 'scout')).toBeUndefined();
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
