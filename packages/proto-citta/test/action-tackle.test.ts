import { describe, expect, it } from 'vitest';
import { ballOffset, createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { PARAMS, withParams, type Params } from '../src/sim/params';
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

  it('the contact that knocks the ball away is not a catch for those involved', () => {
    const onBall = { x: PLAYER.x, y: PLAYER.y + OFFSET };
    const s = step(aboutToTackle(PLAYER, onBall), STILL, FROZEN);
    // La palla è ancora nel raggio di chi l'ha colpita, ma è lo stesso contatto.
    expect(dist(s.ball.pos, s.defenders[0]!.pos)).toBeLessThan(D.blockRadius);
    expect(s.ball.loose?.touching).toContain(0);
    expect(s.ball.owner).toBe('none');
    expect(s.outcome).toBeUndefined();
  });

  it('who was in the contact can take the ball again once it has left their radius', () => {
    const onBall = { x: PLAYER.x, y: PLAYER.y + OFFSET };
    let s = step(aboutToTackle(PLAYER, onBall), STILL, FROZEN);
    for (let i = 0; i < 60 && dist(s.ball.pos, s.defenders[0]!.pos) <= D.blockRadius; i++)
      s = step(s, STILL, FROZEN);
    expect(s.ball.loose?.touching).not.toContain(0);
  });

  it('a bounce off the post does not turn the same contact into a catch', () => {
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
    expect(s.ball.loose?.touching).toContain('mate');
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
