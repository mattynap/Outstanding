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
  palo 0,6, frenata 16, "palo e fuori" per l'uscita laterale; per il portiere `holdRadius` 0,45,
  `holdSpeed` 14 ("prima taratura"), `parryRestitution` 0,60 (scelto dopo il confronto con 0,35 per
  favorire le seconde occasioni: 372 palle giocabili contro 286 sulla stessa sonda da 6000 tiri).
- Respinta: si smorza solo la componente verso il portiere (la palla sfiorata conserva velocità).
  L'urto si calcola nel riferimento del portiere in movimento e si torna alle coordinate del campo;
  nessun bonus aggiunto per impedirgli di riprendere la palla.
- Stesso istante: precedenza a chi difende solo per parità esatta, mai estesa a contatti vicini.
- Nessuna protezione temporanea per chi recupera la palla: perderla vicino al portiere o portarla
  oltre il fondo è una conseguenza leggibile. "Respinta fuori" resta una parata.
- Contrasto come contesa (regola A, 2026-12-02): la palla parte nella direzione con cui il difensore
  è arrivato sulla palla (ricordata in `tackleDir`, vale anche quando è sopra la palla); il difensore
  si ferma `tackleRecoverTicks` (12, dedicato: non i 45 del dribbling). Dopo un contrasto la palla si
  prende solo quando sul campo va più piano di `control.looseTakeSpeed` (3 m/s, provvisorio): vale per
  giocatore, compagno e difensori, non per il portiere, e resta dopo un palo. Il contrasto sul
  compagno chiude ancora l'azione. Forza (`tackleKickMinSpeed` 6, `tackleKickGain` 1,2) e recupero 12
  confermati come «invariati per ora».
- Scartati con misure (2026-12-02): l'elenco «chi era nell'urto deve uscire dal raggio» (col controllo
  alto bloccava il portatore 23 tick, col basso non proteggeva nulla); la velocità relativa a chi
  prende (contrasto e ripresa nello stesso tick se il colpo va nel verso della corsa; chi corre sopra
  una palla ferma la attraversa). Limite noto: chi reagisce riconquista nell'87–100% dei casi misurati,
  da valutare giocando, non da compensare col recupero.

**Why:** l'utente vuole azioni che continuano finché la palla è giocabile, leggibili e ripetibili.

**How to apply:** le percentuali delle sonde descrivono quei tentativi: non sono obiettivi né
probabilità del gioco. Ogni taratura: un valore per volta, due opzioni con numeri misurati.
