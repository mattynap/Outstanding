import { describe, expect, it } from 'vitest';
import { createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { mateAim, mateKickPoint, mateShotFree } from '../src/sim/mate';
import { PARAMS, withParams, type Params } from '../src/sim/params';
import { passSpeed } from '../src/sim/pass';
import { takeBall } from '../src/sim/possession';
import { shotSpeed } from '../src/sim/shot';
import type { ActionSetup, ActionState, TickInput, Vec } from '../src/sim/types';
import { add, len, norm, scale, sub } from '../src/sim/vec';

const STILL: TickInput = { move: { x: 0, y: 0 } };
const PASS: TickInput = { ...STILL, pass: true };
// Fuori dalla distanza di tiro: qui il compagno restituisce sempre.
const SETUP: ActionSetup = { player: { x: 0, y: 9 }, mate: { x: -6, y: 12 }, defenders: [] };

const start = (): ActionState => createAction(SETUP, INITIAL_SKILLS);
const has = (s: ActionState, type: string) => s.events.some((e) => e.type === type);
const received = (by: 'mate' | 'player') => (s: ActionState) =>
  s.events.some((e) => e.type === 'received' && e.by === by);

function run(
  s: ActionState,
  stop: (s: ActionState) => boolean,
  input: TickInput = STILL,
): ActionState {
  for (let i = 0; i < 600 && !s.outcome && !stop(s); i++) s = step(s, input);
  return s;
}

/** Passaggio partito: stato del tick in cui la palla lascia il piede. */
const passInFlight = (): ActionState => run(step(start(), PASS), (s) => has(s, 'pass'));

describe('recalling the ball from the mate', () => {
  it('starts not recalled', () => {
    expect(start().mate.recalled).toBe(false);
  });

  it('a tap while the mate holds the ball recalls it, and it stays recalled', () => {
    let s = run(passInFlight(), received('mate'));
    expect(s.ball.owner).toBe('mate');
    expect(s.mate.recalled).toBe(false);
    s = step(s, PASS);
    expect(s.mate.recalled).toBe(true);
    s = step(step(s, STILL), STILL);
    expect(s.ball.owner).toBe('mate');
    expect(s.mate.recalled).toBe(true);
  });

  it('a tap while my pass is flying recalls it, and the recall survives the reception', () => {
    let s = passInFlight();
    expect(s.ball.pass?.from).toBe('player');
    s = step(s, PASS);
    expect(s.mate.recalled).toBe(true);
    s = run(s, received('mate'));
    expect(s.ball.owner).toBe('mate');
    expect(s.mate.recalled).toBe(true);
  });

  it('a second tap during my own windup is not a recall', () => {
    let s = step(start(), PASS);
    expect(s.player.kick?.phase).toBe('windup');
    s = step(s, PASS);
    expect(s.ball.owner).toBe('player');
    expect(s.mate.recalled).toBe(false);
    // Tenendo premuto fino alla partenza, il tick del calcio non conta: la palla parte dopo l'input.
    s = run(s, (x) => has(x, 'pass'), PASS);
    expect(s.mate.recalled).toBe(false);
  });

  it('a recall given in flight is dropped when the long pass comes back to me', () => {
    let s = step(passInFlight(), PASS);
    expect(s.mate.recalled).toBe(true);
    // Compagno fuori dalla traiettoria: la palla supera la destinazione e la riprendo io.
    s = { ...s, mate: { ...s.mate, pos: { x: 15, y: 2 } } };
    for (let i = 0; i < 600 && !s.outcome && s.ball.owner !== 'player'; i++) {
      s = step(s, { move: norm(sub(s.ball.pos, s.player.pos)) });
    }
    expect(s.ball.owner).toBe('player');
    expect(s.mate.recalled).toBe(false);
  });

  it('a tap on a loose ball or on the return pass does nothing', () => {
    const base = start();
    const loose: ActionState = {
      ...base,
      ball: { ...base.ball, owner: 'none', pos: { x: 8, y: 8 }, loose: { from: 'post' } },
    };
    expect(step(loose, PASS).mate.recalled).toBe(false);

    let s = run(passInFlight(), received('mate'));
    s = run(s, (x) => has(x, 'pass'));
    expect(s.ball.pass?.from).toBe('mate');
    s = step(s, PASS);
    expect(s.mate.recalled).toBe(false);
  });

  it('is cleared when the mate gives the ball back', () => {
    let s = run(passInFlight(), received('mate'));
    s = step(s, PASS);
    expect(s.mate.recalled).toBe(true);
    s = run(s, (x) => has(x, 'pass'));
    expect(s.ball.pass?.from).toBe('mate');
    expect(s.mate.recalled).toBe(false);
  });

  it('a second tap does not withdraw the recall', () => {
    let s = run(passInFlight(), received('mate'));
    s = step(step(s, PASS), PASS);
    expect(s.mate.recalled).toBe(true);
  });

  it('is cleared when my pass is intercepted', () => {
    let s = step(passInFlight(), PASS);
    expect(s.mate.recalled).toBe(true);
    // Difensore fermo sulla traiettoria, appena davanti alla palla.
    const ahead = norm(s.ball.vel);
    s = {
      ...s,
      defenders: [
        {
          pos: { x: s.ball.pos.x + ahead.x * 1.5, y: s.ball.pos.y + ahead.y * 1.5 },
          vel: { x: 0, y: 0 },
          stunnedTicks: 0,
          pressTicks: 0,
          tackleTicks: 0,
        },
      ],
    };
    s = run(s, () => false);
    expect(s.outcome?.kind).toBe('intercepted');
    expect(s.mate.recalled).toBe(false);
  });

  it('is cleared when the action ends', () => {
    let s = run(passInFlight(), received('mate'));
    s = step(s, PASS);
    // Linea di ritorno chiusa e difensore addosso al compagno: contrasto, fine azione.
    s = {
      ...s,
      mate: { ...s.mate, holdTicks: 999 },
      defenders: [
        {
          pos: { x: s.ball.pos.x + 0.3, y: s.ball.pos.y },
          vel: { x: 0, y: 0 },
          stunnedTicks: 0,
          pressTicks: 0,
          tackleTicks: 0,
        },
      ],
    };
    s = run(s, () => false);
    expect(s.outcome?.cause).toBe('mate_tackled');
    expect(s.mate.recalled).toBe(false);
  });
});

// --- Il compagno decide e tira ---

const P = PARAMS;
const TURN_STEP = P.body.free.faceRate * P.dt * P.pass.mateBallOffset + 1e-9;
/** Compagno a tiro (10,8 m dal centro della porta), giocatore dietro. */
const NEAR: ActionSetup = { player: { x: 0, y: 12 }, mate: { x: -4, y: 20 }, defenders: [] };
/** Compagno fuori tiro. */
const OUT: ActionSetup = { player: { x: 0, y: 6 }, mate: { x: -6, y: 9 }, defenders: [] };
const FROZEN = withParams({ defender: { ...P.defender, speed: 0 } });

const standing = (pos: Vec, stunnedTicks = 0) => ({
  pos,
  vel: { x: 0, y: 0 },
  stunnedTicks,
  pressTicks: 0,
  tackleTicks: 0,
});
const mid = (a: Vec, b: Vec): Vec => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const evt = (s: ActionState, type: string, by?: string) =>
  s.events.some((e) => e.type === type && (by === undefined || ('by' in e && e.by === by)));

/** Azione con la palla appena presa dal compagno. */
function mateHas(setup: ActionSetup, params: Params = P, skills = INITIAL_SKILLS): ActionState {
  const s = createAction(setup, skills, params);
  takeBall(s, 'mate', params);
  return step(s, STILL, params);
}

/** Tutti gli stati, uno per tick, finché `stop` o l'esito. */
function trace(
  s: ActionState,
  params: Params,
  stop: (s: ActionState) => boolean,
  input: (s: ActionState) => TickInput = () => STILL,
  max = 300,
): ActionState[] {
  const all = [s];
  for (let i = 0; i < max && !s.outcome && !stop(s); i++) {
    s = step(s, input(s), params);
    all.push(s);
  }
  return all;
}
const until = (s: ActionState, params: Params, stop: (s: ActionState) => boolean) =>
  trace(s, params, stop).at(-1)!;
const windupOf = (s: ActionState) => evt(s, 'windup', 'mate');
const shotOf = (s: ActionState) => evt(s, 'shot', 'mate');
const steps = (s: ActionState, n: number, params: Params = P) => {
  for (let i = 0; i < n; i++) s = step(s, STILL, params);
  return s;
};
/** Linea del ritorno e linea del tiro del compagno, per metterci un difensore. */
const returnLine = (s: ActionState) => mid(s.ball.pos, s.player.pos);
const shotLine = (s: ActionState, params: Params = P) => {
  const aim = mateAim(s, params);
  return mid(mateKickPoint(s, aim, params), aim);
};

describe('mate aim', () => {
  const at = (keeperX: number, mateX: number) => {
    const s = createAction({ ...NEAR, mate: { x: mateX, y: 20 } }, INITIAL_SKILLS);
    s.keeper.pos.x = keeperX;
    return mateAim(s, P);
  };
  const side = P.field.goalHalfWidth - P.mate.aimMargin;

  it('goes to the side away from the keeper, a margin inside the post', () => {
    expect(at(-1, -4)).toEqual({ x: side, y: P.field.goalLineY });
    expect(at(1, -4)).toEqual({ x: -side, y: P.field.goalLineY });
  });

  it('keeper in the middle: far post from the mate, the right one when he is central too', () => {
    expect(at(0, -4).x).toBe(side);
    expect(at(0, 4).x).toBe(-side);
    expect(at(0, 0).x).toBe(side);
  });
});

describe('mate shot free', () => {
  it('is false beyond the shooting range', () => {
    const s = createAction(OUT, INITIAL_SKILLS);
    expect(mateShotFree(s, mateAim(s, P), P)).toBe(false);
    const near = createAction(NEAR, INITIAL_SKILLS);
    expect(mateShotFree(near, mateAim(near, P), P)).toBe(true);
    const never = withParams({ mate: { ...P.mate, shootRange: 0 } });
    expect(mateShotFree(near, mateAim(near, never), never)).toBe(false);
  });

  it('is false with a standing defender on the line, true when he is stunned', () => {
    const s = createAction(NEAR, INITIAL_SKILLS);
    const aim = mateAim(s, P);
    s.defenders = [standing(shotLine(s))];
    expect(mateShotFree(s, aim, P)).toBe(false);
    s.defenders = [standing(shotLine(s), 10)];
    expect(mateShotFree(s, aim, P)).toBe(true);
  });
});

describe('the mate shoots', () => {
  it('controls, winds up and shoots at the fixed aim', () => {
    const all = trace(mateHas(NEAR), P, shotOf);
    const w = all.findIndex(windupOf);
    const shot = all.at(-1)!;
    // Un passo l'ha già fatto mateHas.
    expect(all[w]!.tick).toBe(P.pass.mateHoldTicks);
    expect(shotOf(shot)).toBe(true);
    expect(shot.tick - all[w]!.tick).toBe(P.mate.windupTicks);
    const kick = all[w]!.mate.kick!;
    expect(kick).toMatchObject({ phase: 'windup', power: P.mate.shotPower });
    expect(shot.ball.owner).toBe('none');
    expect(shot.ball.shotBy).toBe('mate');
    expect(shot.ball.lastBy).toBe('mate');
    expect(len(shot.ball.vel)).toBeCloseTo(shotSpeed(P.mate.shotPower), 9);
    // Ha già volato un passo, in linea con la mira.
    const foot = add(shot.mate.pos, scale(shot.mate.facing, P.pass.mateBallOffset));
    expect(len(sub(shot.ball.pos, add(foot, scale(shot.ball.vel, P.dt))))).toBeLessThan(1e-9);
    const toAim = sub(kick.aim, shot.ball.pos);
    expect(Math.abs(toAim.x * shot.ball.vel.y - toAim.y * shot.ball.vel.x)).toBeLessThan(1e-9);
    expect(shot.mate.kick?.phase).toBe('recover');
  });

  it('with default values he has finished turning before the kick', () => {
    const all = trace(mateHas(NEAR), P, shotOf);
    const before = all.at(-2)!;
    const point = mateKickPoint(before, before.mate.kick!.aim, P);
    expect(len(sub(before.ball.pos, point))).toBeLessThan(1e-9);
  });

  it('keeps facing the shot for the whole recovery', () => {
    let s = until(mateHas(NEAR), P, shotOf);
    const facing = s.mate.facing;
    for (let i = 0; i < P.shot.recoverTicks - 1 && !s.outcome; i++) {
      s = step(s, STILL);
      expect(s.mate.kick?.phase).toBe('recover');
      expect(s.mate.facing).toEqual(facing);
    }
  });

  it('the kick is over after the recovery, or as soon as he picks the ball up again', () => {
    const shot = until(mateHas(NEAR), P, shotOf);
    // Senza portiere né pali di mezzo l'azione resta aperta: basta guardare il gesto.
    const open = { ...shot, ball: { ...shot.ball, vel: { x: 0, y: -1 }, pos: { x: 0, y: 10 } } };
    const last = steps(open, P.shot.recoverTicks - 1);
    expect(last.mate.kick?.phase).toBe('recover');
    expect(step(last, STILL).mate.kick).toBeUndefined();

    const again = structuredClone(steps(open, 2));
    expect(again.mate.kick?.phase).toBe('recover');
    takeBall(again, 'mate', P);
    expect(again.mate.kick).toBeUndefined();
  });

  it('the keeper waits his reaction in the tick of the shot, as for mine', () => {
    const all = trace(mateHas(NEAR), P, shotOf);
    const before = all.at(-2)!;
    const shot = all.at(-1)!;
    expect(shot.keeper.pos).toEqual(before.keeper.pos);
    expect(shot.keeper.reactTicks).toBe(P.keeper.reactionTicks - 1);
  });

  it('aim and power are fixed when the windup starts', () => {
    let s = until(mateHas(NEAR, FROZEN), FROZEN, windupOf);
    const kick = { ...s.mate.kick! };
    s = steps(s, 3, FROZEN);
    // Un difensore entra sulla linea e la potenza di config cambia: il tiro resta quello deciso.
    s = { ...s, defenders: [standing(mid(mateKickPoint(s, kick.aim, FROZEN), kick.aim))] };
    // Anche il portiere cambia lato: adesso la mira migliore sarebbe l'altra.
    s = { ...s, keeper: { ...s.keeper, pos: { x: kick.aim.x, y: s.keeper.pos.y } } };
    expect(mateAim(s, FROZEN).x).toBe(-kick.aim.x);
    const stronger = withParams({ ...FROZEN, mate: { ...P.mate, shotPower: 1 } });
    const shot = until(s, stronger, shotOf);
    expect(shot.mate.kick).toMatchObject({ aim: kick.aim, power: kick.power });
    expect(len(shot.ball.vel)).toBeCloseTo(shotSpeed(P.mate.shotPower), 9);
    const end = until(shot, stronger, () => false);
    expect(end.outcome).toStrictEqual({ kind: 'lost', cause: 'shot_blocked', shotBy: 'mate' });
  });

  it('out of range with a free return: gives it back at his own passing speed', () => {
    const skills = { ...INITIAL_SKILLS, passing: 95 };
    const s = until(mateHas(OUT, P, skills), P, (x) => evt(x, 'pass'));
    expect(s.ball.pass?.from).toBe('mate');
    expect(len(s.ball.vel)).toBeCloseTo(passSpeed(P.mate.passing), 9);
    expect(passSpeed(95)).not.toBeCloseTo(passSpeed(P.mate.passing), 3);
    expect(s.ball.lastBy).toBe('mate');
  });

  it('shot not free and return closed: waits; shoots or returns as soon as one opens', () => {
    const base = mateHas(NEAR, FROZEN);
    const blocked = { ...base, defenders: [standing(shotLine(base)), standing(returnLine(base))] };
    const waited = trace(blocked, FROZEN, () => false, undefined, 100);
    expect(waited.some((x) => windupOf(x) || evt(x, 'pass'))).toBe(false);
    const s = waited.at(-1)!;
    expect(s.outcome).toBeUndefined();
    expect(s.ball.owner).toBe('mate');

    const shotOpen = step({ ...s, defenders: [s.defenders[1]!] }, STILL, FROZEN);
    expect(windupOf(shotOpen)).toBe(true);
    const returnOpen = step({ ...s, defenders: [s.defenders[0]!] }, STILL, FROZEN);
    expect(evt(returnOpen, 'pass')).toBe(true);
    expect(returnOpen.mate.kick).toBeUndefined();
  });

  it('recalled during the control: gives it back even with the goal open', () => {
    let s = steps(mateHas(NEAR), 5);
    s = step(s, PASS);
    const all = trace(s, P, (x) => evt(x, 'pass'));
    expect(all.some(windupOf)).toBe(false);
    expect(all.at(-1)!.ball.pass?.from).toBe('mate');
    expect(all.at(-1)!.tick).toBe(P.pass.mateHoldTicks);
  });

  it('recalled in the middle of the windup: no shot, the ball comes back in that tick', () => {
    let s = steps(until(mateHas(NEAR), P, windupOf), 5);
    s = step(s, PASS);
    expect(shotOf(s)).toBe(false);
    expect(evt(s, 'pass')).toBe(true);
    expect(s.mate.kick).toBeUndefined();
    expect(s.mate.recalled).toBe(false);
    const end = until(s, P, received('player'));
    expect(end.ball.owner).toBe('player');
  });

  it('recall limit: the tick the ball would leave still cancels, the next one is too late', () => {
    const w = until(mateHas(NEAR), P, windupOf);
    const last = steps(w, P.mate.windupTicks - 1);
    expect(last.ball.owner).toBe('mate');
    const cancelled = step(last, PASS);
    expect(shotOf(cancelled)).toBe(false);
    expect(evt(cancelled, 'pass')).toBe(true);

    const shot = step(last, STILL);
    expect(shotOf(shot)).toBe(true);
    const late = step(shot, PASS);
    expect(late.ball.shot ?? late.outcome).toBeDefined();
    expect(late.ball.pass).toBeUndefined();
    expect(late.mate.recalled).toBe(false);
  });

  it('recalled with the return closed: waits and does not shoot', () => {
    const base = mateHas(NEAR, FROZEN);
    const s = step({ ...base, defenders: [standing(returnLine(base))] }, PASS, FROZEN);
    const all = trace(s, FROZEN, () => false, undefined, 100);
    expect(all.some((x) => windupOf(x) || shotOf(x) || evt(x, 'pass'))).toBe(false);
    expect(all.at(-1)!.mate.recalled).toBe(true);
    expect(all.at(-1)!.ball.owner).toBe('mate');
  });

  it('tackled during the windup: mate_tackled and no shot', () => {
    let s = steps(until(mateHas(NEAR), P, windupOf), 2);
    s = { ...s, defenders: [standing({ x: s.ball.pos.x + 0.3, y: s.ball.pos.y })] };
    const all = trace(s, P, () => false);
    expect(all.at(-1)!.outcome).toStrictEqual({ kind: 'lost', cause: 'mate_tackled' });
    expect(all.slice(1).some(shotOf)).toBe(false);
  });

  it('one-two with the normal values: pass, recall, and the ball comes back', () => {
    let s = step(createAction(NEAR, INITIAL_SKILLS), PASS);
    s = until(s, P, (x) => evt(x, 'pass'));
    s = step(s, PASS);
    const all = trace(s, P, received('player'));
    expect(all.some(windupOf)).toBe(false);
    expect(all.at(-1)!.ball.owner).toBe('player');
  });

  it('is deterministic', () => {
    const play = () => until(mateHas(NEAR), P, () => false);
    expect(play()).toEqual(play());
    expect(play().outcome).toBeDefined();
  });
});

describe('the ball at the mate never jumps', () => {
  /** Spostamento massimo della palla fra due tick consecutivi in cui è del compagno. */
  const maxJump = (all: ActionState[]) => {
    let worst = 0;
    for (let i = 1; i < all.length; i++) {
      if (all[i - 1]!.ball.owner !== 'mate' || all[i]!.ball.owner !== 'mate') continue;
      worst = Math.max(worst, len(sub(all[i]!.ball.pos, all[i - 1]!.ball.pos)));
    }
    return worst;
  };
  /** Nel tick del tiro la palla parte dal piede di quel tick, a un passo di rotazione dal precedente. */
  const expectCleanShot = (all: ActionState[], params: Params) => {
    const i = all.findIndex(shotOf);
    expect(i).toBeGreaterThan(0);
    const shot = all[i]!;
    const foot = add(shot.mate.pos, scale(shot.mate.facing, params.pass.mateBallOffset));
    expect(len(sub(shot.ball.pos, add(foot, scale(shot.ball.vel, params.dt))))).toBeLessThan(1e-9);
    expect(len(sub(foot, all[i - 1]!.ball.pos))).toBeLessThanOrEqual(TURN_STEP);
  };

  it('windup, kick', () => {
    const all = trace(mateHas(NEAR), P, shotOf);
    expect(maxJump(all)).toBeLessThanOrEqual(TURN_STEP);
    expect(maxJump(all)).toBeGreaterThan(0);
    expectCleanShot(all, P);
  });

  it('a recall that cancels the shot, with the return closed', () => {
    const base = mateHas(NEAR, FROZEN);
    const start = { ...base, defenders: [standing(returnLine(base))] };
    const w = until(start, FROZEN, windupOf);
    const all = trace(
      w,
      FROZEN,
      () => false,
      (x) => (x.tick === w.tick + 6 ? PASS : STILL),
      80,
    );
    expect(all.some(shotOf)).toBe(false);
    expect(all.at(-1)!.mate.kick).toBeUndefined();
    expect(maxJump(all)).toBeLessThanOrEqual(TURN_STEP);
    expect(maxJump(all)).toBeGreaterThan(0);
  });

  it('a half turn with a two-tick windup: the shot leaves from where the ball is', () => {
    const quick = withParams({ mate: { ...P.mate, windupTicks: 2 } });
    // Giocatore dalla parte opposta alla porta rispetto al compagno.
    const behind: ActionSetup = { player: { x: -7, y: 15 }, mate: { x: -4, y: 20 }, defenders: [] };
    const all = trace(mateHas(behind, quick), quick, shotOf);
    expect(maxJump(all)).toBeLessThanOrEqual(TURN_STEP);
    expectCleanShot(all, quick);
    const shot = all.at(-1)!;
    // Non ha finito di girarsi: il verso non è ancora quello della mira.
    const toAim = norm(sub(shot.mate.kick!.aim, shot.mate.pos));
    expect(len(sub(shot.mate.facing, toAim))).toBeGreaterThan(0.1);
    const flight = sub(shot.mate.kick!.aim, shot.ball.pos);
    expect(Math.abs(flight.x * shot.ball.vel.y - flight.y * shot.ball.vel.x)).toBeLessThan(1e-6);
  });
});
