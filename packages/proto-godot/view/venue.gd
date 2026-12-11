class_name Venue
extends RefCounted
## Il luogo della partita. Colori e luce vengono dall'illustrazione del titolo: tramonto arancio,
## cielo verde petrolio, cemento caldo. Prima fascia: campetto di quartiere. Seconda: campo delle giovanili.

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
## Campo delle giovanili: erba secca nella luce arancio, terra battuta dove si gioca di più.
const TURF_A := 0x84a04a
const TURF_B := 0x789444
const TURF_OUT := 0x66743c
const EARTH := 0xb98c5c
const CLUB_WALL := 0xe6d5b6
const PINE := 0x1c4640
const PINE_LIT := 0x3a7a5a
const TRUNK := 0x3a2a30
const ROOF := 0xb65a4a
const PYLON := 0x4a4450
## Rete parapalloni dietro la porta: mezza larghezza e altezza sopra il muretto (metri).
const STOP_HALF := 8.0
const STOP_H := 4.2
## Il muretto dietro la porta: distanza dalla linea di fondo, altezza, rete sopra (metri).
const WALL_AT := 2.4
const WALL_H := 1.3
const FENCE_H := 1.6
## Direzione delle ombre sullo schermo (il sole è dietro la porta, a sinistra) e lunghezza in altezze.
const SHADOW_DIR := Vector2(0.42, 1.0)
const SHADOW_LEN := 1.25


static func kind(tier: int) -> String:
	return "street" if tier == 0 else ("youth" if tier == 1 else "grass")


## I luoghi già portati nella luce del tramonto: ombre lunghe, figure tinte, righe color gesso.
static func sunlit(venue: String) -> bool:
	return venue != "grass"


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
	_draw_low_sun(ci, fs, hw, line)


## Luce radente: calda vicino alla porta, in ombra verso chi guarda; più l'ombra del muretto.
static func _draw_low_sun(ci: CanvasItem, fs: Callable, hw: float, line: float) -> void:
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


## Cielo e case come al campetto, più quello che sta attorno a un campo di società: pini a
## ombrello, gli spogliatoi, due torri faro ancora spente.
static func draw_youth_backdrop(ci: CanvasItem, x0: float, x1: float, base: float, px: float) -> void:
	draw_skyline(ci, x0, x1, base, px)
	var one := maxf(1.0, roundf(px / 12.0))
	var rng := RandomNumberGenerator.new()
	rng.seed = 21
	var hut := Rect2(roundf(4.6 * px), roundf(base - 2.7 * px), roundf(7.6 * px), roundf(2.7 * px))
	var x := x0 + rng.randf_range(0.5, 3.0) * px
	while x < x1:
		var h := roundf(rng.randf_range(3.6, 5.6) * px)
		var w := roundf(rng.randf_range(3.0, 4.4) * px)
		# Niente pini davanti al sole né dietro gli spogliatoi.
		if absf(x + 6.5 * px) > 3.2 * px and (x < hut.position.x - 1.5 * px or x > hut.end.x + 1.5 * px):
			var tw := maxf(2.0, roundf(0.22 * px))
			ci.draw_rect(Rect2(roundf(x) - tw / 2 - one, base - h, tw + 2 * one, h), Pal.INK)
			ci.draw_rect(Rect2(roundf(x) - tw / 2, base - h, tw, h), Pal.rgb(TRUNK))
			var c := Vector2(roundf(x), base - h)
			Pal.fill_ellipse(ci, c, w + 2 * one, w * 0.42 + 2 * one, Pal.INK)
			Pal.fill_ellipse(ci, c, w, w * 0.42, Pal.rgb(PINE))
			Pal.fill_ellipse(ci, c + Vector2(-0.16 * w, -0.06 * w), w * 0.6, w * 0.2, Pal.rgb(PINE_LIT))
		x += rng.randf_range(3.4, 6.5) * px
	# Spogliatoi: muro chiaro con la fascia verde, tetto di tegole, una porta e finestre alte.
	ci.draw_rect(hut.grow(one), Pal.INK)
	ci.draw_rect(hut, Pal.rgb(CLUB_WALL))
	ci.draw_rect(Rect2(hut.position.x, hut.end.y - roundf(0.9 * px), hut.size.x, roundf(0.9 * px)), Pal.rgb(SHUTTER))
	ci.draw_rect(Rect2(hut.end.x - roundf(1.6 * px), hut.position.y, roundf(1.6 * px), hut.size.y), Pal.rgb(0x3a1c40, 0.22))
	var eave := roundf(0.55 * px)
	ci.draw_rect(Rect2(hut.position.x - 0.3 * px - one, hut.position.y - eave - one, hut.size.x + 0.6 * px + 2 * one, eave + 2 * one), Pal.INK)
	ci.draw_rect(Rect2(hut.position.x - 0.3 * px, hut.position.y - eave, hut.size.x + 0.6 * px, eave), Pal.rgb(ROOF))
	ci.draw_rect(Rect2(hut.position.x - 0.3 * px, hut.position.y - eave, hut.size.x + 0.6 * px, 2 * one), Pal.shade(ROOF, 1.25))
	var door := Rect2(hut.position.x + roundf(1.0 * px), hut.end.y - roundf(1.9 * px), roundf(1.0 * px), roundf(1.9 * px))
	ci.draw_rect(door.grow(one), Pal.INK)
	ci.draw_rect(door, Pal.rgb(WINDOW_LIT))
	for k in 4:
		var win := Rect2(hut.position.x + roundf((2.9 + k * 1.15) * px), hut.position.y + roundf(0.5 * px), roundf(0.7 * px), roundf(0.45 * px))
		ci.draw_rect(win.grow(one), Pal.INK)
		ci.draw_rect(win, Pal.rgb(WINDOW_LIT if k == 1 else WINDOW))
	# Torri faro: spente, il sole basta ancora.
	for tx: float in [-11.5, 14.5]:
		var pw := maxf(2.0, roundf(0.2 * px))
		var top := base - roundf(9.0 * px)
		var cx := roundf(tx * px)
		ci.draw_rect(Rect2(cx - pw / 2 - one, top, pw + 2 * one, base - top), Pal.INK)
		ci.draw_rect(Rect2(cx - pw / 2, top, pw, base - top), Pal.rgb(PYLON))
		var head := Rect2(cx - roundf(0.9 * px), top - roundf(0.9 * px), roundf(1.8 * px), roundf(0.9 * px))
		ci.draw_rect(head.grow(one), Pal.INK)
		ci.draw_rect(head, Pal.rgb(PYLON))
		for k in 6:
			var lamp := Rect2(head.position.x + roundf((0.15 + (k % 3) * 0.55) * px), head.position.y + roundf((0.1 + (k / 3) * 0.4) * px), roundf(0.4 * px), roundf(0.28 * px))
			ci.draw_rect(lamp, Pal.rgb(SUN, 0.85))


## Prato a fasce consumato dal sole, terra battuta davanti alla porta e sul dischetto.
static func draw_youth_ground(ci: CanvasItem, fs: Callable, px: float, hw: float, line: float) -> void:
	var a: Vector2 = fs.call(Vector2(-hw - 40, line + WALL_AT))
	var b: Vector2 = fs.call(Vector2(hw + 40, -60))
	ci.draw_rect(Rect2(a, b - a), Pal.rgb(TURF_OUT))
	var step := 2.5
	var y := -10.0
	var row := 0
	while y < line:
		var p: Vector2 = fs.call(Vector2(-hw, minf(y + step, line)))
		var q: Vector2 = fs.call(Vector2(hw, y))
		ci.draw_rect(Rect2(p, q - p), Pal.rgb(TURF_A if row % 2 else TURF_B))
		y += step
		row += 1
	var rng := RandomNumberGenerator.new()
	rng.seed = 17
	# Terra battuta: fitta davanti alla porta, un po' sul dischetto.
	for spot: Array in [[Vector2(0, line - 1.5), Vector2(4.0, 1.5), 70], [Vector2(0, line - 11), Vector2(1.6, 1.0), 12]]:
		for n in int(spot[2]):
			var c: Vector2 = spot[0] + Vector2(rng.randfn(0.0, 1.0) * spot[1].x * 0.5, rng.randfn(0.0, 1.0) * spot[1].y * 0.5)
			if absf(c.x) > hw - 0.5 or c.y > line - 0.1:
				continue
			var p: Vector2 = fs.call(c)
			var size := Vector2(roundf(rng.randf_range(0.5, 1.7) * px), roundf(rng.randf_range(0.25, 0.6) * px))
			ci.draw_rect(Rect2((p - size / 2.0).round(), size), Pal.rgb(EARTH, 0.45))
	# Ciuffi chiari e scuri: l'erba non è un tappeto.
	for n in 110:
		var p: Vector2 = fs.call(Vector2(rng.randf_range(-hw - 3, hw + 3), rng.randf_range(-9, line)))
		var w := maxf(2.0, roundf(rng.randf_range(0.1, 0.22) * px))
		ci.draw_rect(Rect2(p.round(), Vector2(w, w)), Pal.rgb(0x3f5a2e if n % 2 else 0xd8d27a, 0.35))
	_draw_low_sun(ci, fs, hw, line)


## Muretto della società: intonaco chiaro e fascia verde, come gli spogliatoi.
static func draw_club_wall(ci: CanvasItem, x0: float, x1: float, top: float, bottom: float, px: float) -> void:
	ci.draw_rect(Rect2(x0, top, x1 - x0, bottom - top), Pal.rgb(CLUB_WALL))
	var band := roundf((bottom - top) * 0.42)
	ci.draw_rect(Rect2(x0, bottom - band, x1 - x0, band), Pal.rgb(SHUTTER))
	_quad(ci, Vector2(x0, top), Vector2(x1, bottom), Pal.rgb(WALL_DARK, 0.25), Pal.rgb(0x3a1c40, 0.6))
	var rng := RandomNumberGenerator.new()
	rng.seed = 9
	for n in 40:
		var p := Vector2(rng.randf_range(x0, x1), rng.randf_range(top, bottom))
		var s := Vector2(rng.randf_range(0.3, 1.4), rng.randf_range(0.12, 0.4)) * px
		ci.draw_rect(Rect2(p, s), Pal.rgb(WALL_DARK, 0.16))
	var cap := maxf(3.0, roundf(px * 0.16))
	ci.draw_rect(Rect2(x0, top - 1, x1 - x0, cap + 2), Pal.INK)
	ci.draw_rect(Rect2(x0, top, x1 - x0, cap), Pal.rgb(WALL_CAP))


## Rete parapalloni fra due pali alti, dietro la porta; `bottom` è la cima del muretto.
static func draw_ball_stop(ci: CanvasItem, xl: float, xr: float, bottom: float, px: float) -> void:
	var top := bottom - STOP_H * px
	var mesh := PackedVector2Array()
	var step := maxf(5.0, px * 0.3)
	var x := xl
	while x <= xr:
		mesh.append_array([Vector2(x, top), Vector2(x, bottom)])
		x += step
	var y := top
	while y <= bottom:
		mesh.append_array([Vector2(xl, y), Vector2(xr, y)])
		y += step
	ci.draw_multiline(mesh, Pal.rgb(0x1c4640, 0.3), 1.0)
	var w := maxf(2.0, roundf(px * 0.14))
	for px_x: float in [xl, xr]:
		ci.draw_rect(Rect2(roundf(px_x) - w / 2 - 1, top - 1, w + 2, bottom - top + 1), Pal.INK)
		ci.draw_rect(Rect2(roundf(px_x) - w / 2, top, w, bottom - top), Pal.rgb(SHUTTER))
	ci.draw_line(Vector2(xl, top), Vector2(xr, top), Pal.INK, maxf(2.0, w * 0.6))
