import { describe, expect, it } from 'vitest';
import { ballOffset, createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import { PARAMS, withParams, type Params } from '../src/sim/params';
import { takeBall } from '../src/sim/possession';
import { ALL_CAUSES, SHOT_CAUSES } from '../src/sim/types';
import type { ActionSetup, ActionState, SimEvent, TickInput, Vec } from '../src/sim/types';
import { add, norm, scale, sub } from '../src/sim/vec';

const STILL: TickInput = { move: { x: 0, y: 0 } };
const f = PARAMS.field;
const SETUP: ActionSetup = { player: { x: 0, y: 18 }, mate: { x: -15, y: 2 }, defenders: [] };

/** Tiro a tutta potenza verso target, col corpo già rivolto lì; ritorna lo stato del tick del tocco. */
function shoot(target: Vec, params: Params = PARAMS, setup: ActionSetup = SETUP): ActionState {
  const s = createAction(setup, INITIAL_SKILLS, params);
  const dir = norm(sub(target, s.player.pos));
  s.player.facing = dir;
  s.ball.pos = add(s.player.pos, scale(dir, ballOffset(INITIAL_SKILLS, params)));
  return step(s, { ...STILL, shoot: { dir, power: 1, curve: 0 } }, params);
}

function run(
  s: ActionState,
  params: Params = PARAMS,
  input: TickInput = STILL,
  stop?: (s: ActionState) => boolean,
): ActionState {
  for (let i = 0; i < 600 && !s.outcome && !stop?.(s); i++) s = step(s, input, params);
  return s;
}

/** Tutti gli eventi fino all'esito. */
function eventsOf(s: ActionState, params: Params = PARAMS): SimEvent[] {
  const all = [...s.events];
  for (let i = 0; i < 600 && !s.outcome; i++) {
    s = step(s, STILL, params);
    all.push(...s.events);
  }
  return all;
}

describe('who shot and who scored', () => {
  it('the action starts with the ball last touched by the player', () => {
    const s = createAction(SETUP, INITIAL_SKILLS);
    expect(s.ball.lastBy).toBe('player');
    expect(s.ball.shotBy).toBeUndefined();
    expect(s.ball.served).toBeUndefined();
  });

  it('my goal: I shot and I scored, no assist', () => {
    const s = run(shoot({ x: 2.2, y: 30 }));
    expect(s.outcome).toStrictEqual({
      kind: 'goal',
      cause: 'goal',
      scorer: 'player',
      shotBy: 'player',
    });
  });

  it('my shot saved: a shooter, no scorer', () => {
    const s = run(shoot({ x: 0, y: 30 }));
    expect(s.outcome?.kind).toBe('saved');
    expect(s.outcome?.shotBy).toBe('player');
    expect(s.outcome && 'scorer' in s.outcome).toBe(false);
    expect(s.outcome && 'assist' in s.outcome).toBe(false);
  });

  it('windup and shot events say who kicks', () => {
    const events = eventsOf(shoot({ x: 2.2, y: 30 }));
    expect(events).toContainEqual({ type: 'windup', by: 'player' });
    expect(events).toContainEqual({ type: 'shot', by: 'player' });
  });

  it('the shooter stays through the post and falls when someone takes the ball', () => {
    const noKeeper = withParams({ keeper: { ...PARAMS.keeper, reach: 0 } });
    const post = { x: f.goalHalfWidth, y: f.goalLineY };
    let s = run(shoot(post, noKeeper), noKeeper, STILL, (x) =>
      x.events.some((e) => e.type === 'post'),
    );
    expect(s.ball.loose).toEqual({ from: 'post' });
    expect(s.ball.shotBy).toBe('player');
    // Le vado incontro finché la riprendo.
    for (let i = 0; i < 600 && !s.outcome && s.ball.owner !== 'player'; i++) {
      s = step(s, { move: norm(sub(s.ball.pos, s.player.pos)) }, noKeeper);
    }
    expect(s.ball.owner).toBe('player');
    expect(s.ball.shotBy).toBeUndefined();
    expect(s.ball.lastBy).toBe('player');
    // Portata in porta: gol, ma non è la fine di un tiro.
    const toGoal = norm(sub({ x: 0, y: f.goalLineY + 1 }, s.player.pos));
    s = run(s, noKeeper, { move: toGoal });
    expect(s.outcome).toStrictEqual({ kind: 'goal', cause: 'goal_carried', scorer: 'player' });
  });

  it('a goal off the post keeps the shooter', () => {
    // Palla libera dopo il mio palo, costruita come nei test del rimbalzo.
    const base = createAction({ ...SETUP, player: { x: -15, y: 5 } }, INITIAL_SKILLS);
    const s = run({
      ...base,
      keeper: { ...base.keeper, pos: { x: -f.goalHalfWidth, y: f.goalLineY } },
      ball: {
        pos: { x: 2.2, y: 29.9 },
        vel: { x: -1, y: 3 },
        owner: 'none',
        lastBy: 'player',
        shotBy: 'player',
        loose: { from: 'post' },
      },
    });
    expect(s.outcome).toStrictEqual({
      kind: 'goal',
      cause: 'goal_post',
      scorer: 'player',
      shotBy: 'player',
    });
  });

  it('time up, mate tackled and a blocked lane have neither shooter nor scorer', () => {
    const short = withParams({ maxTicks: 5 });
    const timeUp = run(createAction(SETUP, INITIAL_SKILLS, short), short);
    expect(timeUp.outcome).toStrictEqual({ kind: 'timeout', cause: 'time_up' });

    const frozen = withParams({ defender: { ...PARAMS.defender, speed: 0 } });
    const pass = {
      player: { x: 0, y: 15 },
      mate: { x: -6, y: 18 },
      defenders: [{ x: -3, y: 16.5 }],
    };
    const blocked = run(
      step(createAction(pass, INITIAL_SKILLS, frozen), { ...STILL, pass: true }, frozen),
      frozen,
    );
    expect(blocked.outcome).toStrictEqual({ kind: 'intercepted', cause: 'pass_lane_blocked' });

    // Compagno con la palla e un difensore addosso.
    const mate = { x: -6, y: 12 };
    const base = createAction(
      { player: { x: 0, y: 15 }, mate, defenders: [{ x: mate.x + 0.6, y: mate.y + 0.3 }] },
      INITIAL_SKILLS,
    );
    const tackled = run({
      ...base,
      ball: { ...base.ball, owner: 'mate', lastBy: 'mate' },
      mate: { ...base.mate, holdTicks: 999 },
    });
    expect(tackled.outcome).toStrictEqual({ kind: 'lost', cause: 'mate_tackled' });
  });

  it('the shooter stays through a parry and falls when the mate picks the ball up', () => {
    const k = PARAMS.keeper;
    const base = createAction(SETUP, INITIAL_SKILLS);
    const speed = k.holdSpeed + 8;
    // Tiro forte che prende il portiere fuori centro: respinta, come nei test del portiere.
    let s: ActionState = {
      ...base,
      keeper: { ...base.keeper, reactTicks: 1000 },
      ball: {
        pos: { x: k.reach * 0.7, y: f.goalLineY - 3 },
        vel: { x: 0, y: speed },
        owner: 'none',
        lastBy: 'player',
        shotBy: 'player',
        shot: { speed },
      },
    };
    s = run(s, PARAMS, STILL, (x) => x.events.some((e) => e.type === 'parry'));
    expect(s.ball.loose).toEqual({ from: 'keeper' });
    expect(s.ball.shotBy).toBe('player');
    takeBall(s, 'mate', PARAMS);
    expect(s.ball.shotBy).toBeUndefined();
    expect(s.ball.loose).toBeUndefined();
    expect(s.ball.lastBy).toBe('mate');
    // Non gliel'ho passata io: non è una palla servita.
    expect(s.ball.served).toBeUndefined();
  });
});

describe('served by me', () => {
  // Compagno fuori dalla distanza di tiro: restituisce senza bisogno del richiamo.
  const PASS_SETUP: ActionSetup = {
    player: { x: 0, y: 9 },
    mate: { x: -6, y: 12 },
    defenders: [],
  };
  const received = (by: 'mate' | 'player') => (x: ActionState) =>
    x.events.some((e) => e.type === 'received' && e.by === by);

  it('the mate receives my pass: served; I get it back: not served any more', () => {
    let s = step(createAction(PASS_SETUP, INITIAL_SKILLS), { ...STILL, pass: true });
    s = run(s, PARAMS, STILL, received('mate'));
    expect(s.ball.owner).toBe('mate');
    expect(s.ball.lastBy).toBe('mate');
    expect(s.ball.served).toBe(true);
    expect(s.ball.pass).toBeUndefined();
    s = run(s, PARAMS, STILL, received('player'));
    expect(s.ball.owner).toBe('player');
    expect(s.ball.lastBy).toBe('player');
    expect(s.ball.served).toBeUndefined();
  });

  it('stays served when the mate picks up his own rebound, falls when I take it', () => {
    const s = createAction(PASS_SETUP, INITIAL_SKILLS);
    s.ball = { ...s.ball, owner: 'none', lastBy: 'mate', served: true, loose: { from: 'keeper' } };
    takeBall(s, 'mate', PARAMS);
    expect(s.ball.served).toBe(true);
    expect(s.mate.holdTicks).toBe(PARAMS.pass.mateHoldTicks);
    s.ball = { ...s.ball, owner: 'none', loose: { from: 'post' } };
    takeBall(s, 'player', PARAMS);
    expect(s.ball.served).toBeUndefined();
  });

  it('a long pass I pick up again myself was never served', () => {
    // Compagno fuori dalla traiettoria: la palla supera la destinazione e la riprendo io.
    let s = step(createAction(PASS_SETUP, INITIAL_SKILLS), { ...STILL, pass: true });
    s = run(s, PARAMS, STILL, (x) => x.events.some((e) => e.type === 'pass'));
    s = { ...s, mate: { ...s.mate, pos: { x: 15, y: 2 } } };
    for (let i = 0; i < 600 && !s.outcome && s.ball.owner !== 'player'; i++) {
      s = step(s, { move: norm(sub(s.ball.pos, s.player.pos)) });
    }
    expect(s.ball.owner).toBe('player');
    expect(s.ball.served).toBeUndefined();
    expect(s.ball.lastBy).toBe('player');
  });

  it('every shot cause is a known cause', () => {
    expect(SHOT_CAUSES.size).toBeGreaterThan(0);
    for (const c of SHOT_CAUSES) expect(ALL_CAUSES).toContain(c);
  });
});

describe('assist and mate goals, end to end', () => {
  // Ogni transizione passa da step: si scelgono solo posizioni di partenza, parametri e comandi.
  type Policy = (s: ActionState, seen: string[]) => TickInput;
  const K = PARAMS.keeper;
  const PASS: TickInput = { ...STILL, pass: true };
  const passAtStart: Policy = (s) => (s.tick === 0 ? PASS : STILL);

  function play(setup: ActionSetup, params: Params, policy: Policy) {
    let s = createAction(setup, INITIAL_SKILLS, params);
    const seen: string[] = [];
    const served: (boolean | undefined)[] = [];
    for (let i = 0; i < params.maxTicks && !s.outcome; i++) {
      s = step(s, policy(s, seen), params);
      for (const e of s.events) seen.push('by' in e && e.by ? `${e.type}:${e.by}` : e.type);
      // Si registra solo da quando il compagno ha ricevuto la prima volta.
      if (seen.includes('received:mate')) served.push(s.ball.served);
    }
    return { s, seen, served };
  }

  /** Con la palla al piede: mi giro verso il bersaglio per qualche tick, poi tiro a tutta potenza. */
  function turnAndShoot(target: Vec, turnTicks: number): Policy {
    let held = 0;
    return (s) => {
      if (s.ball.owner !== 'player' || s.player.kick) return STILL;
      const dir = norm(sub(target, s.player.pos));
      held += 1;
      return held <= turnTicks ? { move: dir } : { ...STILL, shoot: { dir, power: 1, curve: 0 } };
    };
  }

  const mateParams = (keeper: Partial<Params['keeper']>, mate: Partial<Params['mate']>): Params =>
    withParams({ keeper: { ...K, ...keeper }, mate: { ...PARAMS.mate, ...mate } });

  it('I pass, the mate scores: his goal, my assist', () => {
    const { s, seen } = play(
      { player: { x: 0, y: 12 }, mate: { x: -4, y: 20 }, defenders: [] },
      PARAMS,
      passAtStart,
    );
    expect(seen).toEqual(['windup:player', 'pass', 'received:mate', 'windup:mate', 'shot:mate']);
    expect(s.outcome).toStrictEqual({
      kind: 'goal',
      cause: 'goal',
      scorer: 'mate',
      shotBy: 'mate',
      assist: true,
    });
  });

  it('the mate hits the post and it goes in: still an assist', () => {
    const p = mateParams({ reach: 0 }, { aimMargin: 0.1 });
    const { s, seen } = play(
      { player: { x: 0, y: 12 }, mate: { x: -4, y: 20 }, defenders: [] },
      p,
      passAtStart,
    );
    expect(seen.slice(-2)).toEqual(['shot:mate', 'post']);
    expect(s.outcome).toStrictEqual({
      kind: 'goal',
      cause: 'goal_post',
      scorer: 'mate',
      shotBy: 'mate',
      assist: true,
    });
  });

  it('the keeper touches the mate shot and it goes in: still an assist', () => {
    const p = mateParams({ holdSpeed: 0 }, { aimMargin: 1, shotPower: 1 });
    const { s, seen } = play(
      { player: { x: 0, y: 12 }, mate: { x: 0, y: 22 }, defenders: [] },
      p,
      passAtStart,
    );
    expect(seen.slice(-2)).toEqual(['shot:mate', 'parry']);
    expect(s.outcome).toStrictEqual({
      kind: 'goal',
      cause: 'goal_parried',
      scorer: 'mate',
      shotBy: 'mate',
      assist: true,
    });
  });

  it('parried, the mate picks it up, shoots again and scores: served all along', () => {
    // Presa larga: da fermo il compagno riprende la sua ribattuta solo se gli passa vicino.
    const wide = 2.5;
    const p = withParams({
      pass: { ...PARAMS.pass, receiveRadiusAt0: wide, receiveRadiusAt100: wide },
      keeper: { ...K, holdSpeed: 0, holdRadius: 0 },
      mate: { ...PARAMS.mate, aimMargin: 2, shotPower: 1 },
    });
    const { s, seen, served } = play(
      { player: { x: 8, y: 12 }, mate: { x: -1, y: 25 }, defenders: [] },
      p,
      passAtStart,
    );
    expect(seen).toEqual([
      'windup:player',
      'pass',
      'received:mate',
      'windup:mate',
      'shot:mate',
      'parry',
      'received:mate',
      'windup:mate',
      'shot:mate',
    ]);
    // Dal tick della prima ricezione fino al gol: tiro, respinta, ripresa e secondo tiro compresi.
    expect(served.length).toBeGreaterThan(0);
    expect(served.every((x) => x === true)).toBe(true);
    expect(s.outcome).toStrictEqual({
      kind: 'goal',
      cause: 'goal',
      scorer: 'mate',
      shotBy: 'mate',
      assist: true,
    });
  });

  it('parried, I pick it up: not served any more; then I score, no assist', () => {
    const p = mateParams({ holdSpeed: 0 }, { aimMargin: 1 });
    const shoot = turnAndShoot({ x: -2.2, y: f.goalLineY }, 12);
    let mine: ActionState | undefined;
    const { s, seen } = play(
      { player: { x: 0, y: 10 }, mate: { x: 0, y: 20 }, defenders: [] },
      p,
      (st, ev) => {
        if (st.tick === 0) return PASS;
        if (!ev.includes('parry')) return STILL;
        if (st.ball.owner === 'none') return { move: norm(sub(st.ball.pos, st.player.pos)) };
        mine ??= st;
        return shoot(st, ev);
      },
    );
    expect(seen).toEqual([
      'windup:player',
      'pass',
      'received:mate',
      'windup:mate',
      'shot:mate',
      'parry',
      'received:player',
      'windup:player',
      'shot:player',
    ]);
    expect(mine?.ball.owner).toBe('player');
    expect(mine?.ball.served).toBeUndefined();
    expect(mine?.ball.shotBy).toBeUndefined();
    expect(s.outcome).toStrictEqual({
      kind: 'goal',
      cause: 'goal',
      scorer: 'player',
      shotBy: 'player',
    });
  });

  it('my shot is parried, the mate collects the loose ball and scores: no assist', () => {
    const p = mateParams({ holdSpeed: 0, holdRadius: 0 }, {});
    const { s, seen } = play(
      { player: { x: -4, y: 20 }, mate: { x: 0, y: 26 }, defenders: [] },
      p,
      turnAndShoot({ x: 0, y: f.goalLineY }, 6),
    );
    expect(seen).toEqual([
      'windup:player',
      'shot:player',
      'parry',
      'received:mate',
      'windup:mate',
      'shot:mate',
    ]);
    expect(s.outcome).toStrictEqual({
      kind: 'goal',
      cause: 'goal',
      scorer: 'mate',
      shotBy: 'mate',
    });
  });

  it('the mate shot is held: a save with his name on it, no scorer', () => {
    const p = mateParams({ reach: 0.6, holdSpeed: 0 }, { aimMargin: 1.5 });
    const { s, seen } = play(
      { player: { x: 0, y: 12 }, mate: { x: 0, y: 22 }, defenders: [] },
      p,
      passAtStart,
    );
    expect(seen.slice(-2)).toEqual(['shot:mate', 'save']);
    expect(s.outcome).toStrictEqual({ kind: 'saved', cause: 'shot_saved', shotBy: 'mate' });
  });

  it('one-two with the recall and my goal: mine alone, no assist', () => {
    const shoot = turnAndShoot({ x: 2.2, y: f.goalLineY }, 12);
    let recalled = false;
    const { s, seen } = play(
      { player: { x: 0, y: 12 }, mate: { x: -4, y: 20 }, defenders: [] },
      PARAMS,
      (st, ev) => {
        if (st.tick === 0) return PASS;
        if (st.ball.owner === 'mate' && !recalled) {
          recalled = true;
          return PASS;
        }
        return shoot(st, ev);
      },
    );
    expect(seen).toEqual([
      'windup:player',
      'pass',
      'received:mate',
      'pass',
      'received:player',
      'windup:player',
      'shot:player',
    ]);
    expect(s.outcome).toStrictEqual({
      kind: 'goal',
      cause: 'goal',
      scorer: 'player',
      shotBy: 'player',
    });
  });
});
