import { PARAMS, type Params } from './params';
import type { ActionSetup, ActionState, Skills, TickInput } from './types';
import { add, clampLen, len, lerp, norm, scale } from './vec';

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

  const move = clampLen(input.move, 1);
  s.player.vel = scale(move, params.player.speed);
  if (len(move) > 0) s.player.facing = norm(move);
  s.player.pos = add(s.player.pos, scale(s.player.vel, dt));

  if (s.ball.owner === 'player') {
    s.ball.vel = { ...s.player.vel };
    s.ball.pos = add(s.player.pos, scale(s.player.facing, ballOffset(s.skills, params)));
  }

  if (!s.outcome && s.tick >= params.maxTicks) s.outcome = { kind: 'timeout', cause: 'time_up' };
  return s;
}
