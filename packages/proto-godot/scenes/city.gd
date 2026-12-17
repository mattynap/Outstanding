extends Node2D
## La città: si cammina col pollice, i luoghi sono il menu (scenes/CityScene.ts del prototipo).
## Rispetto a Phaser: profondità con l'ordinamento per y del motore, telecamera morbida di
## Camera2D, interfaccia con i contenitori di Godot.

const ART := "res://assets/city/%s.png"
const PPM := 26.0
## Schiacciamento verticale della vista di tre quarti.
const TILT := 0.8
## Pixel di facciata per metro di altezza.
const RISE := 24.0
## La figura nello sprite è alta 31 pixel: la scala la porta a 1,8 m.
const SPRITE := PPM * 1.8 / 31.0
## Porta d'ingresso in metri: un giocatore ci passa.
const DOOR_M := Vector2(1.1, 2.1)
const SKY := 120.0
const GROUND := 170.0
const FOLLOW := 7.0
const JOY_RADIUS := 56.0
const EDGE_TOP := 120.0
const EDGE_SIDE := 28.0
const EDGE_BOTTOM := 72.0
const DT := 1.0 / 60.0
const WORLD_W := CityMap.WIDTH * PPM
const WORLD_H := SKY + CityMap.HEIGHT * PPM * TILT

const GRASS := 0x6e9150
const GRASS_DARK := 0x628445
const ROAD := 0x5c4d57
const ROAD_LINE := 0xd8d2c4
const STYLE := {
	"home": {"wall": 0xb89a7a, "roof": 0x6e4a3a, "door": 0x4a3226},
	"shop": {"wall": 0xe6d3a3, "roof": 0x2f6f8f, "door": 0x23414f},
	"gym": {"wall": 0xb9c2cc, "roof": 0x4a5564, "door": 0x2c3340},
	"agent": {"wall": 0xc9b6d8, "roof": 0x5a3f78, "door": 0x2f2140},
	"estate": {"wall": 0xf0e2c4, "roof": 0x3f7a5a, "door": 0x234534},
	"dealer": {"wall": 0xcfd8dc, "roof": 0xb53a3a, "door": 0x33383c},
	"stadium": {"wall": 0xdcdcdc, "roof": 0x2a4d8f, "door": 0x1a2b4d},
}

## Lampioni ai bordi delle strade, in metri. Al massimo 16 luci toccano lo stesso disegno.
const LAMPS := [
	Vector2(19, 6), Vector2(25, 13), Vector2(19, 24), Vector2(25, 33), Vector2(19, 44),
	Vector2(25, 50), Vector2(8, 17), Vector2(36, 23), Vector2(8, 37), Vector2(36, 43),
]
## L'ora della città è quella dell'illustrazione del titolo: sole basso, luce calda.
const DAY := Color(1.0, 0.91, 0.8)
const EVENING := Color(0.6, 0.5, 0.74)
## Secondi per passare dal giorno alla sera e viceversa.
const DUSK_S := 14.0
const DAYLIGHT_S := 12.0

const WALKERS := 6
## Larghezza del marciapiede attorno alle strade, in metri.
const SIDEWALK := 1.3
const WALKER_KITS := ["kit_mate", "kit_defender", "kit_keeper"]
## Passo dei passanti in m/s e raggio lasciato attorno agli ostacoli, in pixel.
const WALK_SPEED := 2.4
const WALK_CLEARANCE := 16.0

var pos := CityMap.START
var prev_pos := CityMap.START
var facing := Vector2(0, -1)
var stick_move := Vector2.ZERO
var anim := Animator.init_anim()
var acc := 0.0
## Joystick che nasce dove si tocca: id del dito, origine, posizione corrente.
var stick := {}
var near := {}
var sheet_open := false
var reset_armed := false
var leaving := false

var world: Node2D
var player: Node2D
var sprite: Sprite2D
var marker: Node2D
var camera: Camera2D
var overlay: Control
var goal_label: Label
var step_label: Label
var hint_label: Label
var save_label: Label
var fame_label: Label
var money_label: Label
var enter_btn: Button
var closed_label: Label
var sheet: PanelContainer
var sheet_box: VBoxContainer
var dust: CPUParticles2D
## 0 di giorno, 1 di sera: accende lampioni e finestre.
var night := 0.0
var lamp_lights: Array[PointLight2D] = []
var glows: Array[Node2D] = []
## Passanti: nodo, sprite, agente di navigazione, posizione in metri, animazione, pausa.
var walkers: Array[Dictionary] = []
## Raggio, in metri, entro cui si può parlare con un passante.
const TALK_RADIUS := 2.2
const TALK_S := 4.0
var talk_btn: Button
var chat_near := -1
var bubble: Label
var bubble_left := 0.0
var bubble_of := -1


static func wx(x: float) -> float:
	return x * PPM


static func wy(y: float) -> float:
	return SKY + (CityMap.HEIGHT - y) * PPM * TILT


func _ready() -> void:
	# Con una scena della trama in attesa la città non si usa: si passa prima dalla scena.
	if Game.story_pending:
		leaving = true
		get_tree().change_scene_to_file.call_deferred("res://scenes/story.tscn")
		return
	Sfx.crowd(-1.0)
	Sfx.music("city")
	pos = Game.city_pos
	prev_pos = pos
	_build_world()
	_build_light()
	_build_walkers()
	_build_hud()
	_refresh()
	# Un salvataggio fallito o tornato a posto si vede subito, non al prossimo acquisto.
	Game.changed.connect(_refresh)
	Game.save_state_changed.connect(_refresh)
	_check_door(true)
	# Prima volta in città: la scheda che spiega il gioco, una volta sola.
	if not Game.guide_seen and OS.get_environment("SHOTS_PLAN") in ["", "guide"]:
		_open_guide.call_deferred()


func _build_world() -> void:
	var ground := Node2D.new()
	ground.z_index = -2
	ground.draw.connect(_draw_ground.bind(ground))
	add_child(ground)

	world = Node2D.new()
	world.y_sort_enabled = true
	add_child(world)
	for p: Dictionary in CityMap.PLACES:
		_add_place(p)
	for t: Vector2 in CityMap.TREES:
		var tree := Node2D.new()
		tree.position = Vector2(wx(t.x), wy(t.y))
		if ResourceLoader.exists(ART % "tree"):
			# Due alberi: un pino alto ogni tre, aranci bassi per gli altri.
			var pine := int(t.x + t.y) % 3 == 0
			tree.add_child(_art_sprite("tree" if pine else "tree2", (4.6 if pine else 3.4) * PPM))
		else:
			tree.draw.connect(_draw_tree.bind(tree))
		world.add_child(tree)
		# Qualche foglia che cade dalla chioma, portata dal vento.
		var leaves := _particles(3, 5.0, Color(0.55, 0.78, 0.4))
		leaves.position = Vector2(0, -38)
		leaves.emission_shape = CPUParticles2D.EMISSION_SHAPE_SPHERE
		leaves.emission_sphere_radius = 16.0
		leaves.gravity = Vector2(7, 9)
		leaves.preprocess = 5.0
		tree.add_child(leaves)

	player = Node2D.new()
	player.draw.connect(
		func() -> void:
			_long_shadow(player, 31.0 * SPRITE, 9 * SPRITE)
	)
	sprite = Animator.make_sprite(load("res://assets/kit_player.png"))
	sprite.scale = Vector2(SPRITE, SPRITE)
	player.add_child(sprite)
	dust = _particles(8, 0.45, Color(0.93, 0.9, 0.78, 0.7))
	dust.direction = Vector2(0, -1)
	dust.spread = 70.0
	dust.initial_velocity_min = 8.0
	dust.initial_velocity_max = 26.0
	dust.gravity = Vector2(0, 30)
	dust.emitting = false
	dust.show_behind_parent = true
	player.add_child(dust)
	world.add_child(player)

	marker = Node2D.new()
	marker.z_index = 10
	marker.draw.connect(
		func() -> void:
			marker.draw_colored_polygon(
				PackedVector2Array([Vector2(-14, -16), Vector2(14, -16), Vector2(0, 6)]), Pal.INK
			)
			marker.draw_colored_polygon(
				PackedVector2Array([Vector2(-10, -13), Vector2(10, -13), Vector2(0, 2)]), Pal.ACCENT
			)
	)
	add_child(marker)

	camera = Camera2D.new()
	camera.limit_left = 0
	camera.limit_top = 0
	camera.limit_right = int(WORLD_W)
	camera.limit_bottom = int(WORLD_H + GROUND)
	camera.position_smoothing_enabled = true
	camera.position_smoothing_speed = FOLLOW
	add_child(camera)
	camera.position = _camera_target(pos)
	camera.make_current()
	camera.reset_smoothing()


static func to_px(m: Vector2) -> Vector2:
	return Vector2(wx(m.x), wy(m.y))


static func to_m(p: Vector2) -> Vector2:
	return Vector2(p.x / PPM, CityMap.HEIGHT - (p.y - SKY) / (PPM * TILT))


static func _outline(r: Rect2) -> PackedVector2Array:
	var a := to_px(Vector2(r.position.x, r.end.y))
	var b := to_px(Vector2(r.end.x, r.position.y))
	return PackedVector2Array([a, Vector2(b.x, a.y), b, Vector2(a.x, b.y)])


## Gente che va da un luogo all'altro: la mappa dei percorsi la calcola il motore dagli
## ostacoli della città, e ogni passante chiede la strada al proprio agente.
func _build_walkers() -> void:
	var source := NavigationMeshSourceGeometryData2D.new()
	source.add_traversable_outline(_outline(Rect2(0, 0, CityMap.WIDTH, CityMap.HEIGHT)))
	for p: Dictionary in CityMap.PLACES:
		source.add_obstruction_outline(_outline(p.rect))
	for t: Vector2 in CityMap.TREES:
		source.add_obstruction_outline(_outline(Rect2(t.x - 0.5, t.y - 0.5, 1, 1)))
	var mesh := NavigationPolygon.new()
	mesh.agent_radius = WALK_CLEARANCE
	NavigationServer2D.bake_from_source_geometry_data(mesh, source)
	var region := NavigationRegion2D.new()
	region.navigation_polygon = mesh
	add_child(region)
	for i in WALKERS:
		var node := Node2D.new()
		node.draw.connect(
			func() -> void:
				_long_shadow(node, 31.0 * SPRITE, 9 * SPRITE)
		)
		var kit: String = WALKER_KITS[i % WALKER_KITS.size()]
		var body := Animator.make_sprite(load("res://assets/%s.png" % kit))
		body.scale = Vector2(SPRITE, SPRITE)
		node.add_child(body)
		var agent := NavigationAgent2D.new()
		agent.path_desired_distance = 8.0
		agent.target_desired_distance = 10.0
		node.add_child(agent)
		var at := _walk_target()
		node.position = to_px(at)
		world.add_child(node)
		walkers.append({
			"node": node, "sprite": body, "agent": agent, "pos": at,
			"anim": Animator.init_anim(), "facing": Vector2(0, -1), "wait": randf_range(0.5, 3.0),
			"going": false,
		})


## Una meta a caso: la porta di un luogo, un passo più in là per non restarci davanti.
func _walk_target() -> Vector2:
	var place: Dictionary = CityMap.PLACES.pick_random()
	return CityMap.door(place) + Vector2(randf_range(-1.5, 1.5), randf_range(-1.2, -0.4))


func _step_walker(w: Dictionary) -> void:
	var agent: NavigationAgent2D = w.agent
	var vel := Vector2.ZERO
	if w.wait > 0.0:
		w.wait -= DT
		if w.wait <= 0.0:
			agent.target_position = to_px(_walk_target())
			w.going = true
	elif w.going and agent.is_navigation_finished():
		w.going = false
		w.wait = randf_range(1.5, 5.0)
	elif w.going:
		var to: Vector2 = to_m(agent.get_next_path_position()) - w.pos
		if to.length() > 0.01:
			vel = to.normalized() * WALK_SPEED
			w.pos += vel * DT
			w.facing = vel
	var m := SPRITE / PPM
	var cycle := {"jog": Animator.RUN_CYCLE_PX.jog * m, "run": Animator.RUN_CYCLE_PX.run * m}
	w.anim = Animator.step_anim(w.anim, vel, w.facing, {}, DT, cycle)
	w.node.position = to_px(w.pos).round()
	w.sprite.region_rect = Animator.frame_rect(w.anim.frame)


## Particelle quadrate, da pixel art: restano nel mondo anche se chi le emette si sposta.
func _particles(amount: int, life: float, color: Color) -> CPUParticles2D:
	var p := CPUParticles2D.new()
	p.amount = amount
	p.lifetime = life
	p.local_coords = false
	p.scale_amount_min = 2.0
	p.scale_amount_max = 3.0
	var ramp := Gradient.new()
	ramp.set_color(0, color)
	ramp.set_color(1, Color(color, 0.0))
	p.color_ramp = ramp
	return p


## Luce del giorno che scende verso sera: tinta di tutta la città, lampioni e finestre accese.
func _build_light() -> void:
	var tint := CanvasModulate.new()
	add_child(tint)
	var glow_tex := GradientTexture2D.new()
	glow_tex.fill = GradientTexture2D.FILL_RADIAL
	glow_tex.fill_from = Vector2(0.5, 0.5)
	glow_tex.fill_to = Vector2(1.0, 0.5)
	glow_tex.width = 128
	glow_tex.height = 128
	var fade := Gradient.new()
	fade.set_color(0, Color.WHITE)
	fade.set_color(1, Color(1, 1, 1, 0))
	glow_tex.gradient = fade
	for l: Vector2 in LAMPS:
		var lamp := Node2D.new()
		lamp.position = Vector2(wx(l.x), wy(l.y))
		lamp.draw.connect(_draw_lamp.bind(lamp))
		world.add_child(lamp)
		var light := PointLight2D.new()
		light.texture = glow_tex
		light.texture_scale = 3.2
		light.color = Color(1.0, 0.86, 0.6)
		light.position = Vector2(0, -20)
		light.energy = 0.0
		lamp.add_child(light)
		lamp_lights.append(light)
	var cycle := create_tween().set_loops()
	cycle.tween_interval(DAYLIGHT_S)
	cycle.tween_method(_set_night.bind(tint), 0.0, 1.0, DUSK_S)
	cycle.tween_interval(DAYLIGHT_S)
	cycle.tween_method(_set_night.bind(tint), 1.0, 0.0, DUSK_S)


func _set_night(v: float, tint: CanvasModulate) -> void:
	night = v
	tint.color = DAY.lerp(EVENING, v)
	# I lampioni si accendono a metà del tramonto.
	var on := smoothstep(0.4, 0.8, v)
	for l in lamp_lights:
		l.energy = 1.1 * on
	for g in glows:
		g.modulate.a = on


## Ombra lunga verso chi guarda: il sole è basso dietro le case, come al campetto.
func _long_shadow(n: Node2D, height: float, width: float) -> void:
	var length := height * Venue.SHADOW_LEN
	n.draw_set_transform(Vector2.ZERO, Venue.SHADOW_DIR.angle())
	Pal.fill_ellipse(n, Vector2(length * 0.46, 0), length, width, Venue.SHADOW)
	n.draw_set_transform(Vector2.ZERO)


func _draw_lamp(lamp: Node2D) -> void:
	_long_shadow(lamp, 70.0, 4.0)
	# Lampione di 3,5 m.
	var top := -3.5 * RISE
	lamp.draw_rect(Rect2(-2, top, 4, -top), Pal.INK)
	lamp.draw_rect(Rect2(-1, top + 1, 2, -top - 2), Pal.rgb(0x6c6878))
	lamp.draw_rect(Rect2(-8, top - 7, 16, 8), Pal.INK)
	lamp.draw_rect(Rect2(-6, top - 5, 12, 5), Pal.rgb(0xfff2c4))


func _build_hud() -> void:
	var safe := Game.safe_margins()
	var hud := Game.ui_root(self)
	overlay = Control.new()
	overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.draw.connect(_draw_overlay)
	hud.add_child(overlay)

	var bar := PanelContainer.new()
	bar.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	bar.offset_left = 8
	bar.offset_right = -8
	bar.offset_top = 8 + safe.top
	hud.add_child(bar)
	var col := VBoxContainer.new()
	bar.add_child(col)
	step_label = Pal.label("", 12, Pal.DIM)
	col.add_child(step_label)
	goal_label = Pal.wrapped("", 14, Pal.ACCENT)
	col.add_child(goal_label)
	var row := HBoxContainer.new()
	col.add_child(row)
	save_label = Pal.wrapped("", 13, Pal.DANGER)
	save_label.hide()
	col.add_child(save_label)
	fame_label = Pal.label("", 16, Pal.DIM)
	fame_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(fame_label)
	money_label = Pal.label("")
	row.add_child(money_label)

	enter_btn = Pal.button("", true)
	_dock_bottom(enter_btn, 16, 24 + safe.bottom)
	enter_btn.pressed.connect(_open_sheet)
	hud.add_child(enter_btn)

	talk_btn = Pal.button(T.TALK, true)
	_dock_bottom(talk_btn, 16, 24 + safe.bottom)
	talk_btn.pressed.connect(_talk)
	talk_btn.hide()
	hud.add_child(talk_btn)
	bubble = Pal.wrapped("", 13, Pal.INK)
	bubble.theme = Game.theme
	bubble.add_theme_stylebox_override("normal", Pal.box(Color.WHITE, Pal.INK, 4, 8))
	bubble.custom_minimum_size = Vector2(210, 0)
	bubble.z_index = 4000
	bubble.hide()
	world.add_child(bubble)

	hint_label = Pal.wrapped(T.WALK_HINT, 14, Color.WHITE)
	hint_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint_label.add_theme_stylebox_override("normal", Pal.box(Color(Pal.PANEL, 0.92)))
	_dock_bottom(hint_label, 16, 24 + safe.bottom)
	hint_label.hide()
	hud.add_child(hint_label)

	closed_label = Pal.label("", 14, Pal.DIM)
	closed_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	closed_label.add_theme_stylebox_override("normal", Pal.box(Pal.INK))
	_dock_bottom(closed_label, 16, 24 + safe.bottom)
	hud.add_child(closed_label)

	sheet = PanelContainer.new()
	sheet.add_theme_stylebox_override("panel", Pal.box(Pal.PANEL, Pal.LINE, 4, 16))
	_dock_bottom(sheet, 8, 8 + safe.bottom)
	sheet.hide()
	hud.add_child(sheet)
	sheet_box = VBoxContainer.new()
	sheet_box.add_theme_constant_override("separation", 10)
	sheet.add_child(sheet_box)


## Ancora un controllo al bordo basso, a tutta larghezza: cresce verso l'alto col contenuto.
func _dock_bottom(c: Control, side: float, bottom: float) -> void:
	c.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	c.grow_vertical = Control.GROW_DIRECTION_BEGIN
	c.offset_left = side
	c.offset_right = -side
	c.offset_bottom = -bottom
	c.offset_top = -bottom


func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventScreenTouch:
		if e.pressed:
			if stick.is_empty() and not sheet_open:
				stick = {"id": e.index, "origin": e.position, "cur": e.position}
		elif stick.get("id", -1) == e.index:
			stick = {}
	elif e is InputEventScreenDrag and stick.get("id", -1) == e.index:
		stick.cur = e.position


func _notification(what: int) -> void:
	# Un rilascio fuori dall'app non arriva: a ogni interruzione il joystick si azzera.
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_APPLICATION_PAUSED:
		stick = {}
	# App in secondo piano o chiusa: il telefono può non riaprirla più, quindi il punto in cui
	# sei in città si salva adesso. Prima si salvava solo entrando in partita.
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_WM_CLOSE_REQUEST:
		if is_node_ready() and not leaving:
			Game.city_pos = pos
			Game.save()


func _process(delta: float) -> void:
	if leaving:
		return
	# Una scheda aperta ferma il giocatore: il pollice sta leggendo.
	if sheet_open:
		stick = {}
	stick_move = _stick_vector()
	acc = minf(acc + delta, 0.1)
	while acc >= DT:
		acc -= DT
		_sim_step()
	var p := prev_pos.lerp(pos, acc / DT)
	player.position = Vector2(roundf(wx(p.x)), roundf(wy(p.y)))
	sprite.region_rect = Animator.frame_rect(anim.frame)
	camera.position = _camera_target(p)
	_update_talk(delta)
	# La freccia indica dove si gioca la prossima tappa.
	var goal_stage := Game.next_stage()
	var goal_place := "pitch" if goal_stage.is_empty() else Career.venue(goal_stage)
	var door := CityMap.door(CityMap.place_by_id(goal_place))
	var bob := sin(Time.get_ticks_msec() / 260.0) * 4.0
	marker.position = Vector2(wx(door.x), wy(door.y) - 54 + bob)
	overlay.queue_redraw()


func _stick_vector() -> Vector2:
	if sheet_open:
		return Vector2.ZERO
	if stick.is_empty():
		# Tastiera, per provare sul Mac: su dello schermo = avanti.
		var keys := Input.get_vector("ui_left", "ui_right", "ui_down", "ui_up")
		return keys
	var d: Vector2 = (stick.cur - stick.origin) / JOY_RADIUS
	var v := Vector2(d.x, -d.y)
	if v.length() < 0.15:
		return Vector2.ZERO
	return v.limit_length(1.0)


func _sim_step() -> void:
	prev_pos = pos
	var next := CityMap.move(pos, stick_move, CityMap.SPEED * Game.city_speed(), DT)
	var vel := (next - pos) / DT
	if stick_move.length() > 0:
		facing = stick_move
	if next != pos:
		pos = next
		_check_door()
	var m := SPRITE / PPM
	var cycle := {"jog": Animator.RUN_CYCLE_PX.jog * m, "run": Animator.RUN_CYCLE_PX.run * m}
	anim = Animator.step_anim(anim, vel, facing, {}, DT, cycle)
	dust.emitting = vel.length() > Animator.RUN_FROM
	for w in walkers:
		_step_walker(w)


## Il giocatore sta un po' sotto il centro: davanti a lui si vede più strada.
func _camera_target(p: Vector2) -> Vector2:
	return Vector2(wx(p.x), wy(p.y) - get_viewport_rect().size.y * 0.08)


## Davanti a una porta compare l'invito a entrare, o l'avviso se il luogo è ancora chiuso.
func _check_door(force := false) -> void:
	var place := CityMap.place_at(pos)
	if not force and place.get("id", "") == near.get("id", ""):
		return
	near = place
	_show_invite()


## Il passante fermo ad ascoltare dice la sua battuta in un fumetto sopra la testa.
func _talk() -> void:
	if chat_near < 0:
		return
	var w: Dictionary = walkers[chat_near]
	w.going = false
	w.wait = TALK_S + 0.5
	w.facing = pos - w.pos
	bubble.text = T.CHAT[chat_near % T.CHAT.size()]
	bubble.size = Vector2(210, 0)
	bubble_of = chat_near
	bubble_left = TALK_S
	bubble.show()
	Sfx.play("tap")
	_show_invite()


func _update_talk(delta: float) -> void:
	var best := -1
	var best_d := TALK_RADIUS
	for i in walkers.size():
		var d: float = pos.distance_to(walkers[i].pos)
		if d < best_d:
			best = i
			best_d = d
	if best != chat_near:
		chat_near = best
		_show_invite()
	if bubble_left > 0.0:
		bubble_left -= delta
		var at: Vector2 = walkers[bubble_of].node.position
		bubble.position = (at - Vector2(bubble.size.x / 2.0, bubble.size.y + 36 * SPRITE)).round()
		if bubble_left <= 0.0:
			bubble.hide()
			_show_invite()


func _show_invite() -> void:
	enter_btn.hide()
	closed_label.hide()
	talk_btn.visible = near.is_empty() and not sheet_open and chat_near >= 0 and bubble_left <= 0.0
	# Prima partita ancora da giocare: come si cammina e dove si va.
	hint_label.visible = Game.matches == 0 and near.is_empty() and not sheet_open and not talk_btn.visible
	if near.is_empty() or sheet_open:
		return
	var name: String = T.PLACE[near.id]
	if near.min_tier <= Game.tier():
		enter_btn.text = T.enter(name)
		enter_btn.show()
	else:
		closed_label.text = T.closed(name, T.TIER[near.min_tier])
		closed_label.show()


func _open_sheet() -> void:
	if near.is_empty():
		return
	sheet_open = true
	for c in sheet_box.get_children():
		sheet_box.remove_child(c)
		c.queue_free()
	sheet_box.add_child(Pal.label(T.PLACE[near.id], 20, Pal.ACCENT))
	var list := VBoxContainer.new()
	list.add_theme_constant_override("separation", 8)
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_fill_sheet(list)
	# Le schede lunghe (negozio, scala) scorrono dentro un'altezza fissa.
	var scroll := ScrollContainer.new()
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.add_child(list)
	sheet_box.add_child(scroll)
	# L'altezza vera del contenuto si conosce solo dopo che è entrato nell'albero con il suo tema.
	var limit := get_viewport_rect().size.y * 0.5
	scroll.custom_minimum_size = Vector2(0, minf(list.get_combined_minimum_size().y + 4, limit))
	var close := Pal.button(T.CLOSE)
	close.pressed.connect(_close_sheet)
	sheet_box.add_child(close)
	sheet.show()
	_show_invite()


## La scheda per chi comincia: come funziona il gioco, in sette righe. Si riapre da Casa.
func _open_guide() -> void:
	sheet_open = true
	for c in sheet_box.get_children():
		sheet_box.remove_child(c)
		c.queue_free()
	sheet_box.add_child(Pal.label(T.GUIDE, 20, Pal.ACCENT))
	var list := VBoxContainer.new()
	list.add_theme_constant_override("separation", 10)
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for i in T.GUIDE_LINES.size():
		_note(list, "%d. %s" % [i + 1, T.GUIDE_LINES[i]], 14, Pal.TEXT)
	var scroll := ScrollContainer.new()
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	scroll.add_child(list)
	sheet_box.add_child(scroll)
	var limit := get_viewport_rect().size.y * 0.62
	scroll.custom_minimum_size = Vector2(0, minf(list.get_combined_minimum_size().y + 4, limit))
	var ok := Pal.button(T.GUIDE_OK, true)
	ok.pressed.connect(_close_sheet)
	sheet_box.add_child(ok)
	sheet.show()
	_show_invite()
	if not Game.guide_seen:
		Game.guide_seen = true
		Game.save()


func _note(box: VBoxContainer, text: String, size := 14, color := Pal.DIM) -> void:
	box.add_child(Pal.wrapped(text, size, color))


func _fill_sheet(box: VBoxContainer) -> void:
	var cap := Game.skill_cap()
	match near.id:
		"pitch", "stadium":
			for st: Dictionary in Game.playable_at(near.id):
				var text: Dictionary = Career.STAGE_TEXT[st.id]
				var won := Game.has_won(st.id)
				var tag := T.PLAY_AGAIN if won else (T.NEXT_STAGE if st.kind != "pickup" else "")
				if tag != "":
					_note(box, tag, 13, Pal.DIM if won else Pal.ACCENT)
				box.add_child(Pal.label(text.name, 18))
				_note(box, text.line)
				_note(box, T.stage_detail(5, st.defenders, T.money(Game.prize(st, true))), 14, Pal.TEXT)
				if st.has("goal"):
					var done := Game.stars.has(st.id)
					_note(box, T.goal_line(st.goal, T.money(Game.goal_bonus(st)), done), 14, Pal.GOOD if done else Pal.ACCENT)
				var play := Pal.button(T.PLAY, not won)
				play.pressed.connect(_play.bind(st.id))
				box.add_child(play)
		"home":
			_note(box, Career.ITEM_TEXT[Game.equipped.home], 16, Pal.TEXT)
			_note(box, T.RECORD % [Game.matches, Game.wins])
			_note(box, T.CAP % cap)
			var worn := Game.effective_skills()
			for skill: String in Game.skills:
				box.add_child(Pal.skill_row(T.SKILL[skill], worn[skill], worn[skill] - Game.skills[skill], Career.MAX_EFFECTIVE_SKILL))
			_note(box, T.BONDS_TITLE, 13, Pal.ACCENT)
			for b: String in Game.BONDS:
				var effect := T.bond_effect(b, Game.bond_level(b), Game.rival_ticks())
				var v: int = Game.bonds[b]
				var sign := "+" if v > 0 else ""
				_note(box, "%s %s%d%s" % [T.BOND[b], sign, v, " · " + effect if effect != "" else ""], 14, Pal.GOOD if v > 0 else (Pal.DANGER if v < 0 else Pal.TEXT))
			if not Game.trophies.is_empty():
				_note(box, T.TROPHIES, 13, Pal.ACCENT)
				for t: String in Game.trophies:
					_note(box, "★ " + Career.TROPHY_TEXT[t], 14, Pal.TEXT)
			_audio_rows(box)
			_note(box, T.RULE_TEST, 13, Pal.ACCENT)
			var rule := Pal.button(T.RULE_BLOCKED[Game.blocked_rule])
			rule.name = "RuleBlocked"
			rule.pressed.connect(func() -> void:
				var i := Game.BLOCKED_RULES.find(Game.blocked_rule)
				Game.set_blocked_rule(Game.BLOCKED_RULES[(i + 1) % Game.BLOCKED_RULES.size()])
				rule.text = T.RULE_BLOCKED[Game.blocked_rule])
			box.add_child(rule)
			var guide := Pal.button(T.GUIDE)
			guide.pressed.connect(_open_guide)
			box.add_child(guide)
			var fresh := Pal.button(T.NEW_CAREER_SURE if reset_armed else T.NEW_CAREER)
			fresh.pressed.connect(_new_career)
			box.add_child(fresh)
		"gym":
			_note(box, T.TRAIN_LINE % Career.TRAIN_GAIN)
			_note(box, T.CAP % cap)
			for skill: String in Game.skills:
				box.add_child(Pal.skill_row(T.SKILL[skill], Game.skills[skill], 0, cap))
				var maxed: bool = Game.skills[skill] >= cap
				var b := Pal.button(T.MAXED if maxed else T.train(T.SKILL[skill], Game.train_cost()), true)
				b.disabled = maxed or Game.money < Game.train_cost()
				b.pressed.connect(_spend.bind(Game.train.bind(skill)))
				box.add_child(b)
		"shop", "estate", "dealer":
			for kind: String in Career.SELLS[near.id]:
				_note(box, Career.KIND_TEXT[kind], 13, Pal.ACCENT)
				for item: Dictionary in Career.ITEMS:
					if item.kind != kind:
						continue
					var name: String = Career.ITEM_TEXT[item.id]
					var state := Game.check_buy(item.id)
					var b: Button
					if state == "owned":
						var on: bool = Game.equipped.get(kind, "") == item.id
						b = Pal.button("%s · %s · %s" % [name, T.item_effect(item), T.IN_USE if on else T.USE])
						b.disabled = on
						b.pressed.connect(_spend.bind(Game.equip.bind(item.id)))
					elif state == "locked":
						b = Pal.button("%s · %s" % [name, T.LOCKED_FROM % T.TIER[item.min_tier]])
						b.disabled = true
					else:
						b = Pal.button("%s · %s · %s" % [name, T.item_effect(item), T.money(item.price)], true)
						b.disabled = state == "money"
						b.pressed.connect(_spend.bind(Game.buy.bind(item.id)))
					box.add_child(b)
		"agent":
			var next := Game.next_stage()
			if next.is_empty():
				_note(box, T.AGENT_DONE, 15, Pal.TEXT)
			else:
				_note(box, T.AGENT_NEXT % [Career.STAGE_TEXT[next.id].name, T.PLACE[Career.venue(next)]], 15, Pal.TEXT)
			_note(box, T.LADDER, 13, Pal.ACCENT)
			var last_tier := -1
			for i in Career.STAGES.size():
				var st: Dictionary = Career.STAGES[i]
				if st.tier != last_tier:
					last_tier = st.tier
					_note(box, T.TIER[st.tier], 13, Pal.DIM)
				var mark := "✓" if i < Game.ladder else ("►" if i == Game.ladder else "·")
				if Game.stars.has(st.id):
					mark = "★"
				var color := Pal.GOOD if i < Game.ladder else (Pal.ACCENT if i == Game.ladder else Pal.DIM)
				_note(box, "%s %s · %s" % [mark, Career.STAGE_TEXT[st.id].name, T.money(st.money)], 14, color)
		_:
			_note(box, T.NO_STAGE, 15)


## Due tocchi per cancellare la carriera: il primo arma, il secondo esegue.
## Impostazioni dell'audio: acceso o spento, e un cursore per canale.
func _audio_rows(box: VBoxContainer) -> void:
	_note(box, T.AUDIO, 13, Pal.ACCENT)
	var toggle := Pal.button(T.AUDIO_OFF if Sfx.muted else T.AUDIO_ON)
	toggle.pressed.connect(func() -> void:
		Sfx.set_muted(not Sfx.muted)
		toggle.text = T.AUDIO_OFF if Sfx.muted else T.AUDIO_ON)
	box.add_child(toggle)
	for channel: String in Sfx.CHANNELS:
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 8)
		var name := Pal.label(T.AUDIO_CHANNEL[channel], 13, Pal.TEXT)
		name.custom_minimum_size = Vector2(92, 0)
		row.add_child(name)
		var slider := HSlider.new()
		slider.min_value = 0.0
		slider.max_value = 1.0
		slider.step = 0.05
		slider.value = Sfx.levels[channel]
		slider.custom_minimum_size = Vector2(0, 40)
		slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		slider.focus_mode = Control.FOCUS_NONE
		slider.value_changed.connect(func(v: float) -> void: Sfx.set_level(channel, v))
		# Al rilascio un suono di prova, per sentire il livello scelto degli effetti.
		slider.drag_ended.connect(func(_changed: bool) -> void: Sfx.play("tap"))
		row.add_child(slider)
		box.add_child(row)


func _new_career() -> void:
	if not reset_armed:
		reset_armed = true
		_open_sheet()
		return
	reset_armed = false
	Game.reset()
	get_tree().reload_current_scene()


## Spesa andata a buon fine: la scheda si ridisegna con soldi e abilità nuovi.
func _spend(action: Callable) -> void:
	if action.call():
		Sfx.play("coin")
		Input.vibrate_handheld(30)
		_refresh()
		_open_sheet()


func _close_sheet() -> void:
	sheet_open = false
	reset_armed = false
	sheet.hide()
	_show_invite()


func _play(stage_id: String) -> void:
	Game.stage_id = stage_id
	leaving = true
	Game.city_pos = pos
	get_tree().change_scene_to_file("res://scenes/action.tscn")


func _refresh() -> void:
	var next := Game.next_stage()
	goal_label.text = T.CAREER_DONE if next.is_empty() else T.goal(T.PLACE[Career.venue(next)], Career.STAGE_TEXT[next.id].name)
	var total := Career.STAGES.size()
	step_label.text = T.step(mini(Game.ladder + 1, total), total, T.TIER[Game.tier()], Game.stars.size())
	fame_label.text = T.fame(Game.fame)
	money_label.text = T.money(Game.money)
	# Solo la scrittura fallita: resta finché un salvataggio non riesce di nuovo.
	save_label.text = T.SAVE_FAILED
	save_label.visible = Game.save_error != ""


func _draw_overlay() -> void:
	if leaving:
		return
	# Freccia al bordo quando la porta della meta è fuori schermo.
	var view := get_viewport_rect().size
	# La freccia indica dove si gioca la prossima tappa.
	var goal_stage := Game.next_stage()
	var goal_place := "pitch" if goal_stage.is_empty() else Career.venue(goal_stage)
	var door := CityMap.door(CityMap.place_by_id(goal_place))
	var s := Vector2(wx(door.x), wy(door.y)) - camera.get_screen_center_position() + view / 2.0
	var inside := (
		s.x > EDGE_SIDE and s.x < view.x - EDGE_SIDE and s.y > EDGE_TOP and s.y < view.y - EDGE_BOTTOM
	)
	if not inside and not sheet_open:
		var e := Vector2(
			clampf(s.x, EDGE_SIDE, view.x - EDGE_SIDE), clampf(s.y, EDGE_TOP, view.y - EDGE_BOTTOM)
		)
		var a := (s - e).angle()
		for pair: Array in [[20.0, Pal.INK], [14.0, Pal.ACCENT]]:
			var r: float = pair[0]
			overlay.draw_colored_polygon(
				PackedVector2Array([
					e + Vector2.from_angle(a) * r,
					e + Vector2.from_angle(a + 2.5) * r,
					e + Vector2.from_angle(a - 2.5) * r,
				]),
				pair[1]
			)
	if not stick.is_empty():
		var o: Vector2 = stick.origin
		overlay.draw_arc(o, JOY_RADIUS, 0, TAU, 48, Color(1, 1, 1, 0.5), 3.0, true)
		var knob := o + Vector2(stick_move.x, -stick_move.y) * JOY_RADIUS
		overlay.draw_circle(knob, 20, Color(1, 1, 1, 0.75))


## Da un rettangolo in metri al suo rettangolo sullo schermo.
static func _box(r: Rect2) -> Rect2:
	return Rect2(wx(r.position.x), wy(r.end.y), wx(r.size.x), wy(r.position.y) - wy(r.end.y))


## Vero su strade, marciapiedi e luoghi: lì non crescono ciuffi né fiori.
static func _paved(p: Vector2) -> bool:
	for r: Rect2 in CityMap.ROADS:
		if r.grow(SIDEWALK).has_point(p):
			return true
	for place: Dictionary in CityMap.PLACES:
		if place.rect.grow(0.6).has_point(p):
			return true
	return false


func _draw_ground(g: Node2D) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 3
	# Orizzonte: lo stesso tramonto del campetto, dietro una siepe.
	Venue.draw_skyline(g, 0.0, WORLD_W, SKY, 20.0)
	g.draw_rect(Rect2(0, SKY - 12, WORLD_W, 12), Pal.rgb(0x3f6a3a))
	g.draw_rect(Rect2(0, SKY - 12, WORLD_W, 3), Pal.rgb(0x5a8a48))

	g.draw_rect(Rect2(0, SKY, WORLD_W, WORLD_H - SKY), Pal.rgb(GRASS))
	g.draw_rect(Rect2(0, WORLD_H, WORLD_W, GROUND), Pal.rgb(GRASS_DARK))
	# Fasce di prato rasato, appena accennate.
	for y in range(0, int(CityMap.HEIGHT), 4):
		g.draw_rect(_box(Rect2(0, y, CityMap.WIDTH, 2)), Pal.rgb(GRASS_DARK, 0.45))
	# Ciuffi e fiori sparsi sul prato.
	var petals := [0xf4f1e6, 0xf2d24b, 0xe58fb0, 0xb9a2e8]
	for i in 520:
		var m := Vector2(rng.randf() * CityMap.WIDTH, rng.randf() * CityMap.HEIGHT)
		var kind := rng.randi() % 6
		var tint: int = petals[rng.randi() % petals.size()]
		if _paved(m):
			continue
		var at := Vector2(roundf(wx(m.x)), roundf(wy(m.y)))
		if kind < 4:
			g.draw_rect(Rect2(at.x, at.y - 5, 2, 5), Pal.rgb(0x2a6a33))
			g.draw_rect(Rect2(at.x + 3, at.y - 7, 2, 7), Pal.rgb(0x4d9a52))
			g.draw_rect(Rect2(at.x + 6, at.y - 4, 2, 4), Pal.rgb(0x2a6a33))
		else:
			g.draw_rect(Rect2(at.x + 1, at.y - 6, 2, 6), Pal.rgb(0x2a6a33))
			g.draw_rect(Rect2(at.x - 2, at.y - 10, 8, 4), Pal.rgb(tint))
			g.draw_rect(Rect2(at.x, at.y - 12, 4, 8), Pal.rgb(tint))
			g.draw_rect(Rect2(at.x, at.y - 10, 4, 4), Pal.rgb(0xe0a020))

	# Vialetti di pietra dalla porta di ogni luogo al marciapiede.
	var stone := Pal.rgb(0xd8bf98)
	var stone_dark := Pal.rgb(0xa88c6c)
	for place: Dictionary in CityMap.PLACES:
		var door := CityMap.door(place)
		var edge: float = 20.0 - SIDEWALK if door.x < 22.0 else 24.0 + SIDEWALK
		var from := minf(door.x, edge)
		var path := Rect2(from, door.y - 0.75, absf(edge - door.x), 1.5)
		if path.size.x > 0.5:
			g.draw_rect(_box(path), stone)
			var d := 0.4
			while d < path.size.x - 0.5:
				g.draw_rect(_box(Rect2(from + d, door.y - 0.75 + (0.15 if int(d) % 2 else 0.8), 0.7, 0.5)), stone_dark)
				d += 1.1
		var apron := Rect2(door.x - 1.9, door.y - 0.75, 3.8, 1.65)
		g.draw_rect(_box(apron), stone)
		g.draw_rect(_box(apron), stone_dark, false, 2)

	# Marciapiedi con cordolo, poi l'asfalto.
	for r: Rect2 in CityMap.ROADS:
		g.draw_rect(_box(r.grow(SIDEWALK)), Pal.rgb(0xd0b592))
	for r: Rect2 in CityMap.ROADS:
		var walk := r.grow(SIDEWALK)
		var vertical := r.size.y > r.size.x
		var d := 0.0
		while d < (walk.size.y if vertical else walk.size.x):
			if vertical:
				g.draw_rect(_box(Rect2(walk.position.x, walk.position.y + d, walk.size.x, 0.08)), Pal.rgb(0xa88c6c))
			else:
				g.draw_rect(_box(Rect2(walk.position.x + d, walk.position.y, 0.08, walk.size.y)), Pal.rgb(0xa88c6c))
			d += 1.3
	for r: Rect2 in CityMap.ROADS:
		g.draw_rect(_box(r.grow(0.18)), Pal.rgb(0x7a6455))
	for r: Rect2 in CityMap.ROADS:
		g.draw_rect(_box(r), Pal.rgb(ROAD))
	# Ombre delle case sul terreno davanti.
	for p: Dictionary in CityMap.PLACES:
		if p.wall > 0.0:
			var left := wx(p.rect.position.x)
			var right := left + wx(p.rect.size.x)
			var base := wy(p.rect.position.y)
			var reach: Vector2 = Venue.SHADOW_DIR * p.wall * RISE * 0.6
			g.draw_colored_polygon(
				PackedVector2Array([
					Vector2(left, base), Vector2(right, base), Vector2(right, base) + reach, Vector2(left, base) + reach
				]),
				Venue.SHADOW
			)
	var line := Pal.rgb(ROAD_LINE, 0.8)
	for r: Rect2 in CityMap.ROADS:
		var vertical := r.size.y > r.size.x
		var length := r.size.y if vertical else r.size.x
		var d := 1.0
		while d < length:
			if vertical:
				g.draw_rect(_box(Rect2(r.position.x + r.size.x / 2 - 0.08, r.position.y + d, 0.16, 1.2)), line)
			else:
				g.draw_rect(_box(Rect2(r.position.x + d, r.position.y + r.size.y / 2 - 0.1, 1.2, 0.2)), line)
			d += 3.0
	# Incroci puliti e strisce pedonali sui quattro lati.
	var zebra := Pal.rgb(0xeeeae0, 0.92)
	for hy: float in [18.0, 38.0]:
		g.draw_rect(_box(Rect2(20, hy, 4, 4)), Pal.rgb(ROAD))
		for k in 5:
			var o := 0.25 + k * 0.76
			g.draw_rect(_box(Rect2(20 + o, hy - 2.0, 0.42, 1.5)), zebra)
			if hy + 6.0 < 52.0:
				g.draw_rect(_box(Rect2(20 + o, hy + 4.5, 0.42, 1.5)), zebra)
			g.draw_rect(_box(Rect2(18.0, hy + o, 1.5, 0.42)), zebra)
			g.draw_rect(_box(Rect2(24.5, hy + o, 1.5, 0.42)), zebra)
	# Tombini.
	for m: Vector2 in [Vector2(21, 9), Vector2(23, 29), Vector2(10, 20), Vector2(34, 40), Vector2(21, 47)]:
		Pal.fill_ellipse(g, Vector2(wx(m.x), wy(m.y)), 20, 12, Pal.rgb(0x3f3b47))
		Pal.stroke_ellipse(g, Vector2(wx(m.x), wy(m.y)), 20, 12, Pal.rgb(0x2c2933), 2.0)


func _add_place(p: Dictionary) -> void:
	var r: Rect2 = p.rect
	var base := wy(r.position.y)
	var back := wy(r.end.y)
	var n := Node2D.new()
	# Un pelo dietro la propria base: chi sta davanti alla porta copre la facciata.
	n.position = Vector2(0, base - 1)
	world.add_child(n)
	var cx := wx(r.position.x) + wx(r.size.x) / 2
	var open_air: bool = p.wall == 0.0
	var top: float = back if open_air else base - p.wall * RISE
	# I luoghi che hanno un'illustrazione la usano al posto del disegno dal codice.
	var illustrated := ResourceLoader.exists(ART % p.id)
	if illustrated:
		var art := _art_sprite(p.id, wx(r.size.x))
		art.position = Vector2(cx, 1)
		n.add_child(art)
		top = base - art.texture.get_height() * art.scale.y + (26.0 if open_air else 8.0)
	else:
		n.draw.connect(_draw_place.bind(n, p))
	if not open_air and not illustrated:
		# Finestre e porta accese di sera: non prendono la tinta della notte.
		var glow := Node2D.new()
		var unshaded := CanvasItemMaterial.new()
		unshaded.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED
		glow.material = unshaded
		glow.modulate.a = 0.0
		glow.draw.connect(_draw_glow.bind(glow, n, p))
		n.add_child(glow)
		glows.append(glow)
	# L'insegna sta sulla gronda: non copre porta e tenda.
	_sign(n, T.PLACE[p.id], Vector2(cx, top - 2), not open_air)
	if p.min_tier > Game.tier():
		_sign(n, T.CLOSED_SIGN, Vector2(cx, top - 30), true, Pal.ACCENT)


## Illustrazione di un pezzo di città, larga `width` pixel, appoggiata sul bordo basso al centro.
func _art_sprite(name: String, width: float) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = load(ART % name)
	s.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	s.centered = false
	var k := width / s.texture.get_width()
	s.scale = Vector2(k, k)
	s.offset = Vector2(-s.texture.get_width() / 2.0, -s.texture.get_height())
	return s


func _sign(parent: Node2D, text: String, at: Vector2, above: bool, color := Color.WHITE) -> void:
	var l := Pal.label(text, 13, color)
	l.theme = Game.theme
	l.add_theme_stylebox_override("normal", Pal.box(Pal.INK, Pal.INK, 0, 4))
	parent.add_child(l)
	var size := l.get_minimum_size()
	l.position = (at - parent.position - Vector2(size.x / 2, size.y if above else 0.0)).round()


func _draw_place(n: Node2D, p: Dictionary) -> void:
	var r: Rect2 = p.rect
	var left := wx(r.position.x)
	var width := wx(r.size.x)
	var base := wy(r.position.y)
	var back := wy(r.end.y)
	var cx := left + width / 2
	n.draw_set_transform(-n.position)
	if p.wall == 0.0:
		# Campetto: recinto basso, erba rasata, due porte.
		var mid := (base + back) / 2
		var line := Pal.rgb(0xe8f2e4, 0.9)
		n.draw_rect(Rect2(left, back, width, base - back), Pal.rgb(0x2f7a35))
		n.draw_rect(Rect2(left + 6, back + 6, width - 12, base - back - 12), line, false, 2)
		n.draw_line(Vector2(left + 6, mid), Vector2(left + width - 6, mid), line, 2)
		n.draw_arc(Vector2(cx, mid), 22, 0, TAU, 32, line, 2)
		n.draw_rect(Rect2(cx - 26, back + 2, 52, 5), Pal.rgb(0xf7f7f2))
		n.draw_rect(Rect2(cx - 26, base - 7, 52, 5), Pal.rgb(0xf7f7f2))
		# Strisce d'erba, recinzione a pali e due fari.
		for k in range(0, int(width / 24)):
			if k % 2 == 0:
				n.draw_rect(Rect2(left + k * 24, back + 8, 24, base - back - 16), Pal.rgb(0x2a6e30, 0.6))
		n.draw_rect(Rect2(left + 6, back + 6, width - 12, base - back - 12), line, false, 2)
		n.draw_line(Vector2(left + 6, mid), Vector2(left + width - 6, mid), line, 2)
		n.draw_arc(Vector2(cx, mid), 22, 0, TAU, 32, line, 2)
		n.draw_rect(Rect2(left, back, width, base - back), Pal.INK, false, 3)
		var post_x := left
		while post_x <= left + width:
			n.draw_rect(Rect2(post_x - 2, base - 16, 4, 16), Pal.rgb(0xcfd6d0))
			post_x += 26.0
		n.draw_rect(Rect2(left, base - 15, width, 2), Pal.rgb(0xcfd6d0))
		n.draw_rect(Rect2(left, base - 8, width, 2), Pal.rgb(0xcfd6d0))
		for fx: float in [left + 8, left + width - 8]:
			n.draw_rect(Rect2(fx - 2, back - 54, 4, 60), Pal.rgb(0x8b9299))
			n.draw_rect(Rect2(fx - 10, back - 62, 20, 10), Pal.INK)
			n.draw_rect(Rect2(fx - 8, back - 60, 16, 6), Pal.rgb(0xfff2b0))
		return
	var s: Dictionary = STYLE[p.id]
	var rise: float = p.wall * RISE
	var depth := base - back
	# Ombra lunga verso destra.
	n.draw_colored_polygon(
		PackedVector2Array([
			Vector2(left + width, base), Vector2(left + width + 26, base - 10),
			Vector2(left + width + 26, back - rise * 0.35), Vector2(left + width, back - rise * 0.5),
		]),
		Color(0, 0, 0, 0.2)
	)
	n.draw_rect(Rect2(left + 6, base, width, 8), Color(0, 0, 0, 0.22))
	# Tetto a tegole, con colmo chiaro e gronda scura.
	n.draw_rect(Rect2(left, back - rise, width, depth), Pal.rgb(s.roof))
	var ty := back - rise + 9.0
	while ty < base - rise - 4:
		n.draw_rect(Rect2(left, ty, width, 2), Pal.shade(s.roof, 0.82))
		ty += 9.0
	n.draw_rect(Rect2(left, back - rise, width, 5), Pal.shade(s.roof, 1.25))
	n.draw_rect(Rect2(left - 3, base - rise - 5, width + 6, 7), Pal.shade(s.roof, 0.68))
	# Comignolo o macchina dell'aria, secondo il luogo.
	var top_x := left + width * 0.72
	var top_y := back - rise + depth * 0.3
	if p.id == "home":
		n.draw_rect(Rect2(top_x, top_y - 16, 14, 22), Pal.rgb(0x8a5a48))
		n.draw_rect(Rect2(top_x - 2, top_y - 19, 18, 5), Pal.rgb(0x5a3a2e))
	else:
		n.draw_rect(Rect2(top_x, top_y - 6, 26, 14), Pal.rgb(0xaab2b8))
		n.draw_rect(Rect2(top_x + 3, top_y - 3, 20, 3), Pal.rgb(0x6c757c))
		n.draw_rect(Rect2(top_x + 3, top_y + 3, 20, 3), Pal.rgb(0x6c757c))
	# Facciata: corsi orizzontali, zoccolo e lesene agli angoli.
	n.draw_rect(Rect2(left, base - rise, width, rise), Pal.rgb(s.wall))
	var course := base - rise + 10.0
	while course < base - 10:
		n.draw_rect(Rect2(left, course, width, 1), Pal.shade(s.wall, 0.9))
		course += 10.0
	n.draw_rect(Rect2(left, base - 9, width, 9), Pal.shade(s.wall, 0.72))
	n.draw_rect(Rect2(left, base - rise, 6, rise), Pal.shade(s.wall, 1.1))
	n.draw_rect(Rect2(left + width - 6, base - rise, 6, rise), Pal.shade(s.wall, 0.86))
	if p.id == "gym" or p.id == "stadium":
		# Fascia colorata sotto la gronda.
		n.draw_rect(Rect2(left, base - rise + 4, width, 7), Pal.ACCENT)
		n.draw_rect(Rect2(left, base - rise + 11, width, 2), Pal.INK)
	for win: Rect2 in _windows(p):
		if p.id == "home":
			# Persiane.
			n.draw_rect(Rect2(win.position.x - 7, win.position.y, 6, win.size.y), Pal.shade(s.roof, 1.1))
			n.draw_rect(Rect2(win.end.x + 1, win.position.y, 6, win.size.y), Pal.shade(s.roof, 1.1))
		n.draw_rect(win.grow(2), Pal.rgb(0xf4f1e6))
		n.draw_rect(win, Pal.rgb(0x9fd3e6))
		n.draw_rect(Rect2(win.position.x, win.position.y, win.size.x, win.size.y * 0.4), Pal.rgb(0xc4e6f2))
		if p.id == "shop" or p.id == "dealer":
			# Vetrina: la merce in fila.
			var goods := [0xd94f4f, 0xe8c547, 0x4a74cc, 0x5fb573]
			for k in int(win.size.x / 12):
				n.draw_rect(Rect2(win.position.x + 4 + k * 12, win.end.y - 9, 7, 7), Pal.rgb(goods[k % 4]))
		else:
			n.draw_rect(Rect2(win.position.x + win.size.x / 2 - 1, win.position.y, 2, win.size.y), Pal.rgb(0xf4f1e6))
		n.draw_rect(win.grow(2), Pal.INK, false, 2)
		n.draw_rect(Rect2(win.position.x - 4, win.end.y + 2, win.size.x + 8, 3), Pal.shade(s.wall, 0.7))
		if p.id == "home" or p.id == "estate":
			# Fioriera sul davanzale.
			n.draw_rect(Rect2(win.position.x - 2, win.end.y - 2, win.size.x + 4, 4), Pal.rgb(0x7a4f30))
			for k in int(win.size.x / 6):
				n.draw_rect(Rect2(win.position.x + k * 6, win.end.y - 6, 4, 4), Pal.rgb(0xe0567a if k % 2 else 0xf2d24b))
	# Porta con tenda a righe, pomello e gradino.
	var door_h := minf(DOOR_M.y * RISE, rise - 14)
	var door_w := DOOR_M.x * PPM
	var door := Rect2(cx - door_w / 2, base - door_h, door_w, door_h)
	n.draw_rect(Rect2(cx - door_w / 2 - 6, base - 3, door_w + 12, 5), Pal.rgb(0xd0b592))
	n.draw_rect(door, Pal.rgb(s.door))
	n.draw_rect(Rect2(cx - door_w / 2 + 4, base - door_h + 4, door_w - 8, door_h * 0.4), Pal.shade(s.door, 1.35))
	n.draw_rect(Rect2(cx + door_w / 2 - 8, base - door_h * 0.45, 3, 3), Pal.ACCENT)
	n.draw_rect(door, Pal.INK, false, 2)
	var aw := Rect2(cx - 22, base - door_h - 11, 44, 9)
	for k in 6:
		n.draw_rect(Rect2(aw.position.x + k * 7.4, aw.position.y, 7.4, aw.size.y), Pal.rgb(s.roof) if k % 2 == 0 else Pal.rgb(0xf4f1e6))
	n.draw_rect(aw, Pal.INK, false, 2)
	n.draw_rect(Rect2(left, back - rise, width, depth + rise), Pal.INK, false, 3)
	n.draw_line(Vector2(left - 3, base - rise + 2), Vector2(left + width + 3, base - rise + 2), Pal.INK, 2)
	# Siepi ai lati della porta.
	for side: float in [-1.0, 1.0]:
		var hx := cx + side * (width * 0.5 - 22) - 16
		n.draw_rect(Rect2(hx, base - 12, 32, 13), Pal.INK)
		n.draw_rect(Rect2(hx + 2, base - 10, 28, 10), Pal.rgb(0x2f6f3a))
		n.draw_rect(Rect2(hx + 4, base - 10, 10, 4), Pal.rgb(0x4d9a52))


## Finestre della facciata: una o due file secondo l'altezza, mai sopra la porta.
func _windows(p: Dictionary) -> Array[Rect2]:
	var r: Rect2 = p.rect
	var left := wx(r.position.x)
	var width := wx(r.size.x)
	var base := wy(r.position.y)
	var rise: float = p.wall * RISE
	var out: Array[Rect2] = []
	var wide: bool = p.id == "shop" or p.id == "dealer"
	var w := 56.0 if wide else 22.0
	var h := minf(26, rise * 0.3)
	var rows := 2 if rise > 100 else 1
	var per_side := 1 if wide else maxi(1, int((width / 2 - 34) / 44))
	for row in rows:
		var y := base - rise + maxf(16, rise * 0.24) + row * (h + 14)
		for side: float in [-1.0, 1.0]:
			for k in per_side:
				var span := width / 2 - 30
				var wx_ := left + width / 2 + side * (30 + span * (k + 0.5) / per_side)
				out.append(Rect2(roundf(wx_ - w / 2), roundf(y), w, h))
	return out


func _draw_glow(g: Node2D, n: Node2D, p: Dictionary) -> void:
	var r: Rect2 = p.rect
	var left := wx(r.position.x)
	var width := wx(r.size.x)
	var base := wy(r.position.y)
	var rise: float = p.wall * RISE
	g.draw_set_transform(-n.position)
	for win: Rect2 in _windows(p):
		g.draw_rect(win, Pal.rgb(0xffe08a))
	# Chiazza di luce davanti alla porta.
	Pal.fill_ellipse(g, Vector2(left + width / 2, base + 6), 46, 14, Color(1, 0.88, 0.55, 0.28))


func _draw_tree(t: Node2D) -> void:
	# Disegnato su una griglia di 64 pixel d'altezza: la scala lo porta a circa 4,5 m.
	_long_shadow(t, 80.0, 48.0)
	t.draw_set_transform(Vector2.ZERO, 0.0, Vector2(1.7, 1.7))
	t.draw_rect(Rect2(-4, -22, 8, 22), Pal.rgb(0x6b4a2f))
	t.draw_rect(Rect2(-4, -22, 3, 22), Pal.rgb(0x86603f))
	if int(t.position.x + t.position.y) % 3 == 0:
		# Abete: tre palchi a punta.
		for k in 3:
			var w := 44.0 - k * 11.0
			var y := -18.0 - k * 17.0
			t.draw_colored_polygon(PackedVector2Array([Vector2(-w / 2 - 3, y + 2), Vector2(w / 2 + 3, y + 2), Vector2(0, y - 29)]), Pal.INK)
			t.draw_colored_polygon(PackedVector2Array([Vector2(-w / 2, y), Vector2(w / 2, y), Vector2(0, y - 24)]), Pal.rgb(0x25603a))
			t.draw_colored_polygon(PackedVector2Array([Vector2(-w / 2, y), Vector2(0, y), Vector2(0, y - 24)]), Pal.rgb(0x2f7a48))
		return
	t.draw_circle(Vector2(0, -40), 24, Pal.INK)
	t.draw_circle(Vector2(-14, -30), 15, Pal.INK)
	t.draw_circle(Vector2(14, -30), 15, Pal.INK)
	t.draw_circle(Vector2(0, -40), 21, Pal.rgb(0x2f6f3a))
	t.draw_circle(Vector2(-14, -30), 12, Pal.rgb(0x2a6434))
	t.draw_circle(Vector2(14, -30), 12, Pal.rgb(0x2a6434))
	t.draw_circle(Vector2(-6, -46), 11, Pal.rgb(0x4d9a52))
	t.draw_circle(Vector2(8, -36), 6, Pal.rgb(0x3f8a4b))
