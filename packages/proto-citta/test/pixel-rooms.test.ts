import { describe, expect, it } from 'vitest';
import { EMPTY } from '../src/pixel/pix';
import { ROOM_H, ROOM_W, paintPlace } from '../src/pixel/rooms';
import { CAST_LOOK } from '../src/pixel/cast';
import type { CastId, PlaceKind } from '../src/sim/career/story-content';

const PLACES: readonly PlaceKind[] = ['street', 'locker', 'press', 'tv', 'airport', 'tunnel'];
const CAST: readonly CastId[] = ['rival', 'coach', 'agent', 'pundit'];
const OURS = 0xf2c555;

describe('fondali in pixel art', () => {
  it.each(PLACES)('%s: 160x96, pieno, almeno 6 colori', (place) => {
    const p = paintPlace(place, OURS);
    expect([p.w, p.h]).toEqual([ROOM_W, ROOM_H]);
    expect([ROOM_W, ROOM_H]).toEqual([160, 96]);
    expect(p.data.includes(EMPTY)).toBe(false);
    expect(new Set(p.data).size).toBeGreaterThanOrEqual(6);
  });

  it('stesso luogo e colore danno lo stesso disegno', () => {
    for (const place of PLACES)
      expect(paintPlace(place, OURS).data).toEqual(paintPlace(place, OURS).data);
  });

  it('i sei luoghi sono diversi fra loro', () => {
    const keys = PLACES.map((place) => paintPlace(place, OURS).data.join(','));
    expect(new Set(keys).size).toBe(PLACES.length);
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
