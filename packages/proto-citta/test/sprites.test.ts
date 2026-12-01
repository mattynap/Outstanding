import { describe, expect, it } from 'vitest';
import { buildAtlas, frameName, KICK_FRAMES, RUN_PHASES } from '../src/sprites/atlas';
import {
  ANCHOR_Y,
  buildSkeleton,
  FRAME_H,
  FRAME_W,
  rasterize,
  RUN_CYCLE_PX,
  runLeg,
} from '../src/sprites/figure';
import { colorIndex, HOME_KIT, paletteColors } from '../src/sprites/palette';

const DIRS = [0, 1, 2, 3, 4, 5, 6, 7];
const angle = (d: number) => (d * Math.PI) / 4;
const lowestRow = (px: Uint8Array) => {
  for (let y = FRAME_H - 1; y >= 0; y--)
    for (let x = 0; x < FRAME_W; x++) if (px[y * FRAME_W + x]) return y;
  return -1;
};
const topRow = (px: Uint8Array) => {
  for (let y = 0; y < FRAME_H; y++)
    for (let x = 0; x < FRAME_W; x++) if (px[y * FRAME_W + x]) return y;
  return -1;
};
/** Larghezza dei piedi: le ultime cinque righe occupate. */
const feetWidth = (px: Uint8Array) => {
  const low = lowestRow(px);
  let a = FRAME_W;
  let b = -1;
  for (let y = low - 4; y <= low; y++)
    for (let x = 0; x < FRAME_W; x++)
      if (px[y * FRAME_W + x]) {
        a = Math.min(a, x);
        b = Math.max(b, x);
      }
  return b - a + 1;
};

describe('sprite figure', () => {
  it('every frame has the same size and uses only palette indices', () => {
    const n = paletteColors(HOME_KIT).length;
    for (const d of DIRS) {
      for (const pose of [
        { kind: 'idle', breath: 1 },
        { kind: 'run', phase: 0.3, gait: 'run', lean: 0.3 },
        { kind: 'brake', depth: 1, skid: 0 },
        { kind: 'kick', swing: -1 },
        { kind: 'kick', swing: 1 },
      ] as const) {
        const px = rasterize(buildSkeleton(pose), angle(d));
        expect(px.length).toBe(FRAME_W * FRAME_H);
        expect(Math.max(...px)).toBeLessThan(n);
      }
    }
  });

  it('idle frames keep the feet rows identical and on the anchor', () => {
    for (const d of DIRS) {
      const frames = [0, 0.5, 1].map((b) =>
        rasterize(buildSkeleton({ kind: 'idle', breath: b }), angle(d)),
      );
      const feet = frames.map((f) => Array.from(f.slice((ANCHOR_Y - 3) * FRAME_W)));
      expect(feet[1]).toEqual(feet[0]);
      expect(feet[2]).toEqual(feet[0]);
      const low = lowestRow(frames[0]!);
      expect(low).toBeGreaterThanOrEqual(ANCHOR_Y);
      expect(low).toBeLessThanOrEqual(ANCHOR_Y + 2);
    }
  });

  it('a braking foot stays planted on the anchor line', () => {
    for (const d of DIRS) {
      const low = lowestRow(
        rasterize(buildSkeleton({ kind: 'brake', depth: 1, skid: 0 }), angle(d)),
      );
      expect(low).toBeGreaterThanOrEqual(ANCHOR_Y - 1);
      expect(low).toBeLessThanOrEqual(ANCHOR_Y + 3);
    }
  });

  it('the standing foot of a kick stays on the anchor line through the whole swing', () => {
    for (const d of DIRS) {
      for (const swing of [-1, -0.35, 0.1, 1]) {
        const low = lowestRow(rasterize(buildSkeleton({ kind: 'kick', swing }), angle(d)));
        expect(low).toBeGreaterThanOrEqual(ANCHOR_Y - 1);
        expect(low).toBeLessThanOrEqual(ANCHOR_Y + 3);
      }
    }
  });

  it('a hard brake seen from behind keeps the head up and widens the stance', () => {
    const idle = rasterize(buildSkeleton({ kind: 'idle', breath: 0 }), angle(0));
    const brake = rasterize(buildSkeleton({ kind: 'brake', depth: 1, skid: 0 }), angle(0));
    // Il busto va indietro verso la camera: la testa non deve sprofondare tra le spalle.
    expect(topRow(brake) - topRow(idle)).toBeLessThanOrEqual(3);
    expect(feetWidth(brake)).toBeGreaterThanOrEqual(feetWidth(idle) + 2);
  });

  it('in a side view the far leg is drawn in shadow', () => {
    const sk = buildSkeleton({ kind: 'run', phase: 0.3, gait: 'run', lean: 0.24 });
    // Di profilo verso destra il lato sinistro del corpo è quello lontano dalla camera.
    const farOnly = { ...sk, parts: sk.parts.filter((p) => p.side !== 1) };
    const px = rasterize(farOnly, angle(2));
    const count = (t: 0 | 1 | 2) => px.filter((i) => i === colorIndex('sock', t)).length;
    expect(count(0)).toBeGreaterThan(0);
    expect(count(1) + count(2)).toBe(0);
  });

  it('the stance foot moves back exactly as fast as the body moves forward', () => {
    for (const gait of ['jog', 'run'] as const) {
      const a = runLeg(0.02, 1, gait);
      const b = runLeg(0.12, 1, gait);
      expect(a.foot.z).toBeCloseTo(b.foot.z, 9);
      // Il corpo percorre RUN_CYCLE_PX per ciclo: il piede a terra arretra della stessa quantità.
      expect(a.foot.y - b.foot.y).toBeCloseTo(0.1 * RUN_CYCLE_PX[gait], 9);
    }
  });
});

describe('sprite atlas', () => {
  it('contains every frame the animator can ask for', () => {
    const atlas = buildAtlas();
    const names: string[] = [];
    for (const dir of DIRS) {
      for (let i = 0; i < 4; i++) names.push(frameName({ pose: 'idle', dir, index: i }));
      for (const gait of ['jog', 'run'] as const)
        for (const lean of [0, 1, 2] as const)
          for (let i = 0; i < RUN_PHASES; i++)
            names.push(frameName({ pose: 'run', dir, gait, lean, index: i }));
      for (const skid of [0, 1, 2, 3] as const)
        for (const level of [0, 1, 2] as const)
          names.push(frameName({ pose: 'brake', dir, skid, level }));
      for (let i = 0; i < KICK_FRAMES; i++) names.push(frameName({ pose: 'kick', dir, index: i }));
    }
    for (const n of names) expect(atlas.frames.has(n), n).toBe(true);
    expect(atlas.pixels.length).toBe(atlas.width * atlas.height);
  });
});
