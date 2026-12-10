class_name StoryData
extends RefCounted
## Le scene della trama: dati e testi portati da proto-citta (story-content.ts, story.it.ts).

const CAST := {"rival": "Dario Ferrante", "coach": "Aldo Bertazzi", "agent": "Gigi Salvemini", "pundit": "Tino Moscardi"}

const SCENES: Array[Dictionary] = [
	{
		"id": "campetto", "after": "rival", "place": "street", "cast": ["rival"],
		"open_by": "", "second_by": "",
		"title": "Il campetto cambia padrone",
		"open": {"warm": "Dario ti lancia il pallone, a muso duro. «Il campetto è tuo, per ora. Ci rivediamo più in alto, e lassù non ti regalo niente.»", "cold": "Dario ti lancia il pallone, a muso duro. «Il campetto è tuo, per ora. Ci rivediamo più in alto, e lassù non ti regalo niente.»"},
		"second": {"warm": "Sul muretto un ragazzino riprende tutto con il telefono. Mezzo quartiere aspetta la tua mossa.", "cold": "Sul muretto un ragazzino riprende tutto con il telefono. Mezzo quartiere aspetta la tua mossa."},
		"choices": [
			{"voice": "heart", "label": "Paghi la pizza a tutto il campetto", "reaction": "Dario prende la fetta più grande. «Così mi togli tutta la rabbia. La pizza la accetto, la rivincita resta.»", "bonds": {"rival":1}, "money_share": -0.3},
			{"voice": "rebel", "label": "Fai il balletto davanti al telefono", "reaction": "Il video gira in tutto il quartiere prima di cena. Dario lo guarda due volte e non ride. «Segnatelo, questo giorno.»", "bonds": {"rival":-1,"press":1}},
			{"voice": "pro", "label": "Resti a palleggiare fino al buio", "reaction": "Il ragazzino spegne il telefono: «Che noia.» Dario se ne va senza voltarsi. Tu fai cento palleggi, poi altri cento.", "bonds": {"press":-1}, "skill": "control"},
		],
	},
	{
		"id": "delivery", "after": "scout", "place": "street", "cast": ["coach"],
		"open_by": "coach", "second_by": "",
		"title": "Consegna fatta, ma senza sorriso",
		"open": {"warm": "Bertazzi indica la busta sul muretto. «Il pallone l’hai consegnato, ma senza un sorriso. Qui aspettavano la ricevuta e un grazie.»", "cold": "Bertazzi indica la busta sul muretto, senza sorridere. «Il pallone l’hai consegnato, e basta. Qui aspettavano la ricevuta e un grazie, non il muso lungo.»"},
		"second": {"warm": "Una cronista del giornalino si appoggia al muretto, penna in mano. Aspetta di sapere cosa scrivere di te.", "cold": "Una cronista del giornalino si appoggia al muretto, penna in mano. Aspetta di sapere cosa scrivere di te."},
		"choices": [
			{"voice": "heart", "label": "«La consegna è di tutta la squadra»", "reaction": "Bertazzi annuisce. La cronista segna la frase e sbadiglia: la modestia, sul giornalino, non fa titolo.", "bonds": {"coach":1,"press":-1}},
			{"voice": "rebel", "label": "«Il sorriso arriva con la prossima consegna»", "reaction": "Bertazzi ripiega la busta con calma. La cronista ha già il titolo, e ti sorride per la prima volta.", "bonds": {"coach":-1,"press":1}},
			{"voice": "pro", "label": "«Prima sistemo il controllo, poi festeggio»", "reaction": "La cronista ripone il taccuino, senza una riga. Tu resti sul campetto col pallone, a sistemare il controllo.", "bonds": {"press":-1}, "skill": "control"},
		],
	},
	{
		"id": "selfie", "after": "street_cup", "place": "street", "cast": ["rival"],
		"open_by": "", "second_by": "",
		"title": "Nella foto entra solo la coppa",
		"open": {"warm": "Dario allunga il telefono verso il muretto, a muso duro. «La coppa entra nella foto, il quartiere no. Chi lasciamo fuori?»", "cold": "Dario allunga il telefono verso il muretto, a muso duro. «La coppa entra nella foto, il quartiere no. Chi lasciamo fuori?»"},
		"second": {"warm": "Il quartiere si schiera dietro il muretto, tutti col sorriso pronto. Dario regge il telefono a braccio teso e aspetta.", "cold": "Il quartiere si schiera dietro il muretto, tutti col sorriso pronto. Dario regge il telefono a braccio teso e aspetta."},
		"choices": [
			{"voice": "heart", "label": "«Pago le stampe, una per ciascuno»", "reaction": "Dario stringe il gruppo attorno alla coppa e prenota la prima copia. La foto, stavolta, li contiene tutti.", "bonds": {"rival":1}, "money_share": -0.1},
			{"voice": "rebel", "label": "«Scatta mentre alzo la coppa sopra Dario»", "reaction": "La foto gira nelle chat del quartiere. Dario ti abbassa il braccio, senza sorridere.", "bonds": {"rival":-1,"press":1}},
			{"voice": "pro", "label": "Niente posa, torni a lavorare sui piedi", "reaction": "Dario fotografa il tuo posto vuoto. Tu riparti a dribblare fra due bottiglie, mentre la foto resta incompleta.", "bonds": {"rival":-1}, "skill": "dribbling"},
		],
	},
	{
		"id": "bell", "after": "youth_trial", "place": "locker", "cast": ["coach"],
		"open_by": "rival", "second_by": "",
		"title": "Il Mister suona la sveglia",
		"open": {"warm": "Bertazzi ti suona una campanella sotto il naso. «Dlin dlin! Il tuo amico Ferrante ha fatto il provino dopo di te ed è già in campo. Tu sei ancora sul pullman?»", "cold": "Bertazzi ti suona una campanella sotto il naso. «Dlin dlin! Ferrante, quello che non ti saluta più, corre da un’ora. Tu dormi in piedi?»"},
		"second": {"warm": "La campanella trilla ancora. I compagni si voltano verso di te. Il Mister aspetta, il braccio alzato.", "cold": "La campanella trilla ancora. I compagni si voltano verso di te. Il Mister aspetta, il braccio alzato."},
		"choices": [
			{"voice": "heart", "label": "Sorridi: «Sveglio, Mister!»", "reaction": "Bertazzi annuisce, soddisfatto. Il cronista del giornalino locale sbadiglia: «Il solito bravo ragazzo. Niente titolo.»", "bonds": {"coach":1,"press":-1}},
			{"voice": "rebel", "label": "Suoni anche tu: «Dlin dlon, Mister!»", "reaction": "Lo spogliatoio scoppia a ridere. Bertazzi no. «Domani la campanella la porti tu. Alle sei.» Il giornalino ha già il titolo.", "bonds": {"coach":-1,"press":1}},
			{"voice": "pro", "label": "Paghi la multa e recuperi in allenamento", "reaction": "Bertazzi intasca la multa. «Il ritardo si paga. La testa, invece, me la porti gratis.» Resti un’ora a lavorare sul controllo di palla.", "bonds": {}, "money_share": -0.2, "skill": "control"},
		],
	},
	{
		"id": "socks", "after": "youth_1", "place": "locker", "cast": ["rival","coach"],
		"open_by": "rival", "second_by": "",
		"title": "I calzettoni decidono la formazione",
		"open": {"warm": "Dario appende due calzettoni rossi sopra la lavagna, ridendo. «Questi hanno già deciso la prossima formazione. Il Mister deve solo copiarla.»", "cold": "Dario appende due calzettoni rossi sopra la lavagna, senza guardarti. «Questi hanno già deciso la formazione. Il tuo nome, magari, lo cercano ancora.»"},
		"second": {"warm": "Bertazzi entra e si ferma davanti ai calzettoni. Alza un sopracciglio, poi guarda te.", "cold": "Bertazzi entra e si ferma davanti ai calzettoni. Alza un sopracciglio, poi guarda te."},
		"choices": [
			{"voice": "heart", "label": "«Ne compro un paio anche al Mister»", "reaction": "Dario ride. Bertazzi infila i calzettoni nuovi nel cassetto dei ricambi, e non dice niente.", "bonds": {"rival":1}, "money_share": -0.1},
			{"voice": "rebel", "label": "«Domani li indosso. Anche sulle mani.»", "reaction": "Dario applaude. Bertazzi libera la lavagna senza partecipare, con un’occhiata che pesa più di una multa.", "bonds": {"rival":1,"coach":-1}},
			{"voice": "pro", "label": "Li riponi e prepari gli esercizi", "reaction": "Dario recupera i calzettoni, deluso. Bertazzi ti passa i coni: per oggi la formazione la decidono gli esercizi.", "bonds": {"rival":-1}, "skill": "passing"},
		],
	},
	{
		"id": "switch", "after": "youth_2", "place": "locker", "cast": ["coach"],
		"open_by": "coach", "second_by": "",
		"title": "Sole o nuvola, scegli tu",
		"open": {"warm": "Bertazzi gira due cartelli, sole e nuvola. «Una giocata illumina, quella dopo serve l’ombrello. Quale dei due sei?»", "cold": "Bertazzi gira due cartelli, sole e nuvola, senza sorridere. «Una giocata illumina, quella dopo serve l’ombrello. Con te non so mai cosa esce.»"},
		"second": {"warm": "Una cronista del giornalino sbircia dalla porta, taccuino aperto. I due cartelli restano alzati.", "cold": "Una cronista del giornalino sbircia dalla porta, taccuino aperto. I due cartelli restano alzati."},
		"choices": [
			{"voice": "heart", "label": "«Guardiamole insieme, pago io la sala video»", "reaction": "Bertazzi posa i cartelli e prende due sedie. Nella sala video, per una volta, il tempo è sereno.", "bonds": {"coach":1}, "money_share": -0.1},
			{"voice": "rebel", "label": "«Mister, almeno con me cambia il tempo»", "reaction": "Il giornalino pubblica la battuta il giorno dopo. Bertazzi lascia esposta la nuvola.", "bonds": {"coach":-1,"press":1}},
			{"voice": "pro", "label": "Rivedi il primo controllo, senza interviste", "reaction": "La cronista esce con le pagine bianche. Tu ricominci dal movimento sbagliato, da solo.", "bonds": {"press":-1}, "skill": "control"},
		],
	},
	{
		"id": "contract", "after": "youth_cup", "place": "locker", "cast": ["agent"],
		"open_by": "coach", "second_by": "",
		"title": "Primo contratto: firmi o aspetti?",
		"open": {"warm": "Salvemini sventola un foglio. «Il tuo Mister ti vuole qui e lo dice a tutti. Firma pure, se ti basta. Io avrei altre due telefonate.»", "cold": "Salvemini sventola un foglio. «Il Mister ti fa firmare perché deve, non perché ti ama. Io ho altre due telefonate. Che facciamo?»"},
		"second": {"warm": "Sul tavolo c’è una penna. Nel corridoio, un cronista con il taccuino aperto aspetta una frase.", "cold": "Sul tavolo c’è una penna. Nel corridoio, un cronista con il taccuino aperto aspetta una frase."},
		"choices": [
			{"voice": "heart", "label": "Firmi subito, paghi la fretta al procuratore", "reaction": "Salvemini sospira. «Bravo ragazzo. La mia parte me la dai lo stesso, di tasca tua.» Fuori dalla porta, il Mister ti batte una pacca.", "bonds": {"coach":1}, "money_share": -0.3},
			{"voice": "rebel", "label": "Fai aspettare tutti per l’offerta grossa", "reaction": "Due giorni di silenzio, poi arriva l’offerta grossa. Salvemini balla nel corridoio. Il Mister legge la notizia sul giornale e non ti chiama.", "bonds": {"coach":-1}, "money_share": 1},
			{"voice": "pro", "label": "Tratti clausola per clausola, zero dichiarazioni", "reaction": "Firmi alla terza bozza. Il cronista aspetta due ore e se ne va senza una riga. Salvemini ti stringe la mano: «Mi piaci. Sei noioso.»", "bonds": {"press":-1}, "money_share": 0.4},
		],
	},
	{
		"id": "connection", "after": "pro_trial", "place": "press", "cast": ["pundit","agent"],
		"open_by": "", "second_by": "",
		"title": "Collegamento in rima dal campo",
		"open": {"warm": "Moscardi alza un microfono col filo. «Collegamento dal campo dei Cardi: qui arrivano scarponi e ripartono campioni. Salvemini, almeno il ragazzo me lo lasci parlare?»", "cold": "Moscardi alza un microfono col filo. «Collegamento dal campo dei Cardi: qui arrivano scarponi e ripartono campioni. Salvemini, almeno il ragazzo me lo lasci parlare?»"},
		"second": {"warm": "Moscardi ti avvicina il microfono. «Tre rime e un saluto, ragazzo. Il pubblico a casa non aspetta, e il provino neanche.»", "cold": "Moscardi ti avvicina il microfono. «Tre rime e un saluto, ragazzo. Il pubblico a casa non aspetta, e il provino neanche.»"},
		"choices": [
			{"voice": "heart", "label": "«Saluto chi mi accompagnava agli allenamenti»", "reaction": "Moscardi ti lascia parlare. Il saluto va lungo e salta un piccolo compenso, ma in paese si commuovono.", "bonds": {"press":1}, "money_share": -0.1},
			{"voice": "rebel", "label": "«Prima il provino, poi il vostro teatrino»", "reaction": "Moscardi chiude il collegamento in malo modo. Salvemini ti porta all’incontro promozionale, stavolta pagato.", "bonds": {"press":-1}, "money_share": 0.2},
			{"voice": "pro", "label": "«Tre domande tecniche, poi torno dal Mister»", "reaction": "Salvemini controlla l’orologio. Moscardi rinuncia alla sua ultima rima, e il Mister, sentita la radio, apprezza.", "bonds": {"coach":1,"press":-1}},
		],
	},
	{
		"id": "receipt", "after": "pro_1", "place": "trattoria", "cast": ["agent","coach"],
		"open_by": "coach", "second_by": "",
		"title": "Lo scontrino arriva fino al pavimento",
		"open": {"warm": "Salvemini srotola uno scontrino fino al pavimento. «Hai ordinato una carriera europea. Per adesso il portafoglio arriva all’antipasto. Il Mister, almeno, ti ha offerto il caffè.»", "cold": "Salvemini srotola uno scontrino fino al pavimento. «Hai ordinato una carriera europea. Per adesso il portafoglio arriva all’antipasto. Il caffè, il Mister, non te lo offre.»"},
		"second": {"warm": "Bertazzi allunga il collo oltre lo scontrino. Intorno al tavolo i compagni aspettano di capire chi paga.", "cold": "Bertazzi allunga il collo oltre lo scontrino. Intorno al tavolo i compagni aspettano di capire chi paga."},
		"choices": [
			{"voice": "heart", "label": "«Offro il primo giro alla squadra»", "reaction": "Bertazzi chiama gli altri al tavolo. Salvemini raccoglie lo scontrino e non commenta.", "bonds": {"coach":1}, "money_share": -0.2},
			{"voice": "rebel", "label": "«Pago col prossimo titolo, segni pure»", "reaction": "Salvemini paga davvero. La tua promessa finisce sul giornale locale, con tanto di cifra sbagliata.", "bonds": {"coach":-1,"press":1}},
			{"voice": "pro", "label": "«Salto il dolce, vado a tirare»", "reaction": "Nessuno ti fa una domanda, nessuno scrive una riga. Il pomeriggio lavori sulle conclusioni, a stomaco quasi pieno.", "bonds": {"press":-1}, "skill": "shooting"},
		],
	},
	{
		"id": "outburst", "after": "pro_2", "place": "press", "cast": ["coach"],
		"open_by": "coach", "second_by": "",
		"title": "Il Mister esplode in sala stampa",
		"open": {"warm": "Bertazzi batte il pugno, il microfono salta. «Scrivete che il ragazzo è lento? Il ragazzo corre! Il ragazzo tre ore di pullman! Basta. No, non basta!»", "cold": "Bertazzi batte il pugno, il microfono salta. «Chi sbaglia? Il ragazzo! Chi non torna? Il ragazzo! Il ragazzo è come ombrello in casa: non serve!»"},
		"second": {"warm": "I flash partono tutti insieme. I cronisti si girano verso di te. Il microfono è ancora acceso.", "cold": "I flash partono tutti insieme. I cronisti si girano verso di te. Il microfono è ancora acceso."},
		"choices": [
			{"voice": "heart", "label": "Ti prendi la colpa e la multa", "reaction": "Bertazzi si asciuga la fronte. «Sei un uomo. Gli altri, chiacchiere.» La multa della federazione arriva lo stesso, con il tuo nome sopra.", "bonds": {"coach":1}, "money_share": -0.3},
			{"voice": "rebel", "label": "Prendi il microfono e rispondi tu", "reaction": "Batti anche tu il pugno sul tavolo. Il video fa il giro della provincia, i cronisti applaudono. Bertazzi esce sbattendo la porta.", "bonds": {"coach":-1,"press":1}},
			{"voice": "pro", "label": "Esci e vai a tirare in porta", "reaction": "Lasci la sala tra i flash e tiri in porta fino a sera, da solo. Il giorno dopo il giornale titola: «Muto e permaloso».", "bonds": {"press":-1}, "skill": "shooting"},
		],
	},
	{
		"id": "chalk", "after": "pro_3", "place": "locker", "cast": ["coach","rival"],
		"open_by": "coach", "second_by": "",
		"title": "La stella sulla lavagna",
		"open": {"warm": "Bertazzi collega col gesso una scarpa a una stella, sulla lavagna mobile. «La strada non si accorcia guardando in alto. Chi viene a spostare i coni?»", "cold": "Bertazzi collega col gesso una scarpa a una stella, senza voltarsi. «La strada non si accorcia guardando in alto. I coni li sposti tu, o hai di meglio?»"},
		"second": {"warm": "Dario, in tuta, è già accanto ai coni. Fuori dal cancello c’è un cronista: guarda la lavagna, poi guarda te.", "cold": "Dario, in tuta, è già accanto ai coni. Fuori dal cancello c’è un cronista: guarda la lavagna, poi guarda te."},
		"choices": [
			{"voice": "heart", "label": "«Li sposto con Dario, saltiamo l’intervista»", "reaction": "Dario prende metà dei coni. Il cronista, fuori dal cancello, riparte da solo.", "bonds": {"rival":1,"press":-1}},
			{"voice": "rebel", "label": "«Mister, disegni anche dove parcheggeremo la coppa»", "reaction": "Dario fotografa la lavagna. Bertazzi cancella la stella col dorso della mano.", "bonds": {"coach":-1,"press":1}},
			{"voice": "pro", "label": "«Pago una seduta, lavoriamo sugli appoggi»", "reaction": "Bertazzi sostituisce lo slogan con tre movimenti da provare. Per oggi, i coni li sposta lui.", "bonds": {"coach":1}, "money_share": -0.2, "skill": "passing"},
		],
	},
	{
		"id": "pasta", "after": "province_cup", "place": "trattoria", "cast": ["rival","agent"],
		"open_by": "", "second_by": "",
		"title": "Il piatto gira, la coppa resta",
		"open": {"warm": "Dario fa passare un piatto fumante accanto alla coppa. «Il trofeo resta lì, questo almeno gira. Al tuo prossimo avversario lasciamo qualcosa?»", "cold": "Dario fa passare un piatto fumante accanto alla coppa. «Il trofeo resta lì, questo almeno gira. Al tuo prossimo avversario lasciamo qualcosa?»"},
		"second": {"warm": "Salvemini tiene il telefono pronto, in cerca della foto giusta. I piatti girano fra i tavoli, la coppa guarda.", "cold": "Salvemini tiene il telefono pronto, in cerca della foto giusta. I piatti girano fra i tavoli, la coppa guarda."},
		"choices": [
			{"voice": "heart", "label": "«Pago un tavolo anche per gli avversari»", "reaction": "Dario sposta la coppa per fare posto ai piatti. Gli avversari, al tavolo accanto, alzano il bicchiere.", "bonds": {"rival":1}, "money_share": -0.2},
			{"voice": "rebel", "label": "«Fotografa: la coppa mangia prima di tutti»", "reaction": "Salvemini inoltra la foto. Dario serve gli altri e non ti aspetta.", "bonds": {"rival":-1,"press":1}},
			{"voice": "pro", "label": "«Una foto per lo sponsor, poi mangiamo»", "reaction": "Arriva il compenso. Il cronista, arrivato tardi, trova soltanto piatti vuoti.", "bonds": {"press":-1}, "money_share": 0.2},
		],
	},
	{
		"id": "zero", "after": "top_1", "place": "tv", "cast": ["rival"],
		"open_by": "rival", "second_by": "",
		"title": "Zero titoli in massima serie",
		"open": {"warm": "In TV Dario conta sulle dita, ridendo. «Il mio amico? Campetto, primavera, provincia: coppette. Titoli in massima serie? Zero. Lo dico con affetto.»", "cold": "In TV Dario mostra il pugno chiuso, nessun dito alzato. «Titoli in massima serie: zero. Le coppette di provincia non contano, le vince anche mio cugino.»"},
		"second": {"warm": "Il conduttore si gira verso di te, in collegamento. «Vuoi rispondere in diretta?»", "cold": "Il conduttore si gira verso di te, in collegamento. «Vuoi rispondere in diretta?»"},
		"choices": [
			{"voice": "heart", "label": "Ridi: «Per ora ha ragione lui»", "reaction": "Dario ride con te, in diretta. «Ci vediamo alla prima coppa vera.» Il conduttore guarda l’orologio: niente lite, niente ascolti.", "bonds": {"rival":1,"press":-1}},
			{"voice": "rebel", "label": "Rispondi: «Tu, meno di zero»", "reaction": "Lo studio esplode, il conduttore si frega le mani. Dario smette di sorridere. «Ne riparliamo in campo. Contale bene, le dita.»", "bonds": {"rival":-1,"press":1}},
			{"voice": "pro", "label": "Stacchi il collegamento e paghi la penale", "reaction": "Togli l’auricolare e lasci la sedia vuota. La rete ti manda il conto del collegamento saltato. Nessuno parla della tua risposta: non c’è. La sera ti alleni e il controllo migliora.", "bonds": {}, "money_share": -0.2, "skill": "control"},
		],
	},
	{
		"id": "replay", "after": "top_2", "place": "tv", "cast": ["pundit","coach"],
		"open_by": "press", "second_by": "",
		"title": "La settima versione dello stesso passaggio",
		"open": {"warm": "Moscardi ferma un’animazione tattica, già coperta di frecce. «Con questa spiegazione siamo alla settima versione dello stesso passaggio. All’ottava entra anche il cameraman.»", "cold": "Moscardi ferma un’animazione tattica coperta di frecce, e ti guarda storto. «Settima versione dello stesso passaggio, e dicono che lo sbagli tu. All’ottava entra anche il cameraman.»"},
		"second": {"warm": "Bertazzi, seduto accanto, tiene il pennarello. La spia rossa è accesa: lo studio aspetta una tua mossa.", "cold": "Bertazzi, seduto accanto, tiene il pennarello. La spia rossa è accesa: lo studio aspetta una tua mossa."},
		"choices": [
			{"voice": "heart", "label": "«Lasciamo spiegare al Mister, io ascolto»", "reaction": "Bertazzi cancella sei frecce. Moscardi guarda il tempo rimasto, e tace per la prima volta.", "bonds": {"coach":1,"press":-1}},
			{"voice": "rebel", "label": "«Disegno una freccia verso l’uscita»", "reaction": "Lo studio ride. Bertazzi chiude il pennarello e non ti guarda.", "bonds": {"press":1,"coach":-1}},
			{"voice": "pro", "label": "«Basta replay, provo quel passaggio domani»", "reaction": "Moscardi riparte senza di te. Il mattino dopo provi gli appoggi, finché il passaggio non esce.", "bonds": {"press":-1}, "skill": "passing"},
		],
	},
	{
		"id": "pendulum", "after": "top_3", "place": "tv", "cast": ["pundit"],
		"open_by": "press", "second_by": "",
		"title": "Campione o no? Decide il pendolino",
		"open": {"warm": "Moscardi solleva il pendolino e socchiude gli occhi. «Il pendolino non sbaglia mai. Dice: campione. Anzi, aspettate. Sta ancora pensando.»", "cold": "Moscardi solleva il pendolino, sopracciglio alto. «Campione o meteora? Gira, gira… gira verso meteora. Lo dice lui, eh. Io riferisco.»"},
		"second": {"warm": "Il pendolino oscilla piano. Lo studio trattiene il fiato. Il conduttore ti porge il microfono.", "cold": "Il pendolino oscilla piano. Lo studio trattiene il fiato. Il conduttore ti porge il microfono."},
		"choices": [
			{"voice": "heart", "label": "Stai al gioco e soffi sul pendolino", "reaction": "Soffi, e il pendolino gira come una trottola. Moscardi si commuove: «Campionissimo!» Il Mister, a casa, spegne la TV.", "bonds": {"press":1,"coach":-1}},
			{"voice": "rebel", "label": "Fai pubblicità allo sponsor, in diretta", "reaction": "Mostri le scarpe alla telecamera e reciti lo slogan. Lo sponsor ti paga il bonus. Moscardi posa il pendolino, offeso a vita.", "bonds": {"press":-1}, "money_share": 0.5},
			{"voice": "pro", "label": "Parli solo della prossima partita", "reaction": "Tre frasi fatte e un «vediamo domenica». Moscardi ripone il pendolino, deluso. Il Mister ti manda un pollice in su.", "bonds": {"coach":1,"press":-1}},
		],
	},
	{
		"id": "dedication", "after": "title", "place": "locker", "cast": ["rival","agent"],
		"open_by": "rival", "second_by": "",
		"title": "Manca solo la dedica",
		"open": {"warm": "Dario stende una maglia bianca accanto al trofeo. «Manca la dedica. Salvemini ha già trovato qualcuno disposto a riempirla.»", "cold": "Dario stende una maglia bianca accanto al trofeo, senza guardarti. «Manca la dedica. Salvemini ha già trovato chi la riempia, magari senza il tuo nome.»"},
		"second": {"warm": "Salvemini sistema due pennarelli sul tavolo. Fuori, i fotografi aspettano che qualcuno firmi.", "cold": "Salvemini sistema due pennarelli sul tavolo. Fuori, i fotografi aspettano che qualcuno firmi."},
		"choices": [
			{"voice": "heart", "label": "«Scrivo: per chi ci apriva il cancello»", "reaction": "Paghi la stampa. Dario chiama il custode e gli consegna la maglia di persona.", "bonds": {"rival":1}, "money_share": -0.1},
			{"voice": "rebel", "label": "«Scrivo il mio nome, a lettere enormi»", "reaction": "I fotografi si avvicinano. Dario lascia cadere il pennarello e si volta.", "bonds": {"rival":-1,"press":1}},
			{"voice": "pro", "label": "«Uno spazio allo sponsor, compenso alla firma»", "reaction": "Salvemini chiude l’accordo in un minuto. I cronisti rinunciano alla dedica personale e passano oltre.", "bonds": {"press":-1}, "money_share": 0.2},
		],
	},
	{
		"id": "airport", "after": "continental", "place": "airport", "cast": ["agent"],
		"open_by": "coach", "second_by": "",
		"title": "Mille sciarpe agli arrivi, e tu?",
		"open": {"warm": "Salvemini guarda l’orologio. «Il Mister ha chiamato tre volte: vuole che resti. Agli arrivi ci sono mille tifosi. E io ho un’offerta sul telefono.»", "cold": "Salvemini guarda l’orologio. «Il Mister non ha chiamato, e sai perché. Agli arrivi ti aspettano mille sciarpe. Io ho un’offerta più grossa sul telefono.»"},
		"second": {"warm": "La tua valigia gira sul nastro, da sola. Oltre la porta a vetri, la folla canta il tuo nome.", "cold": "La tua valigia gira sul nastro, da sola. Oltre la porta a vetri, la folla canta il tuo nome."},
		"choices": [
			{"voice": "heart", "label": "Esci agli arrivi: resti qui", "reaction": "Le porte si aprono e la folla ti sommerge di sciarpe. Salvemini ti porge il conto della penale: «Il cuore costa, campione.»", "bonds": {"coach":1,"press":1}, "money_share": -0.6},
			{"voice": "rebel", "label": "Prendi l’altro volo, quello più ricco", "reaction": "Sali sull’altro aereo. Agli arrivi la folla aspetta fino a sera, poi arrotola le sciarpe. Il Mister lo scopre dal telegiornale.", "bonds": {"coach":-1,"press":-1}, "money_share": 1},
			{"voice": "pro", "label": "Resti e tratti il rinnovo, senza interviste", "reaction": "Resti in città e chiudi il rinnovo in una stanza senza finestre. Agli arrivi fotografano la tua valigia vuota. I giornali non te lo perdonano.", "bonds": {"press":-1}, "money_share": 0.5},
		],
	},
	{
		"id": "tunnel", "after": "world_cup", "place": "tunnel", "cast": ["rival","coach"],
		"open_by": "coach", "second_by": "rival",
		"title": "Faccia a faccia nel tunnel",
		"open": {"warm": "Bertazzi ti sistema il colletto. «Una volta ti ho svegliato con una campanella. Stasera, in finale, la suoni tu. Va’ e sveglia il mondo.»", "cold": "Bertazzi non ti guarda. «Abbiamo litigato spesso, io e te. Stasera non conta. Fammi vedere che avevi ragione tu.»"},
		"second": {"warm": "Dario ti aspetta in fondo al tunnel, con l’altra maglia. «Dal campetto a qui, tutti e due. Comunque vada, dopo si cena insieme.»", "cold": "Dario ti sbarra il passo nel tunnel. «Te lo ricordi il campetto? Io sì, tutti i giorni. Stasera me lo riprendo.»"},
		"choices": [
			{"voice": "heart", "label": "Abbracci Dario prima di entrare", "reaction": "Vi abbracciate davanti alle telecamere. Bertazzi sbuffa: «In finale ci si abbraccia dopo, non prima.» Dario ride: «Ci vediamo dall’altra parte.»", "bonds": {"rival":1,"coach":-1}},
			{"voice": "rebel", "label": "Gli dici: «Stasera conta i miei titoli»", "reaction": "Le telecamere prendono tutto: domani è il titolo di ogni giornale. Dario si gira senza una parola e stringe i pugni.", "bonds": {"rival":-1,"press":1}},
			{"voice": "pro", "label": "Lo ignori e ripassi i rigori", "reaction": "Passi oltre come se non ci fosse. Calci dieci rigori a mente, tutti nell’angolo. Dario ti guarda le spalle, offeso.", "bonds": {"rival":-1}, "skill": "shooting"},
		],
	},
	{
		"id": "echo", "after": "final", "place": "podium", "cast": ["pundit","coach","rival","agent"],
		"open_by": "press", "second_by": "",
		"title": "Il podio parla tre volte",
		"open": {"warm": "Moscardi annuncia tre volte la vittoria, mentre tre pannelli si accendono in fila. «La prima per chi è qui, la seconda per chi ascolta, la terza perché ancora non ci credo.»", "cold": "Moscardi annuncia tre volte la vittoria, mentre tre pannelli si accendono in fila. «La prima per chi è qui, la seconda per chi ascolta, la terza per chi dubitava. Voi sapete chi.»"},
		"second": {"warm": "Sul podio salgono tutti: Bertazzi, Dario, Salvemini. I pannelli si spengono uno alla volta, le telecamere aspettano te.", "cold": "Sul podio salgono tutti: Bertazzi, Dario, Salvemini. I pannelli si spengono uno alla volta, le telecamere aspettano te."},
		"choices": [
			{"voice": "heart", "label": "«Mister, venga qui: questo posto è suo»", "reaction": "Bertazzi sale e tiene la coppa con te. Le telecamere perdono il tuo primo piano, ma il Mister lo nota.", "bonds": {"coach":1,"press":-1}},
			{"voice": "rebel", "label": "«Tino, annunciane una anche per Dario»", "reaction": "Moscardi riprende fiato. Dario, sul secondo gradino, incrocia le braccia e non risponde.", "bonds": {"press":1,"rival":-1}},
			{"voice": "pro", "label": "«Pago una copia del trofeo per Dario»", "reaction": "Salvemini prende nota. Dario sale a reggere l’originale insieme a te, e per una volta non dice niente.", "bonds": {"rival":1}, "money_share": -0.2},
		],
	},
]


static func by_id(id: String) -> Dictionary:
	for scene in SCENES:
		if scene["id"] == id:
			return scene
	return {}


static func after(stage_id: String) -> Dictionary:
	for scene in SCENES:
		if scene["after"] == stage_id:
			return scene
	return {}
