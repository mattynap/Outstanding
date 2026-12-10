extends RefCounted
class_name SimParams

const EXTRA_DEFENDERS = {
	"counter": [Vector2(5, 20), Vector2(0, 23)],
	"wing": [Vector2(-1.5, 26), Vector2(-5.5, 25)],
	"between": [Vector2(-6, 19), Vector2(0, 23.5)],
	"longshot": [Vector2(-7.5, 21.5), Vector2(1, 24.5)],
	"box": [Vector2(-3, 24.5), Vector2(1, 27.5)]
}

static func defaults() -> Dictionary:
	return {
		"dt": 0.016666666666666666,
		"maxTicks": 900,
		"maxStepsPerFrame": 5,
		"field": {
			"halfWidth": 20,
			"goalLineY": 30,
			"goalHalfWidth": 2.5,
			"postRadius": 0.12
		},
		"player": {
			"speed": 6,
			"dribbleBurstSpeed": 9,
			"dribbleBurstTicks": 18,
			"dribbleCooldownTicks": 40
		},
		"body": {
			"withBall": {
				"accelAt0": 14,
				"accelAt100": 28,
				"brakeAt0": 18,
				"brakeAt100": 36,
				"turnAt0": 12,
				"turnAt100": 30,
				"faceRateAt0": 6,
				"faceRateAt100": 14
			},
			"free": {
				"accel": 26,
				"brake": 32,
				"turn": 26,
				"faceRate": 14
			}
		},
		"control": {
			"looseTakeSpeed": 3,
			"ballOffsetAt0": 1.4,
			"ballOffsetAt100": 0.6,
			"ballFarThreshold": 1
		},
		"shot": {
			"minSpeed": 8,
			"maxSpeed": 26,
			"weakSpeed": 11,
			"maxScatterRad": 0.35,
			"skillScatterReduction": 0.8,
			"windupTicksAt0": 14,
			"windupTicksAt100": 7,
			"recoverTicks": 16
		},
		"rebound": {
			"postRestitution": 0.6,
			"decel": 16
		},
		"keeper": {
			"speed": 3,
			"reach": 0.9,
			"reactionTicks": 8,
			"holdRadius": 0.45,
			"holdSpeed": 14,
			"parryRestitution": 0.6
		},
		"defender": {
			"speed": 5.2,
			"pressDistance": 2.2,
			"closeInAfterTicks": 30,
			"tackleRange": 0.9,
			"tackleDelayTicks": 14,
			"recoverTicks": 45,
			"tackleKickMinSpeed": 6,
			"tackleKickGain": 1.2,
			"tackleRecoverTicks": 12,
			"blockRadius": 0.5,
			"pressTolerance": 0.3,
			"bodyRadius": 0.5,
			"shieldAngleDegAt0": 110,
			"shieldAngleDegAt100": 60
		},
		"dribble": {
			"engageNear": 1,
			"engageFarAt0": 2,
			"engageFarAt100": 3.2,
			"blameWindowTicks": 60
		},
		"pass": {
			"speedAt0": 10,
			"speedAt100": 18,
			"interceptRadius": 0.8,
			"receiveRadiusAt0": 0.6,
			"receiveRadiusAt100": 1.2,
			"mateHoldTicks": 30,
			"mateBallOffset": 0.6,
			"looseDecel": 16,
			"windupTicksAt0": 8,
			"windupTicksAt100": 4,
			"recoverTicks": 10
		},
		"mate": {
			"passing": 40,
			"shootRange": 15,
			"aimMargin": 0.5,
			"shotPower": 0.7,
			"windupTicks": 18
		},
		"challenge": {
			"target": 3,
			"skill": 40,
			"transitionMs": 1500,
			"scenarios": [{
				"id": "counter",
				"setup": {
					"player": Vector2(0, 4),
					"mate": Vector2(6, 18),
					"defenders": [Vector2(0, 16)]
				}
			}, {
				"id": "wing",
				"setup": {
					"player": Vector2(-15, 16),
					"mate": Vector2(-2, 24),
					"defenders": [Vector2(-11, 20)]
				}
			}, {
				"id": "between",
				"setup": {
					"player": Vector2(0, 12),
					"mate": Vector2(-7, 17),
					"defenders": [Vector2(0, 17)]
				}
			}, {
				"id": "longshot",
				"setup": {
					"player": Vector2(3, 9),
					"mate": Vector2(-9, 20),
					"defenders": [Vector2(2, 19)]
				}
			}, {
				"id": "box",
				"setup": {
					"player": Vector2(4, 21),
					"mate": Vector2(-4, 23),
					"defenders": [Vector2(2, 25)]
				}
			}],
			"secondScenarios": [{
				"id": "counter",
				"setup": {
					"player": Vector2(0, 4),
					"mate": Vector2(6, 18),
					"defenders": [Vector2(0, 16), Vector2(5, 20)]
				}
			}, {
				"id": "wing",
				"setup": {
					"player": Vector2(-15, 16),
					"mate": Vector2(-2, 24),
					"defenders": [Vector2(-11, 20), Vector2(-1.5, 26)]
				}
			}, {
				"id": "between",
				"setup": {
					"player": Vector2(0, 12),
					"mate": Vector2(-7, 17),
					"defenders": [Vector2(0, 17), Vector2(-6, 19)]
				}
			}, {
				"id": "longshot",
				"setup": {
					"player": Vector2(3, 9),
					"mate": Vector2(-9, 20),
					"defenders": [Vector2(2, 19), Vector2(-7.5, 21.5)]
				}
			}, {
				"id": "box",
				"setup": {
					"player": Vector2(4, 21),
					"mate": Vector2(-4, 23),
					"defenders": [Vector2(2, 25), Vector2(-3, 24.5)]
				}
			}]
		}
	}

static func scenarios_with(count: int, base: Variant = null) -> Array:
	if base == null:
		base = defaults().challenge.scenarios
	var result: Array = []
	for scenario in base:
		var item: Dictionary = scenario.duplicate(true)
		var defenders: Array = scenario.setup.defenders.slice(0, 1)
		defenders.append_array(EXTRA_DEFENDERS[scenario.id].slice(0, maxi(0, count - 1)))
		item.setup.defenders = defenders
		result.append(item)
	return result
