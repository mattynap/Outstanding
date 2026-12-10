class_name PointerRouter
extends RefCounted
## Smista le dita: joystick a sinistra, tre pulsanti fissi a destra (tiro, passaggio, dribbling).
## Il ruolo si decide al tocco e resta fisso fino al rilascio. Il tiro si carica tenendo premuto
## e parte al rilascio; passaggio e dribbling scattano alla pressione.

const DEAD_ZONE := 0.12
## Carica del tiro: un tocco secco dà la potenza minima, CHARGE_FULL_MS quella piena.
const CHARGE_MIN := 0.35
const CHARGE_FULL_MS := 550.0
## Margine attorno ai pulsanti: il pollice non guarda dove cade.
const BUTTON_SLACK := 1.2
## Quota di schermo, da sinistra, in cui un tocco diventa joystick.
const STICK_AREA := 0.55

var screen_width: float
## Restituisce i pulsanti: {"shoot": {"pos", "r"}, "pass": {...}, "dribble": {...}}.
var hotspots: Callable
var joystick_radius: float

var _pointers := {}
var _joystick_id := -1
var _shoot_id := -1
var _shoot_since := 0.0
var _pending := {}


func _init(width: float, spots: Callable, radius := 60.0) -> void:
	screen_width = width
	hotspots = spots
	joystick_radius = radius


func down(id: int, pos: Vector2, t: float) -> void:
	var role := _button_at(pos)
	if role == "shoot":
		if _shoot_id != -1:
			role = "consumed"
		else:
			_shoot_id = id
			_shoot_since = t
	elif role == "pass" or role == "dribble":
		_pending[role] = true
	elif pos.x < screen_width * STICK_AREA and _joystick_id == -1:
		role = "joystick"
		_joystick_id = id
	else:
		role = "consumed"
	_pointers[id] = {"role": role, "origin": pos, "current": pos}


func move(id: int, pos: Vector2, _t: float) -> void:
	if not _pointers.has(id):
		return
	var p: Dictionary = _pointers[id]
	p.current = pos
	if p.role == "joystick":
		# La base segue il pollice che esce dal cerchio: il joystick non scappa da sotto il dito.
		var d: Vector2 = pos - p.origin
		if d.length() > joystick_radius:
			p.origin = pos - d.normalized() * joystick_radius


func up(id: int, _pos: Vector2, t: float) -> void:
	if id == _shoot_id:
		_pending["shoot_power"] = charge(t)
	cancel(id)


## Come un rilascio, ma senza comandi.
func cancel(id: int) -> void:
	_pointers.erase(id)
	if _joystick_id == id:
		_joystick_id = -1
	if _shoot_id == id:
		_shoot_id = -1


## Una volta per passo fisso: il movimento resta, i comandi valgono una volta sola.
func take_tick_input() -> Dictionary:
	var out := _pending.duplicate()
	out["move"] = stick_vector()
	_pending = {}
	return out


func release_all() -> void:
	_pointers.clear()
	_joystick_id = -1
	_shoot_id = -1
	_pending = {}


func charging() -> bool:
	return _shoot_id != -1


## Potenza del tiro in carica, fra CHARGE_MIN e 1.
func charge(t: float) -> float:
	if _shoot_id == -1:
		return 0.0
	return lerpf(CHARGE_MIN, 1.0, clampf((t - _shoot_since) / CHARGE_FULL_MS, 0.0, 1.0))


## Pulsante premuto in questo momento, per disegnarlo acceso.
func held(role: String) -> bool:
	for p: Dictionary in _pointers.values():
		if p.role == role:
			return true
	return false


## Origine e posizione corrente del joystick, o dizionario vuoto.
func joystick() -> Dictionary:
	if _joystick_id == -1:
		return {}
	var p: Dictionary = _pointers[_joystick_id]
	return {"origin": p.origin, "current": p.current}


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


## Il pulsante più vicino fra quelli che contengono il punto, o stringa vuota.
func _button_at(pos: Vector2) -> String:
	var spots: Dictionary = hotspots.call()
	var best := ""
	var best_d := INF
	for role: String in spots:
		var d: float = pos.distance_to(spots[role].pos)
		if d <= spots[role].r * BUTTON_SLACK and d < best_d:
			best = role
			best_d = d
	return best
