import { describe, expect, it } from 'vitest';
import { ballOffset, createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { steerVelocity } from '../src/sim/movement';
import { PARAMS, withParams } from '../src/sim/params';
import type { ActionState, Skills, TickInput } from '../src/sim/types';

const SETUP = { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] };
const UP: TickInput = { move: { x: 0, y: 1 } };
const DOWN: TickInput = { move: { x: 0, y: -1 } };
const RIGHT: TickInput = { move: { x: 1, y: 0 } };
const STILL: TickInput = { move: { x: 0, y: 0 } };
const speed = (s: ActionState) => Math.hypot(s.player.vel.x, s.player.vel.y);
const withSkill = (k: keyof Skills, v: number): Skills => ({ ...INITIAL_SKILLS, [k]: v });

function run(s: ActionState, input: TickInput, n: number): ActionState {
  for (let i = 0; i < n; i++) s = step(s, input);
  return s;
}

/** Tick necessari perché la condizione diventi vera (massimo 300). */
function ticksUntil(s: ActionState, input: TickInput, done: (s: ActionState) => boolean): number {
  for (let i = 1; i <= 300; i++) {
    s = step(s, input);
    if (done(s)) return i;
  }
  return Infinity;
}

describe('action movement', () => {
  it('responds on the first tick but accelerates gradually', () => {
    const s = step(createAction(SETUP, INITIAL_SKILLS), UP);
    expect(speed(s)).toBeGreaterThan(0);
    expect(speed(s)).toBeLessThan(PARAMS.player.speed / 4);
  });

  it('reaches top speed within half a second and never exceeds it', () => {
    let s = createAction(SETUP, INITIAL_SKILLS);
    for (let i = 0; i < 30; i++) {
      s = step(s, UP);
      expect(speed(s)).toBeLessThanOrEqual(PARAMS.player.speed + 1e-9);
    }
    expect(speed(s)).toBeCloseTo(PARAMS.player.speed, 6);
  });

  it('releasing the joystick brakes to a stop without sliding backwards', () => {
    let s = run(createAction(SETUP, INITIAL_SKILLS), UP, 60);
    s = step(s, STILL);
    expect(speed(s)).toBeGreaterThan(0);
    const n = ticksUntil(s, STILL, (x) => speed(x) === 0);
    expect(n).toBeLessThanOrEqual(30);
    s = run(s, STILL, 40);
    expect(s.player.vel).toEqual({ x: 0, y: 0 });
    expect(s.ball.owner).toBe('player');
    expect(s.outcome).toBeUndefined();
    expect(s.events).toEqual([]);
  });

  it('reversing carries the body forward before turning back', () => {
    let s = run(createAction(SETUP, INITIAL_SKILLS), UP, 60);
    const y0 = s.player.pos.y;
    s = run(s, DOWN, 3);
    expect(s.player.pos.y).toBeGreaterThan(y0);
    expect(s.player.vel.y).toBeGreaterThan(0);
  });

  it('more control stops shorter with the ball', () => {
    const stopDistance = (control: number) => {
      let s = run(createAction(SETUP, withSkill('control', control)), UP, 60);
      const y0 = s.player.pos.y;
      s = run(s, STILL, 120);
      return s.player.pos.y - y0;
    };
    expect(stopDistance(100)).toBeLessThan(stopDistance(0) * 0.7);
  });

  it('more control turns faster with the ball', () => {
    const turnTicks = (control: number) =>
      ticksUntil(run(createAction(SETUP, withSkill('control', control)), UP, 60), RIGHT, (x) => {
        return x.player.facing.x > 0.99 && Math.abs(x.player.vel.y) < 0.05;
      });
    expect(turnTicks(100)).toBeLessThan(turnTicks(0) * 0.7);
  });

  it('more dribbling accelerates faster with the ball', () => {
    const toTop = (dribbling: number) =>
      ticksUntil(createAction(SETUP, withSkill('dribbling', dribbling)), UP, (x) => {
        return speed(x) >= PARAMS.player.speed * 0.95;
      });
    expect(toTop(100)).toBeLessThan(toTop(0) * 0.7);
  });

  it('skills do not change movement without the ball', () => {
    const play = (v: number) => {
      const skills: Skills = { shooting: 50, dribbling: v, passing: 50, control: v };
      let s = createAction(SETUP, skills);
      s = { ...s, ball: { ...s.ball, owner: 'none' } };
      return run(s, UP, 20).player.vel;
    };
    expect(play(0)).toEqual(play(100));
  });

  it('ball stays in front of the facing at the control offset', () => {
    for (const [control, offset] of [
      [0, 1.4],
      [100, 0.6],
    ] as const) {
      const s = run(createAction(SETUP, withSkill('control', control)), UP, 30);
      expect(s.ball.pos.x - s.player.pos.x).toBeCloseTo(0, 2);
      expect(s.ball.pos.y - s.player.pos.y).toBeCloseTo(offset, 2);
    }
  });

  it('a reversal stops before accelerating the other way at the accel rate', () => {
    const r = { accel: 14, brake: 36, turn: 30, faceRate: 14 };
    const dt = PARAMS.dt;
    const v1 = steerVelocity({ x: 0, y: 0.01 }, { x: 0, y: -1 }, r, 6, dt);
    expect(v1).toEqual({ x: 0, y: 0 });
    const v2 = steerVelocity(v1, { x: 0, y: -1 }, r, 6, dt);
    expect(v2.y).toBeCloseTo(-14 * dt, 9);
  });

  it('above top speed it slows at the brake rate, not instantly', () => {
    const r = { accel: 14, brake: 36, turn: 30, faceRate: 14 };
    const v = steerVelocity({ x: 0, y: 9 }, { x: 0, y: 1 }, r, 6, PARAMS.dt);
    expect(v.y).toBeCloseTo(9 - 36 * PARAMS.dt, 9);
  });

  it('a non-finite joystick input counts as released', () => {
    let s = run(createAction(SETUP, INITIAL_SKILLS), UP, 30);
    s = step(s, { move: { x: Number.NaN, y: 1 } });
    s = run(s, UP, 5);
    expect(Number.isFinite(s.player.vel.y)).toBe(true);
    expect(Number.isFinite(s.player.facing.x)).toBe(true);
    expect(Number.isFinite(s.ball.pos.x)).toBe(true);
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

  describe('carrying the ball out of the pitch ends the action', () => {
    const f = PARAMS.field;
    const from = (player: { x: number; y: number }) =>
      createAction({ ...SETUP, player }, INITIAL_SKILLS);
    const LEFT: TickInput = { move: { x: -1, y: 0 } };

    it.each([
      ['right touchline', { x: f.halfWidth - 3, y: 15 }, RIGHT],
      ['left touchline', { x: -f.halfWidth + 3, y: 15 }, LEFT],
      ['goal line', { x: 8, y: f.goalLineY - 3 }, UP],
      ['own end', { x: 0, y: 3 }, DOWN],
    ] as const)('%s', (_name, player, input) => {
      let s = from(player);
      let prev = s;
      for (let i = 0; i < 300 && !s.outcome; i++) {
        prev = s;
        s = step(s, input);
      }
      expect(s.outcome).toEqual({ kind: 'lost', cause: 'carried_out' });
      // Finisce nel primo tick in cui la palla è oltre la linea: un tick prima era dentro.
      const inside = (p: { x: number; y: number }) =>
        Math.abs(p.x) <= f.halfWidth && p.y >= 0 && p.y <= f.goalLineY;
      expect(inside(prev.ball.pos)).toBe(true);
      expect(inside(s.ball.pos)).toBe(false);
    });

    /** Portiere senza portata: isola la geometria della linea. */
    const NO_KEEPER = withParams({ keeper: { ...PARAMS.keeper, reach: 0 } });

    it.each([
      ['in the middle', 1.2, 'goal_carried'],
      ['just inside the post', f.goalHalfWidth - 0.1, 'goal_carried'],
      ['just outside the post', f.goalHalfWidth + 0.1, 'carried_out'],
    ] as const)('carried over the goal line %s', (_name, x, cause) => {
      // Il portiere è spostato: non contende la palla al piede, ma qui non deve nemmeno entrarci.
      let s = from({ x, y: f.goalLineY - 3 });
      s = { ...s, keeper: { ...s.keeper, pos: { x: -f.goalHalfWidth, y: f.goalLineY } } };
      for (let i = 0; i < 300 && !s.outcome; i++) {
        s = step(s, UP, NO_KEEPER);
        // Sulla linea non è ancora gol: deve superarla.
        if (!s.outcome) expect(s.ball.pos.y).toBeLessThanOrEqual(f.goalLineY);
      }
      expect(s.outcome).toEqual(
        cause === 'goal_carried'
          ? { kind: 'goal', cause, scorer: 'player' }
          : { kind: 'lost', cause },
      );
      expect(s.ball.pos.y).toBeGreaterThan(f.goalLineY);
    });

    it('carried in diagonally: the crossing point decides, not where the ball ends', () => {
      // Tagli in diagonale vicino al palo: si cercano i casi in cui attraversamento e punto
      // finale stanno ai due lati del palo, nei due versi.
      const run = (x0: number, dx: number) => {
        let s = from({ x: x0, y: f.goalLineY - 2.5 });
        s = { ...s, keeper: { ...s.keeper, pos: { x: -f.goalHalfWidth, y: f.goalLineY } } };
        const diag: TickInput = { move: { x: dx * Math.SQRT1_2, y: Math.SQRT1_2 } };
        let prev = s;
        for (let i = 0; i < 300 && !s.outcome; i++) {
          prev = s;
          s = step(s, diag, NO_KEEPER);
        }
        const t = (f.goalLineY - prev.ball.pos.y) / (s.ball.pos.y - prev.ball.pos.y);
        const crossX = prev.ball.pos.x + (s.ball.pos.x - prev.ball.pos.x) * t;
        return { crossX, endX: s.ball.pos.x, outcome: s.outcome };
      };
      const seen = { inThenOut: 0, outThenIn: 0 };
      for (const dx of [1, -1]) {
        for (let x0 = -1; x0 <= 6; x0 += 0.005) {
          const r = run(x0, dx);
          const crossIn = Math.abs(r.crossX) < f.goalHalfWidth;
          const endIn = Math.abs(r.endX) < f.goalHalfWidth;
          if (crossIn === endIn) continue;
          if (crossIn) seen.inThenOut++;
          else seen.outThenIn++;
          expect(r.outcome).toEqual(
            crossIn
              ? { kind: 'goal', cause: 'goal_carried', scorer: 'player' }
              : { kind: 'lost', cause: 'carried_out' },
          );
        }
      }
      expect(seen.inThenOut).toBeGreaterThan(0);
      expect(seen.outThenIn).toBeGreaterThan(0);
    });

    describe('the keeper reaches a carried ball with his existing reach', () => {
      const keeperAt = (s: ActionState, x: number): ActionState => ({
        ...s,
        keeper: { ...s.keeper, pos: { x, y: f.goalLineY } },
      });
      const carry = (s: ActionState, input: TickInput) => {
        let prev = s;
        for (let i = 0; i < 300 && !s.outcome; i++) {
          prev = s;
          s = step(s, input);
        }
        return { prev, s };
      };

      it('walking the ball into him is a save, before the line', () => {
        const { s } = carry(keeperAt(from({ x: 0, y: f.goalLineY - 3 }), 0), UP);
        expect(s.outcome).toEqual({ kind: 'saved', cause: 'carried_saved' });
        expect(s.ball.pos.y).toBeLessThan(f.goalLineY);
        // La palla si ferma sul bordo della sua portata, non al piede del giocatore.
        const d = Math.hypot(s.ball.pos.x - s.keeper.pos.x, s.ball.pos.y - s.keeper.pos.y);
        expect(d).toBeCloseTo(PARAMS.keeper.reach, 6);
        expect(s.events.some((e) => e.type === 'save')).toBe(true);
      });

      it('the contact is on the ball, not on the body: facing away keeps it safe', () => {
        // Giocatore dentro la portata del portiere ma con la palla dalla parte opposta.
        let s = keeperAt(from({ x: 0, y: f.goalLineY - 3 }), 0);
        const off = ballOffset(s.skills, PARAMS);
        const body = { x: 0, y: f.goalLineY - PARAMS.keeper.reach + 0.1 };
        s = {
          ...s,
          player: { ...s.player, pos: body, facing: { x: 0, y: -1 }, vel: { x: 0, y: 0 } },
          ball: { ...s.ball, pos: { x: 0, y: body.y - off } },
        };
        expect(off).toBeGreaterThan(0.1);
        s = step(s, STILL);
        expect(s.outcome).toBeUndefined();
      });

      it('he tracks the ball along the line: straight at goal from the side is saved', () => {
        const { s } = carry(keeperAt(from({ x: 1.5, y: f.goalLineY - 6 }), 0), UP);
        expect(s.outcome).toEqual({ kind: 'saved', cause: 'carried_saved' });
      });

      it('far from him the ball still goes in', () => {
        const frozen = withParams({ keeper: { ...PARAMS.keeper, speed: 0 } });
        let s = keeperAt(from({ x: 1.8, y: f.goalLineY - 3 }), -1.8);
        for (let i = 0; i < 300 && !s.outcome; i++) s = step(s, UP, frozen);
        expect(s.outcome).toEqual({ kind: 'goal', cause: 'goal_carried', scorer: 'player' });
      });

      it('same tick: keeper circle and goal line, the earlier contact wins', () => {
        // La palla supera la linea in un solo tick, da 5 cm prima a 5 cm dopo, a lato del portiere.
        const frozen = withParams({ keeper: { ...PARAMS.keeper, speed: 0 } });
        const cross = (x: number, params = frozen) => {
          let s = keeperAt(from({ x: 0, y: 15 }), 0);
          const off = ballOffset(s.skills, PARAMS);
          s = {
            ...s,
            player: {
              ...s.player,
              pos: { x, y: f.goalLineY + 0.05 - off },
              facing: { x: 0, y: 1 },
              vel: { x: 0, y: 0 },
            },
            ball: { ...s.ball, pos: { x, y: f.goalLineY - 0.05 } },
          };
          return step(s, STILL, params).outcome;
        };
        const r = PARAMS.keeper.reach;
        // Entra nella portata 3 cm prima della linea: parata, anche se il piede finisce oltre.
        expect(cross(Math.sqrt(r * r - 0.03 * 0.03))).toEqual({
          kind: 'saved',
          cause: 'carried_saved',
        });
        // Appena fuori dalla portata: la linea viene prima, gol.
        expect(cross(r + 0.005)).toEqual({ kind: 'goal', cause: 'goal_carried', scorer: 'player' });
        // Il portiere fa il suo passo prima del contatto, come per i tiri: 5 cm in un tick bastano.
        expect(cross(r + 0.02, PARAMS)).toEqual({ kind: 'saved', cause: 'carried_saved' });
      });
    });

    it('a ball on the line is still in', () => {
      let s = from({ x: 0, y: 15 });
      s = { ...s, player: { ...s.player, pos: { x: f.halfWidth, y: 15 } } };
      s = step(s, STILL);
      expect(s.ball.pos.x).toBe(f.halfWidth);
      expect(s.outcome).toBeUndefined();
    });

    it('a kick released with the ball already over the line does not start', () => {
      let s = from({ x: f.halfWidth - 0.3, y: 15 });
      s = step(s, { ...STILL, shoot: { dir: { x: 1, y: 0 }, power: 1, curve: 0 } });
      for (let i = 0; i < 60 && !s.outcome; i++) s = step(s, STILL);
      expect(s.outcome).toEqual({ kind: 'lost', cause: 'carried_out' });
      expect(s.ball.shot).toBeUndefined();
    });

    it('without the ball the player may step over the line', () => {
      let s = from({ x: f.halfWidth - 1, y: 15 });
      s = { ...s, ball: { ...s.ball, owner: 'mate' } };
      const frozen = { ...PARAMS, pass: { ...PARAMS.pass, mateHoldTicks: 10_000 } };
      s = { ...s, mate: { ...s.mate, holdTicks: 10_000 } };
      for (let i = 0; i < 60; i++) s = step(s, RIGHT, frozen);
      expect(s.player.pos.x).toBeGreaterThan(f.halfWidth);
      expect(s.outcome).toBeUndefined();
    });
  });
});
