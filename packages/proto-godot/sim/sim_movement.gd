class_name SimMovement
extends RefCounted

const V = preload("res://sim/sim_vec.gd")

static func body_rates(s: Dictionary, params: Dictionary) -> Dictionary:
	if s.ball.owner != "player":
		return params.body.free
	var b = params.body.withBall
	var d = s.skills.dribbling / 100.0
	var c = s.skills.control / 100.0
	return {
		"accel": V.lerp(b.accelAt0, b.accelAt100, d),
		"brake": V.lerp(b.brakeAt0, b.brakeAt100, c),
		"turn": V.lerp(b.turnAt0, b.turnAt100, c),
		"faceRate": V.lerp(b.faceRateAt0, b.faceRateAt100, c),
	}

static func steer_velocity(vel: Vector2, move: Vector2, r: Dictionary, top_speed: float, dt: float) -> Vector2:
	var target = V.scale(V.clamp_len(safe_move(move), 1.0), top_speed)
	var sp = V.len(vel)
	if sp < 1e-9:
		return V.clamp_len(target, r.accel * dt)
	var u = V.scale(vel, 1.0 / sp)
	var n = Vector2(-u.y, u.x)
	var t_along = V.dot(target, u)
	var along = min(t_along, sp + r.accel * dt) if t_along > sp else max(max(t_along, 0.0), sp - r.brake * dt)
	var perp = V.clamp(V.dot(target, n), -r.turn * dt, r.turn * dt)
	var cap = max(top_speed, sp - r.brake * dt)
	var next = V.clamp_len(V.add(V.scale(u, along), V.scale(n, perp)), cap)
	return Vector2.ZERO if V.len(next) < 1e-9 else next

static func safe_move(move: Vector2) -> Vector2:
	return move if is_finite(move.x) and is_finite(move.y) else Vector2.ZERO

static func turn_facing(facing: Vector2, move: Vector2, rate: float, dt: float) -> Vector2:
	move = safe_move(move)
	if V.len(move) < 1e-9:
		return facing
	var start = atan2(facing.y, facing.x)
	var diff = atan2(move.y, move.x) - start
	diff = atan2(sin(diff), cos(diff))
	var a = start + V.clamp(diff, -rate * dt, rate * dt)
	return Vector2(cos(a), sin(a))
