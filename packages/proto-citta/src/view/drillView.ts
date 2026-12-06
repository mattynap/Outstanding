import type { DrillReport } from '../sim/career/career';
import { CAREER } from '../sim/career/content';
import { successes, type DrillState } from '../sim/career/drills';
import { PARAMS, type Params } from '../sim/params';
import { CHALLENGE_TEXT, DRILL_TEXT as T, MATCH_TEXT, SKILL_TEXT } from '../text/it';
import type { Panel } from './challengeView';

/** Il percorso a tempo, per la riga di stato; assente negli esercizi senza porte. */
export interface CourseView {
  gate: number;
  gates: number;
  ticksLeft: number;
}

/** Riga in alto mentre si prova: esercizio, tentativo, riuscite e, nel percorso, porte e secondi. */
export function drillStatus(d: DrillState, course?: CourseView, params: Params = PARAMS): string {
  const line = T.status(SKILL_TEXT[d.skill], d.index + 1, CAREER.drill.tries, successes(d));
  if (!course) return line;
  const seconds = Math.ceil(course.ticksLeft * params.dt * 10) / 10;
  return `${line}\n${T.course(course.gate, course.gates, seconds)}`;
}

/** Cosa ha dato l'esercizio: crescita, tetto raggiunto o niente. */
export function drillOutcomeLine(r: DrillReport): string {
  const name = SKILL_TEXT[r.skill];
  if (r.after > r.before) return T.grown(name, r.before, r.after, r.cap);
  if (!r.passed) return T.notEnough(CAREER.drill.needed);
  return T.atCap(name, r.cap);
}

/** Pannello dell'esercizio: presentazione, tra un tentativo e l'altro, riepilogo. */
export function drillPanel(
  d: DrillState,
  skill: number,
  cap: number,
  report: DrillReport | undefined,
): Panel | undefined {
  const { tries, needed } = CAREER.drill;
  if (d.phase === 'action') return undefined;
  if (d.phase === 'intro') {
    return {
      kind: 'intro',
      title: T.title(SKILL_TEXT[d.skill]),
      lines: [
        T.tip[d.skill],
        T.target(needed, tries),
        skill >= cap ? T.atCap(SKILL_TEXT[d.skill], cap) : T.level(skill, cap),
      ],
      buttons: [
        { id: 'start', label: T.start },
        { id: 'back', label: MATCH_TEXT.back },
      ],
    };
  }
  if (d.phase === 'transition') {
    const hit = d.results[d.results.length - 1] === true;
    const left = tries - d.results.length;
    return {
      kind: 'transition',
      title: hit ? T.hit : T.miss,
      lines: [T.score(successes(d), needed), left ? T.left(left) : T.last],
      hint: CHALLENGE_TEXT.skip,
      goal: hit,
    };
  }
  const passed = successes(d) >= needed;
  return {
    kind: 'summary',
    title: passed ? T.passed : T.failed,
    won: passed,
    lines: [T.total(successes(d), tries), ...(report ? [drillOutcomeLine(report)] : [])],
    rows: [],
    buttons: [
      { id: 'back', label: MATCH_TEXT.back },
      { id: 'again', label: T.again },
    ],
  };
}
