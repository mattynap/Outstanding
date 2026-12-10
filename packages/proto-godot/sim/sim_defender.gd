class_name SimDefender
extends RefCounted

const V = preload("res://sim/sim_vec.gd")
const Possession = preload("res://sim/sim_possession.gd")

static func is_shielded(pos: Vector2, s: Dictionary, params: Dictionary) -> bool:
	var d = params.defender
	var to_ball = V.norm(V.sub(s.ball.pos, s.player.pos))
	var to_defender = V.norm(V.sub(pos, s.player.pos))
	var deg = V.lerp(d.shieldAngleDegAt0, d.shieldAngleDegAt100, s.skills.control / 100.0)
	return V.dot(to_ball, to_defender) <= cos(deg * PI / 180.0)

static func update_defender(d: Dictionary, s: Dictionary, params: Dictionary) -> Dictionary:
	var p = params.defender
	var rest = d.duplicate()
	rest.erase("tackleDir")
	if d.stunnedTicks > 0:
		rest.merge({"vel": Vector2.ZERO, "pressTicks": 0, "tackleTicks": 0}, true)
		return rest
	var ball: Vector2 = s.ball.pos
	var pressing = V.dist(d.pos, ball) <= p.pressDistance + p.pressTolerance
	var press_ticks = d.pressTicks + 1 if pressing else 0
	var goal = Vector2(0, params.field.goalLineY)
	var target: Vector2 = ball if press_ticks > p.closeInAfterTicks or s.ball.has("loose") else V.add(ball, V.scale(V.norm(V.sub(goal, ball)), p.pressDistance))
	var to_target: Vector2 = V.sub(target, d.pos)
	var max_step = p.speed * params.dt
	var pos: Vector2 = target if V.len(to_target) <= max_step else V.add(d.pos, V.scale(V.norm(to_target), max_step))
	if V.dist(pos, s.player.pos) < p.bodyRadius:
		pos = around_body(d.pos, target, s.player.pos, p.bodyRadius, max_step)
	var exposed = s.ball.owner == "mate" or (s.ball.owner == "player" and not is_shielded(pos, s, params))
	var can_tackle = exposed and V.dist(pos, ball) <= p.tackleRange
	var approach: Vector2 = V.sub(ball, pos) if V.dist(pos, ball) > 0 else V.sub(ball, d.pos)
	var tackle_dir = null if not can_tackle else (V.norm(approach) if V.len(approach) > 0 else d.get("tackleDir"))
	rest.merge({"pos": pos, "vel": V.scale(V.sub(pos, d.pos), 1.0 / params.dt), "pressTicks": press_ticks, "tackleTicks": d.tackleTicks + 1 if can_tackle else 0}, true)
	if tackle_dir != null:
		rest.tackleDir = tackle_dir
	return rest

static func recover_defenders(s: Dictionary) -> void:
	var next: Array = []
	for d in s.defenders:
		if d.stunnedTicks > 0:
			var copy = d.duplicate()
			copy.stunnedTicks -= 1
			next.append(copy)
		else:
			next.append(d)
	s.defenders = next

static func around_body(from: Vector2, target: Vector2, body: Vector2, body_radius: float, max_step: float) -> Vector2:
	var rel = V.sub(from, body)
	var start = atan2(rel.y, rel.x) if V.len(rel) > 0 else atan2(body.y - target.y, body.x - target.x)
	if V.len(rel) < body_radius:
		var out = min(body_radius, V.len(rel) + max_step)
		return V.add(body, Vector2(cos(start) * out, sin(start) * out))
	var radius = V.len(rel)
	var goal = atan2(target.y - body.y, target.x - body.x)
	var diff = goal - start
	diff = atan2(sin(diff), cos(diff))
	var turn = 1 if abs(abs(diff) - PI) < 1e-9 else sign(diff)
	var a = start + turn * min(abs(diff), max_step / radius)
	return V.add(body, Vector2(cos(a) * radius, sin(a) * radius))

static func resolve_tackles(s: Dictionary, params: Dictionary) -> void:
	var owner = s.ball.owner
	if s.has("outcome") or (owner != "player" and owner != "mate"):
		return
	var p = params.defender
	var index = tackler_index(s, p.tackleDelayTicks)
	if index < 0:
		return
	if owner == "mate":
		Possession.close_action(s, "lost", "mate_tackled")
		s.ball.vel = Vector2.ZERO
		s.events.append({"type": "tackle"})
		return
	var source: Dictionary = s.defenders[index]
	var dir: Vector2 = source.get("tackleDir", carrier_to_ball(s))
	var d = source.duplicate()
	d.erase("tackleDir")
	var closing = max(0, V.dot(V.sub(d.vel, s.player.vel), dir))
	var cause = tackle_cause(s, params)
	s.ball.vel = V.scale(dir, max(p.tackleKickMinSpeed, p.tackleKickGain * closing))
	s.ball.owner = "none"
	s.ball.loose = {"from": "tackle", "cause": cause}
	d.merge({"vel": Vector2.ZERO, "tackleTicks": 0, "stunnedTicks": p.tackleRecoverTicks}, true)
	s.defenders[index] = d
	s.events.append({"type": "tackle", "speed": V.len(s.ball.vel)})

static func tackle_cause(s: Dictionary, params: Dictionary) -> String:
	var last = s.player.get("lastDribble")
	if last != null and s.tick - last.tick <= params.dribble.blameWindowTicks:
		return "dribble_early" if last.result == "early" else "dribble_late"
	return "tackled_ball_far" if V.dist(s.ball.pos, s.player.pos) > params.control.ballFarThreshold else "tackled_closed_down"

static func carrier_to_ball(s: Dictionary) -> Vector2:
	var away: Vector2 = V.sub(s.ball.pos, s.player.pos)
	return V.norm(away) if V.len(away) > 0 else s.player.facing

static func tackler_index(s: Dictionary, delay: float) -> int:
	var best = -1
	for i in range(s.defenders.size()):
		var d: Dictionary = s.defenders[i]
		if d.tackleTicks < delay:
			continue
		if best < 0 or d.tackleTicks > s.defenders[best].tackleTicks or (d.tackleTicks == s.defenders[best].tackleTicks and V.dist(d.pos, s.ball.pos) < V.dist(s.defenders[best].pos, s.ball.pos)):
			best = i
	return best
