# Prototipo città: trama unica con scene cult

Data: 2026-12-06. Pacchetto: `packages/proto-citta`. Ramo: `proto-citta`.
Origine: prova su iPhone del 2026-12-06, `reports/proto-citta/riscontri-2026-12-06.md` (punti 5 e 6).

## Perché

Alla prima prova su iPhone il tester ha detto che non c'è una storia dietro le partite e che le scene
cult del calcio italiano, richiamo principale del gioco (`.claude/memory/pop-culture-italiana.md`),
nel prototipo non esistono. Oggi fra una partita e l'altra non succede niente: la scala è una lista
di 19 tappe.

## Cosa si costruisce

Una trama unica che attraversa la scala, con quattro personaggi che tornano e otto scene animate in
pixel art. Ogni scena scatta dopo la prima vittoria in una tappa precisa, mette in scena un momento
(cinque su otto sono riscritture di momenti cult), chiede una scelta e ne conserva l'effetto fino al
finale.

### Obiettivi

- Otto scene che coprono tutti e cinque i livelli, senza livelli vuoti.
- Ogni scena finisce con una scelta fra tre risposte, ciascuna con un vantaggio e un costo.
- Le scelte spostano tre rapporti (Mister, Rivale, stampa), cambiano una battuta delle scene
  successive e decidono il profilo del finale.
- Scena animata, non scheda: personaggi che si muovono, oggetto della gag in azione, battute a tempo.

### Fuori da questo lavoro

- Compagno di squadra, estetica della città, peso di abilità e oggetti prima della massima serie
  (punti 2, 4 e 7 dei riscontri: lavori separati, dopo questo).
- Gli altri 39 momenti del catalogo, scene dentro la partita (es. il cucchiaio), suoni, album delle
  scene viste.
- `packages/app` non si modifica.

### Cosa lo farebbe fallire anche se funziona

- Una scena che mostra la gag e non chiede niente al giocatore.
- Una risposta sempre migliore delle altre, o la risposta "da meme" premiata in automatico.
- Nomi reali scritti esatti, volti o abiti riconoscibili di persone reali, frasi trascritte.
- Una scena che blocca la carriera: se qualcosa va storto si torna in città, la tappa resta vinta.
- La stessa scena che riparte rigiocando una tappa già vinta.

## Vincoli

- Nomi storpiati o inventati, battute riscritte, tono PEGI 12 (CLAUDE.md §2, catalogo
  `reports/Cultura pop calcio italiano.md`, ricetta alla sezione "Una scena tormentone funziona se
  lascia al giocatore una scelta con costo").
- Testi: titolo fino a 8 parole, testo fino a circa 200 caratteri per battuta, risposte fino a 7
  parole. Tutti in `src/text/it.ts`, nessuna parola visibile nel codice.
- `src/sim/**` resta puro e deterministico (regola ESLint già attiva): niente Phaser, DOM, caso o orologio.
- Nessun numero di gioco nel codice: gli effetti delle risposte stanno nella tabella dei contenuti.
- Il testo si legge nel DOM (`#ui`), fuori dalla griglia pixel, come il resto dell'interfaccia.
- Target 360–430 px di larghezza, una mano. Con movimento ridotto la scena mostra il fotogramma finale.
- Il rischio legale delle parodie resta annotato per il parere di M12; questo lavoro non lo risolve.

## Approcci considerati

- **A. Scena animata in pixel art, scelta.** Terza scena Phaser che riusa il codice delle tre scene
  di prova dell'app. Costo più alto; è l'unica che risponde a "tutto statico".
- **B. Scheda illustrata nel DOM.** Vignetta ferma, testo, pulsanti. Rapida, ma è un'altra scheda da
  leggere: proprio il difetto segnalato.
- **C. Personaggi nella città.** Si va a parlare con loro sulla mappa. Riempie la città, ma le scene
  si possono mancare e si perde la messa in scena di conferenza e salotto TV.

Scelta dell'utente: trama unica con personaggi che tornano e scene cult dentro, "procedi" sul come.
La scelta di A fra le tre è di sviluppo.

## Personaggi

Approvati dall'utente come ruoli. I nomi sono proposte di sviluppo, da confermare con i testi.

| Ruolo | Chi è | Nome proposto |
|---|---|---|
| Rivale | Il ragazzo del campetto della tappa `rival`; sale insieme al giocatore fino alla finale | Nico Ferrante |
| Mister | Allenatore vecchio stampo, parla per metafore | Aldo Bertazzi |
| Procuratore | Lo stesso che già parla in `agentLine`; spinge sempre verso l'ingaggio più alto | Gigi Salvemini (oggi è senza nome) |
| Salotto TV | Opinionista con il pendolino e conduttore | Tino Moscardi |

### Il Rivale e la classifica dei più forti

Il Rivale della trama è lo stesso `strong_6` della classifica ("Il rivale del campetto", oggi fermo
a fama 30): prende il nome proposto e la sua fama in classifica sale con il livello del giocatore,
con valori per livello nella tabella dei contenuti. Resta sempre sotto `strong_1`, così il traguardo
(`goalReached`) e le sonde di scala non cambiano; cambia solo l'ordine intermedio della scheda.
Scelta di sviluppo.

## Le otto scene

Una scena scatta quando `finishMatch` chiude con `advanced` vero la tappa indicata.

| # | Dopo la tappa | Livello | Luogo | Personaggi | Momento | Fonte nel catalogo |
|---|---|---|---|---|---|---|
| 1 | `rival` | Strada | campetto | Rivale | Il campetto cambia padrone; il Rivale promette rivincita | originale |
| 2 | `youth_trial` | Giovanili | spogliatoio | Mister | Il Mister suona la campanella per svegliarti | C07 |
| 3 | `youth_cup` | Giovanili | spogliatoio | Procuratore | Primo contratto: firma subito o aspetta | originale |
| 4 | `pro_2` | Provincia | sala stampa | Mister | Il Mister esplode in conferenza e fa il tuo nome | C01 |
| 5 | `top_1` | Massima serie | salotto TV | Rivale | Il Rivale in TV conta i tuoi titoli in massima serie: zero (le coppe minori già vinte non valgono, e lo dice) | C03 |
| 6 | `top_3` | Massima serie | salotto TV | Opinionista | Il pendolino decide se sei un campione | C32 |
| 7 | `continental` | Mondo | aeroporto | Procuratore | Folla in attesa agli arrivi: parti o resti | C47 |
| 8 | `world_cup` | Mondo | tunnel dello stadio | Rivale, Mister | Faccia a faccia prima della finale | originale |

Fondali già disegnati nell'app: spogliatoio, sala stampa, salotto TV. Da disegnare: campetto,
aeroporto, tunnel. Oggetti già disegnati: campanella, pendolino.

### Com'è fatta una scena

1. **Apertura.** Fondale, personaggi in scena, titolo da prima pagina.
2. **Battute.** Una o due, una alla volta; il tocco fa avanzare, niente attese obbligate. L'oggetto
   della gag si anima (la campanella suona, il pendolino oscilla).
3. **Scelta.** Tre risposte.
4. **Reazione.** Una battuta e un gesto del personaggio in base alla risposta, poi una riga che dice
   cosa è cambiato (es. "Mister ▲ · Stampa ▼ · +400 €").
5. **Uscita.** "Continua" porta in città.

Bozzetto a 390 px:

```
┌──────────────────────────────┐
│ IL MISTER SUONA LA SVEGLIA   │  titolo (DOM)
│ ┌──────────────────────────┐ │
│ │  spogliatoio pixel art   │ │  scena Phaser
│ │   Mister + campanella    │ │
│ └──────────────────────────┘ │
│ «La testa è ancora sul       │  battuta (DOM)
│  pullman?»                   │
│ [ Chiedere un ripasso      ] │
│ [ Far ridere lo spogliatoio] │  risposte (DOM)
│ [ Mettersi subito al lavoro] │
└──────────────────────────────┘
```

### Risposte ed effetti

- Ogni risposta ha una **voce** fra tre: `heart` (cuore, fedeltà), `rebel` (provocazione),
  `pro` (freddezza, mestiere). In ogni scena le tre risposte coprono le tre voci.
- Ogni risposta sposta uno o due rapporti di ±1 e dà un effetto concreto: soldi (in più o in meno)
  oppure un punto in più in un'abilità, entro il tetto già in vigore.
- **Le scene non toccano la fama** (scelta di sviluppo). La fama oggi viene solo dalle prime vittorie
  e `sanitize` la ricalcola dalla scala a ogni caricamento; il margine sul traguardo è di 675 punti
  e non si recupera rigiocando: una risposta che la toglie potrebbe rendere il finale irraggiungibile.
- Ogni risposta ha almeno un costo: un rapporto che scende oppure soldi in meno. I soldi non scendono
  sotto zero; le abilità non scendono mai.
- I valori vanno nella tabella dei contenuti e sono dimostrativi: si tarano dopo la prova, uno per volta.
  Ordine di grandezza degli effetti concreti: non oltre il premio della tappa appena vinta.

### Le scelte tornano

- Ogni scena dalla 2 in poi ha due versioni della prima battuta, scelte dal segno di un rapporto
  indicato nei contenuti (es. scena 4: Mister ≥ 0 "ti difende gridando", Mister < 0 "ti scarica").
- La scena 8 ha due versioni anche della battuta del Rivale.

## Il finale

Il finale attuale resta e scatta come oggi (`goalReached && !endingSeen`). Si aggiunge:

- **Profilo:** la voce scelta più volte fra le scene viste: Bandiera (`heart`), Ribelle (`rebel`),
  Professionista (`pro`). A parità vince la voce della scelta più recente. Senza scene viste
  (salvataggi vecchi a scala finita) il profilo non si mostra.
- **Tre righe,** una per rapporto, in versione positiva, neutra o negativa.

## Come si innesta nel codice

- **Stato.** `CareerState` guadagna `story`: rapporti (`coach`, `rival`, `press`, interi limitati),
  risposta data per ogni scena vista, scena in attesa. `SAVE_VERSION` passa a 2 con passo di
  migrazione e `sanitize` aggiornato; un salvataggio vecchio riparte con storia vuota e non recupera
  le scene delle tappe già vinte.
- **Regole (pure, `src/sim/career/`).** Tabella delle scene nei contenuti; `finishMatch` segna la
  scena in attesa quando la tappa avanza e la scena non è stata vista; una funzione applica la
  risposta (rapporti, effetto, scena vista, attesa azzerata); una funzione calcola il profilo.
  `MatchReport` espone la scena dovuta.
- **Passaggio.** Dal riepilogo della partita, "torna in città" apre la scena `story` se ce n'è una
  in attesa. Se l'app si chiude prima della risposta, la scena riparte alla riapertura, prima della città.
- **Vista.** Scena Phaser `story` aggiunta a `main.ts`. Il codice pixel dell'app (`pix.ts`,
  `pixel-art.ts`, `pixel-people.ts`, `director.ts`, fondali e oggetti di `pixel-press.ts`) si copia
  in `packages/proto-citta`, senza `stage-model.ts` che dipende dal motore. Copia e non importazione:
  il prototipo ha solo Phaser come dipendenza e resta autonomo; la duplicazione è accettata finché è
  un prototipo.
- **Interfaccia.** Titolo, battute, risposte e riga degli effetti nel DOM, con gli stili esistenti di
  `ui.css`. Il finale si estende in `refreshEnding`.

## Lasciato a chi costruisce

- Nomi di file, forma esatta dei tipi, dove mettere il codice copiato.
- Disegno dei tre fondali nuovi e dei busti dei personaggi, nello stile di quelli esistenti.
- Regia di ogni scena (tempi, gesti), entro 150–300 ms per le animazioni d'interfaccia.
- Stesura dei testi secondo la ricetta del catalogo. I testi delle otto scene vanno raccolti in
  `reports/proto-citta/` e letti dall'utente prima di considerarli definitivi.

## Verifica

- Test unitari: scena dovuta solo alla prima vittoria; risposta applicata una volta; profilo e
  parità; migrazione da versione 1; salvataggio con scena in attesa.
- Test dei contenuti: otto scene, tre risposte con tre voci diverse, almeno un costo per risposta,
  tutte le chiavi di testo presenti, lunghezze entro i limiti, tappe esistenti.
- Sonda di scala: il bot che percorre la scala incontra tutte e otto le scene, una volta sola.
- Browser a 390x844 e 360x640: una schermata per scena, nessun testo tagliato.
- Riuscita vera: nuova prova dell'utente su iPhone; riscontro riportato in `reports/proto-citta/`.
