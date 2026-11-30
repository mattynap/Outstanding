# Prototipo città, tappa 1: una singola azione giocabile — piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** una singola azione d'attacco giocabile sull'iPhone in verticale, con comandi a due pollici
(joystick a sinistra; swipe per tirare, pulsante dribbling, tocco sul compagno), esito
deterministico e causa leggibile.

**Architecture:** pacchetto nuovo `packages/proto-citta` (Vite + Phaser 4 + TypeScript, niente
Angular). `src/sim/` è logica pura a passi fissi (1/60 s) che riceve un `TickInput` per passo e
restituisce il nuovo stato; `src/input/` traduce i tocchi in `TickInput` (funzioni pure, testabili);
`src/view/` proietta campo↔schermo in vista di tre quarti; `src/scenes/` è solo Phaser (input e disegno).

**Tech Stack:** TypeScript strict (tsconfig.base del repo), Phaser 4.2.1, Vite (ultima stabile),
Vitest dalla radice (`pnpm test`).

**Spec:** `docs/superpowers/specs/2026-12-01-prototipo-citta-design.md` (§3, §5, §6.2, §8 punto 3).
Quartiere, sfide, proposta, allenamento e riepilogo sono **fuori da questo piano**: si pianificano
dopo che l'utente ha provato i comandi sul telefono.

## Global Constraints

- Ramo `proto-citta`, solo locale: **niente push**, `dev` non si tocca.
- Non committare i file iOS e gli altri non tracciati elencati in `.ai/HANDOFF.md` ("Non committare"); usare sempre `git add` con percorsi espliciti.
- `eslint.config.js`, `CHANGELOG.md` e `pnpm-lock.yaml` hanno già modifiche iOS non committate: per questi file si mette in stage solo il proprio hunk (patch filtrata e `git apply --cached`), mai il file intero.
- `src/sim/**`: nessun import di Phaser, DOM, `Math.random`, `Date.now`, `new Date` (regola ESLint come per `packages/engine`).
- Nessun numero di gioco nel codice sim: tutti in `src/sim/params.ts` (oggetto `PARAMS`); le funzioni sim accettano `params: Params` come argomento con default `PARAMS`.
- Stessa situazione e stessi comandi → stesso esito. Porta, pali e collisioni uguali per tutti: l'abilità riduce solo lo scarto del tiro, non allarga la porta.
- **Collisioni della palla per segmento:** a ogni passo si controlla il segmento percorso dalla palla (posizione precedente → nuova), mai solo la posizione finale; vale per tiro, passaggio, linea di porta e pali. Se più contatti cadono nello stesso segmento vince il primo lungo il percorso.
- Passaggio: direzione data dal compagno toccato; destinazione fissata al momento del calcio (anche nel ritorno), la palla non corregge la traiettoria; l'abilità modifica velocità della palla e raggio di ricezione; intercettazioni sempre possibili e visibili.
- Rilasciare il joystick ferma soltanto il personaggio. Il pulsante dribbling scatta alla pressione e non genera mai tiri.
- Abilità 0–100, valori iniziali 40.
- Valori iniziali da provare (accettati dall'utente): metà campo 40×30 m, porta larga 5 m, azione da 15 s, scarto del tiro dato dalla curvatura dello swipe, ruolo del dito deciso dove si poggia.
- Codice e nomi in inglese, commenti in italiano, testi a schermo in italiano. Nessun riferimento all'AI in commit e codice. Commit Conventional in italiano.

## Review Focus

1. Un dito che parte a sinistra e scivola nella metà destra resta joystick fino al rilascio, senza mai tirare → test in Task 3.
2. `pointercancel` (notifica di sistema, gesto del browser) sul pollice sinistro equivale al rilascio: ferma e basta → test in Task 3.
3. Un frame lento (tab in background, scatto) non fa attraversare un difensore: collisioni per segmento (Task 2, 6) e al massimo `maxStepsPerFrame` passi per frame, il resto si scarta (Task 4).
4. Comandi dopo la fine dell'azione vengono ignorati: lo stato con `outcome` non cambia più → test in Task 1.
5. Tiro che sfiora il palo → esito `shot_post`, mai gol né "fuori" generico, anche con passo lungo → test in Task 2.

---

### Task 1: Pacchetto, tipi, parametri, movimento e controllo di palla

**Files:**
- Create: `packages/proto-citta/package.json`, `packages/proto-citta/tsconfig.json`
- Create: `packages/proto-citta/src/sim/types.ts`, `src/sim/params.ts`, `src/sim/vec.ts`, `src/sim/action.ts`
- Modify: `eslint.config.js` (blocco di purezza per `packages/proto-citta/src/sim/**/*.ts`, copia di quello del motore; globals browser per gli altri `packages/proto-citta/src/**/*.ts`)
- Test: `packages/proto-citta/test/action-move.test.ts`

**Interfaces:**
- Produces (`types.ts`):
```ts
export type Vec = { x: number; y: number };
export type Skills = { shooting: number; dribbling: number; passing: number; control: number };
export type ShotInput = { dir: Vec; power: number; curve: number }; // dir unitario in coordinate campo, power 0..1, curve -1..1
export type TickInput = { move: Vec; shoot?: ShotInput; dribble?: true; pass?: true }; // move: lunghezza 0..1
export const ALL_CAUSES = ['goal', 'shot_wide_left', 'shot_wide_right', 'shot_post', 'shot_saved', 'shot_too_weak',
  'shot_blocked', 'tackled_ball_far', 'tackled_closed_down', 'dribble_early', 'dribble_late',
  'pass_lane_blocked', 'pass_slow', 'return_missed', 'time_up'] as const;
export type CauseCode = (typeof ALL_CAUSES)[number];
export type Outcome = { kind: 'goal' | 'saved' | 'wide' | 'lost' | 'intercepted' | 'timeout'; cause: CauseCode };
export type SimEvent =
  | { type: 'shot' } | { type: 'save' } | { type: 'tackle' } | { type: 'pass' } | { type: 'received'; by: 'mate' | 'player' }
  | { type: 'dribble'; result: 'beaten' | 'early' | 'late' } | { type: 'intercepted' };
export type BallOwner = 'player' | 'mate' | 'none';
export interface Mover { pos: Vec; vel: Vec }
export interface DefenderState extends Mover { stunnedTicks: number; pressTicks: number; tackleTicks: number }
export interface ActionSetup { player: Vec; mate: Vec; defenders: Vec[] } // il portiere parte sempre a (0, field.goalLineY)
export interface ActionState {
  tick: number;
  skills: Skills;
  player: Mover & { facing: Vec; dribbleTicks: number; dribbleCooldown: number; lastDribble?: { result: 'early' | 'late'; tick: number } };
  ball: Mover & { owner: BallOwner; shot?: { speed: number }; pass?: { from: 'player' | 'mate'; target: Vec; laneBlockedAtStart: boolean } };
  mate: Mover & { holdTicks: number };
  keeper: Mover & { reactTicks: number };
  defenders: DefenderState[];
  events: SimEvent[]; // solo gli eventi dell'ultimo passo
  outcome?: Outcome;
}
```
- Produces (`params.ts`): `export const PARAMS` e `export type Params = typeof PARAMS`, con questi valori iniziali (unità: metri, m/s, tick a 60 Hz):
```ts
dt: 1 / 60, maxTicks: 900, maxStepsPerFrame: 5,
field: { halfWidth: 20, goalLineY: 30, goalHalfWidth: 2.5, postRadius: 0.12 },
player: { speed: 6, dribbleBurstSpeed: 9, dribbleBurstTicks: 18, dribbleCooldownTicks: 40 },
control: { ballOffsetAt0: 1.4, ballOffsetAt100: 0.6, ballFarThreshold: 1.0 },
shot: { minSpeed: 8, maxSpeed: 26, weakSpeed: 11, maxScatterRad: 0.35, skillScatterReduction: 0.8 },
keeper: { speed: 3, reach: 0.9, reactionTicks: 8 },
defender: { speed: 5.2, pressDistance: 2.2, closeInAfterTicks: 30, tackleRange: 0.9, tackleDelayTicks: 10, recoverTicks: 45, blockRadius: 0.5 },
dribble: { engageNear: 1.0, engageFarAt0: 2.0, engageFarAt100: 3.2, blameWindowTicks: 60 },
pass: { speedAt0: 10, speedAt100: 18, interceptRadius: 0.8, receiveRadiusAt0: 0.6, receiveRadiusAt100: 1.2, mateHoldTicks: 60 },
```
- Produces (`vec.ts`): `add, sub, scale, len, norm, dist, lerp(a: number, b: number, t: number): number, rotate(v: Vec, rad: number): Vec, distPointSegment(p: Vec, a: Vec, b: Vec): number, segmentParamAt(p: Vec, a: Vec, b: Vec): number` (parametro 0..1 del punto più vicino, per ordinare i contatti).
- Produces (`action.ts`): `createAction(setup: ActionSetup, skills: Skills, params?: Params): ActionState` e `step(state: ActionState, input: TickInput, params?: Params): ActionState` (non muta `state`). `export const INITIAL_SKILLS: Skills` = tutti 40.

- [ ] **Step 1: Crea il pacchetto.** `package.json` con nome `@outstanding/proto-citta`, `"type": "module"`, script `dev: "vite --host"`, `build: "vite build"`, `typecheck: "tsc -p tsconfig.json"`. Poi `pnpm --filter @outstanding/proto-citta add phaser@4.2.1` e `pnpm --filter @outstanding/proto-citta add -D vite`. `tsconfig.json` estende `../../tsconfig.base.json` con `lib: ["ES2022", "DOM"]`, include `src`, `test`.
- [ ] **Step 2: Scrivi i test che falliscono** in `test/action-move.test.ts`:
  - `moves at player speed`: setup `{ player: {x:0,y:10}, mate: {x:-8,y:14}, defenders: [] }`, 60 passi con `move {x:0,y:1}` → `player.pos.y` ≈ 16 (±0.05).
  - `releasing the joystick only stops`: dopo 30 passi di movimento, un passo con `move {x:0,y:0}` → `player.vel` = (0,0), `ball.owner === 'player'`, `outcome` undefined, nessun evento.
  - `ball offset follows control`: dopo 30 passi in avanti, distanza palla–giocatore = 1.4 con `control: 0` e 0.6 con `control: 100` (±0.01), palla davanti lungo `facing`.
  - `deterministic`: due esecuzioni con la stessa sequenza di 200 input producono stati `toEqual`.
  - `ignores input after outcome`: stato con `outcome` impostato a mano → `step` restituisce stato `toEqual` all'ingresso.
  - `times out`: setup senza difensori, 900 passi fermi → `outcome` `{ kind: 'timeout', cause: 'time_up' }`.
- [ ] **Step 3: Esegui** `pnpm vitest run packages/proto-citta/test/action-move.test.ts` → FAIL (moduli mancanti).
- [ ] **Step 4: Implementa** tipi, params, `vec.ts`, `createAction` e `step` con solo movimento, palla a `lerp(ballOffsetAt0, ballOffsetAt100, control/100)` davanti lungo `facing`, timeout a `maxTicks`. Portiere e difensori fermi per ora. Aggiungi i blocchi ESLint.
- [ ] **Step 5: Esegui** i test → PASS; `pnpm --filter @outstanding/proto-citta typecheck` e `pnpm eslint packages/proto-citta` → nessun errore.
- [ ] **Step 6: Commit** `feat(proto): pacchetto prototipo e movimento deterministico dell'azione`.

### Task 2: Tiro, porta, portiere, blocco (collisioni per segmento)

**Files:**
- Create: `packages/proto-citta/src/sim/shot.ts`
- Modify: `src/sim/action.ts`
- Test: `packages/proto-citta/test/action-shot.test.ts`

**Interfaces:**
- Consumes: Task 1.
- Produces: `shotDirection(input: ShotInput, shootingSkill: number, params?: Params): Vec` = `rotate(input.dir, input.curve * maxScatterRad * (1 - shooting/100 * skillScatterReduction))`; velocità palla = `lerp(minSpeed, maxSpeed, power)`. Tiro con `ball.owner !== 'player'` ignorato.
- Produces: `firstBallContact(s: ActionState, from: Vec, to: Vec, params: Params): { kind: 'defender' | 'keeper' | 'post' | 'line'; t: number; index?: number } | undefined` — riusato dal passaggio in Task 6.

Regole di esito, valutate sul segmento `from → to` del passo:
- difensore non stordito con `distPointSegment ≤ blockRadius` → `{ kind: 'lost', cause: 'shot_blocked' }`;
- portiere con `distPointSegment ≤ reach` → `saved`, causa `shot_too_weak` se `shot.speed < weakSpeed`, altrimenti `shot_saved`;
- palo: centri `(±goalHalfWidth, goalLineY)`, `distPointSegment ≤ postRadius` → `wide`/`shot_post`;
- attraversamento di `goalLineY`: x interpolata al punto di attraversamento; `|x| < goalHalfWidth` → `goal`; altrimenti `wide` con `shot_wide_left` (x<0) o `shot_wide_right`;
- uscita laterale oltre `halfWidth` → `wide` con il lato corrispondente;
- più contatti nello stesso segmento: vince quello con `t` minore (`segmentParamAt`).
- Portiere: prima del tiro segue `ball.x` limitato ai pali sulla linea; dopo il tiro attende `reactionTicks`, poi corre a `keeper.speed` verso il punto in cui la traiettoria attraversa la linea.

- [ ] **Step 1: Scrivi i test che falliscono:**
  - `clean shot is always a goal`: giocatore a (0,18), nessun difensore, tiro verso (2.2, 30), `power 1`, `curve 0` → `goal`, sia con `shooting: 0` sia con `shooting: 100`.
  - `outside the post stays out at any skill`: mira a (3.0, 30), `curve 0`, `shooting: 100` → `{ kind: 'wide', cause: 'shot_wide_right' }`.
  - `post is a post`: traiettoria che attraversa la linea a x = `goalHalfWidth` → `shot_post`; ripetuto con `dt: 1/10` (passo lungo) → ancora `shot_post`.
  - `skill reduces scatter`: `curve 0.5`, angolo tra `shotDirection` e `dir` a `shooting 100` < a `shooting 0`; con `curve 0` scarto 0 a ogni abilità.
  - `keeper saves within reach`: tiro centrale da (0,18) → `saved`, `shot_saved` con `power 1`, `shot_too_weak` con `power 0`.
  - `defender on the line blocks`: difensore in (0,22), tiro centrale → `shot_blocked`.
  - `fast ball cannot tunnel`: params con `dt: 1/10` (2,6 m per passo a piena potenza), difensore fra due posizioni consecutive della palla → `shot_blocked`.
  - `first contact wins`: difensori in (0,22) e (0,25) con `dt: 1/2` → `firstBallContact` restituisce `index` 0.
- [ ] **Step 2: Esegui** → FAIL.
- [ ] **Step 3: Implementa** `shot.ts` e l'integrazione in `step` (evento `shot` al tiro, `save` alla parata).
- [ ] **Step 4: Esegui** tutti i test del pacchetto → PASS.
- [ ] **Step 5: Commit** `feat(proto): tiro con scarto da abilità, porta fissa e collisioni per segmento`.

### Task 3: Proiezione di tre quarti e comandi a due pollici

**Files:**
- Create: `packages/proto-citta/src/view/projection.ts`, `src/input/joystick.ts`, `src/input/gesture.ts`, `src/input/router.ts`
- Test: `packages/proto-citta/test/input.test.ts`

**Interfaces:**
- Consumes: `Vec`, `TickInput`, `ShotInput` (Task 1).
- Produces:
```ts
// projection.ts
export interface Camera { originX: number; originY: number; scale: number; vScale: number } // px per metro; vScale ≈ 0.72
export function toScreen(p: Vec, cam: Camera): { x: number; y: number }; // y campo cresce verso l'alto dello schermo
export function toField(x: number, y: number, cam: Camera): Vec;
// joystick.ts
export function joystickVector(origin: {x:number;y:number}, current: {x:number;y:number}, radiusPx: number, deadZone?: number): Vec; // direzione campo, lunghezza 0..1, 0 sotto deadZone (default 0.15)
// gesture.ts
export type PointerSample = { x: number; y: number; t: number }; // t in ms
export type SwipeResult = { kind: 'shoot'; dirScreen: { x: number; y: number }; power: number; curve: number } | { kind: 'tap' } | { kind: 'none' };
export const GESTURE = { swipeMinPx: 30, swipeMaxMs: 350, tapMaxPx: 12, tapMaxMs: 250, speedMinPxMs: 0.4, speedMaxPxMs: 2.5, curveGain: 4 };
export function classifySwipe(samples: PointerSample[]): SwipeResult;
// router.ts
export interface Hotspots { dribbleButton: { x: number; y: number; r: number }; mate: { x: number; y: number }; mateHitRadius: number }
export class PointerRouter {
  constructor(screenWidth: number, cam: Camera, getHotspots: () => Hotspots, joystickRadiusPx?: number);
  down(id: number, x: number, y: number, t: number): void;
  move(id: number, x: number, y: number, t: number): void;
  up(id: number, x: number, y: number, t: number): void;
  cancel(id: number): void;
  resize(screenWidth: number, cam: Camera): void;
  /** Da chiamare una volta per passo fisso: move persistente, comandi una sola volta. */
  takeTickInput(): TickInput;
  joystick(): { origin: {x:number;y:number}; current: {x:number;y:number} } | undefined; // per il disegno
}
```
`classifySwipe`: lunghezza ≥ `swipeMinPx` e durata ≤ `swipeMaxMs` → `shoot`, `power` = clamp((velocità − speedMin)/(speedMax − speedMin), 0, 1), `curve` = clamp(deviazione perpendicolare massima con segno / lunghezza × `curveGain`, −1, 1); spostamento ≤ `tapMaxPx` e durata ≤ `tapMaxMs` → `tap`; altrimenti `none`.

Ruolo di un puntatore, deciso **al `down`** e fisso fino a `up`/`cancel`, in quest'ordine:
1. dentro `dribbleButton` → **dribbling emesso subito al `down`**; il puntatore è poi consumato (nessun tiro al rilascio).
2. entro `mateHitRadius` dal compagno, su qualunque metà → candidato passaggio: al rilascio `tap` → `pass`, qualunque altro risultato → niente.
3. metà sinistra e nessun joystick attivo → joystick.
4. metà destra → swipe: al rilascio `shoot` → tiro (direzione campo da `toField` su inizio e fine), altrimenti niente.
5. altrimenti (secondo dito a sinistra con joystick attivo) → ignorato.
Un joystick attivo resta joystick anche passando sopra il compagno o il pulsante.

- [ ] **Step 1: Scrivi i test che falliscono:**
  - `projection round trip`: `toField(toScreen(p))` ≈ p per 5 punti.
  - `joystick dead zone and clamp`: 5 px su raggio 60 → (0,0); 200 px verso l'alto → (0,1).
  - `dribble fires on press`: `down` nel pulsante, poi `takeTickInput()` senza `up` → `dribble: true`.
  - `dribble button never shoots`: `down` nel pulsante, swipe veloce di 150 px, `up` → nessun `takeTickInput()` contiene `shoot`.
  - `swipe up is a shot`: 120 px in 150 ms verso l'alto a destra → `shoot` con `curve` 0 e `power` > 0.
  - `curved swipe has signed curve`: arco verso destra → `curve` > 0; specchiato → < 0.
  - `tap on mate on the left passes`: compagno a sinistra, tocco breve su di lui senza joystick attivo → `pass`.
  - `tap on mate while moving passes`: joystick attivo con un dito, secondo dito tocca il compagno a sinistra → `pass` e `move` non nullo nello stesso tick.
  - `joystick keeps its role over the mate`: il dito del joystick scivola sopra il compagno e si alza lì → nessun `pass`.
  - `tap elsewhere is nothing`.
  - `simultaneous thumbs` (criterio 1): joystick in movimento e swipe a destra → un `takeTickInput()` con `move` non nullo **e** `shoot`.
  - `left release only stops` (criterio 4): dopo `up` del sinistro → `{ move: {x:0,y:0} }` senza altre chiavi.
  - `cancel equals release` (Review Focus 2).
  - `left finger crossing to right stays joystick` (Review Focus 1): parte a x=50, finisce a x=300 con movimento veloce → mai `shoot`.
  - `command consumed once`: dopo uno swipe, due `takeTickInput()` consecutivi: solo il primo ha `shoot`.
- [ ] **Step 2: Esegui** → FAIL.
- [ ] **Step 3: Implementa** i quattro moduli.
- [ ] **Step 4: Esegui** tutti i test → PASS.
- [ ] **Step 5: Commit** `feat(proto): proiezione di tre quarti e comandi a due pollici`.

### Task 4: Scena minima e prima prova sull'iPhone (movimento e tiro)

**Files:**
- Create: `packages/proto-citta/index.html`, `src/main.ts`, `src/scenes/ActionScene.ts`, `src/scenes/draw.ts`, `src/text/it.ts`
- Test: `packages/proto-citta/test/text.test.ts`

**Interfaces:**
- Consumes: Task 1–3.
- Produces: `CAUSE_TEXT: Record<CauseCode, string>` e `DRIBBLE_TEXT: Record<'beaten'|'early'|'late', string>` in `src/text/it.ts`. Testi:
  - goal "Gol! Tiro pulito.", shot_wide_left "Fuori a sinistra: hai calciato troppo a sinistra.", shot_wide_right "Fuori a destra: hai calciato troppo a destra.", shot_post "Palo! Un pelo troppo largo.", shot_saved "Parata: il portiere arrivava su quel tiro.", shot_too_weak "Tiro troppo debole: lo swipe era lento.", shot_blocked "Respinto: c'era un difensore sulla traiettoria.", tackled_ball_far "Palla persa: la tenevi troppo lontana dal piede.", tackled_closed_down "Palla persa: il difensore ti ha chiuso. Prova il dribbling.", dribble_early "Dribbling in anticipo: il difensore non era ancora vicino.", dribble_late "Dribbling in ritardo: era già addosso.", pass_lane_blocked "Intercettato: il difensore era già sulla linea del passaggio.", pass_slow "Intercettato: il passaggio era troppo lento.", return_missed "Palla persa: il compagno l'ha ridata dove eri, ma ti eri spostato.", time_up "Tempo scaduto.";
  - dribbling: beaten "Saltato!", early "Troppo presto", late "Troppo tardi".

Requisiti della scena:
- `index.html`: viewport con `user-scalable=no`, `touch-action: none`, `overscroll-behavior: none`, niente selezione di testo, sfondo pieno. Phaser con `Scale.RESIZE`, `input.addPointer(2)`, `pixelArt: true`.
- Ciclo a passo fisso: accumulatore con `PARAMS.dt`, al massimo `PARAMS.maxStepsPerFrame` passi per frame (il tempo in eccesso si scarta), `router.takeTickInput()` a ogni passo; disegno interpolato fra stato precedente e corrente.
- Disegno a codice in vista di tre quarti: metà campo offensiva (strisce d'erba, linee, porta con pali e rete con profondità), giocatore, compagno, portiere come figure pixel semplici, ombra della palla, ordinamento per profondità.
- Comandi a schermo: fantasma del joystick dove poggia il pollice; scia dello swipe con indicatore di intensità; pulsante dribbling fisso in basso a destra (raggio ≥ 44 px) già visibile; area di tocco del compagno (`mateHitRadius` ≥ 36 px).
- A fine azione banner con `CAUSE_TEXT[outcome.cause]` e pulsante "Riprova" che ricrea l'azione dallo stesso setup.
- Setup di questa prova: giocatore (0,12) con palla, compagno (-7,17), nessun difensore, portiere sulla linea.
- Pannello di prova piccolo in alto: abilità 20 / 40 / 70 (applicate a tutte e quattro), valore attivo visibile.
- `resize` aggiorna camera, router e posizione del pulsante.

- [ ] **Step 1: Scrivi `test/text.test.ts`:** ogni elemento di `ALL_CAUSES` ha un testo non vuoto in `CAUSE_TEXT`. Esegui → FAIL; implementa `it.ts` → PASS.
- [ ] **Step 2: Implementa** `index.html`, `main.ts`, `ActionScene.ts`, `draw.ts`.
- [ ] **Step 3: Verifica nel browser** con `pnpm --filter @outstanding/proto-citta dev` a 390×844: nessun errore in console; movimento, tiro e banner funzionano. Screenshot in `reports/proto-citta/tappa1-scena-minima.png`.
- [ ] **Step 4: Verifiche automatiche:** `pnpm vitest run packages/proto-citta`, typecheck, build, eslint del pacchetto → verdi.
- [ ] **Step 5: Commit** `feat(proto): scena minima con movimento e tiro`.
- [ ] **Step 6: Prima prova sull'iPhone.** Avvia il server, dai all'utente l'indirizzo di rete di Vite e chiedi un riscontro su movimento, swipe e sensazione del tiro. Le correzioni che emergono si fanno prima del Task 5.

### Task 5: Difensore che pressa, contrasto e dribbling a tempo

**Files:**
- Create: `packages/proto-citta/src/sim/defender.ts`, `src/sim/dribble.ts`
- Modify: `src/sim/action.ts`, `src/scenes/ActionScene.ts`, `src/scenes/draw.ts`
- Test: `packages/proto-citta/test/action-defend.test.ts`

**Interfaces:**
- Consumes: Task 1–2.
- Produces: `updateDefender(d: DefenderState, s: ActionState, params: Params): DefenderState`; `resolveDribble(s: ActionState, params: Params): 'beaten' | 'early' | 'late'`.

Regole:
- Difensore (se non stordito): bersaglio = punto sulla retta palla→centro porta a `pressDistance` dalla palla; dopo `closeInAfterTicks` passi consecutivi di pressione il bersaglio diventa la palla. Entro `tackleRange` dalla palla per `tackleDelayTicks` passi → palla persa.
- Causa della palla persa: `dribble_early`/`dribble_late` se l'ultimo dribbling fallito è entro `blameWindowTicks`; altrimenti `tackled_ball_far` se distanza palla–giocatore > `ballFarThreshold`, altrimenti `tackled_closed_down`.
- Dribbling (ignorato in cooldown o senza palla): d = distanza dal difensore non stordito più vicino; `d > lerp(engageFarAt0, engageFarAt100, dribbling/100)` → `early`; `d < engageNear` → `late`; altrimenti `beaten` (quel difensore `stunnedTicks = recoverTicks`). In ogni caso scatto a `dribbleBurstSpeed` per `dribbleBurstTicks` nella direzione di `move` (o perpendicolare al difensore se `move` è nullo), poi cooldown. Evento `dribble` con il risultato.

- [ ] **Step 1: Scrivi i test che falliscono:**
  - `defender closes in and tackles a still player`: giocatore fermo in (0,15), difensore in (0,19) → entro 120 passi `outcome.kind === 'lost'`.
  - `low control means ball far`: giocatore che avanza dritto, `control 0` → `tackled_ball_far`; `control 100` → `tackled_closed_down`.
  - `dribble too early`: difensore a 5 m → `early`, difensore non stordito.
  - `dribble too late`: difensore a 0.8 m → `late`.
  - `dribble in window beats`: difensore a 1.8 m, `dribbling 40` → `beaten` e `stunnedTicks === 45`.
  - `skill widens window`: difensore a 3.0 m → `early` con `dribbling 0`, `beaten` con `dribbling 100`.
  - `failed dribble is blamed`: dribbling `late`, poi contrasto entro 60 passi → `dribble_late`.
  - `dribble never shoots`: 100 passi con `dribble: true` → nessun evento `shot`.
- [ ] **Step 2: Esegui** → FAIL.
- [ ] **Step 3: Implementa** `defender.ts`, `dribble.ts` e l'integrazione; nella scena aggiungi il difensore in (0,17) e il testo del dribbling sopra il giocatore per circa 1 s.
- [ ] **Step 4: Esegui** tutti i test → PASS.
- [ ] **Step 5: Commit** `feat(proto): difensore che pressa e dribbling a finestra di tempo`.

### Task 6: Passaggio, intercettazione e ritorno a destinazione fissa

**Files:**
- Create: `packages/proto-citta/src/sim/pass.ts`
- Modify: `src/sim/action.ts`, `src/scenes/ActionScene.ts`, `src/scenes/draw.ts`
- Test: `packages/proto-citta/test/action-pass.test.ts`

**Interfaces:**
- Consumes: Task 1–5, `firstBallContact` (Task 2).
- Produces: `passLaneBlocked(s: ActionState, from: Vec, to: Vec, params: Params): boolean` (usata anche dal disegno della linea).

Regole:
- `pass` con palla al giocatore: `target` = posizione del compagno al tocco; velocità `lerp(speedAt0, speedAt100, passing/100)`; `laneBlockedAtStart` = `passLaneBlocked` al tocco. La direzione non cambia durante il volo.
- Intercettazione per segmento: difensore non stordito con `distPointSegment ≤ interceptRadius` → `{ kind: 'intercepted', cause: laneBlockedAtStart ? 'pass_lane_blocked' : 'pass_slow' }`.
- Ricezione per segmento: il destinatario riceve se il segmento passa entro `lerp(receiveRadiusAt0, receiveRadiusAt100, passing/100)` da lui; altrimenti la palla prosegue libera e, uscita dal campo, termina `lost` con `pass_slow` (andata) o `return_missed` (ritorno). Una palla libera si riprende avvicinandosi entro lo stesso raggio.
- Il compagno tiene palla `mateHoldTicks`, poi calcia verso la **posizione del giocatore in quel momento**, fissata come `target`; stessa velocità e stesse regole di intercettazione.

- [ ] **Step 1: Scrivi i test che falliscono:**
  - `free pass is received`: nessun difensore, giocatore (0,15), compagno (-6,18) → `received` by `mate`, poi, restando fermo, `ball.owner === 'player'`.
  - `blocked lane at tap`: difensore in (-3,16.5) → `intercepted` con `pass_lane_blocked`.
  - `slow pass`: difensore che entra nella linea durante il volo (posizionato per arrivarci solo con `passing 0`) → `passing 0`: `pass_slow`; `passing 100`: ricevuto.
  - `skill widens reception`: compagno spostato a mano di 1.0 m dopo il tocco → `passing 0` non ricevuto, `passing 100` ricevuto.
  - `return pass does not chase`: dopo il calcio del compagno il giocatore corre lateralmente; la direzione di `ball.vel` resta identica a ogni passo fino alla ricezione o all'uscita.
  - `return missed`: il giocatore si allontana di 5 m dopo il calcio del compagno → `lost` con `return_missed`.
  - `fast pass cannot tunnel`: `dt: 1/10`, difensore fra due posizioni consecutive → intercettato.
- [ ] **Step 2: Esegui** → FAIL.
- [ ] **Step 3: Implementa** `pass.ts` e l'integrazione; nella scena la linea tenue giocatore→compagno diventa rossa quando `passLaneBlocked` è vero.
- [ ] **Step 4: Esegui** tutti i test → PASS.
- [ ] **Step 5: Commit** `feat(proto): passaggio con destinazione fissa e intercettazioni visibili`.

### Task 7: Azione completa, verifiche e prova finale sull'iPhone

**Files:**
- Modify: `src/scenes/ActionScene.ts`, `src/scenes/draw.ts`, `CHANGELOG.md` (voce "Prototipo città, tappa 1" nella sezione non rilasciata; solo il proprio hunk in stage)

- [ ] **Step 1: Setup completo** della scena: giocatore (0,12) con palla, compagno (-7,17), difensore (0,17), portiere sulla linea; difensore con colore distinto e ordinato per profondità.
- [ ] **Step 2: Verifica nel browser** a 390×844: un'azione per ciascun esito raggiungibile a mano (gol, parata, fuori, palo, palla persa, intercettazione) con il banner giusto. Screenshot in `reports/proto-citta/tappa1-browser.png`.
- [ ] **Step 3: Verifiche automatiche:** `pnpm test`, typecheck, build ed eslint del pacchetto → verdi.
- [ ] **Step 4: Review del blocco** con `git diff 8cbae93..HEAD -- packages/proto-citta eslint.config.js | ~/.ai/shell/ai-codex standard "Review del prototipo: correttezza della sim deterministica, regole di docs/superpowers/specs/2026-12-01-prototipo-citta-design.md §6.2 e del piano docs/superpowers/plans/2026-12-01-prototipo-citta-tappa1-azione.md, comandi a due pollici"`; correggi i problemi reali.
- [ ] **Step 5: Review finale indipendente** di tutto il ramo da un revisore nuovo sul modello più capace; correggi i problemi reali.
- [ ] **Step 6: Commit** `feat(proto): azione completa giocabile su telefono` (con `CHANGELOG.md`).
- [ ] **Step 7: Prova dell'utente sull'iPhone:** i quattro criteri della tappa: (1) movimento e swipe insieme; (2) il dribbling non tira mai; (3) il compagno si raggiunge mentre ci si muove; (4) rilasciare il joystick ferma soltanto. Esito e impressioni in `reports/proto-citta/tappa1-prova.md`. La tappa 2 si pianifica solo dopo.
