import {
  IDLE_FRAMES,
  KICK_CONTACT,
  KICK_FRAMES,
  RUN_PHASES,
  type BrakeLevel,
  type Frame,
  type Lean,
  type Skid,
} from '../sprites/atlas';
import type { Gait } from '../sprites/figure';
import type { KickState, Vec } from '../sim/types';
import { kickReach } from './kickFx';

/**
 * Sceglie il fotogramma dallo stato reale della simulazione, un tick alla volta.
 * Legge soltanto velocità e verso del corpo: non introduce ritardi nei comandi.
 */

/** Sotto questa velocità (m/s) il corpo è fermo. */
const MOVE_MIN = 0.1;
/** Oltre questa velocità la falcata passa dalla corsetta alla corsa. */
const RUN_FROM = 3.5;
/** Smorzamento dell'accelerazione misurata (1/s): evita sfarfallii della postura. */
const ACC_SMOOTH = 12;
/** Limite dell'accelerazione misurata (m/s²): una partenza da fermo non deve saturare la media. */
const ACC_CLAMP = 40;
/** Soglie (m/s²) per busto avanti medio e marcato. */
const LEAN_ACC = [1.5, 6];
/** Si entra in frenata sotto questa decelerazione, se ne esce quando il corpo riprende a spingere. */
const BRAKE_ENTER = -6;
const BRAKE_EXIT = -1;
/** Velocità residue (m/s) che separano frenata forte, media e leggera. */
const BRAKE_LEVELS = [4, 2];
const IDLE_FRAME_S = 0.45;

export interface AnimState {
  speed: number;
  accel: number;
  phase: number;
  idleTime: number;
  braking: boolean;
  frame: Frame;
}

/** Quanto serve del gesto in corso; senza `shot` (passaggio) il movimento è completo. */
export type KickView = Pick<KickState, 'phase' | 'ticksLeft' | 'total'> & {
  shot?: { power: number };
};

export function initAnim(dir = 0): AnimState {
  return {
    speed: 0,
    accel: 0,
    phase: 0,
    idleTime: 0,
    braking: false,
    frame: { pose: 'idle', dir, index: 0 },
  };
}

/** Angolo in senso orario dal "verso la porta" (y+ del campo). */
const heading = (v: Vec) => Math.atan2(v.x, v.y);
const mod = (a: number, n: number) => ((a % n) + n) % n;

export function dirSector(facing: Vec): number {
  return mod(Math.round(heading(facing) / (Math.PI / 4)), 8);
}

/** cycle: metri percorsi in un ciclo di due passi per andatura, alla scala dello sprite. */
export function stepAnim(
  a: AnimState,
  body: { vel: Vec; facing: Vec; kick?: KickView },
  dt: number,
  cycle: Record<Gait, number>,
): AnimState {
  const speed = Math.hypot(body.vel.x, body.vel.y);
  const raw = Math.max(-ACC_CLAMP, Math.min(ACC_CLAMP, (speed - a.speed) / dt));
  const accel = a.accel + (raw - a.accel) * Math.min(1, dt * ACC_SMOOTH);
  const dir = dirSector(body.facing);
  const moving = speed > 1e-6;
  // La media smorzata ricorda la frenata per qualche tick: se il corpo riprende velocità, la posa cambia subito.
  const slowing = speed <= a.speed;
  const braking = moving && slowing && (a.braking ? accel < BRAKE_EXIT : accel < BRAKE_ENTER);
  const base = { speed, accel, phase: a.phase, idleTime: 0, braking };

  if (body.kick) return { ...base, braking: false, frame: kickFrame(body.kick, dir) };
  if (braking) {
    const level: BrakeLevel = speed > BRAKE_LEVELS[0]! ? 0 : speed > BRAKE_LEVELS[1]! ? 1 : 2;
    const rel = heading(body.vel) - heading(body.facing);
    const skid = mod(Math.round(rel / (Math.PI / 2)), 4) as Skid;
    return { ...base, frame: { pose: 'brake', dir, skid, level } };
  }
  if (speed < MOVE_MIN) {
    const idleTime = a.frame.pose === 'idle' ? a.idleTime + dt : 0;
    const index = Math.floor(idleTime / IDLE_FRAME_S) % IDLE_FRAMES;
    return { ...base, idleTime, frame: { pose: 'idle', dir, index } };
  }
  const gait: Gait = speed < RUN_FROM ? 'jog' : 'run';
  // La fase avanza con la distanza: il piede in appoggio resta fermo sul prato.
  const phase = mod(a.phase + (speed * dt) / cycle[gait], 1);
  const lean: Lean = accel > LEAN_ACC[1]! ? 2 : accel > LEAN_ACC[0]! ? 1 : 0;
  const index = Math.floor(phase * RUN_PHASES) % RUN_PHASES;
  return { ...base, phase, frame: { pose: 'run', dir, gait, lean, index } };
}

/**
 * Il calcio segue i tick del gesto nella simulazione: il fotogramma del contatto compare
 * nel tick in cui la palla parte, mai prima. La potenza decide fin dove arriva la gamba.
 */
function kickFrame(k: KickView, dir: number): Frame {
  const done = Math.max(0, k.total - k.ticksLeft);
  const total = Math.max(1, k.total);
  const reach = kickReach(k.shot?.power ?? 1);
  if (k.phase === 'windup') {
    const index = Math.min(reach.back, Math.floor((done * KICK_CONTACT) / total));
    return { pose: 'kick', dir, index };
  }
  const after = KICK_FRAMES - KICK_CONTACT;
  const index = Math.min(reach.follow, KICK_CONTACT + Math.floor((done * after) / total));
  return { pose: 'kick', dir, index };
}

export const currentFrame = (a: AnimState): Frame => a.frame;
