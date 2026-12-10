class_name Career
extends RefCounted
## La scala di carriera come dati (proto-citta: sim/career/content.ts). Numeri e testi qui,
## regole in game.gd. I valori oltre il primo livello sono prime proposte da tarare.

const TIERS := [
	{"id": "street", "skill_cap": 55, "train_cost": 15, "defender_speed": 5.2, "tackle_delay": 14, "keeper_speed": 3.0, "keeper_reaction": 8, "mate_passing": 40, "mate_power": 0.7},
	{"id": "youth", "skill_cap": 66, "train_cost": 120, "defender_speed": 5.35, "tackle_delay": 13, "keeper_speed": 3.2, "keeper_reaction": 7, "mate_passing": 50, "mate_power": 0.72},
	{"id": "province", "skill_cap": 77, "train_cost": 900, "defender_speed": 5.5, "tackle_delay": 12, "keeper_speed": 3.4, "keeper_reaction": 6, "mate_passing": 60, "mate_power": 0.75},
	{"id": "top", "skill_cap": 86, "train_cost": 7000, "defender_speed": 5.65, "tackle_delay": 11, "keeper_speed": 3.6, "keeper_reaction": 5, "mate_passing": 70, "mate_power": 0.78},
	{"id": "world", "skill_cap": 92, "train_cost": 60000, "defender_speed": 5.8, "tackle_delay": 10, "keeper_speed": 3.8, "keeper_reaction": 4, "mate_passing": 80, "mate_power": 0.8},
]

## La scala: si sale vincendo, nell'ordine. first: scenario da cui parte la sequenza.
## goal: obiettivo facoltativo della tappa, vale una stella e un premio in più (prime proposte).
## own_goals, assists, dribbles: almeno n; clean: nessuna palla persa; margin: scarto di n gol;
## goals: n gol di squadra.
const STAGES := [
	{"id": "rival", "goal": {"kind": "own_goals", "n": 2}, "tier": 0, "kind": "match", "defenders": 1, "first": "counter", "money": 40, "fame": 5},
	{"id": "scout", "goal": {"kind": "dribbles", "n": 1}, "tier": 0, "kind": "match", "defenders": 2, "first": "wing", "money": 80, "fame": 10},
	{"id": "street_cup", "goal": {"kind": "assists", "n": 1}, "tier": 0, "kind": "cup", "defenders": 2, "first": "box", "money": 200, "fame": 20, "trophy": "street_cup"},
	{"id": "youth_trial", "goal": {"kind": "clean", "n": 0}, "tier": 1, "kind": "trial", "defenders": 2, "first": "between", "money": 300, "fame": 25},
	{"id": "youth_1", "goal": {"kind": "own_goals", "n": 2}, "tier": 1, "kind": "match", "defenders": 2, "first": "longshot", "money": 500, "fame": 30},
	{"id": "youth_2", "goal": {"kind": "margin", "n": 2}, "tier": 1, "kind": "match", "defenders": 2, "first": "counter", "money": 700, "fame": 35},
	{"id": "youth_cup", "goal": {"kind": "dribbles", "n": 2}, "tier": 1, "kind": "cup", "defenders": 2, "first": "wing", "money": 1500, "fame": 60, "trophy": "youth_cup"},
	{"id": "pro_trial", "goal": {"kind": "clean", "n": 0}, "tier": 2, "kind": "trial", "defenders": 2, "first": "box", "money": 2500, "fame": 70},
	{"id": "pro_1", "goal": {"kind": "assists", "n": 1}, "tier": 2, "kind": "match", "defenders": 2, "first": "between", "money": 4000, "fame": 80},
	{"id": "pro_2", "goal": {"kind": "own_goals", "n": 3}, "tier": 2, "kind": "match", "defenders": 2, "first": "longshot", "money": 6000, "fame": 90},
	{"id": "pro_3", "goal": {"kind": "dribbles", "n": 2}, "tier": 2, "kind": "match", "defenders": 3, "first": "counter", "money": 8000, "fame": 100},
	{"id": "province_cup", "goal": {"kind": "margin", "n": 2}, "tier": 2, "kind": "cup", "defenders": 3, "first": "wing", "money": 15000, "fame": 150, "trophy": "province_cup"},
	{"id": "top_1", "goal": {"kind": "clean", "n": 0}, "tier": 3, "kind": "match", "defenders": 3, "first": "box", "money": 30000, "fame": 180},
	{"id": "top_2", "goal": {"kind": "assists", "n": 2}, "tier": 3, "kind": "match", "defenders": 3, "first": "between", "money": 45000, "fame": 200},
	{"id": "top_3", "goal": {"kind": "own_goals", "n": 3}, "tier": 3, "kind": "match", "defenders": 3, "first": "longshot", "money": 60000, "fame": 220},
	{"id": "title", "goal": {"kind": "margin", "n": 3}, "tier": 3, "kind": "cup", "defenders": 3, "first": "counter", "money": 120000, "fame": 350, "trophy": "title"},
	{"id": "continental", "goal": {"kind": "dribbles", "n": 3}, "tier": 4, "kind": "cup", "defenders": 3, "first": "wing", "money": 250000, "fame": 450, "trophy": "continental"},
	{"id": "world_cup", "goal": {"kind": "clean", "n": 0}, "tier": 4, "kind": "cup", "defenders": 3, "first": "box", "money": 400000, "fame": 600, "trophy": "world_cup"},
	{"id": "final", "goal": {"kind": "goals", "n": 4}, "tier": 4, "kind": "final", "defenders": 3, "first": "between", "money": 800000, "fame": 1000, "trophy": "platinum_ball"},
]

## La partitella del campetto: sempre disponibile, paga poco, non dà fama.
const PICKUP := {"id": "pickup", "tier": 0, "kind": "pickup", "defenders": 1, "first": "counter", "money": 15, "fame": 0}

## Dal livello in cui lo stadio apre le tappe si giocano lì.
const STADIUM_TIER := 2

## Scarpe: punti a un'abilità, anche sopra il tetto. Maglie: quota in più sui premi vinti.
## Case: punti al tetto dell'allenamento. Mezzi: velocità in città.
const ITEMS := [
	{"id": "boots_shot_1", "kind": "boots", "price": 60, "min_tier": 0, "skill": "shooting", "bonus": 2},
	{"id": "boots_drib_1", "kind": "boots", "price": 60, "min_tier": 0, "skill": "dribbling", "bonus": 2},
	{"id": "boots_pass_2", "kind": "boots", "price": 450, "min_tier": 1, "skill": "passing", "bonus": 3},
	{"id": "boots_ctrl_2", "kind": "boots", "price": 450, "min_tier": 1, "skill": "control", "bonus": 3},
	{"id": "boots_shot_3", "kind": "boots", "price": 3500, "min_tier": 2, "skill": "shooting", "bonus": 4},
	{"id": "boots_drib_3", "kind": "boots", "price": 3500, "min_tier": 2, "skill": "dribbling", "bonus": 4},
	{"id": "boots_ctrl_4", "kind": "boots", "price": 28000, "min_tier": 3, "skill": "control", "bonus": 6},
	{"id": "boots_shot_5", "kind": "boots", "price": 160000, "min_tier": 4, "skill": "shooting", "bonus": 8},
	{"id": "shirt_1", "kind": "shirt", "price": 120, "min_tier": 0, "sponsor": 0.1},
	{"id": "shirt_2", "kind": "shirt", "price": 1800, "min_tier": 1, "sponsor": 0.2},
	{"id": "shirt_3", "kind": "shirt", "price": 22000, "min_tier": 2, "sponsor": 0.3},
	{"id": "shirt_4", "kind": "shirt", "price": 200000, "min_tier": 3, "sponsor": 0.4},
	{"id": "home_room", "kind": "home", "price": 0, "min_tier": 0, "cap": 0},
	{"id": "home_flat", "kind": "home", "price": 5000, "min_tier": 1, "cap": 2},
	{"id": "home_loft", "kind": "home", "price": 80000, "min_tier": 2, "cap": 4},
	{"id": "home_villa", "kind": "home", "price": 900000, "min_tier": 3, "cap": 7},
	{"id": "car_scooter", "kind": "car", "price": 900, "min_tier": 0, "speed": 1.25},
	{"id": "car_city", "kind": "car", "price": 12000, "min_tier": 1, "speed": 1.5},
	{"id": "car_sport", "kind": "car", "price": 250000, "min_tier": 3, "speed": 1.8},
]

const START_SKILL := 40
const START_MONEY := 20
const START_HOME := "home_room"
const MAX_SKILL := 99
const MAX_EFFECTIVE_SKILL := 100
const LOSS_SHARE := 0.15
const REPLAY_SHARE := 0.4
const TRAIN_GAIN := 2
## Premio dell'obiettivo, come quota del premio della tappa; si incassa una volta sola.
const GOAL_SHARE := 0.5
## Peso dei rapporti: contano fino a BOND_STEPS punti in un verso o nell'altro.
const BOND_STEPS := 3
## Mister: sconto (o rincaro) dell'allenamento per punto.
const COACH_TRAIN_STEP := 0.1
## Stampa: premi in più (o in meno) per punto.
const PRESS_PRIZE_STEP := 0.05
## Rivale: da questo valore in su i difensori entrano un tick più tardi; all'opposto, uno prima.
const RIVAL_TACKLE_AT := 2

## Nome, battuta e avversario di ogni tappa. Nomi inventati o storpiati.
const STAGE_TEXT := {
	"pickup": {"name": "Partitella", "line": "Chi c’è, gioca. Pochi spiccioli, zero pensieri.", "rival": "Amici"},
	"rival": {"name": "La sfida del rivale", "line": "«Segna più di me e il campetto è tuo.»", "rival": "Dario"},
	"scout": {"name": "L’osservatore", "line": "«Fammi vedere contro due veri.»", "rival": "Riserve"},
	"street_cup": {"name": "Torneo del campetto", "line": "Tutto il quartiere a bordo campo.", "rival": "Rione Alto"},
	"youth_trial": {"name": "Provino per le giovanili", "line": "«Hai cinque palloni. Usali bene.»", "rival": "Primavera B"},
	"youth_1": {"name": "Giovanili: esordio", "line": "Maglia larga, numero alto, prima da titolare.", "rival": "Virtus Colle"},
	"youth_2": {"name": "Giovanili: derby", "line": "Quelli dell’altra sponda non regalano niente.", "rival": "Sponda Nord"},
	"youth_cup": {"name": "Torneo primavera", "line": "In tribuna c’è gente con il taccuino.", "rival": "Aurora"},
	"pro_trial": {"name": "Provino in provincia", "line": "«Qui si gioca per lo stipendio.»", "rival": "Titolari"},
	"pro_1": {"name": "Provincia: prima giornata", "line": "Campo pesante, difensori di più.", "rival": "Real Casale"},
	"pro_2": {"name": "Provincia: trasferta", "line": "Tre ore di pullman e uno stadio contro.", "rival": "Atletico Salso"},
	"pro_3": {"name": "Provincia: scontro diretto", "line": "Chi vince sale, chi perde resta qui.", "rival": "Pol. Tufo"},
	"province_cup": {"name": "Coppa di provincia", "line": "Una finale secca sotto i riflettori.", "rival": "Fortitudo"},
	"top_1": {"name": "Massima serie: esordio", "line": "Adesso ti guardano tutti.", "rival": "Juvenzia"},
	"top_2": {"name": "Massima serie: big match", "line": "Contro i campioni in carica.", "rival": "Internazia"},
	"top_3": {"name": "Massima serie: volata", "line": "Ultime giornate, un punto di distacco.", "rival": "Milanello"},
	"title": {"name": "Sfida scudetto", "line": "Novanta minuti per cucirselo sul petto.", "rival": "Romana"},
	"continental": {"name": "Coppa dei Continenti", "line": "Le migliori squadre, una sera sola.", "rival": "Real Madrina"},
	"world_cup": {"name": "Mondiale", "line": "Con la maglia della nazionale.", "rival": "Brasilia"},
	"final": {"name": "Finale mondiale", "line": "Chi segna qui vince il Pallone di Platino.", "rival": "Argentia"},
}

const TROPHY_TEXT := {
	"street_cup": "Coppa del campetto", "youth_cup": "Trofeo primavera",
	"province_cup": "Coppa di provincia", "title": "Scudetto",
	"continental": "Coppa dei Continenti", "world_cup": "Coppa del Mondo",
	"platinum_ball": "Pallone di Platino",
}

const ITEM_TEXT := {
	"boots_shot_1": "Scarpe Bomber", "boots_drib_1": "Scarpe Finta", "boots_pass_2": "Scarpe Regista",
	"boots_ctrl_2": "Scarpe Velluto", "boots_shot_3": "Scarpe Cannone", "boots_drib_3": "Scarpe Tunnel",
	"boots_ctrl_4": "Scarpe Calamita", "boots_shot_5": "Scarpe Platino",
	"shirt_1": "Maglia Bar Sport", "shirt_2": "Maglia Pasta Gino", "shirt_3": "Maglia Volt Energia",
	"shirt_4": "Maglia Aerolinee Sud",
	"home_room": "Stanza in affitto", "home_flat": "Bilocale", "home_loft": "Attico",
	"home_villa": "Villa sul mare",
	"car_scooter": "Motorino", "car_city": "Utilitaria", "car_sport": "Sportiva",
}

const KIND_TEXT := {"boots": "Scarpe", "shirt": "Maglie", "home": "Case", "car": "Mezzi"}
## Cosa vende ogni luogo.
const SELLS := {"shop": ["boots", "shirt"], "estate": ["home"], "dealer": ["car"]}


static func stage_by_id(id: String) -> Dictionary:
	if id == PICKUP.id:
		return PICKUP
	for s: Dictionary in STAGES:
		if s.id == id:
			return s
	return {}


static func item_by_id(id: String) -> Dictionary:
	for i: Dictionary in ITEMS:
		if i.id == id:
			return i
	return {}


static func venue(stage: Dictionary) -> String:
	return "stadium" if stage.tier >= STADIUM_TIER else "pitch"
