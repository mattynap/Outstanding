# Handoff

## Stato
Prova Godot (`packages/proto-godot`, ramo locale `proto-godot`, nessun push). Avviato il prompt master
`reports/proto-godot/prompt-claude-sviluppo-completo.md` (sei tappe). Tappa 1: nel giorno dopo del prologo gli ultimi
passi verso il campo li fa chi gioca (`1e9b17a`). Tappa 2, primo blocco: salvataggio atomico con riserva (`8b17e8d`) e
prova del primo percorso completo in tre avvii (`c9b8658`). Tutto provato solo sul Mac, quasi sempre senza finestra.
Scelta del motore NON presa: i due pareri divergono (vedi `.claude/memory/proto-godot-prova.md`).

## Prossimo passo
1. Finire la tappa 2: passaggio intercettato nel percorso; chiarezza a schermo (obiettivo, causa del gol subito, motivo
   della sconfitta, prossimo tentativo); varianti reversibili della regola sul tiro respinto, dopo la risposta di Ciro.
2. Mostrare a chi gioca `Game.save_error` e `Game.save_recovered` (oggi solo registrati); valutare la partita in corso.
3. Review indipendente di `8b17e8d` e `c9b8658` con `ai-codex standard` (oltre 100 righe di logica, non fatta).
4. Poi tappa 3 («L'osservatore») con i tempi misurati. Game Loop Overdrive: avviare il registro dei checkpoint.

## Blocchi e domande aperte
- Un tiro respinto da un difensore vale ancora come gol di Dario, o solo come azione sprecata? Decide le varianti.
- Motore: Astra consiglia TypeScript/Phaser con riuso selettivo, `architetto` Godot senza dichiarare la migrazione.
  Serve la stessa prova sui due motori sullo stesso iPhone (latenza, fotogrammi, ripresa, ore per la seconda tappa).
- Giorno dopo del prologo: «Quando sei tornato al cancello, da cosa hai capito se ti stavano aspettando?» (senza risposta).
- Non verificati: iPhone; frecce e mouse nella fase `ingresso`; «Rivedi il giorno dopo»; suono `cardine` all'ascolto;
  avviso dopo 5 s; dito tenuto giù durante «Riprova» (c'è nella prova, ma senza controllo); `test/parity.gd` non rilanciato.
- La vittoria di `percorso` usa azioni facilitate: non dice nulla sulla difficoltà vera. `SAVE_VERSION` resta 1, nessuna migrazione.
- `scenes/prologo.tscn` è modificato a mano: mai rilanciare `tools/make-prologo.gd`.
- Il profilo Codex `forte` è ancora `gpt-6-astra`/`high`: per Astra 6.3 effort max serve la chiamata esplicita.
- Non committare: `export_presets.cfg`, `sfx.gd.uid`, i due prompt in `reports/proto-godot/` (modifiche di Ciro), file
  estranei. Mai `git stash` qui. `CHANGELOG.md` e `.ai/MAPPA.md` non aggiornati.

## File toccati
- `packages/proto-godot/`: `scenes/prologo.gd`, `scenes/prologo.tscn`, `game.gd`, `sfx.gd`, `text.gd`, `test/shots.gd`, `README.md`
- `reports/proto-godot/prologo-4-ingresso-attesa.png`, `prologo-5-ingresso-varco.png`; `.claude/memory/proto-godot-prova.md`

## Skill consigliate
- `gamedev:router`, poi `gamedev:game-loop` (Overdrive); `gamedev:save-systems` per avvisi e partita in corso;
  `game-ui-ux` (copia del progetto) per la chiarezza a schermo; `gamedev:godot-gdscript-headless-testing` per le prove.

## Firma
Claude Code, Fable 5.2, 2026-12-17 14:21. Deleghe Codex oggi: 1 (7 giorni: 73; standard 61, leggero 9, forte 3),
falliti 0. In sessione: review `standard` della tappa 1 e consulto Astra 6.3 con chiamata diretta, non contato dal bilancio.
