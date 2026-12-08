import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/sim/career/story-content';
import { newStory, sceneById, type StoryOutcome } from '../src/sim/career/story';
import { endingStory, nextStep, outcomeLine, storyPanel, type StoryStep } from '../src/view/storyView';
import { CAST_TEXT, STORY_TEXT, STORY_UI } from '../src/text/story.it';
import { moneyText, SKILL_TEXT } from '../src/text/it';

const scene = (id: string) => sceneById(id)!;

function walk(id: string): StoryStep[] {
  const out: StoryStep[] = ['open'];
  for (let s = nextStep(scene(id), 'open'); s; s = nextStep(scene(id), s)) out.push(s);
  return out;
}

describe('storyView', () => {
  it('sequenza dei passi: la seconda battuta c’è solo se il testo la ha', () => {
    expect(walk('bell')).toEqual(['open', 'second', 'choose', 'react']);
    expect(walk('tunnel')).toEqual(['open', 'second', 'choose', 'react']);
    expect(nextStep(scene('bell'), 'react')).toBeUndefined();
  });

  it('ogni scena ha la seconda battuta e il parlante atteso', () => {
    for (const sc of SCENES) expect(walk(sc.id), sc.id).toEqual(['open', 'second', 'choose', 'react']);
    const expected: Record<string, string> = {
      delivery: 'Aldo Bertazzi',
      selfie: 'Dario Ferrante',
      connection: 'Tino Moscardi',
      receipt: 'Gigi Salvemini',
      echo: 'Tino Moscardi',
    };
    for (const [id, name] of Object.entries(expected))
      expect(storyPanel(scene(id), newStory(), 'open').speaker, id).toBe(name);
  });

  it('echo: il rapporto con la Stampa sceglie la versione della prima battuta', () => {
    const s = newStory();
    s.bonds.press = -1;
    const open = STORY_TEXT.echo.open as { warm: string; cold: string };
    expect(storyPanel(scene('echo'), s, 'open').line).toBe(open.cold);
    expect(storyPanel(scene('echo'), newStory(), 'open').line).toBe(open.warm);
  });

  it('salta la seconda battuta se manca', () => {
    const noSecond = { ...scene('bell'), id: 'bell' as const };
    const saved = STORY_TEXT.bell.second;
    delete STORY_TEXT.bell.second;
    try {
      expect(nextStep(noSecond, 'open')).toBe('choose');
    } finally {
      STORY_TEXT.bell.second = saved;
    }
  });

  it('open: titolo, chi parla, battuta e pulsante Avanti', () => {
    const p = storyPanel(scene('bell'), newStory(), 'open');
    expect(p.title).toBe(STORY_TEXT.bell.title);
    expect(p.speaker).toBe(CAST_TEXT.coach);
    expect(p.button).toBe(STORY_UI.next);
    expect(p.choices).toBeUndefined();
    expect(p.final).toBeUndefined();
  });

  it('sceglie la versione fredda se il rapporto di openBy è negativo', () => {
    const s = newStory();
    s.bonds.rival = -1;
    const open = STORY_TEXT.bell.open as { warm: string; cold: string };
    expect(storyPanel(scene('bell'), s, 'open').line).toBe(open.cold);
    expect(storyPanel(scene('bell'), newStory(), 'open').line).toBe(open.warm);
  });

  it('tunnel: open del Mister, second del Rivale, ciascuno col proprio rapporto', () => {
    const s = newStory();
    s.bonds.rival = -1;
    const t = STORY_TEXT.tunnel;
    const open = t.open as { warm: string; cold: string };
    const second = t.second as { warm: string; cold: string };
    const a = storyPanel(scene('tunnel'), s, 'open');
    const b = storyPanel(scene('tunnel'), s, 'second');
    expect(a.speaker).toBe(CAST_TEXT.coach);
    expect(a.line).toBe(open.warm);
    expect(b.speaker).toBe(CAST_TEXT.rival);
    expect(b.line).toBe(second.cold);
  });

  it('second con testo unico è lo stesso per tutti', () => {
    const s = newStory();
    s.bonds.coach = -1;
    expect(storyPanel(scene('bell'), s, 'second').line).toBe(STORY_TEXT.bell.second);
  });

  it('choose: tre risposte con indici 0-2, in ordine e senza pulsante', () => {
    const p = storyPanel(scene('bell'), newStory(), 'choose');
    expect(p.choices).toEqual(STORY_TEXT.bell.choices.map((label, index) => ({ index, label })));
    expect(p.button).toBeUndefined();
  });

  it('react: reazione della risposta data, effetti e pulsante Continua', () => {
    const o: StoryOutcome = { scene: 'bell', choice: 1, bonds: { coach: -1 }, money: 0 };
    const p = storyPanel(scene('bell'), newStory(), 'react', o);
    expect(p.line).toBe(STORY_TEXT.bell.reactions[1]);
    expect(p.effects).toBe(outcomeLine(o));
    expect(p.button).toBe(STORY_UI.go);
    // Solo la reazione chiude la scena, anche quando non è cambiato niente.
    expect(p.final).toBe(true);
    const none: StoryOutcome = { scene: 'bell', choice: 0, bonds: {}, money: 0 };
    expect(storyPanel(scene('bell'), newStory(), 'react', none).final).toBe(true);
  });

  it('outcomeLine: rapporti, soldi e abilità cambiati', () => {
    const o: StoryOutcome = {
      scene: 'bell',
      choice: 0,
      bonds: { coach: 1, press: -1 },
      money: 400,
      skill: 'shooting',
    };
    expect(outcomeLine(o)).toBe(
      `${STORY_UI.bond.coach} ▲ · ${STORY_UI.bond.press} ▼ · +${moneyText(400)} · ${SKILL_TEXT.shooting} ▲`,
    );
  });

  it('outcomeLine: abilità al tetto (non definita) non viene nominata, soldi reali', () => {
    const o: StoryOutcome = { scene: 'bell', choice: 2, bonds: {}, money: -150 };
    expect(outcomeLine(o)).toBe(moneyText(-150));
    expect(outcomeLine(o)).not.toContain('▲');
    expect(outcomeLine({ ...o, money: 0 })).toBe('');
  });

  it('endingStory: senza risposte non c’è nulla da raccontare', () => {
    expect(endingStory(newStory())).toBeUndefined();
  });

  it('endingStory: profilo e una riga per rapporto, col tono del segno', () => {
    const s = newStory();
    s.answers = { campetto: 0, bell: 0 };
    s.bonds = { coach: 2, rival: 0, press: -1 };
    const e = endingStory(s)!;
    expect(e.profile).toEqual({
      name: STORY_UI.profile.heart.name,
      line: STORY_UI.profile.heart.line,
    });
    expect(e.bonds).toEqual([
      STORY_UI.bondLine.coach.good,
      STORY_UI.bondLine.rival.flat,
      STORY_UI.bondLine.press.bad,
    ]);
  });
});
