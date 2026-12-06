import { describe, expect, it } from 'vitest';
import { buy, finishDrill, finishMatch, newCareer, nextStage } from '../src/sim/career/career';
import { deserialize, migrate, serialize, type Migrations } from '../src/sim/career/save';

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
    expect(c.totals).toEqual({ matches: 3, wins: 3, goals: 0, assists: 0, drills: 0 });
  });

  it('fame and trophies follow the ladder, whatever the file says', () => {
    const c = deserialize(
      JSON.stringify({ ...newCareer(), ladder: 3, fame: 99999, trophies: ['platinum_ball'] }),
    )!;
    expect(c.fame).toBe(35);
    expect(c.trophies).toEqual(['street_cup']);
  });
});

describe('migrazioni del salvataggio', () => {
  // Formato di prova: la 1 chiama i soldi `cash`, la 2 li chiama `money`, la 3 aggiunge la fama.
  const steps: Migrations = {
    1: (old) => {
      const { cash, ...rest } = old;
      return { ...rest, money: cash };
    },
    2: (old) => ({ ...old, fame: 0 }),
  };

  it('applica i passi in ordine fino alla versione chiesta', () => {
    expect(migrate({ version: 1, cash: 50 }, 3, steps)).toEqual({ version: 3, money: 50, fame: 0 });
    expect(migrate({ version: 2, money: 50 }, 3, steps)).toEqual({
      version: 3,
      money: 50,
      fame: 0,
    });
    expect(migrate({ version: 1, cash: 50 }, 2, steps)).toEqual({ version: 2, money: 50 });
  });

  it('alla versione giusta non tocca nulla', () => {
    const now = { version: 3, money: 7, fame: 2 };
    expect(migrate(now, 3, steps)).toBe(now);
  });

  it('non modifica il salvataggio di partenza', () => {
    const old = { version: 1, cash: 50 };
    migrate(old, 3, steps);
    expect(old).toEqual({ version: 1, cash: 50 });
  });

  it('rifiuta versioni non valide, più nuove o senza il passo che serve', () => {
    for (const version of [0, -1, 1.5, 4, '1', undefined, Number.NaN]) {
      expect(migrate({ version, cash: 1 }, 3, steps), String(version)).toBeUndefined();
    }
    expect(migrate({ version: 1, cash: 1 }, 3, { 1: steps[1]! })).toBeUndefined();
  });

  it('un passo non può decidere la versione: la scrive la catena', () => {
    const liar: Migrations = { 1: (old) => ({ ...old, version: 9 }) };
    expect(migrate({ version: 1 }, 2, liar)).toEqual({ version: 2 });
  });
});
