import { PARAMS, type Params } from './params';
import { pointAt, segmentCircleEntry } from './shot';
import type { ActionState, Mover, Vec } from './types';
import { add, clamp, distPointSegment, dot, len, lerp, norm, scale, sub } from './vec';

const skillT = (passing: number): number => clamp(passing / 100, 0, 1);

export function passSpeed(passing: number, params: Params = PARAMS): number {
  return lerp(params.pass.speedAt0, params.pass.speedAt100, skillT(passing));
}

/** Tick fra il tocco sul compagno e il contatto col pallone: più passaggio, gesto più rapido. */
export function passWindupTicks(passing: number, params: Params = PARAMS): number {
  const p = params.pass;
  return Math.round(lerp(p.windupTicksAt0, p.windupTicksAt100, skillT(passing)));
}

/** Distanza dalla traiettoria entro cui il destinatario controlla la palla. */
export function receiveRadius(passing: number, params: Params = PARAMS): number {
  return lerp(params.pass.receiveRadiusAt0, params.pass.receiveRadiusAt100, skillT(passing));
}

/** Vero se un difensore in piedi è già sulla linea: lo stesso controllo decide la causa e il colore. */
export function passLaneBlocked(s: ActionState, from: Vec, to: Vec, params: Params): boolean {
  return s.defenders.some(
    (d) => d.stunnedTicks <= 0 && distPointSegment(d.pos, from, to) <= params.pass.interceptRadius,
  );
}

/**
 * Punto in cui chi corre a velocità costante incontra una palla calciata ora da `from`:
 * tempo di volo e tempo di corsa coincidono. Resta dentro il campo; se la palla non può
 * raggiungerlo va ai piedi.
 */
export function leadTarget(from: Vec, runner: Mover, speed: number, params: Params): Vec {
  const t = meetTime(sub(runner.pos, from), runner.vel, speed);
  if (t === undefined) return { ...runner.pos };
  const meet = add(runner.pos, scale(runner.vel, t));
  const f = params.field;
  return { x: clamp(meet.x, -f.halfWidth, f.halfWidth), y: clamp(meet.y, 0, f.goalLineY) };
}

/** Primo istante t >= 0 con |d + v·t| = speed·t, o undefined se la palla non arriva mai. */
function meetTime(d: Vec, v: Vec, speed: number): number | undefined {
  const a = dot(v, v) - speed * speed;
  const b = 2 * dot(d, v);
  const c = dot(d, d);
  if (c === 0) return 0;
  // Stessa velocità: l'equazione è lineare, c'è incontro solo se il corridore viene verso la palla.
  if (Math.abs(a) < 1e-12) return b < 0 ? -c / b : undefined;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return undefined;
  const root = Math.sqrt(disc);
  const ts = [(-b - root) / (2 * a), (-b + root) / (2 * a)].filter((x) => x >= 0);
  return ts.length ? Math.min(...ts) : undefined;
}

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
  s.ball.vel = scale(norm(sub(target, s.ball.pos)), speed);
  s.ball.pass = {
    from: 'mate',
    target,
    laneBlockedAtStart: passLaneBlocked(s, s.ball.pos, target, params),
  };
  s.events.push({ type: 'pass' });
}

/** Parametro 0..1 in cui il segmento esce dal campo, o undefined se resta dentro. */
function fieldExit(from: Vec, to: Vec, params: Params): number | undefined {
  const f = params.field;
  const ts: number[] = [];
  const cross = (a: number, b: number, edge: number, out: boolean) => {
    if (out) ts.push(b === a ? 0 : clamp((edge - a) / (b - a), 0, 1));
  };
  cross(from.x, to.x, f.halfWidth, to.x > f.halfWidth);
  cross(from.x, to.x, -f.halfWidth, to.x < -f.halfWidth);
  cross(from.y, to.y, 0, to.y < 0);
  cross(from.y, to.y, f.goalLineY, to.y > f.goalLineY);
  return ts.length ? Math.min(...ts) : undefined;
}

/** Un passo di volo del passaggio: vince il primo contatto lungo il segmento percorso. */
export function stepPassBall(s: ActionState, params: Params): void {
  const pass = s.ball.pass;
  if (!pass) return;
  // Oltre la destinazione nessuno l'ha presa: rallenta fino a fermarsi, così si può rincorrere.
  if (dot(sub(pass.target, s.ball.pos), s.ball.vel) <= 0) {
    const speed = Math.max(0, len(s.ball.vel) - params.pass.looseDecel * params.dt);
    s.ball.vel = scale(norm(s.ball.vel), speed);
  }
  const from = s.ball.pos;
  const to = add(from, scale(s.ball.vel, params.dt));
  type Hit = { t: number; who: 'defender' | 'mate' | 'player' | 'out' };
  const hits: Hit[] = [];
  for (const d of s.defenders) {
    if (d.stunnedTicks > 0) continue;
    const t = segmentCircleEntry(d.pos, params.pass.interceptRadius, from, to);
    if (t !== undefined) hits.push({ t, who: 'defender' });
  }
  const r = receiveRadius(s.skills.passing, params);
  const receiver = pass.from === 'mate' ? 'player' : 'mate';
  const tr = segmentCircleEntry(s[receiver].pos, r, from, to);
  if (tr !== undefined) hits.push({ t: tr, who: receiver });
  // Superata la destinazione la palla è libera: può riprenderla anche chi ha calciato,
  // già dal tratto di questo passo che sta oltre la destinazione.
  const d = sub(to, from);
  const l2 = dot(d, d);
  const tLoose = l2 === 0 ? 0 : clamp(dot(sub(pass.target, from), d) / l2, 0, 1);
  if (tLoose < 1) {
    const start = pointAt(from, to, tLoose);
    const t = segmentCircleEntry(s[pass.from].pos, r, start, to);
    if (t !== undefined) hits.push({ t: tLoose + t * (1 - tLoose), who: pass.from });
  }
  const tOut = fieldExit(from, to, params);
  if (tOut !== undefined) hits.push({ t: tOut, who: 'out' });
  // A parità di t vale l'ordine di inserimento: difensore, destinatario, palla libera, uscita.
  const hit = hits.reduce<Hit | undefined>((b, h) => (!b || h.t < b.t ? h : b), undefined);
  if (!hit) {
    s.ball.pos = to;
    return;
  }
  s.ball.pos = pointAt(from, to, hit.t);
  s.ball.vel = { x: 0, y: 0 };
  if (hit.who === 'out') {
    s.outcome = { kind: 'lost', cause: pass.from === 'mate' ? 'return_missed' : 'pass_out' };
    return;
  }
  if (hit.who === 'defender') {
    // Oltre la destinazione non è più un passaggio intercettato: è una palla libera persa.
    if (tLoose < 1 && hit.t >= tLoose) {
      s.outcome = { kind: 'lost', cause: 'loose_ball_lost' };
    } else if (pass.from === 'mate') {
      s.outcome = { kind: 'intercepted', cause: 'return_intercepted' };
    } else {
      s.outcome = {
        kind: 'intercepted',
        cause: pass.laneBlockedAtStart ? 'pass_lane_blocked' : 'pass_slow',
      };
    }
    s.events.push({ type: 'intercepted' });
    return;
  }
  delete s.ball.pass;
  s.ball.owner = hit.who;
  if (hit.who === 'mate') s.mate.holdTicks = params.pass.mateHoldTicks;
  s.events.push({ type: 'received', by: hit.who });
}
