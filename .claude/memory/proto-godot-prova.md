---
name: proto-godot-prova
description: Prova Godot 4.7 del prototipo città (ramo proto-godot): cosa copre, come si verifica, limiti trovati
metadata:
  type: project
---

Il 2026-12-10 Ciro ha chiesto una prova in Godot di ciò che esiste in `packages/proto-citta`,
per decidere se migrare. Sta in `packages/proto-godot`, ramo locale `proto-godot`. La decisione
di migrare non è presa: dipende dalla sua prova su iPhone.

- Perimetro scelto da Ciro: città + prima tappa («La sfida del rivale») + scena «campetto».
  Prova su iPhone come app nativa (Xcode), non dal browser.
- Godot 4.7.2 in `/Applications/Godot.app`; modello iOS in
  `~/Library/Application Support/Godot/export_templates/4.7.2.stable/` (solo `ios.zip`).
- La grafica è esportata dal codice TS con `tools/export-assets.ts`, non ridisegnata.
- La simulazione è tradotta in GDScript (`sim/`). Parità con il TS: 9 tracce su 13. Le 4 che
  divergono lo fanno di un tick sulla soglia del contrasto (0,9 m): `Vector2` di Godot è a 32 bit,
  il TS usa numeri a 64 bit. Per una parità esatta la simulazione non deve usare `Vector2`.
- Aggiunte che nel prototipo Phaser non c'erano: sera con lampioni, particelle, passanti con la
  navigazione del motore, esultanza al gol, vibrazione.
- Il tema dei controlli non attraversa i nodi che non sono controlli: va messo sulla radice
  dell'interfaccia di ogni scena (`Game.ui_root`).
- `ai-codex` in background va lanciato con `< /dev/null`, altrimenti resta in attesa dell'ingresso.
- Comandi: il 2026-12-10 Ciro ha provato sull'iPhone lo swipe del tiro ("non parte sempre", comandi
  "non dei migliori") e ha scelto joystick + pulsanti fissi (Tiro a carica, Passa, Dribbling, mira dal
  joystick). Provati sul telefono: "mi piace come è gestito attualmente". Non tornare allo swipe.

**Why:** serve a non rifare l'installazione e a ricordare i limiti già misurati.
**How to apply:** prima di estendere la prova leggi `packages/proto-godot/README.md`.
