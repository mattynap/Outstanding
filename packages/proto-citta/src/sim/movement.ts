import type { Params } from './params';
import type { ActionState, Vec } from './types';
import { add, clamp, clampLen, dot, len, lerp, scale } from './vec';

export interface BodyRates {
  accel: number;
  brake: number;
  turn: number;
  faceRate: number;
}

/** Limiti del corpo: con la palla dipendono da dribbling e controllo, senza palla sono fissi. */
export function bodyRates(s: ActionState, params: Params): BodyRates {
  if (s.ball.owner !== 'player') return params.body.free;
  const b = params.body.withBall;
  const d = s.skills.dribbling / 100;
  const c = s.skills.control / 100;
  return {
    accel: lerp(b.accelAt0, b.accelAt100, d),
    brake: lerp(b.brakeAt0, b.brakeAt100, c),
    turn: lerp(b.turnAt0, b.turnAt100, c),
    faceRate: lerp(b.faceRateAt0, b.faceRateAt100, c),
  };
}

/**
 * Porta la velocità verso quella chiesta dal joystick con tre limiti separati:
 * spinta lungo la corsa, frenata lungo la corsa, spinta laterale per cambiare direzione.
 */
export function steerVelocity(
  vel: Vec,
  move: Vec,
  r: BodyRates,
  topSpeed: number,
  dt: number,
): Vec {
  const target = scale(clampLen(safeMove(move), 1), topSpeed);
  const sp = len(vel);
  if (sp < 1e-9) return clampLen(target, r.accel * dt);
  const u = scale(vel, 1 / sp);
  const n = { x: -u.y, y: u.x };
  const tAlong = dot(target, u);
  // In inversione la frenata si ferma a zero: la ripartenza all'indietro usa l'accelerazione.
  const along =
    tAlong > sp
      ? Math.min(tAlong, sp + r.accel * dt)
      : Math.max(Math.max(tAlong, 0), sp - r.brake * dt);
  const perp = clamp(dot(target, n), -r.turn * dt, r.turn * dt);
  // Sopra il massimo (es. scatto) si rallenta col limite di frenata, non di colpo.
  const cap = Math.max(topSpeed, sp - r.brake * dt);
  const next = clampLen(add(scale(u, along), scale(n, perp)), cap);
  // Fermo vero, senza residui né zeri negativi.
  return len(next) < 1e-9 ? { x: 0, y: 0 } : next;
}

/** Un input non valido vale come joystick rilasciato: lo stato non deve mai diventare NaN. */
function safeMove(move: Vec): Vec {
  return Number.isFinite(move.x) && Number.isFinite(move.y) ? move : { x: 0, y: 0 };
}

/** Ruota il verso del corpo verso la direzione chiesta, al massimo di rate·dt radianti. */
export function turnFacing(facing: Vec, move: Vec, rate: number, dt: number): Vec {
  move = safeMove(move);
  if (len(move) < 1e-9) return facing;
  const from = Math.atan2(facing.y, facing.x);
  let diff = Math.atan2(move.y, move.x) - from;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  const a = from + clamp(diff, -rate * dt, rate * dt);
  return { x: Math.cos(a), y: Math.sin(a) };
}
