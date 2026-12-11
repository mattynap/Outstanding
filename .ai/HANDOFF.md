# Handoff

## Stato
Prova Godot (`packages/proto-godot`, ramo locale `proto-godot`, nessun push), commit da `2834993` a `31c97de`.
Sessione per aree: 1 (fumetto vettoriale provato e bocciato, tornati i pixel), 2 sensazione di gioco, 3 audio, 4 scene animate.
Poi Ciro ha detto che l'insieme non gli piaceva: approvata la linea comune «l'illustrazione del titolo detta la regola»
(tramonto, verde petrolio, cemento caldo, ombre lunghe, figure in pixel). Fatti e installati sull'iPhone: campetto della
prima fascia (`view/venue.gd`), pannelli verde petrolio, città con la stessa luce. Sul telefono non visti girare.
Dettagli: `.claude/memory/proto-godot-prova.md`, confronti in `reports/proto-godot/*.png`.

## Prossimo passo
1. Chiedere a Ciro i riscontri dall'iPhone su campetto, città e inquadratura più stretta (16 m invece di 19).
2. Luogo della seconda fascia (giovanili) nella stessa luce; poi una fascia per sessione.
3. Ombra lunga per gli alberi illustrati della città; spettatori meno squadrati.
4. Le aree 5–9 del prompt restano in pausa finché l'aspetto non è deciso.

## Blocchi e domande aperte
- La linea comune regge sul telefono? Confermata solo su schermate del Mac.
- `VIEW_METERS` 16: si vedono abbastanza i difensori? Cambia la leggibilità, non i comandi.
- Regia a inquadrature: estenderla alle altre 18 scene così, o strati veri con Higgsfield (spesa da preventivare)?
- Musica sintetizzata dal codice: va bene o servono brani a pagamento (spesa da confermare)?
- Tuffo del portiere a figura ruotata o fotogrammi pixel veri; durata di fermo-immagine ed esultanza.
- Regolatori di accessibilità (scossa, lampi) rimandati all'area 8.
- Restano aperte dall'handoff precedente: tiro respinto = gol subito, migrazione a Godot, `SHOT_WILDNESS`, nome del gioco.
- La prova `match` ha fallito una volta girando insieme a una review (indice su lista vuota in `test/shots.gd:425`), poi tre volte pulita.
- Avviso Godot «resources still in use at exit» in alcune prove: solo alla chiusura, non risolto.
- `reports/proto-godot/ripresa-presentazione.mp4` (16 MB) non versionata; `CHANGELOG.md` e `.ai/MAPPA.md` non aggiornati.
- Non committare: `export_presets.cfg`, `sfx.gd.uid`, file estranei. Mai `git stash` qui. L'app sul telefono scade dopo 7 giorni.
- Review: una review indipendente di Codex per blocco (7 in tutto), punti reali corretti e riprovati.

## File toccati
- `packages/proto-godot/`: `scenes/{action,city,story,title,intro}.gd`, `view/venue.gd` (nuovo), `ui/art_cam.gd` (nuovo),
  `ui/pal.gd`, `sfx.gd`, `game.gd`, `text.gd`, `tools/make-music.ts` (nuovo), `assets/music/`, `test/shots.gd`, `README.md`
- `ASSETS.md`, `.claude/memory/proto-godot-prova.md`, `reports/proto-godot/{fotogramma-bersaglio,citta-linea-comune}.png`

## Skill consigliate
- `game-ui-ux` per i pannelli, `game-feel` e `audio-design` per ritocchi alle aree 2 e 3.

## Firma
Claude Code, Fable 5.2, 2026-12-11 01:09. Deleghe Codex oggi: 3 (7 giorni: 55; standard 49, leggero 4, forte 2), falliti 0; in questa sessione 7.
