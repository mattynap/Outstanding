# Handoff

## Stato
Prova Godot (`packages/proto-godot`, ramo locale `proto-godot`, nessun push), prompt master
`reports/proto-godot/prompt-claude-sviluppo-completo.md`. Tappa 2 quasi chiusa (`15f2844`, `b9b3a9a`): il pannello fra
le azioni dice cosa serve per vincere, dopo una sconfitta dice la causa più frequente e cosa riprovare; avvisi di
salvataggio in città e al titolo; regola sul tiro respinto commutabile da Casa → «Regola in prova» (predefinito
invariato: gol loro). Review Codex fatta, 4 difetti corretti. Provato solo sul Mac, quasi tutto senza finestra.
Build aggiornata compilata e mandata all'iPhone di Ciro: esito dell'installazione non riletto, app non avviata.

## Prossimo passo
1. Risposta di Ciro sulla regola del tiro respinto, poi fissare la variante scelta e togliere il pulsante di prova.
2. Tappa 2, residui: valutare il salvataggio della partita in corso; verifiche su iPhone (pannelli con le aree
   sicure, dito tenuto giù durante «Riprova», ritorno dal secondo piano, avviso di salvataggio).
3. Tappa 3 («L'osservatore») con i tempi misurati. Game Loop Overdrive: avviare il registro dei checkpoint.

## Blocchi e domande aperte
- Un tiro respinto da un difensore vale come gol di Dario o solo come azione sprecata? (stessa partita di prova:
  0–5 con la prima, 0–2 con la seconda). Ciro può provarle entrambe sul telefono.
- Motore: Astra consiglia TypeScript/Phaser con riuso selettivo, `architetto` Godot. Serve la stessa prova sui due
  motori sullo stesso iPhone. Dettagli in `.claude/memory/proto-godot-prova.md`.
- Giorno dopo del prologo: «Quando sei tornato al cancello, da cosa hai capito se ti stavano aspettando?» (senza risposta).
- Non verificati: tutto su iPhone; `test/parity.gd` non rilanciato (simulazione non toccata); piani `audio`, `match`,
  `story` e prologo non rilanciati; semi diversi da 3 non riprovati dopo le ultime modifiche.
- La vittoria di `percorso` usa azioni facilitate e un seme fisso (`SHOTS_SEED`): stabile la vittoria, non il numero
  di gol; non dice nulla sulla difficoltà vera. Con `OUT_RESPINTO=sprecata` le asserzioni di `percorso` non valgono.
- «Tempo scaduto» nei tiri di prova senza difensori: respinta del portiere che nessuno raccoglie. Non corretto.
- Le prove con finestra si fermano se la finestra è chiusa o coperta: usare `timeout`.
- `SAVE_VERSION` resta 1, nessuna migrazione. La partita in corso non si salva.
- `scenes/prologo.tscn` è modificato a mano: mai rilanciare `tools/make-prologo.gd`.
- Non committare: `export_presets.cfg`, `sfx.gd.uid`, i prompt in `reports/proto-godot/` (modifiche di Ciro), file
  estranei. Mai `git stash` qui. `CHANGELOG.md` e `.ai/MAPPA.md` non aggiornati.

## File toccati
- `packages/proto-godot/`: `game.gd`, `text.gd`, `scenes/action.gd`, `scenes/city.gd`, `scenes/title.gd`,
  `test/shots.gd`, `README.md`
- `reports/proto-godot/percorso-sconfitta-consiglio.png`, `percorso-intercettato.png`; `.claude/memory/proto-godot-prova.md`

## Skill consigliate
- `gamedev:router`, poi `gamedev:game-loop` (Overdrive, con registro dei checkpoint); `gamedev:save-systems` per la
  partita in corso; `game-ui-ux` (copia del progetto); `gamedev:godot-gdscript-headless-testing` per le prove.

## Firma
Claude Code, Fable 5.2, 2026-12-17 17:14. Deleghe Codex oggi: 11 (7 giorni: 83; standard 62, leggero 12, forte 9),
falliti 0. In questa sessione: 1 (review `standard`). Nessun consulto Astra né `architetto`.
