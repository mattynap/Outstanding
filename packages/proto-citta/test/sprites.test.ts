import { describe, expect, it } from 'vitest';
import { buildAtlas, frameName, RUN_PHASES } from '../src/sprites/atlas';
import {
  ANCHOR_Y,
  buildSkeleton,
  FRAME_H,
  FRAME_W,
  rasterize,
  RUN_CYCLE_PX,
  runLeg,
} from '../src/sprites/figure';
import { HOME_KIT, paletteColors } from '../src/sprites/palette';

const DIRS = [0, 1, 2, 3, 4, 5, 6, 7];
const angle = (d: number) => (d * Math.PI) / 4;
const lowestRow = (px: Uint8Array) => {
  for (let y = FRAME_H - 1; y >= 0; y--)
    for (let x = 0; x < FRAME_W; x++) if (px[y * FRAME_W + x]) return y;
  return -1;
};

describe('sprite figure', () => {
  it('every frame has the same size and uses only palette indices', () => {
    const n = paletteColors(HOME_KIT).length;
    for (const d of DIRS) {
      for (const pose of [
        { kind: 'idle', breath: 1 },
        { kind: 'run', phase: 0.3, gait: 'run', lean: 0.3 },
        { kind: 'brake', depth: 1, skid: 0 },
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
    }
    for (const n of names) expect(atlas.frames.has(n), n).toBe(true);
    expect(atlas.pixels.length).toBe(atlas.width * atlas.height);
  });
});
