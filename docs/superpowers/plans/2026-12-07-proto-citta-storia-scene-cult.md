# Trama unica con scene cult — piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dopo la prima vittoria in otto tappe precise si apre una scena animata in pixel art con una scelta a tre risposte; le scelte spostano tre rapporti, cambiano le battute successive e il profilo del finale.

**Architecture:** regole e stato della storia sono funzioni pure in `src/sim/career/`; una scena Phaser `story` disegna fondale e personaggi con il codice pixel copiato da `packages/app`; titolo, battute e risposte stanno nel DOM (`#ui`). La partita segna la scena dovuta in `CareerState.story.pending`, così sopravvive alla chiusura dell'app.

**Tech Stack:** TypeScript strict, Phaser 4.2.1, Vite 8, Vitest. Nessuna dipendenza nuova.

**Spec:** `docs/superpowers/specs/2026-12-06-proto-citta-storia-scene-cult-design.md`

## Global Constraints

- Si lavora solo in `packages/proto-citta` (più `CHANGELOG.md`, `reports/proto-citta/`, `.claude/memory/`). `packages/app` non si modifica: si copia.
- `src/sim/**` puro e deterministico: niente Phaser, DOM, `Math.random`, `Date.now`.
- Nessun numero di gioco nel codice delle regole: valori in `story-content.ts` e `CAREER`.
- Tutte le parole visibili in `src/text/`, mai nel codice. Italiano; codice e nomi in inglese; commenti in italiano solo per il perché non ovvio.
- Nomi storpiati o inventati, battute riscritte, tono PEGI 12, nessuna frase trascritta, nessun volto o abito riconoscibile.
- Testi: titolo ≤ 8 parole, ogni battuta ≤ 200 caratteri, risposte ≤ 7 parole.
- Le scene non toccano la fama. I soldi non scendono sotto zero; le abilità non scendono mai.
- Target 360–430 px di larghezza. Con `prefers-reduced-motion` la scena mostra il fotogramma finale.
- Commit in italiano, Conventional Commits, senza riferimenti ad assistenti o AI, senza `Co-Authored-By`. Niente push. Non committare i file estranei già modificati nel repository (iOS, `progression.json`, ricerche, `founder-*`); in `CHANGELOG.md` solo il proprio blocco.
- Comandi, dalla radice del repository: test `pnpm vitest run packages/proto-citta`; tipi `pnpm --filter @outstanding/proto-citta typecheck`; lint `pnpm eslint packages/proto-citta`; build `pnpm --filter @outstanding/proto-citta build`.

## Review Focus

1. **App chiusa a metà scena:** alla riapertura la scena riparte prima della città e la risposta si applica una volta sola (Task 1 salvataggio, Task 6 browser).
2. **Salvataggio versione 1 con scala già avanzata o finita:** storia vuota, nessuna scena in attesa, finale senza profilo, nessun errore (Task 1, Task 7).
3. **Salvataggio ritoccato:** scena in attesa sconosciuta o già risposta, rapporti fuori scala, indice di risposta non valido: vengono scartati o limitati (Task 1).
4. **Doppio tocco su una risposta, tocco durante la reazione, "Nuova carriera" a scena aperta:** un solo effetto; la scena si chiude senza lasciare l'interfaccia sopra il titolo (Task 1, Task 6).
5. **Effetto che non si può applicare:** punto abilità al tetto di allenamento, soldi da togliere superiori a quelli in tasca: nessun valore fuori limite e la riga degli effetti dice quello che è cambiato davvero (Task 1, Task 4).

---

## File

| File | Responsabilità |
|---|---|
| `src/sim/career/story-content.ts` (nuovo) | Tipi e tabella `SCENES`: tappa, luogo, personaggi, risposte ed effetti |
| `src/sim/career/story.ts` (nuovo) | Regole pure: scena dovuta, risposta, variante, profilo, tono dei rapporti |
| `src/sim/career/career.ts` | `CareerState.story`, `SAVE_VERSION = 2`, `finishMatch`, `MatchReport.scene`, fama del Rivale |
| `src/sim/career/content.ts` | `CAREER.bondLimit`, `CAREER.rivalFameByTier` |
| `src/sim/career/save.ts` | Migrazione 1→2, `sanitize` della storia |
| `src/text/story.it.ts` (nuovo) | `STORY_TEXT`, `CAST_TEXT`, testi del profilo e dei rapporti |
| `src/view/storyView.ts` (nuovo) | Puro: passi della scena, battuta da mostrare, riga degli effetti |
| `src/ui/story.ts` (nuovo), `src/ui/ui.css` | Titolo, battuta, risposte, "Continua" nel DOM |
| `src/pixel/*` (nuovo) | Copia di `pix.ts`, `pixel-art.ts`, `pixel-people.ts`, `director.ts`; `rooms.ts` (fondali), `props.ts` (campanella, pendolino), `cast.ts` (aspetto dei personaggi) |
| `src/scenes/StoryScene.ts` (nuovo), `src/scenes/storyStaging.ts` (nuovo) | Scena Phaser `story` e regia per scena |
| `src/main.ts`, `src/scenes/ActionScene.ts`, `src/scenes/CityScene.ts` | Registrazione e passaggi di scena |
| `src/ui/sheets.ts` | `endingBody` con profilo e tre righe |

---

### Task 1: Stato e regole della storia

**Files:**
- Create: `src/sim/career/story-content.ts`, `src/sim/career/story.ts`, `test/story.test.ts`
- Modify: `src/sim/career/career.ts`, `src/sim/career/content.ts`, `src/sim/career/save.ts`, `test/career-save.test.ts`

**Interfaces — Produces:**

```ts
// story-content.ts
export type Voice = 'heart' | 'rebel' | 'pro';
export type BondId = 'coach' | 'rival' | 'press';
export const BOND_IDS: readonly BondId[];
export type SceneId = 'campetto' | 'bell' | 'contract' | 'outburst' | 'zero' | 'pendulum' | 'airport' | 'tunnel';
export type PlaceKind = 'street' | 'locker' | 'press' | 'tv' | 'airport' | 'tunnel';
export type CastId = 'rival' | 'coach' | 'agent' | 'pundit';
/** `share` è una quota del premio della tappa appena vinta, fra -1 e 1. */
export type Effect = { kind: 'money'; share: number } | { kind: 'skill'; skill: SkillId };
export interface ChoiceDef { voice: Voice; bonds: Partial<Record<BondId, 1 | -1>>; effect?: Effect }
export interface SceneDef {
  id: SceneId; after: string; place: PlaceKind; cast: readonly CastId[];
  openBy?: BondId;    // rapporto che sceglie la versione della prima battuta
  secondBy?: BondId;  // idem per la seconda battuta; senza, la seconda battuta non c'è o è unica
  choices: readonly [ChoiceDef, ChoiceDef, ChoiceDef];
}
export const SCENES: readonly SceneDef[];

// story.ts
export interface StoryState { bonds: Record<BondId, number>; answers: Partial<Record<SceneId, number>>; pending?: SceneId }
export interface StoryOutcome { scene: SceneId; choice: number; bonds: Partial<Record<BondId, 1 | -1>>; money: number; skill?: SkillId }
export function newStory(): StoryState;
export function sceneById(id: string): SceneDef | undefined;
export function sceneAfter(s: StoryState, stageId: string): SceneId | undefined;
export function answerScene(c: CareerState, choice: number): { career: CareerState; outcome: StoryOutcome } | undefined;
export function variant(s: StoryState, bond: BondId | undefined): 'warm' | 'cold';   // >= 0 warm
export function profile(s: StoryState): Voice | undefined;
export function bondTone(n: number): 'good' | 'flat' | 'bad';                        // > 0, 0, < 0

// career.ts
CareerState.story: StoryState;   MatchReport.scene?: SceneId;   SAVE_VERSION = 2
// content.ts
CAREER.bondLimit = 8
```

Tabella `SCENES`, nell'ordine (valori dimostrativi dalla spec, da tarare dopo la prova):

| id | after | place | cast | openBy | secondBy | heart | rebel | pro |
|---|---|---|---|---|---|---|---|---|
| campetto | rival | street | rival | — | — | rival +1 · soldi −0.3 | rival −1 · press +1 | press −1 · abilità control |
| bell | youth_trial | locker | coach | rival | — | coach +1 · press −1 | coach −1 · press +1 | soldi −0.2 · abilità control |
| contract | youth_cup | locker | agent | coach | — | coach +1 · soldi −0.3 | coach −1 · soldi +1.0 | press −1 · soldi +0.4 |
| outburst | pro_2 | press | coach | coach | — | coach +1 · soldi −0.3 | coach −1 · press +1 | press −1 · abilità shooting |
| zero | top_1 | tv | rival | rival | — | rival +1 · press −1 | rival −1 · press +1 | soldi −0.2 · abilità control |
| pendulum | top_3 | tv | pundit | press | — | press +1 · coach −1 | press −1 · soldi +0.5 | coach +1 · press −1 |
| airport | continental | airport | agent | coach | — | coach +1 · press +1 · soldi −0.6 | coach −1 · press −1 · soldi +1.0 | press −1 · soldi +0.5 |
| tunnel | world_cup | tunnel | rival, coach | coach | rival | rival +1 · coach −1 | rival −1 · press +1 | rival −1 · abilità shooting |

L'ordine delle risposte nell'array è sempre `[heart, rebel, pro]`; l'ordine a schermo lo decide la vista (Task 4).

- [ ] **Step 1: test rossi** in `test/story.test.ts`:
  - `SCENES` ha 8 elementi con `after` tutti presenti in `STAGES` e distinti.
  - ogni scena ha le tre voci, una per risposta.
  - ogni risposta ha un costo: un rapporto a −1 oppure `effect.kind === 'money'` con `share < 0`.
  - ogni `share` sta in `[-1, 1]`; nessuna risposta sposta più di due rapporti.
  - `sceneAfter(newStory(), 'rival') === 'campetto'`; con `answers.campetto` presente torna `undefined`; con una tappa senza scena torna `undefined`.
  - `finishMatch` vinta su `rival` da carriera nuova: `report.scene === 'campetto'` e `career.story.pending === 'campetto'`; persa: nessuna scena; rigiocata dopo la risposta: nessuna scena; `pickup`: nessuna scena.
  - `answerScene` senza scena in attesa o con `choice` fuori da 0–2 o non intero: `undefined`.
  - `answerScene` valida: rapporti spostati e limitati a ±`CAREER.bondLimit`, `answers[scene] === choice`, `pending` assente, `fame` invariata; chiamata due volte di fila: la seconda torna `undefined`.
  - effetto soldi: `Math.round(stage.money * share)`; con soldi insufficienti i soldi vanno a 0 e `outcome.money` è la differenza reale (negativa, non oltre quanto c'era).
  - effetto abilità: +1; con l'abilità già a `skillCap(c)` non cambia e `outcome.skill` è `undefined`.
  - `profile`: senza risposte `undefined`; due `heart` e una `pro` dà `heart`; a parità vince la voce della scena più avanti in `SCENES` fra quelle a pari merito.
  - `variant`: 0 e positivi `warm`, negativi `cold`, rapporto assente `warm`.
- [ ] **Step 2:** eseguire `pnpm vitest run packages/proto-citta/test/story.test.ts`, atteso: fallisce per moduli mancanti.
- [ ] **Step 3: test rossi del salvataggio** in `test/career-save.test.ts`:
  - un salvataggio `version: 1` con `ladder: 5` si legge con `version: 2`, `story` uguale a `newStory()`.
  - andata e ritorno di una carriera con `pending: 'bell'` e una risposta data conserva tutto.
  - ritoccato: `pending` sconosciuto o già presente in `answers` viene tolto; `pending` di una tappa non ancora vinta (`STAGES.findIndex(after) >= ladder`) viene tolto; rapporti non numerici vanno a 0 e fuori scala vengono limitati; risposte con scena sconosciuta, indice fuori da 0–2 o tappa non ancora vinta vengono scartate.
- [ ] **Step 4:** implementare `story-content.ts`, `story.ts`, le modifiche a `career.ts` (`newCareer` con `story: newStory()`, `finishMatch` che imposta `pending` e `report.scene` solo con `advanced`), `CAREER.bondLimit`, la migrazione `1: (old) => ({ ...old, story: undefined })` e `sanitize`. `story.ts` importa da `career.ts` solo tipi e `skillCap`/`stageById`; se nasce un ciclo d'importazione, `StoryState` e `newStory` restano in `story-content.ts`.
- [ ] **Step 5:** `pnpm vitest run packages/proto-citta` e `pnpm --filter @outstanding/proto-citta typecheck`: verdi (i test esistenti che costruiscono `CareerState` a mano vanno allineati).
- [ ] **Step 6: commit** `feat(proto): stato e regole della trama con scene e rapporti`.

### Task 2: Il Rivale sale in classifica

**Files:** Modify `src/sim/career/content.ts`, `src/sim/career/career.ts`, `src/text/it.ts`, `test/career.test.ts`

**Interfaces — Produces:** `CAREER.rivalFameByTier = [30, 300, 900, 1700, 2600]` (uno per elemento di `TIERS`); `strongRanking(c)` usa per `strong_6` il valore del livello `tierOf(c)`; `RIVAL_TEXT.strong_6 = 'Dario Ferrante'`.

Nota: la spec propone "Nico Ferrante"; in classifica c'è già "Nico Barellino", quindi il nome diventa Dario Ferrante.

- [ ] **Step 1: test rossi:** `rivalFameByTier` ha la lunghezza di `TIERS`, non decresce, ogni valore è sotto la fama di `strong_1`; a `ladder` di livello 3 la riga `strong_6` vale 1700; `goalReached` dà lo stesso risultato di prima per una carriera a scala finita e per una a metà.
- [ ] **Step 2:** eseguire, atteso rosso.
- [ ] **Step 3:** implementare. `strong_6` resta in `strongRivals` con `fame: 30` come valore di partenza coerente con l'indice 0.
- [ ] **Step 4:** `pnpm vitest run packages/proto-citta`: verde, sonde di scala comprese.
- [ ] **Step 5: commit** `feat(proto): il rivale del campetto sale in classifica con il giocatore`.

### Task 3: Testi delle otto scene

**Files:** Create `src/text/story.it.ts`, `reports/proto-citta/testi-scene.md`; Modify `test/text.test.ts`

**Interfaces — Consumes:** `SCENES`, `SceneId`, `CastId`, `Voice`, `BondId` (Task 1).
**Produces:**

```ts
type Line = string | { warm: string; cold: string };
export interface SceneText { title: string; open: Line; second?: Line; choices: [string, string, string]; reactions: [string, string, string] }
export const STORY_TEXT: Record<SceneId, SceneText>;
export const CAST_TEXT: Record<CastId, string>;      // rival 'Dario Ferrante', coach 'Aldo Bertazzi', agent 'Gigi Salvemini', pundit 'Tino Moscardi'
export const STORY_UI: {
  next: string; go: string;                          // "Avanti", "Continua"
  bond: Record<BondId, string>;                      // "Mister", "Rivale", "Stampa"
  profileTitle: string;
  profile: Record<Voice, { name: string; line: string }>;   // Bandiera, Ribelle, Professionista
  bondLine: Record<BondId, Record<'good' | 'flat' | 'bad', string>>;
};
```

Scrittura secondo `docs/content-style-guide.md` e la ricetta in `reports/Cultura pop calcio italiano.md` (sezione "Una scena tormentone funziona se lascia al giocatore una scelta con costo"). Contenuto di ogni scena nella tabella "Le otto scene" della spec. `choices` e `reactions` seguono l'ordine `[heart, rebel, pro]`. `open` ha due versioni dove la scena ha `openBy`, `second` dove ha `secondBy`; `tunnel` ha `second` con due versioni (la battuta del Rivale). La scena `zero` dice esplicitamente "in massima serie". Seconda persona, presente.

- [ ] **Step 1: test rossi** in `test/text.test.ts`: ogni `SceneId` ha testo; titolo ≤ 8 parole; ogni battuta e reazione ≤ 200 caratteri e non vuota; ogni risposta ≤ 7 parole; `open` è a due versioni se e solo se la scena ha `openBy`; `second` a due versioni se e solo se ha `secondBy`; `CAST_TEXT` copre ogni `CastId`; nessun testo contiene i nomi reali delle fonti (elenco nel test: cognomi delle righe C01, C03, C07, C32, C47 del catalogo).
- [ ] **Step 2:** eseguire, atteso rosso.
- [ ] **Step 3:** scrivere i testi.
- [ ] **Step 4:** test verdi.
- [ ] **Step 5:** scrivere `reports/proto-citta/testi-scene.md`: per ogni scena titolo, battute (entrambe le versioni), tre risposte con voce ed effetto, tre reazioni; in testa la riga "Da leggere e confermare da parte dell'utente".
- [ ] **Step 6: commit** `content(proto): testi delle otto scene della trama`.

### Task 4: Vista pura e interfaccia della scena

**Files:** Create `src/view/storyView.ts`, `src/ui/story.ts`, `test/story-view.test.ts`; Modify `src/ui/ui.css`

**Interfaces — Consumes:** Task 1 e Task 3.
**Produces:**

```ts
// storyView.ts (puro, nessun DOM)
export type StoryStep = 'open' | 'second' | 'choose' | 'react';
export function nextStep(scene: SceneDef, step: StoryStep): StoryStep | undefined;   // 'second' saltato se il testo non ha `second`; dopo 'react' undefined
export interface StoryPanel {
  title: string; speaker: string; line: string;
  choices?: { index: number; label: string }[];      // solo in 'choose'
  effects?: string;                                  // solo in 'react'
  button?: string;                                   // "Avanti" in open/second, "Continua" in react
}
export function storyPanel(scene: SceneDef, s: StoryState, step: StoryStep, outcome?: StoryOutcome): StoryPanel;
export function outcomeLine(o: StoryOutcome): string;  // es. "Mister ▲ · Stampa ▼ · +400 €"; senza cambiamenti reali, stringa vuota

// ui/story.ts
export const storyUi: {
  show(panel: StoryPanel): void; hide(): void; readonly open: boolean;
  onNext: () => void; onChoose: (index: number) => void; onDone: () => void;
};
```

`speaker` è il primo personaggio della scena, tranne in `tunnel` dove `open` è del Mister e `second` del Rivale. `outcomeLine` usa `moneyText` di `src/text/it.ts` e mostra solo ciò che è cambiato davvero (`outcome.money !== 0`, `outcome.skill` definito).

- [ ] **Step 1: test rossi:** sequenza dei passi per `bell` (`open → choose → react → fine`) e per `tunnel` (con `second`); `storyPanel` sceglie `cold` quando il rapporto di `openBy` è negativo; in `choose` tre risposte con indici 0–2; in `react` `line` è la reazione della risposta data ed `effects` è `outcomeLine`; `outcomeLine` con abilità al tetto non nomina l'abilità; con soldi tolti parzialmente mostra la cifra reale.
- [ ] **Step 2:** eseguire, atteso rosso.
- [ ] **Step 3:** implementare `storyView.ts`.
- [ ] **Step 4:** implementare `ui/story.ts` con `el`/`button` di `src/ui/dom.ts`, montato in `#ui`: titolo in alto, riquadro vuoto e trasparente al centro (lì sotto si vede il canvas), battuta con il nome di chi parla, poi risposte oppure un solo pulsante. Stili in `ui.css` con le variabili già presenti; pulsanti alti almeno 44 px; a 360 px tre risposte e battuta stanno senza scorrere. Dopo `onChoose` i pulsanti delle risposte si disattivano subito.
- [ ] **Step 5:** test e typecheck verdi.
- [ ] **Step 6: commit** `feat(proto): pannello della scena con battute, risposte ed effetti`.

### Task 5: Pixel art: codice copiato, fondali, personaggi

**Files:** Create `src/pixel/pix.ts`, `pixel-art.ts`, `pixel-people.ts`, `director.ts`, `rooms.ts`, `props.ts`, `cast.ts`, `test/pixel-rooms.test.ts`; Modify `ASSETS.md` solo se serve (nessun asset esterno previsto)

**Interfaces — Consumes:** `PlaceKind`, `CastId` (Task 1).
**Produces:**

```ts
// rooms.ts
export const ROOM_W = 160; export const ROOM_H = 96; export const ROOM_ZOOM = 3;
export function paintPlace(place: PlaceKind, ours: number): Pix;                     // puro, 160x96
export function ensurePlace(scene: Phaser.Scene, place: PlaceKind, ours: number): string;  // chiave della texture
// props.ts
export function ensureProps(scene: Phaser.Scene): void;   // texture 'prop-bell', 'prop-pendulum'
// cast.ts
export const CAST_LOOK: Record<CastId, BustLook>;
// da pixel-people.ts e director.ts, invariati: ensureBust, bustFrame, BUST_W, BUST_H, RAISED_HAND, director, Track
```

- [ ] **Step 1:** copiare da `packages/app/src/app/scenes/` i file `pix.ts`, `pixel-art.ts`, `pixel-people.ts`, `director.ts` senza cambiarne il comportamento (solo i percorsi d'importazione). Da `pixel-press.ts` portare in `rooms.ts` i tre fondali esistenti (spogliatoio, sala stampa, salotto TV) separando il disegno puro (`Pix`) dalla creazione della texture, e in `props.ts` campanella e pendolino. Non copiare `stage-model.ts`, `pixel-pitch.ts`, `create-stage.ts`.
- [ ] **Step 2: test rosso:** per ogni `PlaceKind`, `paintPlace` torna un `Pix` 160x96 con almeno 6 colori diversi e nessun pixel vuoto; `CAST_LOOK` copre ogni `CastId` e i quattro aspetti sono diversi fra loro.
- [ ] **Step 3:** disegnare i tre fondali nuovi nello stile degli esistenti: `street` (campetto di cemento, rete, palazzi), `airport` (sala arrivi, tabellone, transenne), `tunnel` (corridoio, luce del campo in fondo). Definire `CAST_LOOK`: Mister in tuta con capelli grigi, Rivale in maglia `theirs`, Procuratore in giacca, Opinionista in giacca vistosa. Nessun tratto che richiami una persona reale.
- [ ] **Step 4:** test, typecheck e lint verdi.
- [ ] **Step 5: commit** `feat(proto): fondali, oggetti e personaggi in pixel art per le scene`.

### Task 6: Scena `story` e passaggi

**Files:** Create `src/scenes/StoryScene.ts`, `src/scenes/storyStaging.ts`; Modify `src/main.ts`, `src/scenes/ActionScene.ts` (ramo `tapped === 'back'`, riga ~575), `src/scenes/CityScene.ts` (`create`, riga ~111, e chiusura del titolo)

**Interfaces — Consumes:** Task 1, 3, 4, 5.
**Produces:** scena Phaser con chiave `'story'`; `stage(scene: Phaser.Scene, id: SceneId, tools: ReturnType<typeof director>, still: boolean): { gag(): void; react(choice: number): void }` in `storyStaging.ts`; in sviluppo `window.__story` espone `{ step, sceneId }`.

Comportamento:
- `StoryScene.create`: legge `session.career.story.pending`; se manca, `scene.start('city')`. Altrimenti telecamera a `ROOM_ZOOM` centrata sulla stanza, fondale, personaggi di `cast` come busti, `storyUi.show` del passo `open`. La stanza sta nella fascia libera fra titolo e battuta; su schermi bassi lo zoom scende a 2.
- `onNext` avanza il passo; all'ingresso in `choose` parte `gag()` (campanella che suona in `bell`, pendolino che oscilla in `pendulum`, microfono/lampi in `outburst`, tabellone in `airport`; nelle altre un gesto del personaggio).
- `onChoose(i)`: `answerScene(session.career, i)`; se `undefined` non fa nulla; altrimenti `session.set`, `react(i)`, passo `react` con l'esito.
- `onDone`: `storyUi.hide()`, `scene.start('city')`.
- Alla chiusura della scena (`shutdown`) `storyUi.hide()` e callback azzerate.
- `ActionScene`, pulsante `back`: `scene.start(session.career.story.pending ? 'story' : 'city')`.
- `CityScene`: a titolo chiuso, se c'è una scena in attesa passa a `story` (all'avvio e quando il titolo si chiude). A titolo aperto non parte nulla. "Nuova carriera" a scena aperta: `StoryScene` ascolta `session.onChange` e, senza `pending`, torna in città.
- `still` viene da `matchMedia('(prefers-reduced-motion: reduce)')`.

- [ ] **Step 1:** implementare scena, regia e passaggi.
- [ ] **Step 2:** typecheck, lint, test e build verdi.
- [ ] **Step 3: prova nel browser** con `pnpm --filter @outstanding/proto-citta dev`, come nei blocchi precedenti (`reports/proto-citta/b7`), a 390x844 e 360x640. Con `window.__session` impostare una carriera con ciascuna delle otto scene in attesa e salvare una schermata per passo `choose` in `reports/proto-citta/b8/`. Verificare e annotare in `reports/proto-citta/b8/README.md`:
  - nessun testo tagliato o sovrapposto alla stanza, nei due formati;
  - doppio tocco rapido su una risposta: un solo effetto;
  - ricarica della pagina al passo `choose`: dopo "Continua" dal titolo la scena riparte, poi si arriva in città senza scena in attesa;
  - "Nuova carriera" dal menu con scena aperta: nessun pannello della scena resta a schermo;
  - con movimento ridotto la scena resta leggibile e ferma;
  - console senza errori.
- [ ] **Step 4: commit** `feat(proto): scena animata della trama dopo le tappe chiave`.

### Task 7: Finale con profilo e rapporti

**Files:** Modify `src/ui/sheets.ts` (`endingBody`), `test/` (file che già prova le schede, altrimenti `test/story-view.test.ts`), `src/view/storyView.ts`

**Interfaces — Produces:** `endingStory(s: StoryState): { profile?: { name: string; line: string }; bonds: string[] } | undefined` in `storyView.ts`: `undefined` senza risposte; altrimenti profilo e tre righe (una per `BondId`, tono da `bondTone`). `endingBody` lo aggiunge sotto la riga d'apertura.

- [ ] **Step 1: test rossi:** storia vuota dà `undefined`; con risposte dà il nome del profilo atteso e tre righe; i toni seguono il segno dei rapporti.
- [ ] **Step 2:** rosso, poi implementare, poi verde.
- [ ] **Step 3:** browser a 390x844: finale con storia completa e finale con storia vuota (salvataggio versione 1 a scala finita), una schermata ciascuno in `reports/proto-citta/b8/`.
- [ ] **Step 4: commit** `feat(proto): il finale racconta chi sei diventato`.

### Task 8: Sonda di scala e chiusura

**Files:** Modify `test/ladder-probes.test.ts`, `test/support/search-bot.ts` se serve, `CHANGELOG.md`, `reports/proto-citta/avanzamento.md`, `.claude/memory/proto-citta-carriera.md`

- [ ] **Step 1: test rosso:** percorrendo la scala con il bot esistente e rispondendo a ogni scena in attesa (`answerScene(c, k)` con `k` ciclico 0, 1, 2), a scala finita `Object.keys(story.answers)` ha 8 elementi, nell'ordine di `SCENES`, e nessuna scena è stata dovuta due volte; `goalReached` resta raggiungibile come prima.
- [ ] **Step 2:** rosso, poi adeguare la sonda, poi verde.
- [ ] **Step 3:** suite completa del pacchetto, typecheck, lint, build: tutto verde; riportare i numeri.
- [ ] **Step 4:** aggiornare `CHANGELOG.md` (solo il proprio blocco), `reports/proto-citta/avanzamento.md` (blocco B8: cosa c'è, limiti, valori dimostrativi da tarare), `.claude/memory/proto-citta-carriera.md` (dove sta la storia, formato 2 del salvataggio, scelte di sviluppo).
- [ ] **Step 5: review** del blocco (`git diff 11e78e3..HEAD` sul pacchetto) da un revisore indipendente; correggere i rilievi fondati.
- [ ] **Step 6: commit** `docs(proto): avanzamento e note del blocco trama`. Poi `pnpm --filter @outstanding/proto-citta build` e riavvio di `vite preview --host --port 4173` per la prova dell'utente su iPhone con una carriera nuova.
