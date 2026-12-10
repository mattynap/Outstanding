class_name CityMap
extends RefCounted
## La città come dati e regole pure (city/map.ts). Metri; y cresce verso l'alto dello schermo.

const WIDTH := 44.0
const HEIGHT := 60.0
const RADIUS := 0.45
const SPEED := 5.5
## Entro questa distanza dalla porta compare «Entra».
const DOOR_RADIUS := 1.8
const DOOR_GAP := 0.9
const START := Vector2(10, 4.6)
const TRUNK := 0.5

## Dal basso verso l'alto: si parte da casa e lo stadio sta in fondo. wall: altezza della facciata.
const PLACES := [
	{"id": "home", "rect": Rect2(6, 6, 8, 6), "min_tier": 0, "wall": 3.0},
	{"id": "pitch", "rect": Rect2(28, 6, 12, 9), "min_tier": 0, "wall": 0.0},
	{"id": "shop", "rect": Rect2(5, 25, 9, 6), "min_tier": 0, "wall": 3.5},
	{"id": "gym", "rect": Rect2(29, 25, 10, 7), "min_tier": 0, "wall": 4.0},
	{"id": "agent", "rect": Rect2(6, 45, 8, 5), "min_tier": 0, "wall": 5.5},
	{"id": "estate", "rect": Rect2(27, 45, 6, 5), "min_tier": 1, "wall": 3.5},
	{"id": "dealer", "rect": Rect2(35, 45, 7, 5), "min_tier": 1, "wall": 3.0},
	{"id": "stadium", "rect": Rect2(15, 53, 14, 6), "min_tier": 2, "wall": 6.0},
]

const ROADS := [Rect2(20, 0, 4, 52), Rect2(0, 18, 44, 4), Rect2(0, 38, 44, 4)]

const TREES := [
	Vector2(3, 15), Vector2(17, 9), Vector2(17, 15), Vector2(26, 16), Vector2(42, 16.5),
	Vector2(2.5, 34), Vector2(17, 27), Vector2(17, 34), Vector2(26.5, 34), Vector2(41.5, 35),
	Vector2(3, 53), Vector2(17, 46), Vector2(11, 56), Vector2(33, 56), Vector2(41, 55),
]


static func door(place: Dictionary) -> Vector2:
	var r: Rect2 = place.rect
	return Vector2(r.position.x + r.size.x / 2.0, r.position.y - DOOR_GAP)


static func place_by_id(id: String) -> Dictionary:
	for p in PLACES:
		if p.id == id:
			return p
	return {}


static func _solids() -> Array:
	var out := []
	for p in PLACES:
		out.append(p.rect)
	for t in TREES:
		out.append(Rect2(t.x - TRUNK, t.y - TRUNK, 2 * TRUNK, 2 * TRUNK))
	return out


## Vero se un giocatore con centro in p tocca un ostacolo o esce dalla città.
static func blocked(p: Vector2, r := RADIUS) -> bool:
	if p.x < r or p.y < r or p.x > WIDTH - r or p.y > HEIGHT - r:
		return true
	for s: Rect2 in _solids():
		var dx := p.x - clampf(p.x, s.position.x, s.end.x)
		var dy := p.y - clampf(p.y, s.position.y, s.end.y)
		if dx * dx + dy * dy < r * r:
			return true
	return false


## Un passo in città. Un asse alla volta: contro un muro si scivola invece di fermarsi.
static func move(pos: Vector2, stick: Vector2, speed: float, dt: float) -> Vector2:
	var l := stick.length()
	var k := 1.0 / l if l > 1.0 else 1.0
	var out := pos
	var x := Vector2(pos.x + stick.x * k * speed * dt, pos.y)
	if not blocked(x):
		out = x
	var y := Vector2(out.x, pos.y + stick.y * k * speed * dt)
	if not blocked(y):
		out = y
	return out


## Il luogo alla cui porta ci si trova, se ce n'è uno (dizionario vuoto altrimenti).
static func place_at(pos: Vector2) -> Dictionary:
	var best := {}
	var best_d := DOOR_RADIUS
	for p in PLACES:
		var d := pos.distance_to(door(p))
		if d <= best_d:
			best = p
			best_d = d
	return best
