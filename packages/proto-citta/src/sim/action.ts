import { bodyRates, steerVelocity, turnFacing } from './movement';
import { PARAMS, type Params } from './params';
import {
  firstBallContact,
  lineCrossingX,
  pointAt,
  shotDirection,
  shotOutcome,
  shotSpeed,
} from './shot';
import type { ActionSetup, ActionState, Skills, TickInput } from './types';
import { add, clamp, lerp, norm, scale } from './vec';

export const INITIAL_SKILLS: Skills = { shooting: 40, dribbling: 40, passing: 40, control: 40 };

export function createAction(
  setup: ActionSetup,
  skills: Skills,
  params: Params = PARAMS,
): ActionState {
  const facing = { x: 0, y: 1 };
  const player = { pos: { ...setup.player }, vel: { x: 0, y: 0 } };
  return {
    tick: 0,
    skills: { ...skills },
    player: { ...player, facing, dribbleTicks: 0, dribbleCooldown: 0 },
    ball: {
      pos: add(player.pos, scale(facing, ballOffset(skills, params))),
      vel: { x: 0, y: 0 },
      owner: 'player',
    },
    mate: { pos: { ...setup.mate }, vel: { x: 0, y: 0 }, holdTicks: 0 },
    keeper: { pos: { x: 0, y: params.field.goalLineY }, vel: { x: 0, y: 0 }, reactTicks: 0 },
    defenders: setup.defenders.map((p) => ({
      pos: { ...p },
      vel: { x: 0, y: 0 },
      stunnedTicks: 0,
      pressTicks: 0,
      tackleTicks: 0,
    })),
    events: [],
  };
}

/** Distanza palla–piede: più controllo, palla più vicina. */
export function ballOffset(skills: Skills, params: Params): number {
  return lerp(params.control.ballOffsetAt0, params.control.ballOffsetAt100, skills.control / 100);
}

export function step(state: ActionState, input: TickInput, params: Params = PARAMS): ActionState {
  if (state.outcome) return state;
  const dt = params.dt;
  const s: ActionState = structuredClone(state);
  s.tick += 1;
  s.events = [];

  const rates = bodyRates(s, params);
  s.player.vel = steerVelocity(s.player.vel, input.move, rates, params.player.speed, dt);
  s.player.facing = turnFacing(s.player.facing, input.move, rates.faceRate, dt);
  s.player.pos = add(s.player.pos, scale(s.player.vel, dt));

  if (input.shoot && s.ball.owner === 'player') {
    const speed = shotSpeed(input.shoot.power, params);
    s.ball.owner = 'none';
    s.ball.shot = { speed };
    s.ball.vel = scale(norm(shotDirection(input.shoot, s.skills.shooting, params)), speed);
    s.keeper.reactTicks = params.keeper.reactionTicks;
    s.events.push({ type: 'shot' });
  }

  updateKeeper(s, params);

  if (s.ball.owner === 'player') {
    s.ball.vel = { ...s.player.vel };
    s.ball.pos = add(s.player.pos, scale(s.player.facing, ballOffset(s.skills, params)));
  } else if (s.ball.shot) {
    const from = s.ball.pos;
    const to = add(from, scale(s.ball.vel, dt));
    const contact = firstBallContact(s, from, to, params);
    if (contact) {
      const at = pointAt(from, to, contact.t);
      s.ball.pos = at;
      s.ball.vel = { x: 0, y: 0 };
      s.outcome = shotOutcome(contact, at, s.ball.shot.speed, params);
      if (contact.kind === 'keeper') s.events.push({ type: 'save' });
    } else {
      s.ball.pos = to;
    }
  }

  if (!s.outcome && s.tick >= params.maxTicks) s.outcome = { kind: 'timeout', cause: 'time_up' };
  return s;
}

/** Prima del tiro il portiere segue la palla fra i pali; dopo il tiro reagisce e va sul punto d'arrivo. */
function updateKeeper(s: ActionState, params: Params): void {
  const k = s.keeper;
  const half = params.field.goalHalfWidth;
  let targetX: number;
  if (s.ball.shot) {
    if (k.reactTicks > 0) {
      k.reactTicks -= 1;
      k.vel = { x: 0, y: 0 };
      return;
    }
    targetX = lineCrossingX(s.ball.pos, s.ball.vel, params.field.goalLineY) ?? k.pos.x;
  } else {
    targetX = s.ball.pos.x;
  }
  targetX = clamp(targetX, -half, half);
  const maxStep = params.keeper.speed * params.dt;
  const dx = clamp(targetX - k.pos.x, -maxStep, maxStep);
  k.vel = { x: dx / params.dt, y: 0 };
  k.pos = { x: k.pos.x + dx, y: params.field.goalLineY };
}
