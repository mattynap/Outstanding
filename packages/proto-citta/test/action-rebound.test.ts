import { describe, expect, it } from 'vitest';
import { ballOffset, createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { PARAMS } from '../src/sim/params';
import { receiveRadius } from '../src/sim/pass';
import type { ActionSetup, ActionState, Vec } from '../src/sim/types';
import { add, len, norm, scale, sub } from '../src/sim/vec';

const STILL = { move: { x: 0, y: 0 } };
const f = PARAMS.field;
const FAR: ActionSetup = { player: { x: -15, y: 5 }, mate: { x: -15, y: 2 }, defenders: [] };

/** Palla libera in `pos` con velocità `vel`; giocatore e compagno lontani se non indicati. */
function looseBall(pos: Vec, vel: Vec, over: Partial<ActionSetup> = {}): ActionState {
  const s = createAction({ ...FAR, ...over }, INITIAL_SKILLS);
  return { ...s, ball: { pos, vel, owner: 'none', lastBy: 'player', loose: { from: 'post' } } };
}

function run(s: ActionState, ticks: number, stop?: (s: ActionState) => boolean): ActionState {
  for (let i = 0; i < ticks && !s.outcome && !stop?.(s); i++) s = step(s, STILL);
  return s;
}

const hitPost = (s: ActionState) => s.events.some((e) => e.type === 'post');

describe('post rebound', () => {
  /** Tiro a tutta potenza da (0, 18) sul centro del palo destro, fermo al tick dell'urto. */
  function shootAtPostCentre(): { s: ActionState; dir: Vec } {
    let s = createAction({ ...FAR, player: { x: 0, y: 18 } }, INITIAL_SKILLS);
    const dir = norm(sub({ x: f.goalHalfWidth, y: f.goalLineY }, s.player.pos));
    s.player.facing = dir;
    s.ball.pos = add(s.player.pos, scale(dir, ballOffset(INITIAL_SKILLS, PARAMS)));
    s = step(s, { move: { x: 0, y: 0 }, shoot: { dir, power: 1, curve: 0 } });
    return { s: run(s, 300, hitPost), dir };
  }

  it('a dead-centre hit sends the ball straight back, slower, and the action goes on', () => {
    const { s, dir } = shootAtPostCentre();
    expect(hitPost(s)).toBe(true);
    expect(s.outcome).toBeUndefined();
    expect(s.ball.shot).toBeUndefined();
    expect(s.ball.loose).toEqual({ from: 'post' });
    expect(s.ball.owner).toBe('none');
    const speed = PARAMS.shot.maxSpeed * PARAMS.rebound.postRestitution;
    expect(s.ball.vel.x).toBeCloseTo(-dir.x * speed, 6);
    expect(s.ball.vel.y).toBeCloseTo(-dir.y * speed, 6);
  });

  it('same impact, same rebound', () => {
    expect(shootAtPostCentre().s).toEqual(shootAtPostCentre().s);
  });

  it('a glancing hit at 45° turns the ball by a right angle', () => {
    const x = f.goalHalfWidth - f.postRadius * Math.SQRT1_2;
    let s = looseBall({ x, y: 29.5 }, { x: 0, y: 10 });
    s = {
      ...s,
      ball: {
        pos: s.ball.pos,
        vel: s.ball.vel,
        owner: 'none',
        lastBy: 'player',
        shot: { speed: 10 },
      },
    };
    s = run(s, 30, hitPost);
    expect(hitPost(s)).toBe(true);
    expect(s.ball.vel.x).toBeCloseTo(-10 * PARAMS.rebound.postRestitution, 6);
    expect(s.ball.vel.y).toBeCloseTo(0, 6);
  });
});

describe('loose ball after a rebound', () => {
  it('slows down by the rebound deceleration and stops', () => {
    let s = step(looseBall({ x: 0, y: 15 }, { x: 0, y: -8 }), STILL);
    expect(len(s.ball.vel)).toBeCloseTo(8 - PARAMS.rebound.decel * PARAMS.dt, 9);
    s = run(s, 60);
    expect(len(s.ball.vel)).toBe(0);
    const stopped = s.ball.pos;
    s = run(s, 10);
    expect(s.ball.pos).toEqual(stopped);
    expect(s.outcome).toBeUndefined();
    // Si ferma dopo v²/2a metri, non prima e non oltre.
    expect(15 - stopped.y).toBeCloseTo(64 / (2 * PARAMS.rebound.decel), 9);
  });

  const keeperAway = (s: ActionState): ActionState => ({
    ...s,
    keeper: { ...s.keeper, pos: { x: -f.goalHalfWidth, y: f.goalLineY } },
  });

  it('crossing the line between the posts is a goal off the post', () => {
    const s = run(keeperAway(looseBall({ x: 2.2, y: 29.9 }, { x: -1, y: 3 })), 30);
    expect(s.outcome).toEqual({ kind: 'goal', cause: 'goal_post', scorer: 'player' });
  });

  it('a ball resting on the goal line still goes in when it moves past it', () => {
    const s = run(keeperAway(looseBall({ x: 2.3, y: f.goalLineY }, { x: -1, y: 3 })), 30);
    expect(s.outcome).toEqual({ kind: 'goal', cause: 'goal_post', scorer: 'player' });
  });

  it('a slow ball whose stopping distance reaches past the line still goes in', () => {
    // Spazio d'arresto 0,2² / (2·16) = 1,25 mm, la linea è a 1 mm.
    const s = run(keeperAway(looseBall({ x: 2, y: f.goalLineY - 0.001 }, { x: 0, y: 0.2 })), 5);
    expect(s.outcome).toEqual({ kind: 'goal', cause: 'goal_post', scorer: 'player' });
  });

  it('crossing the line outside the posts is a post and out', () => {
    const s = run(looseBall({ x: 2.7, y: 29.9 }, { x: 1, y: 3 }), 30);
    expect(s.outcome).toEqual({ kind: 'wide', cause: 'shot_post' });
  });

  it('rolling over a side line is out', () => {
    const s = run(looseBall({ x: 19.5, y: 15 }, { x: 12, y: 0 }), 60);
    expect(s.outcome).toEqual({ kind: 'wide', cause: 'shot_post' });
    expect(s.ball.pos.x).toBeCloseTo(f.halfWidth, 9);
  });

  it('the keeper collects a rebound within his reach', () => {
    const s = run(looseBall({ x: 0.5, y: 28 }, { x: 0, y: 10 }), 60);
    expect(s.outcome).toEqual({ kind: 'saved', cause: 'rebound_saved' });
    expect(s.events).toContainEqual({ type: 'save' });
  });

  it('a defender goes straight for the loose ball and wins it', () => {
    const s = run(looseBall({ x: 0, y: 15 }, { x: 0, y: 0 }, { defenders: [{ x: 0, y: 17 }] }), 20);
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'loose_ball_lost' });
  });

  it('the player who gets there first takes the ball back and can shoot again', () => {
    let s = looseBall({ x: 0, y: 15 }, { x: 0, y: 0 }, { player: { x: 0, y: 12 } });
    const forward = { move: { x: 0, y: 1 } };
    for (let i = 0; i < 60 && s.ball.owner !== 'player'; i++) s = step(s, forward);
    expect(s.ball.owner).toBe('player');
    expect(s.ball.loose).toBeUndefined();
    expect(s.events).toContainEqual({ type: 'received', by: 'player' });
    s = step(s, { ...forward, shoot: { dir: { x: 0, y: 1 }, power: 1, curve: 0 } });
    expect(s.player.kick?.kind).toBe('shot');
  });

  describe('two players reach it in the same tick: the first touch along the movement wins', () => {
    const r = receiveRadius(INITIAL_SKILLS.passing);
    const block = PARAMS.defender.blockRadius;
    const playerStep = PARAMS.player.speed * PARAMS.dt;
    const defenderStep = PARAMS.defender.speed * PARAMS.dt;
    /** Ognuno parte a `gap` metri dal proprio raggio di contatto e ci entra durante il tick. */
    const race = (playerGap: number, defenderGap: number): ActionState => {
      const s = looseBall(
        { x: 0, y: 15 },
        { x: 0, y: 0 },
        {
          player: { x: 0, y: 15 - r - playerGap },
          defenders: [{ x: 0, y: 15 + block + defenderGap }],
        },
      );
      s.player.vel = { x: 0, y: PARAMS.player.speed };
      return step(s, { move: { x: 0, y: 1 } });
    };

    it('the player who enters earlier in the tick takes it, whatever the order in the code', () => {
      const s = race(playerStep * 0.2, defenderStep * 0.9);
      expect(s.outcome).toBeUndefined();
      expect(s.ball.owner).toBe('player');
    });

    it('the defender who enters earlier in the tick takes it', () => {
      const s = race(playerStep * 0.9, defenderStep * 0.2);
      expect(s.outcome).toEqual({ kind: 'lost', cause: 'loose_ball_lost' });
    });

    it('a rolling ball goes to the player running onto it before it reaches a still defender', () => {
      const speed = 6;
      const travel = (speed - (PARAMS.rebound.decel * PARAMS.dt) / 2) * PARAMS.dt;
      const s = looseBall(
        { x: 0, y: 15 },
        { x: speed, y: 0 },
        {
          player: { x: 0, y: 15 - r - playerStep * 0.2 },
          defenders: [{ x: block + travel * 0.9, y: 15 }],
        },
      );
      s.player.vel = { x: 0, y: PARAMS.player.speed };
      const after = step(s, { move: { x: 0, y: 1 } });
      expect(after.outcome).toBeUndefined();
      expect(after.ball.owner).toBe('player');
    });

    it('the mate already on the ball keeps it from the player arriving in the same tick', () => {
      const s = looseBall(
        { x: 0, y: 15 },
        { x: 0, y: 0 },
        { player: { x: 0, y: 15 - r - playerStep * 0.2 }, mate: { x: r * 0.9, y: 15 } },
      );
      s.player.vel = { x: 0, y: PARAMS.player.speed };
      expect(step(s, { move: { x: 0, y: 1 } }).ball.owner).toBe('mate');
    });

    it('at exactly the same instant the defending side wins', () => {
      const s = race(playerStep * 0.5, defenderStep * 0.5);
      expect(s.outcome).toEqual({ kind: 'lost', cause: 'loose_ball_lost' });
    });
  });

  it('the mate can collect it too', () => {
    const s = run(
      looseBall({ x: 0, y: 15 }, { x: 0, y: 0 }, { mate: { x: 0.3, y: 15 } }),
      2,
      (x) => x.ball.owner === 'mate',
    );
    expect(s.ball.owner).toBe('mate');
    expect(s.ball.loose).toBeUndefined();
  });

  it('a second post sends it back again', () => {
    const s = run(looseBall({ x: f.goalHalfWidth, y: 29 }, { x: 0, y: 12 }), 30, hitPost);
    expect(hitPost(s)).toBe(true);
    expect(s.ball.vel.y).toBeLessThan(0);
    expect(s.outcome).toBeUndefined();
  });
});
