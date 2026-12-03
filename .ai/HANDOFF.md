# Handoff

## Stato
Prototipo città, tappa 2a chiusa sul ramo locale `proto-citta` (nessun push): il compagno conclude, richiamo
della palla, attribuzione di tiro, gol e assist, segnale sul compagno nella scena, sonde descrittive.
- Commit: da `d297e57` ad `a00ce2c` (8 task del piano `docs/superpowers/plans/2026-12-03-prototipo-citta-tappa2a-assist.md`).
  Regole e valori in `.claude/memory/proto-citta-fisica-palla.md`, sonde in `reports/proto-citta/tappa2a-sonde.md`.
- Verde: `proto-citta` 329/329, tsc, build, eslint e prettier puliti; scena verificata a 390x844.
  Review Codex dell'intera tappa: nessun rilievo. Suite completa del monorepo non rieseguita.

## Prossimo passo
1. Prova dell'utente sull'iPhone, tappa 1 e 2a insieme, senza nuove tarature. Per la 2a: il richiamo
   (finestra 0,8 s) basta al pollice? Il segnale sul compagno si legge guardando la palla? L'uno-due
   cambiato (senza richiamo il compagno tira se può) è chiaro?
2. Riscontri solo riportati dall'utente in `reports/proto-citta/`. Nessun esito dedotto.
3. Poi piani 2b e 2c della spec `docs/superpowers/specs/2026-12-03-prototipo-citta-tappa2-sfida-design.md`,
   solo dopo il via dell'utente. Ogni correzione: un valore per volta, due opzioni con numeri misurati.

## Blocchi e domande aperte
- `mate.shootRange` 15 o 12 m? Con «passo al tick 0 e resto fermo»: a 15 m gol del compagno in 2 scenari
  su 5 (155 e 161 tick); a 12 m in nessuno, il compagno non tira in tre scenari (sta a 13,4–14,8 m).
  Proposta: tenere 15 fino alla prova. Tutto `PARAMS.mate` è mai provato sul telefono.
- Il compagno con la palla non rischia: zero tick di difensore entro il raggio di contrasto in 15 corse.
  Nessuna alternativa misurata: prima il giudizio giocando.
- Contrasto ignorabile (aperta dalla tappa 1): in area, fermo, contrastato ogni 70 tick e palla sempre ripresa.
- I 7 test rossi da `progression.json`: chi ha fatto la modifica e se va tenuta.
- Non committare: iOS, `progression.json`, report e research_notes esterni, `docs/superpowers/*ios*`, .DS_Store,
  `founder-*`, `.impeccable/`, `.superpowers/`. `CHANGELOG.md`: in stage solo il proprio hunk. `dev` intoccato.

## File toccati
- `packages/proto-citta/src/sim/` (possession e mate nuovi, action, params, types), `src/view/` (mateCue nuovo,
  kickFx), `src/text/it.ts`, `src/scenes/ActionScene.ts`
- `packages/proto-citta/test/` (action-attribution, mate-cue, assist-probes e altri), `reports/proto-citta/tappa2a*`
- `CHANGELOG.md`, `.claude/memory/proto-citta-fisica-palla.md`, `.claude/memory/MEMORY.md`

## Skill consigliate
- `game-playtest` (Playwright a 390x844), `writing-plans` per 2b/2c, `test-driven-development`, `game-feel`.

## Firma
Claude Code, Fable 5.2, 2026-12-04 00:54. Deleghe Codex oggi: 4 (7 giorni: 41; standard 39, leggero 1, forte 1).
