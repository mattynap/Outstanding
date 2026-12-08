import { describe, expect, it } from 'vitest';
import { buy, finishDrill, finishMatch, newCareer, nextStage } from '../src/sim/career/career';
import { answerScene } from '../src/sim/career/story';
import { newStory } from '../src/sim/career/story-content';
import { deserialize, migrate, serialize, type Migrations } from '../src/sim/career/save';
import { skipScene } from './support/story';

function played() {
  let c = newCareer();
  for (let i = 0; i < 4; i++)
    c = finishMatch(skipScene(c), nextStage(c)!.id, { goals: 4, assists: 2 })!.career;
  c = finishMatch(skipScene(c), nextStage(c)!.id, { goals: 1, assists: 0 })!.career;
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

  describe('story', () => {
    it('reads a version 1 save with a new story', () => {
      const c = deserialize(JSON.stringify({ version: 1, ladder: 5 }))!;
      expect(c.version).toBe(2);
      expect(c.ladder).toBe(5);
      expect(c.story).toEqual(newStory());
    });

    it('round trips pending and answers', () => {
      let c = finishMatch(newCareer(), 'rival', { goals: 9, assists: 0 })!.career;
      c = answerScene(c, 1)!.career;
      for (const id of ['scout', 'street_cup', 'youth_trial']) {
        c = finishMatch(c, id, { goals: 9, assists: 0 })!.career;
        if (id !== 'youth_trial') c = answerScene(c, 0)!.career;
      }
      expect(c.story.pending).toBe('bell');
      expect(deserialize(serialize(c))).toEqual(c);
    });

    it('keeps the answers of a save written with the first eight scenes', () => {
      const old = { campetto: 1, bell: 0, contract: 2, outburst: 1, zero: 0, pendulum: 2, airport: 1, tunnel: 0 };
      const read = deserialize(
        JSON.stringify({ version: 2, ladder: 18, story: { bonds: { coach: 1 }, answers: old } }),
      )!;
      expect(read.story.answers).toEqual(old);
      expect(read.story.pending).toBeUndefined();
      expect(read.story.bonds.coach).toBe(1);
    });

    it('repairs a tampered story', () => {
      const read = (ladder: number, story: unknown) =>
        deserialize(JSON.stringify({ version: 2, ladder, story }))!.story;
      expect(read(9, { pending: 'nope' }).pending).toBeUndefined();
      expect(read(9, { pending: 'bell', answers: { bell: 0 } }).pending).toBeUndefined();
      // 'youth_trial' è la quarta tappa: con ladder 3 non è vinta.
      expect(read(3, { pending: 'bell' }).pending).toBeUndefined();
      expect(read(4, { pending: 'bell' }).pending).toBe('bell');
      const bonds = read(0, { bonds: { coach: 'x', rival: 99, press: -99 } }).bonds;
      expect(bonds).toEqual({ coach: 0, rival: 8, press: -8 });
      const answers = read(4, {
        answers: { nope: 0, campetto: 3, bell: 1, contract: 0, zero: 1 },
      }).answers;
      expect(answers).toEqual({ bell: 1 });
    });
  });
});
