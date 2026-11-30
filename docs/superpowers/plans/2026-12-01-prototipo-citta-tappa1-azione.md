# Prototipo città, tappa 1: una singola azione giocabile — piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** una singola azione d'attacco giocabile sull'iPhone in verticale, con comandi a due pollici
(joystick a sinistra; swipe per tirare, pulsante dribbling, tocco sul compagno a destra), esito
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

- Ramo `proto-citta`, solo locale: **niente push**.
- Non committare i file iOS e gli altri non tracciati elencati in `.ai/HANDOFF.md` ("Non committare"); usare sempre `git add` con percorsi espliciti.
- `src/sim/**`: nessun import di Phaser, DOM, `Math.random`, `Date.now`, `new Date` (regola ESLint come per `packages/engine`).
- Nessun numero di gioco nel codice sim: tutti in `src/sim/params.ts` (oggetto `PARAMS`); le funzioni sim accettano `params: Params` come argomento con default `PARAMS`.
- Stessa situazione e stessi comandi → stesso esito. Porta, pali e collisioni uguali per tutti: l'abilità riduce solo lo scarto del tiro, non allarga la porta.
- Passaggio: direzione data dal compagno toccato; l'abilità modifica velocità della palla e raggio di ricezione; intercettazioni sempre possibili e visibili.
- Rilasciare il joystick ferma soltanto il personaggio. Il pulsante dribbling non genera mai tiri.
- Abilità 0–100, valori iniziali 40.
- Codice e nomi in inglese, commenti in italiano, testi a schermo in italiano. Nessun riferimento all'AI in commit e codice. Commit Conventional in italiano.

## Review Focus

1. Un dito che parte a sinistra e scivola nella metà destra resta joystick fino al rilascio, senza mai tirare → test in Task 5.
2. `pointercancel` (notifica di sistema, gesto del browser) sul pollice sinistro equivale al rilascio: ferma e basta → test in Task 5.
3. Un frame lento (tab in background, scatto) non fa attraversare un difensore: al massimo `maxStepsPerFrame` passi per frame, il resto si scarta → Task 6 (accumulatore) con verifica manuale.
4. Comandi dopo la fine dell'azione vengono ignorati: lo stato con `outcome` non cambia più → test in Task 1.
5. Tiro che colpisce il palo → esito `shot_post`, mai gol né "fuori" generico → test in Task 2.

---

### Task 1: Pacchetto, tipi, parametri, movimento e controllo di palla

**Files:**
- Create: `packages/proto-citta/package.json`, `packages/proto-citta/tsconfig.json`
- Create: `packages/proto-citta/src/sim/types.ts`, `src/sim/params.ts`, `src/sim/vec.ts`, `src/sim/action.ts`
- Modify: `eslint.config.js` (blocco di purezza per `packages/proto-citta/src/sim/**/*.ts`, copia di quello del motore; globals browser per `packages/proto-citta/src/{scenes,input,view}/**/*.ts` e `src/main.ts`)
- Test: `packages/proto-citta/test/action-move.test.ts`

**Interfaces:**
- Produces (`types.ts`):
```ts
export type Vec = { x: number; y: number };
export type Skills = { shooting: number; dribbling: number; passing: number; control: number };
export type ShotInput = { dir: Vec; power: number; curve: number }; // dir unitario in coordinate campo, power 0..1, curve -1..1
export type TickInput = { move: Vec; shoot?: ShotInput; dribble?: true; pass?: true }; // move: lunghezza 0..1
export type CauseCode =
  | 'goal' | 'shot_wide_left' | 'shot_wide_right' | 'shot_post' | 'shot_saved' | 'shot_too_weak'
  | 'shot_blocked' | 'tackled_ball_far' | 'tackled_closed_down' | 'dribble_early' | 'dribble_late'
  | 'pass_lane_blocked' | 'pass_slow' | 'time_up';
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
  ball: Mover & { owner: BallOwner; shot?: { speed: number }; pass?: { from: 'player' | 'mate'; laneBlockedAtStart: boolean } };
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
- Produces (`vec.ts`): `add, sub, scale, len, norm, dist, lerp(a: number, b: number, t: number): number, rotate(v: Vec, rad: number): Vec, distPointSegment(p: Vec, a: Vec, b: Vec): number`.
- Produces (`action.ts`): `createAction(setup: ActionSetup, skills: Skills, params?: Params): ActionState` e `step(state: ActionState, input: TickInput, params?: Params): ActionState` (non muta `state`). `export const INITIAL_SKILLS: Skills` = tutti 40.

- [ ] **Step 1: Crea il pacchetto.** `package.json` con nome `@outstanding/proto-citta`, `"type": "module"`, script `dev: "vite --host"`, `build: "vite build"`, `typecheck: "tsc -p tsconfig.json"`. Poi `pnpm --filter @outstanding/proto-citta add phaser@4.2.1` e `pnpm --filter @outstanding/proto-citta add -D vite`. `tsconfig.json` estende `../../tsconfig.base.json` con `lib: ["ES2022", "DOM"]`, include `src`, `test`.
- [ ] **Step 2: Scrivi i test che falliscono** in `test/action-move.test.ts`:
  - `moves at player speed`: setup `{ player: {x:0,y:10}, mate: {x:-8,y:14}, defenders: [] }`, 60 passi con `move {x:0,y:1}` → `player.pos.y` ≈ 16 (±0.05).
  - `releasing the joystick only stops`: dopo 30 passi di movimento, un passo con `move {x:0,y:0}` → `player.vel` = (0,0), `ball.owner === 'player'`, `outcome` undefined, nessun evento.
  - `ball offset follows control`: dopo 30 passi di movimento in avanti, distanza palla–giocatore = 1.4 con `control: 0` e 0.6 con `control: 100` (±0.01), palla davanti nella direzione `facing`.
  - `deterministic`: due esecuzioni con la stessa sequenza di 200 input producono stati `toEqual`.
  - `ignores input after outcome`: stato con `outcome` impostato a mano → `step` restituisce stato `toEqual` all'ingresso.
  - `times out`: setup senza difensori, 900 passi fermi → `outcome` `{ kind: 'timeout', cause: 'time_up' }`.
- [ ] **Step 3: Esegui** `pnpm vitest run packages/proto-citta/test/action-move.test.ts` → FAIL (moduli mancanti).
- [ ] **Step 4: Implementa** tipi, params, `vec.ts`, `createAction` e `step` con solo movimento (velocità = `move` × `player.speed`, `facing` aggiornato quando `move` ≠ 0), palla posta a `lerp(ballOffsetAt0, ballOffsetAt100, control/100)` davanti lungo `facing`, timeout a `maxTicks`. Portiere e difensori fermi per ora. Aggiungi il blocco ESLint.
- [ ] **Step 5: Esegui** i test → PASS; `pnpm --filter @outstanding/proto-citta typecheck` e `pnpm eslint packages/proto-citta` → nessun errore.
- [ ] **Step 6: Commit** `feat(proto): pacchetto prototipo e movimento deterministico dell'azione`.

### Task 2: Tiro, porta, portiere, blocco

**Files:**
- Create: `packages/proto-citta/src/sim/shot.ts`
- Modify: `src/sim/action.ts`
- Test: `packages/proto-citta/test/action-shot.test.ts`

**Interfaces:**
- Consumes: Task 1 (`step`, `createAction`, `Params`, `vec.ts`).
- Produces: `shotDirection(input: ShotInput, shootingSkill: number, params?: Params): Vec` = `rotate(input.dir, input.curve * maxScatterRad * (1 - shooting/100 * skillScatterReduction))`; velocità palla = `lerp(minSpeed, maxSpeed, power)`. Il tiro con `ball.owner !== 'player'` è ignorato.

Regole di esito (ogni passo, dopo il movimento della palla):
- difensore non stordito entro `blockRadius` dalla palla → `{ kind: 'lost', cause: 'shot_blocked' }`;
- portiere entro `reach` dalla palla → `saved` con causa `shot_too_weak` se `shot.speed < weakSpeed`, altrimenti `shot_saved`;
- palla oltre `goalLineY`: `|x| <= goalHalfWidth - postRadius` → `goal`; `|x| <= goalHalfWidth + postRadius` → `wide`/`shot_post`; altrimenti `wide` con `shot_wide_left` (x<0) o `shot_wide_right`;
- palla oltre `halfWidth` lateralmente → `wide` con lato corrispondente.
- Portiere: prima del tiro segue `ball.x` limitato ai pali sulla linea; dopo il tiro attende `reactionTicks`, poi corre a `keeper.speed` verso il punto in cui la traiettoria attraversa la linea.

- [ ] **Step 1: Scrivi i test che falliscono:**
  - `clean shot is always a goal`: giocatore a (0,18), nessun difensore, tiro `dir` verso (2.2, 30), `power 1`, `curve 0` → `goal`, sia con `shooting: 0` sia con `shooting: 100`.
  - `outside the post stays out at any skill`: mira a (3.0, 30), `curve 0`, `shooting: 100` → `{ kind: 'wide', cause: 'shot_wide_right' }`.
  - `post is a post`: mira con x d'arrivo = `goalHalfWidth` esatto → `cause: 'shot_post'`.
  - `skill reduces scatter`: `curve 0.5`, angolo tra `shotDirection` e `dir` a `shooting 100` < a `shooting 0`; con `curve 0` lo scarto è 0 a ogni abilità.
  - `keeper saves within reach`: tiro centrale (verso (0,30)) da (0,18) → `saved`, causa `shot_saved` con `power 1`, `shot_too_weak` con `power 0`.
  - `defender on the line blocks`: difensore in (0,22) e tiro centrale → `shot_blocked`.
- [ ] **Step 2: Esegui** → FAIL.
- [ ] **Step 3: Implementa** `shot.ts` e l'integrazione in `step` (evento `shot` al tiro, `save` alla parata).
- [ ] **Step 4: Esegui** tutti i test del pacchetto → PASS.
- [ ] **Step 5: Commit** `feat(proto): tiro con scarto da abilità, porta fissa e portiere`.

### Task 3: Difensore che pressa, contrasto e dribbling a tempo

**Files:**
- Create: `packages/proto-citta/src/sim/defender.ts`, `src/sim/dribble.ts`
- Modify: `src/sim/action.ts`
- Test: `packages/proto-citta/test/action-defend.test.ts`

**Interfaces:**
- Consumes: Task 1–2.
- Produces: `updateDefender(d: DefenderState, s: ActionState, params: Params): DefenderState`; `resolveDribble(s: ActionState, params: Params): 'beaten' | 'early' | 'late'`.

Regole:
- Difensore (se non stordito): bersaglio = punto sulla retta palla→centro porta a `pressDistance` dalla palla; dopo `closeInAfterTicks` passi consecutivi di pressione il bersaglio diventa la palla. Se resta entro `tackleRange` dalla palla per `tackleDelayTicks` passi → palla persa.
- Causa della palla persa: `dribble_early`/`dribble_late` se l'ultimo dribbling fallito è avvenuto entro `blameWindowTicks`; altrimenti `tackled_ball_far` se la distanza palla–giocatore > `ballFarThreshold`, altrimenti `tackled_closed_down`.
- Dribbling (ignorato se in cooldown o senza palla): d = distanza dal difensore non stordito più vicino; `d > lerp(engageFarAt0, engageFarAt100, dribbling/100)` → `early`; `d < engageNear` → `late`; altrimenti `beaten` (quel difensore `stunnedTicks = recoverTicks`). In ogni caso scatto a `dribbleBurstSpeed` per `dribbleBurstTicks` nella direzione di `move` (o perpendicolare al difensore se `move` è nullo), poi cooldown. Evento `dribble` con il risultato.

- [ ] **Step 1: Scrivi i test che falliscono:**
  - `defender closes in and tackles a still player`: giocatore fermo in (0,15), difensore in (0,19) → entro 120 passi `outcome.kind === 'lost'`.
  - `low control means ball far`: stesso scenario ma giocatore che avanza dritto, `control 0` → causa `tackled_ball_far`; `control 100` → `tackled_closed_down`.
  - `dribble too early`: difensore a 5 m, dribbling → evento `early`, difensore non stordito.
  - `dribble too late`: difensore a 0.8 m → `late`.
  - `dribble in window beats`: difensore a 1.8 m, `dribbling 40` → `beaten` e `stunnedTicks === 45`.
  - `skill widens window`: difensore a 3.0 m → `early` con `dribbling 0`, `beaten` con `dribbling 100`.
  - `failed dribble is blamed`: dribbling `late`, poi contrasto entro 60 passi → causa `dribble_late`.
  - `dribble button never shoots`: 100 passi con `dribble: true` a ogni passo → nessun evento `shot`, palla mai in tiro.
- [ ] **Step 2: Esegui** → FAIL.
- [ ] **Step 3: Implementa** `defender.ts`, `dribble.ts` e l'integrazione.
- [ ] **Step 4: Esegui** tutti i test → PASS.
- [ ] **Step 5: Commit** `feat(proto): difensore che pressa e dribbling a finestra di tempo`.

### Task 4: Passaggio, intercettazione e ritorno del compagno

**Files:**
- Create: `packages/proto-citta/src/sim/pass.ts`
- Modify: `src/sim/action.ts`
- Test: `packages/proto-citta/test/action-pass.test.ts`

**Interfaces:**
- Consumes: Task 1–3.
- Produces: `passLaneBlocked(s: ActionState, from: Vec, to: Vec, params: Params): boolean` (esportata anche per il disegno della linea in Task 6).

Regole:
- `pass` con palla al giocatore: palla verso la posizione attuale del compagno a `lerp(speedAt0, speedAt100, passing/100)`; `laneBlockedAtStart` = `passLaneBlocked` al momento del tocco.
- Palla in passaggio entro `interceptRadius` da un difensore non stordito → `{ kind: 'intercepted', cause: laneBlockedAtStart ? 'pass_lane_blocked' : 'pass_slow' }`.
- Compagno riceve se la palla gli arriva entro `lerp(receiveRadiusAt0, receiveRadiusAt100, passing/100)`; la palla prosegue oltre altrimenti e, uscita dal campo, l'azione termina `lost` con `pass_slow`.
- Il compagno tiene palla `mateHoldTicks`, poi la ripassa al giocatore puntando alla sua posizione corrente a ogni passo (stessa velocità, stessa regola di intercettazione); il giocatore la riceve entro `receiveRadiusAt100`.

- [ ] **Step 1: Scrivi i test che falliscono:**
  - `free pass is received`: nessun difensore, giocatore (0,15), compagno (-6,18) → evento `received` by `mate`, poi dopo il ritorno `ball.owner === 'player'`.
  - `blocked lane at tap`: difensore in (-3,16.5) → `intercepted` con `pass_lane_blocked`.
  - `slow pass`: difensore che entra nella linea durante il volo (posto in modo da arrivarci solo con `passing 0`) → `passing 0`: `pass_slow`; `passing 100`: ricevuto.
  - `skill widens reception`: compagno in movimento simulato spostandolo a mano di 1.0 m dopo il tocco → `passing 0` non ricevuto, `passing 100` ricevuto.
- [ ] **Step 2: Esegui** → FAIL.
- [ ] **Step 3: Implementa** `pass.ts` e l'integrazione.
- [ ] **Step 4: Esegui** tutti i test → PASS.
- [ ] **Step 5: Commit** `feat(proto): passaggio al compagno con intercettazioni visibili`.

### Task 5: Proiezione di tre quarti e comandi a due pollici

**Files:**
- Create: `packages/proto-citta/src/view/projection.ts`, `src/input/joystick.ts`, `src/input/gesture.ts`, `src/input/router.ts`
- Test: `packages/proto-citta/test/input.test.ts`

**Interfaces:**
- Produces:
```ts
// projection.ts
export interface Camera { originX: number; originY: number; scale: number; vScale: number } // px per metro; vScale ≈ 0.72
export function toScreen(p: Vec, cam: Camera): { x: number; y: number }; // y campo cresce verso l'alto dello schermo
export function toField(x: number, y: number, cam: Camera): Vec;
// joystick.ts
export function joystickVector(origin: {x:number;y:number}, current: {x:number;y:number}, radiusPx: number, deadZone?: number): Vec; // direzione campo (asse y invertito), lunghezza 0..1, 0 sotto deadZone (default 0.15)
// gesture.ts
export type PointerSample = { x: number; y: number; t: number }; // t in ms
export interface RightLayout { dribbleButton: { x: number; y: number; r: number }; mate: { x: number; y: number }; mateHitRadius: number }
export type RightGesture =
  | { kind: 'dribble' } | { kind: 'pass' } | { kind: 'none' }
  | { kind: 'shoot'; dirScreen: { x: number; y: number }; power: number; curve: number };
export const GESTURE = { swipeMinPx: 30, swipeMaxMs: 350, tapMaxPx: 12, tapMaxMs: 250, speedMinPxMs: 0.4, speedMaxPxMs: 2.5, curveGain: 4 };
export function classifyRightGesture(samples: PointerSample[], layout: RightLayout): RightGesture;
// router.ts
export class PointerRouter {
  constructor(screenWidth: number, cam: Camera, getLayout: () => RightLayout, joystickRadiusPx?: number);
  down(id: number, x: number, y: number, t: number): void;
  move(id: number, x: number, y: number, t: number): void;
  up(id: number, x: number, y: number, t: number): void;
  cancel(id: number): void;
  resize(screenWidth: number, cam: Camera): void;
  /** Da chiamare una volta per passo fisso: move persistente, gesti una sola volta. */
  takeTickInput(): TickInput;
  joystick(): { origin: {x:number;y:number}; current: {x:number;y:number} } | undefined; // per il disegno
}
```
Regole di `classifyRightGesture`: se il primo campione è dentro `dribbleButton` → `dribble` (qualunque movimento successivo). Altrimenti, lunghezza ≥ `swipeMinPx` e durata ≤ `swipeMaxMs` → `shoot`, `power` = clamp((velocità − speedMin)/(speedMax − speedMin), 0, 1), `curve` = clamp(deviazione perpendicolare massima con segno / lunghezza × `curveGain`, −1, 1). Altrimenti tocco (≤ `tapMaxPx`, ≤ `tapMaxMs`) entro `mateHitRadius` dal compagno → `pass`. Altrimenti `none`.
Il router assegna ogni puntatore in base a dove **inizia** (metà sinistra = joystick, destra = gesto) per tutta la sua vita; converte `dirScreen` in direzione campo con `toField` su due punti; un secondo dito sulla metà sinistra mentre il joystick è attivo viene ignorato.

- [ ] **Step 1: Scrivi i test che falliscono:**
  - `projection round trip`: `toField(toScreen(p))` ≈ p per 5 punti.
  - `joystick dead zone and clamp`: spostamento 5 px su raggio 60 → (0,0); 200 px verso l'alto → (0,1).
  - `dribble button never shoots`: campioni che partono nel pulsante e fanno uno swipe veloce di 150 px → `dribble`.
  - `swipe up is a shot`: 120 px in 150 ms dritto verso l'alto → `shoot`, `curve` 0, `power` > 0.
  - `curved swipe has signed curve`: arco verso destra → `curve` > 0; specchiato → < 0.
  - `tap on mate passes`, `tap elsewhere is none`.
  - `simultaneous thumbs` (criterio 1): giù sinistro, movimento sinistro, giù/su destro con swipe; un `takeTickInput()` contiene `move` non nullo **e** `shoot`.
  - `left release only stops` (criterio 4): dopo `up` del sinistro, `takeTickInput()` → `{ move: {x:0,y:0} }` senza altre chiavi.
  - `cancel equals release` (Review Focus 2).
  - `left finger crossing to right stays joystick` (Review Focus 1): dito che parte a x=50 e finisce a x=300 con movimento veloce → mai `shoot`.
  - `gesture consumed once`: dopo uno swipe, due `takeTickInput()` consecutivi: solo il primo ha `shoot`.
- [ ] **Step 2: Esegui** → FAIL.
- [ ] **Step 3: Implementa** i quattro moduli.
- [ ] **Step 4: Esegui** tutti i test → PASS.
- [ ] **Step 5: Commit** `feat(proto): proiezione di tre quarti e comandi a due pollici`.

### Task 6: Scena Phaser, pagina mobile e prova sull'iPhone

**Files:**
- Create: `packages/proto-citta/index.html`, `src/main.ts`, `src/scenes/ActionScene.ts`, `src/scenes/draw.ts`, `src/text/it.ts`
- Modify: `CHANGELOG.md` (voce "Prototipo città, tappa 1" sotto la sezione non rilasciata)

**Interfaces:**
- Consumes: `createAction`, `step`, `INITIAL_SKILLS`, `PARAMS`, `passLaneBlocked` (Task 1–4); `PointerRouter`, `Camera`, `toScreen`, `toField` (Task 5).
- Produces: `CAUSE_TEXT: Record<CauseCode, string>` e `DRIBBLE_TEXT: Record<'beaten'|'early'|'late', string>` in `src/text/it.ts`. Testi:
  - goal "Gol! Tiro pulito.", shot_wide_left "Fuori a sinistra: hai calciato troppo a sinistra.", shot_wide_right "Fuori a destra: hai calciato troppo a destra.", shot_post "Palo! Un pelo troppo largo.", shot_saved "Parata: il portiere arrivava su quel tiro.", shot_too_weak "Tiro troppo debole: lo swipe era lento.", shot_blocked "Respinto: c'era un difensore sulla traiettoria.", tackled_ball_far "Palla persa: la tenevi troppo lontana dal piede.", tackled_closed_down "Palla persa: il difensore ti ha chiuso. Prova il dribbling.", dribble_early "Dribbling in anticipo: il difensore non era ancora vicino.", dribble_late "Dribbling in ritardo: era già addosso.", pass_lane_blocked "Intercettato: il difensore era già sulla linea del passaggio.", pass_slow "Intercettato: il passaggio era troppo lento.", time_up "Tempo scaduto.";
  - dribbling: beaten "Saltato!", early "Troppo presto", late "Troppo tardi".

Requisiti della scena (il resto è scelta di chi costruisce, nello stile pixel art di tre quarti):
- `index.html`: viewport con `user-scalable=no`, `touch-action: none`, `overscroll-behavior: none`, niente selezione di testo, sfondo pieno. Phaser con `Scale.RESIZE`, `input.addPointer(2)`, `pixelArt: true`.
- Ciclo a passo fisso: accumulatore con `PARAMS.dt`, al massimo `PARAMS.maxStepsPerFrame` passi per frame (il tempo in eccesso si scarta), `router.takeTickInput()` a ogni passo.
- Disegno a codice: metà campo offensiva in vista di tre quarti (strisce d'erba, linee, porta con pali e rete con profondità), giocatore, compagno, difensori, portiere come figure pixel semplici con colori diversi, ombra della palla, ordinamento per profondità (y campo).
- Elementi di comando: fantasma del joystick dove poggia il pollice; pulsante dribbling fisso in basso a destra (raggio ≥ 44 px); scia dello swipe con indicatore di intensità; linea tenue giocatore→compagno, rossa quando `passLaneBlocked` è vero; area di tocco del compagno (`mateHitRadius` ≥ 36 px).
- Testo del dribbling sopra il giocatore per circa 1 s; a fine azione banner con `CAUSE_TEXT[outcome.cause]` e pulsante "Riprova" che ricrea l'azione dallo stesso setup.
- Setup dell'azione: giocatore (0,12) con palla, compagno (-7,17), un difensore (0,17), portiere sulla linea.
- Pannello di prova piccolo in alto: tre pulsanti di abilità (20 / 40 / 70, applicati a tutte e quattro) per sentire la differenza; il valore attivo è visibile.
- `resize` aggiorna camera, router e posizione del pulsante.

- [ ] **Step 1: Scrivi `src/text/it.ts`** e un test `test/text.test.ts`: ogni `CauseCode` ha un testo non vuoto (elenco dei codici da un array `ALL_CAUSES` esportato da `types.ts`).
- [ ] **Step 2: Esegui** → FAIL, poi implementa → PASS.
- [ ] **Step 3: Implementa** `main.ts`, `ActionScene.ts`, `draw.ts`, `index.html`.
- [ ] **Step 4: Verifica nel browser del Mac** con `pnpm --filter @outstanding/proto-citta dev`: la pagina si apre senza errori in console; con la modalità dispositivo a 390×844 si gioca un'azione con il mouse (tiro, dribbling, passaggio) e compare il banner con la causa. Screenshot in `reports/proto-citta/tappa1-browser.png`.
- [ ] **Step 5: Verifiche automatiche:** `pnpm test`, `pnpm --filter @outstanding/proto-citta typecheck`, `pnpm --filter @outstanding/proto-citta build`, `pnpm eslint packages/proto-citta` → tutto verde.
- [ ] **Step 6: Review del blocco** con `git diff ciro-dev...HEAD -- packages/proto-citta eslint.config.js | ~/.ai/shell/ai-codex standard "Review del prototipo: correttezza della sim deterministica, regole della spec docs/superpowers/specs/2026-12-01-prototipo-citta-design.md §6.2, comandi a due pollici"`; correggi i problemi reali.
- [ ] **Step 7: Commit** `feat(proto): scena dell'azione giocabile su telefono` (con `CHANGELOG.md`).
- [ ] **Step 8: Prova dell'utente sull'iPhone** (manuale, non automatizzabile): avvia `pnpm --filter @outstanding/proto-citta dev`, dai all'utente l'indirizzo di rete mostrato da Vite. L'utente verifica i quattro criteri della tappa: (1) movimento e swipe insieme; (2) il dribbling non tira mai; (3) il compagno si raggiunge mentre ci si muove; (4) rilasciare il joystick ferma soltanto. Annota l'esito e le impressioni in `reports/proto-citta/tappa1-prova.md`. La tappa 2 (quartiere, sfide, allenamento) si pianifica solo dopo questo riscontro.
