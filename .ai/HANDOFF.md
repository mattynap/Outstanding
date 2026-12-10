# Handoff

## Stato
Prova Godot (`packages/proto-godot`, ramo locale `proto-godot`, nessun push), commit da `0bffff5` a `b0bffb0`.
Ciro ha trovato il gioco "piatto, all'inizio non si capisce dove si va" e ha chiesto grafica con Higgsfield.
Ora ci sono: schermata iniziale, prologo, scheda «Come si gioca», 19 scene di trama illustrate, città ed
interfaccia nello stile "fumetto sportivo" (stile B, scelto da Ciro sul telefono), obiettivi di tappa con
stelle, rapporti che pesano, correzioni della review. Installata sull'iPhone; lì non vista girare da me.
- Verifiche sul Mac: `test/shots.gd` (piani `stories`, `intro`, `guide`, `rules`, `city`, `match`), `career_check.gd`. Note e id Higgsfield: `.claude/memory/proto-godot-prova.md`.

## Prossimo passo
1. Raccogliere i riscontri di Ciro dall'iPhone: nuova città, prologo, obiettivi, rapporti, precisione del tiro.
2. Figure che camminano e campo di gioco nello stile B (oggi pixel: lo stacco si vede). Partire da una prova piccola.
3. Portare in Godot il finale «Che calciatore sei stato» (`Game.answers` salva già le risposte).
4. Tarare i numeri nuovi dopo che Ciro ha giocato oltre il primo livello.

## Blocchi e domande aperte
- La prova convince abbastanza da migrare a Godot? Resta la domanda principale, senza risposta.
- Nome del gioco: «OUTSTANDING» e «Dal campetto alla finale mondiale» sono provvisori, messi dalla sessione.
- `CLAUDE.md` dice ancora "grafica generata dal codice": l'eccezione decisa da Ciro è solo nelle note. Aggiornarlo?
- `SHOT_WILDNESS` (tiro meno preciso a piena potenza) cambia comandi che Ciro aveva approvato: da confermare.
- Obiettivi, percentuali dei rapporti, rimborso unico: prime proposte, mai giocate oltre il primo livello.
- Somiglianze da rivedere prima di pubblicare: coppa della scena 18, trofeo della 19, motorino e utilitaria della concessionaria.
- «Una cronista» (scene 9 e 12) solo in Godot; `proto-citta` e `reports/proto-citta/testi-scene.md` dicono «un cronista».
- Un tocco su «Avanti» non registrato una volta su quattro nelle prove automatiche, causa non trovata.
- Review: una review indipendente di Codex sul gioco (applicata); i commit di oggi non sono stati rivisti da nessuno.
- Non committare: `export_presets.cfg` (identificativo Apple), `sfx.gd.uid`, file estranei (iOS, `progression.json`, ricerche, `founder-*`).
- `CHANGELOG.md` e `.ai/MAPPA.md` non aggiornati. Crediti Higgsfield: circa 44. L'app scade dopo 7 giorni. Altri punti minori in `.ai/TASKS.md`.

## File toccati
- `packages/proto-godot/`: `game.gd`, `text.gd`, `project.godot`, `career/career.gd`, `career/story_data.gd` (nuovo),
  `scenes/{title,intro}.gd` (nuovi), `scenes/{story,city,action}.gd`, `ui/pal.gd`, `test/shots.gd`,
  `assets/story/`, `assets/city/`, `assets/fonts/`, `README.md`
- `ASSETS.md`, `.claude/memory/proto-godot-prova.md`

## Skill consigliate
- `game-playtest` per i riscontri, `game-feel` per tiro e figure, `rpg` per tarare obiettivi e rapporti, `game-ui-ux` per le schede.

## Firma
Claude Code, Fable 5.2, 2026-12-10 16:24. Deleghe Codex oggi: 16 (7 giorni: 54; standard 44, leggero 8, forte 2), falliti 0; in questa sessione 2.
