extends Node2D
## Schermata iniziale: illustrazione a tutto schermo, titolo e ingresso in città.


func _ready() -> void:
	Sfx.crowd(-1.0)
	Sfx.music("title")
	var safe := Game.safe_margins()
	var ui := Game.ui_root(self)
	ui.add_child(Pal.art("title"))

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_top", int(28 + safe.top))
	margin.add_theme_constant_override("margin_bottom", int(20 + safe.bottom))
	margin.add_theme_constant_override("margin_left", 16)
	margin.add_theme_constant_override("margin_right", 16)
	ui.add_child(margin)
	var col := VBoxContainer.new()
	margin.add_child(col)
	col.add_child(Pal.outlined(T.TITLE_NAME, 44, Pal.ACCENT))
	col.add_child(Pal.outlined(T.TITLE_SUB, 16))
	var gap := Control.new()
	gap.size_flags_vertical = Control.SIZE_EXPAND_FILL
	gap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(gap)
	var play := Pal.button(T.TITLE_CONTINUE if Game.matches > 0 else T.TITLE_PLAY, true)
	play.pressed.connect(func() -> void: get_tree().change_scene_to_file(
		"res://scenes/city.tscn" if Game.intro_seen else "res://scenes/intro.tscn"
	))
	col.add_child(play)
	var audio := Pal.button(T.AUDIO_OFF if Sfx.muted else T.AUDIO_ON)
	audio.pressed.connect(func() -> void:
		Sfx.set_muted(not Sfx.muted)
		audio.text = T.AUDIO_OFF if Sfx.muted else T.AUDIO_ON)
	col.add_child(audio)
