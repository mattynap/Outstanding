extends RefCounted
class_name SimAction

const V = preload("res://sim/sim_vec.gd")
const Movement = preload("res://sim/sim_movement.gd")
const Defender = preload("res://sim/sim_defender.gd")
const Dribble = preload("res://sim/sim_dribble.gd")
const Loose = preload("res://sim/sim_loose.gd")
const Possession = preload("res://sim/sim_possession.gd")
const Shot = preload("res://sim/sim_shot.gd")
const Pass = preload("res://sim/sim_pass.gd")
const Mate = preload("res://sim/sim_mate.gd")
const INITIAL_SKILLS = {"shooting": 40, "dribbling": 40, "passing": 40, "control": 40}

static func create_action(setup: Dictionary, skills: Dictionary, params: Dictionary) -> Dictionary:
	var facing = Vector2(0, 1)
	var to_player: Vector2 = V.sub(setup.player, setup.mate)
	var defenders: Array = []
	for pos in setup.defenders:
		defenders.append({"pos": pos, "vel": Vector2.ZERO, "stunnedTicks": 0, "pressTicks": 0, "tackleTicks": 0})
	return {
		"tick": 0,
		"skills": skills.duplicate(true),
		"player": {"pos": setup.player, "vel": Vector2.ZERO, "facing": facing, "dribbleTicks": 0, "dribbleCooldown": 0},
		"ball": {"pos": V.add(setup.player, V.scale(facing, ball_offset(skills, params))), "vel": Vector2.ZERO, "owner": "player", "lastBy": "player"},
		"mate": {"pos": setup.mate, "vel": Vector2.ZERO, "holdTicks": 0, "recalled": false, "facing": V.norm(to_player) if V.len(to_player) > 0 else Vector2(0, -1)},
		"keeper": {"pos": Vector2(0, params.field.goalLineY), "vel": Vector2.ZERO, "reactTicks": 0},
		"defenders": defenders,
		"events": [],
	}

static func ball_offset(skills: Dictionary, params: Dictionary) -> float:
	return V.lerp(params.control.ballOffsetAt0, params.control.ballOffsetAt100, skills.control / 100.0)

static func step(state: Dictionary, input: Dictionary, params: Dictionary) -> Dictionary:
	var s: Dictionary = state.duplicate(true)
	if s.has("outcome"):
		return s
	var dt: float = params.dt
	s.tick += 1
	s.events = []
	if input.get("pass", false) and (s.ball.owner == "mate" or s.ball.get("pass", {}).get("from") == "player"):
		s.mate.recalled = true
	var rates = Movement.body_rates(s, params)
	var pending: Dictionary = s.player.get("kick", {})
	if (pending.get("ticksLeft", 0) <= 0 if pending.get("phase") == "recover" else not pending.is_empty() and s.ball.owner != "player"):
		s.player.erase("kick")
	if not s.player.has("kick") and s.ball.owner == "player" and (input.has("shoot") or input.get("pass", false)):
		if input.has("shoot"):
			var total = Shot.kick_windup_ticks(s.skills.shooting, params)
			s.player.kick = {"kind": "shot", "phase": "windup", "ticksLeft": total + 1, "total": total, "shot": input.shoot.duplicate(true)}
		else:
			var total = Pass.pass_windup_ticks(s.skills.passing, params)
			var target: Vector2 = s.mate.pos
			if params.mate.has("run"):
				# Compagno in corsa: la palla va dove sarà, non dove sta.
				target = Pass.lead_target(s.ball.pos, s.mate, Pass.pass_speed(s.skills.passing, params), params)
			var blocked = Pass.pass_lane_blocked(s, s.ball.pos, target, params)
			s.player.kick = {"kind": "pass", "phase": "windup", "ticksLeft": total + 1, "total": total, "target": target, "laneBlocked": blocked}
		s.events.append({"type": "windup", "by": "player"})
		if s.player.dribbleTicks > 0:
			s.player.dribbleTicks = 0
			s.player.dribbleCooldown = params.player.dribbleCooldownTicks
	var kick: Dictionary = s.player.get("kick", {})
	if s.player.dribbleTicks > 0:
		s.player.dribbleTicks -= 1
		if s.player.dribbleTicks == 0:
			s.player.dribbleCooldown = params.player.dribbleCooldownTicks
	elif s.player.dribbleCooldown > 0:
		s.player.dribbleCooldown -= 1
	var ready: bool = s.player.dribbleTicks == 0 and s.player.dribbleCooldown == 0
	if input.get("dribble", false) and ready and kick.is_empty() and s.ball.owner == "player":
		Dribble.start_dribble(s, input.move, params)
	var bursting: bool = s.player.dribbleTicks > 0
	var move: Vector2 = Vector2.ZERO if not kick.is_empty() else input.move
	var aim: Vector2 = Vector2.ZERO
	if not kick.is_empty():
		aim = kick.shot.dir if kick.kind == "shot" else V.sub(kick.target, s.player.pos)
	var look: Vector2 = aim if kick.get("phase") == "windup" else (s.player.vel if bursting else move)
	if not bursting:
		s.player.vel = Movement.steer_velocity(s.player.vel, move, rates, params.player.speed, dt)
	s.player.facing = Movement.turn_facing(s.player.facing, look, rates.faceRate, dt)
	s.player.pos = V.add(s.player.pos, V.scale(s.player.vel, dt))

	if s.ball.owner == "player":
		var foot: Vector2 = V.add(s.player.pos, V.scale(s.player.facing, ball_offset(s.skills, params)))
		var f: Dictionary = params.field
		var from: Vector2 = s.ball.pos
		var crossed: bool = from.y <= f.goalLineY and foot.y > f.goalLineY
		var t_line: float = (f.goalLineY - from.y) / (foot.y - from.y) if crossed else 1.0
		var keeper_pos = Vector2(keeper_next_x(s.keeper.pos.x, from.x, params), s.keeper.pos.y)
		var t_keeper = Shot.segment_circle_entry(keeper_pos, params.keeper.reach, from, foot)
		if t_keeper != null and t_keeper <= t_line:
			s.ball.pos = Shot.point_at(from, foot, t_keeper)
			s.ball.vel = Vector2.ZERO
			Possession.close_action(s, "saved", "carried_saved")
			s.events.append({"type": "save"})
			return s
		if Shot.out_of_field(foot, params):
			var cross_x: float = from.x + (foot.x - from.x) * t_line
			var in_goal: bool = crossed and absf(cross_x) < f.goalHalfWidth
			s.ball.pos = foot
			s.ball.vel = Vector2.ZERO
			Possession.close_action(s, "goal" if in_goal else "lost", "goal_carried" if in_goal else "carried_out")
			return s

	if not kick.is_empty():
		kick.ticksLeft -= 1
		if kick.ticksLeft <= 0:
			if kick.phase == "windup":
				s.ball.pos = V.add(s.player.pos, V.scale(s.player.facing, ball_offset(s.skills, params)))
				s.ball.owner = "none"
				s.ball.lastBy = "player"
				if kick.kind == "shot":
					var speed = Shot.shot_speed(kick.shot.power, params)
					s.ball.shot = {"speed": speed}
					s.ball.shotBy = "player"
					s.ball.vel = V.scale(V.norm(Shot.shot_direction(kick.shot, s.skills.shooting, params)), speed)
					s.keeper.reactTicks = params.keeper.reactionTicks
					s.events.append({"type": "shot", "by": "player"})
				else:
					var dir = V.norm(V.sub(kick.target, s.ball.pos))
					s.ball.vel = V.scale(dir, Pass.pass_speed(s.skills.passing, params))
					s.ball.pass = {"from": "player", "target": kick.target, "laneBlockedAtStart": kick.laneBlocked}
					s.events.append({"type": "pass"})
				var total: int = params.shot.recoverTicks if kick.kind == "shot" else params.pass.recoverTicks
				s.player.kick = kick.duplicate(true)
				s.player.kick.merge({"phase": "recover", "ticksLeft": total, "total": total}, true)
			elif kick.total > 0:
				s.player.erase("kick")

	if params.mate.has("run"):
		Mate.step_mate_move(s, params)
	Mate.step_mate_kick(s, params)
	update_keeper(s, params)
	if s.ball.owner == "player":
		s.ball.vel = s.player.vel
		s.ball.pos = V.add(s.player.pos, V.scale(s.player.facing, ball_offset(s.skills, params)))
	elif s.ball.owner == "mate":
		Mate.place_mate_ball(s, params)
	var defenders: Array = []
	for d in s.defenders:
		defenders.append(Defender.update_defender(d, s, params))
	s.defenders = defenders
	Defender.resolve_tackles(s, params)
	if s.has("outcome") or s.ball.owner == "player":
		pass
	elif s.ball.owner == "mate":
		Mate.step_mate_hold(s, params)
	elif s.ball.has("pass"):
		Pass.step_pass_ball(s, params)
	elif s.ball.has("shot"):
		var from: Vector2 = s.ball.pos
		var to: Vector2 = V.add(from, V.scale(s.ball.vel, dt))
		var contact = Shot.first_ball_contact(s, from, to, params)
		if contact != null:
			var at = Shot.point_at(from, to, contact.t)
			s.ball.pos = at
			var kind: String = contact.kind
			if kind == "post":
				var post: Vector2 = Shot.post_centres(params)[contact.get("index", 0)]
				s.ball.vel = Shot.bounce_off_post(s.ball.vel, at, post, params)
				s.ball.erase("shot")
				s.ball.loose = {"from": "post"}
				s.events.append({"type": "post"})
			elif kind == "keeper" and not Shot.keeper_holds(s.ball.vel, at, s.keeper.pos, params):
				s.events.append({"type": "parry", "speed": V.len(s.ball.vel)})
				s.ball.vel = Shot.parry_off_keeper(s.ball.vel, at, s.keeper, params)
				s.ball.erase("shot")
				s.ball.loose = {"from": "keeper"}
			else:
				var end = Shot.shot_outcome(kind, at, s.ball.vel, params)
				Possession.close_action(s, end.kind, end.cause)
				s.ball.vel = Vector2.ZERO
				if kind == "keeper":
					s.events.append({"type": "save"})
		else:
			s.ball.pos = to
	elif s.ball.has("loose"):
		Loose.step_loose_ball(s, params)
	Defender.recover_defenders(s)
	if not s.has("outcome") and s.tick >= params.maxTicks:
		Possession.close_action(s, "timeout", "time_up")
	return s

static func keeper_next_x(x: float, target_x: float, params: Dictionary) -> float:
	var half: float = params.field.goalHalfWidth
	var max_step: float = params.keeper.speed * params.dt
	return x + clampf(clampf(target_x, -half, half) - x, -max_step, max_step)

static func update_keeper(s: Dictionary, params: Dictionary) -> void:
	var k: Dictionary = s.keeper
	var target_x: float
	if s.ball.has("shot"):
		if k.reactTicks > 0:
			k.reactTicks -= 1
			k.vel = Vector2.ZERO
			return
		var crossing = Shot.line_crossing_x(s.ball.pos, s.ball.vel, params.field.goalLineY)
		target_x = k.pos.x if crossing == null else crossing
	else:
		target_x = s.ball.pos.x
	var dx: float = keeper_next_x(k.pos.x, target_x, params) - k.pos.x
	k.vel = Vector2(dx / params.dt, 0)
	k.pos = Vector2(k.pos.x + dx, params.field.goalLineY)
