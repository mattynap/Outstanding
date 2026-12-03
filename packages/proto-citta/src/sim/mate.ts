import type { Params } from './params';
import { leadTarget, passLaneBlocked, passSpeed } from './pass';
import type { ActionState } from './types';
import { add, norm, scale, sub } from './vec';

/**
 * Il compagno tiene la palla dal lato del giocatore, poi la ridà sulla corsa: la destinazione
 * si fissa quando calcia, da posizione e velocità del giocatore in quel tick.
 */
/** La palla tenuta dal compagno sta dal lato del giocatore. */
export function placeMateBall(s: ActionState, params: Params): void {
  const toPlayer = norm(sub(s.player.pos, s.mate.pos));
  s.ball.pos = add(s.mate.pos, scale(toPlayer, params.pass.mateBallOffset));
  s.ball.vel = { x: 0, y: 0 };
}

export function stepMateHold(s: ActionState, params: Params): void {
  s.mate.holdTicks = Math.max(0, s.mate.holdTicks - 1);
  if (s.mate.holdTicks > 0) return;
  const speed = passSpeed(s.skills.passing, params);
  const target = leadTarget(s.ball.pos, s.player, speed, params);
  // Linea occupata: tiene palla e riprova al tick dopo, senza scadenza che lo obblighi a calciare.
  if (passLaneBlocked(s, s.ball.pos, target, params)) return;
  s.ball.owner = 'none';
  s.mate.recalled = false;
  s.ball.vel = scale(norm(sub(target, s.ball.pos)), speed);
  s.ball.pass = {
    from: 'mate',
    target,
    laneBlockedAtStart: passLaneBlocked(s, s.ball.pos, target, params),
  };
  s.events.push({ type: 'pass' });
}
