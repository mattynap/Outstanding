class_name SimPass
extends RefCounted

const V = preload("res://sim/sim_vec.gd")
const Shot = preload("res://sim/sim_shot.gd")
const Possession = preload("res://sim/sim_possession.gd")
const Params = preload("res://sim/sim_params.gd")

static func skill_t(passing: float) -> float:
	return clamp(passing / 100.0, 0.0, 1.0)

static func pass_speed(passing: float, params: Dictionary = {}) -> float:
	if params.is_empty():
		params = Params.defaults()
	return V.lerp(params.pass.speedAt0, params.pass.speedAt100, skill_t(passing))

static func pass_windup_ticks(passing: float, params: Dictionary = {}) -> int:
	if params.is_empty():
		params = Params.defaults()
	return int(floor(V.lerp(params.pass.windupTicksAt0, params.pass.windupTicksAt100, skill_t(passing)) + 0.5))

static func receive_radius(passing: float, params: Dictionary = {}) -> float:
	if params.is_empty():
		params = Params.defaults()
	return V.lerp(params.pass.receiveRadiusAt0, params.pass.receiveRadiusAt100, skill_t(passing))

static func pass_lane_blocked(s: Dictionary, from: Vector2, to: Vector2, params: Dictionary) -> bool:
	for d in s.defenders:
		if d.stunnedTicks <= 0 and V.dist_point_segment(d.pos, from, to) <= params.pass.interceptRadius:
			return true
	return false

static func lead_target(from: Vector2, runner: Dictionary, speed: float, params: Dictionary) -> Vector2:
	var t = meet_time(V.sub(runner.pos, from), runner.vel, speed)
	if t == null:
		return runner.pos
	var meet: Vector2 = V.add(runner.pos, V.scale(runner.vel, t))
	var f = params.field
	return Vector2(clamp(meet.x, -f.halfWidth, f.halfWidth), clamp(meet.y, 0, f.goalLineY))

static func meet_time(d: Vector2, v: Vector2, speed: float) -> Variant:
	var a = V.dot(v, v) - speed * speed
	var b = 2.0 * V.dot(d, v)
	var c = V.dot(d, d)
	if c == 0:
		return 0.0
	if abs(a) < 1e-12:
		return -c / b if b < 0 else null
	var disc = b * b - 4.0 * a * c
	if disc < 0:
		return null
	var root = sqrt(disc)
	var t1 = (-b - root) / (2.0 * a)
	var t2 = (-b + root) / (2.0 * a)
	if t1 >= 0 and t2 >= 0:
		return min(t1, t2)
	if t1 >= 0:
		return t1
	return t2 if t2 >= 0 else null

static func field_exit(from: Vector2, to: Vector2, params: Dictionary) -> Variant:
	var f = params.field
	var ts: Array = []
	if to.x > f.halfWidth:
		ts.append(0.0 if to.x == from.x else clamp((f.halfWidth - from.x) / (to.x - from.x), 0.0, 1.0))
	if to.x < -f.halfWidth:
		ts.append(0.0 if to.x == from.x else clamp((-f.halfWidth - from.x) / (to.x - from.x), 0.0, 1.0))
	if to.y < 0:
		ts.append(0.0 if to.y == from.y else clamp(-from.y / (to.y - from.y), 0.0, 1.0))
	if to.y > f.goalLineY:
		ts.append(0.0 if to.y == from.y else clamp((f.goalLineY - from.y) / (to.y - from.y), 0.0, 1.0))
	return ts.min() if not ts.is_empty() else null

static func step_pass_ball(s: Dictionary, params: Dictionary) -> void:
	var pass_state = s.ball.get("pass")
	if pass_state == null:
		return
	if V.dot(V.sub(pass_state.target, s.ball.pos), s.ball.vel) <= 0:
		var speed = max(0, V.len(s.ball.vel) - params.pass.looseDecel * params.dt)
		s.ball.vel = V.scale(V.norm(s.ball.vel), speed)
	var from: Vector2 = s.ball.pos
	var to: Vector2 = V.add(from, V.scale(s.ball.vel, params.dt))
	var hits: Array = []
	for defender in s.defenders:
		if defender.stunnedTicks > 0:
			continue
		var t = Shot.segment_circle_entry(defender.pos, params.pass.interceptRadius, from, to)
		if t != null:
			hits.append({"t": t, "who": "defender"})
	var r = receive_radius(s.skills.passing, params)
	var receiver = "player" if pass_state.from == "mate" else "mate"
	var tr = Shot.segment_circle_entry(s[receiver].pos, r, from, to)
	if tr != null:
		hits.append({"t": tr, "who": receiver})
	var d = V.sub(to, from)
	var l2 = V.dot(d, d)
	var t_loose = 0.0 if l2 == 0 else clamp(V.dot(V.sub(pass_state.target, from), d) / l2, 0.0, 1.0)
	if t_loose < 1:
		var start = Shot.point_at(from, to, t_loose)
		var t = Shot.segment_circle_entry(s[pass_state.from].pos, r, start, to)
		if t != null:
			hits.append({"t": t_loose + t * (1.0 - t_loose), "who": pass_state.from})
	var t_out = field_exit(from, to, params)
	if t_out != null:
		hits.append({"t": t_out, "who": "out"})
	var hit = null
	for candidate in hits:
		if hit == null or candidate.t < hit.t:
			hit = candidate
	if hit == null:
		s.ball.pos = to
		return
	s.ball.pos = Shot.point_at(from, to, hit.t)
	s.ball.vel = Vector2.ZERO
	if hit.who == "out":
		Possession.close_action(s, "lost", "return_missed" if pass_state.from == "mate" else "pass_out")
		return
	if hit.who == "defender":
		if t_loose < 1 and hit.t >= t_loose:
			Possession.close_action(s, "lost", "loose_ball_lost")
		elif pass_state.from == "mate":
			Possession.close_action(s, "intercepted", "return_intercepted")
		else:
			Possession.close_action(s, "intercepted", "pass_lane_blocked" if pass_state.laneBlockedAtStart else "pass_slow")
		s.events.append({"type": "intercepted"})
		return
	Possession.take_ball(s, hit.who, params)
	s.events.append({"type": "received", "by": hit.who})
