import { describe, expect, it } from 'vitest';
import { createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import type { ActionState, Skills, TickInput } from '../src/sim/types';

const SETUP = { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] };
const UP: TickInput = { move: { x: 0, y: 1 } };
const STILL: TickInput = { move: { x: 0, y: 0 } };

function run(s: ActionState, input: TickInput, n: number): ActionState {
  for (let i = 0; i < n; i++) s = step(s, input);
  return s;
}

describe('action movement', () => {
  it('moves at player speed', () => {
    const s = run(createAction(SETUP, INITIAL_SKILLS), UP, 60);
    expect(s.player.pos.y).toBeCloseTo(16, 1);
  });

  it('releasing the joystick only stops', () => {
    let s = run(createAction(SETUP, INITIAL_SKILLS), UP, 30);
    s = step(s, STILL);
    expect(s.player.vel).toEqual({ x: 0, y: 0 });
    expect(s.ball.owner).toBe('player');
    expect(s.outcome).toBeUndefined();
    expect(s.events).toEqual([]);
  });

  it('ball offset follows control', () => {
    for (const [control, offset] of [
      [0, 1.4],
      [100, 0.6],
    ] as const) {
      const skills: Skills = { ...INITIAL_SKILLS, control };
      const s = run(createAction(SETUP, skills), UP, 30);
      expect(s.ball.pos.x - s.player.pos.x).toBeCloseTo(0, 2);
      expect(s.ball.pos.y - s.player.pos.y).toBeCloseTo(offset, 2);
    }
  });

  it('deterministic', () => {
    const inputs: TickInput[] = Array.from({ length: 200 }, (_, i) => ({
      move: { x: Math.sin(i / 7), y: Math.cos(i / 11) * 0.8 },
    }));
    const play = () => inputs.reduce((s, inp) => step(s, inp), createAction(SETUP, INITIAL_SKILLS));
    expect(play()).toEqual(play());
  });

  it('ignores input after outcome', () => {
    const s: ActionState = {
      ...createAction(SETUP, INITIAL_SKILLS),
      outcome: { kind: 'goal', cause: 'goal' },
    };
    expect(step(s, UP)).toEqual(s);
  });

  it('times out', () => {
    const s = run(createAction(SETUP, INITIAL_SKILLS), STILL, 900);
    expect(s.outcome).toEqual({ kind: 'timeout', cause: 'time_up' });
  });
});
