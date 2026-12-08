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
