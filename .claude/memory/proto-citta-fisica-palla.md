---
name: proto-citta-fisica-palla
description: Decisioni dell'utente sulla fisica della palla nel prototipo città (palo, palla libera, portiere) e valori ancora provvisori
metadata:
  type: project
---

Fisica della palla in `packages/proto-citta`, decisa con l'utente il 2026-12-02.

- Principio: stesso impatto, stesso rimbalzo, nessun dado nascosto. Gli effetti visivi mostrano la
  fisica, non decidono dove va la palla. Solo piano del campo, niente altezza per ora.
- Ordine dei passi: palo (fatto), respinta del portiere (fatta), contrasto come contesa (da fare).
- Palla libera: la prende chi la tocca prima lungo il movimento del tick, mai l'ordine del codice.
  Solo allo stesso istante esatto vale una regola fissa: prima chi difende.
- Portiere: trattiene se il tiro gli passa entro `holdRadius` dal centro o non supera `holdSpeed`;
  altrimenti respinge e la palla resta libera. Criterio scelto dall'utente ("centralità + velocità").
- Valori provvisori, confermati solo come tali: velocità costante prima dell'urto, restituzione del
  palo 0,6, frenata 16, "palo e fuori" per l'uscita laterale. Miei, non ancora visti dall'utente:
  `holdRadius` 0,45, `holdSpeed` 14, `parryRestitution` 0,35.

**Why:** l'utente vuole azioni che continuano finché la palla è giocabile, leggibili e ripetibili.

**How to apply:** le percentuali delle sonde descrivono quei tentativi: non sono obiettivi né
probabilità del gioco. Ogni taratura: un valore per volta, due opzioni con numeri misurati.
