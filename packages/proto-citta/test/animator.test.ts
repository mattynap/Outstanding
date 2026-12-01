import { describe, expect, it } from 'vitest';
import { createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { PARAMS } from '../src/sim/params';
import type { ActionState, TickInput, Vec } from '../src/sim/types';
import { KICK_CONTACT, KICK_FRAMES } from '../src/sprites/atlas';
import { currentFrame, dirSector, initAnim, stepAnim, type AnimState } from '../src/view/animator';

const SETUP = { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] };
const UP: TickInput = { move: { x: 0, y: 1 } };
const STILL: TickInput = { move: { x: 0, y: 0 } };
const CYCLE = { jog: 1.2, run: 2 };
const dt = PARAMS.dt;

function play(inputs: TickInput[]) {
  let s: ActionState = createAction(SETUP, INITIAL_SKILLS);
  let a = initAnim();
  const out: { s: ActionState; a: AnimState }[] = [];
  for (const inp of inputs) {
    s = step(s, inp);
    a = stepAnim(a, s.player, dt, CYCLE);
    out.push({ s, a });
  }
  return out;
}
const body = (vx: number, vy: number, facing: Vec = { x: 0, y: 1 }) => ({
  vel: { x: vx, y: vy },
  facing,
});

describe('animator', () => {
  it('a still body idles', () => {
    let a = initAnim();
    for (let i = 0; i < 120; i++) a = stepAnim(a, body(0, 0), dt, CYCLE);
    expect(currentFrame(a).pose).toBe('idle');
  });

  it('the stride phase advances with the distance covered', () => {
    let a = initAnim();
    a = stepAnim(a, body(0, 5), dt, CYCLE);
    const p0 = a.phase;
    a = stepAnim(a, body(0, 5), dt, CYCLE);
    expect(a.phase - p0).toBeCloseTo((5 * dt) / CYCLE.run, 9);
    let b = initAnim();
    b = stepAnim(b, body(0, 2), dt, CYCLE);
    const q0 = b.phase;
    b = stepAnim(b, body(0, 2), dt, CYCLE);
    expect(b.phase - q0).toBeCloseTo((2 * dt) / CYCLE.jog, 9);
  });

  it('accelerating leans forward, cruising stands taller', () => {
    const run = play(Array.from({ length: 90 }, () => UP));
    const early = currentFrame(run[6]!.a);
    const late = currentFrame(run[89]!.a);
    expect(early.pose).toBe('run');
    expect(late.pose).toBe('run');
    if (early.pose === 'run' && late.pose === 'run') {
      expect(early.lean).toBe(2);
      expect(late.lean).toBe(0);
    }
  });

  it('brakes while the body is still slowing, then idles', () => {
    const run = play([
      ...Array.from({ length: 60 }, () => UP),
      ...Array.from({ length: 60 }, () => STILL),
    ]);
    const after = run.slice(60);
    const speed = (s: ActionState) => Math.hypot(s.player.vel.x, s.player.vel.y);
    const stopAt = after.findIndex((r) => speed(r.s) === 0);
    expect(stopAt).toBeGreaterThan(3);
    for (const r of after.slice(2, stopAt)) expect(currentFrame(r.a).pose).toBe('brake');
    const first = currentFrame(after[2]!.a);
    const last = currentFrame(after[stopAt - 1]!.a);
    if (first.pose === 'brake' && last.pose === 'brake') {
      // Più veloce = frenata più marcata (livello 0 il più forte).
      expect(first.level).toBeLessThan(last.level);
      expect(first.skid).toBe(0);
    }
    expect(currentFrame(after[stopAt + 2]!.a).pose).toBe('idle');
  });

  it('stops braking as soon as the body speeds up again', () => {
    let a = initAnim();
    for (let i = 0; i < 10; i++) a = stepAnim(a, body(0, 6 - i * 0.4), dt, CYCLE);
    expect(currentFrame(a).pose).toBe('brake');
    a = stepAnim(a, body(0, 2.8), dt, CYCLE);
    a = stepAnim(a, body(0, 3.2), dt, CYCLE);
    expect(currentFrame(a).pose).toBe('run');
  });

  it('the skid direction is relative to the body', () => {
    let a = initAnim();
    for (let i = 0; i < 10; i++) a = stepAnim(a, body(6 - i * 0.6, 0, { x: 0, y: 1 }), dt, CYCLE);
    const f = currentFrame(a);
    expect(f.pose).toBe('brake');
    if (f.pose === 'brake') expect(f.skid).toBe(1);
  });

  it('direction sectors follow the facing', () => {
    expect(dirSector({ x: 0, y: 1 })).toBe(0);
    expect(dirSector({ x: 1, y: 0 })).toBe(2);
    expect(dirSector({ x: 0, y: -1 })).toBe(4);
    expect(dirSector({ x: -0.7, y: 0.7 })).toBe(7);
    expect(dirSector({ x: 0.95, y: 0.3 })).toBe(2);
  });

  it('shows the contact frame even when the recovery lasts no ticks', () => {
    const p = {
      ...PARAMS,
      shot: { ...PARAMS.shot, windupTicksAt0: 0, windupTicksAt100: 0, recoverTicks: 0 },
    };
    const s = step(
      createAction(
        { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] },
        INITIAL_SKILLS,
        p,
      ),
      { ...STILL, shoot: { dir: { x: 0, y: 1 }, power: 1, curve: 0 } },
      p,
    );
    expect(s.events.some((e) => e.type === 'shot')).toBe(true);
    const f = currentFrame(stepAnim(initAnim(), s.player, dt, CYCLE));
    expect(f).toMatchObject({ pose: 'kick', index: KICK_CONTACT });
  });

  it('the kick contact frame appears on the tick the ball leaves the foot', () => {
    let s = createAction(
      { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] },
      INITIAL_SKILLS,
    );
    let a = initAnim();
    const seen: { index: number | undefined; shot: boolean; kicking: boolean }[] = [];
    for (let i = 0; i < 60; i++) {
      s = step(
        s,
        i === 5 ? { ...STILL, shoot: { dir: { x: 0, y: 1 }, power: 1, curve: 0 } } : STILL,
      );
      a = stepAnim(a, s.player, dt, CYCLE);
      const f = currentFrame(a);
      seen.push({
        index: f.pose === 'kick' ? f.index : undefined,
        shot: s.events.some((e) => e.type === 'shot'),
        kicking: !!s.player.kick,
      });
    }
    const shotAt = seen.findIndex((r) => r.shot);
    expect(shotAt).toBeGreaterThan(5);
    expect(seen.findIndex((r) => r.index === KICK_CONTACT)).toBe(shotAt);
    // Prima del contatto solo caricamento, dopo solo accompagnamento: mai all'indietro.
    const kick = seen.filter((r) => r.kicking).map((r) => r.index);
    expect(kick.every((v) => v !== undefined)).toBe(true);
    expect(kick[0]).toBe(0);
    expect(kick[kick.length - 1]).toBe(KICK_FRAMES - 1);
    for (let i = 1; i < kick.length; i++) expect(kick[i]!).toBeGreaterThanOrEqual(kick[i - 1]!);
    for (const r of seen.slice(0, shotAt)) expect(r.index ?? 0).toBeLessThan(KICK_CONTACT);
    expect(seen[59]!.index).toBeUndefined();
  });
});
