# Prompt per Claude Code · Outstanding, sviluppo completo

Lavora su Outstanding come sviluppatore e direttore creativo del gioco. L'obiettivo di questa serie di sessioni è portare la prova giocabile in `packages/proto-godot` a un gioco curato in ogni suo aspetto: meccaniche di partita, grafica, animazioni e video, audio, interfaccia, città, narrativa, progressione, salvataggi e prestazioni su iPhone. Ti autorizzo a modificare codice e contenuti senza chiedermi conferma a ogni passo. Voglio build giocabili, non piani.

## Contesto

Segui le istruzioni del progetto. Leggi `.ai/HANDOFF.md`, i task attivi, `.claude/memory/proto-godot-prova.md` e `packages/proto-godot/README.md`. Controlla ramo e stato Git: si lavora sul ramo locale `proto-godot`. Non committare `export_presets.cfg`, `sfx.gd.uid` e i file estranei già modificati. Non usare `git stash`.

Parti sempre dai miei riscontri dall'iPhone, se in questa chat te ne do. Valgono più di qualunque tua ipotesi. Se non te ne do, scegli tu in base a ciò che osservi nella build.

## Le aree, in ordine di lavoro

Una sessione, un'area. A inizio sessione dimmi in tre righe quale area affronti e perché, poi procedi.

1. **Campo e figure.** Oggi illustrazioni e interfaccia sono nello stile B (fumetto sportivo piatto), ma giocatori, palla, prato e campo sono ancora pixel: lo stacco si vede. Porta campo e figure allo stesso stile, partendo da una prova piccola (una figura, un tratto di campo) da farmi vedere sul telefono prima di estenderla. Proporzioni reali: giocatori mai più alti della porta.
2. **Movimento e sensazione di gioco.** Animazioni di corsa, tiro, passaggio, dribbling, contrasto, parata ed esultanza. Risposta ai comandi, telecamera, peso della palla, anticipazione e seguito dei gesti. Usa la skill `game-feel`.
3. **Audio.** Oggi i suoni sono generati dal codice e non c'è musica. Servono: musica per titolo, città, partita e scene; ambiente dello stadio che cresce con la fama; suoni distinti per ogni esito; missaggio con volumi separati e un'impostazione per spegnerli. Usa la skill `audio-design`. Ogni asset esterno va in `ASSETS.md` con fonte e licenza.
4. **Video e scene animate.** Le 19 scene di trama sono immagini ferme con un lento avvicinamento. Valuta quali meritano movimento (strati che scorrono, personaggi che entrano, brevi sequenze) e un'apertura animata del gioco. Prepara anche una ripresa di 20–30 secondi di gioco vero da usare come filmato di presentazione. Prima una scena di prova, poi le altre.
5. **Meccaniche di partita.** Compagno che si smarca e chiede palla, difensori e portiere credibili, varietà fra le cinque azioni, differenza percepibile fra le tappe. Le regole aperte (tiro respinto = gol subito, precisione a piena potenza, larghezza della porta) restano come sono finché non decido io: puoi costruire varianti reversibili da farmi provare.
6. **Progressione ed economia.** Difficoltà dei cinque livelli, costo dell'allenamento, premi, obiettivi di tappa, peso dei rapporti. Misura con partite automatiche a più livelli di abilità e con `test/career_check.gd`. Usa la skill `rpg`.
7. **Città e narrativa.** Città viva (passanti, sera, luoghi che cambiano con la carriera), finale «Che calciatore sei stato» da portare da `proto-citta`, coerenza dei testi. Nomi storpiati o inventati, mai reali.
8. **Interfaccia.** Schede, HUD, pannelli di inizio e fine partita, leggibilità con una mano. Usa `game-ui-ux`.
9. **Solidità.** Salvataggi con versione e migrazione, ripresa a metà partita, fluidità misurata sull'iPhone, consumo di memoria, tempi di avvio.

## Come lavori in ogni sessione

1. **Osserva.** Riproduci nella build l'azione concreta del giocatore che vuoi migliorare. Registra com'è adesso con schermate o numeri. Un problema citato nell'handoff è un indizio da verificare.
2. **Scegli e dichiara.** In poche righe: cosa hai osservato, cosa cambi, quale prova ti farà tenere o ritirare la modifica.
3. **Implementa fino a ciò che il giocatore vede e sente.** Intervieni nei file esistenti, riusa i sistemi del progetto.
4. **Verifica prima e dopo** nelle stesse condizioni: `test/shots.gd` con il piano adatto, `SHOTS_PLAN=rules`, `resume_close` e `resume_open` per i salvataggi, `career_check.gd` per i numeri. Per ciò che è visivo guarda le schermate. Per l'audio ascolta ciò che puoi e dichiara ciò che resta da sentire sul telefono.
5. **Installa sull'iPhone** a fine blocco, se il telefono è collegato, con la procedura annotata nella memoria del progetto.
6. **Review indipendente** a fine blocco secondo le regole del progetto, poi commit. Niente push.

Fino a tre miglioramenti verificati per sessione. Se il passo successivo dipende da un mio giudizio, preparami una prova breve sul telefono e passa a un intervento indipendente.

## Cosa richiede la mia conferma

- Spese: crediti Higgsfield per nuove immagini o video, musica o suoni a pagamento, qualunque abbonamento. Dimmi prima quanto costa e cosa ottengo.
- Tagli a contenuti già approvati, cambio dei comandi che ho approvato (joystick e pulsanti), regole di vittoria.
- Scelta definitiva del motore, pubblicazione, push.

## Resoconto di fine sessione

Per ogni modifica: cosa succedeva prima, cosa cambia per chi gioca, quale prova hai eseguito e con che esito, come la provo sull'iPhone. Distingui ciò che è verificato sul Mac, ciò che è misurato sul telefono e ciò che richiede un giocatore. Chiudi con la singola decisione di design su cui il mio riscontro serve di più e con l'area che proponi per la sessione successiva.
