# Prototipo città, tappa 2a: assist nella singola azione — piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** nella singola azione il compagno che riceve il mio passaggio può tirare in porta; io posso
richiamare la palla («ridammela») finché non è partita. A fine azione si sa chi ha tirato, chi ha
segnato e se è un assist.

**Architecture:** tutto in `packages/proto-citta/src/sim/` (logica pura a 60 Hz). Due moduli nuovi:
`possession.ts` (unico punto in cui la palla cambia padrone e l'azione si chiude, così l'attribuzione
non si sparge nei file) e `mate.ts` (macchina degli stati del compagno, che assorbe `placeMateBall` e
`stepMateHold` oggi in `pass.ts`). `possession.ts` non importa `mate.ts`. La scena legge lo stato e
disegna; non decide nulla.

**Tech Stack:** TypeScript strict, Phaser 4.2.1, Vite, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-prototipo-citta-tappa2-sfida-design.md` §4 (approvata
dall'utente il 2026-12-03). Sfida, riepilogo, proposta e seconda sfida (§5, §6) sono **fuori da questo
piano**: 2b e 2c si pianificano dopo.

## Global Constraints

- Ramo `proto-citta`, solo locale: **niente push**, `dev` non si tocca.
- `git add` solo con percorsi espliciti. Non committare iOS, `progression.json`, report e research_notes
  esterni, `docs/superpowers/*ios*`, `.DS_Store`, `founder-*`, `.impeccable/`, `.superpowers/`.
  `CHANGELOG.md`: in stage solo il proprio hunk (patch filtrata e `git apply --cached`).
- `src/sim/**`: nessun import di Phaser o DOM, niente `Math.random`, `Date.now`, `new Date`.
- Nessun numero di gioco nel codice sim: i valori nuovi stanno in `PARAMS.mate`.
- Stessa situazione e stessi comandi → stesso esito. Il compagno calcia con la **stessa fisica** del
  giocatore (portiere, pali, respinta, palla libera) e con mira esatta: nessuna dispersione nascosta.
- Collisioni della palla per segmento, come nella tappa 1. La palla che i difensori vedono è sempre
  quella al piede in quel tick: nessun salto di posizione fra i controlli e il calcio.
- Nessun comando nuovo: il tocco sul compagno resta `TickInput.pass`. `src/input/` non si tocca.
- Nessuna taratura dei valori della tappa 1. I valori di `PARAMS.mate` sono prime proposte, mai
  provate: le sonde (Task 7) li descrivono, non li correggono. Ogni correzione passa dall'utente, un
  valore per volta.
- **Test esistenti:** si possono aggiornare i metadati attesi (`by` sugli eventi, `scorer`/`shotBy`
  sugli esiti) e isolare il vecchio comportamento con i parametri. Non si cambiano esiti, cause o
  numeri di fisica per ottenere il verde: se uno cambia, fermarsi e riportare.
- Il compagno resta fermo. La palla non ha altezza.
- Codice e nomi in inglese, commenti in italiano, testi a schermo in italiano. Nessun riferimento
  all'AI in commit e codice. Commit Conventional in italiano, uno per task, ognuno verde da solo.

**Comandi di verifica** (la directory conta):

```bash
cd packages/proto-citta && npx vitest run && npx tsc --noEmit -p . && npx vite build
cd <radice> && npx eslint packages/proto-citta && npx prettier --check packages/proto-citta
```

## Ordine del passo (`step`), dopo questo piano

1. **Input.** Richiamo: `input.pass` con la palla al compagno o con un mio passaggio in volo imposta
   `mate.recalled`. Poi, come oggi, avvio del gesto del giocatore, dribbling, movimento.
2. Controlli della palla condotta dal giocatore e calcio del giocatore (invariati).
3. **Compagno, gesto** (`stepMateKick`): rotazione di `mate.facing`; se è in preparazione e richiamato
   il gesto si cancella; altrimenti il conteggio scende e a zero **la palla parte** dal punto in cui
   si trova al piede in questo tick. Recupero del gesto dopo il tiro.
4. Portiere (una sola volta, come oggi: nel tick del tiro del compagno trova già `reactTicks`).
5. Posizione della palla posseduta (giocatore al piede, compagno con `placeMateBall`).
6. Difensori e contrasti. Con la palla già partita non c'è contrasto sul compagno.
7. Se non c'è esito: palla al compagno → **decisione** (`stepMateHold`: controllo, restituzione o
   inizio della preparazione); altrimenti volo di passaggio, tiro o palla libera.

Conseguenze: il tiro del compagno vola già nel tick in cui parte, come quello del giocatore; la
restituzione resta com'è oggi (decisa dopo i contrasti, vola dal tick dopo), quindi i tempi
dell'uno-due esistente non cambiano. Nessun calcio dopo `mate_tackled`: l'esito chiude il passo.

**Limite del richiamo:** l'input si legge al punto 1. Un tocco nel tick in cui la palla sarebbe partita
arriva prima del calcio e lo annulla. Un tocco nel passo successivo trova la palla già in volo ed è
ignorato.

## Review Focus

1. **Cambia l'uno-due.** Oggi il compagno restituisce sempre; da qui, se è a distanza di tiro e ha lo
   specchio libero, tira. Per riavere la palla bisogna richiamarla (Task 4).
2. Limite del richiamo come scritto sopra → test in Task 4.
3. Il richiamo dato col mio passaggio in volo sopravvive solo se il compagno riceve → test in Task 2.
4. «Servita da me» resiste a palo, respinta e ribattuta del compagno; cade se la prendo io → Task 5.
5. Gol del compagno su palla libera che non gli ho passato: `scorer: 'mate'`, niente `assist` → Task 5.
6. Ogni chiusura passa da `closeAction` e ogni presa da `takeBall` (ricerca ricorsiva nel Task 1).
7. Nessun salto della palla del compagno: né all'inizio della preparazione, né al calcio, né quando il
   richiamo annulla il tiro → test in Task 4.

---

### Task 1: Possesso e attribuzione

Nessun comportamento di gioco cambia: si aggiunge solo la memoria di chi ha toccato e calciato.

**Files:**

- Create: `src/sim/possession.ts`
- Modify: `src/sim/types.ts`, `src/sim/action.ts`, `src/sim/pass.ts`, `src/sim/loose.ts`,
  `src/sim/defender.ts`, e ogni altro file sim trovato dalla ricerca dello Step 5
- Modify: i test esistenti che confrontano eventi `windup`/`shot` o l'intero `Outcome` con `toEqual`
  (ricerca: `rg -n "toEqual\(\{ kind|type: '(windup|shot)'" test`). Elencarli nel messaggio di commit.
- Test: `test/action-attribution.test.ts`

**Interfaces (`types.ts`):**

```ts
export type Kicker = 'player' | 'mate';

export type Outcome = {
  kind: 'goal' | 'saved' | 'wide' | 'lost' | 'intercepted' | 'timeout';
  cause: CauseCode;
  /** Solo sui gol: l'ultimo dei due che ha controllato o calciato la palla. */
  scorer?: Kicker;
  /** Solo quando la causa è un tiro (SHOT_CAUSES). */
  shotBy?: Kicker;
  /** Gol del compagno su una palla che gli ho passato io. */
  assist?: true;
};

/** Cause che descrivono la fine di un tiro. */
export const SHOT_CAUSES: ReadonlySet<CauseCode> = new Set([
  'goal',
  'goal_post',
  'goal_parried',
  'shot_wide_left',
  'shot_wide_right',
  'shot_post',
  'shot_saved',
  'rebound_saved',
  'parried_out',
  'shot_too_weak',
  'shot_blocked',
  'shot_backward',
]);

// SimEvent: { type: 'windup'; by: Kicker } | { type: 'shot'; by: Kicker } (gli altri invariati)

// ActionState.ball guadagna:
//   lastBy: Kicker        ultimo dei due che l'ha controllata o calciata (all'inizio 'player')
//   shotBy?: Kicker       chi ha tirato; resta attraverso palo e respinta, cade a ogni presa
//   served?: true         «servita da me»: il compagno l'ha ricevuta da un mio passaggio
```

**Interfaces (`possession.ts`):**

```ts
/** Unico punto in cui la palla passa a uno dei due. */
export function takeBall(s: ActionState, who: Kicker, params: Params): void;
/** Unico punto in cui l'azione si chiude: completa l'esito con scorer, shotBy e assist. */
export function closeAction(s: ActionState, kind: Outcome['kind'], cause: CauseCode): void;
```

`takeBall`, in quest'ordine:

1. legge la provenienza: `fromMyPass = s.ball.pass?.from === 'player'` **prima** di cancellare `ball.pass`;
2. `owner = who`, `lastBy = who`; cancella `ball.pass`, `ball.shot`, `ball.loose`, `ball.shotBy`;
3. `who === 'mate'`: `mate.holdTicks = pass.mateHoldTicks`; `served = true` se `fromMyPass`, altrimenti
   `served` resta com'è (così sopravvive alla sua ribattuta);
4. `who === 'player'`: cancella `served`.

`closeAction`: prima costruisce l'esito (`scorer = ball.lastBy` solo se `kind === 'goal'`; `assist` solo
se `scorer === 'mate' && ball.served`; `shotBy = ball.shotBy` solo se la causa è in `SHOT_CAUSES`), poi
assegna `s.outcome`. Non tocca la palla: lo stato finale resta leggibile dalla scena.

- [ ] **Step 1 — test rossi** in `test/action-attribution.test.ts`:
  - mio tiro in porta → `{ kind: 'goal', cause: 'goal', scorer: 'player', shotBy: 'player' }`, senza `assist`;
  - mio tiro parato → `shotBy: 'player'`, senza `scorer`;
  - mio tiro, palo, la riprendo e la porto in porta → `goal_carried`, `scorer: 'player'`, senza `shotBy`;
  - `time_up`, `mate_tackled`, `pass_lane_blocked` → né `scorer` né `shotBy`;
  - eventi: `{ type: 'windup', by: 'player' }` e `{ type: 'shot', by: 'player' }`;
  - ogni causa di `SHOT_CAUSES` appartiene ad `ALL_CAUSES`.
- [ ] **Step 2** — eseguire: i test nuovi falliscono per i campi mancanti.
- [ ] **Step 3 — equivalenza.** Prima di toccare il codice, salvare `kind` e `cause` di tutti i test
      esistenti non serve: basta la regola. Dopo la modifica, ogni test esistente deve passare
      aggiungendo **solo** `by`, `scorer`, `shotBy` ai valori attesi. Un test che richiede altro è un
      difetto della migrazione.
- [ ] **Step 4** — tipi; `createAction` inizializza `ball.lastBy = 'player'`; `possession.ts`.
- [ ] **Step 5** — sostituire ogni assegnazione dell'esito con `closeAction` (`shotOutcome` resta pura:
      il chiamante passa `kind` e `cause`) e ogni presa con `takeBall`. Alla partenza del mio tiro
      `ball.shotBy = 'player'`; a ogni mio calcio `ball.lastBy = 'player'`. Controllo:
      `rg -n "outcome = |owner = '(player|mate)'" packages/proto-citta/src/sim` trova solo `possession.ts`
      e `createAction`.
- [ ] **Step 6** — aggiornare i test esistenti secondo lo Step 3.
- [ ] **Step 7** — comandi di verifica: tutto verde.
- [ ] **Step 8** — commit `feat(proto): memoria di chi calcia e chi segna nell'azione`.

---

### Task 2: Richiamo della palla

Il compagno si comporta ancora come oggi (restituisce sempre): qui nasce solo il segnale.

**Files:**

- Modify: `src/sim/types.ts` (`mate.recalled: boolean`), `src/sim/action.ts`, `src/sim/pass.ts`
  (`stepMateHold` azzera il richiamo alla restituzione), `src/sim/possession.ts`
- Test: `test/action-mate.test.ts`

**Regole:**

- `input.pass` imposta `mate.recalled = true` quando `ball.owner === 'mate'`, oppure quando è in volo un
  mio passaggio (`ball.pass?.from === 'player'`). Negli altri casi resta com'è oggi: con la palla al
  piede avvia il passaggio; durante la mia preparazione del passaggio è ignorato (la palla non è
  ancora partita, non è un richiamo).
- Il richiamo non si ritira. Si cancella in `takeBall(…, 'player')`, quando il compagno lascia la palla
  (restituzione qui; tiro nel Task 4) e in `closeAction` dopo aver costruito l'esito.

- [ ] **Step 1 — test rossi:**
  - tocco con la palla al compagno → `mate.recalled === true` e resta vero nei tick seguenti senza tocco;
  - tocco con il mio passaggio in volo → vero, e ancora vero dopo `received` del compagno;
  - tocco durante la mia preparazione del passaggio → resta falso;
  - tocco in volo, passaggio lungo che torna a me come palla libera → falso dopo la mia presa;
  - tocco con palla libera dopo un palo, o durante il ritorno del compagno → nessun effetto;
  - dopo la restituzione del compagno → falso.
- [ ] **Step 2** — eseguire e vedere il rosso.
- [ ] **Step 3** — implementare (punto 1 dell'ordine del passo).
- [ ] **Step 4** — comandi di verifica verdi; commit `feat(proto): richiamo della palla dal compagno`.

---

### Task 3: Estrarre `mate.ts`, comportamento invariato

**Files:**

- Create: `src/sim/mate.ts`
- Modify: `src/sim/pass.ts` (escono `placeMateBall` e `stepMateHold`), `src/sim/action.ts`,
  `src/scenes/ActionScene.ts` e test (solo import)

- [ ] **Step 1** — spostare le due funzioni senza cambiarne il corpo; aggiornare gli import.
- [ ] **Step 2** — comandi di verifica verdi, **nessun test modificato oltre agli import**.
- [ ] **Step 3** — commit `refactor(proto): il compagno in un modulo suo`.

---

### Task 4: Il compagno decide e tira

**Files:**

- Modify: `src/sim/params.ts` (`mate`), `src/sim/types.ts`, `src/sim/mate.ts`, `src/sim/action.ts`,
  `src/sim/possession.ts`
- Modify: test esistenti dell'uno-due (vedi Step 6)
- Test: `test/action-mate.test.ts`

**Parametri (prime proposte, mai provate):**

```ts
mate: {
  passing: 40,      // velocità della restituzione (oggi usa il passing del protagonista)
  shootRange: 15,   // m dal centro della porta entro cui prova il tiro
  aimMargin: 0.5,   // m dal palo verso l'interno (la palla nella sim è un punto: nessun raggio da sommare)
  shotPower: 0.7,   // 0..1 come lo swipe: 20,6 m/s con i valori attuali del tiro
  windupTicks: 18,  // 300 ms di preparazione dopo i 500 ms di controllo
},
```

`withParams` resta superficiale: nei test `withParams({ mate: { ...PARAMS.mate, shootRange: 0 } })`.

**Interfaces:**

```ts
// types.ts
/** Mira e potenza sono fissate all'inizio della preparazione. */
export type MateKick = {
  phase: 'windup' | 'recover';
  ticksLeft: number;
  total: number;
  aim: Vec;
  power: number;
};
// ActionState.mate: Mover & { holdTicks: number; recalled: boolean; facing: Vec; kick?: MateKick }

// mate.ts
/** Punto dello specchio più lontano dal portiere, a aimMargin dal palo. */
export function mateAim(s: ActionState, params: Params): Vec;
/** Dove sta la palla quando il compagno è girato verso `aim`. */
export function mateKickPoint(s: ActionState, aim: Vec, params: Params): Vec;
/** Entro shootRange e nessun difensore in piedi entro defender.blockRadius dal segmento mateKickPoint → aim. */
export function mateShotFree(s: ActionState, aim: Vec, params: Params): boolean;
/** Punto 3 dell'ordine del passo: verso, annullamento, conteggio e partenza del tiro, recupero. */
export function stepMateKick(s: ActionState, params: Params): void;
/** Punto 7: controllo e decisione (restituzione o inizio della preparazione). */
export function stepMateHold(s: ActionState, params: Params): void;
export function placeMateBall(s: ActionState, params: Params): void;
```

**Regole:**

- `mateAim`: candidati `x = ±(goalHalfWidth − aimMargin)` su `y = goalLineY`; vince il più lontano dalla
  `x` del portiere; a parità il palo lontano rispetto al compagno; con anche il compagno a `x = 0`,
  sempre il destro.
- **Verso del compagno** (`mate.facing`), aggiornato a ogni tick in `stepMateKick`: in preparazione
  ruota verso `aim`; in recupero **resta quello del calcio**; altrimenti ruota verso il giocatore.
  Sempre con `turnFacing` a `body.free.faceRate`; se l'angolo che manca è entro il passo del tick, il
  verso diventa esattamente la direzione voluta (così, fuori dal gesto, la palla sta dove sta oggi).
  `placeMateBall` mette la palla a `mate.pos + facing · pass.mateBallOffset`. Non esistono
  assegnazioni dirette della posizione: la palla si sposta solo perché il compagno ruota.
- **Partenza del tiro:** dal punto in cui la palla è al piede in quel tick (dopo la rotazione del tick),
  direzione verso `aim`, velocità `shotSpeed(kick.power)`: `owner = 'none'`, `ball.shot`,
  `ball.shotBy = 'mate'`, `ball.lastBy = 'mate'`, `keeper.reactTicks`, evento
  `{ type: 'shot', by: 'mate' }`, `recalled = false`, gesto in `recover` per `shot.recoverTicks`.
  Se la rotazione non è finita il tiro parte comunque da lì, senza salto.
- **Decisione** (`stepMateHold`), dopo il controllo e solo senza gesto in corso: richiamato →
  restituisce se la linea è libera, altrimenti aspetta; non richiamato e `mateShotFree(mateAim)` →
  inizia la preparazione (`aim` e `power` fissati qui, evento `{ type: 'windup', by: 'mate' }`,
  `ticksLeft = total = mate.windupTicks`); non richiamato, tiro non libero, ritorno libero →
  restituisce; altrimenti aspetta e rivaluta al tick dopo, sempre prima il tiro poi il ritorno.
- **Restituzione:** come oggi (`leadTarget`, destinazione fissata al calcio, partenza da `ball.pos`) ma
  con `passSpeed(params.mate.passing)`; `ball.lastBy = 'mate'`; azzera `recalled`.
- Richiamo in preparazione: `stepMateKick` cancella il gesto; `stepMateHold` nello stesso tick trova
  il compagno richiamato e restituisce se la linea è libera.
- Il contrasto sul compagno resta `mate_tackled` in controllo, attesa e preparazione (nessuna modifica
  a `defender.ts`).
- `takeBall(…, 'mate')` cancella un eventuale gesto in `recover`.

- [ ] **Step 1 — test rossi (`action-mate.test.ts`):**
  - `mateAim`: portiere a sinistra → lato destro e viceversa; portiere al centro e compagno a sinistra →
    palo destro; margine rispettato;
  - `mateShotFree`: falso oltre `shootRange`; falso con un difensore in piedi sulla linea; vero con lo
    stesso difensore stordito;
  - specchio libero, senza richiamo: dopo `mateHoldTicks` arriva `{ type: 'windup', by: 'mate' }`,
    esattamente `mate.windupTicks` tick dopo `{ type: 'shot', by: 'mate' }`; nel tick dello `shot` la
    palla ha già volato un passo e la sua velocità punta su `aim` (prodotto vettoriale nullo entro 1e-9);
  - `aim` e `power` fissati: un difensore che entra sulla linea durante la preparazione non li cambia,
    e l'esito è `shot_blocked` con `shotBy: 'mate'`; cambiare `mate.shotPower` non si può a metà
    (lo si verifica leggendo `kick.power` e la velocità di partenza);
  - fuori da `shootRange` con ritorno libero → restituisce, a velocità `passSpeed(mate.passing)` anche
    con il `passing` del protagonista diverso;
  - tiro non libero e ritorno chiuso → aspetta; liberata la linea di tiro tira, liberato solo il
    ritorno restituisce;
  - richiamo durante il controllo → al termine restituisce anche con lo specchio libero;
  - richiamo a metà preparazione → nessun `shot`, restituzione nello stesso tick se la linea è libera;
  - **limite del richiamo:** tocco nel tick in cui la palla sarebbe partita → nessun `shot`; tocco nel
    passo successivo alla partenza → il tiro resta e `recalled` è falso;
  - richiamato con il ritorno chiuso → aspetta e non tira, anche con lo specchio libero;
  - contrasto durante la preparazione → `mate_tackled`, nessun `shot` nello stesso passo;
  - **continuità della palla:** in tutti i tick con la palla al compagno lo spostamento della palla
    fra un tick e il successivo è al massimo `faceRate · dt · mateBallOffset` (più 1e-9), all'inizio
    della preparazione, al calcio e quando il richiamo annulla il tiro; il segmento di volo del tick
    del tiro parte dalla posizione al piede di quel tick. Ripetuto con il compagno che deve girarsi
    di quasi 180° e `windupTicks: 2`;
  - con i valori di default la rotazione finisce prima del calcio (palla in `mateKickPoint`);
  - il verso resta quello del calcio per tutto il recupero;
  - **uno-due con i parametri normali:** passo, richiamo, ricevo il ritorno (`received` con `by: 'player'`);
  - determinismo: due esecuzioni con gli stessi input danno stati identici (`toEqual`).
- [ ] **Step 2** — eseguire e vedere il rosso.
- [ ] **Step 3** — parametri e tipi; `createAction` inizializza `recalled: false` e `facing` verso il giocatore.
- [ ] **Step 4** — `mate.ts`; collegare `stepMateKick` e `stepMateHold` secondo l'ordine del passo.
- [ ] **Step 5** — verificare che il portiere si aggiorni una volta sola per tick e che nel tick del
      tiro del compagno aspetti (`reactTicks`) come per il tiro del giocatore (test dedicato).
- [ ] **Step 6** — test esistenti dell'uno-due, tre gruppi distinti:
  - **fisica del passaggio di ritorno** (linee, intercetti, corsa, palla libera): isolati con
    `shootRange: 0`, asserzioni invariate;
  - **velocità del ritorno legata all'abilità del protagonista:** ora dipende da `mate.passing`; il
    test si riscrive su quel parametro e lo si dichiara nel commit;
  - **comando:** l'uno-due con parametri normali è coperto dal test nuovo con il richiamo.
- [ ] **Step 7** — comandi di verifica verdi.
- [ ] **Step 8** — commit `feat(proto): il compagno tira se ha lo specchio libero`.

---

### Task 5: Assist e gol del compagno, da capo a fondo

Solo test di integrazione. Si possono scegliere posizioni iniziali e parametri favorevoli
(`withParams`), ma **ogni transizione passa da `step`**: nessuno stato intermedio costruito a mano.
Se un test fallisce, la correzione sta in `possession.ts`, `loose.ts` o `mate.ts`.

**Files:**

- Test: `test/action-attribution.test.ts`
- Modify (solo se serve): `src/sim/possession.ts`, `src/sim/loose.ts`, `src/sim/mate.ts`

- [ ] **Step 1 — test:**
  - passo, il compagno segna → `{ kind: 'goal', cause: 'goal', scorer: 'mate', shotBy: 'mate', assist: true }`;
  - passo, il compagno prende il palo e la palla entra → `goal_post`, `assist: true`;
  - passo, il compagno tira, il portiere la tocca e la palla entra → `goal_parried`, `assist: true`;
  - passo, il compagno tira, respinta, la riprende lui, tira ancora e segna → `assist: true`
    (`ball.served` vero per tutta la sequenza);
  - passo, il compagno tira, respinta, la riprendo io → `ball.served` assente; poi segno →
    `scorer: 'player'`, niente `assist`;
  - mio tiro respinto, il compagno raccoglie la palla libera e segna → `scorer: 'mate'`, niente `assist`;
  - tiro del compagno parato → `{ kind: 'saved', cause: 'shot_saved', shotBy: 'mate' }`, senza `scorer`;
  - uno-due con richiamo e mio gol → `scorer: 'player'`, niente `assist`.
- [ ] **Step 2** — eseguire; correggere solo ciò che i test mostrano.
- [ ] **Step 3** — comandi di verifica verdi; commit
      `test(proto): assist e gol del compagno attraverso palo e respinta`.

---

### Task 6: Scena e testi

Prima di scrivere: skill `frontend-design` per il segnale sul compagno (regola del progetto) e
`phaser-2d-game` per la scena.

**Files:**

- Create: `src/view/mateCue.ts`
- Modify: `src/scenes/ActionScene.ts`, `src/view/kickFx.ts` (`kickOrigin` per chi calcia), `src/text/it.ts`
- Test: `test/mate-cue.test.ts`, `test/text.test.ts`, `test/kick-fx.test.ts`

**Interfaces:**

```ts
// mateCue.ts: cosa mostrare sul compagno, letto dallo stato
export type MateCue =
  | { kind: 'incoming'; recalled: boolean } // mio passaggio in volo
  | { kind: 'hold'; progress: number; recalled: boolean } // anello che si chiude, 0..1
  | { kind: 'wait'; recalled: boolean } // segno fisso: nessuna linea libera
  | { kind: 'windup'; progress: number }; // sta per tirare: richiamo ancora possibile
export function mateCue(s: ActionState, params?: Params): MateCue | undefined;

// it.ts
/** Riga di esito: per i tiri e i gol del compagno usa un testo suo, mai «hai calciato». */
export function outcomeText(o: Outcome): string;
```

- Anello intorno al compagno durante il controllo; colore diverso appena richiamato; segno fisso in
  attesa; in `incoming` solo il colore del richiamo. Nessun conto alla rovescia che non corrisponde a
  un'azione. **Compagno fuori schermo:** lo stesso stato (richiamato o no, in preparazione) si vede
  sull'indicatore al bordo.
- Animazione ed effetti leggono `by`: `noteShot` usa origine e potenza di chi calcia; il compagno usa
  la posa `kick` del giocatore tramite una `KickView` costruita da `mate.kick`; `restFacing` del
  compagno legge `mate.facing`.
- **Gesto a fine azione:** il completamento visivo del calcio dopo un esito immediato oggi vale solo
  per il giocatore (`kickView`, `lateKick`); va esteso al compagno. «Riprova» azzera anche quello.
- Testi: `MATE_SHOT_TEXT` per ogni causa di `SHOT_CAUSES` (es. «Parata: il portiere arrivava sul tiro
  del compagno.»); gol del compagno con assist («Gol del compagno su tuo assist!») e senza («Gol del
  compagno.»). Testi di prova interni, neutri: dicono cosa è successo, non di chi è la colpa.
- La riga di esito della scena usa `outcomeText(outcome)` al posto di `CAUSE_TEXT[cause]`.

- [ ] **Step 1 — test rossi:** `mateCue` nei quattro stati e `undefined` negli altri; `progress`
      monotono durante il controllo; `outcomeText` per gol mio, assist, gol del compagno senza assist,
      tiro del compagno parato; ogni causa di `SHOT_CAUSES` ha un testo del compagno non vuoto;
      `kickOrigin` del compagno coincide con la palla al piede nel tick del tiro.
- [ ] **Step 2** — implementare `mateCue.ts` e i testi; verde.
- [ ] **Step 3** — scena: segnale, animazione del compagno, effetti del tiro, riga di esito.
- [ ] **Step 4** — verifica a 390×844 (skill `game-playtest`, server già su `:5173`): passaggio senza
      richiamo (il compagno tira); richiamo in volo; richiamo durante la preparazione; tiro del compagno
      respinto nello stesso tick (il gesto si vede comunque); recupero del gesto; «Riprova» a metà gesto;
      compagno fuori schermo con richiamo attivo; anello leggibile col pollice sopra. Screenshot in
      `reports/proto-citta/tappa2a/`.
- [ ] **Step 5** — comandi di verifica verdi.
- [ ] **Step 6** — commit `feat(proto): segnale sul compagno, tiro e testi dell'assist nella scena`.

---

### Task 7: Sonde sui tre copioni

Le sonde descrivono, non tarano. Nessun valore di `params.ts` cambia in questo task.

**Files:**

- Create: `test/assist-probes.test.ts`, `reports/proto-citta/tappa2a-sonde.md`

- Scenari: le cinque posizioni della spec §5 (costanti nel test; la sfida arriva in 2b).
- Copioni fissi, abilità 40:
  - **solitaria:** corsa verso la porta, tiro verso il lato lontano dal portiere entro una distanza fissa;
  - **uno-due:** passaggio al tick 0; richiamo al primo tick dopo l'evento `pass` (palla davvero in
    volo, non durante la mia preparazione); corsa in avanti; tiro alla ricezione;
  - **assist:** passaggio al tick 0, nessun richiamo, fermo.
- Per ogni coppia scenario × copione: esito (`kind`, `cause`, `scorer`, `assist`), durata in tick, tick
  con un difensore in piedi entro `defender.tackleRange` dalla palla posseduta (separati: mia, del
  compagno).
- In più, per il copione assist: tick fra la ricezione e la partenza del tiro (finestra per
  richiamare; attesi 48 con i valori proposti) e distanza minima del difensore dal compagno in quella
  finestra (esposizione al contrasto).
- Asserzioni: ogni corsa finisce con un esito entro `maxTicks`; due esecuzioni identiche. **Nessuna
  asserzione su chi segna.**

- [ ] **Step 1** — scrivere le sonde; la tabella si stampa con `console.table`.
- [ ] **Step 2** — eseguire e copiare la tabella in `reports/proto-citta/tappa2a-sonde.md` con data,
      commit e valori di `PARAMS.mate`. Annotare senza correggere: scenari in cui un copione è
      impossibile, o in cui l'assist segna stando fermi.
- [ ] **Step 3** — commit `test(proto): sonde di solitaria, uno-due e assist sui cinque scenari`.

---

### Task 8: Chiusura

- [ ] Comandi di verifica completi (vitest, tsc, build, eslint, prettier): riportare i numeri.
- [ ] Review indipendente: `git diff <commit prima del Task 1>..HEAD -- packages/proto-citta | ~/.ai/shell/ai-codex standard "…"`;
      applicare o discutere ogni rilievo.
- [ ] `CHANGELOG.md` (solo il proprio hunk) e `.claude/memory/proto-citta-fisica-palla.md`: regole del
      compagno, valori provvisori di `PARAMS.mate`, cosa dicono le sonde.
- [ ] Commit `docs(proto): tappa 2a, assist nella singola azione`.
- [ ] Riepilogo all'utente: cosa provare sull'iPhone (richiamo, segnale sul compagno, uno-due
      cambiato) e le domande aperte emerse dalle sonde, con due opzioni e numeri misurati per ogni valore
      in dubbio.
