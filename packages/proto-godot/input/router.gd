class_name PointerRouter
extends RefCounted
## Smista le dita (input/router.ts e gesture.ts). Il ruolo si decide al tocco e resta fisso fino
## al rilascio: pulsante dribbling > compagno > joystick (metà sinistra) > swipe (metà destra).
## Unica eccezione: il tocco sul compagno che trascina nella metà sinistra passa a joystick.

const SWIPE_MIN_PX := 30.0
const SWIPE_MAX_MS := 350.0
const TAP_MAX_PX := 12.0
const TAP_MAX_MS := 250.0
const SPEED_MIN_PX_MS := 0.4
const SPEED_MAX_PX_MS := 2.5
const CURVE_GAIN := 4.0
const DEAD_ZONE := 0.15

var screen_width: float
## Pixel per metro e schiacciamento verticale: servono a portare lo swipe in coordinate campo.
var px_per_m: float
var v_scale: float
## Restituisce {"dribble": Vector2, "dribble_r": float, "mate": Vector2, "mate_r": float}.
var hotspots: Callable
var joystick_radius: float

var _pointers := {}
var _joystick_id := -1
var _pending := {}


func _init(width: float, scale: float, vscale: float, spots: Callable, radius := 60.0) -> void:
	screen_width = width
	px_per_m = scale
	v_scale = vscale
	hotspots = spots
	joystick_radius = radius


func down(id: int, pos: Vector2, t: float) -> void:
	var h: Dictionary = hotspots.call()
	var role := "consumed"
	if pos.distance_to(h.dribble) <= h.dribble_r:
		# Scatta alla pressione: il tempismo non dipende da quanto resta giù il dito.
		_pending["dribble"] = true
	elif pos.distance_to(h.mate) <= h.mate_r:
		role = "mate"
	elif pos.x < screen_width / 2.0 and _joystick_id == -1:
		role = "joystick"
		_joystick_id = id
	elif pos.x >= screen_width / 2.0:
		role = "swipe"
	_pointers[id] = {"role": role, "samples": [{"pos": pos, "t": t}]}


func move(id: int, pos: Vector2, t: float) -> void:
	if not _pointers.has(id):
		return
	var p: Dictionary = _pointers[id]
	p.samples.append({"pos": pos, "t": t})
	var a: Vector2 = p.samples[0].pos
	if (
		p.role == "mate"
		and _joystick_id == -1
		and a.x < screen_width / 2.0
		and pos.distance_to(a) > TAP_MAX_PX
	):
		p.role = "joystick"
		_joystick_id = id


func up(id: int, pos: Vector2, t: float) -> void:
	if not _pointers.has(id):
		return
	var p: Dictionary = _pointers[id]
	p.samples.append({"pos": pos, "t": t})
	var g := classify_swipe(p.samples)
	if p.role == "mate" and g.kind == "tap":
		_pending["pass"] = true
	if p.role == "swipe" and g.kind == "shoot":
		var d: Vector2 = pos - p.samples[0].pos
		var field := Vector2(d.x / px_per_m, -d.y / (px_per_m * v_scale))
		# La rotazione con angolo positivo gira a sinistra: segno invertito perché la palla
		# devii dalla parte in cui piega l'arco dello swipe.
		if field.length() > 0:
			_pending["shoot"] = {"dir": field.normalized(), "power": g.power, "curve": -g.curve}
	cancel(id)


## Come un rilascio, ma senza comandi.
func cancel(id: int) -> void:
	_pointers.erase(id)
	if _joystick_id == id:
		_joystick_id = -1


## Una volta per passo fisso: il movimento resta, i comandi valgono una volta sola.
func take_tick_input() -> Dictionary:
	var out := _pending.duplicate()
	out["move"] = stick_vector()
	_pending = {}
	return out


func release_all() -> void:
	_pointers.clear()
	_joystick_id = -1
	_pending = {}


## Origine e posizione corrente del joystick, o dizionario vuoto.
func joystick() -> Dictionary:
	if _joystick_id == -1:
		return {}
	var s: Array = _pointers[_joystick_id].samples
	return {"origin": s[0].pos, "current": s[-1].pos}


## Direzione in coordinate campo (su dello schermo = avanti), lunghezza 0..1.
func stick_vector() -> Vector2:
	var j := joystick()
	if j.is_empty():
		return Vector2.ZERO
	var d: Vector2 = (j.current - j.origin) / joystick_radius
	var v := Vector2(d.x, -d.y)
	if v.length() < DEAD_ZONE:
		return Vector2.ZERO
	return v.limit_length(1.0)


## Swipe veloce = tiro: la velocità dà la potenza, la deviazione dalla corda la curvatura
## (positiva se l'arco piega a destra rispetto alla direzione dello swipe).
static func classify_swipe(samples: Array) -> Dictionary:
	if samples.is_empty():
		return {"kind": "none"}
	var a: Vector2 = samples[0].pos
	var b: Vector2 = samples[-1].pos
	var length := a.distance_to(b)
	var duration: float = samples[-1].t - samples[0].t
	var max_travel := 0.0
	for s: Dictionary in samples:
		max_travel = maxf(max_travel, a.distance_to(s.pos))
	if length >= SWIPE_MIN_PX and duration <= SWIPE_MAX_MS:
		var u := (b - a) / length
		var dev := 0.0
		for s: Dictionary in samples:
			var c: float = u.x * (s.pos.y - a.y) - u.y * (s.pos.x - a.x)
			if absf(c) > absf(dev):
				dev = c
		var speed := length / maxf(duration, 1.0)
		return {
			"kind": "shoot",
			"power": clampf((speed - SPEED_MIN_PX_MS) / (SPEED_MAX_PX_MS - SPEED_MIN_PX_MS), 0, 1),
			"curve": 0.0 if dev == 0.0 else clampf((dev / length) * CURVE_GAIN, -1, 1),
		}
	if max_travel <= TAP_MAX_PX and duration <= TAP_MAX_MS:
		return {"kind": "tap"}
	return {"kind": "none"}
