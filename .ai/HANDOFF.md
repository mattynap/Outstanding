# Handoff

## Stato
Prova Godot (`packages/proto-godot`, ramo locale `proto-godot`, nessun push). Costruito il prologo 3D di prova
«Il posto sul muretto» (commit `4cff214`), chiesto con `reports/proto-godot/prompt-claude-prova-3d.md`: arrivo al
cancello, attesa di Dario (sguardo abbassato, laccio, pausa), passaggio a due compagni con errore possibile, quattro
esiti il giorno dopo. Giocabile sul Mac da capo a fine, prove di logica tutte passate senza finestra. Non provato su
iPhone, non visto giocare da Ciro. Avvio, comandi, prove: `packages/proto-godot/README.md`, ultima sezione.

## Prossimo passo
1. Ciro gioca il prologo sul Mac (frecce + Spazio, o mouse) e dà i riscontri su atteggiamento di Dario, scelta, giorno dopo.
2. Esportare e installare su iPhone (comandi in `.claude/memory/proto-godot-prova.md`) e provare i comandi touch.
3. Poi i riscontri in sospeso dall'iPhone su campetto, città, inquadratura a 16 m, audio, apertura.
4. Ciro vuole rivedere la base TONO30: è un'altra sessione, in `~/Documents/base-aziendale`.

## Blocchi e domande aperte
- Comando del passaggio: tenuto joystick + Passa come in partita, con mira che resta sull'ultimo compagno scelto.
  Va bene, o serve il pollice che trascina e rilascia? Da decidere sull'iPhone.
- Scelte della sessione da confermare: nome «Lello», le sei battute (`text.gd`, `PROLOGO_BATTUTE`), la borsa rossa
  portata in spalla e posata accanto a quella di Dario, i quattro esiti del giorno dopo.
- Figure a blocchi provvisorie: bastano per giudicare la regia o serve un passo sul cast prima dell'iPhone?
- `tools/make-prologo.gd` riscrive `scenes/prologo.tscn`: non rilanciarlo dopo modifiche di Ciro nell'editor.
- Non fatti: ripresa in movimento, prova su iPhone, misura delle prestazioni 3D, review indipendente del commit `4cff214`.
- Restano aperte dall'handoff precedente: linea comune sul telefono, `VIEW_METERS` 16, regia delle altre 18 scene,
  musica sintetizzata, tuffo del portiere, tiro respinto = gol subito, migrazione a Godot, `SHOT_WILDNESS`, nome del gioco.
- Non committare: `export_presets.cfg`, `sfx.gd.uid`, file estranei. Mai `git stash` qui. `CHANGELOG.md` e `.ai/MAPPA.md` non aggiornati.

## File toccati
- `packages/proto-godot/`: `scenes/prologo.{gd,tscn}` (nuovi), `view/figure3d.gd` (nuovo), `tools/make-prologo.gd` (nuovo),
  `tools/make-gate.gd` e `assets/city/cancello_campetto.glb` (ora versionati), `scenes/title.gd`, `text.gd`, `test/shots.gd`, `README.md`
- `.claude/memory/proto-godot-prova.md`, `reports/proto-godot/prologo-{1-arrivo,2-gesto-dario,3-scelta-passaggio}.png`,
  `reports/proto-godot/{prompt-claude-prova-3d,ricerca-regia-interattiva}.md`

## Skill consigliate
- `game-feel` per il momento del calcio e della ricezione, `game-ui-ux` per i comandi touch del passaggio.

## Firma
Claude Code, Fable 5.2, 2026-12-11 17:34. Deleghe Codex oggi: 5 (7 giorni: 57; standard 49, leggero 4, forte 4), falliti 0;
in questa sessione 0 (nessuna review indipendente del prologo).
