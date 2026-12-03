import { describe, expect, it } from 'vitest';
import { ballOffset, createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { isShielded } from '../src/sim/defender';
import { resolveDribble } from '../src/sim/dribble';
import { PARAMS, withParams, type Params } from '../src/sim/params';
import type { ActionState, Skills, TickInput, Vec } from '../src/sim/types';
import { dist, dot, len, norm, sub } from '../src/sim/vec';

const STILL: TickInput = { move: { x: 0, y: 0 } };
const DRIBBLE: TickInput = { ...STILL, dribble: true };
const PLAYER = { x: 0, y: 15 };
const FROZEN = withParams({ defender: { ...PARAMS.defender, speed: 0 } });

function start(
  opts: { skills?: Partial<Skills>; defenders?: Vec[]; params?: Params; player?: Vec } = {},
): ActionState {
  return createAction(
    { player: opts.player ?? PLAYER, mate: { x: -12, y: 8 }, defenders: opts.defenders ?? [] },
    { ...INITIAL_SKILLS, ...opts.skills },
    opts.params ?? PARAMS,
  );
}

/** Difensore dal lato della porta, a `d` metri dalla palla (il giocatore guarda la porta). */
function ahead(d: number, skills: Partial<Skills> = {}): Vec {
  const off = ballOffset({ ...INITIAL_SKILLS, ...skills }, PARAMS);
  return { x: PLAYER.x, y: PLAYER.y + off + d };
}

const tackled = (s: ActionState) => s.events.some((e) => e.type === 'tackle');

/** Avanza fino al passo del contrasto (o alla fine dell'azione, o di `ticks`). */
function untilTackle(
  s: ActionState,
  ticks: number,
  input: TickInput = STILL,
  params: Params = PARAMS,
): ActionState {
  for (let i = 0; i < ticks && !s.outcome && !tackled(s); i++) s = step(s, input, params);
  return s;
}

const dribbleEvent = (s: ActionState) =>
  s.events.find((e) => e.type === 'dribble') as { result: string } | undefined;

function run(
  s: ActionState,
  ticks: number,
  input: TickInput | ((s: ActionState) => TickInput) = STILL,
  params: Params = PARAMS,
): ActionState {
  for (let i = 0; i < ticks && !s.outcome; i++) {
    s = step(s, typeof input === 'function' ? input(s) : input, params);
  }
  return s;
}

describe('defender pressing', () => {
  it('closes in and tackles a still player', () => {
    const s = untilTackle(start({ defenders: [{ x: 0, y: 19 }] }), 120);
    expect(tackled(s)).toBe(true);
    expect(s.tick).toBeLessThan(120);
  });

  it('holds the pressing distance before closing in', () => {
    let s = start({ defenders: [{ x: 3, y: 20 }] });
    let pressing = 0;
    while (pressing < PARAMS.defender.closeInAfterTicks - 1) {
      s = step(s, STILL);
      pressing = s.defenders[0]!.pressTicks;
      expect(s.tick).toBeLessThan(200);
    }
    const d = s.defenders[0]!;
    expect(dist(d.pos, s.ball.pos)).toBeCloseTo(PARAMS.defender.pressDistance, 5);
    // Sta fra la palla e la porta.
    expect(d.pos.x).toBeCloseTo(0, 5);
    expect(d.pos.y).toBeGreaterThan(s.ball.pos.y);
    expect(s.outcome).toBeUndefined();
  });

  it('stops pressing when the ball gets away and starts over', () => {
    let s = run(start({ defenders: [ahead(2.2)] }), 20);
    expect(s.defenders[0]!.pressTicks).toBe(20);
    s = {
      ...s,
      defenders: s.defenders.map((d) => ({ ...d, pos: { x: 0, y: d.pos.y + 6 } })),
    };
    s = step(s, STILL);
    expect(s.defenders[0]!.pressTicks).toBe(0);
  });

  it('low control means ball far, high control means closed down', () => {
    const cause = (control: number) =>
      untilTackle(start({ skills: { control }, defenders: [{ x: 0, y: 24 }] }), 300, {
        move: { x: 0, y: 1 },
      }).ball.loose?.cause;
    expect(cause(0)).toBe('tackled_ball_far');
    expect(cause(100)).toBe('tackled_closed_down');
  });

  it('the tackle needs consecutive ticks in range: leaving resets the count', () => {
    const s0 = start({ defenders: [ahead(0.5)], params: FROZEN });
    const s = run(s0, PARAMS.defender.tackleDelayTicks - 1, STILL, FROZEN);
    expect(s.outcome).toBeUndefined();
    expect(s.defenders[0]!.tackleTicks).toBe(PARAMS.defender.tackleDelayTicks - 1);
    const away = { ...s, defenders: s.defenders.map((d) => ({ ...d, pos: { x: 0, y: 25 } })) };
    expect(step(away, STILL, FROZEN).defenders[0]!.tackleTicks).toBe(0);
    expect(tackled(step(s, STILL, FROZEN))).toBe(true);
  });

  it('a stunned defender neither moves nor tackles, then recovers', () => {
    let s = start({ defenders: [ahead(0.5)] });
    s = { ...s, defenders: s.defenders.map((d) => ({ ...d, stunnedTicks: 30 })) };
    const at = { ...s.defenders[0]!.pos };
    s = run(s, 30);
    expect(s.outcome).toBeUndefined();
    expect(s.defenders[0]!.pos).toEqual(at);
    expect(s.defenders[0]!.stunnedTicks).toBe(0);
    expect(tackled(untilTackle(s, 120))).toBe(true);
  });

  it('does not tackle while the ball is not at the player foot', () => {
    let s = start({ defenders: [ahead(0.5)], params: FROZEN });
    s = { ...s, ball: { ...s.ball, owner: 'mate' }, mate: { ...s.mate, holdTicks: 999 } };
    s = run(s, 60, STILL, FROZEN);
    expect(s.outcome).toBeUndefined();
    expect(s.defenders[0]!.tackleTicks).toBe(0);
  });
});

describe('shielding with the body', () => {
  // Controllo 100: palla a 0,6 m. Difensore a 0,5 m dal giocatore, di lato: è a portata della palla.
  const skills = { control: 100 };
  const SIDE = { x: 0.5, y: PLAYER.y };

  it('a defender behind the body is in range but cannot tackle', () => {
    const s0 = start({ skills, defenders: [SIDE], params: FROZEN });
    expect(dist(SIDE, s0.ball.pos)).toBeLessThan(PARAMS.defender.tackleRange);
    expect(isShielded(s0.defenders[0]!.pos, s0, PARAMS)).toBe(true);
    const s = run(s0, 120, STILL, FROZEN);
    expect(s.outcome).toBeUndefined();
    expect(s.defenders[0]!.tackleTicks).toBe(0);
  });

  it('the same distance from the open side is a tackle', () => {
    const open = { x: 0.3, y: PLAYER.y + 0.4 };
    const s0 = start({ skills, defenders: [open], params: FROZEN });
    expect(isShielded(s0.defenders[0]!.pos, s0, PARAMS)).toBe(false);
    expect(tackled(untilTackle(s0, 120, STILL, FROZEN))).toBe(true);
  });

  it('never moves faster than its speed, not even around the body', () => {
    const maxStep = PARAMS.defender.speed * PARAMS.dt;
    // Dietro le spalle, di lato e appena fuori dal corpo.
    for (const from of [
      { x: 0, y: 12 },
      { x: 0.3, y: 14.3 },
      { x: -2, y: 15 },
    ]) {
      let s = start({ defenders: [from] });
      s = { ...s, defenders: s.defenders.map((d) => ({ ...d, pressTicks: 999 })) };
      for (let i = 0; i < 200 && !s.outcome; i++) {
        const before = s.defenders[0]!.pos;
        s = step(s, STILL);
        expect(dist(s.defenders[0]!.pos, before)).toBeLessThanOrEqual(maxStep + 1e-9);
      }
      expect(s.outcome?.kind).toBe('lost');
    }
  });

  it('a defender overlapping the player steps out at its own speed', () => {
    const maxStep = PARAMS.defender.speed * PARAMS.dt;
    let s = start({ defenders: [{ ...PLAYER }] });
    for (let i = 0; i < 30 && !s.outcome; i++) {
      const before = s.defenders[0]!.pos;
      s = step(s, STILL);
      const now = s.defenders[0]!.pos;
      expect(Number.isFinite(now.x) && Number.isFinite(now.y)).toBe(true);
      expect(dist(now, before)).toBeLessThanOrEqual(maxStep + 1e-9);
    }
    expect(dist(s.defenders[0]!.pos, s.player.pos)).toBeGreaterThanOrEqual(
      PARAMS.defender.bodyRadius - 1e-9,
    );
  });

  it('control widens the covered side', () => {
    // 80° dalla palla: scoperto con controllo 0, coperto con controllo 100.
    const at = (s: ActionState): Vec => {
      const a = (80 * Math.PI) / 180;
      return { x: s.player.pos.x + Math.sin(a), y: s.player.pos.y + Math.cos(a) };
    };
    const low = start({ skills: { control: 0 } });
    const high = start({ skills: { control: 100 } });
    expect(isShielded(at(low), low, PARAMS)).toBe(false);
    expect(isShielded(at(high), high, PARAMS)).toBe(true);
  });

  it('the defender cannot run through the player: it has to go around', () => {
    // Parte dietro le spalle, la palla è dall'altra parte del corpo.
    let s = start({ defenders: [{ x: 0, y: 12 }] });
    s = { ...s, defenders: s.defenders.map((d) => ({ ...d, pressTicks: 999 })) };
    let min = Infinity;
    for (let i = 0; i < 200 && !s.outcome; i++) {
      s = step(s, STILL);
      min = Math.min(min, dist(s.defenders[0]!.pos, s.player.pos));
    }
    expect(min).toBeGreaterThanOrEqual(PARAMS.defender.bodyRadius - 1e-9);
    // Girando attorno arriva comunque sulla palla.
    expect(s.outcome?.kind).toBe('lost');
  });

  it('turning the back keeps the ball longer than standing still', () => {
    const ticksToLoss = (input: TickInput) => {
      const s = untilTackle(start({ defenders: [{ x: 0, y: 19 }] }), 600, input);
      expect(tackled(s)).toBe(true);
      return s.tick;
    };
    // Si gira verso la propria metà campo, quasi sul posto: il corpo resta fra il difensore e la palla.
    expect(ticksToLoss({ move: { x: 0, y: -0.1 } })).toBeGreaterThan(ticksToLoss(STILL));
  });
});

describe('dribble', () => {
  it('too early: the defender is still far and is not stunned', () => {
    const s0 = start({ defenders: [ahead(5)], params: FROZEN });
    expect(resolveDribble(s0, PARAMS)).toBe('early');
    const s = step(s0, DRIBBLE, FROZEN);
    expect(dribbleEvent(s)?.result).toBe('early');
    expect(s.defenders[0]!.stunnedTicks).toBe(0);
    expect(s.player.lastDribble).toEqual({ result: 'early', tick: 1 });
  });

  it('too late: the defender is already on the ball', () => {
    const s = step(start({ defenders: [ahead(0.8)], params: FROZEN }), DRIBBLE, FROZEN);
    expect(dribbleEvent(s)?.result).toBe('late');
    expect(s.defenders[0]!.stunnedTicks).toBe(0);
    expect(s.player.lastDribble?.result).toBe('late');
  });

  it('in the window: the defender is beaten and stunned', () => {
    const s = step(start({ defenders: [ahead(1.8)] }), DRIBBLE);
    expect(dribbleEvent(s)?.result).toBe('beaten');
    expect(s.defenders[0]!.stunnedTicks).toBe(PARAMS.defender.recoverTicks);
    expect(PARAMS.defender.recoverTicks).toBe(45);
    expect(s.player.lastDribble).toBeUndefined();
  });

  it('skill widens the window', () => {
    const at = (dribbling: number) =>
      resolveDribble(start({ skills: { dribbling }, defenders: [ahead(3.0)] }), PARAMS);
    expect(at(0)).toBe('early');
    expect(at(100)).toBe('beaten');
  });

  it('measures the nearest defender who is still standing', () => {
    let s = start({ defenders: [ahead(1.8), ahead(5)] });
    expect(resolveDribble(s, PARAMS)).toBe('beaten');
    s = { ...s, defenders: s.defenders.map((d, i) => (i ? d : { ...d, stunnedTicks: 20 })) };
    expect(resolveDribble(s, PARAMS)).toBe('early');
    expect(resolveDribble(start(), PARAMS)).toBe('early');
  });

  it('bursts along the joystick for the burst ticks, whatever the result', () => {
    const p = PARAMS.player;
    const side: TickInput = { move: { x: 1, y: 0 }, dribble: true };
    for (const d of [5, 1.8, 0.8]) {
      let s = step(start({ defenders: [ahead(d)], params: FROZEN }), side, FROZEN);
      for (let i = 0; i < p.dribbleBurstTicks; i++) {
        expect(s.player.vel.x).toBeCloseTo(p.dribbleBurstSpeed, 9);
        expect(s.player.vel.y).toBeCloseTo(0, 9);
        // Durante lo scatto il joystick non cambia la direzione.
        s = step(s, { move: { x: 0, y: -1 } }, FROZEN);
      }
      expect(len(s.player.vel)).toBeLessThan(p.dribbleBurstSpeed);
    }
  });

  it('with the joystick released it bursts sideways to the defender', () => {
    const s = step(start({ defenders: [ahead(1.8)] }), DRIBBLE);
    const toDefender = norm(sub(s.defenders[0]!.pos, PLAYER));
    expect(len(s.player.vel)).toBeCloseTo(PARAMS.player.dribbleBurstSpeed, 9);
    expect(dot(norm(s.player.vel), toDefender)).toBeCloseTo(0, 9);
  });

  it('is ignored during the burst and the cooldown, then works again', () => {
    const p = PARAMS.player;
    let s = step(start({ defenders: [ahead(5)], params: FROZEN }), DRIBBLE, FROZEN);
    const locked = p.dribbleBurstTicks + p.dribbleCooldownTicks;
    for (let i = 1; i < locked; i++) {
      s = step(s, DRIBBLE, FROZEN);
      expect(dribbleEvent(s)).toBeUndefined();
    }
    s = step(s, DRIBBLE, FROZEN);
    expect(dribbleEvent(s)).toBeDefined();
  });

  it('a kick started during the burst brakes the body and leaves the defender stunned', () => {
    const side: TickInput = { move: { x: 1, y: 0 }, dribble: true };
    for (const gesture of [
      { ...STILL, pass: true },
      { ...STILL, shoot: { dir: { x: 0, y: 1 }, power: 1, curve: 0 } },
    ] satisfies TickInput[]) {
      let s = step(start({ defenders: [ahead(1.8)] }), side);
      expect(s.defenders[0]!.stunnedTicks).toBe(PARAMS.defender.recoverTicks);
      s = run(s, 3);
      const stunned = s.defenders[0]!.stunnedTicks;
      let speed = len(s.player.vel);
      s = step(s, gesture);
      expect(s.player.dribbleTicks).toBe(0);
      expect(s.player.dribbleCooldown).toBeGreaterThan(0);
      expect(s.defenders[0]!.stunnedTicks).toBe(stunned - 1);
      // Frena un po' per tick fino a fermarsi: nessun arresto di colpo.
      const maxDrop = PARAMS.player.dribbleBurstSpeed / 10;
      let ticks = 0;
      while (len(s.player.vel) > 0 && ticks < 60) {
        const drop = speed - len(s.player.vel);
        expect(drop).toBeGreaterThan(0);
        expect(drop).toBeLessThan(maxDrop);
        speed = len(s.player.vel);
        s = step(s, STILL);
        ticks++;
      }
      expect(ticks).toBeGreaterThan(10);
    }
  });

  it('is ignored without the ball and during a kick', () => {
    let s = start({ defenders: [ahead(1.8)], params: FROZEN });
    const kicking = step(s, { ...STILL, pass: true }, FROZEN);
    const during = step(kicking, DRIBBLE, FROZEN);
    expect(dribbleEvent(during)).toBeUndefined();
    expect(during.player.dribbleTicks).toBe(0);
    s = { ...s, ball: { ...s.ball, owner: 'mate' }, mate: { ...s.mate, holdTicks: 999 } };
    const free = step(s, DRIBBLE, FROZEN);
    expect(dribbleEvent(free)).toBeUndefined();
    expect(free.defenders[0]!.stunnedTicks).toBe(0);
  });

  it('a failed dribble is blamed for the tackle that follows', () => {
    // Scatto corto e lento: il difensore resta addosso (con lo scatto pieno il giocatore scappa).
    const p = withParams({
      player: { ...PARAMS.player, dribbleBurstSpeed: 2, dribbleBurstTicks: 4 },
    });
    let s = start({ defenders: [ahead(0.8)], params: p });
    s = { ...s, defenders: s.defenders.map((d) => ({ ...d, pressTicks: 999 })) };
    s = step(s, DRIBBLE, p);
    expect(dribbleEvent(s)?.result).toBe('late');
    s = run(s, PARAMS.dribble.blameWindowTicks, STILL, p);
    expect(s.outcome).toEqual({ kind: 'lost', cause: 'dribble_late' });
  });

  it('an early dribble is blamed too', () => {
    const p = withParams({
      player: { ...PARAMS.player, dribbleBurstSpeed: 2, dribbleBurstTicks: 4 },
      dribble: { ...PARAMS.dribble, blameWindowTicks: 400 },
    });
    let s = step(start({ defenders: [ahead(5)], params: p }), DRIBBLE, p);
    expect(dribbleEvent(s)?.result).toBe('early');
    s = untilTackle(s, 400, STILL, p);
    expect(s.ball.loose?.cause).toBe('dribble_early');
  });

  it('after the blame window the tackle is judged on its own', () => {
    const p = withParams({ dribble: { ...PARAMS.dribble, blameWindowTicks: 5 } });
    let s = start({ defenders: [ahead(0.8)], params: p });
    s = { ...s, defenders: s.defenders.map((d) => ({ ...d, pressTicks: 999 })) };
    s = run(step(s, DRIBBLE, p), 200, STILL, p);
    expect(s.outcome?.kind).toBe('lost');
    expect(s.outcome?.cause).toMatch(/^tackled_/);
  });

  it('beating the defender buys the time to shoot', () => {
    let s = step(start({ defenders: [ahead(1.8)] }), { move: { x: 1, y: 0 }, dribble: true });
    const shoot: TickInput = {
      move: { x: 0, y: 0 },
      shoot: { dir: { x: 0, y: 1 }, power: 1, curve: 0 },
    };
    s = step(s, shoot);
    for (let i = 0; i < 200 && !s.events.some((e) => e.type === 'shot') && !s.outcome; i++) {
      s = step(s, STILL);
    }
    expect(s.events).toContainEqual({ type: 'shot', by: 'player' });
  });

  it('never shoots', () => {
    let s = start();
    for (let i = 0; i < 100; i++) {
      s = step(s, DRIBBLE);
      expect(s.events.some((e) => e.type === 'shot' || e.type === 'windup')).toBe(false);
    }
    expect(s.ball.owner).toBe('player');
  });
});

describe('shooting under pressure', () => {
  const SHOOT: TickInput = {
    ...STILL,
    shoot: { dir: { x: 0.35, y: 0.94 }, power: 0.8, curve: 0 },
  };

  /** Disposizione della scena di prova, portata avanti fino a quando il difensore è a portata. */
  function defenderInRange(): ActionState {
    let s = createAction(
      { player: { x: 0, y: 12 }, mate: { x: -7, y: 17 }, defenders: [{ x: 0, y: 17 }] },
      INITIAL_SKILLS,
    );
    while (dist(s.defenders[0]!.pos, s.ball.pos) > PARAMS.defender.tackleRange) {
      s = step(s, STILL);
      expect(s.outcome).toBeUndefined();
      expect(s.tick).toBeLessThan(200);
    }
    return s;
  }

  /** Avanza fino al tiro o alla fine dell'azione e dice quali eventi ha visto. */
  function seen(s: ActionState): { shot: boolean; tackle: boolean } {
    const out = { shot: false, tackle: false };
    for (let i = 0; i < 60 && !out.shot && !s.outcome; i++) {
      s = step(s, STILL);
      out.shot = s.events.some((e) => e.type === 'shot');
      out.tackle = s.events.some((e) => e.type === 'tackle');
      if (out.tackle) break;
    }
    return out;
  }

  it('a shot started when the defender gets in range still leaves the foot', () => {
    expect(seen(step(defenderInRange(), SHOOT))).toEqual({ shot: true, tackle: false });
  });

  it('waiting much longer than that is a tackle before the shot', () => {
    const late = run(defenderInRange(), 8);
    expect(seen(step(late, SHOOT))).toEqual({ shot: false, tackle: true });
  });
});
