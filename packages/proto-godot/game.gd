extends Node
## Stato della prova: la carriera del prototipo città ridotta alla prima tappa e alla sua scena.
## Niente salvataggio: a ogni avvio si riparte da casa.

signal changed
## Il salvataggio ha smesso di riuscire, o è tornato a riuscire: chi mostra l'avviso si aggiorna.
signal save_state_changed

## Le prove a schermo scrivono su un file loro: non toccano la carriera di chi gioca sul Mac.
var testing := OS.get_environment("SHOTS_PLAN") != "" or "res://test/shots.tscn" in OS.get_cmdline_args()
var SAVE_PATH := "user://career-test.json" if testing else "user://career.json"
const SAVE_VERSION := 1
## Esito dell'ultima scrittura ("" se riuscita) e da quale file è arrivata l'ultima lettura.
var save_error := ""
var save_recovered := ""
## Vero se all'avvio c'era un salvataggio che non si leggeva: copiato in .scartato, carriera nuova.
var save_discarded := false
## Regola in prova sul tiro respinto da un difensore: "gol" (vale come palla persa, com'era) oppure
## "sprecata" (azione finita senza gol per nessuno). Sta fuori dal salvataggio della carriera.
const BLOCKED_RULES := ["gol", "sprecata"]
var VARIANTS_PATH := "user://varianti-test.json" if testing else "user://varianti.json"
var blocked_rule := "gol"
const BOND_LIMIT := 8
const BONDS := ["coach", "rival", "press"]
var money := Career.START_MONEY
var fame := 0
## Abilità allenate, senza le scarpe.
var skills := {}
## Tappe della scala già vinte: indice della prossima.
var ladder := 0
var owned: Array = []
## Oggetto in uso per tipo: {"boots": id, "shirt": id, "home": id, "car": id}.
var equipped := {}
var trophies: Array = []
var matches := 0
var wins := 0
## Scena della trama in attesa (id di StoryData), vuota se non ce n'è.
var story_id := ""
var story_pending: bool:
	get:
		return story_id != ""
	set(v):
		story_id = (story_id if story_id != "" else "campetto") if v else ""
## Prologo già visto: si mostra una volta sola per carriera.
var intro_seen := false
## Tappe per cui il rimborso della sconfitta è già stato pagato: una volta sola per tappa.
var refunds: Array = []
## Tappe di cui si è centrato l'obiettivo: una stella a testa.
var stars: Array = []
## Scheda «Come si gioca» già mostrata al primo ingresso in città.
var guide_seen := false
## Risposta data a ogni scena già vista: id -> indice della scelta.
var answers := {}
var bonds := {"coach": 0, "rival": 0, "press": 0}
## Tappa che si sta per giocare o si è appena giocata.
var stage_id := "rival"
## Posizione in città, in metri; si riparte da qui tornando da partita e scena.
var city_pos := Vector2(10, 4.6)
var theme: Theme


func _ready() -> void:
	theme = _make_theme()
	RenderingServer.set_default_clear_color(Pal.BACKDROP)
	reset(false)
	load_career()
	_load_variants()


func reset(write := true) -> void:
	money = Career.START_MONEY
	fame = 0
	skills = {}
	for k in ["shooting", "dribbling", "passing", "control"]:
		skills[k] = Career.START_SKILL
	ladder = 0
	owned = [Career.START_HOME]
	equipped = {"home": Career.START_HOME}
	trophies = []
	matches = 0
	wins = 0
	story_id = ""
	answers = {}
	intro_seen = false
	refunds = []
	stars = []
	guide_seen = false
	bonds = {"coach": 0, "rival": 0, "press": 0}
	stage_id = "rival"
	city_pos = Vector2(10, 4.6)
	if write:
		save()
		changed.emit()


# ------------------------------------------------------------------ scala


func next_stage() -> Dictionary:
	return Career.STAGES[ladder] if ladder < Career.STAGES.size() else {}


## Livello di carriera: quello della prossima tappa, l'ultimo a scala finita.
func tier() -> int:
	return Career.STAGES[mini(ladder, Career.STAGES.size() - 1)].tier


func has_won(id: String) -> bool:
	for i in mini(ladder, Career.STAGES.size()):
		if Career.STAGES[i].id == id:
			return true
	return false


## Cosa si gioca in un luogo: la prossima tappa se è qui, le ultime già vinte, la partitella.
func playable_at(place: String) -> Array:
	var out: Array = []
	var next := next_stage()
	if not next.is_empty() and Career.venue(next) == place:
		out.append(next)
	var replays := 0
	for i in range(mini(ladder, Career.STAGES.size()) - 1, -1, -1):
		if Career.venue(Career.STAGES[i]) == place and replays < 2:
			out.append(Career.STAGES[i])
			replays += 1
	if place == "pitch":
		out.append(Career.PICKUP)
	return out


func stage() -> Dictionary:
	return Career.stage_by_id(stage_id)


func rival_name() -> String:
	return Career.STAGE_TEXT[stage_id].rival


# ------------------------------------------------------------------ oggetti e abilità


func _equipped_item(kind: String) -> Dictionary:
	return Career.item_by_id(equipped.get(kind, ""))


## Abilità in campo: quelle allenate più le scarpe ai piedi.
func effective_skills() -> Dictionary:
	var out := skills.duplicate()
	var boots := _equipped_item("boots")
	if not boots.is_empty():
		out[boots.skill] = mini(Career.MAX_EFFECTIVE_SKILL, out[boots.skill] + boots.bonus)
	return out


## Tetto dell'allenamento: livello di carriera più la casa.
func skill_cap() -> int:
	var home := _equipped_item("home")
	return mini(Career.MAX_SKILL, Career.TIERS[tier()].skill_cap + home.get("cap", 0))


func sponsor_share() -> float:
	return _equipped_item("shirt").get("sponsor", 0.0)


func city_speed() -> float:
	return _equipped_item("car").get("speed", 1.0)


## Quanto pesa un rapporto: il suo valore, entro BOND_STEPS in un verso o nell'altro.
func bond_level(bond: String) -> int:
	return clampi(bonds[bond], -Career.BOND_STEPS, Career.BOND_STEPS)


## Un Mister che ti stima ti allena a meno; uno che non ti sopporta te lo fa pagare.
func train_cost() -> int:
	var base: int = Career.TIERS[tier()].train_cost
	return maxi(1, roundi(base * (1.0 - Career.COACH_TRAIN_STEP * bond_level("coach"))))


## La stampa dalla tua parte porta ingaggi migliori; contro, li abbassa.
func press_share() -> float:
	return Career.PRESS_PRIZE_STEP * bond_level("press")


## Tick in più (o in meno) prima del contrasto: la voce che gira su di te fra gli avversari.
func rival_ticks() -> int:
	var b: int = bonds["rival"]
	return 1 if b >= Career.RIVAL_TACKLE_AT else (-1 if b <= -Career.RIVAL_TACKLE_AT else 0)


func goal_bonus(st: Dictionary) -> int:
	return roundi(st.money * Career.GOAL_SHARE)


## Obiettivo centrato: solo vincendo. stats come in finish_match, più goals e against.
static func goal_met(st: Dictionary, stats: Dictionary) -> bool:
	if not st.has("goal") or stats.goals <= stats.against:
		return false
	var g: Dictionary = st.goal
	match g.kind:
		"clean":
			return stats.conceded == 0
		"margin":
			return stats.goals - stats.against >= g.n
		"goals":
			return stats.goals >= g.n
	return stats.get(g.kind, 0) >= g.n


func _raise(skill: String, by: int) -> int:
	var next: int = maxi(skills[skill], mini(skill_cap(), skills[skill] + by))
	var d: int = next - skills[skill]
	skills[skill] = next
	return d


func train(skill: String) -> bool:
	if money < train_cost() or skills[skill] >= skill_cap():
		return false
	money -= train_cost()
	_raise(skill, Career.TRAIN_GAIN)
	_commit()
	return true


## "ok", "owned", "locked" (livello troppo basso) o "money".
func check_buy(id: String) -> String:
	var item := Career.item_by_id(id)
	if owned.has(id):
		return "owned"
	if item.min_tier > tier():
		return "locked"
	return "ok" if money >= item.price else "money"


## Compra e mette subito in uso.
func buy(id: String) -> bool:
	if check_buy(id) != "ok":
		return false
	var item := Career.item_by_id(id)
	money -= item.price
	owned.append(id)
	equipped[item.kind] = id
	_commit()
	return true


func equip(id: String) -> bool:
	if not owned.has(id):
		return false
	equipped[Career.item_by_id(id).kind] = id
	_commit()
	return true


# ------------------------------------------------------------------ partita


## Parametri di una tappa: difficoltà del livello, difensori e ordine degli scenari.
func match_params(base: Dictionary) -> Dictionary:
	var st := stage()
	var d: Dictionary = Career.TIERS[st.tier]
	var p := base.duplicate(true)
	p.keeper.speed = d.keeper_speed
	p.keeper.reactionTicks = d.keeper_reaction
	p.defender.speed = d.defender_speed
	p.defender.tackleDelayTicks = maxi(1, d.tackle_delay + rival_ticks())
	p.mate.passing = d.mate_passing
	p.mate.shotPower = d.mate_power
	var all: Array = SimParams.scenarios_with(st.defenders, base.challenge.scenarios)
	var from := 0
	for i in all.size():
		if all[i].id == st.first:
			from = i
	var ordered: Array = all.slice(from) + all.slice(0, from)
	p.challenge.scenarios = ordered
	p.challenge.secondScenarios = ordered
	return p


func prize(st: Dictionary, won: bool) -> int:
	if not won:
		# Il rimborso aiuta chi è fermo su una tappa nuova; ripetuto diventerebbe uno stipendio.
		var refund: bool = st.kind != "pickup" and not has_won(st.id) and not refunds.has(st.id)
		return roundi(st.money * Career.LOSS_SHARE) if refund else 0
	var replay: bool = st.kind != "pickup" and has_won(st.id)
	var full: float = st.money * (Career.REPLAY_SHARE if replay else 1.0)
	return roundi(full * (1.0 + press_share()))


## Palla persa: contrasto subito, palla fuori o passaggio intercettato. Il tiro respinto da un
## difensore conta solo con la regola "gol".
func turnover(o: Dictionary) -> bool:
	if o.get("cause", "") == "shot_blocked" and blocked_rule != "gol":
		return false
	return o.kind == "lost" or o.kind == "intercepted"


func set_blocked_rule(rule: String) -> void:
	blocked_rule = rule if rule in BLOCKED_RULES else "gol"
	var f := FileAccess.open(VARIANTS_PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify({"blocked_rule": blocked_rule}))


func _load_variants() -> void:
	# La variabile d'ambiente serve alle prove sul Mac; sul telefono la regola si cambia da Casa.
	var forced := OS.get_environment("OUT_RESPINTO")
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(VARIANTS_PATH)) if FileAccess.file_exists(VARIANTS_PATH) else null
	var saved: String = str(data.get("blocked_rule", "gol")) if typeof(data) == TYPE_DICTIONARY else "gol"
	var rule := forced if forced != "" else ("gol" if testing else saved)
	blocked_rule = rule if rule in BLOCKED_RULES else "gol"


## Avviso per chi gioca quando il salvataggio non è andato come doveva; vuoto se è tutto a posto.
func save_notice() -> String:
	if save_error != "":
		return T.SAVE_FAILED
	if save_discarded:
		return T.SAVE_DISCARDED
	return T.SAVE_FROM_BACKUP if save_recovered == ".bak" else ""


## Gol subiti: ogni palla persa è un contropiede che l'avversario chiude in rete.
func conceded(results: Array) -> int:
	var n := 0
	for o: Dictionary in results:
		if turnover(o):
			n += 1
	return n


## Crescita dopo la partita: un punto per ciò che si è fatto davvero in campo, fino al tetto.
func grow(stats: Dictionary) -> Dictionary:
	var out := {}
	var earned := {
		"shooting": stats.own_goals > 0,
		"passing": stats.assists > 0,
		"dribbling": stats.dribbles > 0,
		"control": stats.conceded == 0,
	}
	for skill: String in earned:
		if earned[skill]:
			var d := _raise(skill, 1)
			if d > 0:
				out[skill] = d
	return out


## Chiude la partita della tappa in corso: premi, sponsor, salita di scala, trofeo, crescita.
func finish_match(goals: int, against := 0, stats := {}) -> Dictionary:
	var st := stage()
	var won: bool = goals > against
	var next := next_stage()
	var advanced: bool = won and not next.is_empty() and next.id == st.id
	var base := prize(st, won)
	if not won and base > 0:
		refunds.append(st.id)
	var sponsor := roundi(base * sponsor_share()) if won else 0
	money += base + sponsor
	matches += 1
	if won:
		wins += 1
	var trophy := ""
	var tier_before := tier()
	if advanced:
		fame += st.fame
		ladder += 1
		if st.has("trophy"):
			trophy = st.trophy
			trophies.append(trophy)
		story_id = StoryData.after(st.id).get("id", "")
	var growth := grow(stats) if not stats.is_empty() else {}
	# Obiettivo della tappa: stella e premio alla prima volta, anche rigiocandola.
	var goal := {}
	if st.has("goal") and not stats.is_empty():
		var all := stats.duplicate()
		all["goals"] = goals
		all["against"] = against
		var met := goal_met(st, all)
		var fresh: bool = met and not stars.has(st.id)
		if fresh:
			stars.append(st.id)
			money += goal_bonus(st)
		goal = {"met": met, "had": stars.has(st.id) and not fresh, "bonus": goal_bonus(st) if fresh else 0}
	_commit()
	return {
		"goal": goal,
		"won": won, "draw": goals == against, "money": base, "sponsor": sponsor,
		"fame": st.fame if advanced else 0, "growth": growth, "trophy": trophy,
		"advanced": advanced, "new_tier": tier() if tier() > tier_before else -1,
		"finished": advanced and next_stage().is_empty(),
	}


# ------------------------------------------------------------------ salvataggio


func _commit() -> void:
	save()
	changed.emit()


func save() -> void:
	var data := {
		"version": SAVE_VERSION, "money": money, "fame": fame, "skills": skills, "ladder": ladder,
		"owned": owned, "equipped": equipped, "trophies": trophies, "matches": matches,
		"wins": wins, "story_pending": story_pending, "story_id": story_id,
		"answers": answers, "intro_seen": intro_seen, "refunds": refunds,
		"stars": stars, "guide_seen": guide_seen, "bonds": bonds,
		"city_pos": [city_pos.x, city_pos.y],
	}
	var before := save_error
	save_error = "" if _write_safely(JSON.stringify(data)) else "scrittura"
	if save_error != before:
		save_state_changed.emit()
	if save_error != "":
		push_warning("Salvataggio non riuscito: resta valido quello precedente")


## Scrive accanto al salvataggio, rilegge, e solo allora scambia i file: un'app chiusa a metà
## scrittura lascia sempre almeno un salvataggio intero (quello nuovo, o il precedente in .bak).
func _write_safely(text: String) -> bool:
	var tmp := SAVE_PATH + ".tmp"
	var bak := SAVE_PATH + ".bak"
	var f := FileAccess.open(tmp, FileAccess.WRITE)
	if f == null:
		return false
	f.store_string(text)
	f.close()
	if _read_save(tmp).is_empty():
		return false
	var dir := DirAccess.open("user://")
	if dir == null:
		return false
	# In riserva va solo un salvataggio che si legge: uno rotto non deve coprire quello buono.
	if not _read_save(SAVE_PATH).is_empty():
		dir.remove(bak.get_file())
		dir.rename(SAVE_PATH.get_file(), bak.get_file())
	else:
		dir.remove(SAVE_PATH.get_file())
	return dir.rename(tmp.get_file(), SAVE_PATH.get_file()) == OK


## Un salvataggio leggibile e di questa versione, altrimenti un dizionario vuoto.
func _read_save(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {}
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	if typeof(data) != TYPE_DICTIONARY or int(data.get("version", 0)) != SAVE_VERSION:
		return {}
	for k: String in ["money", "fame", "ladder", "matches", "wins"]:
		if not typeof(data.get(k)) in [TYPE_FLOAT, TYPE_INT]:
			return {}
	for k: String in ["skills", "equipped", "bonds"]:
		if typeof(data.get(k)) != TYPE_DICTIONARY:
			return {}
	for k: String in ["owned", "trophies"]:
		if typeof(data.get(k)) != TYPE_ARRAY:
			return {}
	var pos: Variant = data.get("city_pos")
	if typeof(pos) != TYPE_ARRAY or pos.size() != 2:
		return {}
	# Anche ciò che si converte dopo va controllato qui: un file accettato e poi rifiutato a metà
	# lettura lascerebbe una carriera mista e la riserva non verrebbe provata.
	var numbers: Array = pos + data.skills.values() + data.bonds.values()
	for v: Variant in numbers:
		if not typeof(v) in [TYPE_FLOAT, TYPE_INT]:
			return {}
	var optional := {
		"answers": TYPE_DICTIONARY, "refunds": TYPE_ARRAY, "stars": TYPE_ARRAY, "story_id": TYPE_STRING,
		"story_pending": TYPE_BOOL, "intro_seen": TYPE_BOOL, "guide_seen": TYPE_BOOL,
	}
	for k: String in optional:
		if data.has(k) and typeof(data[k]) != optional[k]:
			return {}
	return data


## Carica la carriera salvata; un file assente, rotto o di un'altra versione lascia la nuova.
func load_career() -> bool:
	# Le prove partono da una carriera nuova, tranne quella che riapre il salvataggio.
	var fresh: bool = testing and OS.get_environment("SHOTS_PLAN") != "resume_open" and OS.get_environment("SHOTS_KEEP") == ""
	if fresh:
		return false
	return load_from_disk()


## Prova il salvataggio, poi quello appena scritto e non ancora scambiato, poi la riserva.
func load_from_disk() -> bool:
	save_recovered = ""
	save_discarded = false
	var data := {}
	for suffix: String in ["", ".tmp", ".bak"]:
		data = _read_save(SAVE_PATH + suffix)
		if not data.is_empty():
			save_recovered = suffix
			break
	# Un file che c'è ma non si legge (rotto, o di una versione più nuova) verrebbe coperto dalla
	# prossima scrittura: se ne tiene una copia anche quando la carriera si recupera da un altro file.
	if save_recovered != "" or data.is_empty():
		if FileAccess.file_exists(SAVE_PATH):
			DirAccess.copy_absolute(ProjectSettings.globalize_path(SAVE_PATH), ProjectSettings.globalize_path(SAVE_PATH + ".scartato"))
			save_discarded = data.is_empty()
	if data.is_empty():
		return false
	if save_recovered == ".tmp":
		# Il file appena recuperato diventa subito quello principale: la prossima scrittura riapre
		# .tmp da zero, e una chiusura in quel momento lo lascerebbe troncato senza altro di recente.
		var dir := DirAccess.open("user://")
		if dir != null:
			dir.remove(SAVE_PATH.get_file())
			dir.rename((SAVE_PATH + ".tmp").get_file(), SAVE_PATH.get_file())
	money = int(data.money)
	fame = int(data.fame)
	for k: String in skills:
		skills[k] = int(data.skills.get(k, Career.START_SKILL))
	ladder = clampi(int(data.ladder), 0, Career.STAGES.size())
	owned = Array(data.owned)
	equipped = Dictionary(data.equipped)
	trophies = Array(data.trophies)
	matches = int(data.matches)
	wins = int(data.wins)
	# I salvataggi precedenti alle 19 scene avevano solo il sì/no della prima.
	story_id = String(data.get("story_id", "campetto" if bool(data.get("story_pending", false)) else ""))
	if StoryData.by_id(story_id).is_empty():
		story_id = ""
	answers = Dictionary(data.get("answers", {}))
	# Chi ha già giocato non rivede il prologo.
	intro_seen = bool(data.get("intro_seen", matches > 0))
	refunds = Array(data.get("refunds", []))
	stars = Array(data.get("stars", []))
	guide_seen = bool(data.get("guide_seen", matches > 0))
	for b: String in bonds:
		bonds[b] = int(data.bonds.get(b, 0))
	city_pos = Vector2(data.city_pos[0], data.city_pos[1])
	return true


## Applica la risposta alla scena in attesa; negli esiti va solo ciò che è cambiato davvero.
func answer_scene(choice: int) -> Dictionary:
	var scene := StoryData.by_id(story_id)
	var def: Dictionary = scene.choices[choice]
	var moved := {}
	for b in BONDS:
		var d: int = def.bonds.get(b, 0)
		if d == 0:
			continue
		var next: int = clampi(bonds[b] + d, -BOND_LIMIT, BOND_LIMIT)
		if next != bonds[b]:
			moved[b] = d
		bonds[b] = next
	var before := money
	if def.has("money_share"):
		money = maxi(0, money + roundi(Career.stage_by_id(scene.after).money * def.money_share))
	var skill := ""
	if def.has("skill") and _raise(def.skill, 1) > 0:
		skill = def.skill
	answers[story_id] = choice
	story_id = ""
	_commit()
	return {"choice": choice, "bonds": moved, "money": money - before, "skill": skill}


## Radice dell'interfaccia di una scena, sopra il gioco. Il tema non attraversa i nodi che non
## sono controlli, quindi va messo qui e non sulla finestra.
func ui_root(parent: Node) -> Control:
	var layer := CanvasLayer.new()
	parent.add_child(layer)
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.theme = theme
	layer.add_child(root)
	return root


## Margini sicuri in unità di schermo logico (tacca e barra di casa); zero fuori dai telefoni.
func safe_margins() -> Dictionary:
	var out := {"top": 0.0, "bottom": 0.0}
	if not OS.has_feature("mobile"):
		return out
	var win := DisplayServer.window_get_size()
	var safe := DisplayServer.get_display_safe_area()
	var view := get_viewport().get_visible_rect().size
	if win.y <= 0:
		return out
	var k := view.y / win.y
	out.top = maxf(0.0, safe.position.y * k)
	out.bottom = maxf(0.0, (win.y - safe.end.y) * k)
	return out


func _make_theme() -> Theme:
	# Font pixel incluso nell'app (OFL, vedi ASSETS.md): senza sfumatura resta netto.
	var font: FontFile = load("res://assets/fonts/ComicNeue-Bold.ttf")
	var t := Theme.new()
	t.default_font = font
	t.default_font_size = 16
	t.set_color("font_color", "Label", Pal.TEXT)
	t.set_constant("line_spacing", "Label", 4)
	t.set_stylebox("panel", "PanelContainer", Pal.box(Pal.PANEL))
	t.set_stylebox("normal", "Button", Pal.box(Pal.RAISED, Pal.LINE, 4, 12))
	t.set_stylebox("hover", "Button", Pal.box(Pal.RAISED, Pal.LINE, 4, 12))
	t.set_stylebox("pressed", "Button", Pal.box(Pal.PANEL, Pal.LINE, 4, 12))
	t.set_stylebox("focus", "Button", StyleBoxEmpty.new())
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		t.set_color(c, "Button", Pal.TEXT)
	return t
