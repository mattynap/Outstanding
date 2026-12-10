class_name SimLoose
extends RefCounted

const V = preload("res://sim/sim_vec.gd")
const Shot = preload("res://sim/sim_shot.gd")
const Possession = preload("res://sim/sim_possession.gd")
const SAME_INSTANT = 1e-9

static func swept_entry(body: Dictionary, r: float, from: Vector2, to: Vector2, dt: float):
	var body_from = V.sub(body.pos, V.scale(body.vel, dt))
	return Shot.segment_circle_entry(Vector2.ZERO, r, V.sub(from, body_from), V.sub(to, body.pos))

static func keeper_closes(s: Dictionary, from: Vector2, to: Vector2, t: float, dt: float) -> bool:
	var k = s.keeper
	var k_from = V.sub(k.pos, V.scale(k.vel, dt))
	var k_at = V.add(k_from, V.scale(V.sub(k.pos, k_from), t))
	var rel_move = V.sub(V.sub(to, from), V.sub(k.pos, k_from))
	return V.dot(rel_move, V.sub(Shot.point_at(from, to, t), k_at)) <= 0.0

static func step_loose_ball(s: Dictionary, params: Dictionary) -> void:
	var f = params.field
	var decel = params.rebound.decel
	var v0 = V.len(s.ball.vel)
	var dir = V.norm(s.ball.vel)
	var speed = max(0.0, v0 - decel * params.dt)
	var travel = (v0 + speed) * 0.5 * params.dt if speed > 0.0 else (v0 * v0) / (2.0 * decel)
	s.ball.vel = V.scale(dir, speed)
	var loose = s.ball.get("loose", {})
	var from_keeper = loose.get("from") == "keeper"
	var from_tackle = loose.get("from") == "tackle"
	var too_fast = loose.has("cause") and v0 > params.control.looseTakeSpeed
	var from: Vector2 = s.ball.pos
	var to = V.add(from, V.scale(dir, travel))
	var hits: Array = []
	for d in s.defenders:
		if d.stunnedTicks > 0 or too_fast:
			continue
		var t = swept_entry(d, params.defender.blockRadius, from, to, params.dt)
		if t != null:
			hits.append({"t": t, "who": "defender"})
	var tk = swept_entry(s.keeper, params.keeper.reach, from, to, params.dt)
	if tk != null and keeper_closes(s, from, to, tk, params.dt):
		hits.append({"t": tk, "who": "keeper"})
	for post in Shot.post_centres(params):
		var t = Shot.post_entry(post, from, to, params)
		if t != null:
			hits.append({"t": t, "who": "post", "post": post})
	var r = V.lerp(params["pass"].receiveRadiusAt0, params["pass"].receiveRadiusAt100, V.clamp(s.skills.passing / 100.0, 0.0, 1.0))
	for who in ["player", "mate"]:
		if too_fast:
			break
		var t = swept_entry(s[who], r, from, to, params.dt)
		if t != null:
			hits.append({"t": t, "who": who})
	if from.y <= f.goalLineY and to.y > f.goalLineY:
		var t = (f.goalLineY - from.y) / (to.y - from.y)
		var in_goal = abs(Shot.point_at(from, to, t).x) < f.goalHalfWidth
		hits.append({"t": t, "who": "goal" if in_goal else "out"})
	var t_side = Shot.side_exit(from, to, f.halfWidth)
	if t_side != null:
		hits.append({"t": t_side, "who": "out"})
	var hit = null
	for h in hits:
		if hit == null or h.t < hit.t - SAME_INSTANT:
			hit = h
	if hit == null:
		s.ball.pos = to
		return
	s.ball.pos = Shot.point_at(from, to, hit.t)
	if hit.who == "post" and hit.has("post"):
		s.ball.vel = Shot.bounce_off_post(s.ball.vel, s.ball.pos, hit.post, params)
		s.ball.loose = {"from": "post", "cause": loose.cause} if loose.get("cause", "") != "" else {"from": "post"}
		s.events.append({"type": "post"})
		return
	s.ball.vel = Vector2.ZERO
	match hit.who:
		"player", "mate":
			Possession.take_ball(s, hit.who, params)
			s.events.append({"type": "received", "by": hit.who})
			return
		"defender":
			Possession.close_action(s, "lost", loose.cause if from_tackle and loose.get("cause", "") != "" else "loose_ball_lost")
			s.events.append({"type": "intercepted"})
			return
		"keeper":
			Possession.close_action(s, "saved", "rebound_saved")
			s.events.append({"type": "save"})
			return
		"goal":
			Possession.close_action(s, "goal", "goal_parried" if from_keeper else ("goal_tackled" if from_tackle else "goal_post"))
			return
		_:
			if from_keeper:
				Possession.close_action(s, "saved", "parried_out")
			elif from_tackle:
				Possession.close_action(s, "lost", "tackled_out")
			else:
				Possession.close_action(s, "wide", "shot_post")
