# Prototipo città, tappa 2b: sfida a cinque scenari — piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** le cinque azioni si giocano in fila contro un bersaglio dichiarato («almeno 3 su 5»), con
presentazione, transizione fra un'azione e l'altra e riepilogo finale con l'ostacolo più frequente.

**Architecture:** un modulo puro nuovo, `src/sim/challenge.ts`, tiene fase, sequenza, punteggio e
riepilogo e non importa `action.ts`. Un modulo di vista puro, `src/view/challengeView.ts`, trasforma
lo stato della sfida nelle righe da mostrare. `ActionScene` resta l'unica scena: gioca l'azione
corrente, consegna l'esito a `challenge.ts` e disegna il pannello della fase.

**Tech Stack:** TypeScript strict, Phaser 4.2.1, Vite, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-prototipo-citta-tappa2-sfida-design.md` §5 e §7.
Proposta e seconda sfida (§6) sono **fuori da questo piano** (2c).

## Global Constraints

- Ramo `proto-citta`, solo locale: **niente push**, `dev` non si tocca.
- `git add` solo con percorsi espliciti. Non committare iOS, `progression.json`, report e research_notes
  esterni, `docs/superpowers/*ios*`, `.DS_Store`, `founder-*`, `.impeccable/`, `.superpowers/`.
  `CHANGELOG.md`: in stage solo il proprio hunk (patch filtrata e `git apply --cached`).
- `src/sim/**`: nessun import di Phaser o DOM, niente `Math.random`, `Date.now`, `new Date`.
- `challenge.ts` **non tocca e non importa** `action.ts`. Nessuna modifica a `action.ts`, `mate.ts`,
  `pass.ts`, `shot.ts`, `src/input/`.
- Nessuna taratura: i valori di tappa 1 e `PARAMS.mate` restano come sono. Le posizioni degli scenari
  sono quelle della spec, copiate esatte. Se una misura dà un problema (compagno fuori schermo
  all'inizio), **non si corregge**: si riporta all'utente con due opzioni e i numeri misurati.
- Lo scenario cambia solo le posizioni, non le regole. Un difensore per scenario.
- Bersaglio 3 su 5, sempre cinque azioni giocate, massimo un punto per azione, stessa sequenza a ogni
  tentativo. Abilità 40 in tutto; il selettore di prova si vede solo nella presentazione.
- Nessun riavvio della singola azione dentro la sfida.
- Testi neutri: descrivono cosa è successo, non di chi è la colpa. Non si racconta che il rivale
  abbia segnato.
- Codice e nomi in inglese, commenti in italiano, testi a schermo in italiano. Nessun riferimento
  all'AI in commit e codice. Commit Conventional in italiano, uno per task, ognuno verde da solo.

**Comandi di verifica** (la directory conta):

```bash
cd packages/proto-citta && npx vitest run && npx tsc --noEmit -p . && npx vite build
cd <radice> && npx eslint packages/proto-citta && npx prettier --check packages/proto-citta
```

## Ipotesi dichiarate (la spec non le fissa)

1. Dopo la **quinta** azione la transizione si mostra lo stesso (senza titolo successivo), poi il
   riepilogo: così anche l'ultimo esito si legge.
2. Nel riepilogo della 2b c'è un solo pulsante, «Riprova sfida», che torna alla presentazione (dove
   sta il selettore abilità). «Avanti» arriva con la 2c.
3. All'inizio di ogni azione i puntatori già appoggiati vengono rilasciati (`releaseAll`): il pollice
   sul joystick va riappoggiato. È il modo più semplice per non ereditare uno swipe a metà.
4. Il tempo della transizione avanza con il delta di gioco già limitato a 250 ms per fotogramma, non
   con l'orologio di sistema: con la pagina nascosta Phaser non chiama `update`, quindi non scorre.

## Review Focus

1. Esito letto per più fotogrammi: l'azione si conta una volta sola → Task 1.
2. Tocco durante la transizione: la salta e non diventa né movimento né tiro, nemmeno al rilascio
   → Task 1 (fase) e Task 5 (prova nel browser).
3. Dito tenuto giù a cavallo di due azioni (joystick o swipe iniziato prima dell'esito): la nuova
   azione parte senza comandi → Task 4, prova in Task 5.
4. Pagina nascosta durante la transizione: al ritorno non è già finita → Task 1 (un passo molto lungo
   è responsabilità del chiamante, che lo limita) e Task 5.
5. Causa nuova aggiunta a `ALL_CAUSES` senza famiglia: il test di copertura fallisce → Task 2.

---

### Task 1: sequenza, fasi e punteggio della sfida

**Files:**
- Create: `packages/proto-citta/src/sim/challenge.ts`
- Modify: `packages/proto-citta/src/sim/params.ts` (sezione `challenge`)
- Modify: `packages/proto-citta/test/assist-probes.test.ts` (usa gli scenari da `PARAMS`)
- Test: `packages/proto-citta/test/challenge.test.ts`

**Interfaces:**
- Produces, in `params.ts`:

```ts
challenge: {
  target: 3,
  skill: 40,
  transitionMs: 1500,
  // Posizioni in metri, dalla spec §5. Il portiere parte sempre al centro della porta.
  scenarios: [
    { id: 'counter',  setup: { player: { x: 0, y: 4 },    mate: { x: 6, y: 18 },  defenders: [{ x: 0, y: 16 }] } },
    { id: 'wing',     setup: { player: { x: -15, y: 16 }, mate: { x: -2, y: 24 }, defenders: [{ x: -11, y: 20 }] } },
    { id: 'between',  setup: { player: { x: 0, y: 12 },   mate: { x: -7, y: 17 }, defenders: [{ x: 0, y: 17 }] } },
    { id: 'longshot', setup: { player: { x: 3, y: 9 },    mate: { x: -9, y: 20 }, defenders: [{ x: 2, y: 19 }] } },
    { id: 'box',      setup: { player: { x: 4, y: 21 },   mate: { x: -4, y: 23 }, defenders: [{ x: 2, y: 25 }] } },
  ],
}
```

  `params.ts` importa solo il tipo `ActionSetup`; `scenarios` è tipizzato
  `{ id: ScenarioId; setup: ActionSetup }[]` con `ScenarioId` esportato da `types.ts`
  (`'counter' | 'wing' | 'between' | 'longshot' | 'box'`).

- Produces, in `challenge.ts`:

```ts
export type ChallengePhase = 'intro' | 'action' | 'transition' | 'summary';
export interface ChallengeState {
  phase: ChallengePhase;
  /** Indice dell'azione corrente (in transizione: quella appena conclusa). */
  index: number;
  /** Un esito per azione conclusa, nell'ordine. */
  results: Outcome[];
  /** Solo in transizione. */
  transitionMsLeft: number;
}
export function createChallenge(): ChallengeState;                       // intro, index 0
export function startChallenge(c: ChallengeState): ChallengeState;       // intro → action
export function recordOutcome(c: ChallengeState, o: Outcome, params?: Params): ChallengeState;
export function advanceTransition(c: ChallengeState, ms: number, params?: Params): ChallengeState;
export function skipTransition(c: ChallengeState, params?: Params): ChallengeState;
export function points(c: ChallengeState): number;                       // esiti con kind 'goal'
export function currentScenario(c: ChallengeState, params?: Params): Scenario;
```

  Tutte le funzioni restituiscono uno stato nuovo o **lo stesso oggetto** quando non c'è nulla da fare
  (fase sbagliata). `recordOutcome` agisce solo in fase `action`. La transizione, finita o saltata,
  porta ad `action` con `index + 1`, oppure a `summary` se `results.length === scenarios.length`.

- [ ] **Step 1: test che falliscono** (`test/challenge.test.ts`)

```ts
const GOAL: Outcome = { kind: 'goal', cause: 'goal', scorer: 'player', shotBy: 'player' };
const MISS: Outcome = { kind: 'wide', cause: 'shot_wide_left', shotBy: 'player' };
const play = (outs: Outcome[]) =>
  outs.reduce((c, o) => skipTransition(recordOutcome(c, o)), startChallenge(createChallenge()));

it('starts on the intro and plays the five scenarios in the spec order', () => {
  expect(createChallenge()).toMatchObject({ phase: 'intro', index: 0, results: [] });
  const ids: string[] = [];
  let c = startChallenge(createChallenge());
  while (c.phase === 'action') { ids.push(currentScenario(c).id); c = skipTransition(recordOutcome(c, MISS)); }
  expect(ids).toEqual(['counter', 'wing', 'between', 'longshot', 'box']);
  expect(c.phase).toBe('summary');
});
it('uses the positions of the spec', () => {
  expect(PARAMS.challenge.scenarios.map((s) => s.setup)).toEqual([/* le cinque righe della tabella §5 */]);
});
it('counts an outcome once, however many times it is read', () => {
  const a = recordOutcome(startChallenge(createChallenge()), GOAL);
  expect(recordOutcome(a, GOAL)).toBe(a);
  expect(a.results).toHaveLength(1);
  expect(points(a)).toBe(1);
});
it('ignores outcomes outside the action phase', () => {
  const intro = createChallenge();
  expect(recordOutcome(intro, GOAL)).toBe(intro);
  const done = play([GOAL, GOAL, GOAL, GOAL, GOAL]);
  expect(recordOutcome(done, GOAL)).toBe(done);
});
it('gives at most one point per action', () => {
  expect(points(play([GOAL, GOAL, GOAL, GOAL, GOAL]))).toBe(5);
});
it('runs the transition for 1.5 s of game time, then moves on', () => {
  const t = recordOutcome(startChallenge(createChallenge()), MISS);
  expect(t).toMatchObject({ phase: 'transition', index: 0, transitionMsLeft: 1500 });
  const mid = advanceTransition(t, 1499);
  expect(mid.phase).toBe('transition');
  expect(advanceTransition(mid, 1)).toMatchObject({ phase: 'action', index: 1 });
  expect(advanceTransition(t, 0)).toBe(t);
});
it('skipping the transition goes straight to the next action', () => {
  const t = recordOutcome(startChallenge(createChallenge()), MISS);
  expect(skipTransition(t)).toMatchObject({ phase: 'action', index: 1 });
});
it('skip and advance do nothing outside the transition', () => {
  const a = startChallenge(createChallenge());
  expect(skipTransition(a)).toBe(a);
  expect(advanceTransition(a, 5000)).toBe(a);
});
it('shows the transition after the fifth action too, then the summary', () => {
  let c = play([MISS, MISS, MISS, MISS]);
  c = recordOutcome(c, GOAL);
  expect(c).toMatchObject({ phase: 'transition', index: 4 });
  expect(skipTransition(c).phase).toBe('summary');
});
it('start works only from the intro', () => {
  const a = startChallenge(createChallenge());
  expect(startChallenge(a)).toBe(a);
});
```

- [ ] **Step 2:** `npx vitest run test/challenge.test.ts` → FAIL (modulo assente).
- [ ] **Step 3:** aggiungi `ScenarioId` e `Scenario` a `types.ts`, la sezione `challenge` a `params.ts`,
  implementa `challenge.ts` con le firme sopra.
- [ ] **Step 4:** in `test/assist-probes.test.ts` sostituisci l'array `SCENARIOS` locale e la funzione
  `at` con `PARAMS.challenge.scenarios` (nome della riga: `` `${i + 1} ${id}` ``). Gli esiti delle
  sonde non devono cambiare: confronta la tabella stampata con `reports/proto-citta/tappa2a-sonde.md`.
- [ ] **Step 5:** `npx vitest run` → tutto verde; `npx tsc --noEmit -p .` pulito.
- [ ] **Step 6: commit** `feat(proto): sequenza, fasi e punteggio della sfida`

---

### Task 2: riepilogo e ostacolo più frequente

**Files:**
- Modify: `packages/proto-citta/src/sim/challenge.ts`
- Test: `packages/proto-citta/test/challenge-summary.test.ts`

**Interfaces:**
- Consumes: `ChallengeState`, `points` (Task 1); `ALL_CAUSES`, `CauseCode`, `Outcome` da `types.ts`.
- Produces:

```ts
export type ObstacleFamily = 'shot' | 'dribble' | 'pass' | 'possession' | 'loose' | 'time';
export const OBSTACLE_FAMILIES: Record<ObstacleFamily, readonly CauseCode[]>; // tabella della spec §5
export function familyOf(cause: CauseCode): ObstacleFamily | undefined;       // undefined per i gol
export interface ChallengeSummary {
  won: boolean;            // points >= target
  points: number;
  ownGoals: number;        // gol con scorer diverso da 'mate'
  mateGoals: number;       // gol con scorer 'mate', assist compresi
  assists: number;         // gol con assist
  rows: { scenario: ScenarioId; outcome: Outcome; point: boolean }[];
  /** Famiglie più frequenti fra le azioni senza punto, nell'ordine di OBSTACLE_FAMILIES. Vuoto con cinque punti. */
  obstacles: ObstacleFamily[];
}
export function summarize(c: ChallengeState, params?: Params): ChallengeSummary;
```

  `summarize` vale in ogni fase e descrive le azioni giocate fin lì.

- [ ] **Step 1: test che falliscono**

```ts
it('every cause that is not a goal belongs to exactly one family', () => {
  const all = Object.values(OBSTACLE_FAMILIES).flat();
  expect(new Set(all).size).toBe(all.length);
  const goals = ['goal', 'goal_carried', 'goal_post', 'goal_parried', 'goal_tackled'];
  expect([...all].sort()).toEqual(ALL_CAUSES.filter((c) => !goals.includes(c)).sort());
  for (const g of goals) expect(familyOf(g as CauseCode)).toBeUndefined();
});
it('wins at 3 and loses at 2', () => {
  expect(summarize(play([GOAL, GOAL, GOAL, MISS, MISS]))).toMatchObject({ won: true, points: 3 });
  expect(summarize(play([GOAL, GOAL, MISS, MISS, MISS]))).toMatchObject({ won: false, points: 2 });
});
it('tells own goals, mate goals and assists apart', () => {
  const ASSIST: Outcome = { kind: 'goal', cause: 'goal', scorer: 'mate', shotBy: 'mate', assist: true };
  const MATE: Outcome = { kind: 'goal', cause: 'goal_parried', scorer: 'mate', shotBy: 'mate' };
  expect(summarize(play([GOAL, ASSIST, MATE, MISS, MISS]))).toMatchObject({
    points: 3, ownGoals: 1, mateGoals: 2, assists: 1,
  });
});
it('lists the five actions with scenario, outcome and point', () => {
  const s = summarize(play([GOAL, MISS, MISS, MISS, MISS]));
  expect(s.rows.map((r) => r.scenario)).toEqual(['counter', 'wing', 'between', 'longshot', 'box']);
  expect(s.rows.map((r) => r.point)).toEqual([true, false, false, false, false]);
  expect(s.rows[1]!.outcome).toBe(MISS);
});
it('names the most frequent obstacle among the actions without a point', () => {
  const TACKLED: Outcome = { kind: 'lost', cause: 'tackled_closed_down' };
  const TIME: Outcome = { kind: 'timeout', cause: 'time_up' };
  expect(summarize(play([MISS, MISS, TACKLED, TIME, GOAL])).obstacles).toEqual(['shot']);
});
it('shows every tied family, in the fixed order', () => {
  const TACKLED: Outcome = { kind: 'lost', cause: 'mate_tackled' };
  const PASS: Outcome = { kind: 'intercepted', cause: 'pass_slow' };
  expect(summarize(play([PASS, TACKLED, MISS, GOAL, GOAL])).obstacles).toEqual(['shot', 'pass', 'possession']);
});
it('has no obstacle with five points', () => {
  expect(summarize(play([GOAL, GOAL, GOAL, GOAL, GOAL])).obstacles).toEqual([]);
});
it('a shot missed by the mate is still «shot»', () => {
  const MATE_MISS: Outcome = { kind: 'saved', cause: 'shot_saved', shotBy: 'mate' };
  expect(summarize(play([MATE_MISS, GOAL, GOAL, GOAL, GOAL])).obstacles).toEqual(['shot']);
});
it('describes a challenge still in progress', () => {
  const c = recordOutcome(startChallenge(createChallenge()), GOAL);
  expect(summarize(c)).toMatchObject({ points: 1, won: false });
  expect(summarize(c).rows).toHaveLength(1);
});
```

- [ ] **Step 2:** esegui → FAIL.
- [ ] **Step 3:** implementa. `OBSTACLE_FAMILIES` copia la tabella della spec §5 riga per riga.
- [ ] **Step 4:** `npx vitest run` verde, `tsc` pulito.
- [ ] **Step 5: commit** `feat(proto): riepilogo della sfida e ostacolo più frequente`

---

### Task 3: testi e righe dei pannelli

**Files:**
- Modify: `packages/proto-citta/src/text/it.ts`
- Create: `packages/proto-citta/src/view/challengeView.ts`
- Modify: `packages/proto-citta/src/view/projection.ts` (`cameraFor`)
- Modify: `packages/proto-citta/src/scenes/ActionScene.ts` (solo `computeCamera` → `cameraFor`)
- Test: `packages/proto-citta/test/challenge-view.test.ts`, `packages/proto-citta/test/text.test.ts`

**Interfaces:**
- Consumes: `ChallengeState`, `ChallengeSummary`, `summarize`, `points`, `currentScenario`,
  `ObstacleFamily`; `outcomeText` da `text/it.ts`.
- Produces, in `text/it.ts` (copia esatta):

```ts
export const SCENARIO_TITLE: Record<ScenarioId, string> = {
  counter: 'Contropiede', wing: 'Fascia', between: 'Tra le linee',
  longshot: 'Tiro da fuori', box: 'Occasione in area',
};
export const OBSTACLE_TEXT: Record<ObstacleFamily, string> = {
  shot: 'Tiro', dribble: 'Dribbling', pass: 'Passaggio',
  possession: 'Possesso', loose: 'Palla libera', time: 'Tempo scaduto',
};
export const CHALLENGE_TEXT = {
  introTitle: 'La sfida del rivale',
  introTarget: (target: number, total: number) => `Sfida: almeno ${target} su ${total}`,
  introBody: 'Cinque azioni, sempre le stesse. Gol tuo o del compagno: un punto.',
  start: 'Gioca',
  score: (pts: number, target: number) => `Punti ${pts} · bersaglio ${target}`,
  next: (title: string) => `Prossima: ${title}`,
  last: 'Ultima azione giocata.',
  skip: 'Tocca per continuare',
  won: 'Sfida vinta',
  lost: 'Sfida persa',
  total: (pts: number, total: number) => `${pts} su ${total}`,
  goals: (own: number, mate: number, assists: number) =>
    `Gol tuoi ${own} · gol del compagno ${mate} (assist ${assists})`,
  obstacle: (names: string) => `Ostacolo più frequente: ${names}`,
  noObstacle: 'Nessun ostacolo',
  retry: 'Riprova sfida',
  point: '●',
  noPoint: '○',
};
```

- Produces, in `view/challengeView.ts`:

```ts
export type Panel =
  | { kind: 'intro'; title: string; lines: string[]; button: string }
  | { kind: 'transition'; title: string; lines: string[]; hint: string; goal: boolean }
  | { kind: 'summary'; title: string; won: boolean; lines: string[]; rows: string[]; button: string };
/** Niente pannello mentre si gioca. */
export function challengePanel(c: ChallengeState, params?: Params): Panel | undefined;
```

  - intro: `title` = `introTitle`; `lines` = [`introTarget(3, 5)`, `introBody`]; `button` = `start`.
  - transition: `title` = titolo dello scenario appena concluso; `lines` =
    [`outcomeText(esito)`, `score(punti, 3)`, `next(titolo successivo)` oppure `last`];
    `hint` = `skip`; `goal` = l'esito è un gol.
  - summary: `title` = `won`/`lost`; `lines` = [`total`, `goals`, `obstacle(nomi uniti da « e »)` o
    `noObstacle`]; `rows` = una per azione: `` `${point|noPoint} ${titolo}: ${outcomeText(esito)}` ``.

- Produces, in `view/projection.ts`: `export function cameraFor(width: number, height: number): Camera`
  con il corpo oggi in `ActionScene.computeCamera`, che diventa `return cameraFor(w, h)`.

- [ ] **Step 1: test che falliscono**

```ts
// challenge-view.test.ts
it('shows no panel while an action is being played', () => {
  expect(challengePanel(startChallenge(createChallenge()))).toBeUndefined();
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
  expect(p.lines.at(-1)).toBe(CHALLENGE_TEXT.last);
});
it('the summary lists result, goals, obstacle and the five actions', () => {
  const ASSIST: Outcome = { kind: 'goal', cause: 'goal', scorer: 'mate', shotBy: 'mate', assist: true };
  const p = challengePanel(play([GOAL, ASSIST, GOAL, MISS, { kind: 'lost', cause: 'mate_tackled' }]))!;
  expect(p).toMatchObject({ kind: 'summary', title: 'Sfida vinta', won: true, button: 'Riprova sfida' });
  expect(p.lines).toEqual([
    '3 su 5', 'Gol tuoi 2 · gol del compagno 1 (assist 1)', 'Ostacolo più frequente: Tiro e Possesso',
  ]);
  if (p.kind !== 'summary') throw new Error();
  expect(p.rows).toHaveLength(5);
  expect(p.rows[0]).toBe(`● Contropiede: ${CAUSE_TEXT.goal}`);
  expect(p.rows[3]!.startsWith('○ Tiro da fuori: ')).toBe(true);
});
it('a mate miss is reported as his in the row', () => {
  const p = challengePanel(play([{ kind: 'saved', cause: 'shot_saved', shotBy: 'mate' }, MISS, MISS, MISS, MISS]))!;
  if (p.kind !== 'summary') throw new Error();
  expect(p.rows[0]).toContain(MATE_SHOT_TEXT.shot_saved);
});
it('five points: no obstacle', () => {
  expect(challengePanel(play([GOAL, GOAL, GOAL, GOAL, GOAL]))!.lines.at(-1)).toBe('Nessun ostacolo');
});
it('at 390×844 every mate is reachable at kick-off', () => {
  // Descrittivo: stampa per scenario x di schermo del compagno e se è fuori schermo.
  // Non fallisce se è fuori: il risultato va nel report (vedi Global Constraints).
});
// text.test.ts
it('every scenario and every obstacle family has a text', () => { /* chiavi di SCENARIO_TITLE e OBSTACLE_TEXT non vuote */ });
```

  Il test a 390×844 usa `cameraFor(390, 844)`, `followX(0, player.x, 390 / (2 * scale), PARAMS.field)`
  ripetuto fino a punto fisso, `toScreen` e `mateTouchPoint(..., 390, 48)`; stampa con `console.table`.

- [ ] **Step 2:** esegui → FAIL.
- [ ] **Step 3:** implementa testi, `challengePanel`, `cameraFor`.
- [ ] **Step 4:** `npx vitest run` verde, `tsc` pulito. Annota la tabella di visibilità per il Task 5.
- [ ] **Step 5: commit** `feat(proto): testi e pannelli della sfida`

---

### Task 4: la scena gioca la sfida

**Files:**
- Modify: `packages/proto-citta/src/scenes/ActionScene.ts`

**Interfaces:**
- Consumes: tutto `challenge.ts`; `challengePanel`, `Panel`; `PARAMS.challenge`.

Niente test unitari (Phaser): la verifica è il Task 5. Decisioni:

- [ ] **Step 1: stato.** Campo `private challenge = createChallenge()`. Via le costanti `SETUP` e
  `BODIES` di modulo: `BODIES` si calcola da `PARAMS.challenge.scenarios[0].setup.defenders.length`
  (un difensore in tutti gli scenari). `reset()` diventa `startAction()`: crea l'azione da
  `currentScenario(this.challenge).setup`, azzera `acc`, `camX`, scie, `lastShot`, `lastPost`,
  `lateKick`, `lateKickOf`, `dribbleNoteUntil`, pose, e chiama `router.releaseAll()` al posto di
  `dropPending()`. Abilità: `skillLevel`, predefinito `PARAMS.challenge.skill`.
- [ ] **Step 2: ciclo.** In `update`, con `ms = Math.min(deltaMs, MAX_FRAME_MS)`:
  - fase `action`: passi di simulazione come oggi; dopo i passi, se `this.cur.outcome`, allora
    `this.challenge = recordOutcome(this.challenge, this.cur.outcome)` e `router.releaseAll()`;
  - fase `transition`: `next = advanceTransition(this.challenge, ms)`; se la fase è cambiata in
    `action` chiama `startAction()`. La simulazione non avanza; `animate()` continua a girare un
    passo per tick di orologio, così il recupero del calcio si conclude sotto il pannello;
  - `intro` e `summary`: nessun passo. In `intro` l'azione del primo scenario è già creata e si
    vede ferma dietro il pannello.
- [ ] **Step 3: tocchi.** `handleUiTap` decide per fase e restituisce `true` (tocco consumato, mai
  passato al router) in ogni fase diversa da `action`:
  - `intro`: selettore abilità (ricrea l'azione ferma) o pulsante «Gioca» → `startChallenge` +
    `startAction()`; ogni altro punto: consumato senza effetto;
  - `transition`: qualunque punto → `skipTransition`, poi `startAction()` se la fase è `action`;
  - `summary`: pulsante «Riprova sfida» → `createChallenge()` + `startAction()` (azione ferma in
    presentazione); altrove: consumato;
  - `action`: `false` (nessun pulsante: via «Riprova» e il selettore).
  `onMove`/`onUp` non cambiano: per un id mai passato a `router.down` il router non fa nulla.
- [ ] **Step 4: disegno.** In `renderHud`: pulsante dribbling, linea di passaggio, area e segnale del
  compagno solo in fase `action`. Selettore abilità solo in `intro`. Al posto di banner e «Riprova»:
  il pannello di `challengePanel(this.challenge)`.
  - Sempre in fase `action`: in alto a sinistra una riga `N/5 · titolo scenario · Punti P`.
  - `intro`: pannello centrale scuro (stile dell'attuale banner: `COLORS.outline` 0,85, raggio 12),
    titolo 22 px, righe 16 px, pulsante giallo `COLORS.accent` 200×56 con testo scuro.
  - `transition`: pannello centrale; titolo 20 px giallo se `goal`, bianco altrimenti; righe 16 px;
    `hint` 12 px a opacità 0,6; in basso una barra larga quanto il pannello che si svuota con
    `transitionMsLeft / transitionMs`.
  - `summary`: pannello a tutta altezza utile (margine 16); titolo 24 px (giallo se vinta); righe
    16 px; le cinque `rows` a 13 px con a capo automatico entro il pannello; pulsante in fondo.
  Testi come `Phaser.GameObjects.Text` creati una volta in `create` e riusati (un blocco titolo, un
  blocco righe, un blocco elenco, un'etichetta pulsante, la riga di stato); `layout()` li posiziona.
  Il rettangolo del pulsante attivo sta in un solo campo `buttonRect` letto da `handleUiTap`.
- [ ] **Step 5:** `npx vitest run && npx tsc --noEmit -p . && npx vite build`, poi eslint e prettier
  dalla radice: tutto pulito.
- [ ] **Step 6: commit** `feat(proto): sfida a cinque azioni nella scena, con transizione e riepilogo`

---

### Task 5: prova nel browser a 390×844, report, changelog e memoria

**Files:**
- Create: `reports/proto-citta/tappa2b.md`, `reports/proto-citta/tappa2b/*.png`
- Modify: `CHANGELOG.md` (solo il proprio hunk), `.claude/memory/proto-citta-fisica-palla.md` o nuova
  nota `proto-citta-sfida.md` + `.claude/memory/MEMORY.md`

- [ ] **Step 1:** `npx vite --host` in background; Playwright a 390×844 con tocco (skill
  `game-playtest`). Lo stato si legge da `window.__action` (`challenge`, `cur`, `router`).
- [ ] **Step 2: controlli, ognuno con screenshot e valore letto:**
  1. presentazione: «Sfida: almeno 3 su 5», selettore visibile, azione ferma (tick 0 dopo 1 s);
  2. «Gioca» → fase `action`, `cur.tick` cresce, selettore e «Riprova» assenti;
  3. per ognuno dei cinque scenari: compagno in schermo o indicatore al bordo raggiungibile;
  4. fine azione → transizione con titolo, causa, punti, prossimo titolo; `results.length` sale di 1
     e resta fermo per tutta la transizione;
  5. tocco nella metà destra durante la transizione, con trascinamento da swipe: fase `action`,
     `index` + 1, e dopo 10 tick nessun `kick` del giocatore né evento `windup`, `ball.owner`
     ancora `player`; stesso controllo con un tocco sul punto del compagno (nessun passaggio);
  6. joystick tenuto giù dall'azione precedente: nella nuova azione il giocatore resta fermo finché
     il dito non viene riappoggiato;
  7. transizione lasciata scorrere: dura 1,5 s ± un fotogramma;
  8. pagina nascosta a metà transizione (`document.hidden` simulato con una seconda scheda in primo
     piano per 5 s): al ritorno `transitionMsLeft` è sceso di non più di 250 ms;
  9. riepilogo dopo cinque azioni: vinta/persa coerente con i punti, cinque righe leggibili senza
     uscire dal pannello, ostacolo coerente; «Riprova sfida» → presentazione, `results` vuoto;
  10. stessa sequenza al secondo tentativo (i cinque `setup` coincidono).
- [ ] **Step 3:** scrivi `reports/proto-citta/tappa2b.md`: esito dei dieci controlli, tabella di
  visibilità del compagno (Task 3), limiti. Nessun giudizio sul divertimento: quello è dell'utente.
- [ ] **Step 4:** `CHANGELOG.md` (sezione «Prototipo città, tappa 2b») e nota di memoria con le
  ipotesi dichiarate di questo piano e i valori di `PARAMS.challenge`.
- [ ] **Step 5:** review indipendente dell'intero blocco (`git diff <base>..HEAD` via stdin a
  `ai-codex standard`); correggi i rilievi fondati, riesegui i comandi di verifica.
- [ ] **Step 6: commit** `docs(proto): tappa 2b, sfida a cinque scenari`
