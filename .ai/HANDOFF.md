# Handoff

## Stato
Prova Godot (`packages/proto-godot`, ramo locale `proto-godot`, nessun push), commit da `a1adcce` a `d1e7f07`.
Sessione di sviluppo autonomo: tre miglioramenti provati sul Mac e installati sull'iPhone (lì non visti girare).
- Gol subito visibile: il difensore scappa con la palla, scritta rossa, pannello in ritardo, tocco subito ignorato.
- Linea di mira rossa con ✕ quando un difensore respingerebbe il tiro (previsti 6 respinti su 6 nelle prove).
- Posizione in città salvata quando l'app va in secondo piano; ripresa del salvataggio verificata fra due avvii.
Dettagli e comandi: `.claude/memory/proto-godot-prova.md`, `packages/proto-godot/README.md`.

## Prossimo passo
Obiettivo dato da Ciro: portare avanti il gioco in tutti i suoi aspetti (grafica, video, audio, meccaniche…).
1. Aprire la sessione con `reports/proto-godot/prompt-claude-sviluppo-completo.md`: nove aree in ordine, una per sessione.
2. Prima area: campo e figure nello stile B, con una prova piccola da mostrare sul telefono.
3. Prima di tutto chiedere a Ciro i riscontri dall'iPhone sulle tre modifiche di oggi e su quelle precedenti.

## Blocchi e domande aperte
- Un tiro respinto dal difensore deve valere un gol subito? È stato il modo più frequente di prendere gol nelle prove.
- La prova convince abbastanza da migrare a Godot? Resta senza risposta.
- Durate nuove (`COUNTER`, `TAP_GUARD_MS` in `scenes/action.gd`): scelte della sessione, mai provate da un giocatore.
- `SHOT_WILDNESS`, obiettivi, pesi dei rapporti, rimborso unico: ancora da confermare giocando.
- Nome del gioco provvisorio; `CLAUDE.md` §10 dice ancora "grafica generata dal codice".
- Somiglianze da rivedere prima di pubblicare: coppa della scena 18, trofeo della 19, motorino e utilitaria.
- «Una cronista» solo in Godot; `proto-citta` dice «un cronista».
- «Avanti» non registrato una volta su quattro nelle prove automatiche: probabile difetto della prova (tocco calcolato prima del nuovo impaginato), non verificato.
- Avvio delle prove senza `SHOTS_PLAN`: la scheda «Come si gioca» blocca la camminata del piano `city`.
- Parità della simulazione ferma a 9 tracce su 13. `CHANGELOG.md` e `.ai/MAPPA.md` non aggiornati. L'app sul telefono scade dopo 7 giorni.
- Non committare: `export_presets.cfg`, `sfx.gd.uid`, file estranei (iOS, `progression.json`, ricerche, `founder-*`). Mai `git stash` qui.
- Review: una review indipendente di Codex sul diff della sessione, due punti corretti e riprovati.

## File toccati
- `packages/proto-godot/`: `scenes/action.gd`, `scenes/city.gd`, `game.gd`, `sfx.gd`, `text.gd`, `test/shots.gd`, `README.md`
- `.claude/memory/proto-godot-prova.md`, `reports/proto-godot/prompt-claude-sviluppo-completo.md` (nuovo)

## Skill consigliate
- `game-feel` per figure e movimento, `audio-design` per musica e suoni, `game-ui-ux` per HUD e schede, `rpg` per difficoltà ed economia.

## Firma
Claude Code, Fable 5.2, 2026-12-10 17:33. Deleghe Codex oggi: 18 (7 giorni: 56; standard 46, leggero 8, forte 2), falliti 0; in questa sessione 1.
