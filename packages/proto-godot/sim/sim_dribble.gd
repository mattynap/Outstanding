class_name SimDribble
extends RefCounted

const V = preload("res://sim/sim_vec.gd")

static func nearest_standing(s: Dictionary) -> Variant:
	var best = null
	for d in s.defenders:
		if d.stunnedTicks > 0:
			continue
		if best == null or V.dist(d.pos, s.ball.pos) < V.dist(best.pos, s.ball.pos):
			best = d
	return best

static func resolve_dribble(s: Dictionary, params: Dictionary) -> String:
	var d = nearest_standing(s)
	if d == null:
		return "early"
	var p = params.dribble
	var gap = V.dist(d.pos, s.ball.pos)
	if gap > V.lerp(p.engageFarAt0, p.engageFarAt100, s.skills.dribbling / 100.0):
		return "early"
	return "late" if gap < p.engageNear else "beaten"

static func start_dribble(s: Dictionary, move: Vector2, params: Dictionary) -> void:
	var d = nearest_standing(s)
	var result = resolve_dribble(s, params)
	if result == "beaten" and d != null:
		d.stunnedTicks = params.defender.recoverTicks + 1
	if result == "beaten":
		s.player.erase("lastDribble")
	else:
		s.player.lastDribble = {"result": result, "tick": s.tick}
	var has_move = is_finite(move.x) and is_finite(move.y) and V.len(move) > 1e-9
	var dir: Vector2 = s.player.facing
	if has_move:
		dir = V.norm(move)
	elif d != null:
		var to = V.norm(V.sub(d.pos, s.player.pos))
		if V.len(to) > 0:
			dir = Vector2(-to.y, to.x)
	s.player.vel = V.scale(dir, params.player.dribbleBurstSpeed)
	s.player.dribbleTicks = params.player.dribbleBurstTicks
	s.events.append({"type": "dribble", "result": result})
