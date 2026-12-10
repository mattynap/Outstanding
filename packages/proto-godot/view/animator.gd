class_name Animator
extends RefCounted
## Sceglie il fotogramma dallo stato reale del corpo, un tick alla volta (view/animator.ts).
## L'atlante è quello esportato dal prototipo: 94 fotogrammi per direzione, 32 per riga.

const FRAME_W := 32
const FRAME_H := 40
const ANCHOR := Vector2(16, 37)
const RUN_PHASES := 12
const IDLE_FRAMES := 4
const KICK_FRAMES := 6
const KICK_CONTACT := 3
const PER_DIR := 94
const COLS := 32
## Pixel percorsi in un ciclo di due passi.
const RUN_CYCLE_PX := {"jog": 20.0, "run": 32.0}

const MOVE_MIN := 0.1
const RUN_FROM := 3.5
const ACC_SMOOTH := 12.0
const ACC_CLAMP := 40.0
const LEAN_ACC := [1.5, 6.0]
const BRAKE_ENTER := -6.0
const BRAKE_EXIT := -1.0
const BRAKE_LEVELS := [4.0, 2.0]
const IDLE_FRAME_S := 0.45


static func init_anim(dir := 0) -> Dictionary:
	return {
		"speed": 0.0,
		"accel": 0.0,
		"phase": 0.0,
		"idleTime": 0.0,
		"braking": false,
		"frame": {"pose": "idle", "dir": dir, "index": 0},
	}


## Angolo in senso orario dal «verso la porta» (y+ del campo).
static func _heading(v: Vector2) -> float:
	return atan2(v.x, v.y)


static func dir_sector(facing: Vector2) -> int:
	return posmod(roundi(_heading(facing) / (PI / 4.0)), 8)


## cycle: metri percorsi in un ciclo per andatura; kick: gesto in corso o dizionario vuoto.
static func step_anim(
	a: Dictionary, vel: Vector2, facing: Vector2, kick: Dictionary, dt: float, cycle: Dictionary
) -> Dictionary:
	var speed := vel.length()
	var raw := clampf((speed - a.speed) / dt, -ACC_CLAMP, ACC_CLAMP)
	var accel: float = a.accel + (raw - a.accel) * minf(1.0, dt * ACC_SMOOTH)
	var dir := dir_sector(facing)
	var moving := speed > 1e-6
	var slowing: bool = speed <= a.speed
	var braking: bool = (
		moving and slowing and (accel < BRAKE_EXIT if a.braking else accel < BRAKE_ENTER)
	)
	var out := {"speed": speed, "accel": accel, "phase": a.phase, "idleTime": 0.0, "braking": braking}

	if not kick.is_empty():
		out.braking = false
		out.frame = _kick_frame(kick, dir)
		return out
	if braking:
		var level := 0 if speed > BRAKE_LEVELS[0] else (1 if speed > BRAKE_LEVELS[1] else 2)
		var rel := _heading(vel) - _heading(facing)
		out.frame = {
			"pose": "brake", "dir": dir, "skid": posmod(roundi(rel / (PI / 2.0)), 4), "level": level
		}
		return out
	if speed < MOVE_MIN:
		var idle_time: float = a.idleTime + dt if a.frame.pose == "idle" else 0.0
		out.idleTime = idle_time
		out.frame = {"pose": "idle", "dir": dir, "index": int(idle_time / IDLE_FRAME_S) % IDLE_FRAMES}
		return out
	var gait := "jog" if speed < RUN_FROM else "run"
	# La fase avanza con la distanza: il piede in appoggio resta fermo sul prato.
	var phase := fposmod(a.phase + (speed * dt) / cycle[gait], 1.0)
	var lean := 2 if accel > LEAN_ACC[1] else (1 if accel > LEAN_ACC[0] else 0)
	out.phase = phase
	out.frame = {
		"pose": "run", "dir": dir, "gait": gait, "lean": lean,
		"index": int(phase * RUN_PHASES) % RUN_PHASES,
	}
	return out


## Il fotogramma del contatto compare nel tick in cui la palla parte, mai prima.
static func _kick_frame(k: Dictionary, dir: int) -> Dictionary:
	var done: int = maxi(0, int(k.total) - int(k.ticksLeft))
	var total: int = maxi(1, int(k.total))
	var p := clampf(k.get("power", 1.0), 0.0, 1.0)
	var back := roundi(p * (KICK_CONTACT - 1))
	var follow := KICK_CONTACT + roundi(p * (KICK_FRAMES - 1 - KICK_CONTACT))
	if k.phase == "windup":
		return {"pose": "kick", "dir": dir, "index": mini(back, done * KICK_CONTACT / total)}
	var after := KICK_FRAMES - KICK_CONTACT
	return {"pose": "kick", "dir": dir, "index": mini(follow, KICK_CONTACT + done * after / total)}


## Rettangolo del fotogramma nell'atlante, nell'ordine di allFrames() di sprites/atlas.ts.
static func frame_rect(f: Dictionary) -> Rect2:
	var local := 0
	match f.pose:
		"idle":
			local = f.index
		"run":
			local = 4 + (0 if f.gait == "jog" else 36) + f.lean * 12 + f.index
		"brake":
			local = 76 + f.skid * 3 + f.level
		"kick":
			local = 88 + f.index
	var i: int = f.dir * PER_DIR + local
	return Rect2((i % COLS) * FRAME_W, (i / COLS) * FRAME_H, FRAME_W, FRAME_H)


## Sprite di un calciatore con l'ancora ai piedi.
static func make_sprite(texture: Texture2D) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = texture
	s.centered = false
	s.offset = -ANCHOR
	s.region_enabled = true
	s.region_rect = frame_rect(init_anim().frame)
	return s
