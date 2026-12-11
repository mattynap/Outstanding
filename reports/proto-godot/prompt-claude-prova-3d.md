# Outstanding · Il posto sul muretto

Claude, realizza adesso in `packages/proto-godot` un prologo sperimentale giocabile su schermo verticale. Ti autorizzo a scrivere codice, creare i modelli provvisori originali, aprire la scena in Godot, provarla e correggerla in autonomia. Il risultato di questa sessione è una scena avviabile dal Mac e raggiungibile con i comandi touch nella build di prova per iPhone.

Segui le istruzioni locali. Leggi la mappa, l’handoff aggiornato e `reports/proto-godot/ricerca-regia-interattiva.md`. Guarda `assets/story/title.jpg` e `assets/story/campetto.jpg`. Controlla lo stato Git e i percorsi effettivi. La scena narrativa esistente `campetto` avviene dopo la tappa `rival`: conserva quel contenuto e rendi il nuovo prologo accessibile da una voce discreta della build di prova. Usa uno stato di prova separato dalla carriera di Ciro.

## Dirigi questa scena

1. **Arrivo.** Giochi un ragazzino di Napoli che raggiunge a piedi il cancello. Senti il pallone rimbalzare prima di vedere la partita. Dario ti aveva promesso un posto. Sul muretto c’è la sua borsa accanto alla tua, ma in campo al tuo posto sta già giocando un altro ragazzo. Disponi gli attori perché si capisca chi è rimasto fuori.
2. **L’attesa.** Dario si avvicina al cancello. Tu cerchi il suo sguardo. Lui lo abbassa e tira il laccio di una scarpa già allacciata. Lascia una pausa prima che parli. Scrivi al massimo due battute brevi e naturali, comprensibili anche senza audio. Fai vedere i due ragazzi insieme prima di avvicinare la camera a Dario.
3. **Il primo passaggio.** Il pallone esce e arriva ai tuoi piedi. Dario si propone vicino, un altro ragazzo scatta più lontano. La camera sale mantenendo la direzione verso la porta. Il pollice del giocatore decide a chi restituire palla. Metti entrambi i destinatari in campo e rendi percepibile chi stai servendo prima del rilascio. Riusa la simulazione e i comandi esistenti dove compatibili. Se supportano un solo compagno, circoscrivi al prologo l’adattamento minimo per due bersagli. Il passaggio deve viaggiare, arrivare o poter essere sbagliato.
4. **Il giorno dopo.** Torna allo stesso cancello per pochi secondi. Mostra una reazione diversa a seconda di chi volevi servire. Prevedi il caso in cui lo avevi visto ma hai sbagliato il passaggio. Salva intenzione ed esito al momento opportuno. Fammi poter rivedere la conseguenza dopo aver chiuso e riaperto la prova e ricominciare il prologo per confrontare i rami.

## Costruisci prima una versione che posso dirigere

Usa un unico set 3D con cancello, muro, facciata, porta e campo. Riusa il cancello originale in `assets/city/cancello_campetto.glb`. Il protagonista ha maglia rossa, Dario blu. Cura profilo, postura e mani anche con modelli provvisori. Recupera dal titolo il verde petrolio, il cemento caldo e la luce bassa. Metti il dettaglio dove serve a leggere un gesto o la traiettoria del pallone.

Usa Camera3D, punti di ripresa e una timeline modificabile nell’editor. Devo poter allungare la pausa di Dario e spostare la camera senza cambiare la logica della scelta. Usa lo stesso Dario durante cammino, dialogo e azione. Prepara prima una versione completa a figure semplici, poi rivedi la sequenza a grandezza telefono e rifinisci il momento che si capisce peggio.

Lavora per cicli brevi: scegli una difficoltà osservabile, implementa, esegui il percorso, guarda il risultato, correggi e ripeti. Usa le skill già disponibili quando utili. I riferimenti a skill esterne nella ricerca sono facoltativi. Eventuali acquisti e pubblicazione richiedono la mia conferma. Rispetta le modifiche locali e le regole del progetto su commit e push.

## Verifica e consegna

- Avvia la scena dall’ingresso previsto per Ciro. Prova Dario, l’altro ragazzo e un passaggio fallito. Controlla che il tocco che avanza il dialogo non faccia partire anche il pallone.
- Prova «Salta» durante la regia: porta al prossimo momento giocabile. Chiudi e riapri prima e dopo la scelta. Verifica una sola conseguenza e il ritorno dei comandi. Ricontrolla l’ingresso normale in carriera.
- Acquisisci dalla build tre schermate verticali (arrivo, gesto di Dario, scelta del passaggio) e una breve ripresa in movimento se disponibile. Per la pausa, lo sguardo e il cambio camera, indica cosa hai effettivamente visto. Distingui le prove Mac da quelle eseguite su iPhone.
- Consegnami il comando o la voce esatta per giocare, il punto dell’editor in cui posso cambiare la pausa, i risultati delle prove e il primo difetto che merita un mio giudizio. Se l’iPhone è indisponibile, completa e verifica comunque la prova sul Mac.
