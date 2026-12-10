class_name SimShot
extends RefCounted

const V = preload("res://sim/sim_vec.gd")
const HOLD_EPSILON = 1e-9

static func post_centres(params: Dictionary) -> Array:
	var f = params.field
	return [Vector2(-f.goalHalfWidth, f.goalLineY), Vector2(f.goalHalfWidth, f.goalLineY)]

static func post_entry(post: Vector2, from: Vector2, to: Vector2, params: Dictionary):
	var t = segment_circle_entry(post, params.field.postRadius, from, to)
	if t == null:
		return null
	return t if V.dot(V.sub(to, from), V.sub(point_at(from, to, t), post)) < 0.0 else null

static func bounce_off_post(vel: Vector2, at: Vector2, post: Vector2, params: Dictionary) -> Vector2:
	return bounce_off(vel, at, post, params.rebound.postRestitution)

static func bounce_off(vel: Vector2, at: Vector2, centre: Vector2, restitution: float) -> Vector2:
	var n = V.norm(V.sub(at, centre))
	return V.scale(V.sub(vel, V.scale(n, 2.0 * V.dot(vel, n))), restitution)

static func keeper_holds(vel: Vector2, at: Vector2, keeper: Vector2, params: Dictionary) -> bool:
	var speed = V.len(vel)
	if speed <= params.keeper.holdSpeed:
		return true
	var to_keeper = V.sub(keeper, at)
	var offset = abs(float(vel.x) * float(to_keeper.y) - float(vel.y) * float(to_keeper.x)) / speed
	return offset <= params.keeper.holdRadius + HOLD_EPSILON

static func parry_off_keeper(vel: Vector2, at: Vector2, keeper: Dictionary, params: Dictionary) -> Vector2:
	var n = V.norm(V.sub(at, keeper.pos))
	var relative = V.sub(vel, keeper.vel)
	var towards = V.dot(relative, n)
	if towards >= 0.0:
		return vel
	var bounced = V.sub(relative, V.scale(n, (1.0 + params.keeper.parryRestitution) * towards))
	return V.add(keeper.vel, bounced)

static func shot_direction(input: Dictionary, shooting_skill: float, params: Dictionary) -> Vector2:
	var k = 1.0 - (shooting_skill / 100.0) * params.shot.skillScatterReduction
	return V.rotate(input.dir, input.curve * params.shot.maxScatterRad * k)

static func kick_windup_ticks(shooting_skill: float, params: Dictionary) -> int:
	var t = V.clamp(shooting_skill / 100.0, 0.0, 1.0)
	return int(floor(V.lerp(params.shot.windupTicksAt0, params.shot.windupTicksAt100, t) + 0.5))

static func shot_speed(power: float, params: Dictionary) -> float:
	return V.lerp(params.shot.minSpeed, params.shot.maxSpeed, V.clamp(power, 0.0, 1.0))

static func segment_circle_entry(c: Vector2, r: float, a: Vector2, b: Vector2):
	var d = V.sub(b, a)
	var f = V.sub(a, c)
	var aa = V.dot(d, d)
	var cc = V.dot(f, f) - r * r
	if cc <= 0.0:
		return 0.0
	if aa == 0.0:
		return null
	var bb = 2.0 * V.dot(f, d)
	var disc = bb * bb - 4.0 * aa * cc
	if disc < 0.0:
		return null
	var t = (-bb - sqrt(disc)) / (2.0 * aa)
	return t if t >= 0.0 and t <= 1.0 else null

static func first_ball_contact(s: Dictionary, from: Vector2, to: Vector2, params: Dictionary):
	var f = params.field
	var hits: Array = []
	for index in range(s.defenders.size()):
		var d = s.defenders[index]
		if d.stunnedTicks > 0:
			continue
		var t = segment_circle_entry(d.pos, params.defender.blockRadius, from, to)
		if t != null:
			hits.append({"kind": "defender", "t": t, "index": index})
	var tk = segment_circle_entry(s.keeper.pos, params.keeper.reach, from, to)
	if tk != null:
		hits.append({"kind": "keeper", "t": tk})
	var posts = post_centres(params)
	for index in range(posts.size()):
		var t = post_entry(posts[index], from, to, params)
		if t != null:
			hits.append({"kind": "post", "t": t, "index": index})
	var on_line = from.y == f.goalLineY and to.y > f.goalLineY
	if (from.y < f.goalLineY and to.y >= f.goalLineY) or on_line:
		hits.append({"kind": "line", "t": (f.goalLineY - from.y) / (to.y - from.y)})
	var t_side = side_exit(from, to, f.halfWidth)
	if t_side != null:
		hits.append({"kind": "side", "t": t_side})
	var best = null
	for hit in hits:
		if best == null or hit.t < best.t:
			best = hit
	return best

static func side_exit(from: Vector2, to: Vector2, half_width: float):
	var t = null
	if abs(to.x) > half_width:
		var edge = half_width if to.x > 0.0 else -half_width
		t = V.clamp((edge - from.x) / (to.x - from.x), 0.0, 1.0)
	if to.y < 0.0:
		var t_back = V.clamp(from.y / (from.y - to.y), 0.0, 1.0)
		t = t_back if t == null else min(t, t_back)
	return t

static func point_at(from: Vector2, to: Vector2, t: float) -> Vector2:
	return V.add(from, V.scale(V.sub(to, from), t))

static func out_of_field(p: Vector2, params: Dictionary) -> bool:
	var f = params.field
	return abs(p.x) > f.halfWidth or p.y < 0.0 or p.y > f.goalLineY

static func shot_outcome(kind: String, at: Vector2, vel: Vector2, params: Dictionary) -> Dictionary:
	var side = "shot_wide_left" if at.x < 0.0 else "shot_wide_right"
	var speed = V.len(vel)
	match kind:
		"defender":
			return {"kind": "lost", "cause": "shot_blocked"}
		"keeper":
			return {"kind": "saved", "cause": "shot_too_weak" if speed < params.shot.weakSpeed else "shot_saved"}
		"line":
			return {"kind": "goal", "cause": "goal"} if abs(at.x) < params.field.goalHalfWidth else {"kind": "wide", "cause": side}
		"side":
			return {"kind": "wide", "cause": "shot_backward" if vel.y < 0.0 else side}
	return {}

static func line_crossing_x(pos: Vector2, vel: Vector2, goal_line_y: float):
	if vel.y <= 0.0:
		return null
	return pos.x + (vel.x * (goal_line_y - pos.y)) / vel.y
