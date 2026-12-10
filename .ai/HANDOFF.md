# Handoff

## Stato
Prototipo città, ramo locale `proto-citta` (nessun push): aggiunta la trama a scene, commit da `11e78e3` a `18a215f`.
19 scene in pixel art, una dopo la prima vittoria di ogni tappa, tre risposte ciascuna, tre legami, finale con
profilo. 8 fondali (trattoria e podio nuovi, gli altri arricchiti). Verde: 570 test, tsc, eslint, build.
- Ciro ha iniziato la prova su iPhone (`vite preview --host`, porta 4173): primi riscontri in
  `reports/proto-citta/riscontri-2026-12-06.md`. Sulle scene non ha ancora dato un giudizio.
- Dettagli e limiti: `reports/proto-citta/avanzamento.md` (blocchi B8 e B9), prove in `reports/proto-citta/b8/`, `b9/`.

## Prossimo passo
1. Raccogliere i riscontri di Ciro sulle scene (testi, volti, fondali) e riportarli in `reports/proto-citta/`.
2. Riscontro 7: progresso visibile dopo le partite (abilità e oggetti pesano solo dalla massima serie). Brainstorming, poi piano.
3. Riscontri 2 e 4: compagno di squadra ed estetica della città, dopo le due risposte qui sotto.

## Blocchi e domande aperte
- Testi delle 19 scene da leggere e confermare: `reports/proto-citta/testi-scene.md`.
- Nome "Tino Moscardi": vicino al nome che richiama, alternativa nel file dei testi. Tenerlo o cambiarlo?
- Cosa sbaglia il compagno in campo? La città è brutta nel disegno o vuota di cose da fare?
- Ricarica a metà scena: riparte dalla prima battuta. Va bene?
- Decisioni prese dalla sessione, da confermare: "più scene possibili" letto come una per tappa; rivale "Dario
  Ferrante"; volto corretto solo nella copia del prototipo (`packages/app` invariato). Elenco in DECISIONS.
- Limiti: carriere vecchie non rivedono le scene delle tappe superate; `rooms.ts` 1350 righe da dividere.
- Review: Codex esaurito il 2026-12-06 (esito 3), quindi le review dei blocchi le hanno fatte subagenti Claude
  senza contesto. Codex ha fatto la proposta delle 11 scene e la review dell'intero ramo l'8 dicembre, senza
  poter eseguire Vitest (permessi sui temporanei).
- Aperti da prima: `mate.shootRange` 15 o 12 m; 7 test rossi da `progression.json`; dove pubblicare per i tester.
- Non committare i file estranei (iOS, `progression.json`, ricerche, `founder-*`); `CHANGELOG.md`: solo il proprio hunk.
- `.superpowers/sdd/2026-12-07-proto-citta-storia-scene-cult/` (registro e rapporti, non versionato) si può cancellare.

## File toccati
- `packages/proto-citta/src/`: `sim/career/` (`story.ts`, `story-content.ts`, `career.ts`, `save.ts`, `content.ts`),
  `text/story.it.ts`, `view/storyView.ts`, `ui/` (`story.ts`, `sheets.ts`, `hud.ts`, `ui.css`), `pixel/`,
  `scenes/StoryScene.ts`, `scenes/staging/`, `scenes/ActionScene.ts`, `scenes/CityScene.ts`, `main.ts`; `test/`
- `docs/superpowers/specs/2026-12-06-proto-citta-storia-scene-cult-design.md`, `docs/superpowers/plans/2026-12-07-*.md`
- `reports/proto-citta/` (riscontri, testi-scene, avanzamento, b8, b9), `CHANGELOG.md`, `.claude/memory/`

## Skill consigliate
- `brainstorming` per il progresso dopo le partite, `game-feel`, `game-playtest`, `phaser-2d-game`.

## Firma
Claude Code, Fable 5.2, 2026-12-10 12:13. Deleghe Codex oggi: 0 (7 giorni: 38; standard 29, leggero 7, forte 2).
Nella sessione: 2 deleghe riuscite l'8 dicembre, 1 fallita il 6 (credito esaurito).
