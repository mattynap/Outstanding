# Handoff

## Stato
Prototipo città, tappa 1, ramo locale `proto-citta` (nessun push). Azione completa giocabile (Task 7 del piano).
- Piano: `docs/superpowers/plans/2026-12-01-prototipo-citta-tappa1-azione.md`. Commit della sessione: `270ed1c`,
  `f3f844f`, `6faf37f`, `892c8a5`. Dettaglio nel `CHANGELOG.md`.
- Modifiche ferme per decisione dell'utente: si aspetta la sua prova sull'iPhone. Tarature non toccate.
- Prototipo verde: `proto-citta` 212/212 (`npx vitest run` nel pacchetto: non c'è script `test`), tsc, eslint e
  prettier puliti, scena provata a 390x844.
  Suite completa non verde e non rieseguita: 7 test esterni da `progression.json` (fuori perimetro).

## Prossimo passo
1. Raccogliere i riscontri dell'utente dall'iPhone (`pnpm --filter @outstanding/proto-citta dev --host`, porta 5173)
   sui quattro criteri: movimento e swipe insieme; il dribbling non tira mai; il compagno si raggiunge mentre ci
   si muove; rilasciare il joystick ferma soltanto.
2. Scrivere `reports/proto-citta/tappa1-prova.md` solo con ciò che l'utente riporta. Nessun esito dedotto.
3. Se chiede una taratura: due opzioni con i numeri misurati, un valore per volta, poi test, codice, browser,
   review Codex, commit.

## Blocchi e domande aperte
- Scartare il portiere con la palla al piede è facile col pollice? Nel browser riesce con uno script preciso
  (20 su 20: corsa laterale lungo la linea, taglio a 75° vicino al palo); andando dritti è parata (24 su 24).
  Sonda senza difensori: 528 gol, 936 parate, 336 fuori su 1800. Da giudicare sul telefono, non confermato.
- Confermato dall'utente: il ritorno laterale va bene così. Non confermati: freno della palla, tiro, dribbling,
  fuga, recupero.
- Non osservati nel browser, coperti solo dai test: ritorno del compagno uscito dal campo (`return_missed`);
  `mate_tackled` con un solo difensore.
- Tempi dei gesti (tiro 14→7, recupero 16; passaggio 8→4, recupero 10): non toccarli senza l'utente.
- I 7 test rossi da `packages/config/data/progression.json`: chi ha fatto la modifica e se va tenuta.
- Non committare: modifiche iOS, `progression.json`, report e research_notes esterni, `docs/superpowers/*ios*`,
  .DS_Store, `.claude/skills/founder-*`, `.impeccable/`, `.superpowers/`. `CHANGELOG.md` ha un hunk iOS altrui:
  in stage solo il proprio. `dev` intoccato.

## File toccati
- `packages/proto-citta/src/sim/` (action, shot, pass, clock, types), `src/input/router.ts`,
  `src/view/projection.ts`, `src/scenes/ActionScene.ts`, `src/text/it.ts`
- `packages/proto-citta/test/` (action-move, action-shot, action-pass, input), `CHANGELOG.md`

## Skill consigliate
- `game-playtest` (Playwright a 390x844), `test-driven-development`, `game-feel`, `phaser-core`.

## Firma
Claude Code, Fable 5.2, 2026-12-02 14:55. Deleghe Codex oggi: 13 (7 giorni: standard 34, leggero 4, forte 1).
