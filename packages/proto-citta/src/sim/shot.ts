import { PARAMS, type Params } from './params';
import type { ActionState, Mover, Outcome, ShotInput, Vec } from './types';
import { add, clamp, dot, lerp, norm, rotate, scale, sub } from './vec';

/** Tolleranza numerica sul confine fra presa e respinta. */
const HOLD_EPSILON = 1e-9;

export type ContactKind = 'defender' | 'keeper' | 'post' | 'line' | 'side';
/** `index`: quale difensore o quale palo (vedi postCentres). */
export type BallContact = { kind: ContactKind; t: number; index?: number };

export function postCentres(params: Params): Vec[] {
  const f = params.field;
  return [-f.goalHalfWidth, f.goalHalfWidth].map((x) => ({ x, y: f.goalLineY }));
}

/**
 * Parametro 0..1 in cui la palla urta il palo andandogli incontro, o undefined.
 * Una palla che parte dalla superficie e si allontana (subito dopo un rimbalzo) non lo urta di nuovo.
 */
export function postEntry(post: Vec, from: Vec, to: Vec, params: Params): number | undefined {
  const t = segmentCircleEntry(post, params.field.postRadius, from, to);
  if (t === undefined) return undefined;
  return dot(sub(to, from), sub(pointAt(from, to, t), post)) < 0 ? t : undefined;
}

/** Velocità dopo l'urto in `at`: riflessa rispetto alla normale del palo e ridotta della restituzione. */
export function bounceOffPost(vel: Vec, at: Vec, post: Vec, params: Params): Vec {
  return bounceOff(vel, at, post, params.rebound.postRestitution);
}

function bounceOff(vel: Vec, at: Vec, centre: Vec, restitution: number): Vec {
  const n = norm(sub(at, centre));
  return scale(sub(vel, scale(n, 2 * dot(vel, n))), restitution);
}

/**
 * Il portiere trattiene il tiro che gli arriva addosso o che è lento; se è forte e lo prende di
 * lato lo respinge. Conta solo l'impatto: quanto passa lontano dal suo centro e a che velocità.
 */
export function keeperHolds(vel: Vec, at: Vec, keeper: Vec, params: Params): boolean {
  const speed = Math.hypot(vel.x, vel.y);
  if (speed <= params.keeper.holdSpeed) return true;
  const toKeeper = sub(keeper, at);
  // Distanza del centro del portiere dalla retta di volo.
  const offset = Math.abs(vel.x * toKeeper.y - vel.y * toKeeper.x) / speed;
  return offset <= params.keeper.holdRadius + HOLD_EPSILON;
}

/**
 * Velocità dopo la respinta in `at`, sul raggio d'azione del portiere. Si smorza solo la parte
 * della velocità che va verso di lui: la palla sfiorata conserva quasi tutta la sua corsa, quella
 * presa di fronte torna piano. L'urto si calcola nel riferimento del portiere in movimento, come
 * contro una parete mobile, e poi si torna alle coordinate del campo.
 */
export function parryOffKeeper(vel: Vec, at: Vec, keeper: Mover, params: Params): Vec {
  const n = norm(sub(at, keeper.pos));
  const relative = sub(vel, keeper.vel);
  const towards = dot(relative, n);
  // Chi si sta già allontanando da lui non viene toccato.
  if (towards >= 0) return vel;
  const bounced = sub(relative, scale(n, (1 + params.keeper.parryRestitution) * towards));
  return add(keeper.vel, bounced);
}

/** Lo scarto dipende dalla curvatura dello swipe; l'abilità lo riduce, non allarga la porta. */
export function shotDirection(
  input: ShotInput,
  shootingSkill: number,
  params: Params = PARAMS,
): Vec {
  const k = 1 - (shootingSkill / 100) * params.shot.skillScatterReduction;
  return rotate(input.dir, input.curve * params.shot.maxScatterRad * k);
}

/** Tick fra il comando e il contatto col pallone: più tiro, gesto più rapido. */
export function kickWindupTicks(shootingSkill: number, params: Params = PARAMS): number {
  const t = clamp(shootingSkill / 100, 0, 1);
  return Math.round(lerp(params.shot.windupTicksAt0, params.shot.windupTicksAt100, t));
}

export function shotSpeed(power: number, params: Params = PARAMS): number {
  return lerp(params.shot.minSpeed, params.shot.maxSpeed, clamp(power, 0, 1));
}

/**
 * Parametro 0..1 in cui il segmento ab entra nel cerchio (c, r), o undefined.
 * Si usa l'ingresso e non il punto più vicino, così un palo sfiorato viene prima della linea.
 */
export function segmentCircleEntry(c: Vec, r: number, a: Vec, b: Vec): number | undefined {
  const d = sub(b, a);
  const f = sub(a, c);
  const A = dot(d, d);
  const C = dot(f, f) - r * r;
  if (C <= 0) return 0; // parte già dentro
  if (A === 0) return undefined;
  const B = 2 * dot(f, d);
  const disc = B * B - 4 * A * C;
  if (disc < 0) return undefined;
  const t = (-B - Math.sqrt(disc)) / (2 * A);
  return t >= 0 && t <= 1 ? t : undefined;
}

/** Primo ostacolo lungo il segmento percorso dalla palla in questo passo. */
export function firstBallContact(
  s: ActionState,
  from: Vec,
  to: Vec,
  params: Params,
): BallContact | undefined {
  const f = params.field;
  const hits: BallContact[] = [];
  s.defenders.forEach((d, index) => {
    if (d.stunnedTicks > 0) return;
    const t = segmentCircleEntry(d.pos, params.defender.blockRadius, from, to);
    if (t !== undefined) hits.push({ kind: 'defender', t, index });
  });
  const tk = segmentCircleEntry(s.keeper.pos, params.keeper.reach, from, to);
  if (tk !== undefined) hits.push({ kind: 'keeper', t: tk });
  postCentres(params).forEach((post, index) => {
    const t = postEntry(post, from, to, params);
    if (t !== undefined) hits.push({ kind: 'post', t, index });
  });
  // Sulla linea è ancora in campo: chi parte da lì e la supera la attraversa in questo passo.
  const onLine = from.y === f.goalLineY && to.y > f.goalLineY;
  if ((from.y < f.goalLineY && to.y >= f.goalLineY) || onLine) {
    hits.push({ kind: 'line', t: (f.goalLineY - from.y) / (to.y - from.y) });
  }
  const tSide = sideExit(from, to, f.halfWidth);
  if (tSide !== undefined) hits.push({ kind: 'side', t: tSide });
  // A parità di t vale l'ordine di inserimento (ostacoli prima della linea).
  return hits.reduce<BallContact | undefined>(
    (best, h) => (!best || h.t < best.t ? h : best),
    undefined,
  );
}

/** Parametro 0..1 in cui il segmento esce da un lato o dal fondo (non dalla linea di porta). */
export function sideExit(from: Vec, to: Vec, halfWidth: number): number | undefined {
  // In un angolo il segmento supera due bordi: vale quello attraversato per primo.
  let t: number | undefined;
  if (Math.abs(to.x) > halfWidth) {
    const edge = to.x > 0 ? halfWidth : -halfWidth;
    t = clamp((edge - from.x) / (to.x - from.x), 0, 1);
  }
  if (to.y < 0) {
    const tBack = clamp(from.y / (from.y - to.y), 0, 1);
    t = t === undefined ? tBack : Math.min(t, tBack);
  }
  return t;
}

export function pointAt(from: Vec, to: Vec, t: number): Vec {
  return add(from, scale(sub(to, from), t));
}

/** Vero se il punto è oltre una linea del campo; sulla linea è ancora dentro. */
export function outOfField(p: Vec, params: Params): boolean {
  const f = params.field;
  return Math.abs(p.x) > f.halfWidth || p.y < 0 || p.y > f.goalLineY;
}

/**
 * Esito di un tiro che tocca qualcosa: `at` è il punto di contatto, `vel` la velocità in volo.
 * Il palo non chiude l'azione: la palla rimbalza (bounceOffPost).
 */
export function shotOutcome(
  kind: Exclude<ContactKind, 'post'>,
  at: Vec,
  vel: Vec,
  params: Params,
): Pick<Outcome, 'kind' | 'cause'> {
  const side = at.x < 0 ? 'shot_wide_left' : 'shot_wide_right';
  const speed = Math.hypot(vel.x, vel.y);
  switch (kind) {
    case 'defender':
      return { kind: 'lost', cause: 'shot_blocked' };
    case 'keeper':
      return {
        kind: 'saved',
        cause: speed < params.shot.weakSpeed ? 'shot_too_weak' : 'shot_saved',
      };
    case 'line':
      return Math.abs(at.x) < params.field.goalHalfWidth
        ? { kind: 'goal', cause: 'goal' }
        : { kind: 'wide', cause: side };
    case 'side':
      // Lontano dalla porta non è un errore di mira: la causa è il verso del tiro.
      return { kind: 'wide', cause: vel.y < 0 ? 'shot_backward' : side };
  }
}

/** Dove la traiettoria attuale della palla attraversa la linea di porta (x), se ci arriva. */
export function lineCrossingX(pos: Vec, vel: Vec, goalLineY: number): number | undefined {
  if (vel.y <= 0) return undefined;
  return pos.x + (vel.x * (goalLineY - pos.y)) / vel.y;
}
