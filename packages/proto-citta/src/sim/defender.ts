import type { Params } from './params';
import type { ActionState, CauseCode, DefenderState, Vec } from './types';
import { add, dist, dot, len, lerp, norm, scale, sub } from './vec';

/**
 * Vero se il corpo del giocatore copre la palla da chi sta in `pos`: l'angolo
 * palla–giocatore–difensore supera la soglia, che il controllo stringe.
 */
export function isShielded(pos: Vec, s: ActionState, params: Params): boolean {
  const d = params.defender;
  const toBall = norm(sub(s.ball.pos, s.player.pos));
  const toDefender = norm(sub(pos, s.player.pos));
  const deg = lerp(d.shieldAngleDegAt0, d.shieldAngleDegAt100, s.skills.control / 100);
  return dot(toBall, toDefender) <= Math.cos((deg * Math.PI) / 180);
}

/**
 * Un passo del difensore: prima tiene la distanza fra palla e porta, dopo closeInAfterTicks
 * di pressione va sulla palla. A portata e dal lato scoperto conta i tick del contrasto.
 */
export function updateDefender(d: DefenderState, s: ActionState, params: Params): DefenderState {
  const p = params.defender;
  if (d.stunnedTicks > 0) {
    // Il conteggio scende a fine passo (recoverDefenders): chi è fermo qui non intercetta nemmeno.
    return { ...d, vel: { x: 0, y: 0 }, pressTicks: 0, tackleTicks: 0 };
  }
  const ball = s.ball.pos;
  const pressing = dist(d.pos, ball) <= p.pressDistance + p.pressTolerance;
  const pressTicks = pressing ? d.pressTicks + 1 : 0;
  const goal = { x: 0, y: params.field.goalLineY };
  // Sulla palla di nessuno non c'è un avversario da temporeggiare: ci va diretto.
  const target =
    pressTicks > p.closeInAfterTicks || s.ball.loose
      ? ball
      : add(ball, scale(norm(sub(goal, ball)), p.pressDistance));

  const toTarget = sub(target, d.pos);
  const maxStep = p.speed * params.dt;
  let pos = len(toTarget) <= maxStep ? { ...target } : add(d.pos, scale(norm(toTarget), maxStep));
  // Il corpo del giocatore è un ostacolo: il difensore gli gira attorno, sul bordo, dal lato più corto.
  if (dist(pos, s.player.pos) < p.bodyRadius)
    pos = aroundBody(d.pos, target, s.player.pos, p.bodyRadius, maxStep);
  // Il compagno che tiene palla si contrasta come il giocatore, ma non la copre col corpo.
  const exposed =
    s.ball.owner === 'mate' || (s.ball.owner === 'player' && !isShielded(pos, s, params));
  const canTackle = exposed && dist(pos, ball) <= p.tackleRange;
  return {
    ...d,
    pos,
    vel: scale(sub(pos, d.pos), 1 / params.dt),
    pressTicks,
    tackleTicks: canTackle ? d.tackleTicks + 1 : 0,
  };
}

/** Fine del passo: un tick in meno a chi è stato saltato. */
export function recoverDefenders(s: ActionState): void {
  s.defenders = s.defenders.map((d) =>
    d.stunnedTicks > 0 ? { ...d, stunnedTicks: d.stunnedTicks - 1 } : d,
  );
}

/**
 * Avanza al più di `maxStep` attorno al corpo verso il lato del bersaglio, senza avvicinarsi:
 * gira alla distanza a cui si trova. Chi parte dentro il corpo prima ne esce in linea retta.
 */
function aroundBody(from: Vec, target: Vec, body: Vec, bodyRadius: number, maxStep: number): Vec {
  const rel = sub(from, body);
  const start =
    len(rel) > 0 ? Math.atan2(rel.y, rel.x) : Math.atan2(body.y - target.y, body.x - target.x);
  if (len(rel) < bodyRadius) {
    const out = Math.min(bodyRadius, len(rel) + maxStep);
    return add(body, { x: Math.cos(start) * out, y: Math.sin(start) * out });
  }
  const radius = len(rel);
  const goal = Math.atan2(target.y - body.y, target.x - body.x);
  let diff = goal - start;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  // Esattamente alle spalle i due lati sono uguali: si sceglie sempre lo stesso.
  const turn = Math.abs(Math.abs(diff) - Math.PI) < 1e-9 ? 1 : Math.sign(diff);
  const a = start + turn * Math.min(Math.abs(diff), maxStep / radius);
  return add(body, { x: Math.cos(a) * radius, y: Math.sin(a) * radius });
}

/** Palla persa se un difensore è rimasto sulla palla per tackleDelayTicks passi di fila. */
export function resolveTackles(s: ActionState, params: Params): void {
  const owner = s.ball.owner;
  if (s.outcome || (owner !== 'player' && owner !== 'mate')) return;
  if (!s.defenders.some((d) => d.tackleTicks >= params.defender.tackleDelayTicks)) return;
  s.outcome = { kind: 'lost', cause: owner === 'mate' ? 'mate_tackled' : tackleCause(s, params) };
  s.ball.vel = { x: 0, y: 0 };
  s.events.push({ type: 'tackle' });
}

function tackleCause(s: ActionState, params: Params): CauseCode {
  const last = s.player.lastDribble;
  if (last && s.tick - last.tick <= params.dribble.blameWindowTicks) {
    return last.result === 'early' ? 'dribble_early' : 'dribble_late';
  }
  const far = dist(s.ball.pos, s.player.pos) > params.control.ballFarThreshold;
  return far ? 'tackled_ball_far' : 'tackled_closed_down';
}
