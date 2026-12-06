---
name: feedback-autonomia-sviluppo
description: Dal 2026-12-06 l'utente vuole sviluppo autonomo di Outstanding (città, partita, carriera) senza approvazioni intermedie
metadata:
  type: feedback
---

Il 2026-12-06 l'utente ha chiesto di sviluppare Outstanding in autonomia fino a una prima versione
completa e giocabile, senza fermarsi dopo ogni task e senza aspettare la sua prova sull'iPhone.

- Le decisioni di prodotto, design, numeri, layout e animazioni le prendo io: confronto alternative,
  provo, scelgo, documento. Niente domande di preferenza. I resoconti sono aggiornamenti.
- Va sempre distinto ciò che ha deciso l'utente da ciò che ho deciso io, e vanno distinti test
  automatici, prove con script e prova fisica sul telefono (mai dichiarata fatta, nessun giudizio
  attribuito all'utente).
- Una funzione fragile o troppo grande si semplifica tenendone lo scopo; un limite non blocca il resto.
- Blocchi verificabili, commit locali, review indipendente prima di chiudere un blocco, poi si continua.
- Restano fermi: ramo locale `proto-citta`, niente push, deploy, store o messaggi esterni; `dev` non si
  tocca; niente modifiche estranee nei commit; niente acquisti o abbonamenti; in `.ai/` scrive solo
  `/chiudi`; nomi inventati o storpiati, niente azzardo, niente pay to win.
- Il vecchio piano «settimana leggibile» è superato dalla ripartenza del gameplay: non riprenderlo.

**Why:** l'utente vuole arrivare a un gioco finito; le approvazioni a ogni passo lo rallentavano.

**How to apply:** piano generale in `docs/superpowers/plans/2026-12-06-outstanding-piano-generale.md`,
diario dei blocchi in `reports/proto-citta/avanzamento.md`. Sostituisce la regola «due opzioni con
numeri, decide l'utente» scritta in [[proto-citta-fisica-palla]]: le due opzioni si misurano ancora,
ma la scelta la faccio io e la annoto come mia.
