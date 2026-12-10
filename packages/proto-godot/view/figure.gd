class_name Figure
extends Node2D
## Calciatore a fumetto disegnato dal codice: contorno a china, tinte piatte, un'ombra netta.
## Legge lo stesso stato dell'animazione delle figure pixel (Animator) e lo traduce in uno
## scheletro, così il disegno resta nitido a ogni risoluzione del telefono.

const KITS := {
	# Il protagonista veste come nelle illustrazioni della trama: maglia rossa, capelli scuri.
	"player": {
		"shirt": 0xd8362f, "shade": 0xa3211f, "shorts": 0x2a2335, "sock": 0xf2efe6,
		"skin": 0xd9a070, "hair": 0x2a1a14, "boot": 0x1a1423, "hand": -1, "curls": true,
	},
	"mate": {
		"shirt": 0xd8362f, "shade": 0xa3211f, "shorts": 0x2a2335, "sock": 0xf2efe6,
		"skin": 0xf0c9a0, "hair": 0x9a6a30, "boot": 0x1a1423, "hand": -1, "curls": false,
	},
	"keeper": {
		"shirt": 0xf2c230, "shade": 0xc08e12, "shorts": 0x2c2c38, "sock": 0x2c2c38,
		"skin": 0xc98a62, "hair": 0x15100e, "boot": 0x1a1423, "hand": 0xf6f2ea, "curls": false,
	},
	"def": {
		"shirt": 0x2f4a9a, "shade": 0x1f3270, "shorts": 0xe8e8e6, "sock": 0x2f4a9a,
		"skin": 0xc98a62, "hair": 0x15100e, "boot": 0x1a1423, "hand": -1, "curls": false,
	},
	# Passanti in città: abiti di tutti i giorni, la chiave «leg» veste la gamba di pantaloni lunghi.
	"walk0": {
		"shirt": 0x3f8f6a, "shade": 0x2c6b4e, "shorts": 0x3b4a6b, "leg": 0x3b4a6b, "sock": 0x3b4a6b,
		"skin": 0xf0c9a0, "hair": 0x9a6a30, "boot": 0x1a1423, "hand": -1, "curls": false,
	},
	"walk1": {
		"shirt": 0xe8b84a, "shade": 0xb98a2a, "shorts": 0x6a4a3a, "leg": 0x6a4a3a, "sock": 0x6a4a3a,
		"skin": 0xa9744a, "hair": 0x15100e, "boot": 0x1a1423, "hand": -1, "curls": true,
	},
	"walk2": {
		"shirt": 0x8a6ad0, "shade": 0x6348a0, "shorts": 0xe8e4d8, "sock": 0xf2efe6,
		"skin": 0xd9a070, "hair": 0x5a3428, "boot": 0x7a2a2a, "hand": -1, "curls": false,
	},
}

## Di profilo il busto mostra lo spessore del petto: il raggio del contorno cresce fino a questo fattore.
const SIDE_CHEST := 1.7
## Quanto la profondità del terreno si schiaccia sullo schermo, vista dall'alto e di fronte.
const DEPTH := 0.5
## Misure dello scheletro, in frazioni dell'altezza della figura.
const HIP := 0.48
const TORSO := 0.3
const NECK := 0.125
const HEAD_R := 0.1
const HIP_HALF := 0.065
const SHOULDER_HALF := 0.125
const THIGH := 0.23
const SHIN := 0.23
const ANKLE := 0.04
const UPPER_ARM := 0.14
const FOREARM := 0.13
const LIMB_W := {"leg": 0.085, "arm": 0.062, "torso": 0.055, "boot": 0.06}
const INK_W := 0.034
const RUN := {
	"jog": {"stride": 0.17, "lift": 0.07, "lean": 0.12, "arm": 0.7},
	"run": {"stride": 0.26, "lift": 0.13, "lean": 0.22, "arm": 1.0},
}
const LEAN_STEP := 0.09
## Piede che calcia per fotogramma del gesto: avanti e su. Il contatto è al quarto.
const KICK_FOOT := [
	Vector2(-0.1, 0.05), Vector2(-0.2, 0.12), Vector2(-0.27, 0.18),
	Vector2(0.14, 0.03), Vector2(0.28, 0.14), Vector2(0.3, 0.26),
]
const KICK_LEAN := [0.1, 0.14, 0.18, 0.04, -0.12, -0.18]

## Dischi, tratti e triangoli sono tutti primitive con la stessa trama: il motore le disegna in
## un solo lotto. I poligoni e i cerchi di Godot costano invece una chiamata ciascuno.
const DISC_PX := 64
static var _disc_tex: Texture2D
const _MID := Vector2(0.5, 0.5)


## Disco bianco dal bordo sfumato: fa da cerchio e, preso al centro, da tinta piena.
static func disc_texture() -> Texture2D:
	if _disc_tex == null:
		var img := Image.create(DISC_PX, DISC_PX, false, Image.FORMAT_RGBA8)
		var c := Vector2(DISC_PX, DISC_PX) / 2.0
		for y in DISC_PX:
			for x in DISC_PX:
				var d := (Vector2(x + 0.5, y + 0.5) - c).length()
				img.set_pixel(x, y, Color(1, 1, 1, clampf(DISC_PX / 2.0 - 1.0 - d, 0.0, 1.0)))
		_disc_tex = ImageTexture.create_from_image(img)
	return _disc_tex


static func disc(ci: CanvasItem, c: Vector2, r: float, color: Color) -> void:
	# Il bordo sfumato della trama sta un pixel dentro: il quadrato lo compensa.
	var h := r * DISC_PX / (DISC_PX - 2.0)
	ci.draw_primitive(
		PackedVector2Array([c + Vector2(-h, -h), c + Vector2(h, -h), c + Vector2(h, h), c + Vector2(-h, h)]),
		PackedColorArray([color]),
		PackedVector2Array([Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]),
		disc_texture()
	)


static func seg(ci: CanvasItem, a: Vector2, b: Vector2, color: Color, w: float) -> void:
	var d := b - a
	if d.length_squared() < 1e-8:
		return
	var n := Vector2(-d.y, d.x).normalized() * w / 2.0
	ci.draw_primitive(
		PackedVector2Array([a + n, b + n, b - n, a - n]), PackedColorArray([color]),
		PackedVector2Array([_MID, _MID, _MID, _MID]), disc_texture()
	)


static func tri(ci: CanvasItem, a: Vector2, b: Vector2, c: Vector2, color: Color) -> void:
	ci.draw_primitive(
		PackedVector2Array([a, b, c]), PackedColorArray([color]),
		PackedVector2Array([_MID, _MID, _MID]), disc_texture()
	)


static func quad(ci: CanvasItem, r: Rect2, color: Color) -> void:
	ci.draw_primitive(
		PackedVector2Array([r.position, Vector2(r.end.x, r.position.y), r.end, Vector2(r.position.x, r.end.y)]),
		PackedColorArray([color]), PackedVector2Array([_MID, _MID, _MID, _MID]), disc_texture()
	)


func _init() -> void:
	# La trama del disco va filtrata, al contrario delle figure pixel.
	texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR

var kit: Dictionary = KITS.player
## Altezza della figura in punti dello schermo.
var height := 37.0
var anim := {}

var _f := Vector2.UP
var _r := Vector2.RIGHT
var _ink := 1.0
var _drawn := 0


func show_anim(a: Dictionary, h: float) -> void:
	# Da fermi e durante i pannelli la posa non cambia: niente ridisegno.
	var f: Dictionary = a.frame
	var key := [f, a.phase if f.pose == "run" else 0.0, h].hash()
	anim = a
	height = h
	if key != _drawn:
		_drawn = key
		queue_redraw()


## Da scheletro (avanti, a destra, in alto) a punti dello schermo attorno ai piedi.
func _at(fwd: float, right: float, up: float) -> Vector2:
	var g := _f * fwd + _r * right
	return Vector2(g.x, -g.y * DEPTH - up) * height


func _far(fwd: float, right: float) -> float:
	return (_f * fwd + _r * right).y


## Posa dallo stato dell'animazione: inclinazione, bacino, piedi e braccia.
func _pose() -> Dictionary:
	var f: Dictionary = anim.frame
	var p := {"lean": 0.0, "hip": 0.0, "feet": [Vector2.ZERO, Vector2.ZERO], "arms": [0.1, 0.1], "out": 0.0, "bend": 0.35}
	match f.pose:
		"idle":
			p.hip = 0.006 * [0, 1, 2, 1][f.index]
		"run":
			var g: Dictionary = RUN[f.gait]
			var a: float = TAU * anim.phase
			var s := sin(a)
			var c := cos(a)
			p.lean = g.lean + LEAN_STEP * f.lean
			p.hip = 0.02 * absf(c) - 0.01
			# Il piede si alza mentre viene avanti e resta a terra quando spinge.
			p.feet = [
				Vector2(g.stride * s, g.lift * maxf(0.0, c) + 0.05 * maxf(0.0, -s)),
				Vector2(-g.stride * s, g.lift * maxf(0.0, -c) + 0.05 * maxf(0.0, s)),
			]
			p.arms = [-g.arm * s, g.arm * s]
			p.bend = 0.9
		"brake":
			var k: float = [1.0, 0.7, 0.4][f.level]
			p.lean = -0.25 * k
			p.hip = -0.05 * k
			p.feet = [Vector2(0.2 * k, 0.0), Vector2(0.04, 0.0)]
			p.arms = [0.5 * k, 0.7 * k]
			p.out = 0.05 * k
			p.bend = 0.6
		"kick":
			var i: int = clampi(f.index, 0, KICK_FOOT.size() - 1)
			var back := i < Animator.KICK_CONTACT
			p.lean = KICK_LEAN[i]
			p.feet = [Vector2(0.06, 0.0), KICK_FOOT[i]]
			p.arms = [0.9, -0.8] if back else [-0.7, 0.5]
			p.out = 0.07
			p.bend = 0.5
	return p


func _draw() -> void:
	if anim.is_empty():
		return
	var th: float = anim.frame.dir * PI / 4.0
	_f = Vector2(sin(th), cos(th))
	_r = Vector2(cos(th), -sin(th))
	_ink = maxf(1.0, height * INK_W)
	var p := _pose()
	var hip_up: float = HIP + p.hip
	var chest := Vector2(sin(p.lean), cos(p.lean))
	var sh_f: float = chest.x * TORSO
	var sh_up: float = hip_up + chest.y * TORSO

	# Gambe: prima la più lontana. I pantaloncini coprono l'attacco.
	var legs := []
	for side: int in 2:
		var lat := (side * 2 - 1) * HIP_HALF
		var hip_j := Vector2(0.0, hip_up - 0.02)
		var ankle := Vector2(p.feet[side].x, ANKLE + p.feet[side].y)
		var d := ankle - hip_j
		var reach := minf(d.length(), THIGH + SHIN - 0.005)
		var dir := d.normalized()
		ankle = hip_j + dir * reach
		var knee := hip_j + dir * (reach / 2.0) + Vector2(-dir.y, dir.x) * sqrt(maxf(0.0, THIGH * THIGH - reach * reach / 4.0))
		legs.append({"lat": lat, "hip": hip_j, "knee": knee, "ankle": ankle, "far": _far(ankle.x, lat)})
	legs.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.far > b.far)
	for l: Dictionary in legs:
		_leg(l)

	var arms := []
	for side: int in 2:
		var sgn := side * 2 - 1
		var b: float = p.arms[side]
		var j := Vector2(sh_f, sh_up - 0.02)
		var elbow := j + Vector2(sin(b), -cos(b)) * UPPER_ARM
		var hand := elbow + Vector2(sin(b + p.bend), -cos(b + p.bend)) * FOREARM
		var lat: float = sgn * (SHOULDER_HALF + p.out)
		arms.append({
			"pts": [_at(j.x, sgn * SHOULDER_HALF, j.y), _at(elbow.x, lat + sgn * 0.01, elbow.y), _at(hand.x, lat, hand.y)],
			"far": _far(hand.x * 0.5 + j.x * 0.5, lat),
		})
	var torso_far := _far(sh_f * 0.5, 0.0)
	for a: Dictionary in arms:
		if a.far > torso_far:
			_arm(a.pts)

	# Pantaloncini e maglia.
	var w: float = LIMB_W.torso * height * lerpf(1.0, SIDE_CHEST, absf(sin(th)))
	_blob([
		_at(0.0, -HIP_HALF, hip_up + 0.03), _at(0.0, HIP_HALF, hip_up + 0.03),
		_at(0.0, HIP_HALF, hip_up - 0.07), _at(0.0, -HIP_HALF, hip_up - 0.07),
	], w, Pal.rgb(kit.shorts))
	var waist_f: float = chest.x * 0.07
	var waist_up: float = hip_up + chest.y * 0.07
	var shirt := [
		_at(sh_f, -SHOULDER_HALF, sh_up), _at(sh_f, SHOULDER_HALF, sh_up),
		_at(waist_f, HIP_HALF + 0.012, waist_up), _at(waist_f, -HIP_HALF - 0.012, waist_up),
	]
	_blob(shirt, w, Pal.rgb(kit.shirt))
	# Ombra netta sul fianco destro dello schermo, come nelle illustrazioni.
	var t := 0.85 if shirt[1].x >= shirt[0].x else 0.15
	seg(self, shirt[0].lerp(shirt[1], t), shirt[3].lerp(shirt[2], t), Pal.rgb(kit.shade), w * 0.9)

	for a: Dictionary in arms:
		if a.far <= torso_far:
			_arm(a.pts)
	_head(_at(sh_f + chest.x * NECK, 0.0, sh_up + chest.y * NECK), th)


func _leg(l: Dictionary) -> void:
	var w: float = LIMB_W.leg * height
	var hip := _at(l.hip.x, l.lat, l.hip.y)
	var knee := _at(l.knee.x, l.lat, l.knee.y)
	var ankle := _at(l.ankle.x, l.lat, l.ankle.y)
	var toe := _at(l.ankle.x + 0.06, l.lat, l.ankle.y - 0.02)
	var skin := Pal.rgb(kit.get("leg", kit.skin))
	var sock := Pal.rgb(kit.sock)
	_limb([hip, hip.lerp(knee, 0.55), knee, knee.lerp(ankle, 0.3), ankle], w, [Pal.rgb(kit.shorts), skin, skin, sock])
	_limb([ankle, toe], LIMB_W.boot * height, [Pal.rgb(kit.boot)])


func _arm(pts: Array) -> void:
	var w: float = LIMB_W.arm * height
	var skin := Pal.rgb(kit.skin)
	_limb([pts[0], pts[0].lerp(pts[1], 0.6), pts[1], pts[2]], w, [Pal.rgb(kit.shirt), skin, skin])
	if kit.hand >= 0:
		# Guanti del portiere.
		disc(self, pts[2], w * 0.75 + _ink, Pal.INK)
		disc(self, pts[2], w * 0.75, Pal.rgb(kit.hand))


## Spezzata spessa con estremità tonde: prima tutta la china, poi il colore di ogni tratto.
func _limb(pts: Array, w: float, colors: Array) -> void:
	for i in pts.size() - 1:
		seg(self, pts[i], pts[i + 1], Pal.INK, w + 2.0 * _ink)
	for p: Vector2 in pts:
		disc(self, p, w / 2.0 + _ink, Pal.INK)
	for i in pts.size() - 1:
		disc(self, pts[i], w / 2.0, colors[i])
		seg(self, pts[i], pts[i + 1], colors[i], w)
	disc(self, pts[-1], w / 2.0, colors[-1])


## Quadrilatero con angoli tondi di raggio rad e contorno a china; regge anche visto di taglio.
func _blob(q: Array, rad: float, color: Color) -> void:
	for pass_: Array in [[rad + _ink, Pal.INK], [rad, color]]:
		var r: float = pass_[0]
		var c: Color = pass_[1]
		for i in 4:
			seg(self, q[i], q[(i + 1) % 4], c, r * 2.0)
			disc(self, q[i], r, c)
		tri(self, q[0], q[1], q[2], c)
		tri(self, q[0], q[2], q[3], c)


func _head(c: Vector2, th: float) -> void:
	var r := HEAD_R * height
	var toward := -cos(th)
	var hair := Pal.rgb(kit.hair)
	var puff := 1.16 if kit.curls else 1.0
	if kit.curls:
		disc(self, c - Vector2(0, r * 0.12), r * puff + _ink, Pal.INK)
	disc(self, c, r + _ink, Pal.INK)
	disc(self, c, r, Pal.rgb(kit.skin))
	# I capelli coprono la nuca: tutta la testa di spalle, solo la sommità di fronte.
	var n := Vector2(-sin(th), -0.7).normalized()
	var cut := lerpf(-1.2, 0.2, (toward + 1.0) / 2.0) * r
	var hc := c - Vector2(0, r * 0.12) if kit.curls else c
	var pts := PackedVector2Array()
	for i in 28:
		var a := TAU * i / 28.0
		var q := Vector2(cos(a), sin(a)) * r * puff
		if (q + hc - c).dot(n) >= cut:
			pts.append(hc + q)
	if pts.size() >= 3:
		for i in range(1, pts.size() - 1):
			tri(self, pts[0], pts[i], pts[i + 1], hair)
	var eye := maxf(0.6, r * 0.16)
	if toward > 0.3:
		for sgn: float in [-1.0, 1.0]:
			disc(self, c + Vector2(sin(th) * 0.5 + sgn * 0.38 * absf(cos(th)), 0.28) * r, eye, Pal.INK)
	elif absf(sin(th)) > 0.9:
		disc(self, c + Vector2(sin(th) * 0.62, 0.22) * r, eye, Pal.INK)
