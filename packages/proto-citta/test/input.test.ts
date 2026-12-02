import { describe, expect, it } from 'vitest';
import { classifySwipe } from '../src/input/gesture';
import { joystickVector } from '../src/input/joystick';
import { PointerRouter, type Hotspots } from '../src/input/router';
import { toField, toScreen, type Camera } from '../src/view/projection';

const CAM: Camera = { originX: 195, originY: 700, scale: 12, vScale: 0.72 };
const HOT: Hotspots = {
  dribbleButton: { x: 330, y: 760, r: 44 },
  mate: { x: 100, y: 500 },
  mateHitRadius: 36,
};
const STILL = { move: { x: 0, y: 0 } };
const router = () => new PointerRouter(390, CAM, () => HOT);

/** Swipe a tre campioni da (x0,y0) a (x1,y1) passando per mid. */
function swipe(
  r: PointerRouter,
  id: number,
  a: [number, number],
  mid: [number, number],
  b: [number, number],
  ms = 150,
) {
  r.down(id, a[0], a[1], 0);
  r.move(id, mid[0], mid[1], ms / 2);
  r.up(id, b[0], b[1], ms);
}

describe('projection', () => {
  it('projection round trip', () => {
    for (const p of [
      { x: 0, y: 0 },
      { x: 5, y: 10 },
      { x: -12, y: 28 },
      { x: 20, y: 30 },
      { x: -3.3, y: 17.7 },
    ]) {
      const s = toScreen(p, CAM);
      const q = toField(s.x, s.y, CAM);
      expect(q.x).toBeCloseTo(p.x, 9);
      expect(q.y).toBeCloseTo(p.y, 9);
    }
  });

  it('field forward is screen up', () => {
    expect(toScreen({ x: 0, y: 10 }, CAM).y).toBeLessThan(toScreen({ x: 0, y: 0 }, CAM).y);
  });
});

describe('joystick', () => {
  it('joystick dead zone and clamp', () => {
    expect(joystickVector({ x: 0, y: 0 }, { x: 5, y: 0 }, 60)).toEqual({ x: 0, y: 0 });
    const v = joystickVector({ x: 0, y: 0 }, { x: 0, y: -200 }, 60);
    expect(v.x).toBeCloseTo(0, 9);
    expect(v.y).toBeCloseTo(1, 9);
  });
});

describe('gesture', () => {
  it('swipe up is a shot', () => {
    const g = classifySwipe([
      { x: 300, y: 600, t: 0 },
      { x: 300, y: 540, t: 75 },
      { x: 300, y: 480, t: 150 },
    ]);
    expect(g.kind).toBe('shoot');
    if (g.kind !== 'shoot') return;
    expect(g.curve).toBe(0);
    expect(g.power).toBeGreaterThan(0);
  });

  it('curved swipe has signed curve', () => {
    const arc = (dx: number) =>
      classifySwipe([
        { x: 300, y: 600, t: 0 },
        { x: 300 + dx, y: 540, t: 75 },
        { x: 300, y: 480, t: 150 },
      ]);
    const right = arc(20);
    const left = arc(-20);
    expect(right.kind === 'shoot' && right.curve).toBeGreaterThan(0);
    expect(left.kind === 'shoot' && left.curve).toBeLessThan(0);
  });

  it('short quick touch is a tap, slow drag is nothing', () => {
    expect(
      classifySwipe([
        { x: 10, y: 10, t: 0 },
        { x: 13, y: 11, t: 100 },
      ]).kind,
    ).toBe('tap');
    expect(
      classifySwipe([
        { x: 10, y: 10, t: 0 },
        { x: 10, y: 200, t: 900 },
      ]).kind,
    ).toBe('none');
  });
});

describe('pointer router', () => {
  it('dribble fires on press', () => {
    const r = router();
    r.down(1, 330, 760, 0);
    expect(r.takeTickInput().dribble).toBe(true);
  });

  it('dribble button never shoots', () => {
    const r = router();
    const seen = [];
    r.down(1, 330, 760, 0);
    seen.push(r.takeTickInput());
    r.move(1, 330, 690, 40);
    seen.push(r.takeTickInput());
    r.up(1, 330, 610, 80);
    seen.push(r.takeTickInput());
    expect(seen.some((i) => i.shoot)).toBe(false);
  });

  it('swipe on the right half shoots forward', () => {
    const r = router();
    swipe(r, 2, [300, 600], [300, 540], [300, 480]);
    const i = r.takeTickInput();
    expect(i.shoot).toBeDefined();
    expect(i.shoot!.dir.x).toBeCloseTo(0, 9);
    expect(i.shoot!.dir.y).toBeCloseTo(1, 9);
  });

  it('tap on mate on the left passes', () => {
    const r = router();
    r.down(3, 100, 500, 0);
    r.up(3, 102, 501, 100);
    expect(r.takeTickInput().pass).toBe(true);
  });

  it('tap on mate while moving passes', () => {
    const r = router();
    r.down(1, 60, 700, 0);
    r.move(1, 60, 640, 10);
    r.down(2, 100, 500, 20);
    r.up(2, 100, 500, 80);
    const i = r.takeTickInput();
    expect(i.pass).toBe(true);
    expect(i.move.y).toBeGreaterThan(0);
  });

  it('joystick keeps its role over the mate', () => {
    const r = router();
    r.down(1, 100, 560, 0);
    r.move(1, 100, 500, 50);
    r.up(1, 100, 500, 100);
    expect(r.takeTickInput().pass).toBeUndefined();
  });

  it('tap elsewhere is nothing', () => {
    const r = router();
    r.down(4, 250, 300, 0);
    r.up(4, 251, 300, 80);
    expect(r.takeTickInput()).toEqual(STILL);
  });

  it('simultaneous thumbs', () => {
    const r = router();
    r.down(1, 60, 700, 0);
    r.move(1, 60, 640, 10);
    swipe(r, 2, [300, 600], [300, 540], [300, 480]);
    const i = r.takeTickInput();
    expect(i.move.y).toBeGreaterThan(0);
    expect(i.shoot).toBeDefined();
  });

  it('left release only stops', () => {
    const r = router();
    r.down(1, 60, 700, 0);
    r.move(1, 60, 640, 10);
    r.takeTickInput();
    r.up(1, 60, 640, 200);
    expect(r.takeTickInput()).toEqual(STILL);
  });

  it('cancel equals release', () => {
    const r = router();
    r.down(1, 60, 700, 0);
    r.move(1, 60, 640, 10);
    r.takeTickInput();
    r.cancel(1);
    expect(r.takeTickInput()).toEqual(STILL);
    expect(r.joystick()).toBeUndefined();
  });

  it('left finger crossing to right stays joystick', () => {
    const r = router();
    const seen = [];
    r.down(1, 50, 700, 0);
    seen.push(r.takeTickInput());
    r.move(1, 175, 690, 30);
    seen.push(r.takeTickInput());
    r.move(1, 300, 680, 60);
    seen.push(r.takeTickInput());
    r.up(1, 300, 680, 90);
    seen.push(r.takeTickInput());
    expect(seen.some((i) => i.shoot)).toBe(false);
  });

  it('command consumed once', () => {
    const r = router();
    swipe(r, 2, [300, 600], [300, 540], [300, 480]);
    expect(r.takeTickInput().shoot).toBeDefined();
    expect(r.takeTickInput().shoot).toBeUndefined();
  });

  it('dropping pending commands keeps the joystick', () => {
    const r = router();
    r.down(1, 100, 700, 0);
    r.move(1, 100, 640, 16);
    swipe(r, 2, [300, 600], [300, 540], [300, 480]);
    r.down(3, HOT.dribbleButton.x, HOT.dribbleButton.y, 100);
    r.dropPending();
    const input = r.takeTickInput();
    expect(input.shoot).toBeUndefined();
    expect(input.dribble).toBeUndefined();
    expect(input.move.y).toBeGreaterThan(0);
  });
});
