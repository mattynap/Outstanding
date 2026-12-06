import { describe, expect, it } from 'vitest';
import {
  acceptProposal,
  createCampaign,
  createChallenge,
  toProposal,
  withChallenge,
  OBSTACLE_FAMILIES,
  recordOutcome,
  skipTransition,
  startChallenge,
} from '../src/sim/challenge';
import { PARAMS } from '../src/sim/params';
import type { Outcome } from '../src/sim/types';
import {
  CAUSE_TEXT,
  CHALLENGE_TEXT,
  MATE_SHOT_TEXT,
  OBSTACLE_TEXT,
  SCENARIO_TITLE,
} from '../src/text/it';
import { campaignPanel, challengePanel, statusLine } from '../src/view/challengeView';
import { cameraFor, followX, mateTouchPoint, toScreen } from '../src/view/projection';

const GOAL: Outcome = { kind: 'goal', cause: 'goal', scorer: 'player', shotBy: 'player' };
const MISS: Outcome = { kind: 'wide', cause: 'shot_wide_left', shotBy: 'player' };
const play = (outs: Outcome[]) =>
  outs.reduce((c, o) => skipTransition(recordOutcome(c, o)), startChallenge(createChallenge()));

describe('campaign panels', () => {
  const afterFirst = (outs: Outcome[]) => toProposal(withChallenge(createCampaign(), play(outs)));
  const WIN = [GOAL, GOAL, GOAL, MISS, MISS];
  const LOSS = [GOAL, MISS, MISS, MISS, MISS];

  it('follows the challenge in progress until the first summary', () => {
    expect(campaignPanel(createCampaign())).toEqual(challengePanel(createChallenge()));
  });

  it('a won first challenge brings the observer, a lost one the rival', () => {
    const won = campaignPanel(afterFirst(WIN))!;
    expect(won).toMatchObject({ kind: 'proposal', title: 'L’osservatore' });
    expect(won.lines[0]).toBe('«Fammi vedere contro uno vero.»');
    const lost = campaignPanel(afterFirst(LOSS))!;
    expect(lost).toMatchObject({ kind: 'proposal', title: 'Il rivale' });
    expect(lost.lines[0]).toBe('«Rivincita, ma porto un amico.»');
  });

  it('both proposals have one button, towards the second challenge', () => {
    for (const outs of [WIN, LOSS]) {
      const p = campaignPanel(afterFirst(outs))!;
      expect('buttons' in p && p.buttons).toEqual([{ id: 'accept', label: 'Seconda sfida' }]);
    }
  });

  it('the second intro says what changes and the status line marks the second challenge', () => {
    const k = acceptProposal(afterFirst(LOSS));
    const p = campaignPanel(k)!;
    expect(p).toMatchObject({ kind: 'intro', title: 'La seconda sfida' });
    expect(p.lines).toEqual([
      'Sfida: almeno 3 su 5',
      'Le stesse cinque azioni, con un difensore in più.',
    ]);
    expect(statusLine(startChallenge(k.second))).toBe('2ª · 1/5 · Contropiede · Punti 0');
  });

  it('the final summary puts the two challenges side by side', () => {
    const second = [GOAL, GOAL, GOAL, GOAL, MISS].reduce(
      (c, o) => skipTransition(recordOutcome(c, o)),
      startChallenge(createChallenge(1)),
    );
    const p = campaignPanel(withChallenge(acceptProposal(afterFirst(LOSS)), second))!;
    expect(p).toMatchObject({ kind: 'final', won: true });
    expect(p.lines).toEqual([
      'Prima: 1 su 5 · persa',
      'Seconda: 4 su 5 · vinta',
      'Ostacolo prima: Tiro',
      'Ostacolo seconda: Tiro',
    ]);
    if (p.kind !== 'final') throw new Error('final expected');
    expect(p.rows).toEqual([
      '1ª 2ª',
      '●  ●  Contropiede',
      '○  ●  Fascia',
      '○  ●  Tra le linee',
      '○  ●  Tiro da fuori',
      '○  ○  Occasione in area',
    ]);
    expect(p.buttons).toEqual([
      { id: 'retry', label: 'Riprova seconda sfida' },
      { id: 'restart', label: 'Ricomincia' },
    ]);
  });
});

describe('challenge panels', () => {
  it('shows no panel while an action is being played', () => {
    const c = startChallenge(createChallenge());
    expect(challengePanel(c)).toBeUndefined();
    expect(statusLine(c)).toBe('1/5 · Contropiede · Punti 0');
  });

  it('the intro states the target and never says the rival scored', () => {
    const p = challengePanel(createChallenge())!;
    expect(p.kind).toBe('intro');
    expect(p.lines[0]).toBe('Sfida: almeno 3 su 5');
    expect(JSON.stringify(p)).not.toMatch(/ha segnato|ha fatto/i);
  });

  it('the transition shows the finished action, its cause, the score and the next title', () => {
    const p = challengePanel(recordOutcome(startChallenge(createChallenge()), GOAL))!;
    expect(p).toMatchObject({ kind: 'transition', title: 'Contropiede', goal: true });
    expect(p.lines).toEqual([CAUSE_TEXT.goal, 'Punti 1 · bersaglio 3', 'Prossima: Fascia']);
  });

  it('after the fifth action the transition has no next title', () => {
    const p = challengePanel(recordOutcome(play([MISS, MISS, MISS, MISS]), MISS))!;
    expect(p).toMatchObject({ kind: 'transition', title: 'Occasione in area', goal: false });
    expect(p.lines.at(-1)).toBe(CHALLENGE_TEXT.last);
  });

  it('the summary lists result, goals, obstacle and the five actions', () => {
    const ASSIST: Outcome = {
      kind: 'goal',
      cause: 'goal',
      scorer: 'mate',
      shotBy: 'mate',
      assist: true,
    };
    const p = challengePanel(
      play([GOAL, ASSIST, GOAL, MISS, { kind: 'lost', cause: 'mate_tackled' }]),
    )!;
    expect(p).toMatchObject({
      kind: 'summary',
      title: 'Sfida vinta',
      won: true,
      buttons: [
        { id: 'forward', label: 'Avanti' },
        { id: 'retry', label: 'Riprova sfida' },
      ],
    });
    expect(p.lines).toEqual([
      '3 su 5',
      'Gol tuoi 2 · gol del compagno 1 (assist 1)',
      'Ostacolo più frequente: Tiro e Possesso',
    ]);
    if (p.kind !== 'summary') throw new Error('summary expected');
    expect(p.rows).toHaveLength(5);
    expect(p.rows[0]).toBe(`● Contropiede: ${CAUSE_TEXT.goal}`);
    expect(p.rows[3]!.startsWith('○ Tiro da fuori: ')).toBe(true);
  });

  it('a lost challenge says so', () => {
    expect(challengePanel(play([GOAL, GOAL, MISS, MISS, MISS]))).toMatchObject({
      title: 'Sfida persa',
      won: false,
    });
  });

  it('a mate miss is reported as his in the row', () => {
    const p = challengePanel(
      play([{ kind: 'saved', cause: 'shot_saved', shotBy: 'mate' }, MISS, MISS, MISS, MISS]),
    )!;
    if (p.kind !== 'summary') throw new Error('summary expected');
    expect(p.rows[0]).toContain(MATE_SHOT_TEXT.shot_saved);
  });

  it('five points: no obstacle', () => {
    expect(challengePanel(play([GOAL, GOAL, GOAL, GOAL, GOAL]))!.lines.at(-1)).toBe(
      'Nessun ostacolo',
    );
  });

  it('every scenario and every obstacle family has a text', () => {
    for (const s of PARAMS.challenge.scenarios) {
      expect(SCENARIO_TITLE[s.id]?.trim().length).toBeGreaterThan(0);
    }
    for (const f of Object.keys(OBSTACLE_FAMILIES) as (keyof typeof OBSTACLE_FAMILIES)[]) {
      expect(OBSTACLE_TEXT[f]?.trim().length).toBeGreaterThan(0);
    }
  });

  it('reports where the mate stands on a 390×844 screen at kick-off (descriptive)', () => {
    const W = 390;
    const HIT = 40;
    const rows: Record<string, unknown> = {};
    for (const { id, setup } of PARAMS.challenge.scenarios) {
      const cam = cameraFor(W, 844);
      // La telecamera parte dal centro e segue il giocatore nello stesso fotogramma.
      const camX = followX(0, setup.player.x, W / (2 * cam.scale), PARAMS.field);
      cam.originX = Math.round(W / 2 - camX * cam.scale);
      const m = toScreen(setup.mate, cam);
      const touch = mateTouchPoint({ x: m.x, y: m.y - cam.scale }, W, HIT + 8);
      rows[id] = {
        camX: Number(camX.toFixed(2)),
        'compagno x': Math.round(m.x),
        'tocco x': Math.round(touch.x),
        'tocco y': Math.round(touch.y),
        'fuori schermo': touch.offscreen ? 'sì' : 'no',
        'cerchio tagliato': touch.x < HIT || touch.x > W - HIT ? 'sì' : 'no',
        'giocatore x': Math.round(toScreen(setup.player, cam).x),
      };
      expect(Number.isFinite(touch.x)).toBe(true);
    }
    console.table(rows);
  });
});
