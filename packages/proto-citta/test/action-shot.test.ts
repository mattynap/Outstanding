import { describe, expect, it } from 'vitest';
import { createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { PARAMS, withParams, type Params } from '../src/sim/params';
import { firstBallContact, shotDirection } from '../src/sim/shot';
import type { ActionState, Skills, Vec } from '../src/sim/types';
import { norm, sub } from '../src/sim/vec';

const STILL = { move: { x: 0, y: 0 } };

/** Tira dalla posizione della palla verso target e lascia correre fino all'esito. */
function shootAt(
  target: Vec,
  opts: { skills?: Partial<Skills>; power?: number; defenders?: Vec[]; params?: Params } = {},
): ActionState {
  const params = opts.params ?? PARAMS;
  const skills = { ...INITIAL_SKILLS, ...opts.skills };
  let s = createAction(
    { player: { x: 0, y: 18 }, mate: { x: -8, y: 14 }, defenders: opts.defenders ?? [] },
    skills,
    params,
  );
  const dir = norm(sub(target, s.ball.pos));
  s = step(s, { move: { x: 0, y: 0 }, shoot: { dir, power: opts.power ?? 1, curve: 0 } }, params);
  for (let i = 0; i < 300 && !s.outcome; i++) s = step(s, STILL, params);
  return s;
}

describe('shot', () => {
  it('clean shot is always a goal', () => {
    for (const shooting of [0, 100]) {
      const s = shootAt({ x: 2.2, y: 30 }, { skills: { shooting } });
      expect(s.outcome).toEqual({ kind: 'goal', cause: 'goal' });
    }
  });

  it('outside the post stays out at any skill', () => {
    const s = shootAt({ x: 3.0, y: 30 }, { skills: { shooting: 100 } });
    expect(s.outcome).toEqual({ kind: 'wide', cause: 'shot_wide_right' });
  });

  it('post is a post', () => {
    expect(shootAt({ x: 2.5, y: 30 }).outcome).toEqual({ kind: 'wide', cause: 'shot_post' });
    const long = withParams({ dt: 1 / 10 });
    expect(shootAt({ x: 2.5, y: 30 }, { params: long }).outcome).toEqual({
      kind: 'wide',
      cause: 'shot_post',
    });
    // Palla che entra appena nel raggio del palo dal lato interno: palo, non gol.
    expect(shootAt({ x: 2.42, y: 30 }, { params: long }).outcome?.cause).toBe('shot_post');
  });

  it('skill reduces scatter', () => {
    const dir = { x: 0, y: 1 };
    const angle = (shooting: number, curve: number) => {
      const d = shotDirection({ dir, power: 1, curve }, shooting);
      return Math.abs(Math.atan2(d.x, d.y));
    };
    expect(angle(100, 0.5)).toBeLessThan(angle(0, 0.5));
    expect(angle(0, 0)).toBe(0);
    expect(angle(100, 0)).toBe(0);
  });

  it('keeper saves within reach', () => {
    expect(shootAt({ x: 0, y: 30 }, { power: 1 }).outcome).toEqual({
      kind: 'saved',
      cause: 'shot_saved',
    });
    expect(shootAt({ x: 0, y: 30 }, { power: 0 }).outcome).toEqual({
      kind: 'saved',
      cause: 'shot_too_weak',
    });
  });

  it('defender on the line blocks', () => {
    const s = shootAt({ x: 0, y: 30 }, { defenders: [{ x: 0, y: 22 }] });
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'shot_blocked' });
  });

  it('fast ball cannot tunnel', () => {
    // A 1/10 s per passo la palla fa 2,6 m: posizioni 19,08 → 21,68 → 24,28.
    const s = shootAt(
      { x: 0, y: 30 },
      { defenders: [{ x: 0.2, y: 23.0 }], params: withParams({ dt: 1 / 10 }) },
    );
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'shot_blocked' });
  });

  it('first contact wins', () => {
    const s = createAction(
      {
        player: { x: 0, y: 18 },
        mate: { x: -8, y: 14 },
        defenders: [
          { x: 0, y: 25 },
          { x: 0, y: 22 },
        ],
      },
      INITIAL_SKILLS,
    );
    const c = firstBallContact(s, { x: 0, y: 19 }, { x: 0, y: 32 }, PARAMS);
    expect(c?.kind).toBe('defender');
    expect(c?.index).toBe(1);
  });
});
