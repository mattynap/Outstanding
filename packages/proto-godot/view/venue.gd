class_name Venue
extends RefCounted
## Il luogo della partita. Colori e luce vengono dall'illustrazione del titolo: tramonto arancio,
## cielo verde petrolio, cemento caldo. Per ora esiste solo il campetto di quartiere (prima fascia).

const SKY_TOP := 0x1d5550
const SKY_MID := 0xe8853a
const SKY_LOW := 0xf9c25a
const SUN := 0xffe9a8
const VOLCANO := 0x7a5a78
const VOLCANO_RIM := 0xc07a6a
const HOUSES := [0xd9895a, 0xc76f4c, 0xe3a56f, 0xb65a4a, 0xcf8f7a, 0x9c5d5a]
const WINDOW := 0x4a2e44
const WINDOW_LIT := 0xffd98a
const SHUTTER := 0x2f6a5e
const LAUNDRY := [0xf3ead8, 0xd94f4f, 0x4a74cc, 0xf0c04a]
const WALL := 0xa9907c
const WALL_CAP := 0xd3bd9f
const WALL_DARK := 0x7c6a66
const FENCE := 0x5a4038
const SLAB_A := 0xd39c72
const SLAB_B := 0xce9669
const JOINT := 0x9a6a4c
const OUTSIDE := 0x8f6450
const WEED := 0x4f8a4a
const PAINT := 0xf6e6c8
const SHADOW := Color(0.2, 0.09, 0.22, 0.36)
## Tinta delle figure sotto il sole basso.
const FIGURE_TINT := Color(1.0, 0.93, 0.84)
const POST := 0xe9d9bd
const RUST := 0xa85a36
## Il muretto dietro la porta: distanza dalla linea di fondo, altezza, rete sopra (metri).
const WALL_AT := 2.4
const WALL_H := 1.3
const FENCE_H := 1.6
## Direzione delle ombre sullo schermo (il sole è dietro la porta, a sinistra) e lunghezza in altezze.
const SHADOW_DIR := Vector2(0.42, 1.0)
const SHADOW_LEN := 1.25


static func kind(tier: int) -> String:
	return "street" if tier == 0 else "grass"


static func _quad(ci: CanvasItem, a: Vector2, b: Vector2, top: Color, bottom: Color) -> void:
	ci.draw_polygon(
		PackedVector2Array([a, Vector2(b.x, a.y), b, Vector2(a.x, b.y)]),
		PackedColorArray([top, top, bottom, bottom])
	)


## Cielo, vulcano e case oltre il muretto. `base` è l'altezza sullo schermo della cima del muretto.
static func draw_skyline(ci: CanvasItem, x0: float, x1: float, base: float, px: float) -> void:
	var top := base - 60.0 * px
	var mid := base - 9.0 * px
	_quad(ci, Vector2(x0, top), Vector2(x1, mid), Pal.rgb(SKY_TOP), Pal.rgb(SKY_TOP))
	_quad(ci, Vector2(x0, mid), Vector2(x1, base - 3.5 * px), Pal.rgb(SKY_TOP), Pal.rgb(SKY_MID))
	_quad(ci, Vector2(x0, base - 3.5 * px), Vector2(x1, base), Pal.rgb(SKY_MID), Pal.rgb(SKY_LOW))
	var sun := Vector2(-6.5 * px, base - 1.6 * px)
	for ring: Array in [[4.2, 0.1], [3.0, 0.16], [1.9, 0.9]]:
		ci.draw_circle(sun, ring[0] * px, Pal.rgb(SUN, ring[1]))
	# Il vulcano a due cime, lontano.
	var v := Vector2(5.5 * px, base)
	var hump := PackedVector2Array([
		v + Vector2(-11, 0) * px, v + Vector2(-5.5, -2.6) * px, v + Vector2(-3.2, -4.3) * px,
		v + Vector2(-2.2, -4.0) * px, v + Vector2(-0.8, -3.3) * px, v + Vector2(0.6, -4.9) * px,
		v + Vector2(1.9, -4.7) * px, v + Vector2(5.0, -2.2) * px, v + Vector2(11, 0) * px,
	])
	ci.draw_colored_polygon(hump, Pal.rgb(VOLCANO))
	ci.draw_polyline(hump, Pal.rgb(VOLCANO_RIM, 0.8), 2.0)
	var rng := RandomNumberGenerator.new()
	rng.seed = 30
	var one := maxf(1.0, roundf(px / 12.0))
	var x := x0
	var tops := []
	while x < x1:
		var w := roundf(rng.randf_range(2.6, 5.0) * px)
		var h := roundf(rng.randf_range(1.6, 4.2) * px)
		var color: int = HOUSES[rng.randi() % HOUSES.size()]
		# Case lontane dal sole più scure: il sole sta a sinistra.
		var lit := clampf(1.0 - absf(x + w / 2.0 - sun.x) / (30.0 * px), 0.72, 1.0)
		ci.draw_rect(Rect2(x - one, base - h - one, w + 2 * one, h + one), Pal.INK)
		ci.draw_rect(Rect2(x, base - h, w, h), Pal.shade(color, lit))
		ci.draw_rect(Rect2(x, base - h, w, 2 * one), Pal.shade(color, lit * 1.18))
		ci.draw_rect(Rect2(x + w - 3 * one, base - h, 3 * one, h), Pal.shade(color, lit * 0.8))
		var cols := maxi(2, int(w / (1.1 * px)))
		var rows := int(h / (1.0 * px))
		for r in rows:
			for c in cols:
				var wx := x + (c + 0.5) * w / cols - 0.2 * px
				var wy := base - h + 0.35 * px + r * 1.0 * px
				var lit_window := rng.randf() < 0.22
				ci.draw_rect(
					Rect2(roundf(wx), roundf(wy), roundf(0.4 * px), roundf(0.55 * px)),
					Pal.rgb(WINDOW_LIT if lit_window else (SHUTTER if rng.randf() < 0.3 else WINDOW))
				)
		tops.append(Vector2(x + w / 2.0, base - h))
		x += w + roundf(rng.randf_range(-0.2, 0.9) * px)
	# Panni stesi fra due case, ogni tanto.
	var i := 1
	while i + 1 < tops.size():
		var a: Vector2 = tops[i] + Vector2(0, 0.7 * px)
		var b: Vector2 = tops[i + 1] + Vector2(0, 0.7 * px)
		ci.draw_line(a, b, Pal.rgb(0x2a1e2a, 0.8), one)
		for k in 4:
			var p := a.lerp(b, (k + 1) / 5.0)
			ci.draw_rect(
				Rect2(roundf(p.x), roundf(p.y), roundf(0.32 * px), roundf(0.45 * px)),
				Pal.rgb(LAUNDRY[(i + k) % LAUNDRY.size()])
			)
		i += 4


## Cemento a lastre, crepe, erbacce ai bordi e luce radente. `fs` porta i metri in pixel.
static func draw_street_ground(ci: CanvasItem, fs: Callable, px: float, hw: float, line: float) -> void:
	var a: Vector2 = fs.call(Vector2(-hw - 40, line + WALL_AT))
	var b: Vector2 = fs.call(Vector2(hw + 40, -60))
	ci.draw_rect(Rect2(a, b - a), Pal.rgb(OUTSIDE))
	var step := 2.5
	var y := -10.0
	var row := 0
	while y < line:
		var xx := -hw
		var col := 0
		while xx < hw:
			var p: Vector2 = fs.call(Vector2(xx, minf(y + step, line)))
			var q: Vector2 = fs.call(Vector2(minf(xx + step, hw), y))
			ci.draw_rect(Rect2(p, q - p), Pal.rgb(SLAB_A if (row + col) % 2 else SLAB_B))
			xx += step
			col += 1
		y += step
		row += 1
	var joints := PackedVector2Array()
	y = -10.0
	while y <= line:
		joints.append_array([fs.call(Vector2(-hw, y)), fs.call(Vector2(hw, y))])
		y += step
	var jx := -hw
	while jx <= hw:
		joints.append_array([fs.call(Vector2(jx, -10)), fs.call(Vector2(jx, line))])
		jx += step
	ci.draw_multiline(joints, Pal.rgb(JOINT, 0.55), 1.0)
	var rng := RandomNumberGenerator.new()
	rng.seed = 11
	var cracks := PackedVector2Array()
	for n in 26:
		var p := Vector2(rng.randf_range(-hw, hw), rng.randf_range(-8, line))
		for k in rng.randi_range(2, 5):
			var q := p + Vector2(rng.randf_range(-0.9, 0.9), rng.randf_range(-0.7, 0.7))
			cracks.append_array([fs.call(p), fs.call(q)])
			p = q
	ci.draw_multiline(cracks, Pal.rgb(0x6f4a3a, 0.6), 1.0)
	for n in 40:
		var p: Vector2 = fs.call(Vector2(rng.randf_range(-hw, hw), rng.randf_range(-8, line)))
		var s := Vector2(rng.randf_range(0.5, 2.2), rng.randf_range(0.3, 1.0)) * px
		ci.draw_rect(Rect2(p, s), Pal.rgb(0x6f4a3a if n % 3 else 0xf3d2a4, 0.07))
	# Erbacce dove il cemento finisce.
	for n in 90:
		var side := -1.0 if n % 2 else 1.0
		var p: Vector2 = fs.call(Vector2(side * (hw + rng.randf_range(0.1, 1.4)), rng.randf_range(-9, line)))
		var w := roundf(rng.randf_range(0.12, 0.3) * px)
		ci.draw_rect(Rect2(p.x, p.y - w, w, w * 1.6), Pal.rgb(WEED, 0.9))
	# Luce radente: calda vicino alla porta, in ombra verso chi guarda.
	var t: Vector2 = fs.call(Vector2(-hw - 40, line + WALL_AT))
	var m: Vector2 = fs.call(Vector2(hw + 40, line - 14))
	var e: Vector2 = fs.call(Vector2(hw + 40, -30))
	_quad(ci, t, m, Pal.rgb(0xffe2a6, 0.22), Pal.rgb(0xffe2a6, 0.0))
	_quad(ci, Vector2(t.x, m.y), e, Pal.rgb(0x3a1c40, 0.0), Pal.rgb(0x3a1c40, 0.34))
	# Ombra del muretto, che ha il sole alle spalle.
	var s0: Vector2 = fs.call(Vector2(-hw - 40, line + WALL_AT))
	var s1: Vector2 = fs.call(Vector2(hw + 40, line + 0.9))
	_quad(ci, s0, s1, Color(SHADOW, 0.42), Color(SHADOW, 0.0))


## Muretto con macchie; la sua cima sta a `top` sullo schermo.
static func draw_wall(ci: CanvasItem, x0: float, x1: float, top: float, bottom: float, px: float) -> void:
	ci.draw_rect(Rect2(x0, top, x1 - x0, bottom - top), Pal.rgb(WALL))
	_quad(ci, Vector2(x0, top), Vector2(x1, bottom), Pal.rgb(WALL_DARK, 0.0), Pal.rgb(WALL_DARK, 0.7))
	var rng := RandomNumberGenerator.new()
	rng.seed = 5
	for n in 60:
		var p := Vector2(rng.randf_range(x0, x1), rng.randf_range(top, bottom))
		var s := Vector2(rng.randf_range(0.3, 1.6), rng.randf_range(0.15, 0.5)) * px
		ci.draw_rect(Rect2(p, s), Pal.rgb(SHUTTER if n % 4 == 0 else WALL_DARK, 0.22))
	var cap := maxf(3.0, roundf(px * 0.16))
	ci.draw_rect(Rect2(x0, top - 1, x1 - x0, cap + 2), Pal.INK)
	ci.draw_rect(Rect2(x0, top, x1 - x0, cap), Pal.rgb(WALL_CAP))


## Rete metallica sopra il muretto: maglie a rombi e pali arrugginiti.
static func draw_fence(ci: CanvasItem, x0: float, x1: float, top: float, bottom: float, px: float) -> void:
	var mesh := PackedVector2Array()
	var h := bottom - top
	var step := maxf(6.0, px * 0.36)
	var x := x0 - h
	while x < x1:
		mesh.append_array([Vector2(x, bottom), Vector2(x + h, top), Vector2(x + h, bottom), Vector2(x, top)])
		x += step
	ci.draw_multiline(mesh, Pal.rgb(0x2a1e2a, 0.2), 1.0)
	var w := maxf(2.0, roundf(px * 0.11))
	x = x0
	while x < x1:
		ci.draw_rect(Rect2(roundf(x) - 1, top - 1, w + 2, h + 1), Pal.INK)
		ci.draw_rect(Rect2(roundf(x), top, w, h), Pal.rgb(FENCE))
		x += 2.0 * px
	ci.draw_rect(Rect2(x0, top - 1, x1 - x0, w + 2), Pal.INK)
	ci.draw_rect(Rect2(x0, top, x1 - x0, w), Pal.rgb(FENCE))


## Uno del quartiere affacciato al muretto: si vede dal petto in su.
static func draw_neighbour(ci: CanvasItem, at: Vector2, u: float, shirt: int, skin: int, hair: int, up: bool) -> void:
	var p := at.round()
	ci.draw_rect(Rect2(p.x - 5 * u, p.y - 10 * u, 10 * u, 10 * u), Pal.INK)
	ci.draw_rect(Rect2(p.x - 4 * u, p.y - 17 * u, 8 * u, 8 * u), Pal.INK)
	ci.draw_rect(Rect2(p.x - 4 * u, p.y - 9 * u, 8 * u, 9 * u), Pal.rgb(shirt))
	ci.draw_rect(Rect2(p.x + 1 * u, p.y - 9 * u, 3 * u, 9 * u), Pal.shade(shirt, 0.78))
	ci.draw_rect(Rect2(p.x - 3 * u, p.y - 15 * u, 6 * u, 6 * u), Pal.rgb(skin))
	ci.draw_rect(Rect2(p.x - 3 * u, p.y - 16 * u, 6 * u, 3 * u), Pal.rgb(hair))
	var arm_y := p.y - (17 * u if up else 3 * u)
	var arm_h := 7 * u if up else 3 * u
	for side: float in [-1.0, 1.0]:
		ci.draw_rect(Rect2(p.x + side * 6 * u - u, arm_y, 2 * u, arm_h), Pal.rgb(skin))
