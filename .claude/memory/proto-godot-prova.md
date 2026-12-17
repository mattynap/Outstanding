---
name: proto-godot-prova
description: Prova Godot 4.7 del prototipo città (ramo proto-godot): cosa copre, come si verifica, limiti trovati
metadata:
  type: project
---

Il 2026-12-10 Ciro ha chiesto una prova in Godot di ciò che esiste in `packages/proto-citta`,
per decidere se migrare. Sta in `packages/proto-godot`, ramo locale `proto-godot`. La decisione
di migrare non è presa: dipende dalla sua prova su iPhone.

- Perimetro scelto da Ciro: città + prima tappa («La sfida del rivale») + scena «campetto».
  Prova su iPhone come app nativa (Xcode), non dal browser.
- Godot 4.7.2 in `/Applications/Godot.app`; modello iOS in
  `~/Library/Application Support/Godot/export_templates/4.7.2.stable/` (solo `ios.zip`).
- La grafica è esportata dal codice TS con `tools/export-assets.ts`, non ridisegnata.
- La simulazione è tradotta in GDScript (`sim/`). Parità con il TS: 9 tracce su 13. Le 4 che
  divergono lo fanno di un tick sulla soglia del contrasto (0,9 m): `Vector2` di Godot è a 32 bit,
  il TS usa numeri a 64 bit. Per una parità esatta la simulazione non deve usare `Vector2`.
- Aggiunte che nel prototipo Phaser non c'erano: sera con lampioni, particelle, passanti con la
  navigazione del motore, esultanza al gol, vibrazione.
- Il tema dei controlli non attraversa i nodi che non sono controlli: va messo sulla radice
  dell'interfaccia di ogni scena (`Game.ui_root`).
- `ai-codex` in background va lanciato con `< /dev/null`, altrimenti resta in attesa dell'ingresso.
- Comandi: il 2026-12-10 Ciro ha provato sull'iPhone lo swipe del tiro ("non parte sempre", comandi
  "non dei migliori") e ha scelto joystick + pulsanti fissi (Tiro a carica, Passa, Dribbling, mira dal
  joystick). Provati sul telefono: "mi piace come è gestito attualmente". Non tornare allo swipe.
- Dal 2026-12-10 la prova ha la carriera intera di `proto-citta` (5 livelli, 19 tappe, oggetti,
  salvataggio in `user://career.json`), in `career/career.gd` e `game.gd`. Differenze volute dal TS:
  si vince segnando più gol di quanti se ne subiscono (palla persa = gol loro), il compagno si
  smarca (`params.mate.run`), allenamento a pagamento al posto degli esercizi, una sola scena di trama.
  Controllo dei numeri: `test/career_check.gd`.
- Proporzioni: le figure si scalano sull'altezza reale (1,8 m su 31 pixel), mai con un moltiplicatore
  fisso. Ciro ha bocciato giocatori più alti della porta.
- Illustrazioni: il 2026-12-10 Ciro ha confrontato sull'iPhone due stili generati con Higgsfield
  (A effetto pixel, B fumetto sportivo piatto) e ha scelto **B** per schermata iniziale e tutte le 19
  scene di trama. È un'eccezione decisa da lui alla regola "grafica generata dal codice" del CLAUDE.md;
  giocatori, palla e città restano disegnati dal codice. Le immagini stanno in `assets/story/<id>.jpg`,
  la scena le carica per id (`Pal.art`). Per tenere uguali i personaggi si passa come riferimento la
  tavola dei cinque personaggi (job Higgsfield `1201de5c-f5c8-4714-ab63-849093ce0c11`) più la scena
  «campetto» (`4eee411e-285b-4e75-937f-4bab7f19359e`). Con la tavola il modello tende a mettere in
  scena anche chi non c'entra: nel prompt va scritto chi NON deve comparire. Costo: 0,75 crediti a
  immagine, massimo 4 lavori insieme. Rigenerare costa crediti: chiedere prima a Ciro.
- Le 19 scene (dati e testi) sono in `career/story_data.gd`, portate da `proto-citta`; la scena in
  attesa è `Game.story_id`, le risposte date in `Game.answers` (serviranno al finale, non ancora portato).
- Review del 2026-12-10 (richiesta da Ciro: "correggi ciò che non ti torna"), scelte prese dalla
  sessione e da confermare giocando: passaggio intercettato = palla persa (prima non contava);
  «Passa» con palla al compagno la richiama; rimborso della sconfitta una volta sola per tappa non
  ancora vinta (prima la finale persa pagava 120.000 a ripetizione); pubblico che cresce su tutta la
  scala; tiro meno preciso a piena potenza in base all'abilità di Tiro (`SHOT_WILDNESS` in
  `scenes/action.gd`, a 0 torna com'era: prima l'abilità cambiava solo i tempi di caricamento).
- Inizio: prologo a tre carte alla prima carriera (`scenes/intro.gd`, `Game.intro_seen`), comandi
  spiegati nelle prime due partite, «Tappa n di 19» in città. Nelle scene 9 e 12 è «una cronista».
- Dal 2026-12-10, su richiesta di Ciro ("obiettivi per livello e scelte che pesano"), con valori
  scelti dalla sessione come prime proposte in `career/career.gd`: ogni tappa ha un obiettivo
  facoltativo (`goal`) che vale una stella e il 50% del premio, una volta sola, anche rigiocando;
  i rapporti pesano entro ±3 punti: Mister ±10% a punto sul costo dell'allenamento, Stampa ±5% a
  punto sui premi, Rivale da ±2 un tick in più o in meno prima del contrasto. Scheda «Come si gioca»
  al primo ingresso in città e da Casa (`Game.guide_seen`). Regole provate da `SHOTS_PLAN=rules`.
- Città e interfaccia nello stile B (2026-12-10, Ciro ha visto la prova sull'iPhone e ha detto di
  continuare): gli 8 edifici e 2 alberi sono illustrazioni con sfondo trasparente in `assets/city/<id>.png`
  (parametro `background: transparent`, vista "RPG dall'alto e di fronte", riferimenti: casa
  `d9fd34d7-99e5-49ee-8e20-4538c10863e9` e negozio `8c31d5d5-9964-4fe2-89ae-611d1aca37cc`); `city.gd`
  le usa se esistono, altrimenti disegna dal codice. Font: Bangers per i titoli (da misura 18), Comic
  Neue Bold per i testi; il font pixel Jersey 15 non è più in uso. Restano pixel: figure che camminano,
  prato, strada, campo di gioco. Di sera le finestre degli edifici illustrati non si accendono.
  Da rivedere in M12: motorino e utilitaria in vetrina alla concessionaria ricordano modelli veri.
- Sessione di sviluppo autonomo del 2026-12-10 (sera), scelte della sessione da confermare giocando:
  dopo una palla persa il difensore più vicino scappa con la palla (solo vista, `COUNTER` in
  `scenes/action.gd`), scritta rossa «Gol di <rivale>», pannello in ritardo di 1,3 s e tocchi ignorati
  per 0,45 s (`TAP_GUARD_MS`) perché i pollici sono ancora sui comandi; la linea di mira diventa rossa
  e tronca con una ✕ se un difensore respingerebbe il tiro (`shot_block()`, stima con i difensori
  proiettati a fine rincorsa: nelle prove automatiche 6 tiri respinti previsti su 6; al primo livello
  nessun falso allarme su 6 tiri non respinti; lo scarto casuale del tiro non è previsto). La città salva la posizione quando l'app va in secondo piano.
- Stile di campo, figure e città: **pixel**, deciso da Ciro il 2026-12-10 («il tratto pixel è molto
  più bello di quello fumettoso, riportalo su tutta la linea»). Quel giorno era stata provata e
  installata una versione a fumetto disegnata dal codice (commit `2834993` e `d55cdca`, poi annullati):
  prima «mi piace», poi bocciata dopo averla vista anche in città. Non riproporre figure o campo a
  fumetto vettoriale; l'area 1 va affrontata migliorando i pixel. Le illustrazioni in stile B di
  trama, titolo ed edifici non sono state rimesse in discussione (interpretazione della sessione).
  Nota tecnica rimasta valida: nel renderer Compatibility `draw_circle` e i poligoni costano una
  chiamata di disegno ciascuno, le primitive con la stessa trama vanno in un solo lotto.
- Il 2026-12-10 Ciro ha confermato che lo stacco fra figure pixel e illustrazioni in stile B «va bene così».
- Area 2 «movimento» (2026-12-10), solo vista, parametri in `FEEL` di `scenes/action.gd`, scelte della
  sessione da confermare giocando: scossa a trauma (seni sommati, decade in tempo reale) al posto del
  tremolio casuale; fermo-immagine su tiri forti, palo e gol (`hit_stop`, 35–100 ms); palla che si
  allunga in volo e gonfia la rete; tuffo del portiere su parata, respinta e gol (rotazione dello
  sprite, si rialza se la palla resta in gioco); esultanza di chi segna e del compagno, con il
  pannello che aspetta 1,1 s come per il gol subito. Prova: `SHOTS_PLAN=feel` (deve stampare FEEL OK).
  Mancano i regolatori di accessibilità (scossa, lampi): vanno nelle impostazioni, area 8.
- Area 3 «audio» (2026-12-10), senza spese: canali Musica/Effetti/Ambiente creati in `sfx.gd`, livelli
  e muto in `user://settings.json` (regolabili in Casa e dal titolo), quattro brani originali in stile
  chiptune e brusio dello stadio sintetizzati da `tools/make-music.ts` (WAV in `assets/music/`), brusio
  che cresce con la scala e vicino alla porta, suoni distinti per parata bloccata, tiro fuori, tempo
  scaduto, dribbling riuscito, vittoria e sconfitta. Misurato su partite registrate: -16,3 e -19,0 LUFS,
  picco -1 dB. Prova `SHOTS_PLAN=audio`. Nessuno ha ancora ascoltato la musica: Ciro deve giudicarla
  sul telefono; se non piace, l'alternativa sono brani generati o comprati (spesa da confermare).
  Uscendo dalle prove a metà dissolvenza Godot segnala «1 resources still in use»: solo alla chiusura.
- Area 4 «video e scene animate» (2026-12-10), senza spese: `ui/art_cam.gd` inquadra un punto di
  un'illustrazione (posizione e scala, mai oltre il bordo); regia per passi in `STAGING` di
  `scenes/story.gd`, per ora solo la scena «campetto» (prova da far approvare a Ciro prima di estenderla
  alle altre 18); apertura animata del titolo (`OPENING` in `scenes/title.gd`, un tocco la salta).
  Il riquadro mostra solo la parte dell'immagine ritagliata sullo schermo (circa 9% in meno per lato):
  i soggetti sul bordo, come il ragazzino col telefono in «campetto», non si possono inquadrare.
  Strati separati e personaggi che entrano richiedono nuove immagini (crediti Higgsfield: chiedere).
  Ripresa di presentazione: `SHOTS_PLAN=trailer` con `--write-movie`; il filmato prende la misura della
  finestra, che non può superare lo schermo del Mac: usare un `override.cfg` temporaneo a 750x1624.
  Prima versione in `reports/proto-godot/ripresa-presentazione.mp4` (non versionata, 16 MB).
- Linea visiva comune (2026-12-11): Ciro ha detto che l'insieme non gli piaceva e ha approvato la
  direzione «l'illustrazione del titolo detta la regola»: tramonto arancio, verde petrolio, cemento
  caldo, sole basso con ombre lunghe; figure sempre in pixel. Fotogramma bersaglio: partita della
  prima fascia in `view/venue.gd` (cielo, case, muretto, rete, cemento), pannelli verde petrolio in
  `ui/pal.gd`, `VIEW_METERS` da 19 a 16 (figure più grandi). Fasce successive ancora col prato
  vecchio. Ciro ha confermato la linea il 2026-12-11; città adeguata lo stesso giorno (tinta calda
  in `DAY`/`EVENING`, orizzonte con `Venue.draw_skyline`, terreno oliva e pietra calda, ombre lunghe
  di figure, lampioni e case). Restano: luoghi delle fasce 2-5, alberi illustrati senza ombra lunga.
- Le prove `SHOTS_PLAN` scrivono su `user://career-test.json`, non sulla carriera vera del Mac.
  Chiusura e riapertura: `SHOTS_PLAN=resume_close` poi `SHOTS_PLAN=resume_open` (due avvii distinti).
- Mai `git stash` in questa repository per un confronto: porta via anche `export_presets.cfg` e i
  file estranei non committati. Per il prima/dopo usare un worktree o le schermate già salvate.
- Installazione su iPhone senza rigenerare il progetto Xcode: `Godot --headless --export-pack "iOS"
  export/ios/OutstandingProva.pck`, poi `xcodebuild` (comando in `export/ios/build.log`) e
  `xcrun devicectl device install app`.

**Why:** serve a non rifare l'installazione e a ricordare i limiti già misurati.
**How to apply:** prima di estendere la prova leggi `packages/proto-godot/README.md`.
- Prologo 3D di prova «Il posto sul muretto» (2026-12-11, chiesto da Ciro con
  `reports/proto-godot/prompt-claude-prova-3d.md`): `scenes/prologo.tscn` + `scenes/prologo.gd`,
  figure a blocchi in `view/figure3d.gd`, stato separato in `user://prologo.json`. Scelte della
  sessione da far giudicare a Ciro: il passaggio usa joystick per mirare + Passa (non lo swipe), la
  mira resta sull'ultimo compagno scelto; l'altro ragazzo si chiama Lello; quattro esiti del giorno
  dopo. La scena è generata da `tools/make-prologo.gd`, che la riscrive: non rilanciarlo dopo
  modifiche fatte da Ciro nell'editor. Le prove contano il tempo vero, non i fotogrammi: con
  `--headless` i fotogrammi corrono senza limite. Provato solo sul Mac, non su iPhone.
- Seconda fascia (2026-12-11): campo delle giovanili in `view/venue.gd` (`kind` = "youth": prato secco,
  terra battuta davanti alla porta, pini, spogliatoi, torri faro, rete parapalloni). `Venue.sunlit()`
  dice quali luoghi hanno già luce del tramonto, ombre lunghe e righe color gesso; le fasce 3–5 sono
  ancora sul prato vecchio. Scelta della sessione, non ancora vista da Ciro sul telefono.
- Review indipendente del prologo (Codex, 2026-12-11): «Salta» non fermava i tween di scena; saltando
  nella dissolvenza del giorno dopo restava il velo nero sul menu finale. Ora i tween di scena passano
  da `_tw()` in `scenes/prologo.gd`. Prova: `SHOTS_PLAN=prologo_salta_presto`.
- Giorno dopo giocabile (2026-12-17, tappa 1 di `reports/proto-godot/prompt-claude-sviluppo-completo.md`):
  le quattro tracce `domani_*` finiscono con `controllo`, poi fase `ingresso`: chi gioca fa gli ultimi
  passi, da fermo non succede nulla, il cancello chiuso (ramo Lello sbagliato) cede solo spingendo.
  Le tracce e la camera `Riprese/Ingresso` sono state modificate a mano nel `.tscn`:
  `tools/make-prologo.gd` NON le contiene, rilanciarlo le cancella. Scelte della sessione da far
  giudicare a Ciro: camera alta alle spalle, avviso dopo 5 s da fermi, suono `cardine`, chi aspetta
  si volta ogni 2,4 s. Prove: `SHOTS_PLAN=prologo_domani`, `prologo_cancello`.
- Consulto sul percorso tecnico (2026-12-17), pareri divergenti, decisione NON presa: Codex
  `gpt-6.3-astra` effort `max` (confermati nel log) consiglia TypeScript/Phaser con riuso selettivo
  (regie e finale già presenti, salvataggi migrati e testati; rischio: due simulazioni divergenti);
  `architetto` consiglia Godot per lo strato giocabile (unico provato nativo, comandi e linea visiva
  approvati; rischio: salvataggi non atomici, Android ignoto). Concordano su: prologo 3D resta
  sperimentale, `packages/engine` fuori dal percorso, serve la stessa prova sui due motori sullo stesso
  iPhone (latenza, fotogrammi al 95° percentile, ripresa, ore per la seconda tappa) prima di decidere.
  Condizione per rivedere: quella misura, o il giudizio di Ciro sul telefono.

- Salvataggio della carriera (2026-12-17): scrittura atomica (`.tmp` riletto, poi scambio), riserva
  `.bak`, copia `.scartato` di un file illeggibile; `Game.save_error` e `Game.save_recovered` dicono
  com'è andata ma l'interfaccia non li mostra ancora. `SAVE_VERSION` resta 1: non esiste ancora una
  migrazione vera, una versione diversa non si carica (ma non si perde). La partita in corso non si
  salva: chiudendo a metà si riparte dalla città senza partita contata. Prove: `SHOTS_PLAN=save_guasti`
  e `SHOTS_PLAN=percorso` (tre avvii, `SHOTS_KEEP=1` fa caricare il salvataggio di prova).
- Osservato con `percorso` (2026-12-17): cinque tiri affrettati = cinque respinte = 0–5; il pannello
  di sconfitta dice la causa azione per azione. La regola «tiro respinto = gol loro» resta da far
  decidere a Ciro.
- Tappa 2, chiarezza e regole (2026-12-17): fra un'azione e l'altra il pannello dice cosa serve per
  vincere (`T.need`); dopo una sconfitta o un pareggio dice la causa più frequente e cosa riprovare
  (`T.main_miss`, `MISS_TIP` in `text.gd`); le barre delle abilità compaiono solo se qualcosa è cresciuto.
  Regola in prova sul tiro respinto: `Game.blocked_rule`, "gol" (predefinita, com'era) o "sprecata",
  si cambia da Casa («Regola in prova»), sta in `user://varianti.json`; nelle prove vale "gol" salvo
  `OUT_RESPINTO=sprecata`. Stessa partita di prova: 0–5 con "gol", 0–2 con "sprecata". Decide Ciro.
- Avvisi di salvataggio (2026-12-17): scrittura fallita = riga rossa in città (`Game.save_state_changed`);
  ripresa dalla riserva o file scartato = riquadro al titolo. Review Codex dello stesso giorno, corretti:
  `.tmp` recuperato promosso subito a file principale; campi facoltativi e numeri validati prima di
  accettare un file; un file di versione più nuova si copia in `.scartato` anche se si riparte dalla riserva.
- Le prove con finestra si aprono sullo schermo di Ciro e, se la finestra viene chiusa o coperta, si
  fermano a metà senza errore: usare `timeout` e controllare che l'ultima riga attesa ci sia.
- Nelle azioni di prova senza difensori una respinta del portiere lascia la palla libera fino al
  «Tempo scaduto» (15 s) se nessuno la va a prendere: è un effetto della prova, non della partita vera.
