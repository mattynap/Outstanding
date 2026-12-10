class_name SimVec
extends RefCounted

const ZERO = Vector2.ZERO

static func vec(x: float, y: float) -> Vector2:
	return Vector2(x, y)

static func add(a: Vector2, b: Vector2) -> Vector2:
	return Vector2(a.x + b.x, a.y + b.y)

static func sub(a: Vector2, b: Vector2) -> Vector2:
	return Vector2(a.x - b.x, a.y - b.y)

static func scale(a: Vector2, k: float) -> Vector2:
	return Vector2(a.x * k, a.y * k)

static func dot(a: Vector2, b: Vector2) -> float:
	return float(a.x) * float(b.x) + float(a.y) * float(b.y)

static func len(a: Vector2) -> float:
	return sqrt(dot(a, a))

static func dist(a: Vector2, b: Vector2) -> float:
	return sqrt(pow(float(a.x) - float(b.x), 2.0) + pow(float(a.y) - float(b.y), 2.0))

static func lerp(a: float, b: float, t: float) -> float:
	return a + (b - a) * t

static func clamp(v: float, lo: float, hi: float) -> float:
	return min(hi, max(lo, v))

static func norm(a: Vector2) -> Vector2:
	var length = sqrt(dot(a, a))
	return Vector2.ZERO if length == 0.0 else Vector2(a.x / length, a.y / length)

static func clamp_len(a: Vector2, maximum: float) -> Vector2:
	var length = sqrt(dot(a, a))
	return scale(a, maximum / length) if length > maximum else a

static func rotate(v: Vector2, rad: float) -> Vector2:
	var c = cos(rad)
	var s = sin(rad)
	return Vector2(v.x * c - v.y * s, v.x * s + v.y * c)

static func segment_param_at(p: Vector2, a: Vector2, b: Vector2) -> float:
	var ab = sub(b, a)
	var l2 = dot(ab, ab)
	return 0.0 if l2 == 0.0 else clampf(dot(sub(p, a), ab) / l2, 0.0, 1.0)

static func dist_point_segment(p: Vector2, a: Vector2, b: Vector2) -> float:
	return dist(p, add(a, scale(sub(b, a), segment_param_at(p, a, b))))
