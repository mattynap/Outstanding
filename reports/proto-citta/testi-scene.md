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

