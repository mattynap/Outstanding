import { describe, expect, it } from 'vitest';
import { classifySwipe } from '../src/input/gesture';
import { joystickVector } from '../src/input/joystick';
import { PointerRouter, type Hotspots } from '../src/input/router';
import { shotDirection } from '../src/sim/shot';
import { advanceClock } from '../src/sim/clock';
import {
  CAMERA,
  followX,
  mateTouchPoint,
  toField,
  toScreen,
  type Camera,
} from '../src/view/projection';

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

  it('an arc bending right sends the ball to the right of the chord, and the mirror to the left', () => {
    const shot = (dx: number) => {
      const r = router();
      swipe(r, 2, [300, 600], [300 + dx, 540], [300, 480]);
      const i = r.takeTickInput().shoot!;
      return { chord: i.dir, flight: shotDirection(i, 40) };
    };
    const right = shot(20);
    const left = shot(-20);
    expect(right.chord.x).toBeCloseTo(0, 9);
    expect(right.flight.x).toBeGreaterThan(0);
    expect(left.flight.x).toBeLessThan(0);
    expect(left.flight.x).toBeCloseTo(-right.flight.x, 9);
  });

  it('a cancelled swipe never shoots', () => {
    const r = router();
    r.down(2, 300, 600, 0);
    r.move(2, 300, 480, 100);
    r.cancel(2);
    expect(r.takeTickInput()).toEqual(STILL);
    // Lo stesso id riparte pulito: non eredita i campioni del gesto cancellato.
    swipe(r, 2, [300, 600], [300, 540], [300, 480]);
    expect(r.takeTickInput().shoot!.dir.y).toBeCloseTo(1, 9);
  });

  it('a cancelled touch on the mate never passes', () => {
    const r = router();
    r.down(3, 100, 500, 0);
    r.cancel(3);
    expect(r.takeTickInput()).toEqual(STILL);
    r.up(3, 100, 500, 50);
    expect(r.takeTickInput()).toEqual(STILL);
  });

  it('cancelling another finger leaves the joystick alone', () => {
    const r = router();
    r.down(1, 60, 700, 0);
    r.move(1, 60, 640, 10);
    r.down(2, 300, 600, 20);
    r.cancel(2);
    expect(r.takeTickInput().move.y).toBeGreaterThan(0);
  });

  it('after a cancelled joystick a new left finger takes over', () => {
    const r = router();
    r.down(1, 60, 700, 0);
    r.cancel(1);
    r.down(5, 80, 700, 30);
    r.move(5, 140, 700, 40);
    expect(r.takeTickInput().move.x).toBeGreaterThan(0);
  });

  it('releaseAll clears joystick, open gestures and unread commands', () => {
    const r = router();
    r.down(1, 60, 700, 0);
    r.move(1, 60, 640, 10);
    r.down(2, 300, 600, 20);
    r.move(2, 300, 520, 60);
    r.down(3, HOT.dribbleButton.x, HOT.dribbleButton.y, 70);
    r.down(4, HOT.mate.x, HOT.mate.y, 80);
    r.releaseAll();
    expect(r.joystick()).toBeUndefined();
    expect(r.takeTickInput()).toEqual(STILL);
    // I rilasci che arrivano dopo non producono comandi.
    r.up(2, 300, 480, 120);
    r.up(4, HOT.mate.x, HOT.mate.y, 120);
    r.up(1, 60, 640, 120);
    expect(r.takeTickInput()).toEqual(STILL);
  });
});

describe('fixed step clock', () => {
  const dt = 1 / 60;

  it('runs one step per elapsed dt and keeps the remainder', () => {
    const c = advanceClock(0, 2.5 * dt, dt, 5);
    expect(c.steps).toBe(2);
    expect(c.acc).toBeCloseTo(0.5 * dt, 12);
  });

  it('never runs more than the maximum and drops the excess time', () => {
    const c = advanceClock(0, 0.25, dt, 5);
    expect(c.steps).toBe(5);
    expect(c.acc).toBeLessThanOrEqual(dt);
    // Il fotogramma dopo non recupera il tempo scartato.
    expect(advanceClock(c.acc, dt, dt, 5).steps).toBeLessThanOrEqual(2);
  });

  it('exactly the maximum with nothing left over keeps a clean remainder', () => {
    const c = advanceClock(0, 5 * dt + 1e-9, dt, 5);
    expect(c.steps).toBe(5);
    expect(c.acc).toBeLessThan(dt);
  });

  it('less than one dt runs nothing', () => {
    expect(advanceClock(0, dt / 2, dt, 5)).toEqual({ steps: 0, acc: dt / 2 });
  });
});

describe('camera follow', () => {
  const field = { halfWidth: 20, goalHalfWidth: 2.5 };
  const vis = 12;
  const follow = (camX: number, x: number, v = vis) => followX(camX, x, v, field);

  it('stays still while the player is far from the screen edges', () => {
    expect(follow(0, vis - CAMERA.edgeMargin)).toBe(0);
    expect(follow(0, -(vis - CAMERA.edgeMargin))).toBe(0);
  });

  it('pans just enough to keep the player off the edge', () => {
    expect(follow(0, 10)).toBeCloseTo(10 - (vis - CAMERA.edgeMargin), 9);
    expect(follow(0, -10)).toBeCloseTo(-10 + (vis - CAMERA.edgeMargin), 9);
  });

  it('never loses the goal: both posts stay on screen with a margin', () => {
    for (const x of [20, 30, -20, -30]) {
      const c = follow(0, x);
      expect(c + vis).toBeGreaterThanOrEqual(field.goalHalfWidth + CAMERA.goalMargin - 1e-9);
      expect(c - vis).toBeLessThanOrEqual(-field.goalHalfWidth - CAMERA.goalMargin + 1e-9);
    }
  });

  it('at 390 px the touchline is on screen when the player reaches it', () => {
    expect(follow(0, 20) + vis).toBeGreaterThanOrEqual(field.halfWidth);
    expect(follow(0, -20) - vis).toBeLessThanOrEqual(-field.halfWidth);
  });

  it('a screen wider than the pitch does not pan', () => {
    expect(follow(0, 20, 30)).toBe(0);
  });

  it('comes back when the player returns to the middle', () => {
    const far = follow(0, 20);
    expect(follow(far, 0)).toBeCloseTo(vis - CAMERA.edgeMargin, 9);
    expect(Math.abs(follow(follow(far, 0), -20))).toBeGreaterThan(0);
  });
});

describe('mate touch point', () => {
  const W = 390;
  const INSET = 48;

  it('on screen it is the mate himself', () => {
    expect(mateTouchPoint({ x: 120, y: 300 }, W, INSET)).toEqual({
      x: 120,
      y: 300,
      offscreen: false,
    });
    expect(mateTouchPoint({ x: 0, y: 300 }, W, INSET).offscreen).toBe(false);
    expect(mateTouchPoint({ x: W, y: 300 }, W, INSET).offscreen).toBe(false);
  });

  it('off screen it moves to the edge on his side, at his height, fully visible', () => {
    expect(mateTouchPoint({ x: -80, y: 300 }, W, INSET)).toEqual({
      x: INSET,
      y: 300,
      offscreen: true,
    });
    expect(mateTouchPoint({ x: W + 200, y: 410 }, W, INSET)).toEqual({
      x: W - INSET,
      y: 410,
      offscreen: true,
    });
  });

  it('a tap on the edge indicator passes; a swipe starting on it never shoots', () => {
    const p = mateTouchPoint({ x: W + 200, y: 410 }, W, INSET);
    const hot = { ...HOT, mate: { x: p.x, y: p.y } };
    const r = new PointerRouter(W, CAM, () => hot);
    r.down(3, p.x, p.y, 0);
    r.up(3, p.x, p.y, 60);
    expect(r.takeTickInput().pass).toBe(true);
    r.down(2, p.x, p.y, 100);
    r.move(2, p.x, p.y - 60, 120);
    r.up(2, p.x, p.y - 120, 140);
    const i = r.takeTickInput();
    expect(i.shoot).toBeUndefined();
    expect(i.pass).toBeUndefined();
    // Appena fuori dal cerchio, nella metà destra, lo swipe tira come sempre.
    swipe(r, 2, [p.x - 60, p.y + 120], [p.x - 60, p.y + 60], [p.x - 60, p.y]);
    expect(r.takeTickInput().shoot).toBeDefined();
  });

  describe('indicator in the joystick half', () => {
    const p = mateTouchPoint({ x: -80, y: 300 }, W, INSET);
    const hot = { ...HOT, mate: { x: p.x, y: p.y } };
    const make = () => new PointerRouter(W, CAM, () => hot);

    it('a short tap passes and never moves', () => {
      const r = make();
      r.down(1, p.x, p.y, 0);
      expect(r.joystick()).toBeUndefined();
      r.up(1, p.x + 3, p.y, 80);
      expect(r.takeTickInput()).toEqual({ ...STILL, pass: true });
    });

    it('a drag becomes the joystick and does not pass on release', () => {
      const r = make();
      r.down(1, p.x, p.y, 0);
      r.move(1, p.x + 40, p.y, 40);
      const i = r.takeTickInput();
      expect(i.move.x).toBeGreaterThan(0);
      expect(r.joystick()!.origin).toEqual({ x: p.x, y: p.y });
      // Torna sul punto di partenza e rilascia in fretta: resta un joystick, non un tocco.
      r.move(1, p.x, p.y, 80);
      r.up(1, p.x, p.y, 120);
      const after = r.takeTickInput();
      expect(after.pass).toBeUndefined();
      expect(after.move).toEqual({ x: 0, y: 0 });
    });

    it('a finger held still too long neither passes nor moves', () => {
      const r = make();
      r.down(1, p.x, p.y, 0);
      r.up(1, p.x, p.y, 600);
      expect(r.takeTickInput()).toEqual(STILL);
    });

    it('an active joystick crossing the circle stays a joystick', () => {
      const r = make();
      r.down(1, p.x + 10, p.y + 200, 0);
      r.move(1, p.x, p.y, 30);
      expect(r.takeTickInput().move.y).toBeGreaterThan(0);
      r.up(1, p.x, p.y, 60);
      expect(r.takeTickInput()).toEqual(STILL);
    });

    it('with the joystick already held, a second finger on the circle still passes', () => {
      const r = make();
      r.down(1, 100, 700, 0);
      r.move(1, 150, 700, 10);
      r.down(2, p.x, p.y, 20);
      r.move(2, p.x + 40, p.y, 40);
      // Il secondo dito non ruba il joystick.
      expect(r.joystick()!.origin).toEqual({ x: 100, y: 700 });
      r.up(2, p.x + 40, p.y, 60);
      expect(r.takeTickInput().pass).toBeUndefined();
      r.down(3, p.x, p.y, 100);
      r.up(3, p.x, p.y, 150);
      expect(r.takeTickInput().pass).toBe(true);
    });

    it('in the swipe half a drag from the circle is neither joystick nor shot', () => {
      const pr = mateTouchPoint({ x: W + 200, y: 410 }, W, INSET);
      const r = new PointerRouter(W, CAM, () => ({ ...HOT, mate: { x: pr.x, y: pr.y } }));
      r.down(1, pr.x, pr.y, 0);
      r.move(1, pr.x - 60, pr.y, 40);
      expect(r.joystick()).toBeUndefined();
      r.up(1, pr.x - 60, pr.y, 80);
      expect(r.takeTickInput()).toEqual(STILL);
    });
  });
});
