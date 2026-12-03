import { describe, expect, it } from 'vitest';
import { createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { PARAMS } from '../src/sim/params';
import type { ActionSetup, ActionState, Vec } from '../src/sim/types';
import { dot, len, norm, scale, sub } from '../src/sim/vec';

const STILL = { move: { x: 0, y: 0 } };
const f = PARAMS.field;
const k = PARAMS.keeper;
const FAR: ActionSetup = { player: { x: -15, y: 5 }, mate: { x: -15, y: 2 }, defenders: [] };
const KEEPER: Vec = { x: 0, y: f.goalLineY };
const STRONG = k.holdSpeed + 8;

/** Tiro dritto verso la porta che passa a `offset` metri dal centro del portiere, fermo. */
function shotPast(offset: number, speed: number): ActionState {
  const s = createAction(FAR, INITIAL_SKILLS);
  return {
    ...s,
    keeper: { ...s.keeper, pos: KEEPER, vel: { x: 0, y: 0 }, reactTicks: 1000 },
    ball: {
      pos: { x: offset, y: f.goalLineY - 3 },
      vel: { x: 0, y: speed },
      owner: 'none',
      lastBy: 'player',
      shot: { speed },
    },
  };
}

function looseFromKeeper(pos: Vec, vel: Vec): ActionState {
  const s = createAction(FAR, INITIAL_SKILLS);
  return {
    ...s,
    keeper: { ...s.keeper, pos: { x: -f.goalHalfWidth, y: f.goalLineY } },
    ball: { pos, vel, owner: 'none', lastBy: 'player', loose: { from: 'keeper' } },
  };
}

function run(s: ActionState, ticks: number, stop?: (s: ActionState) => boolean): ActionState {
  for (let i = 0; i < ticks && !s.outcome && !stop?.(s); i++) s = step(s, STILL);
  return s;
}

const parried = (s: ActionState) => s.events.some((e) => e.type === 'parry');

describe('keeper: hold or parry', () => {
  it('holds a strong shot that comes straight at him', () => {
    const s = run(shotPast(k.holdRadius * 0.5, STRONG), 60, parried);
    expect(s.outcome).toEqual({ kind: 'saved', cause: 'shot_saved' });
    expect(s.events).toContainEqual({ type: 'save' });
  });

  it('holds a slow shot even at the edge of his reach', () => {
    const s = run(shotPast(k.reach * 0.9, k.holdSpeed - 1), 60, parried);
    expect(s.outcome).toEqual({ kind: 'saved', cause: 'shot_saved' });
  });

  it('holds exactly at the hold radius and at the hold speed', () => {
    expect(run(shotPast(k.holdRadius, STRONG), 60, parried).outcome?.kind).toBe('saved');
    expect(run(shotPast(k.reach * 0.9, k.holdSpeed), 60, parried).outcome?.kind).toBe('saved');
  });

  it('parries a strong shot that takes him off-centre: the ball stays in play', () => {
    const s = run(shotPast(k.reach * 0.7, STRONG), 60, parried);
    expect(s.outcome).toBeUndefined();
    expect(s.ball.shot).toBeUndefined();
    expect(s.ball.loose).toEqual({ from: 'keeper' });
    expect(len(sub(s.ball.pos, KEEPER))).toBeCloseTo(k.reach, 6);
  });

  it('the parry damps only the part of the speed that goes into him', () => {
    const s = run(shotPast(k.reach * 0.7, STRONG), 60, parried);
    const n = norm(sub(s.ball.pos, KEEPER));
    const v = { x: 0, y: STRONG };
    const expected = sub(v, scale(n, (1 + k.parryRestitution) * dot(v, n)));
    expect(s.ball.vel.x).toBeCloseTo(expected.x, 6);
    expect(s.ball.vel.y).toBeCloseTo(expected.y, 6);
  });

  it('a ball barely touched keeps more speed than one parried almost head-on', () => {
    const grazed = run(shotPast(k.reach * 0.98, STRONG), 60, parried);
    const frontal = run(shotPast(k.holdRadius + 0.02, STRONG), 60, parried);
    expect(len(grazed.ball.vel)).toBeGreaterThan(STRONG * 0.9);
    expect(len(grazed.ball.vel)).toBeGreaterThan(len(frontal.ball.vel));
  });

  it('the parry event carries the impact speed, even when shot and parry share a tick', () => {
    const s = shotPast(k.holdRadius + 0.1, STRONG);
    // Palla già sul bordo del suo raggio: il contatto arriva nel primo passo.
    const close = { ...s, ball: { ...s.ball, pos: { x: s.ball.pos.x, y: f.goalLineY - k.reach } } };
    const after = step(close, STILL);
    expect(after.events).toContainEqual({ type: 'parry', speed: STRONG });
  });

  it('same impact, same parry', () => {
    const a = run(shotPast(k.reach * 0.7, STRONG), 60, parried);
    const b = run(shotPast(k.reach * 0.7, STRONG), 60, parried);
    expect(a.ball).toEqual(b.ball);
  });

  it('a parry closer to the centre sends the ball sideways and back, a wider one lets it run on', () => {
    const near = run(shotPast(k.holdRadius + 0.05, STRONG), 60, parried);
    const wide = run(shotPast(k.reach * 0.95, STRONG), 60, parried);
    // Sempre via dal portiere, dalla parte in cui la palla lo ha passato.
    expect(near.ball.vel.x).toBeGreaterThan(Math.abs(near.ball.vel.y));
    expect(near.ball.vel.y).toBeLessThan(0);
    expect(wide.ball.vel.y).toBeGreaterThan(Math.abs(wide.ball.vel.x));
    expect(wide.ball.vel.x).toBeGreaterThan(0);
  });

  it('a keeper on the move parries away from his own hands: the ball leaves him', () => {
    const base = createAction(FAR, INITIAL_SKILLS);
    const from = { x: -2, y: f.goalLineY - 7 };
    const vel = scale(norm(sub({ x: -0.7, y: f.goalLineY }, from)), 25);
    const start: ActionState = {
      ...base,
      keeper: { ...base.keeper, pos: { x: -f.goalHalfWidth, y: f.goalLineY }, reactTicks: 0 },
      ball: { pos: from, vel, owner: 'none', lastBy: 'player', shot: { speed: len(vel) } },
    };
    const s = run(start, 60, parried);
    expect(parried(s)).toBe(true);
    expect(s.keeper.vel.x).toBeGreaterThan(0);
    const away = dot(sub(s.ball.vel, s.keeper.vel), sub(s.ball.pos, s.keeper.pos));
    expect(away).toBeGreaterThan(0);
    expect(step(s, STILL).outcome?.cause).not.toBe('rebound_saved');
  });

  it('does not grab back the ball he has just pushed away', () => {
    const hit = run(shotPast(k.reach * 0.7, STRONG), 60, parried);
    const next = step(hit, STILL);
    expect(next.outcome).toBeUndefined();
    expect(next.ball.loose).toEqual({ from: 'keeper' });
    expect(len(sub(next.ball.pos, next.keeper.pos))).toBeGreaterThan(k.reach);
  });
});

describe('loose ball after a parry', () => {
  it('a touch that is not enough: it rolls into the goal', () => {
    const s = run(looseFromKeeper({ x: 1, y: f.goalLineY - 0.2 }, { x: 0, y: 6 }), 30);
    expect(s.outcome).toEqual({ kind: 'goal', cause: 'goal_parried', scorer: 'player' });
  });

  it('pushed behind the line outside the posts: saved', () => {
    const s = run(
      looseFromKeeper({ x: f.goalHalfWidth + 1, y: f.goalLineY - 0.2 }, { x: 2, y: 6 }),
      30,
    );
    expect(s.outcome).toEqual({ kind: 'saved', cause: 'parried_out' });
  });

  it('a ball lying still within reach of a still keeper is his', () => {
    const s = createAction(FAR, INITIAL_SKILLS);
    const start: ActionState = {
      ...s,
      keeper: { ...s.keeper, pos: KEEPER, vel: { x: 0, y: 0 } },
      ball: {
        pos: { x: 0, y: f.goalLineY - k.reach * 0.5 },
        vel: { x: 0, y: 0 },
        owner: 'none',
        lastBy: 'player',
        loose: { from: 'keeper' },
      },
    };
    expect(run(start, 5).outcome).toEqual({ kind: 'saved', cause: 'rebound_saved' });
  });

  it('parried onto the post and in: the last touch names the goal', () => {
    // Dall'interno verso il palo destro, di striscio: rimbalza verso la rete.
    const post = { x: f.goalHalfWidth, y: f.goalLineY };
    const from = { x: post.x - 1.5, y: post.y - 0.6 };
    const aim = { x: post.x - f.postRadius * 0.8, y: post.y };
    const hit = run(looseFromKeeper(from, scale(norm(sub(aim, from)), 12)), 30, (s) =>
      s.events.some((e) => e.type === 'post'),
    );
    expect(hit.ball.loose).toEqual({ from: 'post' });
    expect(run(hit, 60).outcome).toEqual({ kind: 'goal', cause: 'goal_post', scorer: 'player' });
  });

  it('the keeper can smother a ball that dies next to him', () => {
    const s = createAction(FAR, INITIAL_SKILLS);
    const start: ActionState = {
      ...s,
      keeper: { ...s.keeper, pos: KEEPER },
      ball: {
        pos: { x: k.reach + 0.3, y: f.goalLineY - 0.1 },
        vel: { x: 0.5, y: 0 },
        owner: 'none',
        lastBy: 'player',
        loose: { from: 'keeper' },
      },
    };
    expect(run(start, 120).outcome).toEqual({ kind: 'saved', cause: 'rebound_saved' });
  });
});
