# Prototipo città, tappa 2: sfida col rivale, assist e proposta

Data: 2026-12-03. Stato: **approvato dall'utente il 2026-12-03**. Ramo: `proto-citta` (solo locale).
Estende `2026-12-01-prototipo-citta-design.md` (§6.3 e §6.4); dove i due testi divergono vale questo.

## 1. Punto di partenza

- La tappa 1 (singola azione) **non è stata provata dall'utente sul telefono**: comandi e valori restano
  provvisori. L'utente ha deciso il 2026-12-03 di progettare comunque la tappa 2.
- Conseguenza accettata: una correzione ai comandi o alla fisica della tappa 1 può cambiare la difficoltà
  della sfida. La tappa 2 non ritocca le tarature esistenti e tiene i propri parametri separati.
- Nessun codice prima dell'approvazione di questo documento.

## 2. Decisioni dell'utente (2026-12-03)

1. **Scenari.** Le cinque azioni della sfida sono situazioni riprese dai vecchi momenti chiave d'attacco
   (contropiede, fascia, tra le linee, tiro da fuori, occasione in area), giocate con i comandi nuovi.
   In ognuna la scelta fra azione solitaria, uno-due e assist si fa **giocando**, non da un menu.
2. **Assist con richiamo della palla.** Tocco sul compagno = passaggio. Se lo ritocco mentre ha palla,
   me la restituisce (uno-due). Se non faccio nulla e ha la porta libera, calcia lui.
3. **Punteggio.** Cinque azioni sempre giocate tutte, bersaglio dichiarato «almeno 3 su 5», stessa
   sequenza a ogni tentativo. Gol proprio e gol del compagno valgono un punto ciascuno, massimo uno per
   azione; il riepilogo li distingue.
4. **Riepilogo.** «Ostacolo più frequente» al posto del «gesto che ti è costato di più», rimandato
   (servirebbe risalire al gesto che ha originato l'errore, non alla causa finale).
5. **Perimetro.** Sfida, proposta diversa per vittoria e sconfitta, seconda sfida più difficile.
   Fuori: città, allenamento, premi, progressione delle abilità.
6. **Richiamo fino a quando la palla parte:** vale anche mentre il compagno carica il tiro (§4.2).
7. **Mira esatta del compagno,** senza errore nascosto (§4.4).
8. **Assist dopo un mio passaggio,** anche se il compagno segna dopo palo o su ribattuta (§4.5).

## 3. Sottotappe (ognuna provabile da sola)

|        | Contenuto                                      | Tocca                                                | Si prova                                                    |
| ------ | ---------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------- |
| **2a** | Assist nella singola azione                    | `action.ts`, `pass.ts`, `shot.ts`, `types.ts`, scena | il richiamo si capisce? l'assist è una scelta fra le altre? |
| **2b** | Sfida a cinque scenari, transizioni, riepilogo | `challenge.ts` nuovo, scena                          | viene voglia di riprovare? gli scenari si sentono diversi?  |
| **2c** | Proposta e seconda sfida                       | `challenge.ts`, scena                                | la seconda è più difficile in modo riconoscibile?           |

La 2a **modifica l'azione esistente**; `challenge.ts` invece non tocca `action.ts`.

## 4. 2a: il compagno che conclude

### 4.1 Comando

Nessun comando nuovo: il tocco sul compagno (`pass`) vale «passa» quando ho palla io e «ridammela»
quando ce l'ha lui. Vale anche con il mio passaggio ancora in volo verso di lui: il richiamo resta
memorizzato fino alla ricezione e si cancella se il passaggio non arriva.

### 4.2 Stati del compagno

1. **Controllo** (`mateHoldTicks`, oggi 30, invariato). Non fa nulla. Un richiamo in questa fase viene
   memorizzato.
2. **Decisione**, a ogni tick dopo il controllo, nell'ordine:
   - richiamato → restituisce appena la linea verso il giocatore è libera, altrimenti aspetta;
   - non richiamato e tiro libero (§4.3) → inizia la preparazione del tiro;
   - non richiamato, tiro non libero, linea di ritorno libera → restituisce;
   - altrimenti aspetta e rivaluta al tick dopo (prima il tiro, poi il ritorno).
3. **Preparazione del tiro** (`mate.windupTicks`): il compagno si gira verso la porta e la palla passa
   dal lato del giocatore al lato della porta. Mira e potenza si fissano all'inizio della preparazione.
4. **Richiamo:** resta possibile fino a quando la palla parte, quindi anche durante la
   preparazione (il tiro si annulla e si passa alla restituzione). Il richiamo non si ritira; si cancella
   quando il compagno calcia, restituisce o perde palla.

- Il contrasto subito dal compagno in controllo, attesa o preparazione chiude l'azione come oggi
  (`mate_tackled`).

### 4.3 Tiro libero

Verifica geometrica al tick in cui inizierebbe la preparazione:

- distanza compagno → centro porta ≤ `mate.shootRange` (prima proposta: 15 m);
- sul segmento punto di partenza della palla → punto mirato nessun difensore non stordito entro
  `defender.blockRadius`.

Tiro libero non vuol dire gol: il portiere resta un ostacolo come per ogni tiro.

### 4.4 Il tiro

- Stessa fisica del tiro del giocatore: portiere, pali, respinte e palla libera identici, nessun dado.
- **Mira:** il punto dello specchio più lontano dal portiere, a `mate.aimMargin` dal palo verso
  l'interno (margine maggiore del raggio del palo: la palla nella simulazione è un punto). Portiere centrato: palo
  lontano rispetto al compagno. Potenza fissa `mate.shotPower`.
- **La mira è esatta:** nel codice lo scarto del tiro nasce dall'irregolarità dello
  swipe; il compagno non fa swipe, quindi calcia esattamente dove mira. Non si aggiunge dispersione
  nascosta. Il suo limite è geometrico: distanza, linea, portiere.
- **Valori propri del compagno** in `params.mate`: `passing` (velocità della restituzione; oggi usa
  quella del protagonista), `shootRange`, `aimMargin`, `shotPower`, `windupTicks`. La ricezione del mio
  passaggio continua a dipendere dal mio `passing`, come da spec del 2026-12-01.

### 4.5 Chi ha calciato, chi ha segnato

- La **causa fisica resta quella di oggi** (`goal`, `goal_post`, `goal_parried`, `shot_saved`…).
- Gli eventi `windup` e `shot` indicano chi calcia, così animazioni ed effetti non leggono il protagonista.
- La palla ricorda chi ha tirato per ultimo; il dato sopravvive a palo e respinta e si aggiorna a ogni
  nuova presa o tiro.
- `Outcome` guadagna due campi facoltativi: `scorer` (solo sui gol) e `shotBy` (solo quando la causa è
  un tiro). Timeout, contrasti e intercetti non li hanno.
- **Assist:** è assist ogni gol del compagno arrivato da un mio passaggio, anche dopo palo o respinta
  ribattuta da lui. La palla porta il segno «servita da me» dal momento in cui il compagno riceve il mio
  passaggio; il segno resta attraverso palo, respinta e ribattuta del compagno e si cancella appena la
  tocco io o la prende un avversario. Se la palla torna a me e segno io, è gol personale.
- **Gol del compagno senza assist:** il compagno può raccogliere una palla libera che gli passa nel
  raggio anche da fermo (per esempio la respinta di un mio tiro). Se segna così vale il punto, ma nel
  riepilogo è «gol del compagno», non assist.

### 4.6 Leggibilità

- Anello intorno al compagno durante il controllo: quando finisce, il compagno fa la prima cosa
  possibile del §4.2. Se l'ho richiamato l'anello cambia colore subito.
- Durante l'attesa (nessuna linea libera) un segno fisso al posto dell'anello: nessun conto alla rovescia
  che non corrisponde a un'azione.
- La scena disegna leggendo lo stato della simulazione, non decide nulla.

### 4.7 Limiti dichiarati

- **Compagno fermo**, come oggi. Il movimento senza palla è fuori perimetro.
- La palla non ha altezza: niente cross né filtranti alti, solo passaggi rasoterra.

### 4.8 L'assist non deve dominare

Sonde prima della prova: per ogni scenario tre copioni fissi (solitaria, uno-due, assist) e per ognuno
esito, durata e tempo passato dentro il raggio di contrasto. Le sonde descrivono quei copioni, non
fissano obiettivi: range e posizioni non si correggono in automatico perché un copione segna. Il
giudizio è dell'utente giocando; ogni correzione, un valore per volta.

## 5. 2b: la sfida

- **Modulo puro** `sim/challenge.ts`: sequenza, punteggio, esito, riepilogo. Parametri nella sezione
  `challenge` di `params.ts`.
- **Sequenza fissa.** Posizioni iniziali in metri (campo largo 40, porta a y = 30, portiere al centro).
  Sono un punto di partenza: vanno verificate con le sonde e a 390×844 (compagno visibile e
  raggiungibile col pollice all'inizio dell'azione).

  | #   | Scenario          | Giocatore | Compagno | Difensore | Compagno–porta | Idea                                                 |
  | --- | ----------------- | --------- | -------- | --------- | -------------- | ---------------------------------------------------- |
  | 1   | Contropiede       | (0, 4)    | (6, 18)  | (0, 16)   | 13,4 m         | campo aperto, un solo difensore fra me e il compagno |
  | 2   | Fascia            | (-15, 16) | (-2, 24) | (-11, 20) | 6,3 m          | defilato, il compagno è davanti alla porta           |
  | 3   | Tra le linee      | (0, 12)   | (-7, 17) | (0, 17)   | 14,8 m         | la situazione della tappa 1                          |
  | 4   | Tiro da fuori     | (3, 9)    | (-9, 20) | (2, 19)   | 13,5 m         | spazio per calciare, difensore che copre             |
  | 5   | Occasione in area | (4, 21)   | (-4, 23) | (2, 25)   | 8,1 m          | poco tempo, portiere vicino                          |

  Con `shootRange` 15 il compagno è a distanza di tiro in tutti e cinque gli scenari: solitaria, uno-due
  e assist restano sempre possibili (da confermare con le sonde). Lo scenario cambia **solo le posizioni**, non le regole. Ogni scenario ha un titolo.

- **Abilità:** 40 in tutto, uguali nelle cinque azioni e nelle due sfide. Il selettore di prova delle
  abilità resta disponibile solo nella schermata di presentazione.
- **Presentazione.** Schermata del rivale con il bersaglio: «Sfida: almeno 3 su 5». È una sfida a
  bersaglio: non si racconta che il rivale abbia segnato.
- **Transizione.** 1,5 s: titolo dell'azione conclusa, riga di causa, punti su bersaglio, titolo della
  successiva. Un tocco la salta e viene consumato (non diventa movimento né tiro). Non scorre con la
  pagina nascosta.
- **Fra un'azione e l'altra** si ripristina tutto: simulazione, camera, animazioni, effetti, input
  pendenti. Ogni azione conclusa viene contata **una sola volta**, anche se la scena legge lo stesso
  esito per più fotogrammi. Nessun riavvio della singola azione.
- **Riepilogo.** Esito (vinta o persa), punti, gol personali e gol del compagno, elenco delle cinque
  azioni con causa, e **ostacolo più frequente** fra le azioni senza punto:

  | Famiglia      | Cause                                                                                                                           |
  | ------------- | ------------------------------------------------------------------------------------------------------------------------------- |
  | Tiro          | `shot_wide_left`, `shot_wide_right`, `shot_post`, `shot_saved`, `parried_out`, `shot_too_weak`, `shot_blocked`, `shot_backward` |
  | Dribbling     | `dribble_early`, `dribble_late`                                                                                                 |
  | Passaggio     | `pass_lane_blocked`, `pass_slow`, `pass_out`, `return_missed`, `return_intercepted`                                             |
  | Possesso      | `tackled_ball_far`, `tackled_closed_down`, `tackled_out`, `carried_out`, `carried_saved`, `mate_tackled`                        |
  | Palla libera  | `loose_ball_lost`, `rebound_saved`                                                                                              |
  | Tempo scaduto | `time_up`                                                                                                                       |

  A parità si mostrano le famiglie pari. Con cinque punti: «Nessun ostacolo». Un tiro sbagliato dal
  compagno resta «Tiro» ed è indicato come suo. Testi neutri: descrivono cosa è successo, non di chi è
  la colpa. Un test verifica che ogni causa senza gol stia in una sola famiglia.

## 6. 2c: proposta e seconda sfida

- **Ciclo completo:** presentazione 1 → cinque azioni → riepilogo 1 → proposta → presentazione 2 →
  cinque azioni → riepilogo finale.
- **Riepilogo 1:** due pulsanti, «Avanti» (va alla proposta) e «Riprova sfida» (azzera solo la prima
  sfida). La proposta dipende dall'ultimo tentativo giocato.
- **Proposta**, due testi distinti: se vinci, l'osservatore («Fammi vedere contro uno vero»); se perdi,
  il rivale («Rivincita, ma porto un amico»). Entrambi portano alla seconda sfida: la sconfitta non
  blocca. Un solo pulsante: nessuna scelta «allenati» finché l'allenamento è fuori perimetro.
- **Seconda sfida.** Stessi cinque scenari e stesso bersaglio, con **un secondo difensore**. Si cambia
  solo questo. Sostituisce la previsione della spec del 2026-12-01 («il rivale lascia anche meno
  spazio»): due cambi insieme non permetterebbero di capire quale pesa. Le posizioni del secondo
  difensore si fissano con le sonde **prima del piano di implementazione della 2c**.
- **Riepilogo finale:** le due sfide affiancate, «Riprova seconda sfida» e «Ricomincia».

## 7. Test (modulo sim)

- Determinismo: stessi comandi, stesso esito, anche con il tiro del compagno.
- Compagno: richiamo nel controllo, richiamo all'ultimo tick utile, richiamo durante la preparazione;
  nessun richiamo con tiro libero; tiro non libero con ritorno libero; entrambe le linee chiuse
  (aspetta, poi agisce quando una si apre); contrasto durante la preparazione.
- Attribuzione: gol del compagno diretto, dopo palo, dopo respinta ribattuta; palla tornata a me e gol
  mio; tiro del compagno parato (`shotBy`).
- `challenge.ts`: punteggio, massimo un punto per azione, conteggio unico dell'esito, vittoria a 3 e
  sconfitta a 2, ostacolo più frequente con parità e con cinque punti, copertura completa delle cause.
- Scena (prova a 390×844): il tocco che salta la transizione non genera comandi.

## 8. Ipotesi da provare

- Mezzo secondo di controllo più la preparazione bastano per richiamare la palla sul telefono?
- 3 su 5 è il bersaglio giusto per chi gioca la prima volta?
- Le cinque posizioni e i valori del compagno (`shootRange`, `aimMargin`, `shotPower`, `windupTicks`).
- Con un compagno fermo gli scenari si sentono davvero diversi?
- Un compagno che mira esatto rende l'assist troppo conveniente?
