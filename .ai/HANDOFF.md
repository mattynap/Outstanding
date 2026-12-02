# Handoff

## Stato
Prototipo città, tappa 1, ramo locale `proto-citta` (nessun push). Fisica della palla deterministica completa:
palo, respinta del portiere e contrasto lasciano continuare l'azione.
- Commit della sessione: `7b9a77d`, `00f24ef`, `439e25a`, `1eb9454`, `2574dc7`, `d938a88`, `55b2fca`.
  Dettaglio in `CHANGELOG.md`, regole e misure in `.claude/memory/proto-citta-fisica-palla.md`.
- Verde: `proto-citta` 267/267 (`npx vitest run` nel pacchetto), tsc, eslint e prettier puliti, scena a 390x844.
  Suite completa non rieseguita: 7 test esterni rossi da `progression.json` (fuori perimetro).
- Le scelte di design della sessione le ha prese la sessione interattiva di Codex (pannello tmux
  `Outstanding:1.1`), su istruzione dell'utente. Tutte provvisorie finché l'utente non gioca.

## Prossimo passo
1. Prova dell'utente sull'iPhone (`pnpm --filter @outstanding/proto-citta dev --host`, porta 5173), senza nuove
   meccaniche né tarature. Quattro criteri della tappa 1 più tre domande: contesa (dopo il contrasto c'è una
   scelta o si riprende in automatico?), leggibilità (si capisce quando la palla è libera e perché viene
   recuperata?), ritmo (seconde occasioni e passaggi divertenti entro 15 secondi?).
2. `reports/proto-citta/tappa1-prova.md` solo con ciò che l'utente riporta. Nessun esito dedotto.
3. Se la prova funziona: chiudere la tappa 1 e progettare il giro casa → campetto → sfida → proposta.
   Se emerge un fastidio: correggere solo quello, due opzioni con numeri misurati, un valore per volta.

## Blocchi e domande aperte
- Il contrasto si può ignorare? Da fermo, frontale, la palla torna incontro e la si riprende 12 tick dopo
  (visto nella scena). Nelle sonde chi reagisce riconquista nell'87–100% dei casi. Da giudicare giocando,
  non da compensare col recupero del difensore.
- Valori provvisori mai provati dall'utente: `looseTakeSpeed` 3, `tackleRecoverTicks` 12, `tackleKickMinSpeed` 6,
  `tackleKickGain` 1,2, `parryRestitution` 0,60, soglie del portiere 0,45 m e 14 m/s, `postRestitution` 0,6.
- Non confermati dalla sessione precedente: freno della palla, tiro, dribbling, fuga, scartare il portiere.
- Tempi dei gesti (tiro 14→7, recupero 16; passaggio 8→4, recupero 10): non toccarli senza l'utente.
- I 7 test rossi da `packages/config/data/progression.json`: chi ha fatto la modifica e se va tenuta.
- Non committare: modifiche iOS, `progression.json`, report e research_notes esterni, `docs/superpowers/*ios*`,
  .DS_Store, `.claude/skills/founder-*`, `.impeccable/`, `.superpowers/`. `CHANGELOG.md` ha un hunk iOS altrui:
  in stage solo il proprio. `dev` intoccato.

## File toccati
- `packages/proto-citta/src/sim/` (defender, loose, params, types, action, shot), `src/text/it.ts`,
  `src/scenes/ActionScene.ts`
- `packages/proto-citta/test/` (action-tackle nuovo, action-defend e gli altri della palla libera)
- `CHANGELOG.md`, `.claude/memory/proto-citta-fisica-palla.md`

## Skill consigliate
- `game-playtest` (Playwright a 390x844), `test-driven-development`, `game-feel`, `brainstorming` per il giro.

## Firma
Claude Code, Fable 5.2, 2026-12-02 18:34. Deleghe Codex oggi: 19 (7 giorni: 45; standard 40, leggero 4, forte 1).
