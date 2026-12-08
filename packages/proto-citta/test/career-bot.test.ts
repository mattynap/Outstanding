import { describe, expect, it } from 'vitest';
import {
  buy,
  checkBuy,
  finishDrill,
  finishMatch,
  goalReached,
  newCareer,
  nextStage,
  playableStages,
  skillCap,
  tierOf,
  type CareerState,
} from '../src/sim/career/career';
import { ITEMS, SKILL_IDS, STAGES } from '../src/sim/career/content';
import { deserialize, serialize } from '../src/sim/career/save';
import { skipScene } from './support/story';

/** Un giocatore finto: decide solo se vince, cosa compra e se si allena. Non gioca le azioni. */
interface Bot {
  /** Vince il tentativo n (da 0) di questa tappa? */
  wins: (stageId: string, attempt: number) => boolean;
  shops: boolean;
  trains: boolean;
}

function playCareer(bot: Bot, maxMatches: number) {
  let c: CareerState = newCareer();
  let matches = 0;
  while (!goalReached(c) && matches < maxMatches) {
    if (bot.trains) {
      for (const k of SKILL_IDS) while (c.skills[k] < skillCap(c)) c = finishDrill(c, k, 4).career;
    }
    if (bot.shops) {
      // Prima ciò che rende: maglie, poi il resto dal più caro che ci si può permettere.
      const wanted = [...ITEMS].sort(
        (a, b) => Number(b.kind === 'shirt') - Number(a.kind === 'shirt') || b.price - a.price,
      );
      for (const item of wanted) if (checkBuy(c, item.id) === 'ok') c = buy(c, item.id);
    }
    // A scala finita si rigioca la tappa che paga di più.
    const stage = nextStage(c) ?? playableStages(c).at(-1)!;
    const attempt = c.record[stage.id]?.played ?? 0;
    const won = bot.wins(stage.id, attempt);
    const before = c;
    c = finishMatch(skipScene(c), stage.id, {
      goals: won ? stage.target : stage.target - 1,
      assists: 0,
    })!.career;
    expect(c.money).toBeGreaterThanOrEqual(before.money);
    expect(playableStages(c).length).toBeGreaterThanOrEqual(2);
    // Ogni tanto si salva e si riprende: la carriera deve restare la stessa.
    if (matches % 7 === 0) expect(deserialize(serialize(c))).toEqual(c);
    matches++;
  }
  return { career: c, matches };
}

describe('career bot', () => {
  it('a player who always wins and shops reaches the goal soon after the final', () => {
    const { career, matches } = playCareer({ wins: () => true, shops: true, trains: true }, 200);
    expect(goalReached(career)).toBe(true);
    expect(career.ladder).toBe(STAGES.length);
    expect(career.trophies).toContain('platinum_ball');
    expect(matches).toBeLessThanOrEqual(STAGES.length + 6);
  });

  it('a player who never shops or trains still gets there by playing more', () => {
    const { career, matches } = playCareer({ wins: () => true, shops: false, trains: false }, 200);
    expect(goalReached(career)).toBe(true);
    expect(matches).toBeLessThanOrEqual(STAGES.length + 6);
    expect(career.owned).toEqual(['home_room']);
  });

  it('losing twice at every stage slows down but never blocks', () => {
    const { career, matches } = playCareer(
      { wins: (_id, attempt) => attempt >= 2, shops: true, trains: true },
      400,
    );
    expect(goalReached(career)).toBe(true);
    expect(matches).toBeGreaterThan(STAGES.length * 3 - 1);
  });

  it('stuck on one stage, the player keeps earning and can still train and shop', () => {
    const { career } = playCareer(
      { wins: (id) => id !== 'youth_1', shops: true, trains: true },
      60,
    );
    expect(nextStage(career)!.id).toBe('youth_1');
    expect(tierOf(career)).toBe(1);
    expect(career.skills.shooting).toBe(skillCap(career));
    expect(career.money + career.owned.length).toBeGreaterThan(0);
    expect(career.record.youth_1!.played).toBeGreaterThan(50);
    // Le sconfitte pagano, quindi nel frattempo qualcosa si è potuto comprare.
    expect(career.owned.length).toBeGreaterThan(1);
  });
});
