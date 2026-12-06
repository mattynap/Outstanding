# Prototipo città, tappa 2c: prova nel browser

Data: 2026-12-06. Chromium senza interfaccia, 390×844, tocchi come eventi puntatore sintetici.
Lo stato è letto da `window.__action` (solo in sviluppo). Schermate in `reports/proto-citta/tappa2c/`.
La domanda della tappa («la seconda è più difficile in modo riconoscibile?») non ha risposta qui: si
decide giocando sul telefono.

## Controlli

| # | Controllo | Esito | Valore letto |
|---|---|---|---|
| 1 | Prima sfida: un solo difensore | ok | cinque azioni con 1 difensore, sprite del secondo nascosto |
| 2 | Riepilogo 1: due pulsanti | ok | «Avanti», «Riprova sfida» (`01-riepilogo-prima.png`) |
| 3 | Tocco fuori dai pulsanti nel riepilogo | ok | stato identico |
| 4 | «Riprova sfida» | ok | presentazione 1, `results` 0, seconda sfida intatta |
| 5 | «Avanti» dopo una sfida persa | ok | proposta del rivale, un pulsante (`02-proposta-rivale.png`) |
| 6 | Swipe e tocco sul campo durante la proposta | ok | `tick` fermo, stadio `proposal` |
| 7 | «Seconda sfida» | ok | presentazione 2 con «un difensore in più», 2 difensori in campo (`03-presentazione-seconda.png`) |
| 8 | Secondo difensore visibile nei cinque scenari | ok | vedi tabella sotto; riga di stato «2ª · 1/5 · Contropiede · Punti 0» dentro lo schermo |
| 9 | Riepilogo finale | ok | due totali, due ostacoli, cinque righe con due segni; elenco fino a 489 px, pulsanti a 503–559 e 573–629 (`05-riepilogo-finale.png`) |
| 10 | «Riprova seconda sfida» | ok | presentazione 2, `second.results` 0, prima sfida identica |
| 11 | «Ricomincia» | ok | stadio `first`, presentazione 1, 1 difensore, secondo sprite nascosto |
| 12 | Prima sfida vinta (tre gol forzati dallo script) | ok | «Sfida vinta», poi proposta dell'osservatore (`06`, `07`) |
| 13 | Finale con seconda vinta (quattro gol forzati) | ok | `08-riepilogo-finale-vinto.png` |

Errori in console: nessuno.

## Secondo difensore a inizio azione (seconda sfida, 390 px)

Letto circa 0,1 s dopo l'inizio: il difensore si è già mosso di poco dalla posizione di partenza.

| Scenario | Partenza (m) | Sullo schermo (px) |
|---|---|---|
| 1 Contropiede | (5, 20) | (270, 267) |
| 2 Fascia | (-1,5, 26) | (272, 182) |
| 3 Tra le linee | (-6, 19) | (111, 273) |
| 4 Tiro da fuori | (-7,5, 21,5) | (85, 242) |
| 5 Occasione in area | (-3, 24,5) | (162, 196) |

## Corretto durante la prova

- «Riprova seconda sfida» era più larga del pulsante (228 px contro 200): ora il pulsante si allarga
  all'etichetta.

## Cosa non è stato provato

- I gol delle righe 12 e 13 sono forzati dallo script, non giocati: servono solo a vedere i pannelli.
- Nessun gol vero in questa corsa, in nessuna delle due sfide.
- Il pollice vero, il telefono, la pagina nascosta per davvero.
- La regola B del secondo difensore (`tappa2c-sonde.md`) esiste solo nelle sonde, non nella scena.

## Dopo la review indipendente

- Il selettore abilità compariva anche nella presentazione della seconda sfida: si poteva giocare la
  prima a 40 e la seconda a 70, e il confronto finale non valeva più. Ora si sceglie solo prima
  della prima sfida. Riprovato: nella presentazione 2 le etichette sono nascoste e un tocco dove
  stava «20» lascia l'abilità a 70.
