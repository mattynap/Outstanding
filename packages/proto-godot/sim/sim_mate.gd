class_name SimMate
extends RefCounted

const V = preload("res://sim/sim_vec.gd")
const Movement = preload("res://sim/sim_movement.gd")
const Pass = preload("res://sim/sim_pass.gd")
const Shot = preload("res://sim/sim_shot.gd")

static func mate_aim(s: Dictionary, params: Dictionary) -> Vector2:
	var f = params.field
	var side = f.goalHalfWidth - params.mate.aimMargin
	var keeper_x = s.keeper.pos.x
	var right = s.mate.pos.x <= 0 if keeper_x == 0 else keeper_x < 0
	return Vector2(side if right else -side, f.goalLineY)

static func mate_kick_point(s: Dictionary, aim: Vector2, params: Dictionary) -> Vector2:
	return V.add(s.mate.pos, V.scale(V.norm(V.sub(aim, s.mate.pos)), params.pass.mateBallOffset))

static func mate_shot_free(s: Dictionary, aim: Vector2, params: Dictionary) -> bool:
	if V.len(V.sub(Vector2(0, params.field.goalLineY), s.mate.pos)) > params.mate.shootRange:
		return false
	var from = mate_kick_point(s, aim, params)
	for d in s.defenders:
		if d.stunnedTicks <= 0 and V.dist_point_segment(d.pos, from, aim) <= params.defender.blockRadius:
			return false
	return true

static func face_towards(facing: Vector2, want: Vector2, params: Dictionary) -> Vector2:
	if V.len(want) < 1e-9:
		return facing
	var dir = V.norm(want)
	var rate = params.body.free.faceRate
	var missing = atan2(facing.x * dir.y - facing.y * dir.x, V.dot(facing, dir))
	if abs(missing) <= rate * params.dt:
		return dir
	return Movement.turn_facing(facing, dir, rate, params.dt)

static func place_mate_ball(s: Dictionary, params: Dictionary) -> void:
	s.ball.pos = V.add(s.mate.pos, V.scale(s.mate.facing, params.pass.mateBallOffset))
	s.ball.vel = Vector2.ZERO

static func step_mate_kick(s: Dictionary, params: Dictionary) -> void:
	var m = s.mate
	if m.get("kick", {}).get("phase") == "windup" and (m.recalled or s.ball.owner != "mate"):
		m.erase("kick")
	var kick = m.get("kick")
	if kick == null or kick.phase != "recover":
		var want: Vector2 = V.sub(kick.aim, m.pos) if kick != null else V.sub(s.player.pos, m.pos)
		m.facing = face_towards(m.facing, want, params)
	if kick == null:
		return
	kick.ticksLeft -= 1
	if kick.ticksLeft > 0:
		return
	if kick.phase == "recover":
		m.erase("kick")
		return
	place_mate_ball(s, params)
	var speed = Shot.shot_speed(kick.power, params)
	s.ball.owner = "none"
	s.ball.lastBy = "mate"
	s.ball.shotBy = "mate"
	s.ball.shot = {"speed": speed}
	s.ball.vel = V.scale(V.norm(V.sub(kick.aim, s.ball.pos)), speed)
	s.keeper.reactTicks = params.keeper.reactionTicks
	m.recalled = false
	var total = params.shot.recoverTicks
	var next = kick.duplicate()
	next.merge({"phase": "recover", "ticksLeft": total, "total": total}, true)
	m.kick = next
	s.events.append({"type": "shot", "by": "mate"})

## Solo della prova Godot (params.mate.run): il compagno senza palla cerca il posto migliore
## per ricevere e tirare, e ci corre. Il TypeScript originale lo tiene fermo.
static func step_mate_move(s: Dictionary, params: Dictionary) -> void:
	var m = s.mate
	var run = params.mate.run
	if s.ball.owner == "mate" or m.has("kick"):
		m.vel = Vector2.ZERO
		return
	var target: Vector2
	var pass_state = s.ball.get("pass")
	if pass_state != null and pass_state.from == "player":
		# Palla in arrivo: le va incontro.
		target = pass_state.target
	else:
		m.runTicks = m.get("runTicks", 0) - 1
		if m.runTicks <= 0 or not m.has("runTo"):
			m.runTo = best_spot(s, params)
			m.runTicks = run.rethinkTicks
		target = m.runTo
	var to: Vector2 = target - m.pos
	if to.length() <= run.arrive:
		m.vel = Vector2.ZERO
		return
	var step: Vector2 = to.normalized() * minf(run.speed * params.dt, to.length())
	m.pos += step
	m.vel = step / params.dt


static func nearest_to_segment(s: Dictionary, from: Vector2, to: Vector2) -> float:
	var best := INF
	for d in s.defenders:
		if d.stunnedTicks <= 0:
			best = minf(best, V.dist_point_segment(d.pos, from, to))
	return best


## Il posto migliore: linea di passaggio libera, specchio della porta libero, lontano dai
## difensori, né addosso al giocatore né fuori portata, dentro il raggio di tiro.
static func best_spot(s: Dictionary, params: Dictionary) -> Vector2:
	var m = s.mate
	var run = params.mate.run
	var f = params.field
	var goal := Vector2(0, f.goalLineY)
	var best: Vector2 = m.pos
	var best_score := -INF
	var x: float = -f.halfWidth + run.sideMargin
	while x <= f.halfWidth - run.sideMargin:
		var y: float = f.goalLineY - run.deepest
		while y <= f.goalLineY - run.nearest:
			var c := Vector2(x, y)
			var score := 0.0
			if nearest_to_segment(s, s.ball.pos, c) <= params.pass.interceptRadius + run.laneSlack:
				score -= run.laneCost
			if nearest_to_segment(s, c, goal) <= params.defender.blockRadius + run.laneSlack:
				score -= run.shotCost
			var free := INF
			for d in s.defenders:
				free = minf(free, c.distance_to(d.pos))
			score += minf(free, run.freeCap) * run.freeGain
			var dp: float = c.distance_to(s.player.pos)
			score -= maxf(0.0, run.minFromPlayer - dp) * run.crowdCost
			score -= maxf(0.0, dp - run.maxFromPlayer) * run.farCost
			score -= maxf(0.0, c.distance_to(goal) - params.mate.shootRange * run.rangeShare) * run.rangeCost
			score -= c.distance_to(m.pos) * run.travelCost
			if m.has("runTo") and c.distance_to(m.runTo) < 0.1:
				score += run.stay
			if score > best_score:
				best_score = score
				best = c
			y += run.grid
		x += run.grid
	return best


static func step_mate_hold(s: Dictionary, params: Dictionary) -> void:
	var m = s.mate
	m.holdTicks = max(0, m.holdTicks - 1)
	if m.holdTicks > 0 or m.has("kick"):
		return
	# Solo della prova Godot: se il giocatore è messo meglio davanti alla porta, gliela ridà.
	var goal := Vector2(0, params.field.goalLineY)
	var better: bool = params.mate.has("run") and s.player.pos.distance_to(goal) + params.mate.run.returnEdge < m.pos.distance_to(goal)
	if better and not Pass.pass_lane_blocked(s, s.ball.pos, s.player.pos, params):
		m.recalled = true
	if not m.recalled:
		var aim = mate_aim(s, params)
		if mate_shot_free(s, aim, params):
			var total = params.mate.windupTicks
			m.kick = {"phase": "windup", "ticksLeft": total, "total": total, "aim": aim, "power": params.mate.shotPower}
			s.events.append({"type": "windup", "by": "mate"})
			return
	var speed = Pass.pass_speed(params.mate.passing, params)
	var target = Pass.lead_target(s.ball.pos, s.player, speed, params)
	if Pass.pass_lane_blocked(s, s.ball.pos, target, params):
		return
	s.ball.owner = "none"
	s.ball.lastBy = "mate"
	m.recalled = false
	s.ball.vel = V.scale(V.norm(V.sub(target, s.ball.pos)), speed)
	s.ball.pass = {"from": "mate", "target": target, "laneBlockedAtStart": Pass.pass_lane_blocked(s, s.ball.pos, target, params)}
	s.events.append({"type": "pass"})
