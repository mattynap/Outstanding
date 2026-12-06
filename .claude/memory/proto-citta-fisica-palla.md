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

## Tappa 2a: il compagno che conclude (2026-12-04)

Regole decise con l'utente il 2026-12-03 (spec `docs/superpowers/specs/2026-12-03-prototipo-citta-tappa2-sfida-design.md` §4):

- Il tocco sul compagno vale «passa» se ho palla io e «ridammela» se ce l'ha lui o se il mio passaggio
  è in volo. Il richiamo vale fino a quando il suo tiro parte e non si ritira.
- Dopo il controllo (`pass.mateHoldTicks` 30) il compagno, nell'ordine: restituisce se richiamato;
  tira se è entro `shootRange` e nessun difensore in piedi è sulla linea di tiro; restituisce se la
  linea di ritorno è libera; altrimenti aspetta e rivaluta a ogni tick.
- Il suo tiro usa la stessa fisica del mio, con mira esatta (nessuna dispersione nascosta) sul lato
  lontano dal portiere. Compagno fermo: il movimento senza palla è fuori perimetro.
- Assist: ogni gol del compagno nato da un mio passaggio, anche dopo palo o respinta ribattuta da lui.
  Il segno si cancella appena tocco io la palla o la prende un avversario.
- Valori provvisori, mai provati sul telefono: `PARAMS.mate` = `passing` 40, `shootRange` 15,
  `aimMargin` 0,5, `shotPower` 0,7, `windupTicks` 18. Finestra per richiamare: 48 tick (0,8 s).

Cosa dicono le sonde (`reports/proto-citta/tappa2a-sonde.md`, copioni rigidi, abilità 40):

- L'assist segna stando fermi in 2 scenari su 5 (contropiede, tiro da fuori).
- In nessuna delle 15 corse il difensore arriva entro il raggio di contrasto dalla palla del compagno.
- Fascia: il passaggio al tick 0 trova la linea chiusa; più tardi passa.
- Occasione in area: il compagno non ha lo specchio e restituisce; fermo con la palla vengo
  contrastato ogni 70 tick e la riprendo sempre, fino al tempo scaduto.
- Con i valori attuali il compagno non riprende mai in gioco una sua ribattuta (presa 0,84 m da fermo):
  il caso è coperto solo da un test con presa allargata.

**How to apply:** nessuna correzione automatica perché un copione segna. Il giudizio è dell'utente
giocando; poi un valore per volta, due opzioni con numeri misurati.

## Tappa 2b: la sfida a cinque scenari (2026-12-06)

L'utente ha chiesto il 2026-12-06 di fare la 2b **senza aspettare la prova sull'iPhone** di tappa 1 e
2a; `PARAMS.mate` resta com'è (`shootRange` 15).

- `PARAMS.challenge`: bersaglio 3, abilità 40, transizione 1500 ms, cinque scenari con le posizioni
  della spec §5. Logica in `src/sim/challenge.ts` (fasi intro → action → transition → summary),
  testi dei pannelli in `src/view/challengeView.ts`.
- Scelte mie, non decise dall'utente (da confermare giocando): la transizione si mostra anche dopo
  la quinta azione; nel riepilogo c'è solo «Riprova sfida», che torna alla presentazione; a ogni
  inizio azione le dita già appoggiate vengono rilasciate (il joystick va riappoggiato).
- Misurato a 390×844: il compagno è in schermo all'inizio di tutti e cinque gli scenari; il più
  stretto è «Tiro da fuori» (49 px dal bordo sinistro). Report: `reports/proto-citta/tappa2b.md`.

**How to apply:** le posizioni degli scenari non si ritoccano per far tornare una misura: due
opzioni con numeri, decide l'utente.

## Tappa 2c: proposta e seconda sfida (2026-12-06)

Chiesta dall'utente il 2026-12-06 («continua con la 2c»), ancora senza prova sul telefono.

- Ciclo in `src/sim/challenge.ts` (`CampaignState`: `first` → `proposal` → `second`); la seconda
  sfida usa `PARAMS.challenge.secondScenarios`, cioè gli stessi scenari con un difensore in più.
- Posizione del secondo difensore, **scelta mia provvisoria, non decisa dall'utente**: regola A,
  2 m dal compagno verso la porta. Alternativa misurata: regola B, a metà fra primo difensore e
  porta. Gol dei tre copioni su 15 corse: prima sfida 4, A 1, B 0. Con A il compagno con palla
  viene contrastato (tre `mate_tackled`); con B si chiude la corsa solitaria.
  Numeri in `reports/proto-citta/tappa2c-sonde.md`.
- Il selettore abilità compare solo prima della prima sfida: le due sfide si giocano con le stesse
  abilità (spec §5).
- Altre scelte mie da confermare giocando: titolo e
  colore del riepilogo finale seguono l'esito della seconda sfida; «Riprova sfida» torna alla
  presentazione; pulsanti impilati.

**How to apply:** passare da A a B è cambiare cinque coordinate in `SECOND_DEFENDERS`; decide
l'utente dopo aver giocato. Non ritoccare una posizione singola per far tornare un numero.
