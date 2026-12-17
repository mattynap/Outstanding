# Handoff

## Stato
Prova Godot (`packages/proto-godot`, ramo locale `proto-godot`, nessun push). Il prologo 3D «Il posto sul muretto»
(commit `4cff214`) è giocabile sul Mac; dopo l'handoff dell'11 dicembre sono arrivati `91f9406` («Salta» ferma le
animazioni), `d6c3b45` (campo delle giovanili per la seconda fascia) e `22d90f6` (note), senza handoff proprio.
Sessione del 17 dicembre, solo strumenti: installato il plugin globale `gamedev@awesome-gamedev-agent-skills`
(82 skill + router, scope utente) e aggiunta a `CLAUDE.md` la riga che fa caricare `gamedev:router`. Nessun codice toccato.

## Prossimo passo
1. Ciro gioca il prologo sul Mac (frecce + Spazio, o mouse) e dà i riscontri su atteggiamento di Dario, scelta, giorno dopo.
2. Esportare e installare su iPhone (comandi in `.claude/memory/proto-godot-prova.md`) e provare i comandi touch.
3. Poi i riscontri in sospeso dall'iPhone su campetto, città, inquadratura a 16 m, audio, apertura.
4. Ciro vuole rivedere la base TONO30: è un'altra sessione, in `~/Documents/base-aziendale`.

## Blocchi e domande aperte
- Comando del passaggio: joystick + Passa con mira che resta, o pollice che trascina e rilascia? Da decidere sull'iPhone.
- Da confermare: nome «Lello», le sei battute (`text.gd`, `PROLOGO_BATTUTE`), borsa rossa, i quattro esiti del giorno dopo.
- Figure a blocchi provvisorie: bastano per giudicare la regia o serve un passo sul cast prima dell'iPhone?
- `tools/make-prologo.gd` riscrive `scenes/prologo.tscn`: non rilanciarlo dopo modifiche di Ciro nell'editor.
- Non fatti: ripresa in movimento, prova su iPhone, misura delle prestazioni 3D, review indipendente di `4cff214`.
- Plugin `gamedev`: le sette skill già in `.claude/skills/` compaiono doppie (con e senza prefisso); vale la copia del
  progetto. Codex non vede il plugin. Controllo fatto solo con ricerca di schemi sospetti, non riga per riga né con Codex.
- Restano aperte: linea comune sul telefono, `VIEW_METERS` 16, regia delle altre 18 scene, musica sintetizzata,
  tuffo del portiere, tiro respinto = gol subito, migrazione a Godot, `SHOT_WILDNESS`, nome del gioco.
- Non committare: `export_presets.cfg`, `sfx.gd.uid`, file estranei. Mai `git stash` qui. `CHANGELOG.md` e `.ai/MAPPA.md` non aggiornati.

## File toccati
- `CLAUDE.md` (riga del router, commit `5a8b276`), `.claude/memory/tooling.md` (nota sul plugin, commit `0f64c1c`)
- Fuori dal repository: `~/.claude/plugins/` (marketplace e plugin `gamedev`), impostazioni utente di Claude Code

## Skill consigliate
- `gamedev:router` per primo; `game-feel` per calcio e ricezione, `game-ui-ux` per i comandi touch (copie del progetto);
  `gamedev:godot-export` per l'iPhone, `gamedev:godot-3d-essentials` e `gamedev:camera-systems` per il prologo.

## Firma
Claude Code, Fable 5.2, 2026-12-17 01:45. Deleghe Codex oggi: 0 (7 giorni: 72; standard 60, leggero 9, forte 3),
falliti 0; in questa sessione nessuna delega.
