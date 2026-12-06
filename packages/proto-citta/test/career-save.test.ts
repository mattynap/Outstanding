import { describe, expect, it } from 'vitest';
import { buy, finishDrill, finishMatch, newCareer, nextStage } from '../src/sim/career/career';
import { deserialize, serialize } from '../src/sim/career/save';

function played() {
  let c = newCareer();
  for (let i = 0; i < 4; i++)
    c = finishMatch(c, nextStage(c)!.id, { goals: 4, assists: 2 })!.career;
  c = finishMatch(c, nextStage(c)!.id, { goals: 1, assists: 0 })!.career;
  c = buy(c, 'boots_drib_1');
  c = finishDrill(c, 'control', 5).career;
  return { ...c, places: ['home', 'pitch'], endingSeen: true };
}

describe('save', () => {
  it('round trip gives the same career', () => {
    const c = played();
    expect(deserialize(serialize(c))).toEqual(c);
    expect(deserialize(serialize(newCareer()))).toEqual(newCareer());
  });

  it('rejects what is not a career', () => {
    for (const bad of [
      '',
      'x',
      'null',
      '[]',
      '{}',
      '{"version":"1"}',
      '{"version":0}',
      '{"version":1.5}',
    ]) {
      expect(deserialize(bad)).toBeUndefined();
    }
  });

  it('rejects a save from a newer version', () => {
    expect(deserialize(JSON.stringify({ ...newCareer(), version: 99 }))).toBeUndefined();
  });

  it('fills missing fields with a new career', () => {
    expect(deserialize('{"version":1}')).toEqual(newCareer());
  });

  it('repairs values out of range and unknown ids', () => {
    const c = deserialize(
      JSON.stringify({
        version: 1,
        skills: { shooting: 500, dribbling: -3, passing: 'x', control: 61.4 },
        money: -50,
        ladder: 999,
        owned: ['nope', 'boots_shot_1', 'boots_shot_1', 7],
        equipped: { boots: 'boots_ctrl_4', shirt: 'nope', car: 3 },
        record: { rival: { played: 2, won: 9 }, bad: 4 },
        places: 'home',
        totals: { goals: -1, wins: 3 },
      }),
    )!;
    expect(c.skills).toEqual({ shooting: 99, dribbling: 0, passing: 40, control: 61 });
    expect(c.money).toBe(0);
    expect(c.ladder).toBe(19);
    expect(c.owned).toEqual(['home_room', 'boots_shot_1']);
    expect(c.equipped).toEqual({ home: 'home_room' });
    expect(c.record).toEqual({ rival: { played: 2, won: 2 } });
    expect(c.places).toEqual([]);
    expect(c.totals).toEqual({ matches: 0, wins: 3, goals: 0, assists: 0, drills: 0 });
  });

  it('fame and trophies follow the ladder, whatever the file says', () => {
    const c = deserialize(
      JSON.stringify({ ...newCareer(), ladder: 3, fame: 99999, trophies: ['platinum_ball'] }),
    )!;
    expect(c.fame).toBe(35);
    expect(c.trophies).toEqual(['street_cup']);
  });
});
