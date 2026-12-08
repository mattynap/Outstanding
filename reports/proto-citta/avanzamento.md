# Outstanding: avanzamento verso la prima versione completa

Piano: `docs/superpowers/plans/2026-12-06-outstanding-piano-generale.md`. Ramo locale `proto-citta`,
nessun push. Nessuna prova sull'iPhone: tutto ciò che segue è test automatico o prova con script.

## B1 Nucleo della carriera (2026-12-06)

Fatto, solo logica pura in `packages/proto-citta/src/sim/career/`:

- 19 tappe in cinque livelli più la partitella, premi, fama, trofei.
- Abilità con tetto per livello e casa; esercizio da 3 riuscite su 6.
- 19 oggetti: scarpe, maglie, case, auto; acquisto ed equipaggiamento.
- Due classifiche e traguardo; salvataggio in JSON con versione e riparazione dei campi.
- `matchParams`: ogni tappa diventa una sfida a cinque azioni con la sua difficoltà.

Verificato con test automatici (38 nuovi, 412 in tutto): un giocatore finto arriva al traguardo
vincendo sempre, senza comprare, e perdendo due volte a ogni tappa; bloccato su una tappa continua
a guadagnare, allenarsi e comprare.

Scelte mie:

- Secondo difensore: regola A (marca il compagno). La regola B (copre la porta) diventa il terzo
  difensore dei livelli alti.
- Le maglie pagano una quota in più sui premi, non danno fama: così la fama dipende solo dalla scala.
- Il patrimonio conta anche ciò che si possiede.

Non verificato: se le difficoltà dei livelli sono giocabili. I valori sono prime proposte; le sonde
sono nel blocco B5.

## B2 Città (2026-12-06)

Fatto:

- `src/city/` (puro): mappa 44×60 m, otto luoghi, strade, alberi, collisioni con scivolamento sui
  muri, porta più vicina, prossima meta.
- `CityScene`: vista di tre quarti, joystick che nasce dove tocchi, telecamera morbida, segnale
  giallo sulla porta della meta e freccia al bordo, cartello «Chiuso» sui luoghi non ancora aperti.
- Interfaccia in `src/ui/` sopra il canvas: barra con meta, soldi e fama; «Entra» in basso; schede
  dei luoghi; mappa dei luoghi scoperti con «Vai». Pulsanti da 48 px, rispetto dei margini sicuri.
- La partita parte dalla scheda del campetto (o dello stadio) con la tappa scelta; a fine partita
  incassa una volta sola, salva, e offre «Torna in città» e «Rigioca».
- Salvataggio in `localStorage` a ogni cambiamento della carriera.

Verificato con test automatici: 426 in tutto, 13 nuovi sulla città (collisioni, porte, meta).
Tipi, lint, formato e build puliti.

Verificato con script nel browser (Chromium 390×844, schermate in `reports/proto-citta/b2/`):

| #   | Controllo                                          | Valore letto                                                          |
| --- | -------------------------------------------------- | --------------------------------------------------------------------- |
| 1   | Avvio da casa                                      | meta «Campetto · La sfida del rivale», € 20, «Entra: Casa»            |
| 2   | Joystick fino al campetto                          | 22 m in 4,3 s, «Entra: Campetto», campetto aggiunto alla mappa        |
| 3   | Spinta contro il recinto                           | si ferma a 0,46 m dal bordo                                           |
| 4   | Scheda del campetto                                | prossima tappa e partitella, pulsanti alti 48 px                      |
| 5   | Joystick a scheda aperta                           | giocatore fermo                                                       |
| 6   | Presentazione della tappa                          | titolo, «3 gol su 5 · 1 difensore · € 40», barra della città nascosta |
| 7   | Partita persa                                      | «Sconfitta», rimborso € 6, soldi da 20 a 26, scala ferma              |
| 8   | «Rigioca»                                          | stessa tappa, presentazione                                           |
| 9   | Partita vinta (tre gol forzati dallo script)       | € 40 e fama +5, scala a 1; un tocco fuori non incassa di nuovo        |
| 10  | «Torna in città»                                   | davanti al campetto, meta «L'osservatore», € 66                       |
| 11  | Schede casa, procuratore, negozio, centro sportivo | sezioni presenti, nessuno scorrimento orizzontale                     |
| 12  | Luogo chiuso                                       | «Immobiliare: apre in Giovanili», pulsante spento                     |
| 13  | Mappa e «Vai»                                      | cinque luoghi scoperti, arrivo davanti alla porta                     |
| 14  | Ricarica della pagina                              | carriera identica                                                     |

Errori in console: nessuno.

Corretto durante la prova: «Entra» copriva il giocatore in fondo alla mappa; ora sta in basso e sotto
la mappa c'è una fascia di prato.

Scelte mie:

- Interfaccia della città in HTML sopra il canvas, non disegnata in Phaser: testo nitido, elenchi
  che scorrono, lettori di schermo.
- La città si attraversa in circa 10 s, non 20–30 come nel piano: con otto luoghi il cammino più
  lungo sarebbe stato solo attesa.
- Lo spostamento rapido porta solo ai luoghi già visti da vicino.
- Persone in città rimandate al blocco B7.

Non verificato:

- I gol della riga 9 sono forzati: nessuna partita vinta giocando in questa prova.
- Joystick provato con il mouse dello script, non con un dito; nessuna prova sull'iPhone.
- Centro sportivo, negozio, immobiliare e concessionaria mostrano le schede ma allenamento e
  acquisti si completano nei blocchi B3 e B4 (l'acquisto dal negozio è già collegato, non provato).

Dopo la review indipendente (due rilievi, corretti):

- Il joystick restava attivo se il dito si alzava fuori dall'app: ora si azzera quando la pagina
  perde il fuoco o va in secondo piano. Non riprodotto con lo script, corretto sul codice.
- Un salvataggio con un luogo che non esiste più faceva fallire «Vai»: la mappa mostra solo i luoghi
  conosciuti dalla città.

## B3 Allenamento (2026-12-06)

Quattro esercizi al centro sportivo, giocati sulla scena dell'azione. Sei tentativi; con tre riusciti
l'abilità sale di 3, più 1 per ogni riuscito oltre il terzo, fino al tetto.

| Esercizio | Situazione                          | Riesce se                                    |
| --------- | ----------------------------------- | -------------------------------------------- |
| Tiro      | solo il portiere, tre posizioni     | gol del giocatore; il tiro da fermo è parato |
| Dribbling | un difensore davanti, tre posizioni | il difensore viene saltato                   |
| Passaggio | linea chiusa da un difensore        | il compagno riceve; passare subito fallisce  |
| Controllo | tre porte in ordine, 8 s o 6,7 s    | ultima porta toccata con la palla, nel tempo |

Test automatici: 453 verdi (27 nuovi fra esercizi e pannello), tsc, build, eslint, prettier puliti.
I test giocano ogni situazione con un copione che riesce e uno che fallisce.

Prova con script a 390×844 (`reports/proto-citta/b3/`), tocchi simulati:

| #   | Passo                                   | Esito                                           |
| --- | --------------------------------------- | ----------------------------------------------- |
| 1   | Scheda del centro sportivo              | quattro esercizi, pulsanti alti 48 px           |
| 2   | Presentazione e avvio di ogni esercizio | consiglio, bersaglio, livello; difensori giusti |
| 3   | Uscita a metà                           | abilità e conteggi invariati                    |
| 4   | Controllo, primo tentativo col joystick | tre porte toccate, «Riuscito»                   |
| 5   | Tre su sei                              | Controllo 40 → 43, un solo incasso              |
| 6   | Sei su sei, due volte                   | 43 → 49 → 55 (tetto)                            |
| 7   | Al tetto, poi uno su sei                | avviso prima di cominciare; nessuna crescita    |
| 8   | Ricarica della pagina                   | abilità identiche                               |

Errori in console: nessuno.

Scelte mie:

- Gli esercizi usano i parametri di base a ogni livello: il limite alla crescita è il tetto.
- Il controllo è un percorso a tempo senza difensori: arrivare a un punto era banale. Chi va dritto
  usa fra il 55% e l'80% del tempo concesso, a ogni livello di abilità.
- Nessun costo, energia o attesa: l'esercizio si ripete quanto si vuole.

Non verificato:

- Solo il primo tentativo del controllo è stato giocato dallo script col joystick; gli altri esiti
  della prova sono forzati. Tiro, dribbling e passaggio sono giocati solo dai copioni dei test.
- Nessuna prova sull'iPhone: la difficoltà reale degli esercizi col pollice non è nota.
- Da 40 al primo tetto bastano tre esercizi perfetti per abilità: il ritmo si tara in B5.

## B4 Oggetti visibili (2026-12-06)

Acquisto ed equipaggiamento esistevano già (B1, B2). Questo blocco li rende visibili.

- Scarpe: colore sul giocatore, in città e in campo. Maglia dello sponsor: solo in città.
- Casa: quattro aspetti (altezza, colori, piani). Auto: motorino, utilitaria, sportiva, accanto a casa.
- Schede: campione di colore sugli oggetti, bacheca con i sette trofei, «Le tue cose».

Decisioni mie (non dell'utente): la maglia comprata non si porta in campo, per non confondere il
giocatore con compagno e avversari; l'auto è solo disegnata e non fa da ostacolo.

Verifiche

- Test automatici: 460 verdi (7 nuovi sugli aspetti), tsc, build, eslint, prettier puliti.
- Prova via script (390x844, tocco): negozio senza soldi (pulsanti spenti, 48 px), acquisto di due
  scarpe e una maglia, cambio dalle «tue cose», quattro case e tre auto, ricarica con gli stessi
  oggetti in uso, scarpe in campo. Nessun errore in console. Schermate in `b4/`.
- Soldi e livello sono stati forzati dallo script per arrivare a case e auto: il percorso per
  guadagnarli si prova in B5.
- Prova fisica sull'iPhone: non fatta.

Limiti: le scarpe sono pochi pixel, il colore si nota poco da fermo; nessuna vista dell'interno
della casa.

Review indipendente (Codex, analisi statica, senza eseguire test né browser): un rilievo, due
asserzioni condizionate in `look.test.ts` che potevano passare a vuoto. Corretto: ora sono
incondizionate. Nessun altro rilievo.

## B5 Scala completa e finale (2026-12-06)

- Finale: scheda a tutto schermo «In cima al mondo» con partite, vittorie, gol, assist,
  allenamenti, trofei, fama e patrimonio. Si chiude con «Continua a giocare» e non torna più
  (`endingSeen` nel salvataggio). Se si ricarica prima di chiuderla, torna.
- Difetto trovato dalla prova e corretto: vinta la finale, la meta diceva solo «diventa il più
  ricco». Ora dice «Stadio · € X al più ricco» e il procuratore dà la stessa cifra
  (`missingToRichest`).
- Nessun numero di premi, fama o difficoltà è stato cambiato.

Che cosa dicono le sonde (bot che estrae piani a caso: corsa, tiro, dribbling, passaggio)

| Da tappa          | Livello | Difensori | Piani che segnano a 40 | Al tetto del livello |
| ----------------- | ------- | --------- | ---------------------- | -------------------- |
| partitella        | 0       | 1         | 38%                    | 39%                  |
| osservatore       | 0       | 2         | 19%                    | 20%                  |
| provino giovanili | 1       | 2         | 19%                    | 20%                  |
| provino provincia | 2       | 2         | 18%                    | 19%                  |
| provincia, terza  | 2       | 3         | 10%                    | 10%                  |
| massima serie     | 3       | 3         | 9%                     | 13%                  |
| mondo             | 4       | 3         | 8%                     | 13%                  |

- Nessuna azione è senza strada: la più stretta ha 2 piani su 100.
- La strada si stringe con i difensori più che con il livello.
- L'allenamento allarga la strada solo dalla massima serie in su. Sotto, le abilità pesano poco:
  è un limite, non l'ho corretto perché servirebbe ritarare la simulazione senza una prova umana.
- Una carriera decisa dalle azioni simulate (per ogni azione il bot cerca fra 200 piani) arriva al
  traguardo senza perdere tappe, sia allenandosi e comprando, sia senza fare né l'uno né l'altro.
- Economia: i premi della scala danno € 1.743.820, il più ricco ne ha 2.000.000. Dopo la finale
  serve una rigiocata della finale (€ 320.000). Scelta mia: lasciarlo così, è un ultimo passo breve.

Verifiche

- Test automatici: 467 verdi (7 nuovi), tsc, build, eslint, prettier puliti.
- Prova via script (390x844, tocco): una sconfitta iniziale (rimborso, tappa ancora lì), 19 tappe
  vinte dal campetto allo stadio, finale persa con 3 gol su 4 e poi vinta, una rigiocata, schermata
  di finale (pulsante 52 px, nessuno scorrimento laterale), giocatore fermo sotto il finale,
  ricarica prima e dopo la chiusura, classifiche dal procuratore, un'altra partita dopo il finale.
  Nessun errore in console. Schermate in `b5/`.
- In quella prova i gol sono forzati dallo script: dimostra il percorso e l'interfaccia, non che
  una persona riesca a vincere. Che le azioni siano vincibili lo dicono solo le sonde, e un bot
  che prova 200 piani non è un pollice.
- Prova fisica sull'iPhone: non fatta.

Limiti: difficoltà reale e durata della carriera mai misurate su una persona; con soli gol propri
la carriera dura 22 partite, senza bisogno di allenarsi né di comprare.

Review indipendente (Codex, analisi statica; non ha potuto eseguire i test): due rilievi sul
finale. Da tastiera si poteva raggiungere «Mappa» sotto il finale e aprire una seconda scheda; alla
chiusura il focus restava su un pulsante nascosto. Corretti: la barra è inerte finché il finale è
aperto, `show` non apre nulla sotto il finale, alla chiusura il focus va su «Mappa». Riprovato nel
browser via script.

## B6 Titolo, salvataggi e gioco senza rete (2026-12-06)

Fatto:

- `src/ui/title.ts`: titolo in DOM sopra la città. Tre stati: primo avvio, carriera da continuare,
  conferma della cancellazione. Sotto il titolo la città è inerte e non riceve tocchi.
- `session.started` e `session.canSave`; `restart()` non salva finché la carriera nuova non fa il
  primo passo. `storage.canStore()` prova a scrivere; `navigator.storage.persist()` chiesto
  all'avvio (facoltativo).
- `save.ts`: `migrate(raw, target, steps)` pura. Oggi non c'è nessun passo vero (formato 1).
- `vite.config.ts`: plugin che emette `sw.js` con l'elenco dei file della build; cache con nome
  legato al contenuto, pulizia delle cache vecchie, prima la cache e poi la rete.
- `public/`: manifest, icona SVG e tre PNG resi dalla stessa SVG.

Decisioni mie (non dell'utente):

- Un solo slot di salvataggio. Più slot sono rimandati: nessuna richiesta, più interfaccia.
- Il salvataggio resta in `localStorage`, senza Capacitor: il prototipo gira nel browser.
- «Nuova carriera» cancella solo dopo una conferma nella pagina, senza finestre del browser.
- Service worker scritto a mano (40 righe) invece di una dipendenza: un solo bundle, niente
  aggiornamenti parziali da gestire.

Prove via script (Playwright, 390x844, tocco):

| Prova                                                                                       | Esito                         |
| ------------------------------------------------------------------------------------------- | ----------------------------- |
| Primo avvio: solo «Inizia la carriera», città ferma sotto il titolo                         | ok                            |
| Ricarica a metà carriera: riepilogo giusto, «Continua» riprende la stessa carriera          | ok                            |
| «Menu principale» dalla casa, «Annulla» non tocca nulla                                     | ok                            |
| «Cancella e ricomincia»: carriera da zero, giocatore a casa                                 | ok                            |
| Salvataggio rotto o di versione futura: si parte da capo senza errori                       | ok                            |
| Carriera finita ricaricata: prima il titolo, poi il finale                                  | ok                            |
| Archivio bloccato: avviso nel titolo e in città, il gioco continua                          | ok                            |
| Build con rete spenta: ricarica, partita al campetto, seconda ricarica con carriera salvata | ok, nessuna richiesta fallita |

Difetti trovati dalle prove e corretti:

- Senza rete script e stile non uscivano dalla cache: il server risponde con `Vary: Origin` e la
  ricerca in cache falliva. Ora la ricerca ignora `Vary`.
- La barra della città copriva il nome del gioco nel titolo. Titolo portato sopra.

Limiti:

- Il service worker è provato su Chromium con `vite preview`, non su Safari di iPhone, dove le
  regole di cache e di spazio sono diverse (Safari può svuotare l'archivio dei siti non usati da
  settimane se il gioco non è aggiunto alla schermata Home).
- Appena la città si apre il gioco salva (scoperta della casa): dopo il primo avvio il titolo
  mostra sempre «Continua», anche a carriera intatta.
- Prova fisica sull'iPhone: non fatta.

Review indipendente (Codex, analisi statica): un rilievo. Due copie del gioco sullo stesso dominio
si sarebbero cancellate la cache a vicenda. Corretto: il nome della cache contiene lo scope del
service worker e la ricerca avviene solo nella cache corrente. Riprovato senza rete via script.

## B7 Rifinitura e stato della versione (2026-12-06)

Fatto:

- Difetto trovato dal controllo a 360 px: nelle schede con prezzi a sei cifre il pulsante
  «Compra» lasciava al testo una colonna di poche lettere («Villa sul mare» una parola per riga).
  Ora, se al testo restano meno di 150 px, il pulsante va a capo e prende tutta la riga.
- Etichette delle tappe da 12 a 13 px.
- Controllo via script (`b7/*-360.png`): otto luoghi, mappa e barra a 360x740 e 430x932, con una
  carriera a metà e soldi a sei cifre. Nessun pulsante sotto 44 px, nessun testo sotto 13 px,
  nessuno sbordo.
- Scala completa ripercorsa nel browser dopo B6 e B7 (titolo compreso): 19 tappe, finale persa e
  vinta, finale mostrato una volta, ricariche, nessun errore in console.

### Che cosa fa la prima versione completa

| Richiesta                                       | Stato             | Come è stato verificato                    |
| ----------------------------------------------- | ----------------- | ------------------------------------------ |
| Iniziare una carriera                           | fatto             | script browser (B6)                        |
| Esplorare la città, la città è il menu          | fatto             | script browser (B2)                        |
| Giocare le azioni decisive                      | fatto             | test e script browser (tappe 1–2c, B2, B5) |
| Allenarsi giocando                              | fatto             | test e script browser (B3)                 |
| Progredire fino al traguardo                    | fatto             | sonde automatiche e script browser (B5)    |
| Comprare ed equipaggiare oggetti con un effetto | fatto             | test e script browser (B1, B4)             |
| Salvare e riprendere                            | fatto             | test e script browser (B6)                 |
| Giocare senza rete                              | fatto su Chromium | script browser sulla build (B6)            |
| Prova fisica sull'iPhone                        | non fatta         | —                                          |

### Limiti noti, in ordine di peso

1. Nessuna persona ha giocato questa versione. Difficoltà, durata e divertimento non sono
   misurati: le sonde dicono solo che ogni tappa è vincibile e che l'interfaccia risponde.
2. Nelle prove nel browser i gol sono forzati dallo script: provano il percorso, non la mano.
3. La carriera si chiude senza allenarsi né comprare (22 partite con soli gol propri). Abilità e
   oggetti pesano davvero solo dalla massima serie in su. Non ritarato senza una prova umana.
4. I premi della scala non bastano per essere il più ricco: serve almeno una rigiocata della
   finale. Scelta mia, da rivedere con la prova.
5. Offline provato solo su Chromium con `vite preview`. Safari su iPhone non provato.
6. Un solo slot di salvataggio, in `localStorage`.
7. Nessun suono.
8. Il prototipo è un pacchetto a sé (`packages/proto-citta`): non usa il motore né i contenuti
   di `packages/engine` e non è dentro l'app Ionic.

### Fuori perimetro, già presenti prima

- Sette test rossi del monorepo causati da `packages/config/data/progression.json`, modificato da
  altri e non toccato.
- Contrasto del difensore ignorabile stando fermi in area (aperto dalla tappa 1).

## B8 Trama a scene (2026-12-08)

Fatto, in `packages/proto-citta`:

- Otto scene della trama (campetto, campanella, primo contratto, sala stampa, zero titoli,
  pendolino, aeroporto, tunnel), ognuna dopo una tappa chiave. Altre scene sono in preparazione.
- Ogni scena ha due battute, tre risposte (cuore, ribelle, professionista) e fino a due effetti:
  rapporti con Mister, rivale (Dario Ferrante) e stampa, soldi, un punto di abilità. Le scene non
  toccano la fama; i soldi non scendono sotto zero; le abilità non scendono mai.
- Scena animata con fondali, oggetti e personaggi in pixel art, gag e reazioni; il finale racconta
  chi si è diventati in base alle risposte.
- Salvataggio al formato 2 con lo stato della trama (`story`: rapporti, risposte, scena in attesa).
- Sonda della scala: rispondendo a ogni scena (risposte 0, 1, 2 a rotazione) la carriera arriva al
  traguardo, le otto scene diventano dovute una volta sola, nell'ordine di `SCENES`, con e senza
  allenamento e acquisti.

Verificato: test del pacchetto (522 verdi), tipi, lint e build; prove nel browser a 390x844 e
360x640 in `reports/proto-citta/b8/`.

Valori dimostrativi, da tarare dopo la prova: quote di premio e abilità delle risposte, limite dei
rapporti, soglie dei toni.

### Limiti noti del blocco

1. Le carriere salvate prima partono con trama vuota: per vedere le scene serve una carriera nuova.
2. A 390x844 restano circa 100 px scuri sopra e sotto la stanza.
3. Con movimento ridotto le scritte animate non compaiono.
4. I testi delle scene sono in `reports/proto-citta/testi-scene.md`, in attesa di lettura e
   conferma del tester. Il nome «Tino Moscardi» è da confermare.
5. Le revisioni del blocco sono state fatte senza Codex per credito esaurito il 2026-12-06 (tranne
   una delega dell'8 dicembre).
6. Prova su iPhone non ancora fatta.

## B9 Scene nuove (2026-12-08)

Fatto, in `packages/proto-citta`:

- Undici scene nuove (consegna, selfie, calzettoni, cartello, collegamento, scontrino, lavagna,
  pasta, replay, dedica, podio): ora le scene sono diciannove, una per tappa. Ognuna ha il suo
  fondale, i suoi personaggi, gli oggetti giusti, un gesto d'ingresso e una reazione diversa per
  ognuna delle tre risposte.
- Regie in `src/scenes/staging/`, un file per scena, strumenti comuni in `kit.ts`.
- Oggetti nuovi: telefono grande con lo schermo acceso, coni, sedia, bicchiere, giornale, piatto
  vuoto, freccia. Ritocchi ai fondali di campetto, spogliatoio e salotto TV.
- Flusso: con una scena in sospeso non si gioca un'altra partita, e una partita non sostituisce mai
  la scena in attesa. La scheda del finale compare solo a scala finita e senza scene in sospeso,
  cioè dopo la scena del podio.
- Impaginazione: la stanza sta subito sotto il titolo, la scheda subito sotto la stanza, e la
  stanza non si sposta fra i passi.
- Nome del profilo nel finale con una classe sua; quattro testi ritoccati (`testi-scene.md`
  aggiornato).

Verificato: test del pacchetto (569 verdi), tipi, lint e build; carriera intera nel browser con le
19 scene, doppio tocco, ricarica a metà scena e movimento ridotto in `reports/proto-citta/b9/`.

### Limiti noti del blocco

1. Con movimento ridotto i coriandoli del podio e le alternanze (cartello, piatto) non compaiono:
   si vede il fotogramma finale.
2. A 390 px si vede solo la parte centrale della stanza (x 15–144): le regie tengono i personaggi
   dentro quella fascia.
3. I testi delle undici scene nuove aspettano la lettura del tester.
4. Prova su iPhone non ancora fatta.
