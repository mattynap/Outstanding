# Prototipo città e partita: il primo giro giocabile

Data: 2026-12-01. Stato: approvato dall'utente il 2026-12-01. Ramo: `proto-citta` (solo locale, niente push).

## 1. Perché

L'utente non si diverte con il gameplay attuale (scelte testuali, piano settimanale, eventi a opzioni,
momenti chiave a scelta multipla). Decisione: **ripartire da zero sul gameplay**. Le meccaniche
fissate a priori nei file di base non sono più vincolanti; restano i vincoli non legati al gameplay
(nomi storpiati o inventati, niente azzardo, niente pay to win, offline, mobile).

La visione dell'utente, nelle sue parole riassunte: il calciatore vive in una **città che si
attraversa con il pollice**; si parte sconosciuti dal campetto e si arriva al calciatore più forte e
più ricco del mondo. In partita si giocano davvero le **azioni decisive** (muoversi, dribblare,
passare, tirare). La carriera avanza per **sfide e proposte**, non per settimane di calendario.
Collezionare scarpe, maglie, trofei, poi case e auto, e vederli nel mondo e sul personaggio.

Prima di costruire tutto questo va verificato il cuore: **finita una partita, viene spontaneo voler
fare la cosa successiva? Capisco perché ho sbagliato, e allenarmi mi fa fare meglio?** Questo
prototipo serve solo a rispondere a queste due domande.

## 2. Obiettivi, non obiettivi, anti-obiettivi

**Obiettivo:** un giro completo giocabile sul telefono, in verticale:

```
casa → cammino nel quartiere → campetto → sfida col rivale (5–8 azioni giocate)
     → a fine sfida arriva una proposta (diversa se vinco o perdo)
     → scelgo: allenarmi sul gesto  oppure  affrontare subito la sfida nuova, più difficile
     → gioco la sfida nuova → fine del prototipo con riepilogo
```

**Non obiettivi (ora):** motore generale della carriera; salvataggi e slot; negozio, collezione,
guardaroba, case, soldi spendibili; più quartieri; club veri e 11 contro 11; partitelle intere
(modalità C, da rivalutare dopo il prototipo); suoni curati; integrazione nell'app Angular attuale;
modifica del CLAUDE.md (si aggiorna dopo, a prototipo valutato).

**Anti-obiettivi (fallimento anche se funziona):**
- Un tiro eseguito bene che fallisce per un dado nascosto.
- Errori senza spiegazione: il giocatore non capisce se ha sbagliato direzione, tempismo o scelta.
- Allenamento obbligatorio per proseguire, o allenamento che non insegna nulla di utile in partita.
- Le statistiche che giocano al posto del giocatore.
- Città piena di punti esclamativi; camminare che non porta a nessuna scelta.
- Una sconfitta che blocca il giro.

## 3. Decisioni dell'utente

- **Bravura e statistiche, metà e metà.** Le dita decidono il gesto (direzione, tempismo, scelta);
  le statistiche danno margine di errore e possibilità. Un personaggio scarso può fare un gran gol
  se il gesto è eseguito bene; crescendo diventa più preciso, controlla meglio la palla, fa cose più
  difficili. Nessun dado nascosto sull'esito.
- **Partita = solo azioni decisive (approccio A):** 5–8 azioni, 2–3 minuti in tutto. Ogni azione è
  una **situazione libera**: ci si muove, si cerca spazio, si sceglie fra dribbling, passaggio e
  tiro; perdere palla è un esito possibile. Tra un'azione e l'altra transizioni brevi con risultato e
  minuto subito leggibili.
- **Gesti più difficili sbloccati crescendo**, solo se aggiungono possibilità concrete. Nel
  prototipo non servono sblocchi (vedi §6).
- **Città:** ogni luogo ha una funzione riconoscibile; le opportunità sono persone e oggetti del
  mondo da toccare, non icone; meta chiara con libertà di deviare; percorsi brevi e accesso rapido
  ai luoghi già scoperti.
- **Allenamento:** esercizio vero contro un **difensore semplificato**, si può riprovare, feedback
  sul gesto; un piccolo aumento di abilità premia il completamento.
- **Sfida nuova:** più difficile in modo riconoscibile (es. difensore che lascia meno spazio), ma
  affrontabile subito.
- **Esito della prima sfida:** vittoria e sconfitta cambiano la proposta, senza bloccare il giro.
- **Stile visivo: pixel art di tre quarti** (come il reel di riferimento). La grafica provvisoria
  deve già permettere questa visuale: prospettiva, ostacoli e visibilità del personaggio influiscono
  sui comandi.
- **Architettura:** logica separata da Phaser. Un modulo puro riceve i comandi e calcola a passi
  fissi movimento, collisioni ed esiti; Phaser gestisce input e disegno. Separazione semplice, nessun
  motore generale.
- **Dove:** prototipo separato in un pacchetto nuovo, ramo locale.
- **Peso e ritmo (2026-12-01, dopo la prima prova sul telefono).** Il movimento ha un suo peso:
  accelerazione, frenata e cambi di direzione fanno sentire il corpo, con comandi che restano
  reattivi. Tiro, passaggio e dribbling hanno tempi propri di preparazione, esecuzione e recupero.
  Le abilità migliorano aspetti specifici: controllo per fermarsi e girarsi con la palla, dribbling
  per cambiare passo, tiro e passaggio per eseguire meglio i rispettivi gesti. Crescere cambia come
  si sente il calciatore sotto le dita; la difficoltà nasce dal trovare spazio e scegliere il
  momento. Ordine: prima accelerazione, frenata e cambio di direzione nella scena attuale, poi i
  tempi dei gesti, uno alla volta.

## 4. Approcci considerati

| Approccio | Pro | Contro | Esito |
|---|---|---|---|
| **1. Pacchetto separato** `packages/proto-citta` (Phaser 4 + TS + Vite, senza Angular) | Iterazione veloce, nessuna eredità del gameplay vecchio, diventa la base della ripartenza | Niente salvataggi né menu (non servono ora) | **Scelto dall'utente** |
| 2. Scene nuove dentro l'app attuale | Subito app vera su iPhone, riuso scene pixel | Il vecchio gioco resta intorno, rischio di innestare il nuovo sul vecchio | Scartato |
| 3. Prima motore nuovo, poi scena | Architettura pulita | Settimane prima di sapere se diverte | Scartato |
| (Godot/Unity) | — | Butta Phaser già noto e integrato senza guadagno per il prototipo | Scartato subito |

## 5. Struttura tecnica

```
packages/proto-citta/
  src/sim/      # logica pura: nessun import di Phaser, DOM, Math.random, Date.now
    action.ts   # azione di partita: stato, step(stato, comandi, dt fisso) → stato + eventi
    defender.ts # comportamento dei difensori (parametri: spazio concesso, velocità, reazione)
    drill.ts    # esercizio di allenamento
    loop.ts     # stato del giro: sfida, esito, proposta, scelta, abilità del giocatore
    params.ts   # tutti i numeri (o params.json): margini, velocità, soglie
  src/scenes/   # Phaser: Quartiere, Azione (usata da sfida e allenamento), Proposta, Riepilogo
  src/input/    # traduzione dei tocchi in comandi
  test/         # Vitest sul modulo sim (determinismo, casi di gesto riuscito/sbagliato)
```

- **Passo fisso** (es. 60 al secondo) con accumulatore; Phaser interpola solo il disegno.
- **Determinismo:** stessi comandi → stesso esito. Eventuale varietà dei difensori da `Rng` con
  seme (riuso dell'idea di `packages/engine/src/rng.ts`, copiato o importato), mai sull'esito di un
  gesto già eseguito.
- **Nessun numero magico nel codice sim:** parametri in un unico file, così si tarano provando.
- Il pacchetto non dipende da `app`. Può importare `engine` solo per `Rng`; nient'altro del vecchio
  gameplay.
- Prova sul telefono: `vite --host` e Safari dell'iPhone sulla stessa rete Wi-Fi (bloccare zoom,
  scorrimento e gesti del browser sulla pagina di gioco).
  Impacchettamento Capacitor fuori dal perimetro.

## 6. Il giro nel dettaglio

### 6.1 Quartiere
- Mappa piccola, attraversabile in 15–20 secondi: **casa** (punto di partenza), **campetto**,
  **centro di allenamento**. Altri edifici solo come scenario (negozio, bacheca) senza funzione.
- Movimento con **joystick dinamico**: il pollice appoggiato ovunque diventa il centro, trascinando
  ci si muove. Collisioni con edifici, alberi, recinzioni. Il personaggio passa davanti e dietro
  agli oggetti (ordinamento per profondità); quando è coperto resta visibile una sagoma.
- Telecamera che segue con morbidezza.
- **Interazioni con persone e oggetti:** avvicinandosi compare un'etichetta corta (es. "Rivale ·
  tocca"); toccandola si apre la scelta. Il rivale è fermo al campetto; dopo la prima sfida
  l'osservatore o il rivale stanno a bordo campo con la proposta.
- **Accesso rapido** ai luoghi già raggiunti (icona sulla mappa o pulsante): una volta scoperti
  campetto e allenamento, ci si arriva con un tocco.
- **Meta indicata senza punti esclamativi:** una riga in alto ("Prossimo: sfida al campetto") e,
  se serve, una freccia discreta ai bordi dello schermo.

### 6.2 Azione di partita (sfida e allenamento usano la stessa scena)
- Campo visto di tre quarti, porzione vicino alla porta. Il giocatore parte con la palla in una
  posizione data; 1–2 difensori, 0–1 compagno, portiere.
- **Comandi (decisione dell'utente): due pollici nell'azione, uno in città.**
  - **pollice sinistro:** joystick dinamico per muoversi con la palla; **rilasciarlo ferma soltanto
    il giocatore**, non fa nient'altro;
  - **pollice destro, tiro:** swipe verso la porta; direzione e intensità leggibili (indicatore
    durante lo swipe);
  - **pollice destro, dribbling:** pulsante dedicato, **sempre nello stesso punto**; scatto laterale
    nella direzione del joystick, con una finestra di tempo utile quando il difensore entra in
    contrasto;
  - **pollice destro, passaggio:** tocco sul compagno; da verificare sul telefono che sia facile
    raggiungerlo mentre ci si muove (se serve, area di tocco più grande della figura).
- **Prima tappa di costruzione (decisione dell'utente):** questi comandi si provano subito in **una
  singola azione** giocabile sul telefono, prima di costruire sfide, quartiere e allenamento.
  Criteri della tappa, verificati sull'iPhone:
  1. movimento (pollice sinistro) e swipe di tiro (pollice destro) funzionano **contemporaneamente**;
  2. il pulsante del dribbling **non genera mai tiri**;
  3. il compagno si raggiunge con il tocco anche mentre ci si muove;
  4. rilasciare il joystick **ferma soltanto** il personaggio, senza altri effetti.
- **Geometria (scelta mia):** la sim lavora su un **piano 2D** in coordinate campo, senza altezza
  della palla. Il campo è in verticale nello schermo, si attacca verso l'alto; si vede la metà
  campo offensiva. La vista di tre quarti è una proiezione semplice (compressione verticale e
  ordinamento per profondità); l'input converte i punti dello schermo in coordinate campo con la
  proiezione inversa, così la tolleranza della porta è misurata nel piano, non sullo schermo.
  Il portiere para se la traiettoria passa entro la sua portata (parametro), senza dado.
- **Chi c'è in campo (scelta mia):** nella sfida il difensore **è il rivale**; un compagno neutro
  per il passaggio e un portiere. La sfida nuova aggiunge **un secondo difensore** (l'amico del
  rivale o il giocatore scelto dall'osservatore) e il rivale lascia meno spazio: più difficile in
  modo visibile.
- **Scala delle abilità:** 0–100; il giocatore parte da 40 in tiro, dribbling, passaggio, controllo.
- **Statistiche come margine, non come dado** (valori iniziali in params):
  - *tiro:* la traiettoria parte dalla direzione e dall'intensità dello swipe, con uno scarto
    **deterministico** proporzionale a quanto lo swipe è stato irregolare; l'abilità **riduce lo
    scarto** (gesto più preciso). **Porta, pali e collisioni sono uguali per tutti:** una traiettoria
    che passa fuori resta fuori a qualunque abilità;
  - *controllo:* distanza a cui la palla resta dal piede in corsa; più bassa con abilità alta, quindi
    meno occasioni di anticipo per il difensore;
  - *dribbling:* ampiezza della finestra di tempo utile per lo scatto;
  - *passaggio:* toccando il compagno la direzione è già scelta; contano **la scelta del
    destinatario e il tempismo**. L'abilità modifica **velocità della palla e facilità di
    ricezione**; le intercettazioni restano possibili e sempre visibili (il difensore sulla linea si
    vede prima del tocco).
- **Esiti:** gol, parata, fuori, palla persa (contrasto, intercetto), tempo scaduto (limite di circa
  10–15 secondi per azione).
- **Feedback sull'errore, sempre:** al termine dell'azione una riga e un segno grafico sul campo
  ("Tiro largo di poco: hai calciato troppo a destra", "Dribbling in anticipo", "Passaggio sulla
  linea del difensore", "Hai tenuto palla troppo lontana"). La causa viene dal modulo sim, non
  inventata dalla grafica.

### 6.3 Sfida col rivale
- **Formato (scelta mia):** sfida di 5 azioni d'attacco. Il rivale ha un **bersaglio dichiarato**
  all'inizio ("Il rivale ha segnato 2 gol: fanne almeno 3"). Niente simulazione nascosta dei gol
  avversari, quindi niente dado: vinci o perdi solo per le tue azioni.
- **Taratura di partenza (scelta mia):** chi gioca per la prima volta vince la prima sfida circa
  una volta su due; la seconda, senza allenamento, circa una volta su tre; con allenamento circa
  una volta su due. **Obiettivi indicativi**: non sono verificati finché non si prova con persone vere.
- Transizione tra azioni: 1–2 secondi con risultato parziale e azione N di 5.
- Fine sfida: riepilogo con gol, errori principali per tipo e **il gesto che ti è costato di più**.

### 6.4 Proposta
- **Se vinci:** l'osservatore a bordo campo propone una sfida più dura ("Fammi vedere contro uno
  vero"). **Se perdi:** il rivale propone la rivincita, ma porta un compagno più forte. In entrambi
  i casi la sfida successiva è **più difficile in modo riconoscibile** (difensore più vicino, più
  rapido, concede meno spazio) e la proposta lo dice in una riga.
- Due strade, entrambe percorribili subito: **andare al centro di allenamento** (suggerito sul
  gesto che ti è costato di più) o **giocare subito** la sfida nuova.

### 6.5 Allenamento
- Esercizio sul gesto suggerito (o a scelta fra tiro e dribbling), contro un **difensore
  semplificato** che si comporta come in partita ma più lento e prevedibile.
- Tentativi ripetibili, feedback dopo ognuno con la stessa riga di causa della partita.
- **Riuscita di un tentativo (scelta mia):** tiro = gol contro un portiere semplificato; dribbling
  = superare il difensore e raggiungere la zona di tiro con la palla.
- **Completamento:** 3 riuscite su un massimo di 6 tentativi (scelta mia, in params). Premio:
  piccolo aumento dell'abilità corrispondente, mostrato come prima/dopo ("Dribbling 42 → 45: finestra
  utile un po' più ampia"). Si può uscire prima senza premio.

### 6.6 Fine del prototipo
- Dopo la seconda sfida: schermata di riepilogo con esito delle due sfide, allenamento fatto o no,
  abilità prima e dopo. Pulsante "Ricomincia".
- **Registro di prova:** ogni azione salva in memoria esito, causa, abilità e tempi; la schermata
  finale lo mostra in forma leggibile e copiabile, per confrontare le prove.

## 7. Grafica provvisoria

- Set di tessere **CC0** in visuale di tre quarti (candidato: "RPG Urban Pack" di Kenney; in
  alternativa altri set CC0 equivalenti). **Licenza da verificare** sul sito della fonte prima
  dell'uso e da registrare in `ASSETS.md`.
- Mappa del quartiere composta in Tiled (formato JSON letto da Phaser) oppure a codice, a scelta di
  chi costruisce.
- Il campo dell'azione può essere disegnato dal codice nello stesso stile se il set non ha tessere
  da calcio. Personaggi: quelli del set, ricolorati per distinguere te, rivale, compagno, portiere.
- Decisione dell'utente (2026-12-01): nell'azione i calciatori sono **pixel art generata dal codice**
  sulla tavola di riferimento (maglia blu, pantaloncini e calzettoni bianchi, capelli scuri), non
  tessere del set. Manichino 3D rasterizzato in celle 32x40 con piede fisso nell'ancora (16,37),
  palette indicizzata, una divisa per corpo (giocatore, compagno, portiere). Otto direzioni dal verso
  del corpo, mai sprite ruotati. Prime animazioni: attesa, corsa (corsetta e corsa, inclinazione
  dall'accelerazione, passo legato alla distanza percorsa) e frenata (intensità dalla velocità,
  slittamento laterale). L'animatore legge solo lo stato della simulazione: taratura, comandi e
  collisioni invariati. Tiro, passaggio e dribbling animati vengono dopo.

## 8. Criteri di riuscita

Il prototipo è pronto quando, sul telefono reale in verticale:
1. il giro da casa a fine seconda sfida si completa senza blocchi, sia vincendo sia perdendo;
2. ogni azione finita mostra una causa comprensibile;
3. i test del modulo sim passano: **stessa situazione e stessi comandi → stesso esito**; una
   traiettoria nello specchio, libera da ostacoli e fuori dalla portata del portiere, è **sempre
   gol** (un tiro eseguito bene può comunque essere parato o intercettato); abilità più alta →
   scarto del tiro misurabilmente più piccolo, a parità di gesto;
4. dopo l'allenamento, la differenza di abilità si vede nel registro di prova.

La valutazione vera la fa l'utente giocando: "mi viene voglia di fare la cosa successiva?" e
"capisco perché ho sbagliato e l'allenamento mi fa fare meglio?".

## 9. Lasciato a chi costruisce

Taratura dei numeri in params; forma esatta di etichette, frecce e accesso rapido; intelligenza dei
difensori oltre ai parametri citati; animazioni e piccoli effetti; disposizione della mappa;
Tiled o mappa a codice; struttura interna dei file nel rispetto della separazione sim/Phaser.

## 10. Ipotesi da provare (accettate dall'utente come tali)

- Geometria su piano 2D senza altezza della palla, campo verticale, proiezione inversa per l'input (§6.2).
- Il rivale è il difensore; la sfida nuova aggiunge un secondo difensore (§6.2).
- Abilità 0–100, partenza 40; taratura di partenza circa 1 vittoria su 2 (§6.2, §6.3).
- Riuscita in allenamento: gol per il tiro, superare il difensore per il dribbling (§6.5).
- Sfida con bersaglio dichiarato del rivale invece di gol avversari simulati (§6.3).
- Soglia di completamento dell'allenamento: 3 su 6 (§6.5).
- Tre luoghi funzionanti (casa, campetto, allenamento), il resto solo scenario (§6.1).
