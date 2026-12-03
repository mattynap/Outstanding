import { ballOffset } from '../sim/action';
import { PARAMS, type Params } from '../sim/params';
import type { ActionState, Kicker, Vec } from '../sim/types';
import { add, clamp, dist, lerp, norm, scale, sub } from '../sim/vec';
import { KICK_CONTACT, KICK_FRAMES } from '../sprites/atlas';

/**
 * Riscontro visivo del calcio. Legge potenza e posizioni dalla simulazione e non le cambia:
 * il tiro debole deve sembrare un tocco, quello forte un calcio deciso.
 */
export const KICK_FX = {
  /** Lunghezza della scia in metri, a potenza 0 e 1. */
  trailLengthAt0: 0.3,
  trailLengthAt1: 2.6,
  /** Spessore della scia in raggi di palla. */
  trailWidthAt0: 0.5,
  trailWidthAt1: 1.5,
  /** Sbuffo al contatto: durata in ms e raggio finale in metri. */
  puffMsAt0: 90,
  puffMsAt1: 170,
  puffRadiusAt0: 0.25,
  puffRadiusAt1: 0.7,
  /** Quota del raggio finale già visibile nel tick del contatto. */
  puffStart: 0.35,
};

/** Fin dove arriva la gamba: ultimo fotogramma del caricamento e dell'accompagnamento. */
export function kickReach(power: number): { back: number; follow: number } {
  const p = clamp(power, 0, 1);
  return {
    back: Math.round(p * (KICK_CONTACT - 1)),
    follow: KICK_CONTACT + Math.round(p * (KICK_FRAMES - 1 - KICK_CONTACT)),
  };
}

/** Scia dietro la palla in volo: dalla coda alla palla, mai oltre il punto del calcio. */
export function ballTrail(
  origin: Vec,
  ball: Vec,
  power: number,
): { tail: Vec; width: number } | undefined {
  const flown = dist(origin, ball);
  if (flown < 1e-6) return undefined;
  const p = clamp(power, 0, 1);
  const length = lerp(KICK_FX.trailLengthAt0, KICK_FX.trailLengthAt1, p);
  const width = lerp(KICK_FX.trailWidthAt0, KICK_FX.trailWidthAt1, p);
  if (flown <= length) return { tail: { ...origin }, width };
  return { tail: add(ball, scale(norm(sub(origin, ball)), length)), width };
}

/** Sbuffo nel punto del contatto: si allarga e svanisce; undefined quando è finito. */
export function impactPuff(
  power: number,
  ageMs: number,
): { radius: number; alpha: number } | undefined {
  const p = clamp(power, 0, 1);
  const life = lerp(KICK_FX.puffMsAt0, KICK_FX.puffMsAt1, p);
  if (ageMs < 0 || ageMs >= life) return undefined;
  const t = ageMs / life;
  const full = lerp(KICK_FX.puffRadiusAt0, KICK_FX.puffRadiusAt1, p);
  return { radius: full * lerp(KICK_FX.puffStart, 1, t), alpha: 1 - t };
}

/**
 * Punto del contatto nel tick dell'evento `shot`: la palla parte dal piede di quel tick,
 * anche quando nello stesso passo ha già volato o è stata fermata.
 */
export function kickOrigin(s: ActionState, params: Params = PARAMS, by: Kicker = 'player'): Vec {
  if (by === 'mate') return add(s.mate.pos, scale(s.mate.facing, params.pass.mateBallOffset));
  return add(s.player.pos, scale(s.player.facing, ballOffset(s.skills, params)));
}
