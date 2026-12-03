import { describe, expect, it } from 'vitest';
import { ballOffset, createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { PARAMS, withParams, type Params } from '../src/sim/params';
import { receiveRadius } from '../src/sim/pass';
import type { ActionState, TickInput, Vec } from '../src/sim/types';
import { dist, dot, len, norm, sub } from '../src/sim/vec';

const STILL: TickInput = { move: { x: 0, y: 0 } };
const FROZEN = withParams({ defender: { ...PARAMS.defender, speed: 0 } });
const D = PARAMS.defender;
const OFFSET = ballOffset(INITIAL_SKILLS, PARAMS);

/** Giocatore fermo che guarda la porta e un difensore a un passo dal completare il contrasto. */
function aboutToTackle(player: Vec, defender: Vec, params: Params = FROZEN): ActionState {
  const s = createAction(
    { player, mate: { x: -12, y: 5 }, defenders: [defender] },
    INITIAL_SKILLS,
    params,
  );
  return {
    ...s,
    // Già oltre la pressione: sta andando sulla palla.
    defenders: s.defenders.map((d) => ({
      ...d,
      pressTicks: D.closeInAfterTicks + 1,
      tackleTicks: D.tackleDelayTicks - 1,
    })),
  };
}

const tackle = (s: ActionState) =>
  s.events.find((e) => e.type === 'tackle') as { speed?: number } | undefined;

/** Avanza finché qualcuno prende la palla o l'azione finisce. */
function untilTaken(
  s: ActionState,
  input: (s: ActionState) => TickInput,
  params: Params,
): ActionState {
  for (let i = 0; i < 300 && !s.outcome && s.ball.owner === 'none'; i++)
    s = step(s, input(s), params);
  return s;
}

const chase = (s: ActionState): TickInput => {
  const to = sub(s.ball.pos, s.player.pos);
  return { move: len(to) > 0.05 ? norm(to) : { x: 0, y: 0 } };
};

describe('contrasto sul giocatore: la palla resta in gioco', () => {
  const PLAYER = { x: 0, y: 15 };
  const side = { x: 0.6, y: PLAYER.y + OFFSET };

  it('the ball is knocked away and the action goes on', () => {
    const s = step(aboutToTackle(PLAYER, side), STILL, FROZEN);
    expect(tackle(s)).toBeDefined();
    expect(s.outcome).toBeUndefined();
    expect(s.ball.owner).toBe('none');
    expect(s.ball.loose?.from).toBe('tackle');
    expect(s.defenders[0]!.tackleTicks).toBe(0);
  });

  it('it leaves along the line from the defender to the ball', () => {
    const before = aboutToTackle(PLAYER, side);
    const s = step(before, STILL, FROZEN);
    const dir = norm(sub(before.ball.pos, before.defenders[0]!.pos));
    expect(dot(norm(s.ball.vel), dir)).toBeCloseTo(1, 6);
  });

  it('a defender already standing on the ball pushes it away from the carrier', () => {
    const before = aboutToTackle(PLAYER, { x: PLAYER.x, y: PLAYER.y + OFFSET });
    const s = step(before, STILL, FROZEN);
    expect(dot(norm(s.ball.vel), norm(sub(before.ball.pos, PLAYER)))).toBeCloseTo(1, 6);
  });

  it('with both nearly still the ball still moves a visible distance', () => {
    let s = step(aboutToTackle(PLAYER, side), STILL, FROZEN);
    expect(tackle(s)!.speed).toBeCloseTo(D.tackleKickMinSpeed, 6);
    const from = { ...s.ball.pos };
    // Difensore tenuto fermo: si misura solo quanto rotola la palla.
    const params = withParams({ defender: { ...FROZEN.defender, tackleRecoverTicks: 999 } });
    s = step(aboutToTackle(PLAYER, side, params), STILL, params);
    for (let i = 0; i < 120 && len(s.ball.vel) > 0; i++) s = step(s, STILL, params);
    expect(dist(s.ball.pos, from)).toBeGreaterThan(0.9);
  });

  it('the harder they meet, the faster the ball leaves', () => {
    // Minimo abbassato: si vede solo la parte dovuta all'impatto.
    const params = withParams({ defender: { ...FROZEN.defender, tackleKickMinSpeed: 0.5 } });
    const ahead = { x: 0, y: PLAYER.y + OFFSET + 0.7 };
    const speedAfter = (input: TickInput) => {
      let s = aboutToTackle(PLAYER, ahead, params);
      s = {
        ...s,
        defenders: s.defenders.map((d) => ({ ...d, tackleTicks: D.tackleDelayTicks - 4 })),
      };
      for (let i = 0; i < 4; i++) s = step(s, input, params);
      return { speed: tackle(s)!.speed!, closing: len(s.player.vel) };
    };
    const standing = speedAfter(STILL);
    const running = speedAfter({ move: { x: 0, y: 1 } });
    expect(standing.speed).toBeCloseTo(0.5, 6);
    expect(running.speed).toBeCloseTo(D.tackleKickGain * running.closing, 6);
    expect(running.speed).toBeGreaterThan(standing.speed);
  });

  it('a fast ball is not taken, even within reach', () => {
    // Controllo 100: la palla colpita resta nel raggio di presa di chi la portava, che non è fermo.
    const skills = { ...INITIAL_SKILLS, control: 100 };
    const s0 = createAction(
      { player: PLAYER, mate: { x: -12, y: 5 }, defenders: [{ x: 0, y: PLAYER.y + 5 }] },
      skills,
      FROZEN,
    );
    const ready: ActionState = {
      ...s0,
      defenders: s0.defenders.map((d) => ({
        ...d,
        pos: { ...s0.ball.pos },
        pressTicks: D.closeInAfterTicks + 1,
        tackleTicks: D.tackleDelayTicks - 1,
      })),
    };
    const s = step(ready, STILL, FROZEN);
    expect(tackle(s)).toBeDefined();
    expect(dist(s.ball.pos, s.player.pos)).toBeLessThan(receiveRadius(skills.passing, PARAMS));
    expect(len(s.ball.vel)).toBeGreaterThan(PARAMS.control.looseTakeSpeed);
    expect(s.ball.owner).toBe('none');
    // Con la soglia alzata la stessa palla si riprende subito: è la velocità a impedirlo.
    const lax = withParams({
      defender: { ...PARAMS.defender, speed: 0 },
      control: { ...PARAMS.control, looseTakeSpeed: 99 },
    });
    expect(step(ready, STILL, lax).ball.owner).toBe('player');
  });

  it('a defender who reaches the ball in one step kicks it the way he came', () => {
    // Di lato, a 5 cm: al primo passo è già sopra la palla.
    const ball = { x: PLAYER.x, y: PLAYER.y + OFFSET };
    const s0 = createAction(
      { player: PLAYER, mate: { x: -12, y: 5 }, defenders: [{ x: ball.x + 0.05, y: ball.y }] },
      INITIAL_SKILLS,
    );
    let s: ActionState = {
      ...s0,
      defenders: s0.defenders.map((d) => ({ ...d, pressTicks: D.closeInAfterTicks + 1 })),
    };
    s = step(s, STILL);
    expect(dist(s.defenders[0]!.pos, s.ball.pos)).toBe(0);
    for (let i = 0; i < D.tackleDelayTicks && !tackle(s); i++) s = step(s, STILL);
    expect(tackle(s)).toBeDefined();
    expect(norm(s.ball.vel).x).toBeCloseTo(-1, 6);
  });

  it('a kick along the run still knocks the ball off the foot', () => {
    // Controllo 100: la palla è già nel raggio di presa. Il colpo va nel verso della corsa.
    const skills = { ...INITIAL_SKILLS, control: 100 };
    let s = createAction({ player: PLAYER, mate: { x: -12, y: 5 }, defenders: [] }, skills);
    const RUN: TickInput = { move: { x: 0, y: 1 } };
    for (let i = 0; i < 30; i++) s = step(s, RUN);
    expect(len(s.player.vel)).toBeCloseTo(PARAMS.player.speed, 6);
    s = {
      ...s,
      defenders: [
        {
          pos: { ...s.ball.pos },
          vel: { x: 0, y: 0 },
          stunnedTicks: 0,
          pressTicks: D.closeInAfterTicks + 1,
          tackleTicks: D.tackleDelayTicks - 1,
          tackleDir: { x: 0, y: 1 },
        },
      ],
    };
    s = step(s, RUN, FROZEN);
    expect(tackle(s)).toBeDefined();
    expect(s.events).not.toContainEqual({ type: 'received', by: 'player' });
    expect(s.ball.owner).toBe('none');
  });

  it('running over a ball that has stopped takes it', () => {
    let s = createAction({ player: PLAYER, mate: { x: -12, y: 5 }, defenders: [] }, INITIAL_SKILLS);
    const RUN: TickInput = { move: { x: 0, y: 1 } };
    for (let i = 0; i < 30; i++) s = step(s, RUN);
    s = {
      ...s,
      ball: {
        ...s.ball,
        owner: 'none',
        pos: { x: s.player.pos.x, y: s.player.pos.y + 3 },
        vel: { x: 0, y: 0 },
        loose: { from: 'tackle', cause: 'tackled_ball_far' },
      },
    };
    s = untilTaken(s, () => RUN, PARAMS);
    expect(len(s.player.vel)).toBeGreaterThan(PARAMS.control.looseTakeSpeed);
    expect(s.ball.owner).toBe('player');
  });

  it('running to meet the ball takes it only once the ball itself is slow enough', () => {
    // Il colpo manda la palla verso chi la portava, che le corre incontro.
    let s = aboutToTackle(PLAYER, { x: PLAYER.x, y: PLAYER.y + OFFSET + 0.5 }, PARAMS);
    s = step(s, STILL);
    expect(tackle(s)).toBeDefined();
    expect(dot(s.ball.vel, sub(s.player.pos, s.ball.pos))).toBeGreaterThan(0);
    const reach = receiveRadius(INITIAL_SKILLS.passing, PARAMS);
    let withinReachButFast = 0;
    let speedAtTake = Infinity;
    for (let i = 0; i < 120 && s.ball.owner === 'none' && !s.outcome; i++) {
      const before = len(s.ball.vel);
      s = step(s, chase(s));
      if (s.ball.owner === 'player') speedAtTake = before;
      else if (dist(s.ball.pos, s.player.pos) < reach) withinReachButFast++;
    }
    expect(s.ball.owner).toBe('player');
    expect(speedAtTake).toBeLessThanOrEqual(PARAMS.control.looseTakeSpeed);
    expect(withinReachButFast).toBeGreaterThan(0);
  });

  it('a defender who was not in the tackle takes the ball if he gets there first', () => {
    // Sulla traiettoria, dove la palla arriva già rallentata.
    const other = { x: PLAYER.x + 1.4, y: PLAYER.y + OFFSET };
    const s0 = createAction(
      { player: PLAYER, mate: { x: -12, y: 5 }, defenders: [{ x: -0.6, y: side.y }, other] },
      INITIAL_SKILLS,
      FROZEN,
    );
    let s: ActionState = {
      ...s0,
      defenders: s0.defenders.map((d, i) => ({
        ...d,
        pressTicks: D.closeInAfterTicks + 1,
        tackleTicks: i === 0 ? D.tackleDelayTicks - 1 : 0,
      })),
    };
    s = step(s, STILL, FROZEN);
    expect(tackle(s)).toBeDefined();
    const cause = s.ball.loose?.cause;
    s = untilTaken(s, () => STILL, FROZEN);
    // Chi ha contrastato non ci arriva: la prende l'altro, appena la palla è abbastanza lenta.
    expect(dist(s.ball.pos, s.defenders[0]!.pos)).toBeGreaterThan(D.blockRadius);
    expect(dist(s.ball.pos, s.defenders[1]!.pos)).toBeLessThanOrEqual(D.blockRadius + 1e-9);
    expect(s.outcome).toEqual({ kind: 'lost', cause });
  });

  it('a tackle that sends the ball into the goal is a goal', () => {
    const player = { x: 1.5, y: PARAMS.field.goalLineY - OFFSET - 0.3 };
    const onBall = { x: player.x, y: player.y + OFFSET };
    let s = step(aboutToTackle(player, onBall), STILL, FROZEN);
    expect(tackle(s)).toBeDefined();
    s = untilTaken(s, () => STILL, FROZEN);
    expect(s.outcome).toEqual({ kind: 'goal', cause: 'goal_tackled', scorer: 'player' });
  });

  it('a bounce off the post does not make a fast ball takeable', () => {
    // Compagno accanto al palo con la palla già nel suo raggio quando parte il contrasto.
    const s0 = createAction(
      {
        player: { x: 2.5, y: 28.76 },
        mate: { x: 3.2, y: 29.84 },
        defenders: [{ x: 2.5, y: 29.2 }],
      },
      INITIAL_SKILLS,
    );
    let s: ActionState = {
      ...s0,
      defenders: s0.defenders.map((d) => ({
        ...d,
        pressTicks: D.closeInAfterTicks + 1,
        tackleTicks: D.tackleDelayTicks - 1,
      })),
    };
    s = step(s, STILL);
    expect(s.events.map((e) => e.type)).toEqual(['tackle', 'post']);
    // Dopo il palo resta la palla di un contrasto: ancora troppo veloce per chi le sta accanto.
    expect(s.ball.loose).toEqual({ from: 'post', cause: 'tackled_ball_far' });
    s = step(s, STILL);
    expect(s.events).not.toContainEqual({ type: 'received', by: 'mate' });
  });

  it('the tackler stands for tackleRecoverTicks, not for the dribble recovery', () => {
    let s = step(aboutToTackle(PLAYER, side, PARAMS), STILL);
    expect(D.tackleRecoverTicks).not.toBe(D.recoverTicks);
    const at = { ...s.defenders[0]!.pos };
    for (let i = 0; i < D.tackleRecoverTicks - 1; i++) {
      s = step(s, STILL);
      expect(s.defenders[0]!.pos).toEqual(at);
    }
    expect(s.defenders[0]!.stunnedTicks).toBe(0);
  });

  it('is deterministic', () => {
    const run = () => untilTaken(step(aboutToTackle(PLAYER, side, PARAMS), STILL), chase, PARAMS);
    expect(run()).toEqual(run());
  });
});

describe('contrasto: i tre esiti', () => {
  const PLAYER = { x: 0, y: 15 };
  const onBall = { x: PLAYER.x, y: PLAYER.y + OFFSET };

  it('the player who goes after the ball wins it back', () => {
    const side = { x: PLAYER.x + 0.6, y: PLAYER.y + OFFSET };
    const s = untilTaken(step(aboutToTackle(PLAYER, side, PARAMS), STILL), chase, PARAMS);
    expect(s.outcome).toBeUndefined();
    expect(s.ball.owner).toBe('player');
    expect(s.ball.loose).toBeUndefined();
  });

  it('the player who stands still leaves it to the defender, with the tackle cause', () => {
    const s = untilTaken(step(aboutToTackle(PLAYER, onBall, PARAMS), STILL), () => STILL, PARAMS);
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'tackled_ball_far' });
  });

  it('near the touchline the ball goes out', () => {
    const edge = { x: PARAMS.field.halfWidth - 0.6, y: 15 };
    const inside = { x: edge.x - 0.6, y: edge.y + OFFSET };
    const s = untilTaken(step(aboutToTackle(edge, inside, PARAMS), STILL), chase, PARAMS);
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'tackled_out' });
  });

  it('a tackle on the mate still ends the action', () => {
    let s = createAction(
      { player: PLAYER, mate: { x: -6, y: 12 }, defenders: [{ x: -6, y: 12.5 }] },
      INITIAL_SKILLS,
      FROZEN,
    );
    s = {
      ...s,
      ball: { ...s.ball, owner: 'mate', pos: { x: -6, y: 12 } },
      mate: { ...s.mate, holdTicks: 999 },
    };
    for (let i = 0; i < 60 && !s.outcome; i++) s = step(s, STILL, FROZEN);
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'mate_tackled' });
    expect(s.events).toContainEqual({ type: 'tackle' });
  });
});
