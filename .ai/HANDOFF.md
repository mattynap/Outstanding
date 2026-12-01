# Handoff

## Stato
Prototipo città, tappa 1 (singola azione giocabile, comandi a due pollici), sul ramo locale `proto-citta`.
- Spec: `docs/superpowers/specs/2026-12-01-prototipo-citta-design.md`. Piano: `docs/superpowers/plans/2026-12-01-prototipo-citta-tappa1-azione.md`.
- Fatti oggi: tiro (`4a13fda`) e passaggio (`a1d9807`, test `5cbd29d`) con preparazione e recupero nella simulazione;
  il calcio animato tocca la palla nello stesso tick in cui parte. Ritorno del compagno ricevibile lungo il percorso.
- Registro decisioni e verifiche: `.superpowers/sdd/2026-12-01-prototipo-citta-tappa1-azione/progress.md`.
- Prototipo verde: `proto-citta` 87/87, tsc ed eslint puliti. Suite completa non verde e non rieseguita oggi:
  7 test esterni da `progression.json` (modifica non committata, fuori perimetro).

## Prossimo passo
1. Difensore che pressa, contrasto e dribbling a tempo (Task 5 del piano), poi azione completa (Task 7).
   Stessa regola: tempi nella sim (`src/sim/params.ts`), animazione al seguito, test prima del codice.
2. Sotto pressione verificare i tempi dei gesti (tiro 14→7 tick, recupero 16; passaggio 8→4, recupero 10)
   e il joystick ignorato per tutto il gesto, guardando soprattutto il recupero.
3. Riscrivere il test "slow pass" col difensore che corre davvero (oggi è spostato a mano).
4. Nei resoconti separare sempre "prototipo verde" e "suite completa non verde".

## Blocchi e domande aperte
- Tempi dei gesti: tenuti dall'utente come prima taratura, non definitivi; si decide con il difensore in campo.
- Joystick bloccato durante il gesto: potrebbe risultare rigido, da giudicare nella stessa prova.
- La scena non ha ancora difensori: intercettazioni e linea rossa provate solo nei test.
- Il compagno ridà palla senza animazione; il passaggio riusa i fotogrammi del tiro.
- I 7 test rossi da `packages/config/data/progression.json`: chi ha fatto la modifica e se va tenuta.
- Piano settimana leggibile (ramo `ciro-dev`) fermo: riprenderlo dopo la tappa 1.
- Non committare: modifiche iOS, `progression.json`, report e research_notes esterni, `docs/superpowers/*ios*`,
  .DS_Store, `.claude/skills/founder-*`, `.impeccable/`, `.superpowers/`.
- Nessun push di `proto-citta`; `dev` intoccato.

## File toccati
- `packages/proto-citta/src/sim/` (action, pass, shot, params, types), `src/sprites/`, `src/view/animator.ts`, `src/scenes/`
- `packages/proto-citta/test/` (action-shot, action-pass, animator, sprites)
- `reports/proto-citta/tappa1-tiro-preparazione.png`, `reports/proto-citta/tappa1-passaggio.png`

## Skill consigliate
- `test-driven-development`, `phaser-core`, `game-feel`, `game-playtest` (Playwright a 390x844 per le verifiche).

## Firma
Claude Code, Fable 5.2, 2026-12-01 15:17. Deleghe Codex oggi: 5 (7 giorni: standard 28, leggero 3, forte 3).
