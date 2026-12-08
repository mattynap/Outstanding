import { describe, expect, it } from 'vitest';
import {
  buy,
  canPlay,
  checkBuy,
  citySpeed,
  drillGain,
  effectiveSkills,
  equip,
  finishDrill,
  finishMatch,
  goalReached,
  isRichest,
  isStrongest,
  missingToRichest,
  netWorth,
  newCareer,
  nextStage,
  playableStages,
  richRanking,
  shopItems,
  skillCap,
  strongRanking,
  tierOf,
  type CareerState,
} from '../src/sim/career/career';
import { CAREER, ITEMS, PICKUP, STAGES, TIERS } from '../src/sim/career/content';
import { matchParams } from '../src/sim/career/match';
import { PARAMS } from '../src/sim/params';
import { skipScene } from './support/story';

const win = (c: CareerState, id: string) =>
  finishMatch(skipScene(c), id, { goals: 5, assists: 1 })!;
const lose = (c: CareerState, id: string) =>
  finishMatch(skipScene(c), id, { goals: 0, assists: 0 })!;
function climb(c: CareerState, steps: number): CareerState {
  for (let i = 0; i < steps; i++) c = win(c, nextStage(c)!.id).career;
  return c;
}

describe('content', () => {
  it('ids are unique and tiers never go down along the ladder', () => {
    expect(new Set(STAGES.map((s) => s.id)).size).toBe(STAGES.length);
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (let i = 1; i < STAGES.length; i++) {
      expect(STAGES[i]!.tier).toBeGreaterThanOrEqual(STAGES[i - 1]!.tier);
    }
    expect(STAGES.at(-1)!.tier).toBe(TIERS.length - 1);
  });

  it('every tier has at least one stage and something new to buy', () => {
    TIERS.forEach((_, t) => {
      expect(STAGES.some((s) => s.tier === t)).toBe(true);
    });
    for (const kind of ['boots', 'shirt', 'home', 'car'] as const) {
      expect(ITEMS.some((i) => i.kind === kind && i.minTier === 0)).toBe(true);
    }
  });

  it('first place in strength needs the final, and only the final', () => {
    const total = STAGES.reduce((s, x) => s + x.fame, 0);
    const top = Math.max(...CAREER.strongRivals.map((r) => r.fame));
    expect(total).toBeGreaterThan(top);
    expect(total - STAGES.at(-1)!.fame).toBeLessThanOrEqual(top);
  });

  it('first prizes alone do not make the richest: money needs choices', () => {
    const prizes = STAGES.reduce((s, x) => s + x.money, 0);
    const top = Math.max(...CAREER.richRivals.map((r) => r.worth));
    expect(prizes + CAREER.startMoney).toBeLessThan(top);
    const bestSponsor = Math.max(...ITEMS.map((i) => i.sponsor ?? 0));
    expect(prizes * (1 + bestSponsor)).toBeGreaterThan(top * 0.8);
  });
});

describe('new career', () => {
  it('starts unknown, poor and in the small room', () => {
    const c = newCareer();
    expect(c.skills).toEqual({ shooting: 40, dribbling: 40, passing: 40, control: 40 });
    expect(c.money).toBe(CAREER.startMoney);
    expect(c.equipped.home).toBe('home_room');
    expect(tierOf(c)).toBe(0);
    expect(strongRanking(c).at(-1)!.me).toBe(true);
    expect(richRanking(c).at(-1)!.me).toBe(true);
    expect(goalReached(c)).toBe(false);
  });

  it('offers the pickup game and the first stage only', () => {
    expect(playableStages(newCareer()).map((s) => s.id)).toEqual(['pickup', 'rival']);
    expect(canPlay(newCareer(), 'scout')).toBe(false);
  });
});

describe('matches', () => {
  it('first win pays in full, gives fame and moves up', () => {
    const { career, report } = win(newCareer(), 'rival');
    expect(report).toMatchObject({ won: true, advanced: true, money: 40, fame: 5, tierUp: false });
    expect(career.money).toBe(CAREER.startMoney + 40);
    expect(career.ladder).toBe(1);
    expect(career.totals).toMatchObject({ matches: 1, wins: 1, goals: 5, assists: 1 });
  });

  it('a loss pays a share, keeps the stage open and costs nothing', () => {
    const { career, report } = lose(newCareer(), 'rival');
    expect(report).toMatchObject({ won: false, advanced: false, money: 6, fame: 0 });
    expect(career.ladder).toBe(0);
    expect(career.money).toBe(CAREER.startMoney + 6);
    expect(canPlay(career, 'rival')).toBe(true);
    expect(career.record.rival).toEqual({ played: 1, won: 0 });
  });

  it('a won stage can be replayed for less and no fame', () => {
    const c = win(newCareer(), 'rival').career;
    const { career, report } = win(c, 'rival');
    expect(report).toMatchObject({ won: true, advanced: false, money: 16, fame: 0 });
    expect(career.ladder).toBe(1);
  });

  it('the pickup game pays only when won', () => {
    expect(win(newCareer(), 'pickup').report.money).toBe(PICKUP.money);
    expect(lose(newCareer(), 'pickup').report.money).toBe(0);
    expect(win(newCareer(), 'pickup').career.ladder).toBe(0);
  });

  it('the target decides: one goal short is a loss', () => {
    const c = skipScene(climb(newCareer(), STAGES.length - 1));
    expect(finishMatch(c, 'final', { goals: 3, assists: 0 })!.report.won).toBe(false);
    expect(finishMatch(c, 'final', { goals: 4, assists: 0 })!.report.won).toBe(true);
  });

  it('a locked or unknown stage changes nothing', () => {
    expect(finishMatch(newCareer(), 'final', { goals: 5, assists: 0 })).toBeUndefined();
    expect(finishMatch(newCareer(), 'nope', { goals: 5, assists: 0 })).toBeUndefined();
  });

  it('cups give a trophy once and a new tier is reported', () => {
    const c = climb(newCareer(), 2);
    const { career, report } = win(c, 'street_cup');
    expect(report).toMatchObject({ trophy: 'street_cup', tierUp: true });
    expect(tierOf(career)).toBe(1);
    expect(win(career, 'street_cup').report.trophy).toBeUndefined();
  });

  it('the sponsor adds its share to wins only', () => {
    let c = { ...newCareer(), money: 500 };
    c = buy(c, 'shirt_1');
    const w = win(c, 'rival').report;
    expect(w).toMatchObject({ money: 44, sponsorMoney: 4 });
    expect(lose(c, 'rival').report.sponsorMoney).toBe(0);
  });
});

describe('training', () => {
  it('needs three good tries; more good tries give more', () => {
    expect([0, 2, 3, 4, 6, 9].map(drillGain)).toEqual([0, 0, 3, 4, 6, 6]);
  });

  it('raises one skill and stops at the cap of the tier', () => {
    let c = newCareer();
    const first = finishDrill(c, 'shooting', 3);
    expect(first.report).toMatchObject({ before: 40, after: 43, cap: 55, passed: true });
    c = first.career;
    for (let i = 0; i < 10; i++) c = finishDrill(c, 'shooting', 6).career;
    expect(c.skills).toMatchObject({ shooting: 55, dribbling: 40 });
    expect(c.totals.drills).toBe(11);
  });

  it('a failed drill changes no skill', () => {
    const { career, report } = finishDrill(newCareer(), 'passing', 2);
    expect(report).toMatchObject({ before: 40, after: 40, passed: false });
    expect(career.skills.passing).toBe(40);
  });

  it('the cap rises with the tier and with the house, never past 99', () => {
    const c = climb(newCareer(), 3);
    expect(skillCap(c)).toBe(66);
    expect(skillCap(buy({ ...c, money: 5000 }, 'home_flat'))).toBe(68);
    const end = buy({ ...climb(newCareer(), STAGES.length), money: 900000 }, 'home_villa');
    expect(skillCap(end)).toBe(99);
  });
});

describe('items', () => {
  it('buying takes the money, equips and keeps net worth', () => {
    const c = { ...newCareer(), money: 100 };
    const worth = netWorth(c);
    const b = buy(c, 'boots_shot_1');
    expect(b.money).toBe(40);
    expect(b.equipped.boots).toBe('boots_shot_1');
    expect(netWorth(b)).toBe(worth);
    expect(effectiveSkills(b).shooting).toBe(42);
    expect(b.skills.shooting).toBe(40);
  });

  it('refuses what is owned, too dear, locked or unknown', () => {
    const c = { ...newCareer(), money: 100 };
    expect(checkBuy(buy(c, 'boots_shot_1'), 'boots_shot_1')).toBe('owned');
    expect(checkBuy(c, 'car_scooter')).toBe('money');
    expect(checkBuy({ ...c, money: 1e9 }, 'home_villa')).toBe('locked');
    expect(checkBuy(c, 'nope')).toBe('unknown');
    expect(buy(c, 'car_scooter')).toBe(c);
  });

  it('switches between owned items of the same kind', () => {
    let c = { ...newCareer(), money: 200 };
    c = buy(buy(c, 'boots_shot_1'), 'boots_drib_1');
    expect(effectiveSkills(c)).toMatchObject({ shooting: 40, dribbling: 42 });
    c = equip(c, 'boots_shot_1');
    expect(effectiveSkills(c)).toMatchObject({ shooting: 42, dribbling: 40 });
    expect(equip(c, 'boots_ctrl_4')).toBe(c);
  });

  it('the shop opens with the tier and a car makes the city faster', () => {
    expect(shopItems(newCareer(), 'boots').map((i) => i.id)).toEqual([
      'boots_shot_1',
      'boots_drib_1',
    ]);
    expect(shopItems(climb(newCareer(), 3), 'boots')).toHaveLength(4);
    expect(citySpeed(newCareer())).toBe(1);
    expect(citySpeed(buy({ ...newCareer(), money: 900 }, 'car_scooter'))).toBe(1.25);
  });
});

describe('goal', () => {
  it('needs both rankings: the final alone is not enough', () => {
    const c = climb(newCareer(), STAGES.length);
    expect(isStrongest(c)).toBe(true);
    expect(isRichest(c)).toBe(false);
    expect(goalReached(c)).toBe(false);
    expect(nextStage(c)).toBeUndefined();
    expect(playableStages(c)).toHaveLength(STAGES.length + 1);
  });

  it('is reported by the match that reaches it', () => {
    let c = climb(newCareer(), STAGES.length);
    let reached = false;
    for (let i = 0; i < 50 && !reached; i++) {
      const r = win(c, 'final');
      c = r.career;
      reached = r.report.goalReached;
    }
    expect(reached).toBe(true);
    expect(goalReached(c)).toBe(true);
    expect(win(c, 'final').report.goalReached).toBe(false);
  });

  it('a tie with the first is not first', () => {
    const top = CAREER.richRivals[0].worth;
    expect(isRichest({ ...newCareer(), money: top })).toBe(false);
    expect(isRichest({ ...newCareer(), money: top + 1 })).toBe(true);
  });
});

describe('match params', () => {
  it('the first stage plays exactly like the prototype', () => {
    const p = matchParams(STAGES[0]!);
    expect(p.challenge.scenarios).toEqual(PARAMS.challenge.scenarios);
    expect(p.defender).toEqual(PARAMS.defender);
    expect(p.keeper).toEqual(PARAMS.keeper);
    expect(p.mate).toEqual(PARAMS.mate);
  });

  it('keeps the five situations, rotates them and adds defenders', () => {
    for (const s of STAGES) {
      const p = matchParams(s);
      expect(p.challenge.scenarios).toHaveLength(5);
      expect(p.challenge.scenarios[0]!.id).toBe(s.first);
      expect(new Set(p.challenge.scenarios.map((x) => x.id)).size).toBe(5);
      for (const x of p.challenge.scenarios) expect(x.setup.defenders).toHaveLength(s.defenders);
      expect(p.challenge.target).toBe(s.target);
    }
  });

  it('gives the same result from params already built for another stage', () => {
    expect(matchParams(STAGES[0]!, matchParams(STAGES.at(-1)!)).challenge).toEqual(
      matchParams(STAGES[0]!).challenge,
    );
  });

  it('never gets easier going up', () => {
    for (let t = 1; t < TIERS.length; t++) {
      const a = TIERS[t - 1]!.difficulty;
      const b = TIERS[t]!.difficulty;
      expect(b.defenderSpeed).toBeGreaterThanOrEqual(a.defenderSpeed);
      expect(b.keeperSpeed).toBeGreaterThanOrEqual(a.keeperSpeed);
      expect(b.tackleDelayTicks).toBeLessThanOrEqual(a.tackleDelayTicks);
      expect(b.keeperReactionTicks).toBeLessThanOrEqual(a.keeperReactionTicks);
      expect(TIERS[t]!.skillCap).toBeGreaterThan(TIERS[t - 1]!.skillCap);
      // Il difensore resta più lento del giocatore senza palla.
      expect(b.defenderSpeed).toBeLessThan(PARAMS.player.speed);
    }
  });
});

describe('il rivale del campetto', () => {
  const strong1 = CAREER.strongRivals.find((r) => r.id === 'strong_1')!.fame;
  const rich = Math.max(...CAREER.richRivals.map((r) => r.worth)) + 1;

  it('has one fame per tier, never decreasing, always below the top rival', () => {
    expect(CAREER.rivalFameByTier).toHaveLength(TIERS.length);
    CAREER.rivalFameByTier.forEach((f, i) => {
      if (i > 0) expect(f).toBeGreaterThanOrEqual(CAREER.rivalFameByTier[i - 1]!);
      expect(f).toBeLessThan(strong1);
    });
  });

  it('climbs the strongest ranking with the tier of the ladder', () => {
    const ladder = STAGES.findIndex((s) => s.tier === 3);
    const c = { ...newCareer(), ladder };
    expect(tierOf(c)).toBe(3);
    expect(strongRanking(c).find((r) => r.id === 'strong_6')!.value).toBe(1700);
    expect(strongRanking(newCareer()).find((r) => r.id === 'strong_6')!.value).toBe(30);
  });

  it('does not change the goal at the end or halfway up the ladder', () => {
    for (const ladder of [STAGES.length, Math.floor(STAGES.length / 2)]) {
      const c = { ...newCareer(), ladder, money: rich };
      expect(goalReached({ ...c, fame: strong1 + 1 })).toBe(true);
      expect(goalReached({ ...c, fame: strong1 })).toBe(false);
    }
  });
});

describe('quanto manca al più ricco', () => {
  it('scende con i soldi e con gli acquisti resta uguale, fino a zero quando si è primi', () => {
    const top = Math.max(...CAREER.richRivals.map((r) => r.worth));
    const c = { ...newCareer(), money: 1000, ladder: STAGES.length };
    expect(missingToRichest(c)).toBe(top + 1 - 1000);
    expect(missingToRichest(buy(c, 'car_scooter'))).toBe(missingToRichest(c));
    const almost = { ...c, money: top };
    expect(isRichest(almost)).toBe(false);
    expect(missingToRichest(almost)).toBe(1);
    const first = { ...c, money: top + 1 };
    expect(isRichest(first)).toBe(true);
    expect(missingToRichest(first)).toBe(0);
  });
});
