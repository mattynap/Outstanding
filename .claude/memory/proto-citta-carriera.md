---
name: proto-citta-carriera
description: Struttura di carriera, città e interfaccia in packages/proto-citta (blocchi B1-B3 del piano generale) e scelte prese in autonomia
metadata:
  type: project
---

Dal 2026-12-06 `packages/proto-citta` non è più solo la prova dell'azione: contiene carriera e città.

- `src/sim/career/` (puro): tappe, premi, oggetti, classifiche, salvataggio con versione.
  `matchParams(stage)` trasforma una tappa nei parametri di una sfida a cinque azioni.
- `src/city/` (puro, per scelta mia anche se ESLint lo impone solo a `src/sim`): mappa, collisioni, meta.
- `src/game/session.ts`: unica carriera viva, salva in `localStorage` a ogni `set`.
- `src/ui/`: interfaccia HTML sopra il canvas (`#ui`), aggiornata da `session.onChange`. Scelta mia:
  schede, elenchi e testo stanno nel DOM; Phaser disegna solo città e partita.
- Scene: `city` e `action`, si passano il controllo con `scene.start`. La partita incassa una sola
  volta in `afterTransition` tramite `finishMatch`.
- Allenamento (B3): `src/sim/career/drills.ts` legge riuscita e fallimento da eventi ed esito
  dell'azione, senza regole nuove nella simulazione. `ActionScene` gioca una tappa oppure un
  esercizio (`init({ drill })`); incassa una sola volta con `finishDrill`. Scelta mia: parametri di
  base a ogni livello, nessun costo per allenarsi.
- Prove nel browser: `window.__city`, `window.__action`, `window.__session` (solo in sviluppo).

Scelte mie, non dell'utente: traversata della città in circa 10 s; secondo difensore con la regola A;
le maglie danno soldi e non fama; il patrimonio conta anche gli oggetti posseduti.

**Why:** mandato di sviluppo autonomo, vedi [[feedback-autonomia-sviluppo]].

**How to apply:** piano in `docs/superpowers/plans/2026-12-06-outstanding-piano-generale.md`, stato dei
blocchi e limiti in `reports/proto-citta/avanzamento.md`. Regole dell'azione in
[[proto-citta-fisica-palla]]. Nessun valore è stato provato sul telefono.

- Oggetti visibili (B4): aspetti in `src/view/look.ts` (`playerKit`, `homeLook`, `carLook`, `itemColor`). Un oggetto nuovo in `ITEMS` richiede il suo aspetto: lo controlla `test/look.test.ts`. La maglia dello sponsor si vede solo in città (scelta di sviluppo, non dell'utente).
- Scala e finale (B5): il finale è in `src/ui/hud.ts` (`refreshEnding`) e si mostra con `endingDue(c)` (da B9; prima `goalReached(c) && !c.endingSeen`). Sonde in `test/ladder-probes.test.ts` con il bot `test/support/search-bot.ts`. Misurato: i difensori stringono la strada più del livello; le abilità contano solo dalla massima serie in su; la carriera si chiude anche senza allenarsi né comprare. Limite noto, non corretto senza prova umana.
- Titolo, salvataggi, offline (B6): titolo in `src/ui/title.ts` (singleton `title`, `onNew`, `onToggle`); `session.started`/`canSave`; `restart()` non salva subito. Migrazioni in `save.ts` (`migrate` pura, `MIGRATIONS` vuoto a formato 1: a ogni cambio di `CareerState` alzare `SAVE_VERSION` e aggiungere il passo). Service worker generato da `vite.config.ts` solo in build; in sviluppo non si registra. La ricerca in cache usa `ignoreVary` perché `vite preview` risponde con `Vary: Origin`. Un solo slot per scelta, non per richiesta dell'utente.

- Trama a scene (B8): regole in `src/sim/career/story.ts` (`answerScene`, `profile`, `variant`), dati in `story-content.ts` (`SCENES`, valori dimostrativi), testi in `src/text/story.it.ts`, regia animata in `src/scenes/staging/` (un file per scena, strumenti comuni in `kit.ts`, mappa esaustiva e `stage()` in `index.ts`). Stato `CareerState.story` (`bonds`, `answers`, `pending`), salvataggio formato 2. Diciannove scene, una per tappa (B9): otto vecchie e undici nuove (delivery, selfie, socks, switch, connection, receipt, chalk, pasta, replay, dedication, echo); fondali `trattoria` e `podium`, oggetti in `PROP_KEYS` (`src/pixel/props.ts`). Il rivale si chiama Dario Ferrante. Le scene non toccano la fama. Una carriera salvata prima parte con trama vuota. La sonda `test/ladder-probes.test.ts` risponde a ogni scena (0, 1, 2 a rotazione) e controlla ordine e unicità. Scelte di sviluppo, non dell'utente: rapporti limitati da `CAREER.bondLimit`, effetti applicati nell'ordine dichiarato. Testi da confermare dal tester (`reports/proto-citta/testi-scene.md`).
- Flusso della trama (B9): `canPlay` rifiuta ogni partita con una scena in sospeso e `finishMatch` non sovrascrive mai `story.pending`; «Gioca ancora» con una scena in sospeso porta alla scena. La scheda del finale usa `endingDue(c)`: traguardo, scala finita e nessuna scena in sospeso, quindi arriva solo dopo la scena `echo` della finale. Nei test che non parlano di trama le partite di fila usano `skipScene` (`test/support/story.ts`). Impaginazione della scena: stanza subito sotto il titolo, scheda subito sotto la stanza (`storyUi.reserve`), vuoto solo in fondo.
