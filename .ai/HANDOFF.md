# Handoff

## Stato
Prototipo città, tappa 1, ramo locale `proto-citta` (nessun push). Uno-due col compagno rifatto in questa sessione.
- Piano: `docs/superpowers/plans/2026-12-01-prototipo-citta-tappa1-azione.md`. Commit: da `3f7a6fd` a `b7adc9e`.
- Fatto: contrasto del difensore a 14 tick; riscontro del tiro (gamba, sbuffo, scia); ritorno del compagno sulla
  corsa; palla del passaggio mancato che frena (16 m/s²) e si rincorre; compagno che aspetta almeno 30 tick e
  calcia solo a linea libera; compagno contrastabile (`mate_tackled`), senza protezione del corpo.
- Prototipo verde: `proto-citta` 161/161, tsc, eslint e prettier puliti, scena provata a 390x844.
  Suite completa non verde e non rieseguita: 7 test esterni da `progression.json` (fuori perimetro).

## Prossimo passo
1. Raccogliere la prova dell'utente sul telefono (`pnpm --filter @outstanding/proto-citta dev --host`, porta 5173).
   Prima cosa: il ritorno laterale lungo (anticipo 7,8 m, ripresa dopo 72 tick) sembra ancora un uno-due?
   Non cambiare numeri prima del suo giudizio; mai attesa, mira e velocità insieme.
2. Se serve una taratura: due opzioni con i numeri misurati, poi test, codice, browser, review Codex, commit.
3. Quando le tarature vanno bene: azione completa (Task 7 del piano).

## Blocchi e domande aperte
- Da giudicare a vista, non confermate dall'utente: laterale lungo; "freno invisibile" della palla che frena dal
  punto d'incontro; tiro debole e forte, scia; margine del tiro sotto pressione; dribbling, fuga, recupero.
- `mate_tackled` giocando non scatta con un solo difensore (la linea si riapre prima): visto solo con una
  disposizione forzata dallo script di prova. Una gestione del possesso del compagno è rimandata.
- Tarature provvisorie: `tackleDelayTicks` 14, `looseDecel` 16, `mateHoldTicks` 30.
- Tempi dei gesti (tiro 14→7, recupero 16; passaggio 8→4, recupero 10): non toccarli senza l'utente.
- I 7 test rossi da `packages/config/data/progression.json`: chi ha fatto la modifica e se va tenuta.
- Non committare: modifiche iOS, `progression.json`, report e research_notes esterni, `docs/superpowers/*ios*`,
  .DS_Store, `.claude/skills/founder-*`, `.impeccable/`, `.superpowers/`. `dev` intoccato.

## File toccati
- `packages/proto-citta/src/sim/` (pass, defender, action, params, types), `src/text/it.ts`, `src/scenes/ActionScene.ts`, `src/view/`
- `packages/proto-citta/test/` (action-pass, action-defend, animator)

## Skill consigliate
- `test-driven-development`, `game-feel`, `game-playtest` (Playwright a 390x844), `phaser-core`.

## Firma
Claude Code, Fable 5.2, 2026-12-02 12:25. Deleghe Codex oggi: 6 (7 giorni: standard 27, leggero 4, forte 1).
