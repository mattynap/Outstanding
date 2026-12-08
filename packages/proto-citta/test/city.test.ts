import { describe, expect, it } from 'vitest';
import { isOpen, objective, openPlaces, venueOf } from '../src/city/guide';
import {
  blocked,
  CITY,
  moveInCity,
  placeAt,
  placeById,
  PLACES,
  ROADS,
  SOLIDS,
  type Rect,
} from '../src/city/map';
import { finishMatch, newCareer, nextStage, type CareerState } from '../src/sim/career/career';
import { PICKUP, STAGES } from '../src/sim/career/content';
import { skipScene } from './support/story';

const overlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Tutti i punti raggiungibili dalla partenza, su una griglia più fitta dell'ingombro. */
function reachable(): Set<string> {
  const step = 0.3;
  const key = (i: number, j: number) => `${i},${j}`;
  const at = (i: number, j: number) => ({ x: CITY.start.x + i * step, y: CITY.start.y + j * step });
  const seen = new Set([key(0, 0)]);
  const queue: [number, number][] = [[0, 0]];
  while (queue.length) {
    const [i, j] = queue.pop()!;
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const k = key(i + di, j + dj);
      if (seen.has(k) || blocked(at(i + di, j + dj))) continue;
      seen.add(k);
      queue.push([i + di, j + dj]);
    }
  }
  return new Set(
    [...seen].map((k) => {
      const [i, j] = k.split(',').map(Number) as [number, number];
      const p = at(i, j);
      return `${Math.round(p.x)},${Math.round(p.y)}`;
    }),
  );
}

describe('city map', () => {
  it('places stay inside the city and do not overlap each other or the trees', () => {
    for (const s of SOLIDS) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.x + s.w).toBeLessThanOrEqual(CITY.width);
      expect(s.y + s.h).toBeLessThanOrEqual(CITY.height);
    }
    SOLIDS.forEach((a, i) => SOLIDS.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)));
  });

  it('no road runs under a building', () => {
    for (const p of PLACES) for (const r of ROADS) expect(overlap(p.rect, r)).toBe(false);
  });

  it('the start and every door are free and reachable on foot', () => {
    expect(blocked(CITY.start)).toBe(false);
    const cells = reachable();
    for (const p of PLACES) {
      expect(blocked(p.door)).toBe(false);
      expect(cells.has(`${Math.round(p.door.x)},${Math.round(p.door.y)}`)).toBe(true);
    }
  });

  it('doors are far enough apart to tell which one you are at', () => {
    PLACES.forEach((a, i) =>
      PLACES.slice(i + 1).forEach((b) => {
        const d = Math.hypot(a.door.x - b.door.x, a.door.y - b.door.y);
        expect(d).toBeGreaterThan(2 * CITY.doorRadius);
      }),
    );
  });

  it('you start at your own door', () => {
    expect(placeAt(CITY.start)?.id).toBe('home');
  });
});

describe('walking', () => {
  const dt = 1 / 60;
  const walk = (from: { x: number; y: number }, move: { x: number; y: number }, ticks: number) => {
    let p = from;
    for (let i = 0; i < ticks; i++) p = moveInCity(p, move, CITY.speed, dt);
    return p;
  };

  it('moves at the city speed, and no faster on a diagonal or with a long stick', () => {
    const a = walk({ x: 22, y: 10 }, { x: 0, y: 1 }, 60);
    expect(a.y - 10).toBeCloseTo(CITY.speed, 5);
    const b = walk({ x: 22, y: 10 }, { x: 3, y: 4 }, 60);
    expect(Math.hypot(b.x - 22, b.y - 10)).toBeCloseTo(CITY.speed, 5);
  });

  it('a car multiplier makes it faster', () => {
    const p = moveInCity({ x: 22, y: 10 }, { x: 0, y: 1 }, CITY.speed * 1.5, 1);
    expect(p.y - 10).toBeCloseTo(CITY.speed * 1.5, 5);
  });

  it('never ends inside a building, a tree or outside the city', () => {
    for (const p of PLACES) {
      // Dalla porta dritti contro la facciata.
      const end = walk(p.door, { x: 0, y: 1 }, 240);
      expect(blocked(end)).toBe(false);
      expect(end.y).toBeLessThan(p.rect.y);
    }
    for (const move of [
      { x: -1, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: -1 },
      { x: 0, y: 1 },
    ]) {
      const end = walk({ x: 22, y: 30 }, move, 1200);
      expect(blocked(end)).toBe(false);
    }
  });

  it('slides along a wall instead of stopping', () => {
    const home = placeById('home');
    const from = { x: home.rect.x + 1, y: home.rect.y - CITY.radius - 0.01 };
    const end = walk(from, { x: 1, y: 1 }, 30);
    expect(end.x).toBeGreaterThan(from.x + 1);
    expect(end.y).toBeLessThanOrEqual(home.rect.y - CITY.radius + 1e-6);
  });

  it('finds the door only when close to it', () => {
    const shop = placeById('shop');
    expect(placeAt(shop.door)?.id).toBe('shop');
    expect(placeAt({ x: shop.door.x, y: shop.door.y - CITY.doorRadius - 0.1 })).toBeUndefined();
    expect(placeAt({ x: 22, y: 30 })).toBeUndefined();
  });
});

describe('guide', () => {
  const win = (c: CareerState) =>
    finishMatch(skipScene(c), nextStage(c)!.id, { goals: 5, assists: 0 })!.career;

  it('early stages are at the pitch, later ones at the stadium', () => {
    expect(venueOf(PICKUP)).toBe('pitch');
    expect(venueOf(STAGES[0]!)).toBe('pitch');
    expect(venueOf(STAGES.at(-1)!)).toBe('stadium');
  });

  it('the objective always points to an open place, all the way up', () => {
    let c = newCareer();
    expect(objective(c)).toMatchObject({ kind: 'stage', place: 'pitch' });
    for (let i = 0; i < STAGES.length; i++) {
      const o = objective(c);
      expect(isOpen(c, placeById(o.place))).toBe(true);
      c = win(c);
    }
    expect(objective(c)).toEqual({ kind: 'rich', place: 'stadium' });
    expect(objective({ ...c, money: 1e9 })).toEqual({ kind: 'done', place: 'home' });
  });

  it('the city opens up with the career', () => {
    const start = openPlaces(newCareer()).map((p) => p.id);
    expect(start).toEqual(['home', 'pitch', 'shop', 'gym', 'agent']);
    let c = newCareer();
    for (let i = 0; i < STAGES.length; i++) c = win(c);
    expect(openPlaces(c)).toHaveLength(PLACES.length);
  });
});
