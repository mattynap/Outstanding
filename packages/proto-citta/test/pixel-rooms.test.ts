import { describe, expect, it } from 'vitest';
import { EMPTY, type Pix } from '../src/pixel/pix';
import {
  BUST_ZONE,
  PODIUM_PANELS,
  ROOM_H,
  ROOM_W,
  paintPanel,
  paintPlace,
} from '../src/pixel/rooms';
import { NEW_PROPS, PROP_KEYS, paintProps } from '../src/pixel/props';
import { CAST_LOOK } from '../src/pixel/cast';
import type { CastId, PlaceKind } from '../src/sim/career/story-content';

const PLACES: readonly PlaceKind[] = [
  'street',
  'locker',
  'press',
  'tv',
  'airport',
  'tunnel',
  'trattoria',
  'podium',
];
const CAST: readonly CastId[] = ['rival', 'coach', 'agent', 'pundit'];
const OURS = 0xf2c555;

const luma = (c: number) => 0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);

/** I tre colori più chiari delle ultime righe: il primo piano. */
function foregroundLights(p: Pix): Set<number> {
  const colors = new Set<number>();
  for (let y = ROOM_H - 12; y < ROOM_H; y++)
    for (let x = 0; x < ROOM_W; x++) colors.add(p.get(x, y));
  return new Set([...colors].sort((a, b) => luma(b) - luma(a)).slice(0, 3));
}

describe('fondali in pixel art', () => {
  it.each(PLACES)('%s: 160x96, pieno, almeno 10 colori', (place) => {
    const p = paintPlace(place, OURS);
    expect([p.w, p.h]).toEqual([ROOM_W, ROOM_H]);
    expect([ROOM_W, ROOM_H]).toEqual([160, 96]);
    expect(p.data.includes(EMPTY)).toBe(false);
    expect(new Set(p.data).size).toBeGreaterThanOrEqual(10);
  });

  it('stesso luogo e colore danno lo stesso disegno', () => {
    for (const place of PLACES)
      expect(paintPlace(place, OURS).data).toEqual(paintPlace(place, OURS).data);
  });

  it('gli otto luoghi sono diversi fra loro', () => {
    const keys = PLACES.map((place) => paintPlace(place, OURS).data.join(','));
    expect(new Set(keys).size).toBe(PLACES.length);
  });

  it('trattoria e podio hanno un disegno proprio, non quello di spogliatoio e tunnel', () => {
    const same = (a: Pix, b: Pix) =>
      a.data.filter((c, i) => c === b.data[i]).length / a.data.length;
    const trattoria = paintPlace('trattoria', OURS);
    const podium = paintPlace('podium', OURS);
    expect(same(trattoria, paintPlace('locker', OURS))).toBeLessThan(0.05);
    expect(same(podium, paintPlace('tunnel', OURS))).toBeLessThan(0.05);
  });

  it('il colore di casa cambia un dettaglio di ogni fondale', () => {
    for (const place of PLACES)
      expect(paintPlace(place, 0x2f8ad0).data, place).not.toEqual(paintPlace(place, OURS).data);
  });

  it.each(PLACES)('%s: la zona dei busti resta sfondo, senza le luci del primo piano', (place) => {
    const p = paintPlace(place, OURS);
    const lights = foregroundLights(p);
    const { x, y, w, h } = BUST_ZONE;
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++)
        expect(lights.has(p.get(xx, yy)), `${xx},${yy}`).toBe(false);
  });

  it('i pannelli del podio sono disegnati spenti nel fondale, nello stesso punto del pannello', () => {
    const p = paintPlace('podium', OURS);
    const off = paintPanel(false);
    for (const at of PODIUM_PANELS)
      for (let y = 0; y < off.h; y++)
        for (let x = 0; x < off.w; x++) expect(p.get(at.x + x, at.y + y)).toBe(off.get(x, y));
  });
});

describe('oggetti di scena', () => {
  const props = paintProps();

  it('ogni chiave ha il suo disegno', () => {
    expect(Object.keys(props).sort()).toEqual(Object.keys(PROP_KEYS).sort());
    for (const [name, key] of Object.entries(PROP_KEYS)) expect(key).toBe(`prop-${name}`);
  });

  it.each(NEW_PROPS)('%s: almeno 3 colori e nessun bordo vuoto', (name) => {
    const p = props[name];
    const filled = (x: number, y: number) => p.get(x, y) !== EMPTY;
    const range = (n: number) => [...Array(n).keys()];
    expect(new Set([...p.data].filter((c) => c !== EMPTY)).size).toBeGreaterThanOrEqual(3);
    expect(
      range(p.w).some((x) => filled(x, 0)),
      'sopra',
    ).toBe(true);
    expect(
      range(p.w).some((x) => filled(x, p.h - 1)),
      'sotto',
    ).toBe(true);
    expect(
      range(p.h).some((y) => filled(0, y)),
      'sinistra',
    ).toBe(true);
    expect(
      range(p.h).some((y) => filled(p.w - 1, y)),
      'destra',
    ).toBe(true);
  });

  it('i pannelli acceso e spento hanno la stessa misura e colori diversi', () => {
    const [off, on] = [props['panel-off'], props['panel-on']];
    expect([on.w, on.h]).toEqual([off.w, off.h]);
    expect(on.data.join(',')).not.toBe(off.data.join(','));
  });

  it('il telefono grande si legge in mano a un busto; quello piccolo resta 6x8', () => {
    const [small, big] = [props.phone, props['phone-big']];
    expect([small.w, small.h]).toEqual([6, 8]);
    expect(big.w).toBeGreaterThanOrEqual(8);
    expect(big.h).toBeGreaterThanOrEqual(14);
    // Schermo acceso: un azzurro chiaro al centro, il bordo scuro tutto intorno.
    expect(big.get(3, 6) >> 16).toBeGreaterThan(0x60);
    for (let y = 0; y < big.h; y++) expect(big.get(0, y)).toBe(0x0b0f14);
  });
});

describe('aspetto dei personaggi', () => {
  it('copre ogni personaggio, con aspetti diversi', () => {
    expect(Object.keys(CAST_LOOK).sort()).toEqual([...CAST].sort());
    const looks = CAST.map((id) => JSON.stringify(CAST_LOOK[id]));
    expect(new Set(looks).size).toBe(CAST.length);
  });

  it('il Mister è in tuta con i capelli grigi, Procuratore e Opinionista in giacca', () => {
    expect(CAST_LOOK.coach.outfit).toBe('tracksuit');
    const { hair } = CAST_LOOK.coach;
    const [r, g, b] = [(hair >> 16) & 255, (hair >> 8) & 255, hair & 255];
    expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(16);
    expect(r).toBeGreaterThan(110);
    expect(CAST_LOOK.agent.outfit).toBe('suit');
    expect(CAST_LOOK.pundit.outfit).toBe('suit');
  });
});
