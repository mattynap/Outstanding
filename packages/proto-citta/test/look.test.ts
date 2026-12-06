import { describe, expect, it } from 'vitest';
import { buy, equip, newCareer } from '../src/sim/career/career';
import { ITEMS } from '../src/sim/career/content';
import { HOME_KIT } from '../src/sprites/palette';
import {
  BOOT_LOOK,
  CAR_LOOK,
  carLook,
  HOME_LOOK,
  homeLook,
  playerKit,
  playerKitKey,
  SHIRT_LOOK,
} from '../src/view/look';

const LOOKS = { boots: BOOT_LOOK, shirt: SHIRT_LOOK, home: HOME_LOOK, car: CAR_LOOK };

describe('aspetto degli oggetti', () => {
  it('ogni oggetto in vendita ha un aspetto, e nessun aspetto è di troppo', () => {
    for (const i of ITEMS) expect(LOOKS[i.kind][i.id], i.id).toBeDefined();
    const known = new Set(ITEMS.map((i) => i.id));
    for (const table of Object.values(LOOKS)) {
      for (const id of Object.keys(table)) expect(known.has(id), id).toBe(true);
    }
  });

  it('oggetti dello stesso tipo si distinguono a colpo d’occhio', () => {
    const distinct = (values: string[]) => expect(new Set(values).size).toBe(values.length);
    distinct(Object.values(BOOT_LOOK).map((r) => r[1]));
    distinct(Object.values(SHIRT_LOOK).map((r) => r[1]));
    distinct(Object.values(CAR_LOOK).map((c) => String(c.body)));
    distinct(Object.values(HOME_LOOK).map((h) => `${h.wall}-${h.wallColor}`));
    for (const r of [...Object.values(BOOT_LOOK), ...Object.values(SHIRT_LOOK)]) {
      for (const c of r) expect(c).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('all’inizio: divisa di partenza, stanza in affitto, niente auto', () => {
    const e = newCareer().equipped;
    expect(playerKit(e, 'city')).toEqual(HOME_KIT);
    expect(playerKit(e, 'pitch')).toEqual(HOME_KIT);
    expect(homeLook(e)).toBe(HOME_LOOK.home_room);
    expect(carLook(e)).toBeUndefined();
  });

  it('le scarpe si vedono ovunque, la maglia dello sponsor solo in città', () => {
    const c = buy(buy({ ...newCareer(), money: 1000 }, 'boots_shot_1'), 'shirt_1');
    const city = playerKit(c.equipped, 'city');
    const pitch = playerKit(c.equipped, 'pitch');
    expect(city.boot).toBe(BOOT_LOOK.boots_shot_1);
    expect(pitch.boot).toBe(BOOT_LOOK.boots_shot_1);
    expect(city.shirt).toBe(SHIRT_LOOK.shirt_1);
    expect(pitch.shirt).toBe(HOME_KIT.shirt);
  });

  it('la chiave della texture cambia solo con ciò che si vede', () => {
    const base = { ...newCareer(), money: 2000 };
    const a = buy(base, 'boots_shot_1');
    const b = buy(a, 'boots_drib_1');
    const s = buy(b, 'shirt_1');
    expect(playerKitKey(a.equipped, 'city')).not.toBe(playerKitKey(base.equipped, 'city'));
    expect(playerKitKey(b.equipped, 'city')).not.toBe(playerKitKey(a.equipped, 'city'));
    expect(playerKitKey(equip(b, 'boots_shot_1').equipped, 'city')).toBe(
      playerKitKey(a.equipped, 'city'),
    );
    expect(playerKitKey(s.equipped, 'pitch')).toBe(playerKitKey(b.equipped, 'pitch'));
    expect(playerKitKey(s.equipped, 'city')).not.toBe(playerKitKey(b.equipped, 'city'));
    expect(playerKitKey(buy(s, 'car_scooter').equipped, 'city')).toBe(
      playerKitKey(s.equipped, 'city'),
    );
  });

  it('un oggetto sconosciuto nel salvataggio non rompe il disegno', () => {
    const e = { ...newCareer().equipped, boots: 'gone', shirt: 'gone', home: 'gone', car: 'gone' };
    expect(playerKit(e, 'city')).toEqual(HOME_KIT);
    expect(homeLook(e)).toBe(HOME_LOOK.home_room);
    expect(carLook(e)).toBeUndefined();
    expect(playerKitKey(e, 'city')).toBe(playerKitKey(newCareer().equipped, 'city'));
  });

  it('casa e auto comprate cambiano ciò che si disegna', () => {
    const c = buy(buy({ ...newCareer(), money: 20000, ladder: 99 }, 'home_flat'), 'car_scooter');
    expect(c.equipped.home).toBe('home_flat');
    expect(c.equipped.car).toBe('car_scooter');
    expect(homeLook(c.equipped)).toBe(HOME_LOOK.home_flat);
    expect(carLook(c.equipped)).toBe(CAR_LOOK.car_scooter);
  });
});
