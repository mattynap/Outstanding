import { describe, expect, it } from 'vitest';
import { ballOffset, createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { PARAMS, withParams, type Params } from '../src/sim/params';
import { firstBallContact, kickWindupTicks, shotDirection } from '../src/sim/shot';
import type { ActionState, Skills, Vec } from '../src/sim/types';
import { add, norm, scale, sub } from '../src/sim/vec';

const STILL = { move: { x: 0, y: 0 } };

/** Tira dalla posizione della palla verso target e lascia correre fino all'esito. */
function shootAt(
  target: Vec,
  opts: {
    skills?: Partial<Skills>;
    power?: number;
    defenders?: Vec[];
    params?: Params;
    stopAt?: (s: ActionState) => boolean;
  } = {},
): ActionState {
  const params = opts.params ?? PARAMS;
  const skills = { ...INITIAL_SKILLS, ...opts.skills };
  let s = createAction(
    { player: { x: 0, y: 18 }, mate: { x: -8, y: 14 }, defenders: opts.defenders ?? [] },
    skills,
    params,
  );
  // Corpo già rivolto al bersaglio: durante la preparazione la palla non cambia posto.
  const dir = norm(sub(target, s.player.pos));
  s.player.facing = dir;
  s.ball.pos = add(s.player.pos, scale(dir, ballOffset(skills, params)));
  s = step(s, { move: { x: 0, y: 0 }, shoot: { dir, power: opts.power ?? 1, curve: 0 } }, params);
  for (let i = 0; i < 300 && !s.outcome && !opts.stopAt?.(s); i++) s = step(s, STILL, params);
  return s;
}

describe('shot', () => {
  it('clean shot is always a goal', () => {
    for (const shooting of [0, 100]) {
      const s = shootAt({ x: 2.2, y: 30 }, { skills: { shooting } });
      expect(s.outcome).toEqual({
        kind: 'goal',
        cause: 'goal',
        scorer: 'player',
        shotBy: 'player',
      });
    }
  });

  it('outside the post stays out at any skill', () => {
    const s = shootAt({ x: 3.0, y: 30 }, { skills: { shooting: 100 } });
    expect(s.outcome).toEqual({ kind: 'wide', cause: 'shot_wide_right', shotBy: 'player' });
  });

  it('post is a post: the ball bounces and the action goes on', () => {
    const hitPost = (s: ActionState) => s.events.some((e) => e.type === 'post');
    const long = withParams({ dt: 1 / 10 });
    // 2.42: palla che entra appena nel raggio del palo dal lato interno, palo e non gol diretto.
    for (const [x, params] of [
      [2.5, PARAMS],
      [2.5, long],
      [2.42, long],
    ] as const) {
      const s = shootAt({ x, y: 30 }, { params, stopAt: hitPost });
      expect(hitPost(s)).toBe(true);
      expect(s.outcome).toBeUndefined();
    }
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
      shotBy: 'player',
    });
    expect(shootAt({ x: 0, y: 30 }, { power: 0 }).outcome).toEqual({
      kind: 'saved',
      cause: 'shot_too_weak',
      shotBy: 'player',
    });
  });

  it('defender on the line blocks', () => {
    const s = shootAt({ x: 0, y: 30 }, { defenders: [{ x: 0, y: 22 }] });
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'shot_blocked', shotBy: 'player' });
  });

  it('fast ball cannot tunnel', () => {
    // A 1/10 s per passo la palla fa 2,6 m: posizioni 19,08 → 21,68 → 24,28.
    const s = shootAt(
      { x: 0, y: 30 },
      { defenders: [{ x: 0.2, y: 23.0 }], params: withParams({ dt: 1 / 10 }) },
    );
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'shot_blocked', shotBy: 'player' });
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

  it('ball leaving through a corner stops at the first edge it crosses', () => {
    const s = createAction(
      { player: { x: 0, y: 18 }, mate: { x: -8, y: 14 }, defenders: [] },
      INITIAL_SKILLS,
    );
    // Il segmento supera prima y = 0 (t = 1/6) e poi il bordo laterale (t = 1/2).
    const c = firstBallContact(s, { x: 19.9, y: 0.05 }, { x: 20.1, y: -0.25 }, PARAMS);
    expect(c?.kind).toBe('side');
    expect(c?.t).toBeCloseTo(1 / 6, 9);
  });

  it('a shot leaving from the goal line next to the post crosses the line at once', () => {
    const s = createAction(
      { player: { x: 0, y: 18 }, mate: { x: -8, y: 14 }, defenders: [] },
      INITIAL_SKILLS,
    );
    const from = { x: PARAMS.field.goalHalfWidth - 0.1, y: PARAMS.field.goalLineY };
    const c = firstBallContact(s, from, add(from, { x: -0.3, y: 0.3 }), PARAMS);
    expect(c).toEqual({ kind: 'line', t: 0 });
  });

  describe('keeper and post: the first contact along the path decides', () => {
    const f = PARAMS.field;
    const base = () =>
      createAction(
        { player: { x: 0, y: 18 }, mate: { x: -8, y: 14 }, defenders: [] },
        INITIAL_SKILLS,
      );
    const keeperAt = (x: number): ActionState => {
      const s = base();
      return { ...s, keeper: { ...s.keeper, pos: { x, y: f.goalLineY } } };
    };
    const from = { x: 0, y: 20 };
    /** Punto oltre la linea, sulla retta da `from` verso (x, linea di porta). */
    const beyond = (x: number) => add(from, scale(sub({ x, y: f.goalLineY }, from), 1.2));

    it('a keeper standing on the post reaches the ball before the post does', () => {
      const c = firstBallContact(keeperAt(f.goalHalfWidth), from, beyond(f.goalHalfWidth), PARAMS);
      expect(c?.kind).toBe('keeper');
    });

    it('the same shot with the keeper away is a post', () => {
      const c = firstBallContact(keeperAt(-f.goalHalfWidth), from, beyond(f.goalHalfWidth), PARAMS);
      expect(c?.kind).toBe('post');
    });

    it('a shot going wide inside his reach is a save, outside his reach it is wide', () => {
      const wideX = f.goalHalfWidth + PARAMS.keeper.reach * 0.6;
      expect(firstBallContact(keeperAt(f.goalHalfWidth), from, beyond(wideX), PARAMS)?.kind).toBe(
        'keeper',
      );
      expect(firstBallContact(keeperAt(0), from, beyond(wideX), PARAMS)?.kind).toBe('line');
    });

    it('the keeper never leaves the posts and needs his reaction time', () => {
      let s = step(base(), {
        ...STILL,
        shoot: { dir: norm(sub({ x: 6, y: f.goalLineY }, { x: 0, y: 18 })), power: 1, curve: 0 },
      });
      while (!s.ball.shot) s = step(s, STILL);
      const x0 = s.keeper.pos.x;
      // Il tick del calcio è il primo della reazione.
      for (let i = 1; i < PARAMS.keeper.reactionTicks; i++) {
        s = step(s, STILL);
        expect(s.keeper.pos.x).toBe(x0);
      }
      expect(step(s, STILL).keeper.pos.x).not.toBe(x0);
      for (let i = 0; i < 200 && !s.outcome; i++) {
        s = step(s, STILL);
        expect(Math.abs(s.keeper.pos.x)).toBeLessThanOrEqual(f.goalHalfWidth);
        expect(s.keeper.pos.y).toBe(f.goalLineY);
      }
      expect(s.outcome?.kind).toBe('wide');
    });

    it('the same shot gives the same outcome and the same final state', () => {
      const run = () => shootAt({ x: 2.3, y: 30 }, { defenders: [{ x: -6, y: 22 }] });
      expect(run()).toEqual(run());
    });
  });

  describe('where the ball goes out', () => {
    it('a shot kicked away from the goal is not blamed on the aim', () => {
      const s = shootAt({ x: 1, y: 0 });
      expect(s.outcome).toEqual({ kind: 'wide', cause: 'shot_backward', shotBy: 'player' });
    });

    it('a backward shot that leaves by the touchline is still a backward shot', () => {
      const s = shootAt({ x: 20, y: 10 });
      expect(s.outcome).toEqual({ kind: 'wide', cause: 'shot_backward', shotBy: 'player' });
    });

    it('a forward shot that leaves by the touchline is wide on that side', () => {
      const s = shootAt({ x: -20, y: 26 });
      expect(s.outcome).toEqual({ kind: 'wide', cause: 'shot_wide_left', shotBy: 'player' });
    });
  });

  describe('windup and recovery', () => {
    const UP = { move: { x: 0, y: 1 } };
    const AIM = { dir: { x: 0, y: 1 }, power: 1, curve: 0 };
    const start = (skills: Partial<Skills> = {}) =>
      createAction(
        { player: { x: 6, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] },
        { ...INITIAL_SKILLS, ...skills },
      );
    const speed = (s: ActionState) => Math.hypot(s.player.vel.x, s.player.vel.y);
    const has = (s: ActionState, type: string) => s.events.some((e) => e.type === type);

    it('the ball leaves the foot exactly at the end of the windup', () => {
      const w = kickWindupTicks(INITIAL_SKILLS.shooting);
      expect(w).toBeGreaterThan(0);
      let s = step(start(), { ...STILL, shoot: AIM });
      expect(has(s, 'windup')).toBe(true);
      expect(s.player.kick).toMatchObject({ phase: 'windup', ticksLeft: w, total: w });
      for (let i = 1; i < w; i++) {
        s = step(s, STILL);
        expect(s.ball.owner).toBe('player');
        expect(has(s, 'shot')).toBe(false);
      }
      s = step(s, STILL);
      expect(has(s, 'shot')).toBe(true);
      expect(s.ball.owner).toBe('none');
      expect(s.player.kick).toMatchObject({
        phase: 'recover',
        ticksLeft: PARAMS.shot.recoverTicks,
      });
    });

    it('more shooting skill means a shorter windup', () => {
      expect(kickWindupTicks(100)).toBeLessThan(kickWindupTicks(0));
      expect(kickWindupTicks(0)).toBe(PARAMS.shot.windupTicksAt0);
      expect(kickWindupTicks(100)).toBe(PARAMS.shot.windupTicksAt100);
    });

    it('the joystick is ignored until the recovery ends, then the body moves again', () => {
      let s = start();
      for (let i = 0; i < 60; i++) s = step(s, UP);
      const top = speed(s);
      s = step(s, { ...UP, shoot: AIM });
      const locked = kickWindupTicks(INITIAL_SKILLS.shooting) + PARAMS.shot.recoverTicks;
      let prev = speed(s);
      expect(prev).toBeLessThan(top);
      for (let i = 0; i < locked; i++) {
        s = step(s, UP);
        expect(speed(s)).toBeLessThanOrEqual(prev);
        prev = speed(s);
      }
      expect(s.player.kick).toBeUndefined();
      s = step(s, UP);
      expect(speed(s)).toBeGreaterThan(prev);
    });

    it('a second swipe during the windup does not change the shot', () => {
      const other = { dir: { x: 1, y: 0 }, power: 0, curve: 0 };
      let a = step(start(), { ...STILL, shoot: AIM });
      let b = a;
      a = step(a, STILL);
      b = step(b, { ...STILL, shoot: other });
      for (let i = 0; i < 40; i++) {
        a = step(a, STILL);
        b = step(b, STILL);
      }
      expect(b).toEqual(a);
    });

    it('the body turns toward the shot during the windup', () => {
      const side = { dir: { x: 1, y: 0 }, power: 1, curve: 0 };
      let s = step(start(), { ...STILL, shoot: side });
      const before = s.player.facing.x;
      s = step(s, STILL);
      s = step(s, STILL);
      expect(s.player.facing.x).toBeGreaterThan(before);
      expect(Math.hypot(s.player.facing.x, s.player.facing.y)).toBeCloseTo(1, 9);
    });

    it('keeps its own copy of the swipe', () => {
      const shoot = { dir: { x: 0, y: -1 }, power: 1, curve: 0 };
      const s = step(start(), { ...STILL, shoot });
      shoot.dir.x = 1;
      expect(s.player.kick).toMatchObject({ kind: 'shot', shot: { dir: { x: 0, y: -1 } } });
    });

    it('the ball leaves from where the foot is on the release tick', () => {
      let s = start();
      for (let i = 0; i < 30; i++) s = step(s, { ...STILL, move: { x: 1, y: 0 } });
      s = step(s, { ...STILL, shoot: AIM });
      while (!s.events.some((e) => e.type === 'shot')) s = step(s, STILL);
      const foot = add(s.player.pos, scale(s.player.facing, ballOffset(INITIAL_SKILLS, PARAMS)));
      const back = sub(s.ball.pos, scale(s.ball.vel, PARAMS.dt));
      expect(back.x).toBeCloseTo(foot.x, 9);
      expect(back.y).toBeCloseTo(foot.y, 9);
    });

    it('losing the ball during the windup cancels the shot', () => {
      let s = step(start(), { ...STILL, shoot: AIM });
      s = { ...s, ball: { ...s.ball, owner: 'mate' } };
      for (let i = 0; i < 40; i++) {
        s = step(s, STILL);
        expect(s.events.some((e) => e.type === 'shot')).toBe(false);
      }
      expect(s.player.kick).toBeUndefined();
      expect(s.ball.shot).toBeUndefined();
    });

    it('with no windup and no recovery the ball leaves on the same tick', () => {
      const p = withParams({
        shot: { ...PARAMS.shot, windupTicksAt0: 0, windupTicksAt100: 0, recoverTicks: 0 },
      });
      const s = step(
        createAction(
          { player: { x: 0, y: 10 }, mate: { x: -8, y: 14 }, defenders: [] },
          INITIAL_SKILLS,
          p,
        ),
        { ...STILL, shoot: AIM },
        p,
      );
      expect(s.ball.owner).toBe('none');
      // Il gesto resta per il solo tick del contatto, poi i comandi tornano liberi.
      expect(s.player.kick).toMatchObject({ phase: 'recover', ticksLeft: 0 });
      const next = step(s, { ...STILL, move: { x: 1, y: 0 } }, p);
      expect(next.player.kick).toBeUndefined();
      expect(next.player.vel.x).toBeGreaterThan(0);
    });
  });
});
