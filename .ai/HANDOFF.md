# Handoff

## Stato
Prototipo città, tappa 1, ramo locale `proto-citta` (nessun push). Task 5 del piano fatto: difensore in campo.
- Piano: `docs/superpowers/plans/2026-12-01-prototipo-citta-tappa1-azione.md`. Commit: `4a1e6e4`, `8e5ab8c`.
- Difensore che pressa e poi affonda, contrasto a distanza con protezione del corpo, dribbling a finestra
  di distanza dalla palla, scatto e cooldown, causa della palla persa. Nella scena: difensore rosso in (0,17),
  sbiadito quando è saltato, scritta del dribbling sopra il giocatore per 1 s.
- Prototipo verde: `proto-citta` 117/117, tsc ed eslint puliti, scena provata a 390x844.
  Suite completa non verde e non rieseguita: 7 test esterni da `progression.json` (fuori perimetro).

## Prossimo passo
1. Raccogliere l'esito della prova sul telefono (`pnpm --filter @outstanding/proto-citta dev --host`, porta 5173).
   L'utente guarda tre cose: il dribbling chiede di scegliere il momento? scappare crea spazio o rende
   inutile affrontare il difensore? nel recupero ci si sente impegnati nel gesto o bloccati?
2. Correggere un solo comportamento per volta, quello che dà più fastidio. Mai più valori insieme.
   Valori in `src/sim/params.ts`, test prima, review Codex prima del commit.
3. Poi azione completa (Task 7 del piano).

## Blocchi e domande aperte
- Tarature aperte, da decidere dopo la prova (misure della sim, abilità 40):
  - Dribbling: il difensore aspetta a 2,2 m, la finestra parte a 2,5 m: dentro per circa 44 tick.
  - Fuga: giocatore con palla 6 m/s, difensore 5,2: correndo via non viene mai preso, finisce a tempo scaduto.
    Un dribbling fallito non viene di fatto punito (lo scatto porta via).
  - Protezione col corpo: il difensore aggira in circa 0,3 s; la regola angolare pesa solo a controllo alto.
  - Tempi dei gesti invariati (tiro 14→7, recupero 16; passaggio 8→4, recupero 10): non cambiarli senza l'utente.
    Col difensore a portata il tiro non parte più (preparazione 11 tick contro 10 del contrasto).
- Il registro `.superpowers/sdd/2026-12-01-prototipo-citta-tappa1-azione/progress.md` non è aggiornato col Task 5.
- I 7 test rossi da `packages/config/data/progression.json`: chi ha fatto la modifica e se va tenuta.
- Piano settimana leggibile (ramo `ciro-dev`) fermo: riprenderlo dopo la tappa 1.
- Non committare: modifiche iOS, `progression.json`, report e research_notes esterni, `docs/superpowers/*ios*`,
  .DS_Store, `.claude/skills/founder-*`, `.impeccable/`, `.superpowers/`. `dev` intoccato.

## File toccati
- `packages/proto-citta/src/sim/` (defender e dribble nuovi, action, params), `src/scenes/ActionScene.ts`, `src/sprites/palette.ts`
- `packages/proto-citta/test/` (action-defend nuovo, action-pass)
- `reports/proto-citta/tappa1-difensore-pressione.png`, `tappa1-contrasto.png`, `tappa1-dribbling-saltato.png`

## Skill consigliate
- `test-driven-development`, `game-feel`, `game-playtest` (Playwright a 390x844), `phaser-core`.

## Firma
Claude Code, Fable 5.2, 2026-12-01 15:42. Deleghe Codex oggi: 6 (7 giorni: standard 29, leggero 3, forte 3).
