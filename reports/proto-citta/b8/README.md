# Blocco 8 — scene della trama nel browser

Prova del 2026-12-08 su server di sviluppo (`vite --port 5199`), Chrome senza interfaccia guidato
da Playwright, tocco attivo. Formati: 390x844 a densità 3 e 360x640 a densità 2. Ogni scena è
preparata con le regole vere: carriera nuova, tappe vinte con `finishMatch` fino a quella della
scena (le scene precedenti risposte con la prima scelta), poi `window.__session.set`.

I file `busto-*` e `fondale-*` vengono dal blocco precedente (disegno di busti e fondali).

## Schermate

| Scena | 390x844, passo «choose» | 360x640, passo «choose» |
|---|---|---|
| 1 Campetto | `scena-campetto-390.png` | `scena-campetto-360.png` |
| 2 Campanella | `scena-bell-390.png` | `scena-bell-360.png` |
| 3 Primo contratto | `scena-contract-390.png` | `scena-contract-360.png` |
| 4 Sala stampa | `scena-outburst-390.png` | `scena-outburst-360.png` |
| 5 Zero titoli | `scena-zero-390.png` | `scena-zero-360.png` |
| 6 Pendolino | `scena-pendulum-390.png` | `scena-pendulum-360.png` |
| 7 Aeroporto | `scena-airport-390.png` | `scena-airport-360.png` |
| 8 Tunnel | `scena-tunnel-390.png` | `scena-tunnel-360.png` |

Passo «react»: `scena-bell-390-reazione.png` (risposta «Suoni anche tu»: i compagni ridono, il
Mister no; riga degli effetti «Mister ▼ · Stampa ▲» in colore neutro).
Movimento ridotto: `ridotto-pendulum-reazione.png`.

Le schermate «choose» sono prese 1,7 secondi dopo l'ingresso nella scelta: alcune mostrano la
scritta della gag (DLIN DLIN!, DRIN DRIN!, ZERO!, FINALE!), che sparisce dopo circa 2 secondi.

## Controlli

- **Testo tagliato o sovrapposto alla stanza:** nessuno nei due formati. La stanza sta nello spazio
  libero più stretto fra titolo e scheda di tutti i passi della scena (aperture, scelta, le tre
  reazioni possibili), quindi non salta da un passo all'altro e la scheda non la copre. A 390x844 lo
  zoom è 3 (ai lati si perdono 15 pixel d'arte per parte: la scritta del muretto e l'insegna
  «USCITA» restano tagliate a metà, sono fondale); a 360x640 è 2 e la stanza si vede intera. Le tre
  risposte stanno nella scheda senza scorrere anche a 360x640, con i titoli su due righe.
- **Doppio tocco rapido su una risposta:** un solo effetto. Due `click` nello stesso istante sulla
  risposta 2 della campanella, poi una terza chiamata diretta a `onChoose(1)`: rapporti da
  `{coach 0, rival 1, press 0}` a `{coach -1, rival 1, press 1}` (un solo passo), soldi invariati,
  risposta salvata una volta, passo `react`. Anche il doppio tocco su «Continua» porta in città una
  volta sola, senza errori.
- **Ricarica al passo «choose»:** dopo la ricarica compare il titolo con la carriera salvata e la
  scena ancora in attesa (`pending: outburst`); «Continua» riapre la scena dal passo `open`. Dopo
  risposta e «Continua» si arriva in città senza scena in attesa; una seconda ricarica e «Continua»
  restano in città.
- **«Nuova carriera» dal menu con la scena aperta:** titolo aperto sopra la scena, «Nuova carriera»
  e conferma: pannello della scena nascosto, titolo chiuso, città con la carriera nuova (20 €, nessun
  rapporto, nessuna risposta). La prima prova ha trovato un errore (`Cannot read properties of
  undefined (reading 'width')`): il titolo chiamava `onNew` della città già spenta e restava aperto.
  Corretto: la città, quando si ferma, azzera `title.onNew`.
- **Movimento ridotto** (`reducedMotion: 'reduce'`): due schermate a 700 ms di distanza sono
  identiche al passo `open`, al passo `choose` e al passo `react`. La scena mostra il fotogramma
  finale di ogni passo (pendolino fermo in mano, stemmi già attenuati), leggibile.
  Con movimento ridotto le scritte animate in pixel (DLIN DLIN!, VIRALE!, SFOGO!...) non compaiono.
- **Dalla partita:** con una scena in attesa, «Torna in città» del pannello della partita apre la
  scena (`campetto`, passo `open`) invece della città.
- **Console:** nessun errore in tutte le prove (otto scene nei due formati, più i controlli sopra).
