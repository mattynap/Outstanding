# Outstanding · Come dirigere una scena che diventa giocabile

Ricerca tecnica, 11 dicembre 2026. La prova proposta è un pomeriggio al campetto su iPhone. La domanda è se riesci a capire cosa prova Dario, scegliere a chi passare e ritrovare una conseguenza il giorno dopo. Una sola sequenza permette di giudicare recitazione, calcio e continuità del quartiere.

## Da dove partiamo davvero

Nel codice Godot attuale ci sono **19 schede narrative** in `career/story_data.gd`. Il campetto esistente viene dopo la tappa `rival`: Dario lancia il pallone, ci sono battute, tre risposte ed effetti. Il nuovo incontro al cancello immaginato con Ciro sarebbe un **prologo sperimentale**. Va tenuto distinguibile dalla scena già scritta, così possiamo provare la nuova idea preservando la carriera esistente.

`scenes/story.gd` gestisce le fasi di lettura e scelta. La tabella `STAGING` dà una regia specifica al campetto muovendo l'inquadratura sull'illustrazione. `game.gd` salva già risposte, rapporti e scena pendente. `answer_scene()` applica l'esito, libera la scena pendente e salva. Il salvataggio contiene la scena pendente ma non il punto preciso di una battuta. Il calcio ha già simulazione, parametri di passaggio e preparazione del gesto in `sim/`. Il progetto usa 390 × 844 e il renderer Compatibility. È disponibile un cancello GLB originale. Restano da costruire il cast animato, la regia 3D e il collegamento al calcio.

## Il sistema minimo

| Responsabilità | Soluzione per la prova | Vincolo da verificare |
|---|---|---|
| Luogo e attori | Una scena 3D del campetto con strada, cancello, porta e posizioni di scena nominate. Una stessa istanza di Dario attraversa le tre inquadrature. | Il cancello ha dimensioni percorribili. I piedi e il pallone toccano lo stesso terreno. |
| Regia | Una scena Godot editabile con Camera3D, punti di ripresa e AnimationPlayer. La timeline muove camera, oggetti e suoni. L'avanzamento si ferma dove spetta al giocatore leggere o agire. | Una sola autorità riceve l'input per volta. Entrare e uscire dal dialogo con lo stesso tocco deve dare un solo comando. |
| Interpretazione | Scheda visiva del personaggio, modello GLB con scheletro, clip condivisibili per cammino e corsa. Gesti personali per i primi piani. AnimationTree combina locomozione e gesti. | Durante il dialogo Dario abbassa lo sguardo e stringe la chiave. Durante la corsa resta riconoscibile. Controllare scivolamento dei piedi e spalle durante un lancio. |
| Calcio | Il modello segue posizione e orientamento della simulazione. La coordinata di altezza del pallone si legge separatamente dal piano del campo. Sincronizzare il fotogramma del calcio con il rilascio simulato, partendo dal tempo di preparazione già previsto. | La qualità della clip e la frequenza dei fotogrammi non cambiano la destinazione del passaggio. Sbagliare un passaggio deve avere un esito giocabile. |
| Memoria | Ogni evento narrativo ha identità, condizione di ingresso, esito persistito e punto sicuro di ripresa. Per le scene esistenti riusare il percorso di scrittura di Game. Distinguere il destinatario voluto del passaggio da chi riceve davvero la palla. | Riapertura prima della scelta e subito dopo. Doppio tocco, sospensione iOS, salto delle battute e vecchio salvataggio. Una sola conseguenza per episodio. |
| Produzione | Per ogni scena l'autore prepara intento, disposizione degli attori, elenco delle riprese, interruzioni possibili e conseguenza. Rivedere un animatic, cioè un montaggio provvisorio con tempi e suono, prima di rifinire le mesh. | Il secondo incontro riusa attori, luogo e gesti. Cronometrare scrittura, regia, animazione e collaudo per stimare il lavoro sulle scene successive. |

Le tracce native di Godot consentono trasformazioni 3D, audio, sottoanimazioni e chiamate a metodi. Per le animazioni dei personaggi il retargeting con BoneMap permette di riusare clip fra scheletri compatibili. La postura del corpo e l'allineamento dei piedi vanno comunque controllati sul modello definitivo. [Tracce di animazione](https://docs.godotengine.org/en/stable/tutorials/animation/animation_track_types.html) · [AnimationTree](https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html) · [Retargeting degli scheletri](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/retargeting_3d_skeletons.html)

## Una scena che mette alla prova il sistema

| Momento | Regia, attori e suono | Controllo e prova |
|---|---|---|
| Arrivo | Campo largo dal vicolo. Il rimbalzo sul cemento precede la vista del campo. Dario è sul muretto e c'è un altro ragazzo al posto del protagonista. | Cammini fino al cancello. Anche a volume zero la composizione deve farti capire dove sta la partita. |
| Imbarazzo | Inquadratura a due prima del primo piano. Tu aspetti che Dario ti guardi. Lui tira il laccio di una scarpa già allacciata. Lasciare un respiro prima della battuta. | Il testo resta leggibile finché serve. Sul telefono controllare sottotitoli, occhi e mani nella stessa composizione. |
| Restituzione | Il pallone esce. Dario viene incontro e un altro ragazzo si propone oltre di lui. La camera sale mantenendo coerente la direzione verso la porta. | Torna il comando del passaggio. Mostrare destinatari e spazio libero prima di accettare il tiro del pollice. |
| Conseguenza | Dario reagisce a chi volevi servire. Un errore tecnico può generare una reazione propria. Il giorno dopo basta un gesto diverso al cancello. | Il ramo si ritrova dopo la riapertura. Il giocatore sa raccontare cosa è successo senza consultare un indicatore di amicizia. |

Prova di regia con persone: prima visione muta, poi con audio e sottotitoli. Chiedere «Che cosa voleva Dario?» e «Quando hai capito che toccava a te?». Annotare il momento indicato e le interpretazioni inattese. Ciro decide quale lettura rispecchia il personaggio. Per la lingua, far ascoltare una lettura a due voci a persone che conoscono il quartiere scelto.

## Strumenti da scegliere quando servono

- **Godot nativo per il campetto.** Tre punti di camera, una timeline e una scelta bastano per provare il metodo. Il forum Godot mostra il passaggio da sequenza lineare a interattiva tramite input e segnali. Il post riguarda Godot 4.2, quindi le API puntuali vanno confermate sulla versione installata. [Discussione tecnica](https://forum.godotengine.org/t/whats-the-best-way-to-make-cutscenes/78096)
- **Phantom Camera** diventa utile se seguire il portatore e due possibili ricevitori richiede inquadrature di gruppo, priorità e transizioni riutilizzabili. Confrontarlo con la camera nativa sullo stesso passaggio in verticale. [Documentazione del progetto](https://phantom-camera.dev/overview/what-is-this)
- **Dialogue Manager** offre scrittura a bivi ed esecuzione con stato affidato al gioco. Lo valuterei quando modificare dialoghi e condizioni in GDScript rallenta la produzione. Portare una sola conversazione di prova e confrontare scelte, traduzioni e ricarica. **Dialogic 2** è l'alternativa per chi preferisce un editor di eventi e timeline. La documentazione consultata lo indica in alpha. Per ora sceglierei il formato esistente. [Dialogue Manager](https://github.com/nathanhoad/godot_dialogue_manager) · [Dialogic 2](https://docs.dialogic.pro/)
- **Prestazioni iPhone.** Acquisire la stessa sequenza sulla build attuale e su quella 3D, sullo stesso telefono. Registrare modello, renderer, tempo mediano e 95° percentile per fotogramma, picco al cambio camera e comportamento dopo alcuni minuti. Obiettivo da concordare: 16,7 ms per 60 fps oppure 33,3 ms per 30 fps. Controllare in particolare la rete davanti al campo, i materiali trasparenti, le ombre e il numero di personaggi animati. Ridurre un costo per volta e ripetere la misura. [Ottimizzazione 3D di Godot](https://docs.godotengine.org/en/stable/tutorials/performance/optimizing_3d_performance.html)

## Skill per Claude e Codex

Ho consultato i file SKILL.md degli autori. L'efficacia in Outstanding resta da misurare sul primo episodio.

| Skill | Primo incarico | Limite pratico |
|---|---|---|
| [game-storyboard](https://github.com/SurachatMa/claude-skills/blob/main/game-storyboard/SKILL.md) | Preparare quattro riprese con scopo, gesto, asse degli sguardi e passaggio del controllo. | Produce un piano di regia. Il montaggio va visto a grandezza telefono. |
| [scenario-godot-animation](https://github.com/scenario-labs/skills/blob/main/skills/game-engines/godot/scenario-godot-animation/SKILL.md) | Importare la prima clip di Dario, verificare BoneMap, mescolare corsa e gesto, individuare lo slittamento del piede. | L'autore descrive prove su 4.7.2 con Forward+. Outstanding usa Compatibility e richiede il collaudo iOS. |
| [gd-narrative-design](https://github.com/minh190902/gd-skills/blob/main/skills/gd-narrative-design/SKILL.md) | Mappare passaggio, conseguenza e richiamo del giorno dopo. Cercare rami senza conseguenza. | Il controllo dei file .dialogue non copre automaticamente le nostre schede GDScript. |
| [godot-gamedev](https://github.com/setcodes/gamedev-skills/blob/main/skills/godot-gamedev/SKILL.md) | Collegare ingresso, camera e comandi, riprodurre la sospensione e verificare la versione locale. | Serve la build per confermare il risultato. |
| [blender-game-assets](https://github.com/setcodes/gamedev-skills/blob/main/skills/blender-game-assets/SKILL.md) | Ripulire una mesh originale, correggere pesi e preservare la sagoma nelle tre camere. | Il workflow interattivo dichiara Blender 5.1+ e Blender Lab MCP. Contiene preferenze FBX specifiche dell'autore. Per Outstanding il formato di consegna è GLB. |

Nel repository, `audio-design` e `game-feel` sono già presenti. Il primo compito audio è rendere riconoscibili rimbalzo su cemento, urto sul cancello e voce dalla strada. Il primo compito sul controllo è verificare il fotogramma in cui la palla parte rispetto al tocco. Partirei da storyboard e animazione come sole nuove skill candidate.

## Letture di produzione e loro applicazione

- **Embers Tactics, diario di sviluppo Godot.** L'autore mostra un editor che dispone personaggi, tempi, camera e dialoghi su mappe giocabili e permette di rivedere la sequenza. La lezione per Outstanding è dare a Ciro il modo di spostare un gesto o allungare una pausa e rivedere subito la scena. La timeline di Godot è il primo strumento con cui provare questa esigenza. [Devlog con dimostrazione](https://embers-tactics.com/devlog-4-cutscenes-interfaces-and-combat/)
- **John Ebenger, cinematic designer di Mass Effect: Andromeda.** Descrive come concorda con gli autori il costo delle scene, dispone gli attori, anima la camera e compone una performance da una libreria di movimenti. Per noi significa riservare un gesto originale a ogni scena importante e riutilizzare i gesti ordinari. [Intervista tecnica](https://primagames.com/eguides/mass-effect-andromeda-collectors-edition-eguide/developer-interviews-and-concept-art/john-ebenger-cinematic-designer)
- **Campo Santo, Firewatch.** Il talk tratta strumenti e logica dei dialoghi mentre il giocatore continua ad agire. Applicazione: decidere già in sceneggiatura quale battuta può interrompersi quando la palla torna in campo e quale informazione va recuperata dopo. [Intervento GDC degli sviluppatori](https://www.youtube.com/watch?v=wj-2vbiyHnI)
- **Community Godot, salto delle animazioni.** Una discussione segnala che andare all'ultimo fotogramma con seek può lasciare in attesa il codice che ascolta la fine naturale. L'ho riprovato sulla versione del progetto. [Discussione con esempio](https://forum.godotengine.org/t/confusion-about-animationplayer-methods-animation-process-mode/6542)

## Prova tecnica eseguita

Godot 4.7.2 locale, progetto temporaneo, esecuzione headless. Una Camera3D con campo visivo da 60° a 40° in un secondo ha raggiunto 50° dopo mezzo secondo. Con `seek(1.0, true)` ha raggiunto 40° e il conteggio dei segnali `animation_finished` è rimasto a zero. Ripartendo e avanzando oltre la fine il conteggio è salito a uno. Il processo è uscito con codice 0. La sandbox ha emesso avvisi su directory utente e certificati. La prova riguarda la timeline, non immagine, prestazioni o risposta tattile.

Conseguenza concreta: il pulsante «Salta» deve chiamare esplicitamente la stessa procedura di uscita usata alla fine naturale. Se una scelta è ancora aperta, il salto porta alla scelta. Se la decisione è salvata, ripristina la camera e i comandi senza ripetere gli effetti.

## Divisione del lavoro e prima consegna

**Ciro** definisce che cosa Dario vuole, sceglie i riferimenti del quartiere e valuta recitazione, dialoghi e controllo sull'iPhone. **Claude Code** prende in carico l'implementazione per blocchi: prima disposizione e tempi con figure provvisorie, poi collegamento al passaggio, poi rifinitura del cast. **Codex** può preparare i controlli ripetibili, verificare il diff in modo indipendente, riprodurre errori di continuità o salvataggio e confrontare le acquisizioni. Per la stessa scena lavora un solo implementatore alla volta.

Tre consegne, in ordine: (1) montaggio provvisorio verticale con una pausa modificabile nell'editor; (2) incontro giocabile con due destinatari, errore possibile e ricordo ricaricabile; (3) stessi personaggi e set rifiniti, registrazione sul dispositivo e seconda breve scena cronometrata. Si decide se estendere il sistema quando la scena regge sul telefono e si conosce il lavoro richiesto per produrne un'altra.
