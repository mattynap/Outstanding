extends Node2D
## La città: si cammina col pollice, i luoghi sono il menu (scenes/CityScene.ts del prototipo).
## Rispetto a Phaser: profondità con l'ordinamento per y del motore, telecamera morbida di
## Camera2D, interfaccia con i contenitori di Godot.

const PPM := 26.0
## Schiacciamento verticale della vista di tre quarti.
const TILT := 0.8
## Pixel di facciata per metro di altezza.
const RISE := 15.0
const SPRITE := 2.0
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

const GRASS := 0x3c8a45
const GRASS_DARK := 0x347c3d
const ROAD := 0x55505f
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
const DAY := Color.WHITE
const EVENING := Color(0.5, 0.52, 0.78)
## Secondi per passare dal giorno alla sera e viceversa.
const DUSK_S := 14.0
const DAYLIGHT_S := 12.0

const WALKERS := 6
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
var leaving := false

var world: Node2D
var player: Node2D
var sprite: Sprite2D
var marker: Node2D
var camera: Camera2D
var overlay: Control
var goal_label: Label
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
	pos = Game.city_pos
	prev_pos = pos
	_build_world()
	_build_light()
	_build_walkers()
	_build_hud()
	_refresh()
	_check_door(true)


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
			Pal.fill_ellipse(player, Vector2.ZERO, 13 * SPRITE, 4 * SPRITE, Color(0, 0, 0, 0.28))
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
				Pal.fill_ellipse(node, Vector2.ZERO, 13 * SPRITE, 4 * SPRITE, Color(0, 0, 0, 0.28))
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


func _draw_lamp(lamp: Node2D) -> void:
	Pal.fill_ellipse(lamp, Vector2.ZERO, 12, 5, Color(0, 0, 0, 0.22))
	lamp.draw_rect(Rect2(-2, -44, 4, 44), Pal.INK)
	lamp.draw_rect(Rect2(-1, -43, 2, 42), Pal.rgb(0x6c6878))
	lamp.draw_rect(Rect2(-7, -50, 14, 7), Pal.INK)
	lamp.draw_rect(Rect2(-5, -48, 10, 4), Pal.rgb(0xfff2c4))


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
	goal_label = Pal.wrapped("", 14, Pal.ACCENT)
	col.add_child(goal_label)
	var row := HBoxContainer.new()
	col.add_child(row)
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
	var door := CityMap.door(CityMap.place_by_id("pitch"))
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
	var next := CityMap.move(pos, stick_move, CityMap.SPEED, DT)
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
		bubble.position = (at - Vector2(bubble.size.x / 2.0, bubble.size.y + 44 * SPRITE)).round()
		if bubble_left <= 0.0:
			bubble.hide()
			_show_invite()


func _show_invite() -> void:
	enter_btn.hide()
	closed_label.hide()
	talk_btn.visible = near.is_empty() and not sheet_open and chat_near >= 0 and bubble_left <= 0.0
	if near.is_empty() or sheet_open:
		return
	var name: String = T.PLACE[near.id]
	if near.min_tier == 0:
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
	if near.id == "pitch":
		sheet_box.add_child(Pal.label(T.REPLAYS if Game.stage_won else T.NEXT_STAGE, 13, Pal.DIM))
		sheet_box.add_child(Pal.label(T.STAGE_NAME, 18))
		sheet_box.add_child(Pal.wrapped(T.STAGE_LINE, 14, Pal.DIM))
		var target: int = Game.STAGE.target
		var detail := T.stage_detail(target, 5, Game.STAGE.defenders, T.money(Game.prize(true)))
		sheet_box.add_child(Pal.wrapped(detail, 14))
		var play := Pal.button(T.PLAY, true)
		play.pressed.connect(_play)
		sheet_box.add_child(play)
	elif near.id == "home":
		sheet_box.add_child(Pal.label(T.SKILLS_TITLE, 13, Pal.DIM))
		for skill: String in Game.skills:
			sheet_box.add_child(Pal.skill_row(T.SKILL[skill], Game.skills[skill], 0, Game.SKILL_CAP))
	elif near.id == "gym":
		sheet_box.add_child(Pal.wrapped(T.TRAIN_LINE % Game.TRAIN_GAIN, 14, Pal.DIM))
		for skill: String in Game.skills:
			sheet_box.add_child(Pal.skill_row(T.SKILL[skill], Game.skills[skill], 0, Game.SKILL_CAP))
			var maxed: bool = Game.skills[skill] >= Game.SKILL_CAP
			var b := Pal.button(T.MAXED if maxed else T.train(T.SKILL[skill], Game.TRAIN_COST), true)
			b.disabled = maxed or Game.money < Game.TRAIN_COST
			b.pressed.connect(_spend.bind(Game.train.bind(skill)))
			sheet_box.add_child(b)
	elif near.id == "shop":
		sheet_box.add_child(Pal.wrapped(T.SHOP_LINE, 14, Pal.DIM))
		for item: Dictionary in Game.ITEMS:
			var has: bool = Game.owned.has(item.id)
			var text := T.item(T.ITEM[item.id], T.SKILL[item.skill], item.gain, item.cost)
			var b := Pal.button(T.ITEM[item.id] + " · " + T.OWNED if has else text, true)
			b.disabled = has or Game.money < item.cost or Game.skills[item.skill] >= Game.SKILL_CAP
			b.pressed.connect(_spend.bind(Game.buy.bind(item)))
			sheet_box.add_child(b)
	else:
		sheet_box.add_child(Pal.wrapped(T.NO_STAGE, 15, Pal.DIM))
	var close := Pal.button(T.CLOSE)
	close.pressed.connect(_close_sheet)
	sheet_box.add_child(close)
	sheet.show()
	_show_invite()


## Spesa andata a buon fine: la scheda si ridisegna con soldi e abilità nuovi.
func _spend(action: Callable) -> void:
	if action.call():
		Sfx.play("coin")
		Input.vibrate_handheld(30)
		_refresh()
		_open_sheet()


func _close_sheet() -> void:
	sheet_open = false
	sheet.hide()
	_show_invite()


func _play() -> void:
	leaving = true
	Game.city_pos = pos
	get_tree().change_scene_to_file("res://scenes/action.tscn")


func _refresh() -> void:
	var stage_goal := T.goal(T.PLACE.pitch, T.STAGE_NAME)
	goal_label.text = T.TRIAL_DONE if Game.stage_won else stage_goal
	fame_label.text = T.fame(Game.fame)
	money_label.text = T.money(Game.money)


func _draw_overlay() -> void:
	if leaving:
		return
	# Freccia al bordo quando la porta della meta è fuori schermo.
	var view := get_viewport_rect().size
	var door := CityMap.door(CityMap.place_by_id("pitch"))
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


func _draw_ground(g: Node2D) -> void:
	g.draw_rect(Rect2(0, 0, WORLD_W, SKY), Pal.rgb(0x23512b))
	g.draw_rect(Rect2(0, SKY, WORLD_W, WORLD_H - SKY), Pal.rgb(GRASS))
	g.draw_rect(Rect2(0, WORLD_H, WORLD_W, GROUND), Pal.rgb(GRASS_DARK))
	# Scacchi d'erba: danno il senso del movimento anche lontano dagli edifici.
	for x in range(0, int(CityMap.WIDTH), 4):
		for y in range(0, int(CityMap.HEIGHT), 4):
			if (x + y) % 8 == 0:
				g.draw_rect(Rect2(wx(x), wy(y + 4), wx(4), wy(y) - wy(y + 4)), Pal.rgb(GRASS_DARK))
	for r: Rect2 in CityMap.ROADS:
		g.draw_rect(
			Rect2(wx(r.position.x), wy(r.end.y), wx(r.size.x), wy(r.position.y) - wy(r.end.y)),
			Pal.rgb(ROAD)
		)
	var line := Pal.rgb(ROAD_LINE, 0.8)
	for r: Rect2 in CityMap.ROADS:
		var vertical := r.size.y > r.size.x
		var length := r.size.y if vertical else r.size.x
		var d := 1.0
		while d < length:
			if vertical:
				g.draw_rect(
					Rect2(
						wx(r.position.x + r.size.x / 2) - 2,
						wy(r.position.y + d + 1.2),
						4,
						wy(0) - wy(1.2)
					),
					line
				)
			else:
				g.draw_rect(
					Rect2(wx(r.position.x + d), wy(r.position.y + r.size.y / 2) - 2, wx(1.2), 4), line
				)
			d += 3.0


func _add_place(p: Dictionary) -> void:
	var r: Rect2 = p.rect
	var base := wy(r.position.y)
	var back := wy(r.end.y)
	var n := Node2D.new()
	# Un pelo dietro la propria base: chi sta davanti alla porta copre la facciata.
	n.position = Vector2(0, base - 1)
	n.draw.connect(_draw_place.bind(n, p))
	world.add_child(n)
	var cx := wx(r.position.x) + wx(r.size.x) / 2
	var open_air: bool = p.wall == 0.0
	var top: float = back if open_air else base - p.wall * RISE
	if not open_air:
		# Finestre e porta accese di sera: non prendono la tinta della notte.
		var glow := Node2D.new()
		var unshaded := CanvasItemMaterial.new()
		unshaded.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED
		glow.material = unshaded
		glow.modulate.a = 0.0
		glow.draw.connect(_draw_glow.bind(glow, n, p))
		n.add_child(glow)
		glows.append(glow)
	_sign(n, T.PLACE[p.id], Vector2(cx, top + (-2 if open_air else 2)), false)
	if p.min_tier > 0:
		_sign(n, T.CLOSED_SIGN, Vector2(cx, top - 2), true, Pal.ACCENT)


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
		n.draw_rect(Rect2(left, back, width, base - back), Pal.INK, false, 3)
		return
	var s: Dictionary = STYLE[p.id]
	var rise: float = p.wall * RISE
	n.draw_rect(Rect2(left + 6, base, width, 8), Color(0, 0, 0, 0.22))
	n.draw_rect(Rect2(left, back - rise, width, base - back), Pal.rgb(s.roof))
	n.draw_rect(Rect2(left, back - rise, width, 6), Pal.shade(s.roof, 0.8))
	n.draw_rect(Rect2(left, base - rise, width, rise), Pal.rgb(s.wall))
	n.draw_rect(Rect2(left, base - 8, width, 8), Pal.shade(s.wall, 0.82))
	# Finestre ai lati della porta.
	var first := maxf(10, rise * 0.22)
	var win_h := minf(18, rise * 0.3)
	for k: float in [0.2, 0.8]:
		var win := Rect2(left + width * k - 10, base - rise + first, 20, win_h)
		n.draw_rect(win, Pal.rgb(0x9fd3e6))
		n.draw_rect(win, Pal.INK, false, 2)
	var door_h := minf(30, rise - 8)
	var door := Rect2(cx - 11, base - door_h, 22, door_h)
	n.draw_rect(door, Pal.rgb(s.door))
	n.draw_rect(door, Pal.INK, false, 2)
	n.draw_rect(Rect2(left, back - rise, width, base - back + rise), Pal.INK, false, 3)
	n.draw_line(Vector2(left, base - rise), Vector2(left + width, base - rise), Pal.INK, 3)


func _draw_glow(g: Node2D, n: Node2D, p: Dictionary) -> void:
	var r: Rect2 = p.rect
	var left := wx(r.position.x)
	var width := wx(r.size.x)
	var base := wy(r.position.y)
	var rise: float = p.wall * RISE
	g.draw_set_transform(-n.position)
	for k: float in [0.2, 0.8]:
		var win := Rect2(left + width * k - 8, base - rise + maxf(10, rise * 0.22) + 2, 16, minf(18, rise * 0.3) - 4)
		g.draw_rect(win, Pal.rgb(0xffe08a))
	# Chiazza di luce davanti alla porta.
	Pal.fill_ellipse(g, Vector2(left + width / 2, base + 6), 46, 14, Color(1, 0.88, 0.55, 0.28))


func _draw_tree(t: Node2D) -> void:
	Pal.fill_ellipse(t, Vector2.ZERO, 34, 12, Color(0, 0, 0, 0.22))
	t.draw_rect(Rect2(-4, -22, 8, 22), Pal.rgb(0x6b4a2f))
	t.draw_circle(Vector2(0, -38), 22, Pal.INK)
	t.draw_circle(Vector2(0, -38), 19, Pal.rgb(0x2f6f3a))
	t.draw_circle(Vector2(-5, -43), 10, Pal.rgb(0x3f8a4b))
