# Handoff

## Stato
Prototipo città, tappa 1 (singola azione giocabile, comandi a due pollici), sul ramo locale `proto-citta`.
- Spec: `docs/superpowers/specs/2026-12-01-prototipo-citta-design.md`. Piano: `docs/superpowers/plans/2026-12-01-prototipo-citta-tappa1-azione.md`.
- Fatti: movimento deterministico con peso del corpo, tiro con scarto, comandi, scena Phaser, calciatore pixel art
  procedurale (attesa, corsa, frenata), verifica di fine azione (gol, parata, fuori, timeout, Riprova), corsa laterale
  con arti lontani in ombra, frenata leggibile da dietro (`7ec9f98`).
- Registro decisioni e verifiche: `.superpowers/sdd/2026-12-01-prototipo-citta-tappa1-azione/progress.md`.
- Prototipo verde: `proto-citta` 57/57, tsc ok. Suite completa non verde: 7 test esterni da `progression.json` (modifica non committata, fuori perimetro).

## Prossimo passo
1. Tiro: preparazione e recupero come tempi della simulazione (in config, deterministici); animazione sincronizzata.
   Test: il fotogramma del contatto del piede cade nello stesso tick in cui la palla parte.
2. Poi passaggio, poi dribbling, uno alla volta, con la stessa regola (tempi nella sim, animazione al seguito).
3. Nei resoconti separare sempre "prototipo verde" e "suite completa non verde".

## Blocchi e domande aperte
- Durata di preparazione e recupero del tiro: proporre valori e farli approvare (cambiano il gameplay).
- I 7 test rossi da `packages/config/data/progression.json`: chi ha fatto la modifica e se va tenuta.
- Piano settimana leggibile (ramo `ciro-dev`) fermo: riprenderlo dopo la tappa 1.
- Non committare: modifiche iOS, `progression.json`, report e research_notes esterni, `docs/superpowers/*ios*`,
  .DS_Store, `.claude/skills/founder-*`, `.impeccable/`, `.superpowers/`.
- Nessun push di `proto-citta`; `dev` intoccato.

## File toccati
- `packages/proto-citta/` (src/sim, src/input, src/scenes, src/sprites, test)
- `docs/superpowers/specs/2026-12-01-prototipo-citta-design.md`, `docs/superpowers/plans/2026-12-01-prototipo-citta-tappa1-azione.md`
- `reports/proto-citta/`

## Skill consigliate
- `test-driven-development`, `phaser-core`, `game-feel`, `game-playtest` (Playwright per le verifiche a grandezza reale).

## Firma
Claude Code, Opus 5.5, 2026-12-01 09:54. Deleghe Codex oggi: 3 (7 giorni: standard 26, leggero 3, forte 3).
