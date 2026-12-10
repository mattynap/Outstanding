extends Node2D
## Prologo della prima carriera: chi sei, chi devi battere, dove porta la strada. Tre carte
## sulle illustrazioni già in gioco, poi la città.

const ART := ["title", "campetto", "echo"]

var card := 0
var arts: Array[TextureRect] = []
var line_label: Label
var ladder_label: Label
var how_label: Label
var next_btn: Button


func _ready() -> void:
	Sfx.crowd(-1.0)
	Sfx.music("story")
	var safe := Game.safe_margins()
	var ui := Game.ui_root(self)
	for name: String in ART:
		var a := Pal.art(name)
		a.modulate.a = 0.0
		ui.add_child(a)
		arts.append(a)

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_top", int(14 + safe.top))
	margin.add_theme_constant_override("margin_bottom", int(12 + safe.bottom))
	margin.add_theme_constant_override("margin_left", 10)
	margin.add_theme_constant_override("margin_right", 10)
	ui.add_child(margin)
	var col := VBoxContainer.new()
	margin.add_child(col)
	var gap := Control.new()
	gap.size_flags_vertical = Control.SIZE_EXPAND_FILL
	gap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(gap)
	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", Pal.box(Color(Pal.PANEL, 0.94), Pal.LINE, 4, 14))
	col.add_child(panel)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 10)
	panel.add_child(box)
	line_label = Pal.wrapped("", 15)
	box.add_child(line_label)
	ladder_label = Pal.wrapped(" › ".join(T.TIER), 14, Pal.ACCENT)
	box.add_child(ladder_label)
	how_label = Pal.wrapped(T.INTRO_HOW, 14, Pal.DIM)
	box.add_child(how_label)
	next_btn = Pal.button("", true)
	next_btn.pressed.connect(_next)
	box.add_child(next_btn)
	_show()


func _show() -> void:
	var last := card == ART.size() - 1
	var values: Array = [[T.money(Career.START_MONEY)], [], [Career.STAGES.size()]]
	line_label.text = T.INTRO[card] % values[card] if not values[card].is_empty() else T.INTRO[card]
	ladder_label.visible = last
	how_label.visible = last
	next_btn.text = T.INTRO_GO if last else T.STORY_NEXT
	for i in arts.size():
		create_tween().tween_property(arts[i], "modulate:a", 1.0 if i == card else 0.0, 0.3)


func _next() -> void:
	if card < ART.size() - 1:
		card += 1
		_show()
		return
	Game.intro_seen = true
	Game.save()
	get_tree().change_scene_to_file("res://scenes/city.tscn")
