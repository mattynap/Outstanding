import type { CareerState } from './career';
import { skillCap, stageById } from './career';
import { CAREER, type SkillId } from './content';
import {
  BOND_IDS,
  SCENES,
  newStory,
  sceneAfter,
  type BondId,
  type SceneDef,
  type SceneId,
  type StoryState,
  type Voice,
} from './story-content';

export type { StoryState } from './story-content';
export { newStory, sceneAfter };

export interface StoryOutcome {
  scene: SceneId;
  choice: number;
  bonds: Partial<Record<BondId, 1 | -1>>;
  money: number;
  skill?: SkillId;
}

export function sceneById(id: string): SceneDef | undefined {
  return SCENES.find((s) => s.id === id);
}

/** Applica la risposta alla scena in attesa. Senza scena o con una scelta non valida: `undefined`. */
export function answerScene(
  c: CareerState,
  choice: number,
): { career: CareerState; outcome: StoryOutcome } | undefined {
  const id = c.story.pending;
  const scene = id && sceneById(id);
  if (!scene || !Number.isInteger(choice) || choice < 0 || choice > 2) return undefined;
  const def = scene.choices[choice]!;

  const bonds = { ...c.story.bonds };
  // Negli esiti va solo ciò che è cambiato davvero: un legame già al limite non mostra freccia.
  const moved: StoryOutcome['bonds'] = {};
  for (const b of BOND_IDS) {
    const d = def.bonds[b];
    if (!d) continue;
    bonds[b] = Math.max(-CAREER.bondLimit, Math.min(CAREER.bondLimit, bonds[b] + d));
    if (bonds[b] !== c.story.bonds[b]) moved[b] = d;
  }

  let money = c.money;
  let skills = c.skills;
  let skill: SkillId | undefined;
  for (const e of def.effects ?? []) {
    if (e.kind === 'money') {
      const prize = stageById(scene.after)!.money;
      money = Math.max(0, money + Math.round(prize * e.share));
    } else if (c.skills[e.skill] < skillCap(c)) {
      skill = e.skill;
      skills = { ...skills, [e.skill]: skills[e.skill] + 1 };
    }
  }

  const { pending: _pending, ...rest } = c.story;
  const story: StoryState = { ...rest, bonds, answers: { ...c.story.answers, [scene.id]: choice } };
  return {
    career: { ...c, money, skills, story },
    outcome: { scene: scene.id, choice, bonds: moved, money: money - c.money, skill },
  };
}

/** Il rapporto sceglie la versione della battuta: da zero in su è calda; senza rapporto, calda. */
export function variant(s: StoryState, bond: BondId | undefined): 'warm' | 'cold' {
  return bond && s.bonds[bond] < 0 ? 'cold' : 'warm';
}

/** La voce più usata; a parità vince quella della scena più avanti fra i pari merito. */
export function profile(s: StoryState): Voice | undefined {
  const count: Partial<Record<Voice, { n: number; last: number }>> = {};
  SCENES.forEach((scene, i) => {
    const a = s.answers[scene.id];
    if (a === undefined) return;
    const v = scene.choices[a]?.voice;
    if (!v) return;
    count[v] = { n: (count[v]?.n ?? 0) + 1, last: i };
  });
  let best: Voice | undefined;
  for (const v of Object.keys(count) as Voice[]) {
    const x = count[v]!;
    const b = best && count[best]!;
    if (!b || x.n > b.n || (x.n === b.n && x.last > b.last)) best = v;
  }
  return best;
}

export function bondTone(n: number): 'good' | 'flat' | 'bad' {
  return n > 0 ? 'good' : n < 0 ? 'bad' : 'flat';
}
