import {
  BOND_IDS,
  type BondId,
  type CastId,
  type SceneDef,
  type StoryState,
} from '../sim/career/story-content';
import { bondTone, profile, variant, type StoryOutcome } from '../sim/career/story';
import { SKILL_TEXT, moneyText } from '../text/it';
import { CAST_TEXT, STORY_TEXT, STORY_UI, type Line } from '../text/story.it';

export type StoryStep = 'open' | 'second' | 'choose' | 'react';

export interface StoryPanel {
  title: string;
  speaker: string;
  line: string;
  choices?: { index: number; label: string }[];
  effects?: string;
  button?: string;
  /** Vero solo nella reazione: il pulsante chiude la scena invece di aprire il passo dopo. */
  final?: boolean;
}

// Frecce come simboli: le parole (nomi dei rapporti e delle abilità) vengono da `src/text/`.
const UP = '▲';
const DOWN = '▼';

export function nextStep(scene: SceneDef, step: StoryStep): StoryStep | undefined {
  switch (step) {
    case 'open':
      return STORY_TEXT[scene.id].second === undefined ? 'choose' : 'second';
    case 'second':
      return 'choose';
    case 'choose':
      return 'react';
    case 'react':
      return undefined;
  }
}

function pick(line: Line, s: StoryState, by: BondId | undefined): string {
  return typeof line === 'string' ? line : line[variant(s, by)];
}

/** Chi parla: il primo personaggio; nel tunnel la prima battuta è del Mister, la seconda del Rivale. */
function speakerOf(scene: SceneDef, step: StoryStep): CastId {
  if (scene.id === 'tunnel') return step === 'open' ? 'coach' : 'rival';
  return scene.cast[0]!;
}

export function storyPanel(
  scene: SceneDef,
  s: StoryState,
  step: StoryStep,
  outcome?: StoryOutcome,
): StoryPanel {
  const text = STORY_TEXT[scene.id];
  const speaker = CAST_TEXT[speakerOf(scene, step)];
  const head = { title: text.title, speaker };
  const second = text.second === undefined ? undefined : pick(text.second, s, scene.secondBy);
  switch (step) {
    case 'open':
      return { ...head, line: pick(text.open, s, scene.openBy), button: STORY_UI.next };
    case 'second':
      return { ...head, line: second ?? '', button: STORY_UI.next };
    case 'choose':
      // La battuta resta sotto gli occhi mentre si risponde: l'ultima pronunciata.
      return {
        ...head,
        line: second ?? pick(text.open, s, scene.openBy),
        choices: text.choices.map((label, index) => ({ index, label })),
      };
    case 'react':
      return {
        ...head,
        line: text.reactions[outcome?.choice ?? 0]!,
        effects: outcome ? outcomeLine(outcome) : '',
        button: STORY_UI.go,
        final: true,
      };
  }
}

/** Solo ciò che è cambiato davvero: rapporti, soldi, abilità. Niente di nuovo: stringa vuota. */
export function outcomeLine(o: StoryOutcome): string {
  const parts: string[] = [];
  for (const b of BOND_IDS) {
    const d = o.bonds[b];
    if (d) parts.push(`${STORY_UI.bond[b]} ${d > 0 ? UP : DOWN}`);
  }
  if (o.money !== 0) parts.push(o.money > 0 ? `+${moneyText(o.money)}` : moneyText(o.money));
  if (o.skill) parts.push(`${SKILL_TEXT[o.skill]} ${UP}`);
  return parts.join(' · ');
}

export interface EndingStory {
  profile?: { name: string; line: string };
  bonds: string[];
}

/** Il racconto del finale; senza risposte (carriera vecchia o scene saltate) non c'è nulla da dire. */
export function endingStory(s: StoryState): EndingStory | undefined {
  if (Object.keys(s.answers).length === 0) return undefined;
  const voice = profile(s);
  return {
    profile: voice && STORY_UI.profile[voice],
    bonds: BOND_IDS.map((b) => STORY_UI.bondLine[b][bondTone(s.bonds[b])]),
  };
}
