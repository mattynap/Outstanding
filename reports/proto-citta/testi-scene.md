# Testi delle otto scene della trama

**Da leggere e confermare da parte dell'utente.**

Prototipo città, ramo `proto-citta`. Fonte: `packages/proto-citta/src/text/story.it.ts`; effetti da `src/sim/career/story-content.ts` (valori dimostrativi, da tarare dopo la prova). Cifre in euro mai scritte nei testi: gli effetti in soldi sono una quota del premio della tappa appena vinta.

Personaggi: Rivale **Dario Ferrante** · Mister **Aldo Bertazzi** · Procuratore **Gigi Salvemini** · Opinionista TV **Tino Moscardi**.

Le parodie riprendono la struttura del momento (oggetto, ritmo, contrasto), non le frasi: nessun nome reale, nessuna battuta trascritta, nessun riferimento a scommesse. Rischio legale delle parodie: resta per il parere di M12.

## 1. Il campetto cambia padrone

Dopo: La sfida del rivale (`rival`) · Parla: Rivale · Fonte: originale

**Prima battuta**

- Dario ti lancia il pallone, a muso duro. «Il campetto è tuo, per ora. Ci rivediamo più in alto, e lassù non ti regalo niente.»

**Seconda battuta**

- Sul muretto un ragazzino riprende tutto con il telefono. Mezzo quartiere aspetta la tua mossa.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| Paghi la pizza a tutto il campetto | Cuore (Bandiera) | Rivale ▲ · Soldi −30% del premio della tappa | Dario prende la fetta più grande. «Così mi togli tutta la rabbia. La pizza la accetto, la rivincita resta.» |
| Fai il balletto davanti al telefono | Provocazione (Ribelle) | Rivale ▼ · Stampa ▲ | Il video gira in tutto il quartiere prima di cena. Dario lo guarda due volte e non ride. «Segnatelo, questo giorno.» |
| Resti a palleggiare fino al buio | Mestiere (Professionista) | Stampa ▼ · Controllo +1 | Il ragazzino spegne il telefono: «Che noia.» Dario se ne va senza voltarsi. Tu fai cento palleggi, poi altri cento. |

## 2. Il Mister suona la sveglia

Dopo: Provino per le giovanili (`youth_trial`) · Parla: Mister · Fonte: C07 (campanella)

**Prima battuta** (cambia con il rapporto Rivale)

- **Rivale ≥ 0:** Bertazzi ti suona una campanella sotto il naso. «Dlin dlin! Il tuo amico Ferrante ha fatto il provino dopo di te ed è già in campo. Tu sei ancora sul pullman?»
- **Rivale < 0:** Bertazzi ti suona una campanella sotto il naso. «Dlin dlin! Ferrante, quello che non ti saluta più, corre da un’ora. Tu dormi in piedi?»

**Seconda battuta**

- La campanella trilla ancora. I compagni si voltano verso di te. Il Mister aspetta, il braccio alzato.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| Sorridi: «Sveglio, Mister!» | Cuore (Bandiera) | Mister ▲ · Stampa ▼ | Bertazzi annuisce, soddisfatto. Il cronista del giornalino locale sbadiglia: «Il solito bravo ragazzo. Niente titolo.» |
| Suoni anche tu: «Dlin dlon, Mister!» | Provocazione (Ribelle) | Mister ▼ · Stampa ▲ | Lo spogliatoio scoppia a ridere. Bertazzi no. «Domani la campanella la porti tu. Alle sei.» Il giornalino ha già il titolo. |
| Paghi la multa e recuperi in allenamento | Mestiere (Professionista) | Soldi −20% del premio della tappa · Controllo +1 | Bertazzi intasca la multa. «Il ritardo si paga. La testa, invece, me la porti gratis.» Resti un’ora a lavorare sul controllo di palla. |

## 3. Primo contratto: firmi o aspetti?

Dopo: Torneo primavera (`youth_cup`) · Parla: Procuratore · Fonte: originale

**Prima battuta** (cambia con il rapporto Mister)

- **Mister ≥ 0:** Salvemini sventola un foglio. «Il tuo Mister ti vuole qui e lo dice a tutti. Firma pure, se ti basta. Io avrei altre due telefonate.»
- **Mister < 0:** Salvemini sventola un foglio. «Il Mister ti fa firmare perché deve, non perché ti ama. Io ho altre due telefonate. Che facciamo?»

**Seconda battuta**

- Sul tavolo c’è una penna. Nel corridoio, un cronista con il taccuino aperto aspetta una frase.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| Firmi subito, paghi la fretta al procuratore | Cuore (Bandiera) | Mister ▲ · Soldi −30% del premio della tappa | Salvemini sospira. «Bravo ragazzo. La mia parte me la dai lo stesso, di tasca tua.» Fuori dalla porta, il Mister ti batte una pacca. |
| Fai aspettare tutti per l’offerta grossa | Provocazione (Ribelle) | Mister ▼ · Soldi +100% del premio della tappa | Due giorni di silenzio, poi arriva l’offerta grossa. Salvemini balla nel corridoio. Il Mister legge la notizia sul giornale e non ti chiama. |
| Tratti clausola per clausola, zero dichiarazioni | Mestiere (Professionista) | Stampa ▼ · Soldi +40% del premio della tappa | Firmi alla terza bozza. Il cronista aspetta due ore e se ne va senza una riga. Salvemini ti stringe la mano: «Mi piaci. Sei noioso.» |

## 4. Il Mister esplode in sala stampa

Dopo: Provincia: trasferta (`pro_2`) · Parla: Mister · Fonte: C01 (sfogo in conferenza)

**Prima battuta** (cambia con il rapporto Mister)

- **Mister ≥ 0:** Bertazzi batte il pugno, il microfono salta. «Scrivete che il ragazzo è lento? Il ragazzo corre! Il ragazzo tre ore di pullman! Basta. No, non basta!»
- **Mister < 0:** Bertazzi batte il pugno, il microfono salta. «Chi sbaglia? Il ragazzo! Chi non torna? Il ragazzo! Il ragazzo è come ombrello in casa: non serve!»

**Seconda battuta**

- I flash partono tutti insieme. I cronisti si girano verso di te. Il microfono è ancora acceso.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| Ti prendi la colpa e la multa | Cuore (Bandiera) | Mister ▲ · Soldi −30% del premio della tappa | Bertazzi si asciuga la fronte. «Sei un uomo. Gli altri, chiacchiere.» La multa della federazione arriva lo stesso, con il tuo nome sopra. |
| Prendi il microfono e rispondi tu | Provocazione (Ribelle) | Mister ▼ · Stampa ▲ | Batti anche tu il pugno sul tavolo. Il video fa il giro della provincia, i cronisti applaudono. Bertazzi esce sbattendo la porta. |
| Esci e vai a tirare in porta | Mestiere (Professionista) | Stampa ▼ · Tiro +1 | Lasci la sala tra i flash e tiri in porta fino a sera, da solo. Il giorno dopo il giornale titola: «Muto e permaloso». |

## 5. Zero titoli in massima serie

Dopo: Massima serie: esordio (`top_1`) · Parla: Rivale · Fonte: C03 (zero titoli)

**Prima battuta** (cambia con il rapporto Rivale)

- **Rivale ≥ 0:** In TV Dario conta sulle dita, ridendo. «Il mio amico? Campetto, primavera, provincia: coppette. Titoli in massima serie? Zero. Lo dico con affetto.»
- **Rivale < 0:** In TV Dario mostra il pugno chiuso, nessun dito alzato. «Titoli in massima serie: zero. Le coppette di provincia non contano, le vince anche mio cugino.»

**Seconda battuta**

- Il conduttore si gira verso di te, in collegamento. «Vuoi rispondere in diretta?»

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| Ridi: «Per ora ha ragione lui» | Cuore (Bandiera) | Rivale ▲ · Stampa ▼ | Dario ride con te, in diretta. «Ci vediamo alla prima coppa vera.» Il conduttore guarda l’orologio: niente lite, niente ascolti. |
| Rispondi: «Tu, meno di zero» | Provocazione (Ribelle) | Rivale ▼ · Stampa ▲ | Lo studio esplode, il conduttore si frega le mani. Dario smette di sorridere. «Ne riparliamo in campo. Contale bene, le dita.» |
| Stacchi il collegamento e paghi la penale | Mestiere (Professionista) | Soldi −20% del premio della tappa · Controllo +1 | Togli l’auricolare e lasci la sedia vuota. La rete ti manda il conto del collegamento saltato. Nessuno parla della tua risposta: non c’è. La sera ti alleni e il controllo migliora. |

## 6. Campione o no? Decide il pendolino

Dopo: Massima serie: volata (`top_3`) · Parla: Opinionista · Fonte: C32 (pendolino)

**Prima battuta** (cambia con il rapporto Stampa)

- **Stampa ≥ 0:** Moscardi solleva il pendolino e socchiude gli occhi. «Il pendolino non sbaglia mai. Dice: campione. Anzi, aspettate. Sta ancora pensando.»
- **Stampa < 0:** Moscardi solleva il pendolino, sopracciglio alto. «Campione o meteora? Gira, gira… gira verso meteora. Lo dice lui, eh. Io riferisco.»

**Seconda battuta**

- Il pendolino oscilla piano. Lo studio trattiene il fiato. Il conduttore ti porge il microfono.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| Stai al gioco e soffi sul pendolino | Cuore (Bandiera) | Stampa ▲ · Mister ▼ | Soffi, e il pendolino gira come una trottola. Moscardi si commuove: «Campionissimo!» Il Mister, a casa, spegne la TV. |
| Fai pubblicità allo sponsor, in diretta | Provocazione (Ribelle) | Stampa ▼ · Soldi +50% del premio della tappa | Mostri le scarpe alla telecamera e reciti lo slogan. Lo sponsor ti paga il bonus. Moscardi posa il pendolino, offeso a vita. |
| Parli solo della prossima partita | Mestiere (Professionista) | Mister ▲ · Stampa ▼ | Tre frasi fatte e un «vediamo domenica». Moscardi ripone il pendolino, deluso. Il Mister ti manda un pollice in su. |

## 7. Mille sciarpe agli arrivi, e tu?

Dopo: Coppa dei Continenti (`continental`) · Parla: Procuratore · Fonte: C47 (attesa in aeroporto)

**Prima battuta** (cambia con il rapporto Mister)

- **Mister ≥ 0:** Salvemini guarda l’orologio. «Il Mister ha chiamato tre volte: vuole che resti. Agli arrivi ci sono mille tifosi. E io ho un’offerta sul telefono.»
- **Mister < 0:** Salvemini guarda l’orologio. «Il Mister non ha chiamato, e sai perché. Agli arrivi ti aspettano mille sciarpe. Io ho un’offerta più grossa sul telefono.»

**Seconda battuta**

- La tua valigia gira sul nastro, da sola. Oltre la porta a vetri, la folla canta il tuo nome.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| Esci agli arrivi: resti qui | Cuore (Bandiera) | Mister ▲ · Stampa ▲ · Soldi −60% del premio della tappa | Le porte si aprono e la folla ti sommerge di sciarpe. Salvemini ti porge il conto della penale: «Il cuore costa, campione.» |
| Prendi l’altro volo, quello più ricco | Provocazione (Ribelle) | Mister ▼ · Stampa ▼ · Soldi +100% del premio della tappa | Sali sull’altro aereo. Agli arrivi la folla aspetta fino a sera, poi arrotola le sciarpe. Il Mister lo scopre dal telegiornale. |
| Resti e tratti il rinnovo, senza interviste | Mestiere (Professionista) | Stampa ▼ · Soldi +50% del premio della tappa | Resti in città e chiudi il rinnovo in una stanza senza finestre. Agli arrivi fotografano la tua valigia vuota. I giornali non te lo perdonano. |

## 8. Faccia a faccia nel tunnel

Dopo: Mondiale (`world_cup`) · Parla: Mister, poi Rivale · Fonte: originale

**Prima battuta** (cambia con il rapporto Mister)

- **Mister ≥ 0:** Bertazzi ti sistema il colletto. «Una volta ti ho svegliato con una campanella. Stasera, in finale, la suoni tu. Va’ e sveglia il mondo.»
- **Mister < 0:** Bertazzi non ti guarda. «Abbiamo litigato spesso, io e te. Stasera non conta. Fammi vedere che avevi ragione tu.»

**Seconda battuta** (cambia con il rapporto Rivale)

- **Rivale ≥ 0:** Dario ti aspetta in fondo al tunnel, con l’altra maglia. «Dal campetto a qui, tutti e due. Comunque vada, dopo si cena insieme.»
- **Rivale < 0:** Dario ti sbarra il passo nel tunnel. «Te lo ricordi il campetto? Io sì, tutti i giorni. Stasera me lo riprendo.»

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| Abbracci Dario prima di entrare | Cuore (Bandiera) | Rivale ▲ · Mister ▼ | Vi abbracciate davanti alle telecamere. Bertazzi sbuffa: «In finale ci si abbraccia dopo, non prima.» Dario ride: «Ci vediamo dall’altra parte.» |
| Gli dici: «Stasera conta i miei titoli» | Provocazione (Ribelle) | Rivale ▼ · Stampa ▲ | Le telecamere prendono tutto: domani è il titolo di ogni giornale. Dario si gira senza una parola e stringe i pugni. |
| Lo ignori e ripassi i rigori | Mestiere (Professionista) | Rivale ▼ · Tiro +1 | Passi oltre come se non ci fosse. Calci dieci rigori a mente, tutti nell’angolo. Dario ti guarda le spalle, offeso. |

## Finale

Titolo: Che calciatore sei stato

- **Bandiera** (`heart`): Hai scelto il cuore più spesso dei soldi. Ti hanno chiamato ingenuo, poi ti hanno dedicato uno striscione.
- **Ribelle** (`rebel`): Hai risposto a tutti, sempre. Mezza piazza ti ama, l’altra metà ti fischia. Nessuno ha mai cambiato canale.
- **Professionista** (`pro`): Poche parole, tanti allenamenti, contratti letti fino all’ultima riga. Ai giornalisti hai dato poco, al campo tutto.

| Rapporto | Positivo | Neutro | Negativo |
|---|---|---|---|
| Mister | Bertazzi tiene una tua foto nello spogliatoio, accanto alla campanella. | Bertazzi ti saluta con un cenno. Né amici né nemici: lavoro. | Bertazzi, quando sente il tuo nome, cambia argomento. |
| Rivale | Dario e tu, dal campetto alla finale: avversari in campo, amici a cena. | Dario ti fa i complimenti in pubblico. In privato, chissà. | Dario non ti ha ancora perdonato il campetto. Forse non lo farà mai. |
| Stampa | I giornali ti adorano: ogni tua frase diventa un titolo. | I giornali scrivono di te quando segni, e basta. | Per i giornali sei «quello che non parla». E ne sono offesi. |

Pulsanti: «Avanti» fra le battute, «Continua» per tornare in città.

## Scelte da confermare

- Nome del Rivale: **Dario Ferrante** (la spec proponeva Nico, ma in classifica c'è già Nico Barellino).
- Opinionista **Tino Moscardi**: il cognome è vicino a quello della fonte di C32; se troppo riconoscibile, alternativa: Tino Moscatelli o un nome inventato.
- Sfogo del Mister (C01): niente tedesco, niente insulto; resta la ripetizione del bersaglio («il ragazzo») e la grammatica spezzata, con una metafora nuova (l'ombrello in casa).
- Zero titoli (C03): la formula resta «zero», senza la parola storpiata della fonte.
- Campanella (C07): il suono è «dlin dlin», non quello della fonte.


## Scene aggiunte l'8 dicembre

Undici scene nuove, così ogni tappa della scala ne ha una (diciannove in tutto). Fonte dei contenuti: `scene-extra-proposta.md` (catalogo di cultura pop in `reports/Cultura pop calcio italiano.md`, righe indicate per scena). Testi riscritti nello stile delle prime otto; effetti come nella proposta. Fondali `trattoria` e `podium` e regia animata arrivano nei blocchi 9b e 9c: per ora riusano fondale e regia di una scena simile.

## 9. Consegna fatta, ma senza sorriso

Dopo: L’osservatore (`scout`) · Luogo: street · Parla: Aldo Bertazzi · Fonte: C15, «Il gol come una consegna», catalogo riga 72

**Prima battuta** (cambia con il rapporto Mister)

- **Mister ≥ 0:** Bertazzi indica la busta sul muretto. «Il pallone l’hai consegnato, ma senza un sorriso. Qui aspettavano la ricevuta e un grazie.»
- **Mister < 0:** Bertazzi indica la busta sul muretto, senza sorridere. «Il pallone l’hai consegnato, e basta. Qui aspettavano la ricevuta e un grazie, non il muso lungo.»

**Seconda battuta**

- Un cronista del giornalino si appoggia al muretto, penna in mano. Aspetta di sapere cosa scrivere di te.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «La consegna è di tutta la squadra» | Cuore (Bandiera) | Mister ▲ · Stampa ▼ | Bertazzi annuisce. Il cronista segna la frase e sbadiglia: la modestia, sul giornalino, non fa titolo. |
| «Il sorriso arriva con la prossima consegna» | Provocazione (Ribelle) | Mister ▼ · Stampa ▲ | Bertazzi ripiega la busta con calma. Il cronista ha già il titolo, e ti sorride per la prima volta. |
| «Prima sistemo il controllo, poi festeggio» | Mestiere (Professionista) | Stampa ▼ · Controllo +1 | Il cronista ripone il taccuino, senza una riga. Tu resti sul campetto col pallone, a sistemare il controllo. |

## 10. Nella foto entra solo la coppa

Dopo: Torneo del campetto (`street_cup`) · Luogo: street · Parla: Dario Ferrante · Fonte: C18, «La fotografia sotto la curva», catalogo riga 79

**Prima battuta**

- Dario allunga il telefono verso il muretto, a muso duro. «La coppa entra nella foto, il quartiere no. Chi lasciamo fuori?»

**Seconda battuta**

- Il quartiere si schiera dietro il muretto, tutti col sorriso pronto. Dario regge il telefono a braccio teso e aspetta.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «Pago le stampe, una per ciascuno» | Cuore (Bandiera) | Rivale ▲ · Soldi −10% del premio della tappa | Dario stringe il gruppo attorno alla coppa e prenota la prima copia. La foto, stavolta, li contiene tutti. |
| «Scatta mentre alzo la coppa sopra Dario» | Provocazione (Ribelle) | Rivale ▼ · Stampa ▲ | La foto gira nelle chat del quartiere. Dario ti abbassa il braccio, senza sorridere. |
| Niente posa, torni a lavorare sui piedi | Mestiere (Professionista) | Rivale ▼ · Dribbling +1 | Dario fotografa il tuo posto vuoto. Tu riparti a dribblare fra due bottiglie, mentre la foto resta incompleta. |

## 11. I calzettoni decidono la formazione

Dopo: Giovanili: esordio (`youth_1`) · Luogo: locker · Parla: Dario Ferrante · Fonte: C23, «I calzini portafortuna», catalogo riga 88

**Prima battuta** (cambia con il rapporto Rivale)

- **Rivale ≥ 0:** Dario appende due calzettoni rossi sopra la lavagna, ridendo. «Questi hanno già deciso la prossima formazione. Il Mister deve solo copiarla.»
- **Rivale < 0:** Dario appende due calzettoni rossi sopra la lavagna, senza guardarti. «Questi hanno già deciso la formazione. Il tuo nome, magari, lo cercano ancora.»

**Seconda battuta**

- Bertazzi entra e si ferma davanti ai calzettoni. Alza un sopracciglio, poi guarda te.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «Ne compro un paio anche al Mister» | Cuore (Bandiera) | Rivale ▲ · Soldi −10% del premio della tappa | Dario ride. Bertazzi infila i calzettoni nuovi nel cassetto dei ricambi, e non dice niente. |
| «Domani li indosso. Anche sulle mani.» | Provocazione (Ribelle) | Mister ▼ · Rivale ▲ | Dario applaude. Bertazzi libera la lavagna senza partecipare, con un’occhiata che pesa più di una multa. |
| Li riponi e prepari gli esercizi | Mestiere (Professionista) | Rivale ▼ · Passaggio +1 | Dario recupera i calzettoni, deluso. Bertazzi ti passa i coni: per oggi la formazione la decidono gli esercizi. |

## 12. Sole o nuvola, scegli tu

Dopo: Giovanili: derby (`youth_2`) · Luogo: locker · Parla: Aldo Bertazzi · Fonte: C09, «Il giudizio che alterna bene e male», catalogo riga 62

**Prima battuta** (cambia con il rapporto Mister)

- **Mister ≥ 0:** Bertazzi gira due cartelli, sole e nuvola. «Una giocata illumina, quella dopo serve l’ombrello. Quale dei due sei?»
- **Mister < 0:** Bertazzi gira due cartelli, sole e nuvola, senza sorridere. «Una giocata illumina, quella dopo serve l’ombrello. Con te non so mai cosa esce.»

**Seconda battuta**

- Un cronista del giornalino sbircia dalla porta, taccuino aperto. I due cartelli restano alzati.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «Guardiamole insieme, pago io la sala video» | Cuore (Bandiera) | Mister ▲ · Soldi −10% del premio della tappa | Bertazzi posa i cartelli e prende due sedie. Nella sala video, per una volta, il tempo è sereno. |
| «Mister, almeno con me cambia il tempo» | Provocazione (Ribelle) | Mister ▼ · Stampa ▲ | Il giornalino pubblica la battuta il giorno dopo. Bertazzi lascia esposta la nuvola. |
| Rivedi il primo controllo, senza interviste | Mestiere (Professionista) | Stampa ▼ · Controllo +1 | Il cronista esce con le pagine bianche. Tu ricominci dal movimento sbagliato, da solo. |

## 13. Collegamento in rima dal campo

Dopo: Provino in provincia (`pro_trial`) · Luogo: press · Parla: Tino Moscardi · Fonte: C35, «Il collegamento locale in rima», catalogo riga 108

**Prima battuta**

- Moscardi alza un microfono col filo. «Collegamento dal campo dei Cardi: qui arrivano scarponi e ripartono campioni. Salvemini, almeno il ragazzo me lo lasci parlare?»

**Seconda battuta**

- Moscardi ti avvicina il microfono. «Tre rime e un saluto, ragazzo. Il pubblico a casa non aspetta, e il provino neanche.»

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «Saluto chi mi accompagnava agli allenamenti» | Cuore (Bandiera) | Stampa ▲ · Soldi −10% del premio della tappa | Moscardi ti lascia parlare. Il saluto non era in scaletta e salta un piccolo compenso, ma in paese si commuovono. |
| «Prima il provino, poi il vostro teatrino» | Provocazione (Ribelle) | Stampa ▼ · Soldi +20% del premio della tappa | Moscardi chiude il collegamento in malo modo. Salvemini ti porta all’incontro promozionale, stavolta pagato. |
| «Tre domande tecniche, poi torno dal Mister» | Mestiere (Professionista) | Mister ▲ · Stampa ▼ | Salvemini controlla l’orologio. Moscardi rinuncia alla sua ultima rima, e il Mister, sentita la radio, apprezza. |

## 14. Lo scontrino arriva fino al pavimento

Dopo: Provincia: prima giornata (`pro_1`) · Luogo: trattoria · Parla: Gigi Salvemini · Fonte: C05, «Ambizioni e conto del ristorante», catalogo riga 58

**Prima battuta** (cambia con il rapporto Mister)

- **Mister ≥ 0:** Salvemini srotola uno scontrino fino al pavimento. «Hai ordinato una carriera europea. Per adesso il portafoglio arriva all’antipasto. Il Mister, almeno, ti ha offerto il caffè.»
- **Mister < 0:** Salvemini srotola uno scontrino fino al pavimento. «Hai ordinato una carriera europea. Per adesso il portafoglio arriva all’antipasto. Il caffè, il Mister, non te lo offre.»

**Seconda battuta**

- Bertazzi allunga il collo oltre lo scontrino. Intorno al tavolo i compagni aspettano di capire chi paga.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «Offro il primo giro alla squadra» | Cuore (Bandiera) | Mister ▲ · Soldi −20% del premio della tappa | Bertazzi chiama gli altri al tavolo. Salvemini raccoglie lo scontrino e non commenta. |
| «Pago col prossimo titolo, segni pure» | Provocazione (Ribelle) | Mister ▼ · Stampa ▲ | Salvemini paga davvero. La tua promessa finisce sul giornale locale, con tanto di cifra sbagliata. |
| «Salto il dolce, vado a tirare» | Mestiere (Professionista) | Stampa ▼ · Tiro +1 | Nessuno ti fa una domanda, nessuno scrive una riga. Il pomeriggio lavori sulle conclusioni, a stomaco quasi pieno. |

## 15. La stella sulla lavagna

Dopo: Provincia: scontro diretto (`pro_3`) · Luogo: locker · Parla: Aldo Bertazzi · Fonte: C06, «Forza e destino sulla lavagna», catalogo riga 59

**Prima battuta** (cambia con il rapporto Mister)

- **Mister ≥ 0:** Bertazzi collega col gesso una scarpa a una stella, sulla lavagna mobile. «La strada non si accorcia guardando in alto. Chi viene a spostare i coni?»
- **Mister < 0:** Bertazzi collega col gesso una scarpa a una stella, senza voltarsi. «La strada non si accorcia guardando in alto. I coni li sposti tu, o hai di meglio?»

**Seconda battuta**

- Dario, in tuta, aspetta accanto ai coni. Fuori dal cancello aspetta un cronista. Guarda la lavagna, poi guarda te.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «Li sposto con Dario, saltiamo l’intervista» | Cuore (Bandiera) | Rivale ▲ · Stampa ▼ | Dario prende metà dei coni. Il cronista, fuori dal cancello, riparte da solo. |
| «Mister, disegni anche dove parcheggeremo la coppa» | Provocazione (Ribelle) | Mister ▼ · Stampa ▲ | Dario fotografa la lavagna. Bertazzi cancella la stella col dorso della mano. |
| «Pago una seduta, lavoriamo sugli appoggi» | Mestiere (Professionista) | Mister ▲ · Soldi −20% del premio della tappa · Passaggio +1 | Bertazzi sostituisce lo slogan con tre movimenti da provare. Per oggi, i coni li sposta lui. |

## 16. Il piatto gira, la coppa resta

Dopo: Coppa di provincia (`province_cup`) · Luogo: trattoria · Parla: Dario Ferrante · Fonte: C14, «Lo sfottò col piatto di pasta», catalogo riga 71

**Prima battuta**

- Dario fa passare un piatto fumante accanto alla coppa. «Il trofeo resta lì, questo almeno gira. Al tuo prossimo avversario lasciamo qualcosa?»

**Seconda battuta**

- Salvemini tiene il telefono pronto, in cerca della foto giusta. I piatti girano fra i tavoli, la coppa guarda.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «Pago un tavolo anche per gli avversari» | Cuore (Bandiera) | Rivale ▲ · Soldi −20% del premio della tappa | Dario sposta la coppa per fare posto ai piatti. Gli avversari, al tavolo accanto, alzano il bicchiere. |
| «Fotografa: la coppa mangia prima di tutti» | Provocazione (Ribelle) | Rivale ▼ · Stampa ▲ | Salvemini inoltra la foto. Dario serve gli altri e non ti aspetta. |
| «Una foto per lo sponsor, poi mangiamo» | Mestiere (Professionista) | Stampa ▼ · Soldi +20% del premio della tappa | Arriva il compenso. Il cronista, arrivato tardi, trova soltanto piatti vuoti. |

## 17. La settima versione dello stesso passaggio

Dopo: Massima serie: big match (`top_2`) · Luogo: tv · Parla: Tino Moscardi · Fonte: C33, «Il replay che alimenta il dibattito infinito», catalogo riga 106

**Prima battuta** (cambia con il rapporto Stampa)

- **Stampa ≥ 0:** Moscardi ferma un’animazione tattica, già coperta di frecce. «Con questa spiegazione siamo alla settima versione dello stesso passaggio. All’ottava entra anche il cameraman.»
- **Stampa < 0:** Moscardi ferma un’animazione tattica coperta di frecce, e ti guarda storto. «Settima versione dello stesso passaggio, e dicono che lo sbagli tu. All’ottava entra anche il cameraman.»

**Seconda battuta**

- Bertazzi, seduto accanto, tiene il pennarello. La spia rossa è accesa: lo studio aspetta una tua mossa.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «Lasciamo spiegare al Mister, io ascolto» | Cuore (Bandiera) | Mister ▲ · Stampa ▼ | Bertazzi cancella sei frecce. Moscardi guarda il tempo rimasto, e tace per la prima volta. |
| «Disegno una freccia verso l’uscita» | Provocazione (Ribelle) | Mister ▼ · Stampa ▲ | Lo studio ride. Bertazzi chiude il pennarello e non ti guarda. |
| «Basta replay, provo quel passaggio domani» | Mestiere (Professionista) | Stampa ▼ · Passaggio +1 | Moscardi riparte senza di te. Il mattino dopo provi gli appoggi, finché il passaggio non esce. |

## 18. Manca solo la dedica

Dopo: Sfida scudetto (`title`) · Luogo: locker · Parla: Dario Ferrante · Fonte: C17, «La maglia con dedica», catalogo riga 78

**Prima battuta** (cambia con il rapporto Rivale)

- **Rivale ≥ 0:** Dario stende una maglia bianca accanto al trofeo. «Manca la dedica. Salvemini ha già trovato qualcuno disposto a riempirla.»
- **Rivale < 0:** Dario stende una maglia bianca accanto al trofeo, senza guardarti. «Manca la dedica. Salvemini ha già trovato chi la riempia, magari senza il tuo nome.»

**Seconda battuta**

- Salvemini sistema due pennarelli sul tavolo. Fuori, i fotografi aspettano che qualcuno firmi.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «Scrivo: per chi ci apriva il cancello» | Cuore (Bandiera) | Rivale ▲ · Soldi −10% del premio della tappa | Paghi la stampa. Dario chiama il custode e gli consegna la maglia di persona. |
| «Scrivo il mio nome, a lettere enormi» | Provocazione (Ribelle) | Rivale ▼ · Stampa ▲ | I fotografi si avvicinano. Dario lascia cadere il pennarello e si volta. |
| «Uno spazio allo sponsor, compenso alla firma» | Mestiere (Professionista) | Stampa ▼ · Soldi +20% del premio della tappa | Salvemini chiude l’accordo in un minuto. I cronisti rinunciano alla dedica personale e passano oltre. |

## 19. Il podio parla tre volte

Dopo: Finale mondiale (`final`) · Luogo: podium · Parla: Tino Moscardi · Fonte: C25, «Il titolo annunciato tre volte», catalogo riga 94

**Prima battuta** (cambia con il rapporto Stampa)

- **Stampa ≥ 0:** Moscardi annuncia tre volte la vittoria, mentre tre pannelli si accendono in fila. «La prima per chi è qui, la seconda per chi ascolta, la terza perché ancora non ci credo.»
- **Stampa < 0:** Moscardi annuncia tre volte la vittoria, mentre tre pannelli si accendono in fila. «La prima per chi è qui, la seconda per chi ascolta, la terza per chi dubitava. Voi sapete chi.»

**Seconda battuta**

- Sul podio salgono tutti: Bertazzi, Dario, Salvemini. I pannelli si spengono uno alla volta, le telecamere aspettano te.

| Risposta | Voce | Effetto | Reazione |
|---|---|---|---|
| «Mister, venga qui: questo posto è suo» | Cuore (Bandiera) | Mister ▲ · Stampa ▼ | Bertazzi sale e tiene la coppa con te. Le telecamere perdono il tuo primo piano, ma il Mister lo nota. |
| «Annuncia anche il secondo posto di Dario» | Provocazione (Ribelle) | Rivale ▼ · Stampa ▲ | Moscardi riprende fiato. Dario incrocia le braccia sotto il palco e non risponde. |
| «Pago una copia del trofeo per Dario» | Mestiere (Professionista) | Rivale ▲ · Soldi −20% del premio della tappa | Salvemini prende nota. Dario sale a reggere l’originale insieme a te, e per una volta non dice niente. |
