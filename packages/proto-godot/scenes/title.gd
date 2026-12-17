extends Node2D
## Schermata iniziale: illustrazione a tutto schermo, titolo e ingresso in città.


## Inquadrature dell'apertura sull'illustrazione: punto (0..1), zoom e secondi per arrivarci.
const OPENING := [
	{"focus": Vector2(0.86, 0.53), "zoom": 2.6, "s": 0.0},
	{"focus": Vector2(0.78, 0.62), "zoom": 1.7, "s": 1.5},
	{"focus": Vector2(0.5, 0.5), "zoom": 1.0, "s": 1.5},
]

var art: TextureRect
var opening: Tween


func _ready() -> void:
	Sfx.crowd(-1.0)
	Sfx.music("title")
	var safe := Game.safe_margins()
	var ui := Game.ui_root(self)
	art = Pal.art("title")
	ui.add_child(art)

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_top", int(28 + safe.top))
	margin.add_theme_constant_override("margin_bottom", int(20 + safe.bottom))
	margin.add_theme_constant_override("margin_left", 16)
	margin.add_theme_constant_override("margin_right", 16)
	ui.add_child(margin)
	var col := VBoxContainer.new()
	margin.add_child(col)
	var name := Pal.outlined(T.TITLE_NAME, 44, Pal.ACCENT)
	var sub := Pal.outlined(T.TITLE_SUB, 16)
	col.add_child(name)
	col.add_child(sub)
	# Un salvataggio recuperato o perso si dice subito, prima che chi gioca se ne accorga da solo.
	if Game.save_notice() != "":
		var notice := Pal.wrapped(Game.save_notice(), 14, Color.WHITE)
		notice.name = "SaveNotice"
		notice.add_theme_stylebox_override("normal", Pal.box(Color(Pal.PANEL, 0.94), Pal.DANGER, 4, 10))
		col.add_child(notice)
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
	# Voce discreta della build di prova: il prologo sperimentale, fuori dalla carriera.
	var prova := Button.new()
	prova.text = T.PROLOGO_VOCE
	prova.flat = true
	prova.focus_mode = Control.FOCUS_NONE
	prova.custom_minimum_size = Vector2(0, 44)
	prova.add_theme_font_size_override("font_size", 13)
	for c in ["font_color", "font_hover_color", "font_pressed_color"]:
		prova.add_theme_color_override(c, Pal.DIM)
	prova.pressed.connect(func() -> void: get_tree().change_scene_to_file("res://scenes/prologo.tscn"))
	col.add_child(prova)
	_open([name, sub, play, audio, prova])


## Apertura: la macchina parte dal sole dietro il vulcano, scende sul ragazzo e si allarga sul
## campetto; poi entrano titolo e pulsanti. Un tocco la salta.
func _open(parts: Array) -> void:
	for c: Control in parts:
		c.modulate.a = 0.0
		# Invisibili non devono essere premibili: il tocco che salta l'apertura non avvia la partita.
		if c is Button:
			c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	await get_tree().process_frame
	if not is_inside_tree():
		return
	ArtCam.cut(art, OPENING[0].focus, OPENING[0].zoom)
	opening = create_tween()
	for i in range(1, OPENING.size()):
		var o: Dictionary = OPENING[i]
		var f := ArtCam.frame(art, o.focus, o.zoom)
		opening.tween_property(art, "position", f.position, o.s).set_trans(Tween.TRANS_SINE)
		opening.parallel().tween_property(art, "scale", f.scale, o.s).set_trans(Tween.TRANS_SINE)
	# Il titolo salta fuori, il resto segue in dissolvenza.
	var name: Control = parts[0]
	name.pivot_offset = name.size / 2.0
	name.scale = Vector2(0.4, 0.4)
	opening.tween_property(name, "modulate:a", 1.0, 0.12)
	opening.parallel().tween_property(name, "scale", Vector2.ONE, 0.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	for i in range(1, parts.size()):
		opening.tween_property(parts[i], "modulate:a", 1.0, 0.22)
	opening.tween_callback(func() -> void:
		opening = null
		for c: Control in parts:
			if c is Button:
				c.mouse_filter = Control.MOUSE_FILTER_STOP)


func _input(e: InputEvent) -> void:
	# Chi ha già visto l'apertura non aspetta: il primo tocco la porta alla fine.
	if opening and e is InputEventScreenTouch and e.pressed:
		opening.custom_step(60.0)
		get_viewport().set_input_as_handled()
