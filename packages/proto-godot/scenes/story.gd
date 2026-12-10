extends Node2D
## La scena della trama dopo la prima vittoria: «Il campetto cambia padrone»
## (scenes/StoryScene.ts e staging/campetto.ts del prototipo). Stanza in pixel art sopra,
## battute e scelta sotto. Rispetto a Phaser: impaginazione con i contenitori, ritaglio
## della stanza con clip_contents, regia con i Tween del motore.

const ROOM_W := 160
const ROOM_H := 96
const BUST_W := 36
const BUST_H := 44
## Fotogrammi del busto, nell'ordine della striscia esportata.
const BUST := {
	"idle": 0, "talk": 1, "ring": 2, "hold": 3, "wide": 4, "phone": 5,
	"yawn": 6, "doubt": 7, "shout": 8, "slam": 9, "smile": 10,
}
const KID_IDLE := 0
const KID_CHEER := 9
const ANIMS := {
	"talk": {"frames": ["talk", "idle", "talk", "talk", "idle"], "rate": 7.0},
	"nod": {"frames": ["idle", "smile"], "rate": 2.0},
}
const BALL_REST := Vector2(106, 88)
const KID_Y := 54.0
const PHONE_Y := 41.0
const SIGN_COLOR := 0xe0567a

var step := "open"
var outcome := {}
var zoom := 3

var frame: Control
var room: Node2D
var rival: Sprite2D
var kid: Sprite2D
var phone: Sprite2D
var rec: ColorRect
var ball: Sprite2D
var flash: ColorRect
var speaker_label: Label
var line_label: Label
var effects_label: Label
var choices_box: VBoxContainer
var next_btn: Button

## Regia: ogni passo nuovo annulla tempi e animazioni di quello prima.
var epoch := 0
var tweens: Array[Tween] = []
var signs: Array[Node] = []
var rival_anim := {}
var rival_time := 0.0


func _ready() -> void:
	if not Game.story_pending:
		get_tree().change_scene_to_file.call_deferred("res://scenes/city.tscn")
		return
	_build()
	_build_room()
	_show()
	_stage_open()


func _build() -> void:
	var view := get_viewport_rect().size
	var safe := Game.safe_margins()
	# Zoom intero: a 3 la stanza può perdere un po' ai lati, sotto 2 i busti non si leggono.
	zoom = 3 if (view.y >= 760 and view.x >= ROOM_W * 3 * 0.8) else 2
	var ui := Game.ui_root(self)
	var back := ColorRect.new()
	back.color = Pal.BACKDROP
	back.set_anchors_preset(Control.PRESET_FULL_RECT)
	back.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(back)

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_top", int(12 + safe.top))
	margin.add_theme_constant_override("margin_bottom", int(12 + safe.bottom))
	margin.add_theme_constant_override("margin_left", 0)
	margin.add_theme_constant_override("margin_right", 0)
	ui.add_child(margin)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 10)
	margin.add_child(col)

	var title := Pal.wrapped(T.STORY_TITLE, 18, Pal.ACCENT)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	col.add_child(title)

	# La stanza: ciò che entra da fuori o sporge non si vede oltre il bordo.
	frame = Control.new()
	frame.clip_contents = true
	frame.custom_minimum_size = Vector2(minf(view.x, ROOM_W * zoom), ROOM_H * zoom)
	frame.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	col.add_child(frame)
	room = Node2D.new()
	room.scale = Vector2(zoom, zoom)
	room.position = Vector2((frame.custom_minimum_size.x - ROOM_W * zoom) / 2.0, 0)
	frame.add_child(room)
	flash = ColorRect.new()
	flash.color = Color(1, 0.98, 0.88, 0)
	flash.set_anchors_preset(Control.PRESET_FULL_RECT)
	flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	flash.z_index = 950
	frame.add_child(flash)

	var side := MarginContainer.new()
	side.add_theme_constant_override("margin_left", 10)
	side.add_theme_constant_override("margin_right", 10)
	col.add_child(side)
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", Pal.box(Pal.PANEL, Pal.LINE, 4, 14))
	side.add_child(panel)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 10)
	panel.add_child(box)
	speaker_label = Pal.label(T.STORY_SPEAKER, 14, Pal.ACCENT)
	box.add_child(speaker_label)
	line_label = Pal.wrapped("", 15)
	box.add_child(line_label)
	effects_label = Pal.wrapped("", 14, Pal.GOOD)
	box.add_child(effects_label)
	choices_box = VBoxContainer.new()
	choices_box.add_theme_constant_override("separation", 8)
	box.add_child(choices_box)
	for i in T.STORY_CHOICES.size():
		var b := Pal.button(T.STORY_CHOICES[i])
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.pressed.connect(_choose.bind(i))
		choices_box.add_child(b)
	next_btn = Pal.button(T.STORY_NEXT, true)
	next_btn.pressed.connect(_next)
	box.add_child(next_btn)


func _sprite(name: String, at: Vector2, z: int, frames := 1) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = load("res://assets/%s.png" % name)
	s.hframes = frames
	s.position = at
	s.z_index = z
	# Ancora al centro su un pixel intero: con misure dispari il centro vero cade a metà pixel.
	s.centered = false
	s.offset = -(Vector2(s.texture.get_size()) / Vector2(frames, 1) / 2.0).floor()
	room.add_child(s)
	return s


func _build_room() -> void:
	var place := _sprite("place_street", Vector2.ZERO, 0)
	place.offset = Vector2.ZERO
	# Il Rivale: ancora in basso al centro, col braccio alzato che regge il pallone.
	rival = _sprite("bust_rival", Vector2(58, ROOM_H), 20, BUST.size())
	rival.offset = Vector2(-BUST_W / 2.0, -BUST_H)
	rival.frame = BUST.hold
	kid = _sprite("kid", Vector2(130, KID_Y), 8, 10)
	kid.offset = Vector2(-8, -20)
	phone = _sprite("prop_phone", Vector2(136, PHONE_Y), 9)
	rec = ColorRect.new()
	rec.color = Pal.rgb(0xff3b30)
	rec.size = Vector2(1, 1)
	rec.position = Vector2(137, 38)
	rec.z_index = 10
	room.add_child(rec)
	var blink := create_tween().set_loops()
	blink.tween_property(rec, "modulate:a", 0.0, 0.4)
	blink.tween_property(rec, "modulate:a", 1.0, 0.4)
	# Punto della mano destra alzata del busto.
	var grip := Vector2(58 - BUST_W / 2.0 + 33 + 1, ROOM_H - BUST_H + 6)
	ball = _sprite("prop_ball", grip - Vector2(0, 3), 22)


func _process(delta: float) -> void:
	if rival_anim.is_empty() or rival == null:
		return
	rival_time += delta
	var frames: Array = rival_anim.frames
	rival.frame = BUST[frames[int(rival_time * rival_anim.rate) % frames.size()]]


# ------------------------------------------------------------------ passi e pannello


func _show() -> void:
	var choosing := step == "choose"
	choices_box.visible = choosing
	next_btn.visible = not choosing
	next_btn.text = T.STORY_GO if step == "react" else T.STORY_NEXT
	effects_label.visible = step == "react" and effects_label.text != ""
	match step:
		"open":
			line_label.text = T.STORY_OPEN
		"second", "choose":
			# La battuta resta sotto gli occhi mentre si risponde: l'ultima pronunciata.
			line_label.text = T.STORY_SECOND
		"react":
			line_label.text = T.STORY_REACTIONS[outcome.choice]


func _next() -> void:
	match step:
		"open":
			step = "second"
			_stage_second()
		"second":
			step = "choose"
			_stage_gag()
		"react":
			Game.city_pos = CityMap.door(CityMap.place_by_id("pitch"))
			get_tree().change_scene_to_file("res://scenes/city.tscn")
			return
	_show()


func _choose(index: int) -> void:
	if step != "choose":
		return
	outcome = Game.answer_scene(index)
	step = "react"
	effects_label.text = _outcome_line(outcome)
	_stage_react(index)
	_show()


## Solo ciò che è cambiato davvero: rapporti, soldi, abilità.
func _outcome_line(o: Dictionary) -> String:
	var parts: Array[String] = []
	for b: String in Game.BONDS:
		if o.bonds.has(b):
			parts.append("%s %s" % [T.BOND[b], "▲" if o.bonds[b] > 0 else "▼"])
	if o.money != 0:
		parts.append(("+" if o.money > 0 else "") + T.money(o.money))
	if o.skill != "":
		parts.append("%s ▲" % T.SKILL[o.skill])
	return " · ".join(parts)


# ------------------------------------------------------------------ strumenti di regia


func _later(ms: float, fn: Callable) -> void:
	var mine := epoch
	get_tree().create_timer(ms / 1000.0).timeout.connect(
		func() -> void:
			if mine == epoch and is_inside_tree():
				fn.call()
	)


func _cut() -> void:
	epoch += 1
	for t in tweens:
		if t.is_valid():
			t.kill()
	tweens.clear()
	for s in signs:
		if is_instance_valid(s):
			s.queue_free()
	signs.clear()


func _tween() -> Tween:
	var t := create_tween()
	tweens.append(t)
	return t


func _move(
	node: Node, prop: String, to: Variant, ms: float, delay_ms := 0.0,
	trans := Tween.TRANS_SINE, ease := Tween.EASE_IN_OUT
) -> void:
	var step_ := _tween().tween_property(node, prop, to, ms / 1000.0)
	step_.set_delay(delay_ms / 1000.0).set_trans(trans).set_ease(ease)


## Va e torna all'infinito: esultanza, telefono che ondeggia, pallone che palleggia.
func _loop(node: Node, prop: String, to: Variant, ms: float) -> void:
	var from: Variant = node.get_indexed(prop)
	var t := _tween().set_loops()
	t.tween_property(node, prop, to, ms / 1000.0).set_trans(Tween.TRANS_SINE)
	t.tween_property(node, prop, from, ms / 1000.0).set_trans(Tween.TRANS_SINE)


func _pose(name: String) -> void:
	rival_anim = {}
	rival.frame = BUST[name]


func _play(name: String) -> void:
	rival_anim = ANIMS[name]
	rival_time = 0.0


## Parla per un paio di secondi, poi chiude la bocca: nessuno parla all'infinito.
func _talk(ms := 2400.0) -> void:
	_play("talk")
	_later(ms, _pose.bind("idle"))


func _rest_ball() -> void:
	ball.position = BALL_REST
	ball.scale = Vector2(2, 2)


## Scritta a tutta larghezza; resta un paio di secondi, poi lascia libera la stanza.
func _sign(texture: String, color: int, y := 12.0) -> void:
	var ribbon := ColorRect.new()
	ribbon.color = Color(Pal.BACKDROP, 0.62)
	ribbon.size = Vector2(ROOM_W, 20)
	ribbon.position = Vector2(0, y - 10)
	ribbon.z_index = 900
	ribbon.scale = Vector2(0, 1)
	var edge := ColorRect.new()
	edge.color = Pal.rgb(color, 0.9)
	edge.size = Vector2(ROOM_W, 1)
	edge.position = Vector2(0, y + 10)
	edge.z_index = 900
	edge.scale = Vector2(0, 1)
	var word := _sprite(texture, Vector2(ROOM_W / 2.0, y), 901)
	word.scale = Vector2.ZERO
	signs.append(word)
	for n: Node in [ribbon, edge]:
		room.add_child(n)
		signs.append(n)
	_move(ribbon, "scale:x", 1.0, 160, 0, Tween.TRANS_QUAD, Tween.EASE_OUT)
	_move(edge, "scale:x", 1.0, 160, 0, Tween.TRANS_QUAD, Tween.EASE_OUT)
	_move(word, "scale", Vector2(2, 2), 320, 60, Tween.TRANS_BACK, Tween.EASE_OUT)
	_later(2200, func() -> void:
		for s in signs:
			if is_instance_valid(s):
				s.queue_free()
		signs.clear()
	)


## Colpo leggero: lampo e piccola scossa della stanza.
func _impact() -> void:
	var f := _tween()
	flash.color.a = 0.6
	f.tween_property(flash, "color:a", 0.0, 0.09)
	var home := room.position
	var shake := _tween()
	for i in 6:
		var off := Vector2(randf_range(-2, 2), randf_range(-2, 2))
		shake.tween_property(room, "position", home + off, 0.027)
	shake.tween_property(room, "position", home, 0.027)


# ------------------------------------------------------------------ regia della scena


## Ingresso: il Rivale entra da sinistra e lancia il pallone verso la telecamera.
func _stage_open() -> void:
	var seat := rival.position.x
	rival.position.x = -BUST_W
	_move(rival, "position:x", seat, 420, 0, Tween.TRANS_QUAD, Tween.EASE_OUT)
	var hop := _tween().set_loops(2)
	hop.tween_property(rival, "position:y", ROOM_H - 2.0, 0.105)
	hop.tween_property(rival, "position:y", float(ROOM_H), 0.105)
	_later(650, _pose.bind("talk"))
	_move(ball, "position", BALL_REST, 380, 650, Tween.TRANS_QUAD, Tween.EASE_IN)
	_move(ball, "scale", Vector2(2, 2), 380, 650, Tween.TRANS_QUAD, Tween.EASE_IN)
	_later(1050, _talk)


## Seconda battuta: il ragazzino sul muretto alza il telefono.
func _stage_second() -> void:
	_cut()
	rival.position = Vector2(58, ROOM_H)
	_pose("idle")
	kid.frame = KID_CHEER
	_move(kid, "position:y", KID_Y - 3, 140, 0, Tween.TRANS_QUAD, Tween.EASE_OUT)
	_move(kid, "position:y", KID_Y, 140, 140, Tween.TRANS_QUAD, Tween.EASE_IN)
	_later(400, func() -> void: kid.frame = KID_IDLE)
	_rest_ball()


## All'ingresso nella scelta: tutti aspettano la mossa.
func _stage_gag() -> void:
	_cut()
	_rest_ball()
	_pose("doubt")
	kid.frame = KID_CHEER
	kid.position.y = KID_Y
	_loop(kid, "position:y", KID_Y - 2, 220)
	phone.position.y = PHONE_Y
	_loop(phone, "position:y", PHONE_Y - 2, 220)
	_loop(ball, "position:y", BALL_REST.y - 2, 500)


func _stage_react(choice: int) -> void:
	_cut()
	kid.position.y = KID_Y
	kid.frame = KID_IDLE
	phone.position.y = PHONE_Y
	phone.modulate.a = 1.0
	_rest_ball()
	match choice:
		0:
			# Pizza per tutti: il Rivale accetta, il ragazzino esulta.
			_play("nod")
			kid.frame = KID_CHEER
			_loop(kid, "position:y", KID_Y - 3, 260)
		1:
			# Il balletto finisce in rete: il Rivale non ride.
			_sign("sign_viral", SIGN_COLOR)
			kid.frame = KID_CHEER
			_loop(kid, "position:y", KID_Y - 4, 180)
			var f := _sprite("prop_flash", Vector2(136, 38), 11)
			signs.append(f)
			_loop(f, "modulate:a", 0.0, 160)
			_later(300, _pose.bind("slam"))
			_later(300, _impact)
		2:
			# Cento palleggi: il Rivale se ne va, il ragazzino si annoia.
			_pose("idle")
			_move(rival, "position:x", float(-BUST_W), 700, 200, Tween.TRANS_QUAD, Tween.EASE_IN)
			_move(phone, "modulate:a", 0.0, 200)
			rec.hide()
			_loop(ball, "position:y", BALL_REST.y - 16, 320)
