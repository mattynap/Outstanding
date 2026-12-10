# Handoff

## Stato
Prova Godot 4.7.2 del prototipo città, ramo locale `proto-godot` (nessun push), commit da `22ba4d4` a `0ce319c`.
In `packages/proto-godot`: città ridisegnata, partita con comandi a pulsanti, carriera intera (5 livelli,
19 tappe, oggetti, salvataggio), una scena di trama. Installata e avviata sull'iPhone di Ciro da Xcode 27.2.
- Verificato sul Mac con tocchi simulati (`test/shots.gd`) e con `test/career_check.gd` (CAREER OK 19 tappe).
- La decisione di migrare a Godot non è presa: dipende dalla prova di Ciro sul telefono.
- Piano e scelte della sessione: `reports/proto-godot/piano.md`; note stabili: `.claude/memory/proto-godot-prova.md`.

## Prossimo passo
1. Raccogliere i riscontri di Ciro sull'ultima versione (carriera, proporzioni, compagno, città) in `reports/proto-godot/`.
2. Verificare il salvataggio chiudendo e riaprendo l'app sul telefono.
3. Misurare la difficoltà dei livelli oltre il primo (valori "prima proposta" del prototipo, mai giocati da una persona).
4. Portare le altre 18 scene della trama da `packages/proto-citta`.

## Blocchi e domande aperte
- Ciro deve dire se la prova convince abbastanza da migrare a Godot, o cosa manca per deciderlo.
- Regola di vittoria: ora "più gol di quanti ne subisci, palla persa = gol loro" (scelta della sessione); il prototipo chiede 3 gol su 5. Quale resta?
- Porta larga 5 m come nel prototipo: tenerla da campetto o regolamentare (cambia la difficoltà)?
- Mira e movimento sullo stesso joystick: va bene o fissare la mira alla pressione di Tiro?
- Parità della simulazione con il TypeScript: 9 tracce su 13 (`test/parity.gd`), per i `Vector2` a 32 bit. Il compagno che si smarca è solo in Godot.
- Giocatore automatico: una volta non si è mosso nella prima azione; causa non trovata.
- Suoni, vibrazione e scala non intera delle figure non verificati: solo sul telefono.
- Review: Codex ha rivisto i blocchi fino a `c20f3ad` (un bug, corretto); smarcamento, città e carriera (`5888e1d`–`0ce319c`) non rivisti.
- `packages/proto-godot/export_presets.cfg` modificato con l'identificativo squadra Apple: non committare.
- `CHANGELOG.md` non aggiornato (ha modifiche di Ciro in sospeso). Non committare i file estranei (iOS, `progression.json`, ricerche, `founder-*`).
- L'app sul telefono scade dopo 7 giorni (Apple ID gratuito): va reinstallata. Sul Mac restano circa 16 GB liberi.
- Restano aperte le domande del prototipo città dell'handoff precedente (testi delle 19 scene, "Tino Moscardi", `mate.shootRange`, 7 test rossi).

## File toccati
- `packages/proto-godot/` (tutto nuovo): `game.gd`, `sfx.gd`, `text.gd`, `career/`, `sim/`, `scenes/`, `input/`, `city/`, `view/`, `ui/`, `test/`, `tools/`, `assets/`
- `reports/proto-godot/piano.md`, `ASSETS.md`, `.claude/memory/proto-godot-prova.md`, `.claude/memory/MEMORY.md`

## Skill consigliate
- `game-playtest` e `game-feel` per i riscontri, `rpg` per ritarare la scala, `game-ui-ux` per le schede, `audio-design` per i suoni.

## Firma
Claude Code, Fable 5.2, 2026-12-10 13:39. Deleghe Codex oggi: 10 (7 giorni: 48; standard 38, leggero 8, forte 2), falliti oggi 0.
In questa sessione: traduzione della simulazione e una review.
