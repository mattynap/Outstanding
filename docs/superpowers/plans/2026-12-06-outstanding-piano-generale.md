# Outstanding: piano generale della prima versione completa

Data: 2026-12-06. Ramo locale `proto-citta`, pacchetto `packages/proto-citta`. Niente push.

Questo piano è una **decisione operativa mia**, presa su mandato dell'utente del 2026-12-06
(«sviluppa in autonomia fino a una versione completa e giocabile»). Le decisioni dell'utente sono
marcate **[U]**; tutto il resto è scelta mia e si può cambiare.

## 1. Cosa deve permettere la prima versione completa

Iniziare una carriera, esplorare la città, giocare le sfide, allenarsi, crescere, comprare ed
equipaggiare oggetti, salvare, riprendere e arrivare al traguardo.

**Traguardo [U]:** diventare il calciatore più forte e più ricco del mondo.
**Come lo misuro (mio):** due classifiche con nomi inventati. «Più forte»: vinci il Pallone di
Platino, che arriva con la finale mondiale. «Più ricco»: il tuo patrimonio (soldi più valore di casa,
auto e oggetti) supera il primo della classifica dei ricchi. Con tutte e due parte il finale. La
carriera resta giocabile anche dopo.

## 2. Punti fermi

- **[U]** Telefono in verticale, offline, salvataggi locali. Città esplorabile col pollice: la città
  è il menu. Partite come azioni decisive giocate (movimento, dribbling, passaggio, uno-due, assist,
  tiro). Dita e abilità contano entrambe; esiti deterministici, nessun dado nascosto.
- **[U]** Carriera per sfide, tornei, provini e proposte, non per settimane. Sconfitte con
  conseguenze ma senza vicoli ciechi. Allenamenti giocabili. Soldi, scarpe, maglie, trofei, poi casa
  e auto, con una funzione concreta. Pixel art di tre quarti coerente col calciatore approvato.
  Nomi inventati o storpiati, niente azzardo, niente pay to win.
- **[U]** Simulazione pura separata da comandi e disegno.
- Riuso: l'azione di tappa 1–2a, la sfida a cinque scenari (2b), proposta e secondo difensore (2c).

## 3. Sistemi

| # | Sistema | Dove | Contenuto |
|---|---|---|---|
| 1 | Azione | `src/sim/` (esiste) | invariata; la difficoltà arriva da parametri per tappa |
| 2 | Partita | `src/sim/challenge.ts` | cinque azioni, bersaglio; generalizzata a una `MatchSpec` |
| 3 | Carriera | `src/sim/career/` | stato, scala delle tappe, proposte, premi, classifiche, finale |
| 4 | Allenamento | `src/sim/career/drills.ts` + scena azione | quattro esercizi, uno per abilità |
| 5 | Economia e collezione | `src/sim/career/items.ts` | scarpe, maglie, casa, auto, trofei |
| 6 | Città | `src/city/` (puro) + `src/scenes/CityScene.ts` | mappa, collisioni, luoghi, persone, meta |
| 7 | Interfaccia | `src/ui/` (DOM sopra il canvas) | dialoghi, negozio, casa, mappa, titolo, finale |
| 8 | Salvataggio | `src/sim/career/save.ts` + `src/platform/` | JSON versionato, migrazioni, autosalvataggio |
| 9 | Offline | `public/sw.js`, manifest | tutto in locale, nessuna richiesta di rete |

### 3.1 Carriera

Stato: abilità (tiro, dribbling, passaggio, controllo), soldi, fama, oggetti posseduti ed
equipaggiati, casa, auto, trofei, tappe vinte e perse, luoghi scoperti, registro.

Scala in cinque livelli, circa 17 partite da cinque azioni:

1. **Quartiere:** il rivale, la rivincita o l'osservatore (secondo difensore), torneo del campetto.
2. **Giovanili:** provino, due partite, torneo primavera.
3. **Provincia:** provino, tre partite, coppa.
4. **Massima serie:** tre partite, sfida scudetto.
5. **Mondo:** coppa continentale, mondiale, finale e Pallone di Platino.

Ogni tappa dichiara: avversario, scenari, numero di difensori, livello di difficoltà (velocità e
tempi dei difensori, portiere), bersaglio, premio, fama richiesta, testo se vinci e se perdi.

**Senza vicoli ciechi:** una tappa persa paga una quota del premio, cambia la proposta e resta
rigiocabile subito. Le tappe già vinte si rigiocano per una quota del premio e senza fama. Al campetto
c'è sempre una partitella che paga poco. L'allenamento non è mai obbligatorio.

**Fama:** arriva solo dalla prima vittoria di ogni tappa, quindi il primo posto fra i più forti
richiede la finale. **Patrimonio:** soldi più il prezzo di ciò che si possiede: comprare non allontana
dal traguardo.

### 3.2 Crescita

Abilità da 40 a 99. Ogni esercizio completato (3 riuscite su 6) alza la sua abilità fino al tetto
del livello di carriera; la casa alza il tetto, le scarpe danno un bonus sopra il tetto. Niente
energia né calendario: il limite è il tetto, che si sposta vincendo.

### 3.3 Oggetti e funzione

- **Scarpe:** bonus a un'abilità; si vedono ai piedi.
- **Maglie:** lo sponsor aggiunge una quota ai premi vinti; si vedono addosso in città.
- **Casa** (stanza, bilocale, attico, villa): tetto di allenamento più alto; cambia l'edificio.
- **Auto** (motorino, utilitaria, sportiva): ci si muove più in fretta in città; parcheggiata a casa.
- **Trofei:** si vincono, stanno in bacheca a casa, contano nella fama.

Tutto si compra con i soldi vinti giocando: nessun acquisto reale.

### 3.4 Città

Una sola mappa, attraversabile in 20–30 secondi, otto luoghi: casa, campetto, centro di allenamento,
negozio, agenzia del procuratore, stadio, immobiliare, concessionaria. Si aprono col progredire.
Joystick dinamico, collisioni, ordinamento per profondità, telecamera morbida. Persone e oggetti con
etichetta corta quando ci si avvicina; una riga in alto dice la prossima meta; accesso rapido ai
luoghi scoperti. Grafica disegnata dal codice nello stile del calciatore.

## 4. Blocchi

Ogni blocco finisce con: test, typecheck, lint, build, prova con script a 390×844, review
indipendente, commit locali, riga in `reports/proto-citta/avanzamento.md`.

| Blocco | Contenuto | Come si verifica |
|---|---|---|
| **B1 Nucleo carriera** | stato, tappe, premi, proposte, classifiche, oggetti, salvataggio serializzato; `MatchSpec` | test puri; un bot gioca la scala fino al finale senza blocchi, vincendo e perdendo |
| **B2 Città** | mappa, movimento, collisioni, luoghi, persone, meta; flusso città ↔ partita | test di collisioni e interazioni; percorso con script casa → campetto → sfida → proposta |
| **B3 Allenamento** | quattro esercizi sulla scena azione, crescita con tetto | test degli esercizi; script: esercizio completato, abilità prima e dopo |
| **B4 Economia e collezione** | negozio, casa, auto, equipaggiamento visibile, bacheca | test degli acquisti; script: compra, equipaggia, ricarica, lo ritrova |
| **B5 Scala completa e finale** | tutte le tappe, difficoltà per livello, classifiche, finale | sonde per livello e abilità; bot dall'inizio al finale; percorso completo con script |
| **B6 Salvataggi, titolo, offline** | titolo, continua, nuova carriera, migrazioni, service worker | test di andata e ritorno e migrazione; script: ricarica a metà carriera, rete spenta |
| **B7 Rifinitura** | leggibilità a dimensione reale, suoni essenziali se restano nei tempi, registrazioni | schermate e video dei percorsi, elenco dei limiti, handoff |

## 5. Cosa resta fuori dalla prima versione

Undici contro undici, partite intere, più città, multigiocatore, vita privata, social, editor dei
nomi, acquisti reali, pubblicità, app nativa firmata. L'app Angular esistente non si tocca.

## 6. Limiti dichiarati in partenza

- Nessuna prova sull'iPhone finché non la fa l'utente: tutte le verifiche sono test e script.
- Le sonde trovano difetti e confrontano alternative; non dicono se il gioco diverte.
- I valori di tappa 1 e 2a restano «mai provati sul telefono».
