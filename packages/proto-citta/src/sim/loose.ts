import type { Params } from './params';
import { receiveRadius } from './pass';
import {
  bounceOffPost,
  pointAt,
  postCentres,
  postEntry,
  segmentCircleEntry,
  sideExit,
} from './shot';
import { touchRadius } from './defender';
import type { ActionState, Mover, Toucher, Vec } from './types';
import { add, dist, dot, len, norm, scale, sub, ZERO } from './vec';

type Hit = {
  t: number;
  who: 'defender' | 'keeper' | 'post' | 'player' | 'mate' | 'goal' | 'out';
  post?: Vec;
};

/** Sotto questa differenza di istante due contatti sono lo stesso istante. */
const SAME_INSTANT = 1e-9;

/**
 * Istante 0..1 del passo in cui la palla entra nel raggio di chi si muove: si confrontano i due
 * movimenti del tick (da dove era a dove è), non la sola posizione finale.
 */
function sweptEntry(body: Mover, r: number, from: Vec, to: Vec, dt: number): number | undefined {
  const bodyFrom = sub(body.pos, scale(body.vel, dt));
  return segmentCircleEntry(ZERO, r, sub(from, bodyFrom), sub(to, body.pos));
}

/**
 * Il portiere non prende la palla che gli si sta allontanando: quella che ha appena respinto parte
 * dal bordo del suo raggio e non la riacchiappa al volo. Ferma rispetto a lui, o in arrivo, è sua.
 */
function keeperCloses(s: ActionState, from: Vec, to: Vec, t: number, dt: number): boolean {
  const k = s.keeper;
  const kFrom = sub(k.pos, scale(k.vel, dt));
  const kAt = add(kFrom, scale(sub(k.pos, kFrom), t));
  const relMove = sub(sub(to, from), sub(k.pos, kFrom));
  return dot(relMove, sub(pointAt(from, to, t), kAt)) <= 0;
}

/**
 * Un passo della palla libera dopo un urto: rallenta sull'erba e vince il primo contatto lungo
 * il segmento percorso. Nessun dado: stessa posizione e stessa velocità, stesso seguito.
 */
export function stepLooseBall(s: ActionState, params: Params): void {
  const f = params.field;
  const { decel } = params.rebound;
  const v0 = len(s.ball.vel);
  const dir = norm(s.ball.vel);
  const speed = Math.max(0, v0 - decel * params.dt);
  // Spazio esatto della frenata nel passo: chi si ferma a metà passo percorre v²/2a, non zero.
  const travel = speed > 0 ? (v0 + speed) * 0.5 * params.dt : (v0 * v0) / (2 * decel);
  s.ball.vel = scale(dir, speed);
  const loose = s.ball.loose;
  const fromKeeper = loose?.from === 'keeper';
  const fromTackle = loose?.from === 'tackle';
  // Chi aveva la palla nel raggio all'urto non la prende per quello stesso contatto: deve prima
  // uscirgli dal raggio, oppure fermarsi. Nessun tempo di protezione: decide solo dove sta la palla.
  const touching = loose?.touching ?? [];
  const sameContact = (who: Toucher): boolean => v0 > 0 && touching.includes(who);
  const from = s.ball.pos;
  const to = add(from, scale(dir, travel));

  const hits: Hit[] = [];
  s.defenders.forEach((d, i) => {
    if (d.stunnedTicks > 0 || sameContact(i)) return;
    const t = sweptEntry(d, params.defender.blockRadius, from, to, params.dt);
    if (t !== undefined) hits.push({ t, who: 'defender' });
  });
  const tk = sweptEntry(s.keeper, params.keeper.reach, from, to, params.dt);
  if (tk !== undefined && keeperCloses(s, from, to, tk, params.dt)) {
    hits.push({ t: tk, who: 'keeper' });
  }
  for (const post of postCentres(params)) {
    const t = postEntry(post, from, to, params);
    if (t !== undefined) hits.push({ t, who: 'post', post });
  }
  // Stessa portata con cui si controlla un passaggio: è la stessa palla da addomesticare.
  const r = receiveRadius(s.skills.passing, params);
  for (const who of ['player', 'mate'] as const) {
    if (sameContact(who)) continue;
    const t = sweptEntry(s[who], r, from, to, params.dt);
    if (t !== undefined) hits.push({ t, who });
  }
  // Sulla linea è ancora in campo: conta il passo che la supera, anche partendo da lì.
  if (from.y <= f.goalLineY && to.y > f.goalLineY) {
    const t = (f.goalLineY - from.y) / (to.y - from.y);
    const inGoal = Math.abs(pointAt(from, to, t).x) < f.goalHalfWidth;
    hits.push({ t, who: inGoal ? 'goal' : 'out' });
  }
  const tSide = sideExit(from, to, f.halfWidth);
  if (tSide !== undefined) hits.push({ t: tSide, who: 'out' });
  // Vince chi tocca prima nel passo. Solo allo stesso istante esatto c'è una regola, non il caso:
  // prima chi difende (difensore, portiere), poi il palo, poi chi attacca, poi le linee.
  const hit = hits.reduce<Hit | undefined>(
    (b, h) => (!b || h.t < b.t - SAME_INSTANT ? h : b),
    undefined,
  );
  if (!hit) {
    s.ball.pos = to;
    if (loose && touching.length > 0) {
      loose.touching = touching.filter((who) => {
        const body = typeof who === 'number' ? s.defenders[who] : s[who];
        return body !== undefined && dist(body.pos, to) <= touchRadius(who, s, params);
      });
    }
    return;
  }
  s.ball.pos = pointAt(from, to, hit.t);
  if (hit.who === 'post' && hit.post) {
    s.ball.vel = bounceOffPost(s.ball.vel, s.ball.pos, hit.post, params);
    // Il rimbalzo non fa uscire la palla dal raggio di nessuno: chi era nel contatto ci resta.
    s.ball.loose = touching.length > 0 ? { from: 'post', touching } : { from: 'post' };
    s.events.push({ type: 'post' });
    return;
  }
  s.ball.vel = { x: 0, y: 0 };
  switch (hit.who) {
    case 'player':
    case 'mate':
      delete s.ball.loose;
      s.ball.owner = hit.who;
      if (hit.who === 'mate') s.mate.holdTicks = params.pass.mateHoldTicks;
      s.events.push({ type: 'received', by: hit.who });
      return;
    case 'defender':
      s.outcome = { kind: 'lost', cause: (fromTackle && loose?.cause) || 'loose_ball_lost' };
      s.events.push({ type: 'intercepted' });
      return;
    case 'keeper':
      s.outcome = { kind: 'saved', cause: 'rebound_saved' };
      s.events.push({ type: 'save' });
      return;
    case 'goal':
      s.outcome = {
        kind: 'goal',
        cause: fromKeeper ? 'goal_parried' : fromTackle ? 'goal_tackled' : 'goal_post',
      };
      return;
    default:
      s.outcome = fromKeeper
        ? { kind: 'saved', cause: 'parried_out' }
        : fromTackle
          ? { kind: 'lost', cause: 'tackled_out' }
          : { kind: 'wide', cause: 'shot_post' };
  }
}
