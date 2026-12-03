import { turnFacing } from './movement';
import type { Params } from './params';
import { leadTarget, passLaneBlocked, passSpeed } from './pass';
import { shotSpeed } from './shot';
import type { ActionState, Vec } from './types';
import { add, distPointSegment, dot, len, norm, scale, sub } from './vec';

/** Punto dello specchio più lontano dal portiere, a aimMargin dal palo. */
export function mateAim(s: ActionState, params: Params): Vec {
  const f = params.field;
  const side = f.goalHalfWidth - params.mate.aimMargin;
  const keeperX = s.keeper.pos.x;
  // Portiere al centro: palo lontano rispetto al compagno; con anche lui al centro, il destro.
  const right = keeperX === 0 ? s.mate.pos.x <= 0 : keeperX < 0;
  return { x: right ? side : -side, y: f.goalLineY };
}

/** Dove sta la palla quando il compagno è girato verso `aim`. */
export function mateKickPoint(s: ActionState, aim: Vec, params: Params): Vec {
  return add(s.mate.pos, scale(norm(sub(aim, s.mate.pos)), params.pass.mateBallOffset));
}

/** A distanza di tiro e senza difensori in piedi sulla linea fra il punto del calcio e la mira. */
export function mateShotFree(s: ActionState, aim: Vec, params: Params): boolean {
  const f = params.field;
  if (len(sub({ x: 0, y: f.goalLineY }, s.mate.pos)) > params.mate.shootRange) return false;
  const from = mateKickPoint(s, aim, params);
  return !s.defenders.some(
    (d) => d.stunnedTicks <= 0 && distPointSegment(d.pos, from, aim) <= params.defender.blockRadius,
  );
}

/**
 * Ruota verso `want`; se l'angolo che manca sta nel passo del tick il verso diventa esattamente
 * quello voluto, così da fermo la palla sta sempre dal lato del giocatore.
 */
function faceTowards(facing: Vec, want: Vec, params: Params): Vec {
  if (len(want) < 1e-9) return facing;
  const dir = norm(want);
  const rate = params.body.free.faceRate;
  const missing = Math.atan2(facing.x * dir.y - facing.y * dir.x, dot(facing, dir));
  if (Math.abs(missing) <= rate * params.dt) return dir;
  return turnFacing(facing, dir, rate, params.dt);
}

/** La palla tenuta dal compagno sta davanti a lui: si sposta solo perché lui ruota. */
export function placeMateBall(s: ActionState, params: Params): void {
  s.ball.pos = add(s.mate.pos, scale(s.mate.facing, params.pass.mateBallOffset));
  s.ball.vel = { x: 0, y: 0 };
}

/** Gesto del compagno: verso del corpo, annullamento col richiamo, partenza del tiro, recupero. */
export function stepMateKick(s: ActionState, params: Params): void {
  const m = s.mate;
  if (m.kick?.phase === 'windup' && (m.recalled || s.ball.owner !== 'mate')) delete m.kick;
  const kick = m.kick;
  // Nel recupero resta girato com'era al calcio.
  if (kick?.phase !== 'recover') {
    const want = kick ? sub(kick.aim, m.pos) : sub(s.player.pos, m.pos);
    m.facing = faceTowards(m.facing, want, params);
  }
  if (!kick) return;
  kick.ticksLeft -= 1;
  if (kick.ticksLeft > 0) return;
  if (kick.phase === 'recover') {
    delete m.kick;
    return;
  }
  // La palla parte dal piede di questo tick, anche se non ha finito di girarsi: nessun salto.
  placeMateBall(s, params);
  const speed = shotSpeed(kick.power, params);
  s.ball.owner = 'none';
  s.ball.lastBy = 'mate';
  s.ball.shotBy = 'mate';
  s.ball.shot = { speed };
  s.ball.vel = scale(norm(sub(kick.aim, s.ball.pos)), speed);
  s.keeper.reactTicks = params.keeper.reactionTicks;
  m.recalled = false;
  const total = params.shot.recoverTicks;
  m.kick = { ...kick, phase: 'recover', ticksLeft: total, total };
  s.events.push({ type: 'shot', by: 'mate' });
}

/**
 * Controllo e decisione. Richiamato: restituisce. Altrimenti prima il tiro, poi il ritorno; se
 * nessuna delle due linee è libera tiene palla e rivaluta al tick dopo, senza scadenza.
 */
export function stepMateHold(s: ActionState, params: Params): void {
  const m = s.mate;
  m.holdTicks = Math.max(0, m.holdTicks - 1);
  if (m.holdTicks > 0 || m.kick) return;
  if (!m.recalled) {
    const aim = mateAim(s, params);
    if (mateShotFree(s, aim, params)) {
      const total = params.mate.windupTicks;
      m.kick = { phase: 'windup', ticksLeft: total, total, aim, power: params.mate.shotPower };
      s.events.push({ type: 'windup', by: 'mate' });
      return;
    }
  }
  // La ridà sulla corsa: la destinazione si fissa ora, da posizione e velocità del giocatore.
  const speed = passSpeed(params.mate.passing, params);
  const target = leadTarget(s.ball.pos, s.player, speed, params);
  if (passLaneBlocked(s, s.ball.pos, target, params)) return;
  s.ball.owner = 'none';
  s.ball.lastBy = 'mate';
  m.recalled = false;
  s.ball.vel = scale(norm(sub(target, s.ball.pos)), speed);
  s.ball.pass = {
    from: 'mate',
    target,
    laneBlockedAtStart: passLaneBlocked(s, s.ball.pos, target, params),
  };
  s.events.push({ type: 'pass' });
}
