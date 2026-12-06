# Prototipo città, tappa 2b: prova nel browser

Data: 2026-12-06. Chromium senza interfaccia, 390×844, tocchi come eventi puntatore sintetici.
Lo stato è letto da `window.__action` (solo in sviluppo). Schermate in `reports/proto-citta/tappa2b/`.
Qui non c'è nessun giudizio sul divertimento né sulla difficoltà: quello si decide giocando sul telefono.

## Controlli

| # | Controllo | Esito | Valore letto |
|---|---|---|---|
| 1 | Presentazione: bersaglio, selettore, azione ferma | ok | «Sfida: almeno 3 su 5»; dopo 1 s `tick` 0; selettore 70 → 40 funziona; uno swipe fuori dal pulsante non fa nulla |
| 2 | «Gioca» avvia la prima azione | ok | fase `action`, `tick` 19 dopo 0,3 s; niente selettore né «Riprova» |
| 3 | Compagno in schermo all'inizio, cinque scenari | ok | vedi tabella sotto |
| 4 | Fine azione: transizione, conteggio unico | ok | `results` sale di 1 e resta fermo per tutta la transizione (letto a 0,7 s) |
| 5 | Tocco che salta la transizione, con trascinamento da tiro | ok | azione successiva, dopo 0,25 s palla al giocatore, nessun calcio, nessun esito |
| 5b | Tocco sul punto del compagno durante la transizione | ok | azione successiva, palla al giocatore: nessun passaggio |
| 6 | Joystick tenuto giù a cavallo di due azioni | ok | nella nuova azione il giocatore resta a (0, 12) per 31 tick anche muovendo il dito; 0 puntatori attivi |
| 7 | Transizione lasciata scorrere | ok | circa 1497 ms |
| 8 | Pausa lunga | ok in parte | un fotogramma da 5000 ms toglie 250 ms; con `document.hidden` simulato 0 ms. Chiamate dirette a `update`: il cambio di scheda vero non è stato provato |
| 9 | Riepilogo | ok | «Sfida persa», «0 su 5», ostacolo «Tiro», cinque righe dentro il pannello (fine elenco a 565 px, pulsante a 579); «Riprova sfida» → presentazione, `results` 0 |
| 10 | Secondo tentativo | ok | stessa sequenza, cinque azioni, riepilogo |

Errori in console: nessuno.

## Compagno a inizio azione (390 px di larghezza)

| Scenario | Giocatore (m) | Compagno, x sullo schermo | Fuori schermo |
|---|---|---|---|
| 1 Contropiede | (0, 4) | 293 | no |
| 2 Fascia | (-15, 16) | 277 | no |
| 3 Tra le linee | (0, 12) | 81 | no |
| 4 Tiro da fuori | (3, 9) | 49 | no |
| 5 Occasione in area | (4, 21) | 130 | no |

Nello scenario 4 il compagno sta a 49 px dal bordo sinistro: l'area di tocco (raggio 40) entra tutta,
ma è il caso più stretto. Da guardare sul telefono con il pollice sinistro sul joystick.

## Cosa non è stato provato

- Nessun gol in questa corsa: il pannello di transizione giallo e «Sfida vinta» sono coperti solo dai
  test, non da una schermata.
- La pagina nascosta per davvero (cambio di scheda sul telefono).
- Tutto ciò che riguarda il pollice vero: i tocchi qui sono sintetici.

## Dopo la review indipendente

- Tolta la guardia di 300 ms che avevo aggiunto: ogni tocco salta la transizione, come dice la spec.
  Riprovato: tocco a 100 ms → azione successiva, palla al giocatore, nessun comando.
- Tempo fermo a pagina nascosta in modo esplicito (`document.hidden`), senza contare sul browser che
  sospende i fotogrammi. Riprovato con `document.hidden` simulato: un fotogramma toglie 0 ms.
