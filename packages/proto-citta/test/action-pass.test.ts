import { describe, expect, it } from 'vitest';
import { createAction, INITIAL_SKILLS, step as simStep } from '../src/sim/action';
import { PARAMS as DEFAULTS, type Params } from '../src/sim/params';
import {
  leadTarget,
  passLaneBlocked,
  passSpeed,
  passWindupTicks,
  receiveRadius,
} from '../src/sim/pass';
import type { ActionState, Skills, TickInput, Vec } from '../src/sim/types';
import { add, dist, norm, scale, sub } from '../src/sim/vec';

// Questi test misurano il passaggio e il suo ritorno: il compagno qui non tira mai.
// La scelta fra tiro e ritorno è coperta in action-mate.test.ts.
const PARAMS: Params = { ...DEFAULTS, mate: { ...DEFAULTS.mate, shootRange: 0 } };
const withParams = (over: Partial<Params>): Params => ({ ...PARAMS, ...over });
const step = (s: ActionState, input: TickInput, params: Params = PARAMS): ActionState =>
  simStep(s, input, params);

const STILL: TickInput = { move: { x: 0, y: 0 } };
const PASS: TickInput = { ...STILL, pass: true };
const PLAYER = { x: 0, y: 15 };
const MATE = { x: -6, y: 18 };

function start(
  opts: { skills?: Partial<Skills>; defenders?: Vec[]; params?: Params } = {},
): ActionState {
  return createAction(
    { player: PLAYER, mate: MATE, defenders: opts.defenders ?? [] },
    { ...INITIAL_SKILLS, ...opts.skills },
    opts.params ?? PARAMS,
  );
}

const has = (s: ActionState, type: string) => s.events.some((e) => e.type === type);

/** Avanza finché compare l'evento, l'esito o finiscono i tick; ritorna lo stato di quel tick. */
function until(
  s: ActionState,
  type: string,
  input: TickInput = STILL,
  params: Params = PARAMS,
  max = 400,
): ActionState {
  for (let i = 0; i < max && !s.outcome; i++) {
    s = step(s, input, params);
    if (has(s, type)) return s;
  }
  return s;
}

describe('pass', () => {
  it('a free pass is received and comes back to a player who waits', () => {
    let s = until(step(start(), PASS), 'received');
    expect(s.events).toContainEqual({ type: 'received', by: 'mate' });
    expect(s.ball.owner).toBe('mate');
    s = until(s, 'received');
    expect(s.events).toContainEqual({ type: 'received', by: 'player' });
    expect(s.ball.owner).toBe('player');
    expect(s.ball.pass).toBeUndefined();
    expect(s.outcome).toBeUndefined();
  });

  it('the ball leaves after the windup, shorter with more passing', () => {
    for (const passing of [0, 100]) {
      let s = step(start({ skills: { passing } }), PASS);
      expect(s.events).toEqual([{ type: 'windup', by: 'player' }]);
      const tapTick = s.tick;
      s = until(s, 'pass');
      expect(s.tick - tapTick).toBe(passWindupTicks(passing));
      expect(s.ball.owner).toBe('none');
    }
    expect(passWindupTicks(100)).toBeLessThan(passWindupTicks(0));
  });

  it('the joystick is ignored until the recovery ends', () => {
    let s = step(start(), PASS);
    const locked = passWindupTicks(INITIAL_SKILLS.passing) + PARAMS.pass.recoverTicks;
    const run: TickInput = { move: { x: 1, y: 0 } };
    for (let i = 0; i < locked; i++) {
      s = step(s, run);
      expect(Math.hypot(s.player.vel.x, s.player.vel.y)).toBe(0);
    }
    s = step(s, run);
    expect(s.player.vel.x).toBeGreaterThan(0);
  });

  it('a faster pass with more skill', () => {
    const speedOf = (passing: number) => {
      const s = until(step(start({ skills: { passing } }), PASS), 'pass');
      return Math.hypot(s.ball.vel.x, s.ball.vel.y);
    };
    expect(speedOf(0)).toBeCloseTo(PARAMS.pass.speedAt0, 9);
    expect(speedOf(100)).toBeCloseTo(PARAMS.pass.speedAt100, 9);
  });

  it('a defender already on the lane at the tap intercepts: lane blocked', () => {
    // Difensore fermo: l'intercetto deve venire da questo passaggio, non dal ritorno del compagno.
    const p = withParams({ defender: { ...PARAMS.defender, speed: 0 } });
    const s0 = start({ defenders: [{ x: -3, y: 16.5 }], params: p });
    expect(passLaneBlocked(s0, s0.ball.pos, s0.mate.pos, p)).toBe(true);
    const s = until(step(s0, PASS, p), 'never', STILL, p);
    expect(s.outcome).toEqual({ kind: 'intercepted', cause: 'pass_lane_blocked' });
    expect(has(s, 'intercepted')).toBe(true);
    expect(s.events.some((e) => e.type === 'received')).toBe(false);
    expect(s.mate.holdTicks).toBe(0);
  });

  it('a defender who runs onto the lane during the flight intercepts: slow pass', () => {
    // Marca il compagno, fuori dalla linea; quando parte la palla le corre incontro.
    const run = (passing: number) => {
      const s0 = start({ skills: { passing }, defenders: [{ x: -8, y: 17 }] });
      expect(passLaneBlocked(s0, s0.ball.pos, s0.mate.pos, PARAMS)).toBe(false);
      const kicked = until(step(s0, PASS), 'pass');
      expect(kicked.ball.pass?.laneBlockedAtStart).toBe(false);
      const end = until(kicked, 'received');
      // Il difensore si è mosso da solo: nessuno lo ha spostato.
      expect(dist(end.defenders[0]!.pos, { x: -8, y: 17 })).toBeGreaterThan(1);
      return end;
    };
    for (const passing of [0, 40]) {
      const s = run(passing);
      expect(s.outcome).toEqual({ kind: 'intercepted', cause: 'pass_slow' });
      expect(has(s, 'intercepted')).toBe(true);
    }
    // Stessa situazione, palla più veloce: arriva prima del difensore.
    const fast = run(100);
    expect(fast.outcome).toBeUndefined();
    expect(fast.ball.owner).toBe('mate');
  });

  it('a stunned defender does not intercept', () => {
    let s = start({ defenders: [{ x: -3, y: 16.5 }] });
    s = { ...s, defenders: s.defenders.map((d) => ({ ...d, stunnedTicks: 999 })) };
    expect(passLaneBlocked(s, s.ball.pos, s.mate.pos, PARAMS)).toBe(false);
    s = until(step(s, PASS), 'received');
    expect(s.ball.owner).toBe('mate');
  });

  it('a defender is out of the play until the stun has fully run out', () => {
    // Stesso difensore fermo sulla linea: cambia solo quanti tick resta stordito.
    const still = withParams({ defender: { ...PARAMS.defender, speed: 0 } });
    const run = (stunnedTicks: number) => {
      let s = start({ defenders: [{ x: -3, y: 16.5 }], params: still });
      s = { ...s, defenders: s.defenders.map((d) => ({ ...d, stunnedTicks })) };
      s = step(s, PASS, still);
      while (!s.outcome && s.ball.owner !== 'mate' && s.tick < 300) s = step(s, STILL, still);
      return s;
    };
    const hit = run(1);
    expect(hit.outcome?.kind).toBe('intercepted');
    // Stordito fino al tick dell'intercetto compreso: in quel tick la palla passa ancora.
    const late = run(hit.tick);
    expect(late.tick).toBeGreaterThan(hit.tick);
  });

  it('skill widens the reception: the target is fixed at the tap', () => {
    const run = (passing: number) => {
      let s = step(start({ skills: { passing } }), PASS);
      // Il compagno si sposta di lato rispetto alla linea dopo il tocco.
      const side = norm({ x: MATE.y - PLAYER.y, y: -(MATE.x - PLAYER.x) });
      s = { ...s, mate: { ...s.mate, pos: { x: MATE.x + side.x, y: MATE.y + side.y } } };
      return until(s, 'received');
    };
    expect(receiveRadius(0)).toBeLessThan(1);
    expect(receiveRadius(100)).toBeGreaterThan(1);
    const low = run(0);
    // Mancata: resta libera in campo, l'azione non finisce.
    expect(low.ball.owner).toBe('none');
    expect(low.outcome).toBeUndefined();
    expect(run(100).ball.owner).toBe('mate');
  });

  it('the return pass goes where the player was and does not chase', () => {
    let s = until(step(start(), PASS), 'received');
    s = until(s, 'pass');
    expect(s.ball.pass?.from).toBe('mate');
    const target = { ...s.player.pos };
    expect(s.ball.pass?.target).toEqual(target);
    const dir = norm(s.ball.vel);
    const away: TickInput = { move: { x: 1, y: 0 } };
    for (let i = 0; i < 20 && s.ball.pass && !s.outcome; i++) {
      s = step(s, away);
      if (!s.ball.pass) break;
      const d = norm(s.ball.vel);
      expect(d.x).toBeCloseTo(dir.x, 9);
      expect(d.y).toBeCloseTo(dir.y, 9);
      expect(s.ball.pass.target).toEqual(target);
    }
  });

  it('running to meet the return pass receives it along the way', () => {
    let s = until(step(start(), PASS), 'received');
    s = until(s, 'pass');
    const target = { ...s.ball.pass!.target };
    const kickTick = s.tick;
    const toward = norm({ x: MATE.x - PLAYER.x, y: MATE.y - PLAYER.y });
    const met = until(s, 'received', { move: toward });
    expect(met.events).toContainEqual({ type: 'received', by: 'player' });
    // Ricevuta prima della destinazione fissata e prima di chi aspetta fermo.
    expect(dist(met.ball.pos, target)).toBeGreaterThan(receiveRadius(INITIAL_SKILLS.passing));
    const waited = until(s, 'received');
    expect(met.tick - kickTick).toBeLessThan(waited.tick - kickTick);
  });

  it('stepping aside and coming back onto the path still receives it', () => {
    let s = until(step(start(), PASS), 'received');
    // Di lato mentre il compagno tiene palla: la destinazione si fissa solo quando calcia.
    s = until(s, 'pass', { move: { x: 1, y: 0 } });
    expect(s.ball.pass?.from).toBe('mate');
    const back = norm({ x: s.ball.pos.x - s.player.pos.x, y: s.ball.pos.y - s.player.pos.y });
    s = until(s, 'received', { move: back });
    expect(s.ball.owner).toBe('player');
    expect(s.outcome).toBeUndefined();
  });

  it('turning back after the mate kicks misses the ball, which stays loose', () => {
    let s = until(step(start(), PASS), 'received');
    s = until(s, 'pass', { move: { x: 0, y: 1 } });
    s = until(s, 'received', { move: { x: 0, y: -1 } });
    expect(s.ball.owner).toBe('none');
    expect(s.outcome).toBeUndefined();
  });

  it('a loose return ball is picked up by getting close to it', () => {
    let s = until(step(start(), PASS), 'received');
    s = until(s, 'pass');
    // Spostato a mano accanto alla traiettoria, più avanti: la palla gli passa a portata.
    const ahead = {
      x: s.ball.pos.x + norm(s.ball.vel).x * 9,
      y: s.ball.pos.y + norm(s.ball.vel).y * 9,
    };
    s = { ...s, player: { ...s.player, pos: ahead, vel: { x: 0, y: 0 } } };
    s = until(s, 'received');
    expect(s.ball.owner).toBe('player');
    expect(dist(s.ball.pos, ahead)).toBeLessThanOrEqual(receiveRadius(INITIAL_SKILLS.passing));
  });

  it('a fast pass cannot tunnel through a defender', () => {
    // Passo di 4 m: il difensore a metà dista 2 m dai due estremi, oltre il raggio d'intercetto.
    const p = withParams({ dt: 1 / 10, pass: { ...PARAMS.pass, windupTicksAt0: 0, speedAt0: 40 } });
    const s0 = start({ skills: { passing: 0 }, defenders: [{ x: -10, y: 5 }], params: p });
    let s = until(step(s0, PASS, p), 'pass', STILL, p);
    // Fra due posizioni consecutive della palla, lontano da entrambe.
    const mid = {
      x: s.ball.pos.x + s.ball.vel.x * p.dt * 1.5,
      y: s.ball.pos.y + s.ball.vel.y * p.dt * 1.5,
    };
    s = { ...s, defenders: s.defenders.map((d) => ({ ...d, pos: mid })) };
    expect(dist(mid, s.ball.pos)).toBeGreaterThan(p.pass.interceptRadius);
    s = until(s, 'never', STILL, p);
    expect(s.outcome?.kind).toBe('intercepted');
  });

  it('a receiver beyond the touchline does not save a ball that went out', () => {
    let s = until(step(start(), PASS), 'pass');
    const out = { x: -(PARAMS.field.halfWidth + 1.4), y: 18 };
    s = {
      ...s,
      mate: { ...s.mate, pos: out },
      ball: { ...s.ball, pos: { x: -19.9, y: 18 }, vel: { x: -60, y: 0 } },
    };
    s = until(s, 'never');
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'pass_out' });
    expect(Math.abs(s.ball.pos.x)).toBeCloseTo(PARAMS.field.halfWidth, 9);
  });

  it('the passer can pick up his own pass in the very tick it goes past the target', () => {
    let s = until(step(start(), PASS), 'pass');
    const dir = norm(s.ball.vel);
    const target = s.ball.pass!.target;
    // Compagno sparito, palla un soffio prima della destinazione, giocatore subito oltre.
    s = {
      ...s,
      mate: { ...s.mate, pos: { x: 15, y: 2 } },
      ball: { ...s.ball, pos: { x: target.x - dir.x * 0.01, y: target.y - dir.y * 0.01 } },
      player: {
        ...s.player,
        pos: { x: target.x + dir.x * 0.1, y: target.y + dir.y * 0.1 },
        vel: { x: 0, y: 0 },
      },
    };
    s = step(s, STILL);
    expect(s.events).toContainEqual({ type: 'received', by: 'player' });
  });

  it('no shot and no second pass while the ball is not at the feet', () => {
    let s = until(step(start(), PASS), 'pass');
    for (let i = 0; i < 5; i++) {
      s = step(s, { ...PASS, shoot: { dir: { x: 0, y: 1 }, power: 1, curve: 0 } });
      expect(has(s, 'windup')).toBe(false);
      expect(s.ball.shot).toBeUndefined();
    }
  });

  it('same inputs, same result', () => {
    const play = () => {
      let s = step(start({ defenders: [{ x: 5, y: 20 }] }), PASS);
      for (let i = 0; i < 200; i++) s = step(s, { move: { x: i % 40 < 20 ? 0.5 : -0.5, y: 0 } });
      return s;
    };
    expect(play()).toEqual(play());
  });
});

describe('return pass onto the run', () => {
  const UP: TickInput = { move: { x: 0, y: 1 } };
  const DIAG: TickInput = { move: norm({ x: 1, y: 1 }) };

  /** Passaggio al compagno, poi `before` fino al calcio di ritorno: lo stato del tick del calcio. */
  function returnKick(before: TickInput, opts: Parameters<typeof start>[0] = {}): ActionState {
    let s = until(step(start(opts), PASS), 'received');
    expect(s.events).toContainEqual({ type: 'received', by: 'mate' });
    s = until(s, 'pass', before);
    expect(s.ball.pass?.from).toBe('mate');
    return s;
  }

  it.each([
    ['straight', UP],
    ['diagonal', DIAG],
  ])('a player who keeps running %s gets the ball in stride', (_name, run) => {
    const kick = returnKick(run);
    const target = { ...kick.ball.pass!.target };
    // La destinazione è davanti al giocatore, nel verso della corsa.
    const ahead = { x: target.x - kick.player.pos.x, y: target.y - kick.player.pos.y };
    expect(dist(target, kick.player.pos)).toBeGreaterThan(1);
    expect(norm(ahead).x).toBeCloseTo(norm(kick.player.vel).x, 6);
    expect(norm(ahead).y).toBeCloseTo(norm(kick.player.vel).y, 6);
    const got = until(kick, 'received', run);
    expect(got.events).toContainEqual({ type: 'received', by: 'player' });
    expect(got.outcome).toBeUndefined();
    // Senza fermarsi: la riceve ancora in corsa, vicino al punto scelto dal compagno.
    expect(Math.hypot(got.player.vel.x, got.player.vel.y)).toBeCloseTo(PARAMS.player.speed, 6);
    expect(dist(got.player.pos, target)).toBeLessThan(receiveRadius(INITIAL_SKILLS.passing) + 0.5);
  });

  it('ball and player reach the chosen point at the same time', () => {
    const from = { x: -6, y: 18 };
    const player = { pos: { x: 0, y: 15 }, vel: { x: 0, y: 6 } };
    const speed = passSpeed(INITIAL_SKILLS.passing);
    const target = leadTarget(from, player, speed, PARAMS);
    expect(dist(from, target) / speed).toBeCloseTo(dist(player.pos, target) / 6, 9);
  });

  it('a player who stands still gets it at his feet', () => {
    const kick = returnKick(STILL);
    expect(kick.ball.pass!.target).toEqual(kick.player.pos);
  });

  it('the target is fixed at the kick: the ball does not follow a change of direction', () => {
    let s = returnKick(UP);
    const target = { ...s.ball.pass!.target };
    const dir = norm(s.ball.vel);
    for (let i = 0; i < 40 && s.ball.pass && !s.outcome; i++) {
      s = step(s, { move: { x: -1, y: 0 } });
      if (!s.ball.pass) break;
      expect(s.ball.pass.target).toEqual(target);
      expect(norm(s.ball.vel).x).toBeCloseTo(dir.x, 9);
      expect(norm(s.ball.vel).y).toBeCloseTo(dir.y, 9);
    }
    expect(s.events).not.toContainEqual({ type: 'received', by: 'player' });
  });

  it('a defender on the lane to the meeting point intercepts', () => {
    const free = returnKick(UP);
    const target = free.ball.pass!.target;
    // A metà della linea verso il punto d'incontro, lontano dalla linea verso il giocatore.
    const mid = { x: (free.ball.pos.x + target.x) / 2, y: (free.ball.pos.y + target.y) / 2 };
    const frozen = withParams({ defender: { ...PARAMS.defender, speed: 0, tackleRange: 0 } });
    let s: ActionState = {
      ...free,
      defenders: [
        { pos: mid, vel: { x: 0, y: 0 }, stunnedTicks: 0, pressTicks: 0, tackleTicks: 0 },
      ],
    };
    s = until(s, 'intercepted', UP, frozen);
    expect(s.outcome).toEqual({ kind: 'intercepted', cause: 'return_intercepted' });
  });

  it('the meeting point never leaves the pitch', () => {
    const f = PARAMS.field;
    const speed = passSpeed(INITIAL_SKILLS.passing);
    const right = leadTarget(
      { x: -6, y: 18 },
      { pos: { x: f.halfWidth - 0.2, y: 15 }, vel: { x: 6, y: 0 } },
      speed,
      PARAMS,
    );
    expect(right.x).toBeLessThanOrEqual(f.halfWidth);
    const up = leadTarget(
      { x: -6, y: 18 },
      { pos: { x: 0, y: f.goalLineY - 0.2 }, vel: { x: 0, y: 6 } },
      speed,
      PARAMS,
    );
    expect(up.y).toBeLessThanOrEqual(f.goalLineY);
  });

  it('a ball no faster than the runner still meets him when he runs towards it', () => {
    const player = { pos: { x: 0, y: 15 }, vel: { x: 6, y: 0 } };
    const from = { x: 6, y: 18 };
    for (const speed of [6, 4]) {
      const target = leadTarget(from, player, speed, PARAMS);
      expect(target.x).toBeGreaterThan(0);
      // Il primo incontro, non quello tardivo dopo che il giocatore ha superato la palla.
      expect(target.x).toBeLessThan(from.x);
      expect(dist(from, target) / speed).toBeCloseTo(dist(player.pos, target) / 6, 9);
    }
  });

  it('a ball slower than the runner falls back to his feet', () => {
    const player = { pos: { x: 0, y: 15 }, vel: { x: 0, y: 6 } };
    expect(leadTarget({ x: 0, y: 5 }, player, 5, PARAMS)).toEqual(player.pos);
  });
});

describe('a missed pass slows down and can be chased', () => {
  const UP: TickInput = { move: { x: 0, y: 1 } };
  const speedOf = (s: ActionState) => Math.hypot(s.ball.vel.x, s.ball.vel.y);
  const past = (s: ActionState) =>
    (s.ball.pass!.target.x - s.ball.pos.x) * s.ball.vel.x +
      (s.ball.pass!.target.y - s.ball.pos.y) * s.ball.vel.y <=
    0;

  /** Ritorno del compagno calciato sulla corsa in avanti: lo stato del tick del calcio. */
  function returnKick(opts: Parameters<typeof start>[0] = {}): ActionState {
    let s = until(step(start(opts), PASS), 'received');
    s = until(s, 'pass', UP);
    expect(s.ball.pass?.from).toBe('mate');
    return s;
  }

  /** Giocatore fermo dopo il calcio: la palla supera il punto e resta libera fino a fermarsi. */
  function missAndStop(): ActionState {
    let s = returnKick();
    for (let i = 0; i < 400 && !s.outcome && speedOf(s) > 0; i++) s = step(s, STILL);
    return s;
  }

  it('full speed up to the target, then it loses looseDecel every second', () => {
    let s = returnKick();
    const full = passSpeed(PARAMS.mate.passing);
    const dir = norm(s.ball.vel);
    let slowed = 0;
    for (let i = 0; i < 200 && speedOf(s) > 0; i++) {
      const wasPast = past(s);
      const before = speedOf(s);
      s = step(s, STILL);
      if (!wasPast) {
        expect(speedOf(s)).toBeCloseTo(full, 9);
        continue;
      }
      slowed++;
      expect(speedOf(s)).toBeCloseTo(Math.max(0, before - PARAMS.pass.looseDecel * PARAMS.dt), 9);
      if (speedOf(s) > 0) {
        expect(norm(s.ball.vel).x).toBeCloseTo(dir.x, 9);
        expect(norm(s.ball.vel).y).toBeCloseTo(dir.y, 9);
      }
    }
    expect(slowed).toBe(Math.ceil(full / (PARAMS.pass.looseDecel * PARAMS.dt)));
  });

  it('it stops on the pitch and the action stays open', () => {
    let s = missAndStop();
    const target = s.ball.pass!.target;
    const full = passSpeed(PARAMS.mate.passing);
    expect(s.outcome).toBeUndefined();
    expect(s.ball.owner).toBe('none');
    // Spazio di frenata: v² / 2a, a meno di un passo.
    expect(dist(s.ball.pos, target)).toBeCloseTo((full * full) / (2 * PARAMS.pass.looseDecel), 0);
    const at = { ...s.ball.pos };
    for (let i = 0; i < 120; i++) s = step(s, STILL);
    expect(s.ball.pos).toEqual(at);
    expect(s.outcome).toBeUndefined();
  });

  it('the player who missed it runs after it and gets it back, with the same reception radius', () => {
    let s = returnKick();
    let closest = Infinity;
    for (let i = 0; i < 600 && !s.outcome && s.ball.owner !== 'player'; i++) {
      const chase = past(s)
        ? norm({ x: s.ball.pos.x - s.player.pos.x, y: s.ball.pos.y - s.player.pos.y })
        : { x: 0, y: 0 };
      s = step(s, { move: chase });
      if (s.ball.pass) closest = Math.min(closest, dist(s.ball.pos, s.player.pos));
    }
    expect(s.events).toContainEqual({ type: 'received', by: 'player' });
    expect(s.outcome).toBeUndefined();
    expect(closest).toBeGreaterThan(receiveRadius(INITIAL_SKILLS.passing));
  });

  it("the player's own missed pass slows down too and he can pick it up", () => {
    let s = until(step(start(), PASS), 'pass');
    s = { ...s, mate: { ...s.mate, pos: { x: 15, y: 2 } } };
    for (let i = 0; i < 400 && !s.outcome && speedOf(s) > 0; i++) s = step(s, STILL);
    expect(s.outcome).toBeUndefined();
    expect(speedOf(s)).toBe(0);
    for (let i = 0; i < 600 && s.ball.owner !== 'player'; i++) {
      s = step(s, {
        move: norm({ x: s.ball.pos.x - s.player.pos.x, y: s.ball.pos.y - s.player.pos.y }),
      });
    }
    expect(s.events).toContainEqual({ type: 'received', by: 'player' });
  });

  it('a defender who gets to the stopped ball first wins it', () => {
    const stopped = missAndStop();
    const near = { x: stopped.ball.pos.x + 3, y: stopped.ball.pos.y };
    let s: ActionState = {
      ...stopped,
      defenders: [
        { pos: near, vel: { x: 0, y: 0 }, stunnedTicks: 0, pressTicks: 0, tackleTicks: 0 },
      ],
    };
    s = until(s, 'intercepted');
    // Palla libera e ferma: non è un intercetto del passaggio.
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'loose_ball_lost' });
  });

  it('a ball that reaches the line before stopping is still lost', () => {
    let s = returnKick();
    // Già oltre la destinazione, a mezzo metro dalla linea laterale e ancora veloce.
    const x = PARAMS.field.halfWidth - 0.5;
    s = { ...s, ball: { ...s.ball, pos: { x, y: 20 }, vel: { x: 8, y: 0 } } };
    expect(past(s)).toBe(true);
    s = until(s, 'never', STILL);
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'return_missed' });
    expect(s.ball.pos.x).toBeCloseTo(PARAMS.field.halfWidth, 9);
  });
});

describe('the mate chooses when to give it back', () => {
  const FROZEN = withParams({ defender: { ...PARAMS.defender, speed: 0, tackleRange: 0 } });
  const still = (pos: Vec) => ({
    pos,
    vel: { x: 0, y: 0 },
    stunnedTicks: 0,
    pressTicks: 0,
    tackleTicks: 0,
  });
  /** Il compagno ha appena ricevuto; da qui si aggiunge un difensore fermo dove serve. */
  function mateHasIt(defender?: Vec): ActionState {
    const s = until(step(start({ params: FROZEN }), PASS, FROZEN), 'received', STILL, FROZEN);
    expect(s.ball.owner).toBe('mate');
    return defender ? { ...s, defenders: [still(defender)] } : s;
  }
  const ON_LANE = { x: (PLAYER.x + MATE.x) / 2, y: (PLAYER.y + MATE.y) / 2 };

  it('with a free lane he kicks after the minimum hold, half a second', () => {
    const got = mateHasIt();
    const kick = until(got, 'pass', STILL, FROZEN);
    expect(kick.ball.pass?.from).toBe('mate');
    expect(kick.tick - got.tick).toBe(PARAMS.pass.mateHoldTicks);
    expect(PARAMS.pass.mateHoldTicks).toBe(30);
  });

  it('with a defender on the lane he keeps the ball: no forced pass', () => {
    let s = mateHasIt(ON_LANE);
    for (let i = 0; i < 300; i++) {
      s = step(s, STILL, FROZEN);
      expect(has(s, 'pass')).toBe(false);
      expect(s.ball.owner).toBe('mate');
    }
    expect(s.outcome).toBeUndefined();
    expect(s.mate.holdTicks).toBe(0);
  });

  it('a lane that was closed opens when the player moves: he kicks on that tick', () => {
    const got = mateHasIt(ON_LANE);
    const side: TickInput = { move: { x: 1, y: 0 } };
    // Fermo per un secondo: linea chiusa, il compagno aspetta oltre il minimo.
    let s = got;
    for (let i = 0; i < 60; i++) s = step(s, STILL, FROZEN);
    expect(s.ball.owner).toBe('mate');
    let prev = s;
    for (let i = 0; i < 300 && !has(s, 'pass'); i++) {
      prev = s;
      s = step(s, side, FROZEN);
    }
    expect(s.ball.pass?.from).toBe('mate');
    expect(s.ball.pass?.laneBlockedAtStart).toBe(false);
    const d = s.defenders[0]!.pos;
    // Al calcio la linea è appena fuori dal raggio d'intercetto; un tick prima era dentro.
    const lane = (st: ActionState) => {
      const from = st.ball.owner === 'mate' ? st.ball.pos : prev.ball.pos;
      const to = leadTarget(from, st.player, passSpeed(PARAMS.mate.passing), FROZEN);
      return passLaneBlocked({ ...st, defenders: [still(d)] }, from, to, FROZEN);
    };
    expect(lane(prev)).toBe(true);
    expect(passLaneBlocked(s, prev.ball.pos, s.ball.pass!.target, FROZEN)).toBe(false);
  });

  it('a defender who steps onto the lane during the flight still intercepts', () => {
    const kick = until(mateHasIt(), 'pass', STILL, FROZEN);
    const t = kick.ball.pass!.target;
    const mid = { x: (kick.ball.pos.x + t.x) / 2, y: (kick.ball.pos.y + t.y) / 2 };
    const s = until({ ...kick, defenders: [still(mid)] }, 'intercepted', STILL, FROZEN);
    expect(s.outcome).toEqual({ kind: 'intercepted', cause: 'return_intercepted' });
  });
});

describe('the mate can be tackled while he holds the ball', () => {
  const frozen = (pass: Partial<Params['pass']> = {}) =>
    withParams({
      defender: { ...PARAMS.defender, speed: 0 },
      pass: { ...PARAMS.pass, ...pass },
    });
  const still = (pos: Vec) => ({
    pos,
    vel: { x: 0, y: 0 },
    stunnedTicks: 0,
    pressTicks: 0,
    tackleTicks: 0,
  });
  /** Il compagno ha appena ricevuto; `place` mette un difensore fermo rispetto alla palla tenuta. */
  function mateHasIt(p: Params, place?: (ball: Vec, toPlayer: Vec) => Vec): ActionState {
    const s = until(step(start({ params: p }), PASS, p), 'received', STILL, p);
    expect(s.ball.owner).toBe('mate');
    if (!place) return s;
    const toPlayer = norm(sub(s.player.pos, s.mate.pos));
    const ball = add(s.mate.pos, scale(toPlayer, p.pass.mateBallOffset));
    return { ...s, defenders: [still(place(ball, toPlayer))] };
  }
  const behind = (d: number) => (ball: Vec, toPlayer: Vec) => add(ball, scale(toPlayer, -d));

  it('a defender on the ball for tackleDelayTicks takes it: the action is lost', () => {
    const p = frozen();
    const got = mateHasIt(p, (ball) => ball);
    const s = until(got, 'never', STILL, p);
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'mate_tackled' });
    expect(has(s, 'tackle')).toBe(true);
    expect(has(s, 'pass')).toBe(false);
    expect(s.tick - got.tick).toBe(PARAMS.defender.tackleDelayTicks);
    expect(s.ball.owner).toBe('mate');
  });

  it('just outside the tackle range nobody takes it', () => {
    const p = frozen({ mateHoldTicks: 600 });
    let s = mateHasIt(p, behind(PARAMS.defender.tackleRange + 0.05));
    for (let i = 0; i < 300; i++) s = step(s, STILL, p);
    expect(s.outcome).toBeUndefined();
    expect(s.ball.owner).toBe('mate');
    expect(s.defenders[0]!.tackleTicks).toBe(0);
  });

  it('a pass that leaves before the tackle completes is safe', () => {
    // A portata della palla ma fuori dalla linea: il compagno calcia prima dei tick del contrasto.
    const hold = PARAMS.defender.tackleDelayTicks - 4;
    const p = frozen({ mateHoldTicks: hold });
    const got = mateHasIt(p, behind(PARAMS.defender.tackleRange - 0.05));
    const kick = until(got, 'pass', STILL, p);
    expect(kick.ball.pass?.from).toBe('mate');
    expect(kick.tick - got.tick).toBe(hold);
    const end = until(kick, 'received', STILL, p);
    expect(end.ball.owner).toBe('player');
    expect(end.outcome).toBeUndefined();
    expect(end.defenders[0]!.tackleTicks).toBe(0);
  });

  it('the range is measured on the ball of this tick, while the player moves around', () => {
    const p = frozen({ mateHoldTicks: 600 });
    let s = mateHasIt(p, behind(PARAMS.defender.tackleRange - 0.02));
    const side: TickInput = { move: norm({ x: 1, y: 1 }) };
    let counted = 0;
    for (let i = 0; i < 120 && !s.outcome; i++) {
      s = step(s, side, p);
      const d = s.defenders[0]!;
      const inRange = dist(d.pos, s.ball.pos) <= PARAMS.defender.tackleRange;
      expect(d.tackleTicks > 0).toBe(inRange);
      if (inRange) counted++;
    }
    expect(counted).toBeGreaterThan(0);
  });

  it('a stunned defender on the ball does not tackle', () => {
    const p = frozen({ mateHoldTicks: 600 });
    const got = mateHasIt(p, (ball) => ball);
    let s: ActionState = {
      ...got,
      defenders: got.defenders.map((d) => ({ ...d, stunnedTicks: 100000 })),
    };
    for (let i = 0; i < 60; i++) s = step(s, STILL, p);
    expect(s.outcome).toBeUndefined();
  });

  it('with the real defender, a mate who waits too long loses the ball', () => {
    // Attesa lunghissima al posto di una linea chiusa: il difensore pressa, affonda e contrasta.
    const p = withParams({ pass: { ...PARAMS.pass, mateHoldTicks: 600 } });
    const s0 = createAction(
      { player: { x: 0, y: 12 }, mate: { x: -7, y: 17 }, defenders: [{ x: 0, y: 17 }] },
      INITIAL_SKILLS,
      p,
    );
    const got = until(step(s0, PASS, p), 'received', STILL, p);
    expect(got.ball.owner).toBe('mate');
    const s = until(got, 'never', STILL, p, 900);
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'mate_tackled' });
    const waited = s.tick - got.tick;
    expect(waited).toBeGreaterThan(PARAMS.pass.mateHoldTicks + PARAMS.defender.tackleDelayTicks);
    expect(waited).toBeLessThan(180);
  });
});
