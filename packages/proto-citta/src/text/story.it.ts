import type { BondId, CastId, SceneId, Voice } from '../sim/career/story-content';

/** Battuta unica, o due versioni scelte dal segno del rapporto (`warm` se ≥ 0). */
export type Line = string | { warm: string; cold: string };

export interface SceneText {
  title: string;
  open: Line;
  second?: Line;
  /** Sempre nell'ordine [heart, rebel, pro], come le scelte in `SCENES`. */
  choices: [string, string, string];
  reactions: [string, string, string];
}

export const CAST_TEXT: Record<CastId, string> = {
  rival: 'Dario Ferrante',
  coach: 'Aldo Bertazzi',
  agent: 'Gigi Salvemini',
  pundit: 'Tino Moscardi',
};

// Le cifre degli effetti dipendono dal premio della tappa: nei testi mai un numero di soldi.
export const STORY_TEXT: Record<SceneId, SceneText> = {
  campetto: {
    title: 'Il campetto cambia padrone',
    open: 'Dario ti lancia il pallone, a muso duro. «Il campetto è tuo, per ora. Ci rivediamo più in alto, e lassù non ti regalo niente.»',
    second:
      'Sul muretto un ragazzino riprende tutto con il telefono. Mezzo quartiere aspetta la tua mossa.',
    choices: [
      'Paghi la pizza a tutto il campetto',
      'Fai il balletto davanti al telefono',
      'Resti a palleggiare fino al buio',
    ],
    reactions: [
      'Dario prende la fetta più grande. «Così mi togli tutta la rabbia. La pizza la accetto, la rivincita resta.»',
      'Il video gira in tutto il quartiere prima di cena. Dario lo guarda due volte e non ride. «Segnatelo, questo giorno.»',
      'Il ragazzino spegne il telefono: «Che noia.» Dario se ne va senza voltarsi. Tu fai cento palleggi, poi altri cento.',
    ],
  },
  delivery: {
    title: 'Consegna fatta, ma senza sorriso',
    open: {
      warm: 'Bertazzi indica la busta sul muretto. «Il pallone l’hai consegnato, ma senza un sorriso. Qui aspettavano la ricevuta e un grazie.»',
      cold: 'Bertazzi indica la busta sul muretto, senza sorridere. «Il pallone l’hai consegnato, e basta. Qui aspettavano la ricevuta e un grazie, non il muso lungo.»',
    },
    second: 'Un cronista del giornalino si appoggia al muretto, penna in mano. Aspetta di sapere cosa scrivere di te.',
    choices: [
      '«La consegna è di tutta la squadra»',
      '«Il sorriso arriva con la prossima consegna»',
      '«Prima sistemo il controllo, poi festeggio»',
    ],
    reactions: [
      'Bertazzi annuisce. Il cronista segna la frase e sbadiglia: la modestia, sul giornalino, non fa titolo.',
      'Bertazzi ripiega la busta con calma. Il cronista ha già il titolo, e ti sorride per la prima volta.',
      'Il cronista ripone il taccuino, senza una riga. Tu resti sul campetto col pallone, a sistemare il controllo.',
    ],
  },
  selfie: {
    title: 'Nella foto entra solo la coppa',
    open: 'Dario allunga il telefono verso il muretto, a muso duro. «La coppa entra nella foto, il quartiere no. Chi lasciamo fuori?»',
    second: 'Il quartiere si schiera dietro il muretto, tutti col sorriso pronto. Dario regge il telefono a braccio teso e aspetta.',
    choices: [
      '«Pago le stampe, una per ciascuno»',
      '«Scatta mentre alzo la coppa sopra Dario»',
      'Niente posa, torni a lavorare sui piedi',
    ],
    reactions: [
      'Dario stringe il gruppo attorno alla coppa e prenota la prima copia. La foto, stavolta, li contiene tutti.',
      'La foto gira nelle chat del quartiere. Dario ti abbassa il braccio, senza sorridere.',
      'Dario fotografa il tuo posto vuoto. Tu riparti a dribblare fra due bottiglie, mentre la foto resta incompleta.',
    ],
  },
  bell: {
    title: 'Il Mister suona la sveglia',
    open: {
      warm: 'Bertazzi ti suona una campanella sotto il naso. «Dlin dlin! Il tuo amico Ferrante ha fatto il provino dopo di te ed è già in campo. Tu sei ancora sul pullman?»',
      cold: 'Bertazzi ti suona una campanella sotto il naso. «Dlin dlin! Ferrante, quello che non ti saluta più, corre da un’ora. Tu dormi in piedi?»',
    },
    second:
      'La campanella trilla ancora. I compagni si voltano verso di te. Il Mister aspetta, il braccio alzato.',
    choices: [
      'Sorridi: «Sveglio, Mister!»',
      'Suoni anche tu: «Dlin dlon, Mister!»',
      'Paghi la multa e recuperi in allenamento',
    ],
    reactions: [
      'Bertazzi annuisce, soddisfatto. Il cronista del giornalino locale sbadiglia: «Il solito bravo ragazzo. Niente titolo.»',
      'Lo spogliatoio scoppia a ridere. Bertazzi no. «Domani la campanella la porti tu. Alle sei.» Il giornalino ha già il titolo.',
      'Bertazzi intasca la multa. «Il ritardo si paga. La testa, invece, me la porti gratis.» Resti un’ora a lavorare sul controllo di palla.',
    ],
  },
  socks: {
    title: 'I calzettoni decidono la formazione',
    open: {
      warm: 'Dario appende due calzettoni rossi sopra la lavagna, ridendo. «Questi hanno già deciso la prossima formazione. Il Mister deve solo copiarla.»',
      cold: 'Dario appende due calzettoni rossi sopra la lavagna, senza guardarti. «Questi hanno già deciso la formazione. Il tuo nome, magari, lo cercano ancora.»',
    },
    second: 'Bertazzi entra e si ferma davanti ai calzettoni. Alza un sopracciglio, poi guarda te.',
    choices: [
      '«Ne compro un paio anche al Mister»',
      '«Domani li indosso. Anche sulle mani.»',
      'Li riponi e prepari gli esercizi',
    ],
    reactions: [
      'Dario ride. Bertazzi infila i calzettoni nuovi nel cassetto dei ricambi, e non dice niente.',
      'Dario applaude. Bertazzi libera la lavagna senza partecipare, con un’occhiata che pesa più di una multa.',
      'Dario recupera i calzettoni, deluso. Bertazzi ti passa i coni: per oggi la formazione la decidono gli esercizi.',
    ],
  },
  switch: {
    title: 'Sole o nuvola, scegli tu',
    open: {
      warm: 'Bertazzi gira due cartelli, sole e nuvola. «Una giocata illumina, quella dopo serve l’ombrello. Quale dei due sei?»',
      cold: 'Bertazzi gira due cartelli, sole e nuvola, senza sorridere. «Una giocata illumina, quella dopo serve l’ombrello. Con te non so mai cosa esce.»',
    },
    second: 'Un cronista del giornalino sbircia dalla porta, taccuino aperto. I due cartelli restano alzati.',
    choices: [
      '«Guardiamole insieme, pago io la sala video»',
      '«Mister, almeno con me cambia il tempo»',
      'Rivedi il primo controllo, senza interviste',
    ],
    reactions: [
      'Bertazzi posa i cartelli e prende due sedie. Nella sala video, per una volta, il tempo è sereno.',
      'Il giornalino pubblica la battuta il giorno dopo. Bertazzi lascia esposta la nuvola.',
      'Il cronista esce con le pagine bianche. Tu ricominci dal movimento sbagliato, da solo.',
    ],
  },
  contract: {
    title: 'Primo contratto: firmi o aspetti?',
    open: {
      warm: 'Salvemini sventola un foglio. «Il tuo Mister ti vuole qui e lo dice a tutti. Firma pure, se ti basta. Io avrei altre due telefonate.»',
      cold: 'Salvemini sventola un foglio. «Il Mister ti fa firmare perché deve, non perché ti ama. Io ho altre due telefonate. Che facciamo?»',
    },
    second:
      'Sul tavolo c’è una penna. Nel corridoio, un cronista con il taccuino aperto aspetta una frase.',
    choices: [
      'Firmi subito, paghi la fretta al procuratore',
      'Fai aspettare tutti per l’offerta grossa',
      'Tratti clausola per clausola, zero dichiarazioni',
    ],
    reactions: [
      'Salvemini sospira. «Bravo ragazzo. La mia parte me la dai lo stesso, di tasca tua.» Fuori dalla porta, il Mister ti batte una pacca.',
      'Due giorni di silenzio, poi arriva l’offerta grossa. Salvemini balla nel corridoio. Il Mister legge la notizia sul giornale e non ti chiama.',
      'Firmi alla terza bozza. Il cronista aspetta due ore e se ne va senza una riga. Salvemini ti stringe la mano: «Mi piaci. Sei noioso.»',
    ],
  },
  connection: {
    title: 'Collegamento in rima dal campo',
    open: 'Moscardi alza un microfono col filo. «Collegamento dal campo dei Cardi: qui arrivano scarponi e ripartono campioni. Salvemini, almeno il ragazzo me lo lasci parlare?»',
    second: 'Moscardi ti avvicina il microfono. «Tre rime e un saluto, ragazzo. Il pubblico a casa non aspetta, e il provino neanche.»',
    choices: [
      '«Saluto chi mi accompagnava agli allenamenti»',
      '«Prima il provino, poi il vostro teatrino»',
      '«Tre domande tecniche, poi torno dal Mister»',
    ],
    reactions: [
      'Moscardi ti lascia parlare. Il saluto non era in scaletta e salta un piccolo compenso, ma in paese si commuovono.',
      'Moscardi chiude il collegamento in malo modo. Salvemini ti porta all’incontro promozionale, stavolta pagato.',
      'Salvemini controlla l’orologio. Moscardi rinuncia alla sua ultima rima, e il Mister, sentita la radio, apprezza.',
    ],
  },
  receipt: {
    title: 'Lo scontrino arriva fino al pavimento',
    open: {
      warm: 'Salvemini srotola uno scontrino fino al pavimento. «Hai ordinato una carriera europea. Per adesso il portafoglio arriva all’antipasto. Il Mister, almeno, ti ha offerto il caffè.»',
      cold: 'Salvemini srotola uno scontrino fino al pavimento. «Hai ordinato una carriera europea. Per adesso il portafoglio arriva all’antipasto. Il caffè, il Mister, non te lo offre.»',
    },
    second: 'Bertazzi allunga il collo oltre lo scontrino. Intorno al tavolo i compagni aspettano di capire chi paga.',
    choices: [
      '«Offro il primo giro alla squadra»',
      '«Pago col prossimo titolo, segni pure»',
      '«Salto il dolce, vado a tirare»',
    ],
    reactions: [
      'Bertazzi chiama gli altri al tavolo. Salvemini raccoglie lo scontrino e non commenta.',
      'Salvemini paga davvero. La tua promessa finisce sul giornale locale, con tanto di cifra sbagliata.',
      'Nessuno ti fa una domanda, nessuno scrive una riga. Il pomeriggio lavori sulle conclusioni, a stomaco quasi pieno.',
    ],
  },
  outburst: {
    title: 'Il Mister esplode in sala stampa',
    open: {
      warm: 'Bertazzi batte il pugno, il microfono salta. «Scrivete che il ragazzo è lento? Il ragazzo corre! Il ragazzo tre ore di pullman! Basta. No, non basta!»',
      cold: 'Bertazzi batte il pugno, il microfono salta. «Chi sbaglia? Il ragazzo! Chi non torna? Il ragazzo! Il ragazzo è come ombrello in casa: non serve!»',
    },
    second:
      'I flash partono tutti insieme. I cronisti si girano verso di te. Il microfono è ancora acceso.',
    choices: [
      'Ti prendi la colpa e la multa',
      'Prendi il microfono e rispondi tu',
      'Esci e vai a tirare in porta',
    ],
    reactions: [
      'Bertazzi si asciuga la fronte. «Sei un uomo. Gli altri, chiacchiere.» La multa della federazione arriva lo stesso, con il tuo nome sopra.',
      'Batti anche tu il pugno sul tavolo. Il video fa il giro della provincia, i cronisti applaudono. Bertazzi esce sbattendo la porta.',
      'Lasci la sala tra i flash e tiri in porta fino a sera, da solo. Il giorno dopo il giornale titola: «Muto e permaloso».',
    ],
  },
  chalk: {
    title: 'La stella sulla lavagna',
    open: {
      warm: 'Bertazzi collega col gesso una scarpa a una stella, sulla lavagna mobile. «La strada non si accorcia guardando in alto. Chi viene a spostare i coni?»',
      cold: 'Bertazzi collega col gesso una scarpa a una stella, senza voltarsi. «La strada non si accorcia guardando in alto. I coni li sposti tu, o hai di meglio?»',
    },
    second: 'Dario, in tuta, aspetta accanto ai coni. Fuori dal cancello aspetta un cronista. Guarda la lavagna, poi guarda te.',
    choices: [
      '«Li sposto con Dario, saltiamo l’intervista»',
      '«Mister, disegni anche dove parcheggeremo la coppa»',
      '«Pago una seduta, lavoriamo sugli appoggi»',
    ],
    reactions: [
      'Dario prende metà dei coni. Il cronista, fuori dal cancello, riparte da solo.',
      'Dario fotografa la lavagna. Bertazzi cancella la stella col dorso della mano.',
      'Bertazzi sostituisce lo slogan con tre movimenti da provare. Per oggi, i coni li sposta lui.',
    ],
  },
  pasta: {
    title: 'Il piatto gira, la coppa resta',
    open: 'Dario fa passare un piatto fumante accanto alla coppa. «Il trofeo resta lì, questo almeno gira. Al tuo prossimo avversario lasciamo qualcosa?»',
    second: 'Salvemini tiene il telefono pronto, in cerca della foto giusta. I piatti girano fra i tavoli, la coppa guarda.',
    choices: [
      '«Pago un tavolo anche per gli avversari»',
      '«Fotografa: la coppa mangia prima di tutti»',
      '«Una foto per lo sponsor, poi mangiamo»',
    ],
    reactions: [
      'Dario sposta la coppa per fare posto ai piatti. Gli avversari, al tavolo accanto, alzano il bicchiere.',
      'Salvemini inoltra la foto. Dario serve gli altri e non ti aspetta.',
      'Arriva il compenso. Il cronista, arrivato tardi, trova soltanto piatti vuoti.',
    ],
  },
  zero: {
    title: 'Zero titoli in massima serie',
    open: {
      warm: 'In TV Dario conta sulle dita, ridendo. «Il mio amico? Campetto, primavera, provincia: coppette. Titoli in massima serie? Zero. Lo dico con affetto.»',
      cold: 'In TV Dario mostra il pugno chiuso, nessun dito alzato. «Titoli in massima serie: zero. Le coppette di provincia non contano, le vince anche mio cugino.»',
    },
    second: 'Il conduttore si gira verso di te, in collegamento. «Vuoi rispondere in diretta?»',
    choices: [
      'Ridi: «Per ora ha ragione lui»',
      'Rispondi: «Tu, meno di zero»',
      'Stacchi il collegamento e paghi la penale',
    ],
    reactions: [
      'Dario ride con te, in diretta. «Ci vediamo alla prima coppa vera.» Il conduttore guarda l’orologio: niente lite, niente ascolti.',
      'Lo studio esplode, il conduttore si frega le mani. Dario smette di sorridere. «Ne riparliamo in campo. Contale bene, le dita.»',
      'Togli l’auricolare e lasci la sedia vuota. La rete ti manda il conto del collegamento saltato. Nessuno parla della tua risposta: non c’è. La sera ti alleni e il controllo migliora.',
    ],
  },
  replay: {
    title: 'La settima versione dello stesso passaggio',
    open: {
      warm: 'Moscardi ferma un’animazione tattica, già coperta di frecce. «Con questa spiegazione siamo alla settima versione dello stesso passaggio. All’ottava entra anche il cameraman.»',
      cold: 'Moscardi ferma un’animazione tattica coperta di frecce, e ti guarda storto. «Settima versione dello stesso passaggio, e dicono che lo sbagli tu. All’ottava entra anche il cameraman.»',
    },
    second: 'Bertazzi, seduto accanto, tiene il pennarello. La spia rossa è accesa: lo studio aspetta una tua mossa.',
    choices: [
      '«Lasciamo spiegare al Mister, io ascolto»',
      '«Disegno una freccia verso l’uscita»',
      '«Basta replay, provo quel passaggio domani»',
    ],
    reactions: [
      'Bertazzi cancella sei frecce. Moscardi guarda il tempo rimasto, e tace per la prima volta.',
      'Lo studio ride. Bertazzi chiude il pennarello e non ti guarda.',
      'Moscardi riparte senza di te. Il mattino dopo provi gli appoggi, finché il passaggio non esce.',
    ],
  },
  pendulum: {
    title: 'Campione o no? Decide il pendolino',
    open: {
      warm: 'Moscardi solleva il pendolino e socchiude gli occhi. «Il pendolino non sbaglia mai. Dice: campione. Anzi, aspettate. Sta ancora pensando.»',
      cold: 'Moscardi solleva il pendolino, sopracciglio alto. «Campione o meteora? Gira, gira… gira verso meteora. Lo dice lui, eh. Io riferisco.»',
    },
    second:
      'Il pendolino oscilla piano. Lo studio trattiene il fiato. Il conduttore ti porge il microfono.',
    choices: [
      'Stai al gioco e soffi sul pendolino',
      'Fai pubblicità allo sponsor, in diretta',
      'Parli solo della prossima partita',
    ],
    reactions: [
      'Soffi, e il pendolino gira come una trottola. Moscardi si commuove: «Campionissimo!» Il Mister, a casa, spegne la TV.',
      'Mostri le scarpe alla telecamera e reciti lo slogan. Lo sponsor ti paga il bonus. Moscardi posa il pendolino, offeso a vita.',
      'Tre frasi fatte e un «vediamo domenica». Moscardi ripone il pendolino, deluso. Il Mister ti manda un pollice in su.',
    ],
  },
  dedication: {
    title: 'Manca solo la dedica',
    open: {
      warm: 'Dario stende una maglia bianca accanto al trofeo. «Manca la dedica. Salvemini ha già trovato qualcuno disposto a riempirla.»',
      cold: 'Dario stende una maglia bianca accanto al trofeo, senza guardarti. «Manca la dedica. Salvemini ha già trovato chi la riempia, magari senza il tuo nome.»',
    },
    second: 'Salvemini sistema due pennarelli sul tavolo. Fuori, i fotografi aspettano che qualcuno firmi.',
    choices: [
      '«Scrivo: per chi ci apriva il cancello»',
      '«Scrivo il mio nome, a lettere enormi»',
      '«Uno spazio allo sponsor, compenso alla firma»',
    ],
    reactions: [
      'Paghi la stampa. Dario chiama il custode e gli consegna la maglia di persona.',
      'I fotografi si avvicinano. Dario lascia cadere il pennarello e si volta.',
      'Salvemini chiude l’accordo in un minuto. I cronisti rinunciano alla dedica personale e passano oltre.',
    ],
  },
  airport: {
    title: 'Mille sciarpe agli arrivi, e tu?',
    open: {
      warm: 'Salvemini guarda l’orologio. «Il Mister ha chiamato tre volte: vuole che resti. Agli arrivi ci sono mille tifosi. E io ho un’offerta sul telefono.»',
      cold: 'Salvemini guarda l’orologio. «Il Mister non ha chiamato, e sai perché. Agli arrivi ti aspettano mille sciarpe. Io ho un’offerta più grossa sul telefono.»',
    },
    second:
      'La tua valigia gira sul nastro, da sola. Oltre la porta a vetri, la folla canta il tuo nome.',
    choices: [
      'Esci agli arrivi: resti qui',
      'Prendi l’altro volo, quello più ricco',
      'Resti e tratti il rinnovo, senza interviste',
    ],
    reactions: [
      'Le porte si aprono e la folla ti sommerge di sciarpe. Salvemini ti porge il conto della penale: «Il cuore costa, campione.»',
      'Sali sull’altro aereo. Agli arrivi la folla aspetta fino a sera, poi arrotola le sciarpe. Il Mister lo scopre dal telegiornale.',
      'Resti in città e chiudi il rinnovo in una stanza senza finestre. Agli arrivi fotografano la tua valigia vuota. I giornali non te lo perdonano.',
    ],
  },
  tunnel: {
    title: 'Faccia a faccia nel tunnel',
    open: {
      warm: 'Bertazzi ti sistema il colletto. «Una volta ti ho svegliato con una campanella. Stasera, in finale, la suoni tu. Va’ e sveglia il mondo.»',
      cold: 'Bertazzi non ti guarda. «Abbiamo litigato spesso, io e te. Stasera non conta. Fammi vedere che avevi ragione tu.»',
    },
    second: {
      warm: 'Dario ti aspetta in fondo al tunnel, con l’altra maglia. «Dal campetto a qui, tutti e due. Comunque vada, dopo si cena insieme.»',
      cold: 'Dario ti sbarra il passo nel tunnel. «Te lo ricordi il campetto? Io sì, tutti i giorni. Stasera me lo riprendo.»',
    },
    choices: [
      'Abbracci Dario prima di entrare',
      'Gli dici: «Stasera conta i miei titoli»',
      'Lo ignori e ripassi i rigori',
    ],
    reactions: [
      'Vi abbracciate davanti alle telecamere. Bertazzi sbuffa: «In finale ci si abbraccia dopo, non prima.» Dario ride: «Ci vediamo dall’altra parte.»',
      'Le telecamere prendono tutto: domani è il titolo di ogni giornale. Dario si gira senza una parola e stringe i pugni.',
      'Passi oltre come se non ci fosse. Calci dieci rigori a mente, tutti nell’angolo. Dario ti guarda le spalle, offeso.',
    ],
  },
  echo: {
    title: 'Il podio parla tre volte',
    open: {
      warm: 'Moscardi annuncia tre volte la vittoria, mentre tre pannelli si accendono in fila. «La prima per chi è qui, la seconda per chi ascolta, la terza perché ancora non ci credo.»',
      cold: 'Moscardi annuncia tre volte la vittoria, mentre tre pannelli si accendono in fila. «La prima per chi è qui, la seconda per chi ascolta, la terza per chi dubitava. Voi sapete chi.»',
    },
    second: 'Sul podio salgono tutti: Bertazzi, Dario, Salvemini. I pannelli si spengono uno alla volta, le telecamere aspettano te.',
    choices: [
      '«Mister, venga qui: questo posto è suo»',
      '«Annuncia anche il secondo posto di Dario»',
      '«Pago una copia del trofeo per Dario»',
    ],
    reactions: [
      'Bertazzi sale e tiene la coppa con te. Le telecamere perdono il tuo primo piano, ma il Mister lo nota.',
      'Moscardi riprende fiato. Dario incrocia le braccia sotto il palco e non risponde.',
      'Salvemini prende nota. Dario sale a reggere l’originale insieme a te, e per una volta non dice niente.',
    ],
  },
};

export const STORY_UI: {
  next: string;
  go: string;
  bond: Record<BondId, string>;
  profileTitle: string;
  profile: Record<Voice, { name: string; line: string }>;
  bondLine: Record<BondId, Record<'good' | 'flat' | 'bad', string>>;
} = {
  next: 'Avanti',
  go: 'Continua',
  bond: { coach: 'Mister', rival: 'Rivale', press: 'Stampa' },
  profileTitle: 'Che calciatore sei stato',
  profile: {
    heart: {
      name: 'Bandiera',
      line: 'Hai scelto il cuore più spesso dei soldi. Ti hanno chiamato ingenuo, poi ti hanno dedicato uno striscione.',
    },
    rebel: {
      name: 'Ribelle',
      line: 'Hai risposto a tutti, sempre. Mezza piazza ti ama, l’altra metà ti fischia. Nessuno ha mai cambiato canale.',
    },
    pro: {
      name: 'Professionista',
      line: 'Poche parole, tanti allenamenti, contratti letti fino all’ultima riga. Ai giornalisti hai dato poco, al campo tutto.',
    },
  },
  bondLine: {
    coach: {
      good: 'Bertazzi tiene una tua foto nello spogliatoio, accanto alla campanella.',
      flat: 'Bertazzi ti saluta con un cenno. Né amici né nemici: lavoro.',
      bad: 'Bertazzi, quando sente il tuo nome, cambia argomento.',
    },
    rival: {
      good: 'Dario e tu, dal campetto alla finale: avversari in campo, amici a cena.',
      flat: 'Dario ti fa i complimenti in pubblico. In privato, chissà.',
      bad: 'Dario non ti ha ancora perdonato il campetto. Forse non lo farà mai.',
    },
    press: {
      good: 'I giornali ti adorano: ogni tua frase diventa un titolo.',
      flat: 'I giornali scrivono di te quando segni, e basta.',
      bad: 'Per i giornali sei «quello che non parla». E ne sono offesi.',
    },
  },
};

/** Scritte in pixel sopra le scene: solo lettere maiuscole, spazi e punto esclamativo. */
export const STORY_SIGNS = {
  ring: 'DLIN DLIN!',
  viral: 'VIRALE!',
  call: 'DRIN DRIN!',
  outburst: 'SFOGO!',
  zero: 'ZERO!',
  champion: 'CAMPIONISSIMO!',
  arrivals: 'BENTORNATO!',
  final: 'FINALE!',
} as const;
