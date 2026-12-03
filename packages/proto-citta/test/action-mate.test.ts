import { describe, expect, it } from 'vitest';
import { createAction, INITIAL_SKILLS, step } from '../src/sim/action';
import type { ActionSetup, ActionState, TickInput } from '../src/sim/types';
import { norm, sub } from '../src/sim/vec';

const STILL: TickInput = { move: { x: 0, y: 0 } };
const PASS: TickInput = { ...STILL, pass: true };
const SETUP: ActionSetup = { player: { x: 0, y: 15 }, mate: { x: -6, y: 18 }, defenders: [] };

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
