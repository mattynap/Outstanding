class_name T
extends RefCounted
## Testi visibili al giocatore, copiati dal prototipo città (src/text/it.ts e story.it.ts).

const CAUSE := {
	"goal": "Gol! Tiro pulito.",
	"goal_post": "Gol! Palo e dentro.",
	"goal_parried": "Gol! Il portiere la tocca, ma non basta.",
	"goal_carried": "Gol! L'hai portata in porta.",
	"shot_wide_left": "Fuori a sinistra: hai calciato troppo a sinistra.",
	"shot_wide_right": "Fuori a destra: hai calciato troppo a destra.",
	"shot_post": "Palo e fuori: un pelo troppo largo.",
	"carried_saved": "Bloccata: hai portato la palla a portata del portiere.",
	"shot_saved": "Parata: il portiere arrivava su quel tiro.",
	"rebound_saved": "Sulla palla libera è arrivato prima il portiere.",
	"parried_out": "Respinta del portiere: palla fuori.",
	"shot_too_weak": "Tiro troppo debole: tieni premuto Tiro più a lungo.",
	"shot_blocked": "Respinto: c'era un difensore sulla traiettoria.",
	"shot_backward": "Fuori: hai calciato lontano dalla porta.",
	"tackled_ball_far": "Palla persa: la tenevi troppo lontana dal piede.",
	"tackled_closed_down": "Palla persa: il difensore ti ha chiuso. Prova il dribbling.",
	"tackled_out": "Contrasto: la palla è finita fuori.",
	"goal_tackled": "Gol! Il contrasto la manda in porta.",
	"dribble_early": "Dribbling in anticipo: il difensore non era ancora vicino.",
	"dribble_late": "Dribbling in ritardo: era già addosso.",
	"pass_lane_blocked": "Intercettato: il difensore era già sulla linea del passaggio.",
	"pass_slow": "Intercettato: al tocco la linea era libera, il difensore è arrivato prima della palla.",
	"pass_out": "Palla fuori: il passaggio non è arrivato al compagno.",
	"return_missed": "Palla fuori: il compagno te l'ha ridata sulla corsa, ma non ci sei arrivato.",
	"return_intercepted": "Intercettato: il difensore è arrivato sul ritorno del compagno.",
	"loose_ball_lost": "Palla persa: sulla palla libera è arrivato prima il difensore.",
	"carried_out": "Palla fuori: l'hai portata oltre la linea.",
	"mate_tackled": "Palla persa: il difensore ha contrastato il compagno.",
	"time_up": "Tempo scaduto.",
}

const MATE_SHOT := {
	"goal": "Tiro pulito.",
	"goal_post": "Palo e dentro.",
	"goal_parried": "Il portiere la tocca, ma non basta.",
	"shot_wide_left": "Fuori a sinistra: il tiro del compagno è uscito.",
	"shot_wide_right": "Fuori a destra: il tiro del compagno è uscito.",
	"shot_post": "Palo e fuori: il tiro del compagno era un pelo largo.",
	"shot_saved": "Parata: il portiere arrivava sul tiro del compagno.",
	"rebound_saved": "Tiro del compagno respinto: sulla palla libera è arrivato prima il portiere.",
	"parried_out": "Il portiere respinge il tiro del compagno: palla fuori.",
	"shot_too_weak": "Tiro del compagno troppo debole.",
	"shot_blocked": "Respinto: c'era un difensore sul tiro del compagno.",
	"shot_backward": "Fuori: il compagno ha calciato lontano dalla porta.",
}

const DRIBBLE := {"beaten": "Saltato!", "early": "Troppo presto", "late": "Troppo tardi"}
const DRIBBLE_BUTTON := "Dribbling"
## Solo della prova Godot: pulsanti fissi al posto dello swipe.
const SHOOT_BUTTON := "Tiro"
const PASS_BUTTON := "Passa"

const SCENARIO := {
	"counter": "Contropiede",
	"wing": "Fascia",
	"between": "Tra le linee",
	"longshot": "Tiro da fuori",
	"box": "Occasione in area",
}

const PLACE := {
	"home": "Casa",
	"pitch": "Campetto",
	"gym": "Centro sportivo",
	"shop": "Negozio",
	"agent": "Procuratore",
	"estate": "Immobiliare",
	"dealer": "Concessionaria",
	"stadium": "Stadio",
}
## Livello da cui apre un luogo chiuso, per indice di livello.
const TIER := ["Quartiere", "Giovanili", "Provincia", "Massima serie", "Mondo"]

const DRAW := "Pareggio"
const GROWTH := "Sei cresciuto"
const NO_GROWTH := "Nessuna abilità cresciuta: gol, assist, dribbling riusciti e zero palle perse le alzano."
const SKILLS_TITLE := "Le tue abilità"
const TRAIN_LINE := "Una seduta alza un’abilità di %d punti."
const SHOP_LINE := "Ogni oggetto si compra una volta."
const ITEM := {"boots": "Scarpe da gara", "ball": "Pallone da allenamento"}
const OWNED := "Già tuo"
const TALK := "Parla"
## Battute dei passanti: una a testa, a rotazione.
const CHAT := [
	"«Ti ho visto al campetto. Il sinistro c’è, il destro lo usi per salire sul tram.»",
	"«Dario dice che ti batte bendato. Io ho scommesso un caffè su di te, non farmelo pagare.»",
	"«Mio cugino giocava in Promozione. Poi ha scoperto la pizza fritta.»",
	"«Al centro sportivo ti fanno sudare. Al negozio ti fanno spendere. Scegli tu come soffrire.»",
	"«Quando vinci la sera accendono i lampioni per te. No, scherzo, li accendono lo stesso.»",
	"«Il talento è importante. Ma pure salutare quando passi, eh.»",
]
const MAXED := "Al massimo"
const PLAY := "Gioca"
const SKIP := "Tocca per continuare"
const LAST := "Ultima azione giocata."
const POINT := "●"
const NO_POINT := "○"
const BACK := "Torna in città"
const AGAIN := "Rigioca"
const WON := "Vittoria"
const LOST := "Sconfitta"
const NO_PRIZE := "Nessun premio"
const LOSS_TIP := "Per crescere prima di riprovare: Partitella al campetto o Centro sportivo."
## Com'è finita un'azione senza gol, per famiglia: nome al singolare e cosa provare la volta dopo.
const MISS_FAMILY := {
	"blocked": ["shot_blocked"],
	"weak": ["shot_too_weak"],
	"saved": ["shot_saved", "carried_saved", "rebound_saved", "parried_out"],
	"wide": ["shot_wide_left", "shot_wide_right", "shot_post", "shot_backward"],
	"tackled": ["tackled_ball_far", "tackled_closed_down", "dribble_early", "dribble_late", "loose_ball_lost", "mate_tackled"],
	"intercepted": ["pass_lane_blocked", "pass_slow", "return_intercepted"],
	"out": ["pass_out", "return_missed", "carried_out", "tackled_out"],
	"time": ["time_up"],
}
const MISS_NAME := {
	"blocked": "tiro respinto da un difensore",
	"weak": "tiro troppo debole",
	"saved": "tiro parato",
	"wide": "tiro fuori",
	"tackled": "palla tolta da un difensore",
	"intercepted": "passaggio intercettato",
	"out": "palla uscita dal campo",
	"time": "tempo scaduto",
}
const MISS_TIP := {
	"blocked": "Se la linea di mira è rossa con la ✕, c’è un difensore in mezzo: spostati di lato o passa.",
	"weak": "Tieni premuto Tiro più a lungo prima di rilasciare.",
	"saved": "Col pollice sinistro mira l’angolo lontano dal portiere, o avvicinati prima di tirare.",
	"wide": "A piena carica il tiro è meno preciso: rilascia un po’ prima.",
	"tackled": "Premi Dribbling quando il difensore è a un passo, o passa prima che arrivi.",
	"intercepted": "Passa solo quando fra te e il compagno non c’è nessuno.",
	"out": "Stai lontano dalle linee e passa quando il compagno è più vicino.",
	"time": "Tira prima, anche da più lontano.",
}
const TRY_NEXT := "Riprova così"
const SAVE_FAILED := "Salvataggio non riuscito: quello che fai adesso potrebbe non restare. Libera spazio sul telefono."
const SAVE_FROM_BACKUP := "L’ultimo salvataggio non si leggeva: ripresa la copia precedente. L’ultima cosa fatta potrebbe mancare."
const SAVE_DISCARDED := "Il salvataggio non si leggeva: ne resta una copia e si riparte da una carriera nuova."
const RULE_TEST := "Regola in prova"
const RULE_BLOCKED := {
	"gol": "Tiro respinto: gol loro",
	"sprecata": "Tiro respinto: azione sprecata",
}
const CONTROLS: Array[String] = [
	"Pollice sinistro: ti muovi e scegli l’angolo del tiro.",
	"Tiro: tieni premuto per caricare, rilascia per calciare. Più forte, meno preciso.",
	"Passa: palla al compagno. Premi ancora per fartela ridare.",
	"Dribbling: quando il difensore ti è addosso.",
]
const INTRO: Array[String] = [
	"Hai sedici anni, %s in tasca e un campetto di cemento sotto casa. Per ora ti conosce solo il portiere del palazzo.",
	"Il campetto ha un padrone: Dario Ferrante. Segna più di lui e il quartiere comincia a fare il tuo nome.",
	"In fondo alla strada c’è questo: la finale mondiale e il Pallone di Platino. In mezzo, %d tappe.",
]
const INTRO_HOW := "Ogni vittoria porta soldi e fama. Con i soldi ti alleni e compri le scarpe giuste. Poi sali."
const INTRO_GO := "Vai al campetto"
const WALK_HINT := "Trascina il dito per camminare. La freccia gialla indica la meta."
const CLOSED_SIGN := "Chiuso"
const CLOSE := "Esci"
const NEXT_STAGE := "Prossima tappa"
const REPLAYS := "Già vinte"
const NO_STAGE := "Qui non c’è niente da giocare, per ora."
## Solo della prova: la scala del prototipo qui finisce alla prima tappa.
const CAREER_DONE := "Hai vinto tutto · si rigioca dove vuoi"
const PLAY_AGAIN := "Già vinta"
const SPONSOR := "Sponsor"
const TROPHY := "Trofeo"
const NEW_TIER := "Sali di livello"
const LADDER := "La tua scala"
const TROPHIES := "Trofei"
const RECORD := "Partite %d · vittorie %d"
const CAP := "Tetto dell’allenamento: %d"
const IN_USE := "In uso"
const USE := "Usa"
const NEW_CAREER := "Nuova carriera"
const NEW_CAREER_SURE := "Tocca ancora per cancellare tutto"
const AGENT_NEXT := "«La prossima è %s, %s. Fatti trovare pronto.»"
const AGENT_DONE := "«Non c’è più niente da vincere. Goditela.»"
const LOCKED_FROM := "Dal livello %s"

const SKILL := {
	"shooting": "Tiro",
	"dribbling": "Dribbling",
	"passing": "Passaggio",
	"control": "Controllo",
}
const BOND := {"coach": "Mister", "rival": "Rivale", "press": "Stampa"}

## Solo della prova: scritta dell'esultanza.
const GOAL_SHOUT := "GOL!"
const TITLE_NAME := "OUTSTANDING"
const TITLE_SUB := "Dal campetto alla finale mondiale"
const TITLE_PLAY := "Gioca"
const TITLE_CONTINUE := "Continua la carriera"
const PROLOGO_VOCE := "Prova · Il posto sul muretto"
const PROLOGO_TITOLO := "Il posto sul muretto"
const PROLOGO_SALTA := "Salta"
const PROLOGO_CAMMINA := "Trascina il pollice per arrivare al cancello"
const PROLOGO_SCEGLI := "Mira un compagno col pollice sinistro, poi Passa"
const PROLOGO_SCEGLI_MAC := "Frecce per mirare un compagno, Spazio per passare"
const PROLOGO_CAMMINA_MAC := "Frecce per arrivare al cancello"
const PROLOGO_PASSA := "Passa"
const PROLOGO_ENTRA := "Trascina il pollice"
const PROLOGO_ENTRA_MAC := "Frecce per muoverti"
const PROLOGO_DOMANI := "Il giorno dopo"
const PROLOGO_TOCCA := "Tocca per continuare"
const PROLOGO_NOMI := {"dario": "Dario", "lello": "Lello"}
const PROLOGO_BATTUTE := [
	{"chi": "Dario", "testo": "Sei arrivato tardi… è entrato Lello."},
	{"chi": "Dario", "testo": "Alla prossima entri tu. Davvero."},
	{"chi": "Dario", "testo": "Oggi stai con me."},
	{"chi": "Lello", "testo": "Dai, entra. Oggi stai con me."},
	{"chi": "Dario", "testo": "Era per me, l'ho visto. Oggi mira."},
	{"chi": "Dario", "testo": "È aperto. Entra, se vuoi."},
]
const PROLOGO_RIEPILOGO := {
	"dario_arrivato": "Ieri l'hai data a Dario.",
	"lello_arrivato": "Ieri l'hai data a Lello.",
	"dario_sbagliato": "Ieri cercavi Dario, ma la palla non gli è arrivata.",
	"lello_sbagliato": "Ieri cercavi Lello, ma la palla non gli è arrivata.",
}
const PROLOGO_RIVEDI := "Rivedi il giorno dopo"
const PROLOGO_RICOMINCIA := "Ricomincia il prologo"
const PROLOGO_ESCI := "Torna al titolo"
const STORY_NEXT := "Avanti"
const STORY_GO := "Continua"


static func outcome_text(o: Dictionary) -> String:
	var mate_shot: String = MATE_SHOT.get(o.cause, "") if o.get("shotBy", "") == "mate" else ""
	if o.kind == "goal" and o.get("scorer", "") == "mate":
		var title := "Gol del compagno su tuo assist!" if o.get("assist", false) else "Gol del compagno."
		return title + " " + mate_shot if mate_shot != "" else title
	return mate_shot if mate_shot != "" else CAUSE[o.cause]


static func money(n: int) -> String:
	var digits := str(absi(n))
	var out := ""
	while digits.length() > 3:
		out = "." + digits.right(3) + out
		digits = digits.left(digits.length() - 3)
	return ("-" if n < 0 else "") + "€ " + digits + out


static func enter(place: String) -> String:
	return "Entra: %s" % place


static func closed(place: String, tier: String) -> String:
	return "%s: apre in %s" % [place, tier]


static func goal(place: String, what: String) -> String:
	return "Meta: %s · %s" % [place, what]


static func fame(n: int) -> String:
	return "Fama %d" % n


static func stage_detail(total: int, defenders: int, prize: String) -> String:
	var who := "1 difensore" if defenders == 1 else "%d difensori" % defenders
	return "%d azioni · %s · %s" % [total, who, prize]


static func status(n: int, total: int, title: String, pts: int, against: int, rival: String) -> String:
	return "%d/%d · %s · Tu %d – %d %s" % [n, total, title, pts, against, rival]


static func score(pts: int, against: int, rival: String) -> String:
	return "Tu %d – %d %s" % [pts, against, rival]


const GOAL_TITLE := "Obiettivo"
const GOAL_DONE := "Obiettivo centrato"
const GOAL_MISSED := "Obiettivo mancato: puoi rigiocare la tappa per la stella."
const BONDS_TITLE := "Rapporti"
const GUIDE := "Come si gioca"
const AUDIO := "Audio"
const AUDIO_ON := "Audio acceso"
const AUDIO_OFF := "Audio spento"
const AUDIO_CHANNEL := {"music": "Musica", "sfx": "Effetti", "ambience": "Pubblico"}
const GUIDE_OK := "Ho capito"
const GUIDE_LINES: Array[String] = [
	"Sali una tappa alla volta: la freccia gialla porta dove si gioca la prossima.",
	"Ogni partita sono cinque azioni. Vince chi segna di più; ogni palla persa è un gol loro.",
	"Vincere porta soldi e fama. Gol, assist, dribbling e zero palle perse alzano le abilità.",
	"Ogni tappa ha un obiettivo in più: vale una stella ★ e un premio extra. Puoi riprovarci quando vuoi.",
	"Con i soldi: Centro sportivo per allenarti, Negozio per scarpe e maglie. La Partitella paga poco ma fa crescere.",
	"Dopo ogni tappa vinta c’è una scena con una scelta. Sposta i rapporti con Mister, Rivale e Stampa, e i rapporti pesano: allenamento più o meno caro, difensori più o meno duri, premi più o meno ricchi.",
	"Dal Procuratore vedi tutta la scala. A Casa trovi abilità, rapporti e questa scheda.",
]


static func goal_text(g: Dictionary) -> String:
	var n: int = g.n
	match g.kind:
		"own_goals":
			return "segna %d gol tuoi" % n
		"assists":
			return "fai un assist" if n == 1 else "fai %d assist" % n
		"dribbles":
			return "salta l’uomo una volta" if n == 1 else "salta l’uomo %d volte" % n
		"clean":
			return "non perdere mai palla"
		"margin":
			return "vinci con %d gol di scarto" % n
	return "segnate %d gol in tutto" % n


static func goal_line(g: Dictionary, bonus: String, done: bool) -> String:
	return "%s %s: vinci e %s · %s" % ["★" if done else "☆", GOAL_TITLE, goal_text(g), "fatto" if done else "+" + bonus]


## Cosa comporta oggi un rapporto, in parole; vuoto se non pesa.
static func bond_effect(bond: String, level: int, rival_ticks: int) -> String:
	match bond:
		"coach":
			return "" if level == 0 else "allenamento %s%d%%" % ["−" if level > 0 else "+", roundi(absi(level) * Career.COACH_TRAIN_STEP * 100)]
		"press":
			return "" if level == 0 else "premi %s%d%%" % ["+" if level > 0 else "−", roundi(absi(level) * Career.PRESS_PRIZE_STEP * 100)]
	if rival_ticks == 0:
		return ""
	return "i difensori ti entrano più tardi" if rival_ticks > 0 else "i difensori ti entrano prima"


static func rule(rival: String, blocked_concedes := true) -> String:
	var base := "Segna più di %s. Ogni palla persa è un gol loro." % rival
	return base if blocked_concedes else base + " Un tiro respinto no: è solo un’azione sprecata."


## La causa più frequente fra le azioni senza gol: {family, n}; vuoto se non ce ne sono.
static func main_miss(results: Array) -> Dictionary:
	var count := {}
	for o: Dictionary in results:
		if o.kind == "goal":
			continue
		for family: String in MISS_FAMILY:
			if o.cause in MISS_FAMILY[family]:
				count[family] = count.get(family, 0) + 1
	var best := {}
	for family: String in count:
		if best.is_empty() or count[family] > best.n:
			best = {"family": family, "n": count[family]}
	return best


static func miss_line(miss: Dictionary, total: int) -> String:
	return "%d azioni su %d: %s." % [miss.n, total, MISS_NAME[miss.family]] if miss.n > 1 else "Più spesso: %s." % MISS_NAME[miss.family]


## Cosa serve per vincere con le azioni che restano, contando che non si perda altra palla.
static func need(pts: int, against: int, left: int) -> String:
	var n := against + 1 - pts
	var acts := "1 azione" if left == 1 else "%d azioni" % left
	if n <= 0:
		return "Sei avanti: adesso non perdere palla."
	if n <= left:
		return "Per vincere: %s in %s." % ["1 gol" if n == 1 else "%d gol" % n, acts]
	if n == left + 1:
		return "Non puoi più vincere: segnando sempre, pareggi."
	return "Partita persa: usa %s per provare qualcosa." % ("l’azione che resta" if left == 1 else "le azioni che restano")


static func step(n: int, total: int, tier: String, stars: int) -> String:
	return "Tappa %d di %d · %s · ★ %d" % [n, total, tier, stars]


static func counter(rival: String) -> String:
	return "Palla persa: contropiede e gol di %s." % rival


static func rival_goal(rival: String) -> String:
	return "Gol di %s" % rival


static func lost_balls(n: int, rival: String) -> String:
	return "Palle perse %d = gol di %s %d" % [n, rival, n]


## Cosa dà un oggetto, in parole.
static func item_effect(item: Dictionary) -> String:
	match item.kind:
		"boots":
			return "%s +%d" % [SKILL[item.skill], item.bonus]
		"shirt":
			return "premi +%d%%" % roundi(item.sponsor * 100)
		"home":
			return "tetto +%d" % item.cap
	return "in città ×%s" % str(item.speed)


static func train(skill: String, cost: int) -> String:
	return "Allena %s · %s" % [skill, money(cost)]


static func item(name: String, skill: String, gain: int, cost: int) -> String:
	return "%s · %s +%d · %s" % [name, skill, gain, money(cost)]


static func next(title: String) -> String:
	return "Prossima: %s" % title


static func total(pts: int, n: int) -> String:
	return "%d su %d" % [pts, n]


static func goals(own: int, mate: int, assists: int) -> String:
	return "Gol tuoi %d · gol del compagno %d (assist %d)" % [own, mate, assists]
