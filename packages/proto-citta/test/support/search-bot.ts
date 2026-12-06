import { createAction, step } from '../../src/sim/action';
import type { Params } from '../../src/sim/params';
import type { ActionSetup, ActionState, Skills, TickInput, Vec } from '../../src/sim/types';

/**
 * Un giocatore di prova a parametri: un punto da raggiungere, quando tirare e dove, se e quando
 * dribblare, se e quando passare e richiamare la palla. Estraendo molti piani a caso si misura
 * quanta parte dei piani segna: è una misura di quanto è larga la strada, non di quanto diverte.
 */
export interface Plan {
  waypoint: Vec;
  shootDist: number;
  power: number;
  /** Lato della porta a cui mira: -1 sinistra, 1 destra, 0 il lato lontano dal portiere. */
  post: -1 | 0 | 1;
  dribble: boolean;
  dribbleSide: -1 | 1;
  /** Tick del passaggio, -1 mai. */
  passAt: number;
  /** Tick dopo la ricezione a cui richiama la palla, -1 lascia fare al compagno. */
  recallAfter: number;
}

/** Generatore a seme, solo per i test. */
export function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 2 ** 32;
  };
}

export function randomPlan(rnd: () => number): Plan {
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)]!;
  const passes = rnd() < 0.5;
  return {
    waypoint: { x: -12 + rnd() * 24, y: 12 + rnd() * 14 },
    shootDist: 6 + rnd() * 12,
    power: 0.6 + rnd() * 0.4,
    post: pick([-1, 0, 1] as const),
    dribble: rnd() < 0.7,
    dribbleSide: pick([-1, 1] as const),
    passAt: passes ? Math.floor(rnd() * 120) : -1,
    recallAfter: passes && rnd() < 0.6 ? Math.floor(rnd() * 40) : -1,
  };
}

const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = (from: Vec, to: Vec): Vec => {
  const d = dist(from, to) || 1;
  return { x: (to.x - from.x) / d, y: (to.y - from.y) / d };
};
const POST_MARGIN = 0.6;
const DRIBBLE_ANGLE = 0.9;

export function runPlan(setup: ActionSetup, skills: Skills, params: Params, plan: Plan): boolean {
  const goal: Vec = { x: 0, y: params.field.goalLineY };
  // La finestra del dribbling si allarga con l'abilità, come nel gioco.
  const far =
    params.dribble.engageFarAt0 +
    ((params.dribble.engageFarAt100 - params.dribble.engageFarAt0) * skills.dribbling) / 100;
  let s: ActionState = createAction(setup, skills, params);
  let reached = false;
  let passed = false;
  let receivedAt = -1;
  let recalled = false;
  for (let i = 0; i < params.maxTicks + 5 && !s.outcome; i++) {
    const me = s.player.pos;
    if (!reached && dist(me, plan.waypoint) < 1) reached = true;
    const target = reached ? goal : plan.waypoint;
    let input: TickInput = { move: unit(me, target) };
    if (s.ball.owner === 'player') {
      const gap = Math.min(
        Infinity,
        ...s.defenders.filter((d) => d.stunnedTicks === 0).map((d) => dist(d.pos, s.ball.pos)),
      );
      if (plan.passAt >= 0 && !passed && i >= plan.passAt) {
        passed = true;
        input = { move: input.move, pass: true };
      } else if (dist(me, goal) <= plan.shootDist) {
        const side = plan.post || (s.keeper.pos.x > 0 ? -1 : 1);
        const aim = { x: side * (params.field.goalHalfWidth - POST_MARGIN), y: goal.y };
        input = {
          move: { x: 0, y: 0 },
          shoot: { dir: unit(s.ball.pos, aim), power: plan.power, curve: 0 },
        };
      } else if (plan.dribble && gap > params.dribble.engageNear + 0.15 && gap < far - 0.15) {
        const a = plan.dribbleSide * DRIBBLE_ANGLE;
        const m = input.move;
        input = {
          move: {
            x: m.x * Math.cos(a) - m.y * Math.sin(a),
            y: m.x * Math.sin(a) + m.y * Math.cos(a),
          },
          dribble: true,
        };
      }
    } else if (s.ball.owner === 'mate') {
      if (receivedAt < 0) receivedAt = i;
      if (plan.recallAfter >= 0 && !recalled && i - receivedAt >= plan.recallAfter) {
        recalled = true;
        input = { move: input.move, pass: true };
      }
    } else if (!passed || recalled) {
      input = { move: unit(me, s.ball.pos) };
    }
    s = step(s, input, params);
  }
  return s.outcome?.kind === 'goal';
}

/** Il primo piano che segna fra i primi `tries` estratti con questo seme; `undefined` se nessuno. */
export function findPlan(
  setup: ActionSetup,
  skills: Skills,
  params: Params,
  tries: number,
  seed = 7,
): Plan | undefined {
  const rnd = lcg(seed);
  for (let i = 0; i < tries; i++) {
    const plan = randomPlan(rnd);
    if (runPlan(setup, skills, params, plan)) return plan;
  }
  return undefined;
}
