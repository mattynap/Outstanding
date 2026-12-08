# Blocco 9 — undici scene nuove nel browser

Prova del 2026-12-08 su server di sviluppo (`vite --port 5199`), Chrome senza interfaccia guidato
da Playwright, tocco attivo. Formati: 390x844 a densità 3 e 360x640 a densità 2. Ogni scena è
preparata con le regole vere: carriera nuova, tappe vinte con `finishMatch` fino a quella della
scena (le scene precedenti risposte con la prima scelta), poi `window.__session.set`.

I file `fondale-*` e `oggetti.png` sono le anteprime di fondali e oggetti di scena. In questo
blocco sono rigenerati `fondale-street`, `fondale-locker` e `fondale-tv` (ritocchi) e `oggetti.png`
(telefono grande, coni, sedia, bicchiere, giornale, piatto vuoto, freccia). Dopo la revisione:
`fondale-podium` senza piedistallo (la coppa sta sul primo gradino) e `busti.png`, tutte le
espressioni dei quattro busti con la bocca storta e la mano sotto il mento corrette.

## Schermate

Passo «open», 1,7 secondi dopo l'ingresso. Reazione: passo «react» con la risposta indicata.

| Scena | 390x844 | 360x640 | Reazione a 390x844 |
|---|---|---|---|
| delivery | `scena-delivery-390.png` | `scena-delivery-360.png` | 2ª: la busta torna al Mister, il cronista sorride |
| selfie | `scena-selfie-390.png` | `scena-selfie-360.png` | 1ª: il quartiere si stringe attorno alla coppa |
| socks | `scena-socks-390.png` | `scena-socks-360.png` | 3ª: Dario riprende i calzettoni, escono i coni |
| switch | `scena-switch-390.png` | `scena-switch-360.png` | 1ª: cartelli sulla panca, due sedie |
| connection | `scena-connection-390.png` | `scena-connection-360.png` | 2ª: spia spenta, microfono giù, Salvemini esce |
| receipt | `scena-receipt-390.png` | `scena-receipt-360.png` | 1ª: brindisi, lo scontrino si arrotola |
| chalk | `scena-chalk-390.png` | `scena-chalk-360.png` | 3ª: lavagna cancellata, tre movimenti |
| pasta | `scena-pasta-390.png` | `scena-pasta-360.png` | 3ª: dopo la foto, piatti vuoti |
| replay | `scena-replay-390.png` | `scena-replay-360.png` | 2ª: la freccia grande punta all'uscita |
| dedication | `scena-dedication-390.png` | `scena-dedication-360.png` | 2ª: firma a ghirigoro, Dario si volta |
| echo | `scena-echo-390.png` | `scena-echo-360.png` | 3ª: Dario sale a reggere la coppa dal primo gradino |

Altre: `finale-dopo-echo.png` (scheda del finale dopo la scena `echo`, nome del profilo con la
classe nuova), `ridotto-echo-reazione.png` (movimento ridotto, reazione di echo).

## Controlli

| Controllo | Esito |
|---|---|
| Undici scene, tre passi e tre reazioni, a 390x844 e 360x640 | nessun errore in console |
| Carriera intera nel browser: 19 tappe, risposte 0, 1, 2 a rotazione | 19 scene nell'ordine di `SCENES`, 19 risposte registrate |
| Con la scena in sospeso un'altra partita è rifiutata (`canPlay`) | sì, a ogni tappa |
| La scheda del finale non compare mai prima né sopra una scena | mai comparsa prima di echo |
| La scheda del finale compare dopo echo | sì |
| Doppio tocco sulla risposta (chalk) | effetti applicati una volta: Mister +1, soldi −1600, passaggio +1 |
| Ricarica a metà scena (receipt, passo «second») | scena ancora in sospeso, riapre dal passo «open» |
| Movimento ridotto (selfie, replay, echo) | due schermate a 700 ms di distanza identiche in open, choose e react |
| Stanza ferma fra i passi a 390x844 e 360x640 (echo) | stessa posizione in open, choose e react |
| Risposta entro 150 ms dal «!» della gag (delivery, socks, switch) | segni a schermo 1 durante la gag, 0 dopo la risposta e dopo 1 s |
| Fuoco su una risposta, poi cambio di formato (390x844 → 360x640) | il fuoco resta sulla stessa risposta |
| Console in tutte le prove | nessun errore |

## Impaginazione della scena

A 390x844 la stanza ora sta subito sotto il titolo e la scheda subito sotto la stanza: il vuoto
che avanza resta tutto in fondo, sotto la scheda, invece di dividersi sopra e sotto la stanza.
L'altezza della stanza è fissa (`storyUi.reserve`), quindi non salta fra i passi anche quando la
scheda cambia altezza. Se lo schermo è troppo basso per la stanza intera, resta il comportamento
di prima (stanza centrata nel vuoto).

## Ritocchi fatti dopo aver guardato le schermate

- selfie: il braccio scendeva mentre il telefono restava in aria (ora resta alzato); la coppa
  finiva sulla testa di Dario (ora torna al muretto).
- socks: le maglie appese facevano da cappello ai busti; il Mister passa in primo piano; i coni
  erano già visibili all'ingresso.
- delivery: il cronista si vedeva appena (sale più in alto); la busta più vicina alla mano.
- pasta: il telefono di Salvemini era nascosto dal tavolo.
- replay: le frecce coprivano le teste (spostate in alto); i pallini blu sembravano scatole
  (avversari arancioni).
- echo: troppo affollata e lo zoom dell'impatto tagliava le teste.
- connection: il microfono verso di te sembrava un'asta (ora inclinato).

## Correzioni dopo la revisione (2026-12-08)

- Personaggi dentro la fascia visibile a 390 px: in echo Moscardi passa a x 36 e la coppa sta sul
  primo gradino (tolto il piedistallo al bordo); in chalk il Mister a x 118 e la lavagna a x 70;
  in switch il cronista a x 120.
- dedication: le tre lettere finte sulla maglia diventano un ghirigoro con sottolineatura.
- Busti: la bocca storta del dubbio arrivava in diagonale fino alla guancia e, con la mano di
  traverso sul viso, si leggeva come un taglio. Ora è un mezzo sorriso corto e la mano sta sotto il
  mento (solo nella copia di proto-citta).
