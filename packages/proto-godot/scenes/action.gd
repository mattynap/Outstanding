extends Node2D
## La partita: cinque azioni della prima tappa (scenes/ActionScene.ts del prototipo, senza
## gli esercizi). La simulazione decide tutto; qui si legge l'input e si disegna.
## Rispetto a Phaser: passo fisso del motore (_physics_process), profondità con l'ordinamento
## per y, pannelli con i contenitori di Godot.

const BODIES := ["player", "mate", "keeper", "def0", "def1", "def2"]
const TEXTURES := {
	"player": "kit_player", "mate": "kit_mate", "keeper": "kit_keeper", "def": "kit_defender"
}
## Sotto questa velocità (m/s) chi non ha un verso proprio guarda il suo riferimento.
const NPC_TURN_SPEED := 0.5
const DRIBBLE_NOTE_MS := 1000.0
const STUNNED_ALPHA := 0.5
const JOYSTICK_RADIUS := 60.0
const MATE_HIT_RADIUS := 40.0
const DRIBBLE_RADIUS := 36.0
const SHOOT_RADIUS := 46.0
const PASS_RADIUS := 36.0
## Un comando dato mentre la palla è staccata dal piede resta valido per questi passi.
const BUFFER_TICKS := 18
## Quota di porta, dal centro, che la mira può raggiungere: il resto è il palo.
const AIM_REACH := 0.82
const AIM_GAIN := 1.5
const CUE_HOLD := 4.0
const CUE_WINDUP := 7.0
const CUE_TICK := 9.0
const CUE_ARROW := 9.0
const MAX_FRAME_MS := 250.0
const PANEL_MARGIN := 16.0
const PANEL_CENTER := {"intro": 0.45, "transition": 0.62, "summary": 0.5}
const GOAL_HEIGHT := 2.1
const NET_DEPTH := 1.8
## Margini della telecamera in metri: dal bordo dello schermo, oltre il palo, oltre la linea.
const EDGE_MARGIN := 4.0
const GOAL_MARGIN := 1.0
const SIDE_MARGIN := 0.5
const TOTAL_ACTIONS := 5
## Smarcamento del compagno: velocità, ogni quanto ci ripensa, griglia dei posti e pesi.
const MATE_RUN := {
	"speed": 5.2, "rethinkTicks": 12, "arrive": 0.3, "grid": 2.5,
	"sideMargin": 3.0, "deepest": 17.0, "nearest": 6.0,
	"laneSlack": 1.6, "laneCost": 8.0, "shotCost": 3.0,
	"freeCap": 6.0, "freeGain": 0.5,
	"minFromPlayer": 7.0, "crowdCost": 1.0, "maxFromPlayer": 16.0, "farCost": 0.4,
	"rangeShare": 0.55, "rangeCost": 0.6, "travelCost": 0.05, "stay": 0.6, "returnEdge": 3.0,
}
## Metri di campo visibili in larghezza.
const VIEW_METERS := 16.0
## Altezza di un giocatore in metri e della figura nello sprite in pixel.
const PLAYER_HEIGHT := 1.8
const FIGURE_PX := 31.0
const BALL_RADIUS := 0.13
## Quota di schermo, dall'alto, a cui la telecamera tiene il giocatore e la porta al più vicino.
const CAM_PLAYER := 0.6
const CAM_GOAL_TOP := 0.2
const CAM_SMOOTH := 0.12
## Pubblico dietro la porta: di base, per punto di fama, al massimo.
const CROWD := {"base": 9, "max": 40}
## Dispersione del tiro a piena potenza, come quota di quella massima della simulazione: la
## potenza costa precisione e l'abilità di Tiro la restituisce. Prima proposta, da provare.
const SHOT_WILDNESS := 0.5
## Partite in cui il pannello d'inizio spiega i comandi.
const HELP_MATCHES := 2
## Contropiede dopo una palla persa, solo da vedere: per quanto il pannello aspetta (ms), a che
## velocità scappa chi ha preso palla (m/s), quando arriva la scritta del gol subito (ms).
const COUNTER := {"ms": 1300.0, "speed": 8.0, "grab_ms": 160.0, "ball_ahead": 0.6, "shout_ms": 650.0}
## I pollici sono ancora sui comandi: per questo tempo un tocco non salta il pannello (ms).
const TAP_GUARD_MS := 450.0
const CROWD_SHIRTS := [0xd94f4f, 0x4a74cc, 0xe8c547, 0x5fb573, 0xe0e0e0, 0x9b6bd1]
const CROWD_HAIR := [0x2a1e1e, 0x4a2f22, 0x1a1a22, 0x8a8a8a, 0x6b3a22]
const CROWD_SKIN := [0xf0c9a0, 0xd9a877, 0xa9744a, 0x7a4f30]

const GRASS_A := 0x2f7a35
const GRASS_B := 0x2a6e30
const BEYOND := 0x1f5626
const FIELD_LINE := 0xe8f2e4
const NET := 0xdfe8e0
const POST := 0xf7f7f2
## Scia e sbuffo del calcio (view/kickFx.ts): lunghezza in metri, spessore in raggi di palla.
const FX := {
	"trail_len": [0.3, 2.6], "trail_w": [0.5, 1.5],
	"puff_ms": [90.0, 170.0], "puff_r": [0.25, 0.7], "puff_start": 0.35,
}

## Sensazione di gioco, solo vista: la simulazione non ne sa nulla. Scossa a trauma che decade in
## tempo reale, fermo-immagine all'impatto, palla che si allunga in volo, tuffo ed esultanza.
const FEEL := {
	"decay": 1.6, "shake_px": Vector2(10, 7),
	"trauma": {"shot": [0.12, 0.42], "post": 0.55, "parry": 0.45, "tackle": 0.3, "goal": 0.9, "concede": 0.6},
	"stop_from_power": 0.55, "stop_shot": [0.035, 0.06], "stop_post": 0.06, "stop_goal": 0.1, "stop_scale": 0.05,
	"stretch": 0.4,
	"net_push": 1.2, "net_ms": 260.0,
	"dive_ms": 280.0, "dive_hold_ms": 220.0, "dive_up_ms": 320.0, "dive_angle": 1.3, "dive_reach": 1.3, "dive_hop": 0.35,
	"party_delay_ms": 250.0, "party_speed": 7.0, "party_ms": 1100.0, "hop_m": 0.45, "hop_ms": 330.0,
}

var params: Dictionary
var challenge: Dictionary
## Premi della partita appena chiusa; c'è solo nel riepilogo.
var report := {}
var prev: Dictionary
var cur: Dictionary
## Pixel per metro, schiacciamento verticale e pixel di schermo per pixel di sprite.
var px := 16.0
var v_scale := 0.8
## Il luogo della partita: decide fondo, luce e ombre.
var venue := "grass"
var sprite_k := 1.0
## Centro orizzontale della telecamera, in metri di campo.
var cam_x := 0.0
var router: PointerRouter
var poses := {}
var sprites := {}
var body_at := {}
var ball_at := Vector2.ZERO
## Dribbling riusciti nella partita: contano per la crescita.
var dribbles := 0
var skill_box: VBoxContainer
var cam_y := -1.0
var crowd: Node2D
var fans: Array[Dictionary] = []
## Il pubblico salta fino a questo istante (ms).
var cheer_until := 0.0
## Comando in attesa che la palla torni sul piede: {"kind", "power"?, "ticks"}.
var buffered := {}
var buttons := {}
## Ultimo tiro e ultimo urto: punto, potenza e istante, per sbuffo e scia.
var last_shot := {}
var last_bounce := {}
## Recupero del calcio che prosegue a esito deciso, per chi stava calciando.
var late_kick := {}
var late_kick_of := {}
var mate_px := Vector2.ZERO
var mate_offscreen := false
var dribble_note_until := 0.0
var panel_key := ""
## Palla persa in corso: {"body": chi scappa con la palla, vuoto se è uscita, "at": istante}.
var counter := {}
## Il pannello compare da questo istante e accetta tocchi da quest'altro (ms).
var panel_from := 0.0
var tap_from := 0.0
var safe := {"top": 0.0, "bottom": 0.0}

## Scossa della telecamera in pixel: parte al gol e si spegne da sola.
var trauma := 0.0
var shake_t := 0.0
var last_render_us := 0
var stop_id := 0
## Tuffo del portiere e festa dopo il gol: partono da un evento, li muove solo il disegno.
var dive := {}
var party := {}
var confetti: CPUParticles2D
var flash: ColorRect
var shout: Label
var shout_tween: Tween

var field: Node2D
var pitch: Node2D
var shadows: Node2D
var goal_frame: Node2D
var ball_node: Node2D
var overlay: Control
var status_label: Label
var dribble_note: Label
var panel: PanelContainer
var panel_title: Label
var panel_lines: Label
var panel_rows: Label
var panel_hint: Label
var panel_bar: ProgressBar
var panel_buttons: VBoxContainer


func _ready() -> void:
	# Tutti i campioni del dito, non uno per fotogramma: servono a potenza e curva dello swipe.
	Input.use_accumulated_input = false
	Sfx.music("match")
	# Più si sale nella carriera, più gente c'è e più si sente.
	Sfx.crowd(float(Game.ladder) / Career.STAGES.size())
	safe = Game.safe_margins()
	params = Game.match_params(SimParams.defaults())
	params.mate["run"] = MATE_RUN
	challenge = SimChallenge.create_challenge()
	_compute_camera()
	var view := get_viewport_rect().size
	router = PointerRouter.new(view.x, _hotspots, JOYSTICK_RADIUS)
	_build_field()
	_build_hud()
	_start_action()
	get_viewport().size_changed.connect(_on_resize)


func _exit_tree() -> void:
	Input.use_accumulated_input = true
	Engine.time_scale = 1.0


func add_trauma(amount: float) -> void:
	trauma = clampf(trauma + amount, 0.0, 1.0)


## Fermo-immagine all'impatto: il tempo rallenta per un attimo e riparte dopo un'attesa in tempo
## reale. Con due impatti vicini riparte solo dall'ultimo.
func hit_stop(duration: float) -> void:
	stop_id += 1
	var mine := stop_id
	Engine.time_scale = FEEL.stop_scale
	await get_tree().create_timer(duration, true, false, true).timeout
	if mine == stop_id:
		Engine.time_scale = 1.0


func phase() -> String:
	return challenge.phase


## Inquadratura stretta: i personaggi si leggono sul telefono, la telecamera segue in profondità.
func _compute_camera() -> void:
	var view := get_viewport_rect().size
	px = view.x / VIEW_METERS
	# La figura disegnata è alta FIGURE_PX pixel: la scala la porta all'altezza vera di un giocatore,
	# così giocatori, porta e palla stanno nelle stesse proporzioni del campo.
	sprite_k = px * PLAYER_HEIGHT / FIGURE_PX


func _on_resize() -> void:
	_compute_camera()
	var view := get_viewport_rect().size
	router.screen_width = view.x
	pitch.queue_redraw()
	goal_frame.queue_redraw()


## Da metri di campo a pixel dentro il nodo del campo: si attacca verso l'alto dello schermo.
func fs(p: Vector2) -> Vector2:
	return Vector2(p.x * px, -p.y * px * v_scale)


func to_screen(p: Vector2) -> Vector2:
	return field.position + fs(p)


func _build_field() -> void:
	venue = Venue.kind(Game.stage().tier)
	field = Node2D.new()
	add_child(field)
	pitch = Node2D.new()
	pitch.z_index = -2
	pitch.draw.connect(_draw_pitch)
	field.add_child(pitch)
	crowd = Node2D.new()
	crowd.z_index = -2
	crowd.draw.connect(_draw_crowd)
	field.add_child(crowd)
	_seat_fans()
	shadows = Node2D.new()
	shadows.z_index = -1
	shadows.draw.connect(_draw_shadows)
	field.add_child(shadows)
	# Più vicino alla telecamera = più in basso sullo schermo = disegnato sopra.
	var sorted := Node2D.new()
	sorted.y_sort_enabled = true
	field.add_child(sorted)
	goal_frame = Node2D.new()
	goal_frame.draw.connect(_draw_goal_frame)
	sorted.add_child(goal_frame)
	ball_node = Node2D.new()
	ball_node.draw.connect(_draw_ball)
	sorted.add_child(ball_node)
	confetti = CPUParticles2D.new()
	confetti.emitting = false
	confetti.one_shot = true
	confetti.amount = 70
	confetti.lifetime = 1.5
	confetti.explosiveness = 0.92
	confetti.direction = Vector2(0, -1)
	confetti.spread = 75.0
	confetti.initial_velocity_min = 130.0
	confetti.initial_velocity_max = 320.0
	confetti.gravity = Vector2(0, 420)
	confetti.scale_amount_min = 3.0
	confetti.scale_amount_max = 5.0
	confetti.z_index = 50
	var colors := Gradient.new()
	colors.offsets = PackedFloat32Array([0.0, 0.34, 0.67, 1.0])
	colors.colors = PackedColorArray([Pal.ACCENT, Color.WHITE, Pal.rgb(0x4a74cc), Pal.rgb(0xe0567a)])
	confetti.color_initial_ramp = colors
	field.add_child(confetti)
	for body: String in BODIES:
		var key: String = TEXTURES["def" if body.begins_with("def") else body]
		var s := Animator.make_sprite(load("res://assets/%s.png" % key))
		if Venue.sunlit(venue):
			s.modulate = Venue.FIGURE_TINT
		sprites[body] = s
		sorted.add_child(s)


func _build_hud() -> void:
	var hud := Game.ui_root(self)
	overlay = Control.new()
	overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.draw.connect(_draw_overlay)
	hud.add_child(overlay)

	status_label = Pal.label("", 13, Color.WHITE)
	var status_box := Pal.box(Color(Pal.PANEL, 0.9), Pal.INK, 8, 6)
	status_label.add_theme_stylebox_override("normal", status_box)
	status_label.position = Vector2(6, 6 + safe.top)
	hud.add_child(status_label)
	for role: String in ["shoot", "pass", "dribble"]:
		var text: String = {"shoot": T.SHOOT_BUTTON, "pass": T.PASS_BUTTON, "dribble": T.DRIBBLE_BUTTON}[role]
		var l := Pal.label(text, 15 if role == "shoot" else 11, Color.WHITE)
		hud.add_child(l)
		buttons[role] = l
	dribble_note = Pal.label("", 14, Color.WHITE)
	dribble_note.add_theme_color_override("font_outline_color", Pal.INK)
	dribble_note.add_theme_constant_override("outline_size", 4)
	dribble_note.hide()
	hud.add_child(dribble_note)

	flash = ColorRect.new()
	flash.color = Color(1, 0.98, 0.88, 0)
	flash.set_anchors_preset(Control.PRESET_FULL_RECT)
	flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud.add_child(flash)
	shout = Pal.label(T.GOAL_SHOUT, 64, Pal.ACCENT)
	shout.add_theme_color_override("font_outline_color", Pal.INK)
	shout.add_theme_constant_override("outline_size", 12)
	shout.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	shout.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	shout.offset_top = 150
	shout.hide()
	hud.add_child(shout)

	panel = PanelContainer.new()
	hud.add_child(panel)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 14)
	panel.add_child(col)
	panel_title = Pal.wrapped("", 22, Color.WHITE)
	panel_lines = Pal.wrapped("", 16, Color.WHITE)
	panel_lines.add_theme_constant_override("line_spacing", 8)
	panel_rows = Pal.wrapped("", 13, Color.WHITE)
	panel_rows.add_theme_constant_override("line_spacing", 6)
	panel_hint = Pal.wrapped("", 12, Color(1, 1, 1, 0.6))
	for l: Label in [panel_title, panel_lines, panel_hint]:
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	panel_bar = ProgressBar.new()
	panel_bar.show_percentage = false
	panel_bar.max_value = 1.0
	panel_bar.custom_minimum_size = Vector2(0, 4)
	panel_bar.add_theme_stylebox_override("background", StyleBoxEmpty.new())
	var fill := StyleBoxFlat.new()
	fill.bg_color = Color(1, 1, 1, 0.5)
	panel_bar.add_theme_stylebox_override("fill", fill)
	panel_buttons = VBoxContainer.new()
	panel_buttons.add_theme_constant_override("separation", 14)
	skill_box = VBoxContainer.new()
	skill_box.add_theme_constant_override("separation", 6)
	for c: Control in [panel_title, panel_lines, panel_rows, skill_box, panel_hint, panel_buttons, panel_bar]:
		col.add_child(c)


func _unhandled_input(e: InputEvent) -> void:
	var now := float(Time.get_ticks_msec())
	if e is InputEventScreenTouch:
		if e.pressed:
			# Fuori dall'azione ogni tocco è del pannello: non diventa movimento né tiro.
			if _handle_ui_tap():
				return
			router.down(e.index, e.position, now)
		else:
			router.up(e.index, e.position, now)
	elif e is InputEventScreenDrag:
		router.move(e.index, e.position, now)


func _notification(what: int) -> void:
	# App in secondo piano: i rilasci delle dita possono non arrivare mai.
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_APPLICATION_PAUSED:
		if router:
			router.release_all()


func _handle_ui_tap() -> bool:
	if phase() == "action":
		return false
	if phase() == "transition" and accepts_tap():
		challenge = SimChallenge.skip_transition(challenge, params)
		_after_transition()
	return true


func accepts_tap() -> bool:
	return float(Time.get_ticks_msec()) >= tap_from


func _on_button(id: String) -> void:
	match id:
		"start":
			challenge = SimChallenge.start_challenge(challenge)
			_start_action()
		"back":
			# La scena della trama viene prima della città: la tappa resta vinta comunque.
			_go("story" if Game.story_pending else "city")
		"again":
			_go("story" if Game.story_pending else "action")


func _go(scene: String) -> void:
	get_tree().change_scene_to_file("res://scenes/%s.tscn" % scene)


func _process(delta: float) -> void:
	# Tempo di gioco limitato per fotogramma: una pausa lunga non salta la transizione.
	if phase() == "transition":
		var ms := minf(delta * 1000.0, MAX_FRAME_MS)
		challenge = SimChallenge.advance_transition(challenge, ms, params)
		_after_transition()
	_render(Engine.get_physics_interpolation_fraction())


func _physics_process(_delta: float) -> void:
	var ph := phase()
	if ph != "action" and ph != "transition":
		return
	if not cur.has("outcome"):
		_sim_step()
	# In transizione la simulazione è ferma ma il recupero del calcio si conclude.
	for body: String in BODIES:
		poses[body] = _anim_step(poses[body], body)
	if ph == "action" and cur.has("outcome"):
		_end_action()


## Dopo una transizione: azione successiva, oppure partita chiusa e premi incassati una volta.
func _after_transition() -> void:
	if phase() == "action":
		_start_action()
	if phase() != "summary" or not report.is_empty():
		return
	var s: Dictionary = SimChallenge.summarize(challenge, params)
	var against := Game.conceded(challenge.results)
	report = Game.finish_match(s.points, against, {
		"own_goals": s.ownGoals, "assists": s.assists, "dribbles": dribbles, "conceded": against,
	})
	# Il verdetto ha il suo suono: la musica gli fa posto.
	Sfx.duck(1.2)
	if report.won:
		Sfx.play("win")
	elif not report.draw:
		Sfx.play("lose")


func _sim_step() -> void:
	prev = cur
	var input := router.take_tick_input()
	# Palla al compagno o in viaggio verso di lui: «Passa» la richiama, e va alla simulazione subito.
	var recall: bool = input.has("pass") and (
		cur.ball.owner == "mate" or cur.ball.get("pass", {}).get("from") == "player"
	)
	if input.has("shoot_power"):
		buffered = {"kind": "shoot", "power": input.shoot_power, "ticks": BUFFER_TICKS}
	elif input.has("pass") and not recall:
		buffered = {"kind": "pass", "ticks": BUFFER_TICKS}
	input.erase("shoot_power")
	input.erase("pass")
	if recall:
		input["pass"] = true
	# Il comando parte appena la palla è sul piede: premere un attimo prima non va perso.
	if not buffered.is_empty():
		if cur.ball.owner == "player" and not cur.player.has("kick"):
			if buffered.kind == "shoot":
				var wild: float = randf_range(-1.0, 1.0) * buffered.power * buffered.power * SHOT_WILDNESS
				input["shoot"] = {"dir": _aim_dir(), "power": buffered.power, "curve": wild}
			else:
				input["pass"] = true
			buffered = {}
		else:
			buffered.ticks -= 1
			if buffered.ticks <= 0:
				buffered = {}
	cur = SimAction.step(cur, input, params)
	var now := float(Time.get_ticks_msec())
	for e: Dictionary in cur.events:
		# Colpo sotto le dita: dal browser su iPhone non si poteva.
		if e.type in ["shot", "post", "parry", "tackle", "save"]:
			Input.vibrate_handheld(40 if e.type == "post" else 18)
		if e.type == "shot" or e.type == "pass":
			Sfx.play("kick", 0.0 if e.type == "shot" else -5.0)
		match e.type:
			"shot":
				# Nel tick del tiro la palla ha già volato: il contatto è al piede.
				last_shot = {
					"origin": _kick_origin(cur, e.by),
					"power": _live_kick(cur, e.by).get("power", 0.0),
					"at": now,
				}
				var hit := clampf(last_shot.power, 0.0, 1.0)
				add_trauma(lerpf(FEEL.trauma.shot[0], FEEL.trauma.shot[1], hit))
				if hit >= FEEL.stop_from_power:
					hit_stop(lerpf(FEEL.stop_shot[0], FEEL.stop_shot[1], hit))
			"post":
				Sfx.play("post")
				add_trauma(FEEL.trauma.post)
				hit_stop(FEEL.stop_post)
				_note_bounce(cur.ball.vel.length() / params.rebound.postRestitution, now)
			"parry":
				Sfx.play("thud")
				add_trauma(FEEL.trauma.parry)
				_dive(now)
				_note_bounce(e.speed, now)
			"save":
				Sfx.play("catch")
				_dive(now)
			"tackle":
				Sfx.play("thud")
				add_trauma(FEEL.trauma.tackle)
				if e.has("speed"):
					_note_bounce(e.speed, now)
			"dribble":
				if e.result == "beaten":
					dribbles += 1
					Sfx.play("whoosh")
				dribble_note.text = T.DRIBBLE[e.result]
				var color := Pal.ACCENT if e.result == "beaten" else Color.WHITE
				dribble_note.add_theme_color_override("font_color", color)
				dribble_note_until = now + DRIBBLE_NOTE_MS


## Il portiere si butta dal lato della palla: di poco se la blocca, lungo se la respinge o la manca.
func _dive(now: float) -> void:
	var dx: float = cur.ball.pos.x - cur.keeper.pos.x
	dive = {"at": now, "side": 1.0 if dx >= 0.0 else -1.0, "reach": minf(absf(dx), FEEL.dive_reach)}


## Sbuffo nel punto dell'urto (palo, respinta, contrasto), grande quanto la velocità d'impatto.
func _note_bounce(hit_speed: float, now: float) -> void:
	last_bounce = {
		"origin": cur.ball.pos, "power": hit_speed / params.shot.maxSpeed, "at": now
	}


func _kick_origin(s: Dictionary, by: String) -> Vector2:
	if by == "mate":
		return s.mate.pos + s.mate.facing * params.pass.mateBallOffset
	return s.player.pos + s.player.facing * SimAction.ball_offset(s.skills, params)


## L'esito va alla sfida una volta sola; le dita ancora giù non valgono per l'azione dopo.
func _end_action() -> void:
	challenge = SimChallenge.record_outcome(challenge, cur.outcome, params)
	tap_from = float(Time.get_ticks_msec()) + TAP_GUARD_MS
	if cur.outcome.kind == "goal":
		Input.vibrate_handheld(90)
		Sfx.play("cheer")
		Sfx.crowd_roar()
		Sfx.duck(1.6)
		_celebrate()
	elif cur.outcome.kind == "saved":
		Sfx.play("ooh")
	elif cur.outcome.kind == "wide":
		Sfx.play("sigh")
	elif cur.outcome.kind == "timeout":
		Sfx.play("whistle_end", -4.0)
	elif Game.turnover(cur.outcome):
		Sfx.play("ooh", -4.0)
		_concede()
	else:
		# Tiro respinto con la regola "sprecata": l'azione finisce senza gol per nessuno.
		Sfx.play("sigh")
	prev = cur
	router.release_all()
	buffered = {}


## Chi parte in contropiede: il difensore più vicino alla palla; nessuno se la palla è uscita.
func _thief() -> String:
	if String(cur.outcome.cause).ends_with("_out"):
		return ""
	var best := ""
	var near := INF
	for i in cur.defenders.size():
		var d: float = cur.defenders[i].pos.distance_to(cur.ball.pos)
		if d < near:
			near = d
			best = "def%d" % i
	return best


## Palla persa: si vede l'avversario che scappa con la palla, poi il gol subito; il pannello aspetta.
func _concede() -> void:
	var now := float(Time.get_ticks_msec())
	counter = {"body": _thief(), "at": now}
	challenge.transitionMsLeft += COUNTER.ms
	panel_from = now + COUNTER.ms
	tap_from = panel_from + TAP_GUARD_MS
	Input.vibrate_handheld(60)
	flash.color = Color(Pal.DANGER, 0.3)
	create_tween().tween_property(flash, "color:a", 0.0, 0.35)
	var late := create_tween()
	late.tween_interval(COUNTER.shout_ms / 1000.0)
	late.tween_callback(func() -> void:
		# Saltata la transizione, il gol subito non suona sull'azione dopo.
		if phase() != "transition" or counter.is_empty():
			return
		Sfx.play("concede")
		Sfx.duck(1.0)
		add_trauma(FEEL.trauma.concede)
		_pop_shout(T.rival_goal(Game.rival_name()), 34, Pal.DANGER))


func _pop_shout(text: String, font_size: int, color: Color) -> void:
	shout.text = text
	shout.add_theme_font_size_override("font_size", font_size)
	shout.add_theme_color_override("font_color", color)
	shout.reset_size()
	shout.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	shout.offset_top = 150
	shout.show()
	shout.pivot_offset = shout.size / 2.0
	shout.scale = Vector2.ZERO
	if shout_tween:
		shout_tween.kill()
	shout_tween = create_tween()
	shout_tween.tween_property(shout, "scale", Vector2.ONE, 0.3).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	shout_tween.tween_interval(0.8)
	shout_tween.tween_property(shout, "scale", Vector2.ZERO, 0.15)
	shout_tween.tween_callback(shout.hide)


## Gol: coriandoli dalla porta, scossa, lampo e scritta che salta fuori.
func _celebrate() -> void:
	var now := float(Time.get_ticks_msec())
	add_trauma(FEEL.trauma.goal)
	hit_stop(FEEL.stop_goal)
	# Come per il gol subito, il pannello aspetta: prima si vede la festa. Un tocco la salta.
	challenge.transitionMsLeft += FEEL.party_ms
	panel_from = now + FEEL.party_ms
	# Su un tiro che entra il portiere si butta comunque, in ritardo.
	if dive.is_empty():
		_dive(now)
	# Chi ha segnato corre verso il pubblico dal lato della palla, l'altro lo raggiunge.
	var f: Dictionary = params.field
	var side := 1.0 if cur.ball.pos.x >= 0.0 else -1.0
	var scorer: String = "mate" if cur.outcome.get("scorer", "player") == "mate" else "player"
	var spot := Vector2(side * (f.goalHalfWidth + 1.8), f.goalLineY - 1.5)
	party = {
		"at": now + FEEL.party_delay_ms,
		"to": {scorer: spot, ("player" if scorer == "mate" else "mate"): spot - Vector2(side * 1.4, 0.9)},
		"from": {"player": cur.player.pos, "mate": cur.mate.pos},
	}
	# La palla gonfia la rete: prosegue nella sua direzione e si ferma sul fondo.
	var dir: Vector2 = cur.ball.vel.normalized() if cur.ball.vel.length() > 0.5 else Vector2(0, 1)
	var rest: Vector2 = cur.ball.pos + dir * FEEL.net_push
	rest.x = clampf(rest.x, -f.goalHalfWidth + 0.3, f.goalHalfWidth - 0.3)
	rest.y = clampf(rest.y, f.goalLineY + 0.3, f.goalLineY + NET_DEPTH - 0.3)
	party["ball"] = rest
	last_bounce = {"origin": rest, "power": 0.9, "at": now + FEEL.net_ms * 0.6}
	cheer_until = float(Time.get_ticks_msec()) + 2200.0
	confetti.position = fs(Vector2(0, params.field.goalLineY - 1.0))
	confetti.restart()
	flash.color = Color(1, 0.98, 0.88, 0.5)
	create_tween().tween_property(flash, "color:a", 0.0, 0.25)
	_pop_shout(T.GOAL_SHOUT, 64, Pal.ACCENT)


## Azione dello scenario corrente da capo: simulazione, camera, animazioni, effetti, input.
func _start_action() -> void:
	var setup: Dictionary = SimChallenge.current_scenario(challenge, params).setup
	cur = SimAction.create_action(setup, Game.effective_skills(), params)
	prev = cur
	# La telecamera parte già sul giocatore: nessuna azione comincia fuori inquadratura.
	cam_x = cur.player.pos.x
	cam_y = -1.0
	router.release_all()
	buffered = {}
	counter = {}
	dive = {}
	party = {}
	trauma = 0.0
	panel_from = 0.0
	shout.hide()
	last_shot = {}
	last_bounce = {}
	late_kick = {}
	late_kick_of = {}
	dribble_note_until = 0.0
	if phase() == "action":
		Sfx.play("whistle", -6.0)
	for body: String in BODIES:
		poses[body] = _anim_step(Animator.init_anim(), body)


func _mover(s: Dictionary, body: String) -> Dictionary:
	if not body.begins_with("def"):
		return s[body]
	var i := int(body.substr(3))
	return s.defenders[i] if i < s.defenders.size() else {}


## Verso da fermi: giocatore e compagno hanno il loro, il portiere guarda il campo, il difensore la palla.
func _rest_facing(body: String, s: Dictionary) -> Vector2:
	match body:
		"player":
			return s.player.facing
		"keeper":
			return Vector2(0, -1)
		"mate":
			return s.mate.facing
	var d := _mover(s, body)
	return Vector2.ZERO if d.is_empty() else s.ball.pos - d.pos


## Il gesto in corso nella simulazione, nella forma che l'animazione sa leggere.
func _live_kick(s: Dictionary, by: String) -> Dictionary:
	var k: Dictionary = s[by].get("kick", {})
	if k.is_empty():
		return {}
	var out := {"phase": k.phase, "ticksLeft": k.ticksLeft, "total": k.total}
	if by == "mate":
		out["power"] = k.power
	elif k.kind == "shot":
		out["power"] = k.shot.power
	return out


## A esito deciso la simulazione si ferma: il recupero del calcio prosegue qui, così il
## contatto si vede anche quando il tiro viene fermato subito.
func _kick_view(s: Dictionary, by: String) -> Dictionary:
	if not s.has("outcome"):
		late_kick_of.erase(by)
		return _live_kick(s, by)
	if not (late_kick_of.has(by) and is_same(late_kick_of[by], s)):
		late_kick_of[by] = s
		var k := _live_kick(s, by)
		if k.get("phase", "") == "recover":
			late_kick[by] = k
		else:
			late_kick.erase(by)
	elif late_kick.has(by):
		late_kick[by].ticksLeft -= 1
		if late_kick[by].ticksLeft <= 0:
			late_kick.erase(by)
	return late_kick.get(by, {})


func _anim_step(a: Dictionary, body: String) -> Dictionary:
	var s := cur
	var m := _mover(s, body)
	# A esito deciso la simulazione è congelata: la velocità residua non fa correre sul posto.
	var vel: Vector2 = Vector2.ZERO if (m.is_empty() or s.has("outcome")) else m.vel
	if body == counter.get("body", "-"):
		vel = Vector2(0, -COUNTER.speed)
	var feast := _party_at(body, float(Time.get_ticks_msec()))
	if not feast.is_empty() and feast.moving:
		vel = feast.dir * FEEL.party_speed
	var rest := _rest_facing(body, s)
	var facing := vel if (body != "player" and vel.length() > NPC_TURN_SPEED) else rest
	if not feast.is_empty():
		# In corsa guarda dove va; arrivato, si gira verso il campo e salta.
		facing = feast.dir if feast.moving else Vector2(0, -1)
	# Metri di campo per ciclo: la falcata disegnata coincide con lo spostamento reale.
	var k := sprite_k / px
	var cycle := {"jog": Animator.RUN_CYCLE_PX.jog * k, "run": Animator.RUN_CYCLE_PX.run * k}
	var kick := _kick_view(s, body) if (body == "player" or body == "mate") else {}
	return Animator.step_anim(a, vel, facing, kick, params.dt, cycle)


## Dove sta chi festeggia: corsa in linea retta fino al posto, poi salti sul posto. Vuoto se non festeggia.
func _party_at(body: String, now: float) -> Dictionary:
	if party.is_empty() or not party.to.has(body) or now < party.at:
		return {}
	var from: Vector2 = party.from[body]
	var to: Vector2 = party.to[body]
	var total := from.distance_to(to)
	var done: float = FEEL.party_speed * (now - party.at) / 1000.0
	if done < total:
		return {"pos": from.move_toward(to, done), "dir": (to - from).normalized(), "moving": true, "hop": 0.0}
	var since: float = (done - total) / FEEL.party_speed * 1000.0
	return {
		"pos": to, "dir": Vector2(0, -1), "moving": false,
		"hop": absf(sin(PI * since / FEEL.hop_ms)) * FEEL.hop_m,
	}


## Pulsanti ad arco attorno al pollice destro: il tiro, il più usato, sta sotto e più grande.
func _hotspots() -> Dictionary:
	var view := get_viewport_rect().size
	var base := Vector2(view.x - 70, view.y - 96 - safe.bottom)
	return {
		"shoot": {"pos": base, "r": SHOOT_RADIUS},
		"pass": {"pos": base + Vector2(8, -104), "r": PASS_RADIUS},
		"dribble": {"pos": base + Vector2(-98, -34), "r": DRIBBLE_RADIUS},
	}


## Punto della porta a cui mira il tiro: il joystick a destra o a sinistra sceglie l'angolo,
## fermo o dritto vuol dire centro.
func _aim_point() -> Vector2:
	var f: Dictionary = params.field
	# Correndo in avanti il pollice sta in diagonale: basta quella per arrivare all'angolo.
	var side := clampf(router.stick_vector().x * AIM_GAIN, -1.0, 1.0)
	return Vector2(side * f.goalHalfWidth * AIM_REACH, f.goalLineY)


func _aim_dir() -> Vector2:
	var d: Vector2 = _aim_point() - cur.ball.pos
	return d.normalized() if d.length() > 0.01 else Vector2(0, 1)


## Centro orizzontale della telecamera: si sposta solo quando il giocatore si avvicina a un
## bordo dello schermo, e mai tanto da far uscire un palo dall'inquadratura.
func _follow_x(target_x: float, vis_half: float) -> float:
	var f: Dictionary = params.field
	var slack := maxf(0.0, vis_half - EDGE_MARGIN)
	var wanted := clampf(cam_x, target_x - slack, target_x + slack)
	var limit := maxf(
		0.0, minf(vis_half - f.goalHalfWidth - GOAL_MARGIN, f.halfWidth + SIDE_MARGIN - vis_half)
	)
	return clampf(wanted, -limit, limit)


func _render(alpha: float) -> void:
	var view := get_viewport_rect().size
	var player_x: float = lerpf(prev.player.pos.x, cur.player.pos.x, alpha)
	cam_x = _follow_x(player_x, view.x / (2.0 * px))
	# In profondità la telecamera tiene il giocatore a metà schermo, ma non lascia mai la porta
	# più in basso del suo posto: vicino all'area l'inquadratura si ferma.
	var player_y: float = lerpf(prev.player.pos.y, cur.player.pos.y, alpha)
	var goal_y: float = params.field.goalLineY + GOAL_HEIGHT
	var wanted := minf(
		view.y * CAM_PLAYER + player_y * px * v_scale, view.y * CAM_GOAL_TOP + goal_y * px * v_scale
	)
	cam_y = wanted if cam_y < 0 else lerpf(cam_y, wanted, CAM_SMOOTH)
	field.position = Vector2(roundf(view.x / 2.0 - cam_x * px), roundf(cam_y))
	crowd.queue_redraw()
	# Scossa: decade in tempo reale anche durante il fermo-immagine; seni sommati, non rumore.
	var us := Time.get_ticks_usec()
	var real_dt := minf((us - last_render_us) / 1e6, 0.1) if last_render_us > 0 else 0.0
	last_render_us = us
	if trauma > 0.0:
		trauma = maxf(0.0, trauma - FEEL.decay * real_dt)
		shake_t += real_dt * 30.0
		var k := trauma * trauma
		field.position += Vector2(
			FEEL.shake_px.x * k * sin(shake_t * 1.7), FEEL.shake_px.y * k * sin(shake_t * 2.3)
		).round()
	var now_ms := float(Time.get_ticks_msec())

	for body: String in BODIES:
		var from := _mover(prev, body)
		var to := _mover(cur, body)
		var s: Sprite2D = sprites[body]
		s.visible = not (from.is_empty() or to.is_empty())
		if not s.visible:
			body_at.erase(body)
			continue
		var at: Vector2 = from.pos.lerp(to.pos, alpha)
		if body == counter.get("body", "-"):
			at.y -= COUNTER.speed * (float(Time.get_ticks_msec()) - counter.at) / 1000.0
		var hop := 0.0
		var feast := _party_at(body, now_ms)
		if not feast.is_empty():
			at = feast.pos
			hop = feast.hop
		s.rotation = 0.0
		if body == "keeper" and not dive.is_empty():
			# Tuffo: scatto rapido che si assesta, il corpo ruota attorno ai piedi e resta a terra.
			var t := clampf((now_ms - dive.at) / FEEL.dive_ms, 0.0, 1.0)
			var e := 1.0 - pow(1.0 - t, 3.0)
			if not cur.has("outcome"):
				# Palla ancora in gioco dopo la respinta: il portiere si rialza e torna dov'è davvero.
				e *= 1.0 - smoothstep(0.0, 1.0, (now_ms - dive.at - FEEL.dive_ms - FEEL.dive_hold_ms) / FEEL.dive_up_ms)
			var far: float = dive.reach / FEEL.dive_reach
			at.x += dive.side * dive.reach * e
			hop = sin(PI * t) * FEEL.dive_hop * far
			s.rotation = dive.side * FEEL.dive_angle * far * e
		body_at[body] = at
		s.position = (fs(at) - Vector2(0, hop * px)).round()
		s.scale = Vector2(sprite_k, sprite_k)
		s.region_rect = Animator.frame_rect(poses[body].frame)
		# Il difensore saltato resta fermo e sbiadito finché non si riprende.
		s.modulate.a = STUNNED_ALPHA if to.get("stunnedTicks", 0) > 0 else 1.0
	ball_at = prev.ball.pos.lerp(cur.ball.pos, alpha)
	if party.has("ball"):
		# Scatta oltre il fondo e torna: la rete cede e la riporta.
		var t := clampf((now_ms - (party.at - FEEL.party_delay_ms)) / FEEL.net_ms, 0.0, 1.0)
		ball_at = ball_at.lerp(party.ball, ease(t, 0.35) + 0.18 * sin(PI * t))
	if body_at.has(counter.get("body", "-")):
		# La palla va sul piede di chi l'ha presa e scappa con lui verso la tua porta.
		var grab := clampf((float(Time.get_ticks_msec()) - counter.at) / COUNTER.grab_ms, 0.0, 1.0)
		ball_at = ball_at.lerp(body_at[counter.body] - Vector2(0, COUNTER.ball_ahead), grab)
	var f: Dictionary = params.field
	goal_frame.position = fs(Vector2(0, f.goalLineY + 0.01))
	ball_node.position = fs(ball_at - Vector2(0, 0.05))
	# L'attesa del pubblico cresce negli ultimi quindici metri.
	Sfx.crowd_tension(inverse_lerp(f.goalLineY - 15.0, f.goalLineY - 3.0, ball_at.y) if phase() == "action" else 0.0)
	shadows.queue_redraw()
	ball_node.queue_redraw()

	# Dove si tocca per passare: sul compagno se è in schermo, altrimenti sul bordo dal suo lato.
	var m: Vector2 = to_screen(body_at.mate) - Vector2(0, px)
	mate_offscreen = m.x < 0 or m.x > view.x
	if mate_offscreen:
		var inset := MATE_HIT_RADIUS + 8
		m.x = inset if m.x < 0 else view.x - inset
	mate_px = m

	var now := float(Time.get_ticks_msec())
	var playing := phase() == "action"
	var head := to_screen(body_at.player)
	dribble_note.visible = now < dribble_note_until
	dribble_note.position = (
		Vector2(head.x - dribble_note.size.x / 2.0, head.y - px * 2.4 - dribble_note.size.y).round()
	)
	var spots := _hotspots()
	for role: String in buttons:
		buttons[role].visible = playing
		buttons[role].position = (spots[role].pos - buttons[role].size / 2.0).round()
	status_label.visible = playing
	if playing:
		var scenario: Dictionary = SimChallenge.current_scenario(challenge, params)
		status_label.text = T.status(
			challenge.index + 1, TOTAL_ACTIONS, T.SCENARIO[scenario.id],
			SimChallenge.points(challenge), Game.conceded(challenge.results), Game.rival_name()
		)
	_refresh_panel(view)
	overlay.queue_redraw()


## Pannello della fase: presentazione della tappa, transizione fra due azioni, esito con i premi.
func _refresh_panel(view: Vector2) -> void:
	var ph := phase()
	panel.visible = ph != "action" and float(Time.get_ticks_msec()) >= panel_from
	if not panel.visible:
		panel_key = ""
		return
	var key := "%s|%d|%s" % [ph, challenge.results.size(), report.is_empty()]
	if key != panel_key:
		panel_key = key
		_fill_panel(ph)
	if ph == "transition":
		panel_bar.value = minf(1.0, challenge.transitionMsLeft / params.challenge.transitionMs)
	# Altezza al minimo per il contenuto, centro verticale secondo la fase.
	panel.size = Vector2(view.x - 2 * PANEL_MARGIN, 0)
	var top := maxf(PANEL_MARGIN + safe.top, roundf(view.y * PANEL_CENTER[ph] - panel.size.y / 2.0))
	panel.position = Vector2(PANEL_MARGIN, top)


func _fill_panel(ph: String) -> void:
	var title := ""
	var lines: Array[String] = []
	var rows: Array[String] = []
	var buttons := []
	var gold := false
	if ph == "intro":
		var st := Game.stage()
		var text: Dictionary = Career.STAGE_TEXT[st.id]
		title = text.name
		var prize := T.money(Game.prize(st, true))
		lines = [text.line, T.stage_detail(TOTAL_ACTIONS, st.defenders, prize), T.rule(Game.rival_name(), Game.blocked_rule == "gol")]
		if st.has("goal"):
			lines.append(T.goal_line(st.goal, T.money(Game.goal_bonus(st)), Game.stars.has(st.id)))
		# Le prime partite spiegano i comandi; poi il pannello torna corto.
		if Game.matches < HELP_MATCHES:
			rows = T.CONTROLS
		buttons = [["start", T.PLAY], ["back", T.BACK]]
	elif ph == "transition":
		var o: Dictionary = challenge.results[-1]
		var list: Array = SimChallenge.scenarios_of(challenge, params)
		title = T.SCENARIO[SimChallenge.current_scenario(challenge, params).id]
		if Game.turnover(o):
			title = T.rival_goal(Game.rival_name())
		var more: bool = challenge.index + 1 < list.size()
		lines = [
			T.outcome_text(o) + ("\n" + T.counter(Game.rival_name()) if Game.turnover(o) else ""),
			T.score(SimChallenge.points(challenge), Game.conceded(challenge.results), Game.rival_name()),
		]
		if more:
			lines.append(T.need(SimChallenge.points(challenge), Game.conceded(challenge.results), list.size() - challenge.index - 1))
		lines.append(T.next(T.SCENARIO[list[challenge.index + 1].id]) if more else T.LAST)
		gold = o.kind == "goal"
	else:
		var s: Dictionary = SimChallenge.summarize(challenge, params)
		var against := Game.conceded(challenge.results)
		var won: bool = s.points > against
		title = T.WON if won else (T.DRAW if s.points == against else T.LOST)
		gold = won
		lines = [T.score(s.points, against, Game.rival_name())]
		# A zero gol la riga dei marcatori non dice niente: lo spazio serve a spiegare la sconfitta.
		if s.ownGoals + s.mateGoals > 0:
			lines.append(T.goals(s.ownGoals, s.mateGoals, s.assists))
		if against > 0:
			lines.append(T.lost_balls(against, Game.rival_name()))
		if not report.is_empty():
			var money := T.NO_PRIZE
			if report.money != 0:
				money = ("Premio %s" if report.won else "Rimborso %s") % T.money(report.money)
			if report.sponsor > 0:
				money += " · %s %s" % [T.SPONSOR, T.money(report.sponsor)]
			lines.append(money + (" · Fama +%d" % report.fame if report.fame > 0 else ""))
			var goal: Dictionary = report.goal
			if goal.get("bonus", 0) > 0:
				lines.append("★ %s · +%s" % [T.GOAL_DONE, T.money(goal.bonus)])
			elif report.won and not goal.is_empty() and not goal.had and not goal.met:
				rows.append(T.GOAL_MISSED)
			if report.trophy != "":
				lines.append("%s: %s" % [T.TROPHY, Career.TROPHY_TEXT[report.trophy]])
			if report.new_tier >= 0:
				lines.append("%s: %s" % [T.NEW_TIER, T.TIER[report.new_tier]])
			if report.finished:
				lines.append(T.CAREER_DONE)
			if not report.won:
				# Prima l'idea da provare in campo, poi come crescere fuori.
				var miss := T.main_miss(challenge.results)
				if not miss.is_empty():
					lines.append(T.miss_line(miss, challenge.results.size()))
					lines.append("%s: %s" % [T.TRY_NEXT, T.MISS_TIP[miss.family]])
				rows.append(T.LOSS_TIP)
		for r: Dictionary in s.rows:
			var mark := T.POINT if r.point else ("✕" if Game.turnover(r.outcome) else T.NO_POINT)
			rows.append("%s %s: %s" % [mark, T.SCENARIO[r.scenario], T.outcome_text(r.outcome)])
		# Dopo una vittoria che apre una scena si va avanti: niente bivio prima della trama.
		buttons = [["back", T.STORY_GO]] if Game.story_pending else [["back", T.BACK], ["again", T.AGAIN]]

	var alpha := 0.94 if ph == "summary" else 0.85
	panel.add_theme_stylebox_override(
		"panel", Pal.box(Color(Pal.PANEL, alpha), Color(Pal.INK, alpha), 12, 20)
	)
	panel_title.text = title
	var red: bool = ph == "transition" and Game.turnover(challenge.results[-1])
	panel_title.add_theme_color_override("font_color", Pal.DANGER if red else (Pal.ACCENT if gold else Color.WHITE))
	panel_lines.text = "\n".join(lines)
	panel_rows.text = "\n".join(rows)
	for c in skill_box.get_children():
		skill_box.remove_child(c)
		c.queue_free()
	skill_box.visible = ph == "summary" and not report.is_empty()
	if skill_box.visible:
		var growth: Dictionary = report.growth
		skill_box.add_child(Pal.wrapped(T.GROWTH if not growth.is_empty() else T.NO_GROWTH, 13, Pal.ACCENT if not growth.is_empty() else Pal.DIM))
		# Le barre si mostrano quando portano una notizia: senza crescita basta la riga che dice come ottenerla.
		for skill: String in (Game.skills if not growth.is_empty() else {}):
			skill_box.add_child(Pal.skill_row(T.SKILL[skill], Game.skills[skill], growth.get(skill, 0), Game.skill_cap()))
	panel_rows.visible = not rows.is_empty()
	panel_hint.text = T.SKIP
	panel_hint.visible = ph == "transition"
	panel_bar.visible = ph == "transition"
	for c in panel_buttons.get_children():
		panel_buttons.remove_child(c)
		c.queue_free()
	panel_buttons.visible = not buttons.is_empty()
	for b: Array in buttons:
		var btn := Pal.button(b[1], true)
		btn.custom_minimum_size = Vector2(200, 56)
		btn.add_theme_font_size_override("font_size", 18)
		btn.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
		btn.pressed.connect(_on_button.bind(b[0]))
		panel_buttons.add_child(btn)


# ------------------------------------------------------------------ disegno del campo


func _band(x0: float, x1: float, y0: float, y1: float, color: int) -> void:
	var a := fs(Vector2(x0, y1))
	var b := fs(Vector2(x1, y0))
	pitch.draw_rect(Rect2(a, b - a), Pal.rgb(color))


func _field_line(points: Array) -> void:
	var pts := PackedVector2Array()
	for p: Vector2 in points:
		pts.append(fs(p))
	if Venue.sunlit(venue):
		pitch.draw_polyline(pts, Pal.rgb(Venue.PAINT, 0.8), maxf(2.0, px * 0.14))
	else:
		pitch.draw_polyline(pts, Pal.rgb(FIELD_LINE, 0.85), 2.0)


func _draw_pitch() -> void:
	var f: Dictionary = params.field
	var hw: float = f.halfWidth
	var line: float = f.goalLineY
	if Venue.sunlit(venue):
		var x0 := fs(Vector2(-hw - 40, 0)).x
		var x1 := fs(Vector2(hw + 40, 0)).x
		var foot := fs(Vector2(0, line + Venue.WALL_AT)).y
		var top := foot - Venue.WALL_H * px
		if venue == "street":
			Venue.draw_skyline(pitch, x0, x1, top, px)
			Venue.draw_street_ground(pitch, fs, px, hw, line)
			Venue.draw_wall(pitch, x0, x1, top, foot, px)
		else:
			Venue.draw_youth_backdrop(pitch, x0, x1, top, px)
			Venue.draw_youth_ground(pitch, fs, px, hw, line)
			Venue.draw_club_wall(pitch, x0, x1, top, foot, px)
		# Ombre lunghe dei pali verso chi guarda.
		var reach := Venue.SHADOW_DIR * GOAL_HEIGHT * px * Venue.SHADOW_LEN
		var gl := fs(Vector2(-f.goalHalfWidth, line))
		var gr := fs(Vector2(f.goalHalfWidth, line))
		pitch.draw_polyline(PackedVector2Array([gl, gl + reach, gr + reach, gr]), Venue.SHADOW, maxf(3.0, px * 0.16))
	else:
		_draw_grass(hw, line)
	_draw_markings(hw, line)
	_draw_net()


func _draw_grass(hw: float, line: float) -> void:
	# Fondo oltre il campo: riempie lo schermo a ogni formato.
	_band(-hw - 40, hw + 40, -60, line + 40, BEYOND)
	var y := -10.0
	var i := 0
	while y < line:
		_band(-hw, hw, y, minf(y + 2.5, line), GRASS_A if i % 2 else GRASS_B)
		y += 2.5
		i += 1
	_band(-hw - 6, -hw, -10, line, BEYOND)
	_band(hw, hw + 6, -10, line, BEYOND)


func _draw_markings(hw: float, line: float) -> void:
	_field_line([Vector2(-hw, -10), Vector2(-hw, line), Vector2(hw, line), Vector2(hw, -10)])
	_field_line([
		Vector2(-16, line), Vector2(-16, line - 16), Vector2(16, line - 16), Vector2(16, line)
	])
	_field_line([
		Vector2(-6, line), Vector2(-6, line - 5.5), Vector2(6, line - 5.5), Vector2(6, line)
	])
	var arc := []
	var a := -0.93
	while a <= 0.93:
		var p := Vector2(9 * sin(a), line - 11 - 9 * cos(a))
		if p.y <= line - 16:
			arc.append(p)
		a += 0.08
	_field_line(arc)
	var spot := fs(Vector2(0, line - 11))
	pitch.draw_rect(Rect2(spot.x - 2, spot.y - 1, 4, 3), Pal.rgb(FIELD_LINE, 0.9))



## Rete e fondo della porta: stanno sotto a tutto il resto.
func _draw_net() -> void:
	var f: Dictionary = params.field
	var line: float = f.goalLineY
	var ghw: float = f.goalHalfWidth
	var h := GOAL_HEIGHT * px
	var bl := fs(Vector2(-ghw, line + NET_DEPTH))
	var br := fs(Vector2(ghw, line + NET_DEPTH))
	var fl := fs(Vector2(-ghw, line))
	var fr := fs(Vector2(ghw, line))
	var up := Vector2(0, h * 0.85)
	pitch.draw_colored_polygon(PackedVector2Array([bl - up, br - up, fr, fl]), Pal.rgb(0x0f2a14, 0.55))
	var net := Pal.rgb(NET, 0.45)
	for c in 13:
		var x: float = lerpf(bl.x, br.x, c / 12.0)
		pitch.draw_line(Vector2(x, bl.y), Vector2(x, bl.y - up.y), net, 1.0)
	for r in 6:
		var ny: float = bl.y - (up.y * r) / 5.0
		pitch.draw_line(Vector2(bl.x, ny), Vector2(br.x, ny), net, 1.0)
	for side: Array in [[fl, bl], [fr, br]]:
		pitch.draw_line(side[0] - Vector2(0, h), side[1] - up, net, 1.0)
		pitch.draw_line(side[0], side[1], net, 1.0)


## Posti del pubblico dietro la porta: più fama, più gente. Sempre gli stessi a parità di fama.
func _seat_fans() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	# Il pubblico cresce lungo tutta la scala, non solo nelle prime due tappe.
	var climbed := float(Game.ladder) / Career.STAGES.size()
	var count: int = roundi(lerpf(CROWD.base, CROWD.max, climbed))
	var line: float = params.field.goalLineY
	for i in count:
		fans.append({
			"x": rng.randf_range(-7.2, 7.2), "y": line + 3.9 + rng.randf_range(0.0, 2.0),
			"shirt": CROWD_SHIRTS[rng.randi() % CROWD_SHIRTS.size()],
			"skin": CROWD_SKIN[rng.randi() % CROWD_SKIN.size()],
			"phase": rng.randf_range(0.0, TAU),
			"hair": CROWD_HAIR[i % CROWD_HAIR.size()],
		})
	fans.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.y > b.y)


## Muretto, recinzione e spettatori: al gol saltano tutti insieme.
func _draw_crowd() -> void:
	var line: float = params.field.goalLineY
	var now := float(Time.get_ticks_msec())
	if Venue.sunlit(venue):
		_draw_neighbours(line, now)
		return
	var a := fs(Vector2(-14, line + 12.0))
	var b := fs(Vector2(14, line + 3.0))
	crowd.draw_rect(Rect2(a, b - a), Pal.rgb(0x6b6470))
	var cheering := now < cheer_until
	# Uno spettatore è alto 15 unità: 1,5 m, più lontano dei giocatori.
	var u := px * 1.5 / 15.0
	for f: Dictionary in fans:
		var hop := absf(sin(now / 110.0 + f.phase)) * 6.0 * u if cheering else sin(now / 600.0 + f.phase) * 1.0
		var p := (fs(Vector2(f.x, f.y)) - Vector2(0, hop)).round()
		crowd.draw_rect(Rect2(p.x - 4 * u, p.y - 9 * u, 8 * u, 9 * u), Pal.rgb(f.shirt))
		crowd.draw_rect(Rect2(p.x - 3 * u, p.y - 15 * u, 6 * u, 6 * u), Pal.rgb(f.skin))
		if cheering:
			crowd.draw_rect(Rect2(p.x - 6 * u, p.y - 14 * u, 2 * u, 6 * u), Pal.rgb(f.skin))
			crowd.draw_rect(Rect2(p.x + 4 * u, p.y - 14 * u, 2 * u, 6 * u), Pal.rgb(f.skin))
	# Recinzione davanti al pubblico: pali e due correnti.
	var rail := Pal.rgb(0xcfd6d0)
	var top := fs(Vector2(0, line + 3.0)).y
	for i in 15:
		var x := fs(Vector2(-14.0 + i * 2.0, 0)).x
		crowd.draw_rect(Rect2(x - u, top - 12 * u, 2 * u, 12 * u), rail)
	for h: float in [11.0, 5.0]:
		crowd.draw_rect(Rect2(a.x, top - h * u, b.x - a.x, 2 * u), rail)


## Il quartiere affacciato al muretto, dietro la rete metallica.
func _draw_neighbours(line: float, now: float) -> void:
	var top := fs(Vector2(0, line + Venue.WALL_AT)).y - Venue.WALL_H * px
	var cheering := now < cheer_until
	var u := maxf(1.0, roundf(px * 2.3 / 15.0))
	for f: Dictionary in fans:
		var hop := absf(sin(now / 110.0 + f.phase)) * 5.0 * u if cheering else maxf(0.0, sin(now / 700.0 + f.phase)) * u
		var at := Vector2(fs(Vector2(f.x * 1.9, 0)).x, top - hop + 2 * u)
		Venue.draw_neighbour(crowd, at, u, f.shirt, f.skin, f.hair, cheering)
	var x0 := fs(Vector2(-60, 0)).x
	var x1 := fs(Vector2(60, 0)).x
	if venue == "street":
		Venue.draw_fence(crowd, x0, x1, top - Venue.FENCE_H * px, top, px)
	else:
		Venue.draw_ball_stop(crowd, fs(Vector2(-Venue.STOP_HALF, 0)).x, fs(Vector2(Venue.STOP_HALF, 0)).x, top, px)
	# Il muretto copre le gambe di chi guarda.
	var cap := maxf(3.0, roundf(px * 0.16))
	crowd.draw_rect(Rect2(x0, top - 1, x1 - x0, cap + 2), Pal.INK)
	crowd.draw_rect(Rect2(x0, top, x1 - x0, cap), Pal.rgb(Venue.WALL_CAP))


## Pali e traversa: stanno alla profondità della linea di porta.
func _draw_goal_frame() -> void:
	var f: Dictionary = params.field
	# Il nodo sta sulla linea di porta per l'ordinamento: il disegno torna alle coordinate del campo.
	goal_frame.draw_set_transform(-fs(Vector2(0, f.goalLineY + 0.01)))
	var h := GOAL_HEIGHT * px
	var l := fs(Vector2(-f.goalHalfWidth, f.goalLineY))
	var r := fs(Vector2(f.goalHalfWidth, f.goalLineY))
	var w := maxf(3.0, roundf(px * 0.16))
	for pass_: Array in [[1.0, Pal.INK], [0.0, Pal.rgb(Venue.POST if Venue.sunlit(venue) else POST)]]:
		var o: float = pass_[0]
		var color: Color = pass_[1]
		goal_frame.draw_rect(Rect2(l.x - w / 2 - o, l.y - h - o, w + 2 * o, h + 2 * o), color)
		goal_frame.draw_rect(Rect2(r.x - w / 2 - o, r.y - h - o, w + 2 * o, h + 2 * o), color)
		goal_frame.draw_rect(Rect2(l.x - w / 2 - o, l.y - h - o, r.x - l.x + w + 2 * o, w + 2 * o), color)


func _draw_shadows() -> void:
	if Venue.sunlit(venue):
		# Sole basso dietro la porta: ombre lunghe verso chi guarda.
		var length := FIGURE_PX * sprite_k * Venue.SHADOW_LEN
		var dir := Venue.SHADOW_DIR.normalized()
		for body: String in body_at:
			shadows.draw_set_transform(fs(body_at[body]).round(), dir.angle())
			Pal.fill_ellipse(shadows, Vector2(length * 0.46, 0), length, 9 * sprite_k, Venue.SHADOW)
		shadows.draw_set_transform(Vector2.ZERO)
		return
	for body: String in body_at:
		var p := fs(body_at[body]).round()
		Pal.fill_ellipse(shadows, p, 13 * sprite_k, 4 * sprite_k, Color(0, 0, 0, 0.28))


func _puff(origin: Vector2, power: float, age_ms: float) -> void:
	var p := clampf(power, 0, 1)
	var life := lerpf(FX.puff_ms[0], FX.puff_ms[1], p)
	if age_ms < 0 or age_ms >= life:
		return
	var t := age_ms / life
	var radius := lerpf(FX.puff_r[0], FX.puff_r[1], p) * lerpf(FX.puff_start, 1.0, t)
	var w := radius * px * 2.0
	Pal.stroke_ellipse(ball_node, fs(origin), w, w * v_scale, Color(1, 1, 1, 0.8 * (1.0 - t)), 2.0)


func _draw_ball() -> void:
	ball_node.draw_set_transform(-ball_node.position)
	var now := float(Time.get_ticks_msec())
	var r := maxf(2.5, px * BALL_RADIUS)
	var b := fs(ball_at)
	if not last_shot.is_empty():
		_puff(last_shot.origin, last_shot.power, now - last_shot.at)
		# La scia accompagna solo la palla in volo: a esito deciso la palla è ferma.
		var flown: float = last_shot.origin.distance_to(ball_at)
		if cur.ball.has("shot") and not cur.has("outcome") and flown > 1e-6:
			var p := clampf(last_shot.power, 0, 1)
			var length := lerpf(FX.trail_len[0], FX.trail_len[1], p)
			var width := lerpf(FX.trail_w[0], FX.trail_w[1], p)
			var tail: Vector2 = last_shot.origin
			if flown > length:
				tail = ball_at + (last_shot.origin - ball_at).normalized() * length
			var a := fs(tail)
			for i in 4:
				var t0 := i / 4.0
				var t1 := (i + 1) / 4.0
				ball_node.draw_line(
					a.lerp(b, t0) - Vector2(0, r),
					a.lerp(b, t1) - Vector2(0, r),
					Color(1, 1, 1, 0.12 + 0.38 * t1),
					maxf(1.0, width * r * t1)
				)
	if not last_bounce.is_empty():
		_puff(last_bounce.origin, last_bounce.power, now - last_bounce.at)
	Pal.fill_ellipse(ball_node, b + Vector2(r * 0.4, r * 0.3), r * 2.4, r * 1.1, Color(0, 0, 0, 0.3))
	# In volo la palla si allunga nel verso del moto, a parità di area: più forte, più lunga.
	var c := b - Vector2(0, r)
	var long := 1.0
	var angle := 0.0
	if cur.ball.has("shot") and not cur.has("outcome"):
		var v: Vector2 = cur.ball.vel
		long = 1.0 + FEEL.stretch * clampf(v.length() / params.shot.maxSpeed, 0.0, 1.0)
		angle = Vector2(v.x, -v.y * v_scale).angle()
	ball_node.draw_set_transform(c - ball_node.position, angle, Vector2(long, 1.0 / long))
	ball_node.draw_circle(Vector2.ZERO, r + 1, Pal.INK)
	ball_node.draw_circle(Vector2.ZERO, r, Color.WHITE)
	ball_node.draw_rect(Rect2(-1, -1, 2, 2), Color(Pal.INK, 0.7))
	ball_node.draw_set_transform(-ball_node.position)


# ------------------------------------------------------------------ comandi a schermo


func _lane_blocked() -> bool:
	return SimPass.pass_lane_blocked(cur, cur.ball.pos, cur.mate.pos, params)


## Dove un difensore in piedi fermerebbe il tiro mirato ora; Vector2.INF se la traiettoria è libera.
## Stessa prova della simulazione, con i difensori dove saranno a fine rincorsa se tengono il passo.
func shot_block() -> Vector2:
	var from: Vector2 = cur.ball.pos
	var to := _aim_point()
	var ahead: float = (SimShot.kick_windup_ticks(cur.skills.shooting, params) + 1) * params.dt
	var first := INF
	for d: Dictionary in cur.defenders:
		if d.stunnedTicks > 0:
			continue
		var t: Variant = SimShot.segment_circle_entry(d.pos + d.vel * ahead, params.defender.blockRadius, from, to)
		if t != null and t < first:
			first = t
	return Vector2.INF if first == INF else from.lerp(to, first)


func _ring(c: Vector2, r: float, color: Color, width: float) -> void:
	overlay.draw_arc(c, r, 0, TAU, 48, color, width, true)


## Segnale sul cerchio di tocco del compagno: giallo appena richiamato; arco che si chiude
## nel controllo; tacche ferme se aspetta una linea; arco spesso con freccia mentre prepara il tiro.
func _draw_mate_cue(c: Vector2) -> void:
	if cur.has("outcome"):
		return
	var m: Dictionary = cur.mate
	var r := MATE_HIT_RADIUS
	var top := -PI / 2.0
	var kick: Dictionary = m.get("kick", {})
	var incoming: bool = cur.ball.get("pass", {}).get("from", "") == "player"
	if incoming:
		if m.recalled:
			_ring(c, r, Color(Pal.ACCENT, 0.95), CUE_HOLD)
		return
	if cur.ball.owner != "mate":
		return
	if kick.get("phase", "") == "windup":
		var progress := clampf(1.0 - float(kick.ticksLeft) / float(kick.total), 0.02, 1.0)
		var white := Color(1, 1, 1, 0.95)
		overlay.draw_arc(c, r, top, top + TAU * progress, 48, white, CUE_WINDUP, true)
		var tip := c.y - r - CUE_WINDUP
		overlay.draw_colored_polygon(
			PackedVector2Array([
				Vector2(c.x, tip - CUE_ARROW * 1.4),
				Vector2(c.x - CUE_ARROW, tip),
				Vector2(c.x + CUE_ARROW, tip),
			]),
			white
		)
		return
	var color := Color(Pal.ACCENT if m.recalled else Color.WHITE, 0.95)
	if m.holdTicks > 0:
		var progress := clampf(1.0 - float(m.holdTicks) / float(params.pass.mateHoldTicks), 0.02, 1.0)
		overlay.draw_arc(c, r, top, top + TAU * progress, 48, color, CUE_HOLD, true)
		return
	for d: Vector2 in [Vector2.RIGHT, Vector2.LEFT, Vector2.DOWN, Vector2.UP]:
		overlay.draw_line(c + d * (r - CUE_TICK), c + d * (r + CUE_TICK), color, CUE_HOLD)


func _draw_overlay() -> void:
	var view := get_viewport_rect().size
	var now := float(Time.get_ticks_msec())
	var playing := phase() == "action"
	var white := Color.WHITE

	# Linea di passaggio: tenue se libera, rossa se un difensore è già sulla traiettoria.
	if playing and cur.ball.owner == "player" and not cur.player.has("kick") and not cur.has("outcome"):
		var blocked := _lane_blocked()
		overlay.draw_line(
			to_screen(cur.ball.pos),
			to_screen(cur.mate.pos),
			Color(Pal.DANGER, 0.7) if blocked else Color(white, 0.18),
			2.0
		)

	# Dov'è il compagno quando esce dall'inquadratura.
	if playing:
		if mate_offscreen:
			# Indicatore pieno con freccia verso il compagno: si distingue dall'area dello swipe.
			var dir := -1.0 if mate_px.x < view.x / 2.0 else 1.0
			overlay.draw_circle(mate_px, MATE_HIT_RADIUS, Color(Pal.INK, 0.85))
			_ring(mate_px, MATE_HIT_RADIUS, Color(white, 0.9), 3.0)
			overlay.draw_colored_polygon(
				PackedVector2Array([
					mate_px + Vector2(dir * 20, 0),
					mate_px + Vector2(-dir * 8, -16),
					mate_px + Vector2(-dir * 8, 16),
				]),
				Color(white, 0.95)
			)
		_draw_mate_cue(mate_px)

	# Mira: mentre il tiro si carica una linea va dalla palla al punto scelto della porta.
	if playing and router.charging() and not cur.has("outcome"):
		var target := to_screen(_aim_point())
		var block := shot_block()
		if block == Vector2.INF:
			overlay.draw_dashed_line(to_screen(cur.ball.pos), target, Color(Pal.ACCENT, 0.85), 3.0, 8.0)
			overlay.draw_circle(target, 7.0, Pal.ACCENT)
		else:
			# Come la linea di passaggio: rossa e tronca dove un difensore respingerebbe il tiro.
			var stop := to_screen(block)
			overlay.draw_dashed_line(to_screen(cur.ball.pos), stop, Color(Pal.DANGER, 0.95), 3.0, 8.0)
			for d: Vector2 in [Vector2(1, 1), Vector2(1, -1)]:
				overlay.draw_line(stop - d * 8.0, stop + d * 8.0, Pal.DANGER, 4.0)
			overlay.draw_circle(target, 5.0, Color(Pal.ACCENT, 0.35))

	# Joystick: a riposo si vede dove poggiare il pollice, poi segue il dito.
	var j := router.joystick()
	if j.is_empty() and playing:
		var rest := Vector2(96, view.y - 130 - safe.bottom)
		_ring(rest, JOYSTICK_RADIUS, Color(white, 0.18), 2.0)
		overlay.draw_circle(rest, 22, Color(white, 0.14))
	if not j.is_empty():
		var d: Vector2 = (j.current - j.origin).limit_length(JOYSTICK_RADIUS)
		overlay.draw_circle(j.origin, JOYSTICK_RADIUS, Color(white, 0.12))
		_ring(j.origin, JOYSTICK_RADIUS, Color(white, 0.4), 2.0)
		overlay.draw_circle(j.origin + d, 24, Color(white, 0.55))

	# Pulsanti: solo mentre si gioca, accesi sotto il dito.
	if playing:
		var spots := _hotspots()
		for role: String in spots:
			var c: Vector2 = spots[role].pos
			var r: float = spots[role].r
			var on := router.held(role)
			overlay.draw_circle(c, r + 2.0, Color(Pal.INK, 0.9))
			overlay.draw_circle(c, r - 2.0, Pal.ACCENT if on else Color(Pal.PANEL, 0.88))
			_ring(c, r - 3.0, Color(Pal.TEXT, 0.9), 2.0)
		if router.charging():
			# Carica del tiro: l'anello si riempie fino alla potenza piena.
			var k := inverse_lerp(PointerRouter.CHARGE_MIN, 1.0, router.charge(now))
			var sc: Vector2 = spots.shoot.pos
			overlay.draw_arc(sc, SHOOT_RADIUS + 7, -PI / 2.0, -PI / 2.0 + TAU * k, 48, Pal.ACCENT, 6.0, true)
