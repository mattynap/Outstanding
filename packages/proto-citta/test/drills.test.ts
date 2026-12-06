import { describe, expect, it } from 'vitest';
import { createAction, step } from '../src/sim/action';
import { CAREER, SKILL_IDS, type SkillId } from '../src/sim/career/content';
import {
  advanceDrillTransition,
  createDrill,
  drillGates,
  drillSetup,
  recordTry,
  skipDrillTransition,
  startDrill,
  stepTry,
  successes,
  ticksLeft,
} from '../src/sim/career/drills';
import { PARAMS } from '../src/sim/params';
import type { ActionState, TickInput, Vec } from '../src/sim/types';

const STILL: Vec = { x: 0, y: 0 };
const GOAL: Vec = { x: 0, y: PARAMS.field.goalLineY };
const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = (a: Vec, b: Vec): Vec => {
  const d = dist(a, b) || 1;
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
};
type Policy = (s: ActionState, i: number, gate: number) => TickInput;

/** Gioca un tentativo con un copione rigido e dice com'è finito. */
function play(skill: SkillId, index: number, policy: Policy, level: number = CAREER.startSkill) {
  const skills = { shooting: level, dribbling: level, passing: level, control: level };
  let s = createAction(drillSetup(skill, index), skills);
  let gate = 0;
  for (let i = 0; i < PARAMS.maxTicks + 5; i++) {
    s = step(s, policy(s, i, gate));
    const r = stepTry(skill, index, gate, s);
    gate = r.gate;
    if (r.result !== undefined) return { result: r.result, ticks: i, gate, state: s };
  }
  return { result: undefined, ticks: -1, gate, state: s };
}

const farShot = (s: ActionState): TickInput => {
  const side = s.keeper.pos.x > 0 ? -1 : 1;
  const target = { x: side * (PARAMS.field.goalHalfWidth - 0.6), y: GOAL.y };
  return { move: STILL, shoot: { dir: unit(s.ball.pos, target), power: 0.8, curve: 0 } };
};
const idle: Policy = () => ({ move: STILL });
const POLICY: Record<SkillId, Policy> = {
  shooting: (s) =>
    dist(s.player.pos, GOAL) <= 10 ? farShot(s) : { move: unit(s.player.pos, GOAL) },
  dribbling: (s) => {
    const near = dist(s.defenders[0]!.pos, s.ball.pos) <= 2.2;
    return near
      ? { move: unit(s.player.pos, GOAL), dribble: true }
      : { move: unit(s.player.pos, GOAL) };
  },
  // Venti tick all'indietro aprono la linea in tutte e tre le situazioni.
  passing: (_s, i) =>
    i < 20 ? { move: { x: 0, y: -1 } } : i === 20 ? { move: STILL, pass: true } : { move: STILL },
  control: () => ({ move: STILL }),
};
const TRIES = [0, 1, 2];

describe('esercizi: ogni situazione si può riuscire e si può fallire', () => {
  for (const skill of ['shooting', 'dribbling', 'passing'] as const) {
    it(`${skill}: il copione giusto riesce in tutte le situazioni`, () => {
      for (const i of TRIES) expect(play(skill, i, POLICY[skill]).result, `${i}`).toBe(true);
    });
    it(`${skill}: restare fermi non riesce mai`, () => {
      for (const i of TRIES) expect(play(skill, i, idle).result, `${i}`).toBe(false);
    });
  }

  it('tiro: da fermi, appena si parte, il portiere para', () => {
    for (const i of TRIES) {
      const r = play('shooting', i, (s, t) => (t === 0 ? farShot(s) : { move: STILL }));
      expect(r.result, `${i}`).toBe(false);
    }
  });

  it('tiro: il gol del compagno non vale', () => {
    const s = createAction(drillSetup('shooting', 0), {
      shooting: 40,
      dribbling: 40,
      passing: 40,
      control: 40,
    });
    const scored: ActionState = {
      ...s,
      outcome: { kind: 'goal', cause: 'goal', scorer: 'mate', shotBy: 'mate' },
    };
    expect(stepTry('shooting', 0, 0, scored).result).toBe(false);
    const mine: ActionState = {
      ...s,
      outcome: { kind: 'goal', cause: 'goal', scorer: 'player', shotBy: 'player' },
    };
    expect(stepTry('shooting', 0, 0, mine).result).toBe(true);
  });

  it('dribbling: correre dritti senza saltare il difensore non riesce', () => {
    for (const i of TRIES) {
      expect(play('dribbling', i, (s) => ({ move: unit(s.player.pos, GOAL) })).result).toBe(false);
    }
  });

  it('passaggio: il passaggio immediato trova la linea chiusa', () => {
    for (const i of TRIES) {
      const r = play('passing', i, (_s, t) =>
        t === 0 ? { move: STILL, pass: true } : idle(_s, t, 0),
      );
      expect(r.result, `${i}`).toBe(false);
      expect(['pass_lane_blocked', 'pass_slow'], `${i}`).toContain(r.state.outcome?.cause);
    }
  });

  it('le situazioni si ripetono oltre la terza', () => {
    for (const skill of SKILL_IDS) expect(drillSetup(skill, 3)).toEqual(drillSetup(skill, 0));
  });
});

describe('controllo: percorso a porte, a tempo', () => {
  const chase: Policy = (s, _i, gate) => ({
    move: unit(s.player.pos, drillGates('control', 0)[gate] ?? s.player.pos),
  });

  it('chi va dritto di porta in porta chiude con margine, a ogni livello', () => {
    for (const level of [40, 70, 99]) {
      for (const i of TRIES) {
        const policy: Policy = (s, _t, gate) => ({
          move: unit(s.player.pos, drillGates('control', i)[gate] ?? s.player.pos),
        });
        const r = play('control', i, policy, level);
        expect(r.result, `${level}/${i}`).toBe(true);
        const limit = ticksLeft(
          'control',
          i,
          createAction(drillSetup('control', i), r.state.skills),
        )!;
        expect(r.ticks / limit, `${level}/${i}`).toBeGreaterThan(0.55);
        expect(r.ticks / limit, `${level}/${i}`).toBeLessThan(0.8);
      }
    }
  });

  it('fermi: il tempo scade e il tentativo fallisce al limite, non a fine azione', () => {
    const r = play('control', 0, idle);
    expect(r.result).toBe(false);
    expect(r.gate).toBe(0);
    expect(r.state.outcome).toBeUndefined();
    expect(r.state.tick).toBe(480);
  });

  it('le porte valgono solo in ordine', () => {
    const gates = drillGates('control', 0);
    const base = createAction(drillSetup('control', 0), {
      shooting: 40,
      dribbling: 40,
      passing: 40,
      control: 40,
    });
    const at = (p: Vec): ActionState => ({ ...base, player: { ...base.player, pos: p } });
    expect(stepTry('control', 0, 0, at(gates[1]!)).gate).toBe(0);
    expect(stepTry('control', 0, 0, at(gates[0]!)).gate).toBe(1);
    expect(stepTry('control', 0, 2, at(gates[2]!))).toEqual({ gate: 3, result: true });
  });

  it('senza la palla al piede la porta non conta', () => {
    const base = createAction(drillSetup('control', 0), {
      shooting: 40,
      dribbling: 40,
      passing: 40,
      control: 40,
    });
    const loose: ActionState = {
      ...base,
      player: { ...base.player, pos: drillGates('control', 0)[0]! },
      ball: { ...base.ball, owner: 'none' },
    };
    expect(stepTry('control', 0, 0, loose).gate).toBe(0);
  });

  it('tirare chiude il tentativo come fallito', () => {
    const r = play('control', 0, (s, i) => (i === 0 ? farShot(s) : chase(s, i, 0)));
    expect(r.result).toBe(false);
  });

  it('gli altri esercizi non hanno porte né tempo', () => {
    for (const skill of ['shooting', 'dribbling', 'passing'] as const) {
      expect(drillGates(skill, 0)).toEqual([]);
      expect(
        ticksLeft(
          skill,
          0,
          createAction(drillSetup(skill, 0), {
            shooting: 40,
            dribbling: 40,
            passing: 40,
            control: 40,
          }),
        ),
      ).toBeUndefined();
    }
  });
});

describe('serie di tentativi', () => {
  it('conta ogni tentativo una volta e finisce dopo quelli previsti', () => {
    let d = startDrill(createDrill('shooting'));
    expect(d.phase).toBe('action');
    for (let i = 0; i < CAREER.drill.tries; i++) {
      d = recordTry(d, i % 2 === 0);
      expect(d.phase).toBe('transition');
      // Un secondo esito per lo stesso tentativo non cambia nulla.
      expect(recordTry(d, true)).toBe(d);
      d = skipDrillTransition(d);
    }
    expect(d.phase).toBe('summary');
    expect(d.results).toHaveLength(CAREER.drill.tries);
    expect(successes(d)).toBe(Math.ceil(CAREER.drill.tries / 2));
    expect(skipDrillTransition(d)).toBe(d);
    expect(recordTry(d, true)).toBe(d);
  });

  it('la transizione passa col tempo di gioco e ignora tempi nulli o negativi', () => {
    let d = recordTry(startDrill(createDrill('control')), true);
    expect(advanceDrillTransition(d, 0)).toBe(d);
    expect(advanceDrillTransition(d, -5)).toBe(d);
    expect(advanceDrillTransition(d, Number.NaN)).toBe(d);
    d = advanceDrillTransition(d, PARAMS.challenge.transitionMs - 1);
    expect(d.phase).toBe('transition');
    d = advanceDrillTransition(d, 1);
    expect(d).toMatchObject({ phase: 'action', index: 1 });
  });

  it('prima di «Inizia» gli esiti non contano', () => {
    const d = createDrill('passing');
    expect(recordTry(d, true)).toBe(d);
    expect(startDrill(startDrill(d)).phase).toBe('action');
  });
});
