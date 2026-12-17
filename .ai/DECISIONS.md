# Decisioni tecniche

<!-- Solo in coda. Formato:
## YYYY-MM-DD — titolo
- Decisione:
- Perché:
- Alternative scartate:
Decisioni con il cliente o commerciali: proporle per il registro di base-aziendale. -->

## 2026-11-17 — Tempo reale come dato dei comandi
- Decisione: tutto ciò che viene dal mondo reale (qualità del minigioco, ore di assenza, video visto) entra nel motore come dato dei comandi (`decide` → `{ optionIndex, quality }`, `collectIdle(hours)`, `grantReward(kind)`).
- Perché: il motore resta puro e deterministico (CLAUDE.md §5).
- Alternative scartate: leggere l'orologio o lo stato pubblicitario dentro il motore.

## 2026-11-17 — Phaser 4 come renderer mobile
- Decisione: Phaser 4.2.1 differito in Angular/Capacitor; il motore TypeScript resta autorevole.
- Perché: scene e input sul dispositivo senza duplicare carriera o salvataggi. Prove in `reports/prove-motore-mobile/README.md`.
- Alternative scartate: migrazione Godot/Unity e renderer manuale, per costo di riscrittura e manutenzione.

## 2026-11-17 — Interfaccia ibrida giornale + pixel
- Decisione: carta e titoli da giornale per notizie e pagelle, strato pixel (Jersey 15 da 20 px in su, cornici box-shadow) per numeri, icone e stemmi. Modalità partita predefinita salvata in Preferences; la simulazione automatica parte solo nel passo partita.
- Perché: scelta dell'utente ("ibrido spinto, mantieni lo stile di giornale"); dettagli in `docs/design-system.md` e `.claude/memory/ui-ibrido.md`.
- Alternative scartate: pixel su tutta l'interfaccia (testi lunghi illeggibili), solo giornale (poco carattere da gioco).

## 2026-11-18 — Nucleo prima delle meccaniche nuove (approccio B)
- Decisione: prima si rifanno partita (regista di tensione, cronaca con pressione, catene, gesti al posto della barra) e stagione (capitoli, 2–3 partite giocate a capitolo, resto in riepilogo); poi settimana, collegamenti fra sistemi e solo dopo M19–M23.
- Perché: l'utente trova il gioco piatto e poco chiaro; aggiungere sistemi sopra un nucleo opaco peggiora. Dettagli in `docs/superpowers/specs/2026-11-18-regista-partita-stagione-design.md`.
- Alternative scartate: seguire M18–M23 così com'è; un unico ridisegno totale del motore.

## 2026-11-18 — Regista: meccaniche aggiunte e formato dei salvataggi
- Decisione: preavviso solo sulle radici, respiro dopo gol e catene, "chiudi" sicuro nelle catene, momenti per funzione (mai lo stesso tipo due volte di fila), passo decisivo in pagella, momenti da leggenda solo come archetipi, prima pagina e obiettivo di capitolo. Gesto ±0,10 con tetto 0,15. Nessun aggiustamento nascosto degli esiti. Un formato di salvataggio per parte: v2 Parte A, v3 Parte B. `rival` riservato al rivale di carriera, in partita `keyOpponent`.
- Perché: ricerca in `reports/Meccaniche regista partita e stagione.md` e scelte dell'utente; review Codex sul piano.
- Alternative scartate: richiami in cronaca (P6), gesto a ±15, leggende con riferimenti reali, una versione di salvataggio per task.

## 2026-11-19 — Partita rapida e ciclo a capitoli
- Decisione: la rapida ha lo stesso budget del regista di full e sim (5–7 momenti), ne mostra 1–2 e risolve gli altri col decisore automatico; leggende solo sui passi visibili; almeno un passo visibile garantito. 4 partite scelte per capitolo (`chapterMatches.max`). `fastForward` resta un ciclo suo ma gestisce i confini di capitolo con gli stessi helper di `advanceToStop`.
- Perché: con budget 1–2 giocare una partita rendeva meno che simularla (41,5 gol contro 58,9); pareri concordi di architetto e Codex forte. Durata nel bersaglio senza toccare `secondsPer`.
- Alternative scartate: più xG in config (gonfia la squadra, non il giocatore); nuova baseline accettando il calo; `fastForward` come wrapper (sposterebbe criterio e baseline).

## 2026-11-20 — Skill di sviluppo giochi e suoni
- Decisione: 10 skill esterne in `.claude/skills/` (Game Studio: phaser-2d-game, game-ui-frontend, game-playtest; awesome-gamedev: phaser-core, game-feel, rpg, roguelike, game-ui-ux, audio-design, game-docs), testo originale invariato più una sezione di progetto che prevale; versionate con LICENSE e NOTICE. Suoni con `zzfx` generati dal codice; audio di Phaser spento.
- Perché: coprono scene, UI, QA e bilanciamento senza cambiare stack; zzfx mantiene "nessun asset esterno". Screening e review con Codex.
- Alternative scartate: `phaser.io/llms.txt` (indice commerciale di Phaser AE; fanno fede i tipi locali), `web-game-foundations`, save-systems, dialogue-systems, visual-novel (esempi Godot/Unity su sistemi già presenti), file audio esterni.

## 2026-11-20 — Home in tre strati e Bacheca
- Decisione: home con stato e avvisi compatti, prossima partita, scheda capitolo e una sola CTA fissa; prima pagina come foglio chiuso con `frontSeen` (solo in memoria); premi degli obiettivi automatici e visibili prima; storico in `GameState.goalRecords` facoltativo, senza cambiare `saveVersion`; Carriera rinominata Bacheca.
- Perché: l'utente trovava la home confusionaria e voleva una sezione premi; opzione A scelta dall'utente. Campo facoltativo come i precedenti `finance?` ed `edits?`.
- Alternative scartate: pulsante "ritira" per i premi; schermata premi separata; prima pagina sempre in cima alla home.

## 2026-11-20 — Settimana a due binari
- Decisione: il piano del capitolo diventa `{ load, focus?, life? }`: carico Scarico/Equilibrio/Spinta con tetto di freschezza 100/90/70 e una sola azione fuori dal campo come modificatore dichiarato (Famiglia protegge il morale e l'affinità, Svago accelera la risalita del morale, Sponsor soldi, Serata popolarità con costi scritti). Freschezza unica (campo `energy`) al posto di energia e `injuryRisk`, lineare, anche nella convocazione. Crescita senza arrotondamenti, focus a punti invariati, declino pesato sulle settimane di carico, disciplina che torna alla base. Anteprima dal motore con le stesse funzioni dell'esito. Salvataggi v4.
- Perché: sonda e audit hanno mostrato una scelta dominante (intenso + riposo, 9% leggende), riposo come tassa, svago e sponsor trappola sulla disciplina, crescita persa per arrotondamento, felicità senza effetti, serate filtrate. Scelta dell'utente (approccio B); tetto e convocazione decisi dall'utente dopo i pareri di architetto e Codex forte.
- Alternative scartate: ritocco delle 9 azioni (resta una tabella di decimali); calendario a gettoni settimanale (sfora 20–30 minuti a stagione); Spinta senza tetto da tarare solo col simulatore.

## 2026-12-01 — Calciatore pixel art procedurale nel prototipo città
- Decisione: sprite generati dal codice da un manichino 3D a capsule proiettato su celle 32x40, 8 direzioni, atlante unico; pose legate alla simulazione (corsa con fase dal passo reale, frenata dalla decelerazione). Arti lontani dalla camera sempre in ombra; nella frenata testa controruotata sul collo. Tempi di gioco nuovi (preparazione e recupero del tiro) solo nella simulazione, l'animazione li segue.
- Perché: niente asset esterni, determinismo, leggibilità di corsa laterale e frenata da dietro alla dimensione reale.
- Alternative scartate: sprite disegnati a mano; tempi di animazione decisi dalla scena invece che dalla sim.

## 2026-12-01 — Gesto del calcio nella simulazione (tiro e passaggio)
- Decisione: tiro e passaggio sono uno stato della sim (`player.kick`, preparazione poi recupero) con tempi in `params`; la preparazione si accorcia con l'abilità, il recupero è fisso. Durante il gesto il joystick è ignorato, il corpo frena e si gira verso la direzione dello swipe o verso il compagno; la palla parte dal piede nel tick di rilascio. Passaggio: destinazione e linea libera o chiusa fissate al tocco; difensori, ricezione e uscita dal campo concorrono per ordine lungo il segmento; il compagno fissa la destinazione del ritorno quando calcia e la palla si riceve ovunque lungo il percorso.
- Perché: i tempi cambiano il gameplay e devono essere deterministici e testabili; l'animazione li segue. Tempi tenuti dall'utente come prima taratura, da rivalutare col difensore.
- Alternative scartate: tempi decisi dall'animazione; palla che parte al tocco; ritorno del compagno che insegue il giocatore.

## 2026-12-01 — Difensore, contrasto e dribbling nel prototipo città
- Decisione: contrasto a distanza con protezione del corpo: palla persa se il difensore resta entro `tackleRange` dalla palla per `tackleDelayTicks` di fila dal lato scoperto; il corpo del giocatore è un ostacolo e il difensore gli gira attorno senza superare la sua velocità; l'angolo coperto cresce col controllo. Dribbling a finestra di distanza misurata dalla palla (presto, saltato, tardi), con scatto a direzione bloccata e cooldown. Lo stordimento scala a fine passo: chi è saltato non si muove e non intercetta per tutti i tick previsti. Un tiro o un passaggio interrompe lo scatto: il corpo frena, lo stordimento continua.
- Perché: scelte dell'utente fra due opzioni per contrasto e dribbling; frenata e stordimento confermati dall'utente. Due correzioni dalla review Codex (velocità attorno al corpo, ultimo tick di stordimento).
- Alternative scartate: contrasto a sola distanza senza protezione; finestra del dribbling a tempo invece che a distanza.

## 2026-12-02 — Uno-due col compagno nel prototipo città
- Decisione: il compagno ridà palla sul punto d'incontro con la corsa del giocatore, fissato al calcio e tenuto dentro il campo. Un passaggio mancato (del giocatore o del compagno) non chiude l'azione: oltre la destinazione la palla frena (`looseDecel`) e resta contendibile con lo stesso raggio di ricezione. Il compagno aspetta almeno `mateHoldTicks` e calcia al primo tick con la linea libera in quel momento, senza scadenza che lo obblighi. Mentre tiene palla può essere contrastato con le regole del giocatore, senza protezione del corpo; causa `mate_tackled`. La palla tenuta dal compagno si posiziona prima del movimento dei difensori.
- Perché: scelte dell'utente fra due opzioni misurate. Con l'attesa fissa di 60 tick il ritorno sulla corsa dritta era intercettato in 4 tick. La protezione del corpo dipende dal controllo del giocatore e non va attribuita al compagno. L'ordine nel passo viene dalla review Codex (contrasto misurato sulla palla del tick precedente).
- Alternative scartate: ritorno ai piedi; allargare il raggio di ricezione; linea libera per tutto il volo (toglie quasi del tutto l'intercetto e può non calciare mai); calcio forzato allo scadere dell'attesa; compagno non contrastabile.

## 2026-12-02 — Bordi, portiere sulla palla condotta e comandi del compagno nel prototipo città
- Decisione: la palla che esce dal campo chiude l'azione con una causa propria, e la telecamera segue il giocatore in orizzontale. La palla condotta oltre la linea fra i pali è gol, con il punto di attraversamento come per i tiri. Il portiere blocca anche la palla condotta con la portata dei tiri, senza uscite né tuffi: conta la palla, non il corpo, e solo se ci arriva prima della linea; fa il suo passo del tick prima del contatto. Compagno fuori schermo: indicatore toccabile sul bordo. Tocco sul compagno nella metà sinistra: breve passa, trascinato oltre 12 px diventa joystick senza passaggio al rilascio, anche a compagno visibile; un dito partito a destra non diventa mai joystick. Pagina nascosta o senza focus: input azzerati.
- Perché: scelte dell'utente. Senza il portiere sulla palla condotta lo si attraversava per segnare; l'indicatore non deve togliere movimento al pollice sinistro. L'ordine portiere-contatto viene dalla review Codex.
- Alternative scartate: muri ai bordi del campo; portiere che esce o si tuffa; contatto sul corpo del giocatore; trascinamento limitato al solo indicatore.

## 2026-12-02 — Fisica della palla deterministica nel prototipo città (palo, portiere, contrasto)
- Decisione: stesso impatto, stesso rimbalzo, nessun dado; l'azione continua finché la palla è giocabile. Palla libera a contatto spazzato: vince chi la tocca prima nel passo, a parità esatta chi difende. Palo: rimbalzo con restituzione 0,6. Portiere: blocca o respinge secondo distanza e velocità d'impatto (0,45 m, 14 m/s); la respinta smorza solo la componente verso di lui (0,60) e resta in gioco. Contrasto: il difensore colpisce la palla nella direzione con cui ci è arrivato e resta fermo 12 tick; dopo un contrasto la palla si prende solo quando sul campo va sotto 3 m/s, per tutti i giocatori di movimento. Il contrasto sul compagno chiude ancora l'azione.
- Perché: richiesta dell'utente di azioni leggibili e ripetibili; scelte prese dalla sessione Codex di regia su misure di sonda (percentuali descrittive, mai obiettivi). Valori tutti provvisori fino alla prova dell'utente.
- Alternative scartate: protezioni a tempo dopo un recupero; elenco «chi era nell'urto deve uscire dal raggio» (bloccava il portatore col controllo alto, non proteggeva col basso); velocità relativa a chi prende (contrasto e ripresa nello stesso tick, palla ferma attraversata di corsa); rimbalzo sul corpo del portatore; colpo sempre via dal portatore.

## 2026-12-04 — Compagno che conclude e assist nel prototipo città (tappa 2a)
- Decisione: nessun comando nuovo, il tocco sul compagno vale «passa» o «ridammela» secondo chi ha la palla, anche con il passaggio in volo e fino a quando il suo tiro parte. Dopo il controllo il compagno, nell'ordine: restituisce se richiamato, tira se è entro `mate.shootRange` con la linea libera, restituisce se può, altrimenti aspetta. Il suo tiro usa la fisica del giocatore con mira esatta sul lato lontano dal portiere e valori propri in `params.mate`. La palla passa di mano e l'azione si chiude in due soli punti (`possession.ts`: `takeBall`, `closeAction`), che tengono chi ha tirato, chi ha segnato e il segno «servita da me»; è assist ogni gol del compagno nato da un mio passaggio, anche dopo palo o respinta. La logica del compagno sta in `mate.ts`. Le sonde sui cinque scenari descrivono tre copioni rigidi e non tarano nulla.
- Perché: regole scelte dall'utente nella spec `docs/superpowers/specs/2026-12-03-prototipo-citta-tappa2-sfida-design.md` §4. Un solo punto per presa e chiusura evita stato sporco fra possessi (`served`, `shotBy`, `recalled`, `mate.kick`).
- Alternative scartate: pulsante dedicato al richiamo; dispersione nascosta sul tiro del compagno; correggere range o posizioni perché un copione segna.

## 2026-12-06 — Prima versione completa del prototipo città (B1–B7)
- Decisione: la carriera è una scala di 19 tappe in `src/sim/career/` (pura, senza Phaser né DOM); la città è il menu, con schede in DOM sopra la scena Phaser. Salvataggio a ogni cambiamento in `localStorage`, un solo slot, formato versionato con `migrate` pura. Offline con un service worker generato dalla build in `vite.config.ts`, cache legata a contenuto e scope, ricerca con `ignoreVary`. Il prototipo resta un pacchetto a sé, fuori dal motore e dall'app Ionic.
- Perché: mandato dell'utente di arrivare in autonomia a una versione giocabile dall'inizio al traguardo, riusando la tappa 2a. Le scelte di dettaglio (slot unico, service worker a mano, nessuna ritaratura senza prova umana, premi sotto la soglia del più ricco) sono della sessione, non dell'utente: elenco in `reports/proto-citta/avanzamento.md`.
- Alternative scartate: più slot di salvataggio; plugin PWA come dipendenza; Capacitor Preferences nel prototipo; ritarare difficoltà ed economia sulle sole sonde.

## 2026-12-10 — Trama a scene nel prototipo città (B8, B9)
- Decisione: la trama è dati (`story-content.ts`: 19 scene, una per tappa, scattano alla prima vittoria) più logica pura (`story.ts`); stato in `CareerState.story`, salvataggio alla versione 2 con migrazione. Ogni risposta ha una voce (heart, rebel, pro), tocca i legami coach/rival/press entro ±`CAREER.bondLimit` e può avere fino a due effetti (soldi come quota del premio, abilità +1); le scene non toccano la fama. Nessuna partita con una scena in sospeso (`canPlay`), il finale aspetta l'ultima scena (`endingDue`). Regia Phaser: un file per scena in `src/scenes/staging/` con strumenti comuni in `kit.ts`; pixel art disegnata dal codice in `src/pixel/` (copie da `packages/app`, con il fotogramma `doubt` dei busti corretto solo qui). Testi in `src/text/story.it.ts`.
- Perché: riscontri del tester (manca una storia, mancano le scene cult, vedi `reports/proto-citta/riscontri-2026-12-06.md`) e sua richiesta dell'8 dicembre di avere più scene possibili che sembrino vere. Spec approvata: `docs/superpowers/specs/2026-12-06-proto-citta-storia-scene-cult-design.md`. Scelte della sessione, non dell'utente: una scena per tappa come lettura di "più possibili", rivale "Dario Ferrante" (c'era già un Nico in classifica), due effetti su alcune risposte, trofeo del podio che compare dopo la prima battuta.
- Alternative scartate: episodi scollegati senza personaggi ricorrenti; scene importate da `packages/app` come dipendenza; un solo file per tutte le regie; correggere il disegno dei busti anche in `packages/app`.

## 2026-12-10 — Prova Godot del prototipo città
- Decisione: prova in Godot 4.7.2 (GDScript, GL Compatibility) in `packages/proto-godot`, pacchetto a sé sul ramo `proto-godot`. Scene costruite dal codice; grafica esportata dal TypeScript con `tools/export-assets.ts`, non ridisegnata; simulazione tradotta in `sim/` con stato a dizionari e `Vector2`; carriera in `career/career.gd` (dati) e `game.gd` (regole, salvataggio JSON versionato in `user://career.json`). Le figure si scalano sull'altezza reale (1,8 m su 31 pixel), non con un moltiplicatore fisso. Comandi: joystick e tre pulsanti fissi, tiro a carica, mira dal joystick. Suoni generati dal codice (`sfx.gd`).
- Perché: richiesta dell'utente di provare Godot su ciò che esiste (perimetro scelto da lui: città, partita, una scena; prova come app nativa su iPhone). Lo swipe del tiro e i giocatori più alti della porta li ha bocciati lui sul telefono. Scelte della sessione, non dell'utente: vittoria con più gol di quanti se ne subiscono, compagno che si smarca (`params.mate.run`, solo qui), allenamento a pagamento al posto degli esercizi, elenco in `reports/proto-godot/piano.md`.
- Alternative scartate: ridisegnare gli asset; simulazione a 64 bit senza `Vector2` (parità ferma a 9 tracce su 13, da riprendere solo se si migra); prova dal browser; swipe sistemato; città a mattonelle prima della decisione di migrare.

## 2026-12-10 — Prova Godot: illustrazioni generate, trama completa, obiettivi e rapporti
- Decisione: schermata iniziale, 19 scene di trama, edifici e alberi della città sono illustrazioni generate con Higgsfield (GPT Image 2.6) nello stile "fumetto sportivo piatto", in `assets/story/<id>.jpg` e `assets/city/<id>.png` (sfondo trasparente); il codice le carica per id e, per la città, ricade sul disegno dal codice se il file manca. Interfaccia con Bangers (titoli) e Comic Neue Bold (testi), riquadri con contorno spesso. Le 19 scene sono dati in `career/story_data.gd`; scena in attesa in `Game.story_id`, risposte in `Game.answers`. Ogni tappa ha un obiettivo facoltativo (`goal` in `career.gd`) che vale una stella e il 50% del premio una volta sola. I rapporti pesano entro ±3 punti: Mister sul costo dell'allenamento, Stampa sui premi, Rivale sul ritardo del contrasto. Passaggio intercettato = palla persa; rimborso della sconfitta una volta sola per tappa non vinta; tiro a piena potenza meno preciso in base all'abilità (`SHOT_WILDNESS`). Salvataggio: campi nuovi letti con valore predefinito, versione invariata.
- Perché: Ciro ha giudicato il gioco piatto e l'inizio poco chiaro, ha chiesto di usare il suo abbonamento Higgsfield, ha scelto lo stile B sul telefono fra due prove, e ha chiesto obiettivi per livello, scelte che pesano, una scheda per i nuovi giocatori e di correggere ciò che non tornava nella review. Scelte della sessione, non dell'utente: tutti i numeri (quote, percentuali, soglie, obiettivo di ogni tappa), i due font, il titolo provvisorio, la cronista donna, `SHOT_WILDNESS`.
- Alternative scartate: stile A a effetto pixel; animazioni e mattonelle generate (fotogrammi incoerenti); obiettivo obbligatorio per vincere; rimborso a ogni sconfitta; abilità di Tiro legata alla velocità della palla.

## 2026-12-10 — Prova Godot: contropiede solo da vedere, previsione del tiro respinto, salvataggio di prova separato
- Decisione: dopo una palla persa il contropiede è un'animazione della sola vista (`COUNTER` in `scenes/action.gd`), la simulazione resta ferma e la regola non cambia; la linea di mira usa la stessa prova geometrica della simulazione (`SimShot.segment_circle_entry`) sui difensori proiettati a fine rincorsa; le prove a schermo scrivono su `user://career-test.json` (`Game.testing`); la città salva la posizione su `NOTIFICATION_APPLICATION_PAUSED`.
- Perché: nella partita automatica il gol subito compariva solo in una riga di testo e 4 tiri su 10 finivano respinti senza preavviso; le prove sovrascrivevano la carriera vera del Mac.
- Alternative scartate: simulare davvero il contropiede (cambia la simulazione e la parità); previsione anche sulla posizione attuale del difensore (falsi allarmi, segnalati dalla review); trattare il tiro respinto come una parata (regola aperta, spetta a Ciro).

## 2026-12-11 — Prova Godot: figure in pixel, linea visiva comune dal titolo, audio e regia dal codice
- Decisione: figure, campo e città restano in pixel (il fumetto vettoriale disegnato dal codice è stato provato e annullato, commit `9801393`). L'illustrazione del titolo detta palette e luce di tutte le schermate: `view/venue.gd` disegna il luogo della partita per fascia (per ora solo la prima: cielo, case, muretto, rete, cemento, ombre lunghe) e l'orizzonte della città; `ui/pal.gd` porta i pannelli al verde petrolio; la città usa la tinta calda in `DAY`/`EVENING`. `VIEW_METERS` da 19 a 16. Effetti di gioco solo nella vista (`FEEL` in `scenes/action.gd`: scossa, fermo-immagine con `Engine.time_scale`, tuffo, esultanza). Audio su bus creati dal codice (Musica→MusicaSotto, Effetti, Ambiente) con musica sintetizzata da `tools/make-music.ts`. Illustrazioni mosse con `ui/art_cam.gd` (posizione e scala, mai oltre il bordo).
- Perché: Ciro ha preferito i pixel al fumetto vettoriale, poi ha giudicato l'insieme non gradevole e ha approvato una linea comune fra le schermate. Nessuna spesa autorizzata: tutto è generato dal codice. Scelte della sessione, non dell'utente: tutti i valori di `FEEL`, i livelli audio, i colori di `Venue`, i 16 metri di inquadratura.
- Alternative scartate: fumetto vettoriale per figure e città; ritocchi sparsi senza fotogramma bersaglio; strati e personaggi nuovi con Higgsfield (spesa non chiesta); fondale ricavato ritagliando l'illustrazione del titolo.

## 2026-12-11 — Prova Godot: prologo 3D con regia a chiamate, scena generata una volta, passaggio a due bersagli
- Decisione: il prologo «Il posto sul muretto» è una scena 3D a sé (`scenes/prologo.tscn`) con stato in `user://prologo.json`, separato dalla carriera. La regia è un AnimationPlayer con una sola traccia di chiamate a metodi di `scenes/prologo.gd` (ripresa, vai, gesto, sguardo, capo, battuta, pausa_dario); le inquadrature sono Camera3D sotto `Riprese`, i punti di scena Marker3D sotto `Segni`; la pausa di Dario è una proprietà esportata. «Salta» e fine naturale passano dalla stessa uscita, che rimette ogni attore al suo posto. La scena è generata da `tools/make-prologo.gd` e poi si modifica nell'editor. Il passaggio riusa `SimPass` (velocità, caricamento, raggio di ricezione, intercetto) con uno stato ridotto in cui `mate` è il compagno scelto dalla mira; salva destinatario voluto ed esito quando la palla arriva o si perde. Figure a blocchi con giunti in `view/figure3d.gd`. Le prove contano il tempo vero e girano anche con `--headless`.
- Perché: Ciro ha chiesto una versione che può dirigere nell'editor, con la pausa modificabile senza toccare la logica; la ricerca (`reports/proto-godot/ricerca-regia-interattiva.md`) aveva mostrato che `seek` alla fine non emette `animation_finished`. Scelte della sessione, non dell'utente: joystick + Passa con mira che resta, linea rossa che prevede dove sarà il difensore, nome Lello, battute, quattro esiti.
- Alternative scartate: tracce di trasformazione per camera e attori (Ciro dovrebbe spostare chiavi invece di oggetti); scena scritta a mano; estendere la simulazione a due compagni (cambia la parità col TypeScript); passaggio a trascinamento e rilascio (Ciro aveva bocciato lo swipe del tiro); guardia anti-tocco anche sul cammino (ignorava il primo tocco).

## 2026-12-17 — Skill di sviluppo giochi come plugin globale
- Decisione: tutta la raccolta awesome-gamedev-agent-skills (82 skill + router, versione `70affc7`) installata come plugin Claude Code `gamedev` a livello utente, fuori dal repository; `CLAUDE.md` fa caricare `gamedev:router` prima dei compiti di gioco. Le sette skill già in `.claude/skills/` con la sezione di progetto restano e prevalgono.
- Perché: scelta di Ciro fra tre opzioni; la prova Godot rende utili le skill Godot, camere e input, e il prefisso `gamedev:` evita di sovrascrivere le copie personalizzate.
- Alternative scartate: solo Godot e discipline pertinenti copiate nel progetto (meno descrizioni per sessione); tutte le 75 mancanti copiate e versionate in `.claude/skills/`.
