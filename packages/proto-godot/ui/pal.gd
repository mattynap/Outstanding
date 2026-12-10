class_name Pal
extends RefCounted
## Colori e piccoli aiuti di disegno comuni alle scene.

const INK := Color("14151a")
const PANEL := Color("17332f")
const RAISED := Color("214a44")
const LINE := Color("0c1716")
const TEXT := Color("f6f2ea")
const DIM := Color("bcd2c8")
const ACCENT := Color("ffd23f")
const GOOD := Color("8fe0a0")
const DANGER := Color("e5484d")
const WHITE := Color.WHITE
const BACKDROP := Color("0b0f14")


static func rgb(v: int, a := 1.0) -> Color:
	return Color(((v >> 16) & 255) / 255.0, ((v >> 8) & 255) / 255.0, (v & 255) / 255.0, a)


static func shade(v: int, k: float) -> Color:
	var c := rgb(v)
	return Color(c.r * k, c.g * k, c.b * k)


static func ellipse(center: Vector2, w: float, h: float, steps := 24) -> PackedVector2Array:
	var pts := PackedVector2Array()
	for i in steps:
		var a := TAU * i / steps
		pts.append(center + Vector2(cos(a) * w / 2.0, sin(a) * h / 2.0))
	return pts


## Ellisse piena; w e h sono le misure intere, come in Phaser.
static func fill_ellipse(ci: CanvasItem, center: Vector2, w: float, h: float, color: Color) -> void:
	if w < 0.5 or h < 0.5:
		return
	ci.draw_colored_polygon(ellipse(center, w, h), color)


static func stroke_ellipse(
	ci: CanvasItem, center: Vector2, w: float, h: float, color: Color, width: float
) -> void:
	var pts := ellipse(center, w, h)
	pts.append(pts[0])
	ci.draw_polyline(pts, color, width)


static func box(bg: Color, border := LINE, radius := 4, margin := 10) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	# Stile fumetto: contorno spesso, angoli morbidi, ombra netta sotto.
	s.set_border_width_all(3)
	s.set_corner_radius_all(maxi(radius, 10))
	s.shadow_color = Color(INK, 0.9 * bg.a)
	s.shadow_size = 1
	s.shadow_offset = Vector2(0, 3)
	s.set_content_margin_all(margin)
	return s


const FONT_SCALE := 1.0
## Sopra questa misura il testo è un titolo e usa il font da fumetto.
const TITLE_FROM := 18


static func label(text: String, size := 16, color := TEXT) -> Label:
	var l := Label.new()
	l.text = text
	# Il font pixel è stretto: a parità di numero si legge più piccolo di un font normale.
	l.add_theme_font_size_override("font_size", roundi(size * FONT_SCALE * (1.25 if size >= TITLE_FROM else 1.0)))
	if size >= TITLE_FROM:
		l.add_theme_font_override("font", load("res://assets/fonts/Bangers-Regular.ttf"))
	l.add_theme_color_override("font_color", color)
	return l


static func wrapped(text: String, size := 16, color := TEXT) -> Label:
	var l := label(text, size, color)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l


## Titolo leggibile sopra un'illustrazione: centrato, con contorno scuro.
static func outlined(text: String, size := 16, color := TEXT) -> Label:
	var l := wrapped(text, size, color)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	l.add_theme_constant_override("outline_size", maxi(4, size / 5))
	return l


## Illustrazione a tutto schermo da assets/story. Non è pixel art: va filtrata.
static func art(name: String) -> TextureRect:
	var r := TextureRect.new()
	r.texture = load("res://assets/story/%s.jpg" % name)
	r.set_anchors_preset(Control.PRESET_FULL_RECT)
	r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	r.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return r


static func button(text: String, primary := false) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, 48)
	b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(func() -> void: Sfx.play("tap"))
	if primary:
		for state in ["normal", "hover", "pressed"]:
			b.add_theme_stylebox_override(state, box(ACCENT, INK, 4, 12))
		b.add_theme_stylebox_override("disabled", box(RAISED, LINE, 4, 12))
		b.add_theme_color_override("font_disabled_color", DIM)
		for c in ["font_color", "font_hover_color", "font_pressed_color"]:
			b.add_theme_color_override(c, INK)
	return b


## Riga di un'abilità: nome, barra e valore; la crescita appena avuta è in evidenza.
static func skill_row(name: String, value: int, gain: int, cap: int) -> HBoxContainer:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	var n := label(name, 13, TEXT)
	n.custom_minimum_size = Vector2(92, 0)
	row.add_child(n)
	var bar := ProgressBar.new()
	bar.show_percentage = false
	bar.max_value = cap
	bar.value = value
	bar.custom_minimum_size = Vector2(0, 10)
	bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	bar.add_theme_stylebox_override("background", box(RAISED, LINE, 2, 0))
	bar.add_theme_stylebox_override("fill", box(ACCENT if gain > 0 else GOOD, INK, 2, 0))
	row.add_child(bar)
	var v := label(("%d  +%d" % [value, gain]) if gain > 0 else str(value), 13, ACCENT if gain > 0 else TEXT)
	v.custom_minimum_size = Vector2(52, 0)
	v.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	row.add_child(v)
	return row
