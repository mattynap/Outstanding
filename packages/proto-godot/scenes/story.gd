extends Node2D
## Una scena della trama (StoryData): illustrazione a tutto schermo, due battute, tre risposte,
## reazione ed effetti. La scena mostrata è quella in attesa in Game.story_id.

## Regia delle scene animate: per ogni passo un'inquadratura [x, y, zoom] sull'illustrazione
## (x e y da 0 a 1). Le scene senza regia restano con l'avvicinamento lento.
const STAGING := {
	"campetto": {
		# Si apre stretti sul pallone in volo e si allarga su Dario che l'ha lanciato.
		"enter": [0.55, 0.34, 2.6],
		"open": [0.36, 0.37, 1.55],
		# Il quartiere affacciato alla rete, in attesa della tua mossa; il lampo è il telefono che riprende.
		"second": [0.72, 0.21, 2.0],
		"choose": [0.5, 0.45, 1.0],
		"react": [0.33, 0.36, 1.25],
		"flash_at": "second",
		"dust": Color(1.0, 0.82, 0.55, 0.5),
	},
}
## Dove cade il soggetto sullo schermo: sopra il pannello del testo.
const SUBJECT_AT := Vector2(0.5, 0.36)
const SHOT_S := 0.8
const DRIFT := 0.025

var scene := {}
var staging := {}
var cam_tween: Tween
var drift_tween: Tween
var step := "open"
var outcome := {}

var art: TextureRect
var flash: ColorRect
var speaker_label: Label
var line_label: Label
var effects_label: Label
var choices_box: VBoxContainer
var next_btn: Button


func _ready() -> void:
	scene = StoryData.by_id(Game.story_id)
	if scene.is_empty():
		get_tree().change_scene_to_file.call_deferred("res://scenes/city.tscn")
		return
	Sfx.crowd(-1.0)
	Sfx.music("story")
	_build()
	_show()
	_enter()


func _build() -> void:
	var safe := Game.safe_margins()
	var ui := Game.ui_root(self)
	var back := ColorRect.new()
	back.color = Pal.BACKDROP
	back.set_anchors_preset(Control.PRESET_FULL_RECT)
	back.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(back)
	art = Pal.art(scene.id)
	ui.add_child(art)
	flash = ColorRect.new()
	flash.color = Color(1, 0.98, 0.88, 0)
	flash.set_anchors_preset(Control.PRESET_FULL_RECT)
	flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(flash)

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_top", int(14 + safe.top))
	margin.add_theme_constant_override("margin_bottom", int(12 + safe.bottom))
	margin.add_theme_constant_override("margin_left", 10)
	margin.add_theme_constant_override("margin_right", 10)
	ui.add_child(margin)
	var col := VBoxContainer.new()
	margin.add_child(col)
	col.add_child(Pal.outlined(scene.title, 18, Pal.ACCENT))
	var gap := Control.new()
	gap.size_flags_vertical = Control.SIZE_EXPAND_FILL
	gap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(gap)

	var panel := PanelContainer.new()
	var style := Pal.box(Color(Pal.PANEL, 0.94), Pal.LINE, 4, 14)
	panel.add_theme_stylebox_override("panel", style)
	col.add_child(panel)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 10)
	panel.add_child(box)
	speaker_label = Pal.label("", 14, Pal.ACCENT)
	box.add_child(speaker_label)
	line_label = Pal.wrapped("", 15)
	box.add_child(line_label)
	effects_label = Pal.wrapped("", 14, Pal.GOOD)
	box.add_child(effects_label)
	choices_box = VBoxContainer.new()
	choices_box.add_theme_constant_override("separation", 8)
	box.add_child(choices_box)
	for i in scene.choices.size():
		var b := Pal.button(scene.choices[i].label)
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.pressed.connect(_choose.bind(i))
		choices_box.add_child(b)
	next_btn = Pal.button(T.STORY_NEXT, true)
	next_btn.pressed.connect(_next)
	box.add_child(next_btn)


## Il rapporto sceglie la versione della battuta: sotto zero è fredda.
func _line(key: String) -> String:
	var by: String = scene[key + "_by"]
	return scene[key]["cold" if by != "" and Game.bonds[by] < 0 else "warm"]


## Parla il primo del cast; nella seconda battuta parla chi le dà il tono, se è in scena.
func _speaker() -> String:
	var who: String = scene.cast[0]
	if step != "open" and scene.second_by in scene.cast:
		who = scene.second_by
	return StoryData.CAST[who]


func _show() -> void:
	_shot(step)
	var choosing := step == "choose"
	choices_box.visible = choosing
	next_btn.visible = not choosing
	next_btn.text = T.STORY_GO if step == "react" else T.STORY_NEXT
	effects_label.visible = step == "react" and effects_label.text != ""
	speaker_label.text = _speaker()
	match step:
		"open":
			line_label.text = _line("open")
		"second", "choose":
			# La battuta resta sotto gli occhi mentre si risponde: l'ultima pronunciata.
			line_label.text = _line("second")
		"react":
			line_label.text = scene.choices[outcome.choice].reaction


func _next() -> void:
	match step:
		"open":
			step = "second" if _line("second") != "" else "choose"
		"second":
			step = "choose"
		"react":
			get_tree().change_scene_to_file("res://scenes/city.tscn")
			return
	_show()


func _choose(index: int) -> void:
	if step != "choose":
		return
	outcome = Game.answer_scene(index)
	step = "react"
	effects_label.text = _outcome_line(outcome)
	flash.color.a = 0.5
	create_tween().tween_property(flash, "color:a", 0.0, 0.25)
	_show()


## Solo ciò che è cambiato davvero: rapporti, soldi, abilità.
func _outcome_line(o: Dictionary) -> String:
	var parts: Array[String] = []
	for b: String in Game.BONDS:
		if o.bonds.has(b):
			var effect := T.bond_effect(b, Game.bond_level(b), Game.rival_ticks())
			parts.append("%s %s%s" % [T.BOND[b], "▲" if o.bonds[b] > 0 else "▼", " (%s)" % effect if effect != "" else ""])
	if o.money != 0:
		parts.append(("+" if o.money > 0 else "") + T.money(o.money))
	if o.skill != "":
		parts.append("%s ▲" % T.SKILL[o.skill])
	return " · ".join(parts)


## Carrellata sull'inquadratura del passo, poi un respiro lento: l'immagine non resta mai ferma.
func _shot(name: String) -> void:
	if staging.is_empty() or not staging.has(name) or art.size.x <= 0.0:
		return
	var s: Array = staging[name]
	if cam_tween:
		cam_tween.kill()
	if drift_tween:
		drift_tween.kill()
	cam_tween = ArtCam.move(art, Vector2(s[0], s[1]), s[2], SHOT_S, SUBJECT_AT)
	cam_tween.chain().tween_callback(_drift.bind(s))
	if staging.get("flash_at", "") == name:
		# Lo scatto del telefono: due lampi brevi a carrellata finita.
		var blink := create_tween()
		blink.tween_interval(SHOT_S)
		for i in 2:
			blink.tween_property(flash, "color:a", 0.45, 0.04)
			blink.tween_property(flash, "color:a", 0.0, 0.18)
			blink.tween_interval(0.12)


func _drift(s: Array) -> void:
	var near := ArtCam.frame(art, Vector2(s[0], s[1]), s[2] * (1.0 + DRIFT), SUBJECT_AT)
	var far := ArtCam.frame(art, Vector2(s[0], s[1]), s[2], SUBJECT_AT)
	drift_tween = create_tween().set_loops()
	for f: Dictionary in [near, far]:
		drift_tween.tween_property(art, "position", f.position, 5.0).set_trans(Tween.TRANS_SINE)
		drift_tween.parallel().tween_property(art, "scale", f.scale, 5.0).set_trans(Tween.TRANS_SINE)


## Pulviscolo nella luce: granelli lenti che salgono davanti all'illustrazione.
func _dust(color: Color) -> void:
	var p := CPUParticles2D.new()
	p.amount = 26
	p.lifetime = 7.0
	p.preprocess = 7.0
	p.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	p.emission_rect_extents = art.size / 2.0
	p.position = art.size / 2.0
	p.direction = Vector2(0.4, -1)
	p.spread = 30.0
	p.gravity = Vector2.ZERO
	p.initial_velocity_min = 4.0
	p.initial_velocity_max = 14.0
	p.scale_amount_min = 1.5
	p.scale_amount_max = 3.5
	var fade := Gradient.new()
	fade.offsets = PackedFloat32Array([0.0, 0.25, 0.75, 1.0])
	fade.colors = PackedColorArray([Color(color, 0.0), color, color, Color(color, 0.0)])
	p.color_ramp = fade
	art.add_sibling(p)


## Ingresso in dissolvenza, poi l'illustrazione si avvicina piano: non resta una foto ferma.
func _enter() -> void:
	art.modulate.a = 0.0
	create_tween().tween_property(art, "modulate:a", 1.0, 0.3)
	await get_tree().process_frame
	staging = STAGING.get(scene.id, {})
	if not staging.is_empty():
		var e: Array = staging.enter
		ArtCam.cut(art, Vector2(e[0], e[1]), e[2], SUBJECT_AT)
		_shot(step)
		if staging.has("dust"):
			_dust(staging.dust)
		return
	art.pivot_offset = art.size / 2.0
	var zoom := create_tween().set_loops()
	zoom.tween_property(art, "scale", Vector2(1.05, 1.05), 9.0).set_trans(Tween.TRANS_SINE)
	zoom.tween_property(art, "scale", Vector2.ONE, 9.0).set_trans(Tween.TRANS_SINE)
