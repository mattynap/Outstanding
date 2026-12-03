import { describe, expect, it } from 'vitest';
import { ballOffset, createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { PARAMS } from '../src/sim/params';
import type { ActionState, TickInput } from '../src/sim/types';
import { KICK_CONTACT, KICK_FRAMES } from '../src/sprites/atlas';
import { currentFrame, initAnim, stepAnim } from '../src/view/animator';
import { ballTrail, impactPuff, KICK_FX, kickOrigin, kickReach } from '../src/view/kickFx';
import { dist } from '../src/sim/vec';

const STILL: TickInput = { move: { x: 0, y: 0 } };
const CYCLE = { jog: 1.2, run: 2 };

/** Fotogrammi del calcio visti durante un tiro di potenza `power`, più lo stato finale. */
function kickFrames(power: number): { frames: number[]; contactOnShot: boolean; end: ActionState } {
  let s = createAction(
    { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] },
    INITIAL_SKILLS,
  );
  let a = initAnim();
  const frames: number[] = [];
  let contactOnShot = false;
  for (let i = 0; i < 60; i++) {
    s = step(s, i === 0 ? { ...STILL, shoot: { dir: { x: 1, y: 0 }, power, curve: 0 } } : STILL);
    a = stepAnim(a, s.player, PARAMS.dt, CYCLE);
    const f = currentFrame(a);
    if (f.pose !== 'kick') continue;
    frames.push(f.index);
    if (s.events.some((e) => e.type === 'shot')) contactOnShot = f.index === KICK_CONTACT;
  }
  return { frames, contactOnShot, end: s };
}

describe('kick reach follows the power', () => {
  it('a full shot loads the leg all the way and follows through to the last frame', () => {
    expect(kickReach(1)).toEqual({ back: KICK_CONTACT - 1, follow: KICK_FRAMES - 1 });
    const { frames } = kickFrames(1);
    expect(Math.max(...frames)).toBe(KICK_FRAMES - 1);
    expect(frames).toContain(KICK_CONTACT - 1);
  });

  it('a weak shot is a touch: short backswing, the foot stops at the ball', () => {
    expect(kickReach(0)).toEqual({ back: 0, follow: KICK_CONTACT });
    const { frames } = kickFrames(0);
    expect(Math.max(...frames)).toBe(KICK_CONTACT);
    expect(frames.filter((i) => i < KICK_CONTACT).every((i) => i === 0)).toBe(true);
  });

  it('reach never shrinks as power grows and stays inside the kick frames', () => {
    let prev = kickReach(0);
    for (let p = 0; p <= 1.0001; p += 0.05) {
      const r = kickReach(p);
      expect(r.back).toBeGreaterThanOrEqual(prev.back);
      expect(r.follow).toBeGreaterThanOrEqual(prev.follow);
      expect(r.back).toBeLessThan(KICK_CONTACT);
      expect(r.follow).toBeGreaterThanOrEqual(KICK_CONTACT);
      expect(r.follow).toBeLessThan(KICK_FRAMES);
      prev = r;
    }
    expect(kickReach(-3)).toEqual(kickReach(0));
    expect(kickReach(7)).toEqual(kickReach(1));
  });

  it.each([0, 0.3, 0.6, 1])('power %s: contact on the shot tick, frames never go back', (power) => {
    const { frames, contactOnShot } = kickFrames(power);
    expect(contactOnShot).toBe(true);
    for (let i = 1; i < frames.length; i++)
      expect(frames[i]!).toBeGreaterThanOrEqual(frames[i - 1]!);
  });

  it('a pass keeps the full gesture', () => {
    let s = createAction(
      { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] },
      INITIAL_SKILLS,
    );
    let a = initAnim();
    let max = 0;
    for (let i = 0; i < 40; i++) {
      s = step(s, i === 0 ? { ...STILL, pass: true } : STILL);
      a = stepAnim(a, s.player, PARAMS.dt, CYCLE);
      const f = currentFrame(a);
      if (f.pose === 'kick') max = Math.max(max, f.index);
    }
    expect(max).toBe(KICK_FRAMES - 1);
  });

  it('the simulation does not depend on the view: same shot with and without the animator', () => {
    const setup = { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] };
    let bare = createAction(setup, INITIAL_SKILLS);
    for (let i = 0; i < 60; i++) {
      bare = step(
        bare,
        i === 0 ? { ...STILL, shoot: { dir: { x: 1, y: 0 }, power: 0.5, curve: 0 } } : STILL,
      );
    }
    expect(kickFrames(0.5).end).toEqual(bare);
  });
});

describe('kick origin', () => {
  const shoot: TickInput = { ...STILL, shoot: { dir: { x: 0, y: 1 }, power: 1, curve: 0 } };
  const shotTick = (s: ActionState) => {
    for (let i = 0; i < 60 && !s.events.some((e) => e.type === 'shot'); i++) s = step(s, STILL);
    return s;
  };

  it('is one flight step behind the ball on the shot tick', () => {
    const s = shotTick(
      step(
        createAction(
          { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] },
          INITIAL_SKILLS,
        ),
        shoot,
      ),
    );
    expect(s.events).toContainEqual({ type: 'shot', by: 'player' });
    const o = kickOrigin(s);
    expect(o.x).toBeCloseTo(s.ball.pos.x - s.ball.vel.x * PARAMS.dt);
    expect(o.y).toBeCloseTo(s.ball.pos.y - s.ball.vel.y * PARAMS.dt);
  });

  it('the mate shot starts from his foot, one flight step behind the ball', () => {
    let s = createAction(
      { player: { x: 0, y: 12 }, mate: { x: -4, y: 20 }, defenders: [] },
      INITIAL_SKILLS,
    );
    s = step(s, { ...STILL, pass: true });
    const isMateShot = (x: ActionState) =>
      x.events.some((e) => e.type === 'shot' && e.by === 'mate');
    let before = s;
    for (let i = 0; i < 300 && !s.outcome && !isMateShot(s); i++) {
      before = s;
      s = step(s, STILL);
    }
    expect(isMateShot(s)).toBe(true);
    const o = kickOrigin(s, PARAMS, 'mate');
    expect(o.x).toBeCloseTo(s.ball.pos.x - s.ball.vel.x * PARAMS.dt);
    expect(o.y).toBeCloseTo(s.ball.pos.y - s.ball.vel.y * PARAMS.dt);
    // È dove stava la palla al piede un tick prima.
    expect(dist(o, before.ball.pos)).toBeLessThan(1e-9);
  });

  it('stays at the foot when the shot is stopped on the same tick', () => {
    // Difensore fermo sulla palla, senza contrasto: il tiro gli sbatte addosso appena parte.
    const p = { ...PARAMS, defender: { ...PARAMS.defender, speed: 0, tackleRange: 0 } };
    const off = ballOffset(INITIAL_SKILLS, p);
    let s = createAction(
      { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [{ x: 0, y: 10 + off + 0.6 }] },
      INITIAL_SKILLS,
      p,
    );
    s = step(s, shoot, p);
    for (let i = 0; i < 60 && !s.outcome; i++) s = step(s, STILL, p);
    expect(s.events).toContainEqual({ type: 'shot', by: 'player' });
    expect(s.outcome?.cause).toBe('shot_blocked');
    const o = kickOrigin(s, p);
    expect(o.x).toBeCloseTo(0);
    expect(o.y).toBeCloseTo(10 + off);
    // La palla è già ferma sul difensore: da lì l'origine non si ricava più.
    expect(s.ball.vel).toEqual({ x: 0, y: 0 });
    expect(s.ball.pos.y).toBeGreaterThan(o.y);
    // Lo stato congelato torna identico: chi legge gli eventi non deve contarli due volte.
    expect(step(s, STILL, p)).toBe(s);
  });
});

describe('ball trail', () => {
  const origin = { x: 0, y: 10 };
  const far = { x: 0, y: 25 };

  it('is longer and thicker for a harder shot', () => {
    const weak = ballTrail(origin, far, 0)!;
    const hard = ballTrail(origin, far, 1)!;
    expect(dist(hard.tail, far)).toBeGreaterThan(dist(weak.tail, far) * 3);
    expect(hard.width).toBeGreaterThan(weak.width);
    expect(dist(weak.tail, far)).toBeCloseTo(KICK_FX.trailLengthAt0);
    expect(dist(hard.tail, far)).toBeCloseTo(KICK_FX.trailLengthAt1);
  });

  it('points back to where the ball was kicked', () => {
    const t = ballTrail(origin, far, 1)!;
    expect(t.tail.x).toBeCloseTo(0);
    expect(t.tail.y).toBeLessThan(far.y);
    expect(t.tail.y).toBeGreaterThan(origin.y);
  });

  it('never starts behind the kick: just after contact it is as short as the flight', () => {
    const near = { x: 0, y: 10.2 };
    const t = ballTrail(origin, near, 1)!;
    expect(t.tail).toEqual(origin);
  });

  it('no trail while the ball has not moved', () => {
    expect(ballTrail(origin, origin, 1)).toBeUndefined();
  });
});

describe('impact puff', () => {
  it('grows and fades, then disappears', () => {
    const start = impactPuff(1, 0)!;
    const mid = impactPuff(1, KICK_FX.puffMsAt1 / 2)!;
    expect(mid.radius).toBeGreaterThan(start.radius);
    expect(mid.alpha).toBeLessThan(start.alpha);
    expect(impactPuff(1, KICK_FX.puffMsAt1)).toBeUndefined();
    expect(impactPuff(1, -1)).toBeUndefined();
  });

  it('a weak shot gives a smaller, shorter puff', () => {
    expect(KICK_FX.puffMsAt0).toBeLessThan(KICK_FX.puffMsAt1);
    const t = KICK_FX.puffMsAt0 / 2;
    expect(impactPuff(0, t)!.radius).toBeLessThan(impactPuff(1, t)!.radius);
    expect(impactPuff(0, KICK_FX.puffMsAt0)).toBeUndefined();
    expect(impactPuff(1, KICK_FX.puffMsAt0)).toBeDefined();
  });
});
