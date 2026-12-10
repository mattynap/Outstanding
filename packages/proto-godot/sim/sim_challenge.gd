class_name SimChallenge
extends RefCounted

const Params = preload("res://sim/sim_params.gd")
const OBSTACLE_FAMILIES = {
	"shot": ["shot_wide_left", "shot_wide_right", "shot_post", "shot_saved", "parried_out", "shot_too_weak", "shot_blocked", "shot_backward"],
	"dribble": ["dribble_early", "dribble_late"],
	"pass": ["pass_lane_blocked", "pass_slow", "pass_out", "return_missed", "return_intercepted"],
	"possession": ["tackled_ball_far", "tackled_closed_down", "tackled_out", "carried_out", "carried_saved", "mate_tackled"],
	"loose": ["loose_ball_lost", "rebound_saved"],
	"time": ["time_up"],
}
const FAMILY_ORDER = ["shot", "dribble", "pass", "possession", "loose", "time"]

static func create_challenge(round: int = 0) -> Dictionary:
	return {"round": round, "phase": "intro", "index": 0, "results": [], "transitionMsLeft": 0}

static func scenarios_of(c: Dictionary, params: Dictionary = {}) -> Array:
	if params.is_empty():
		params = Params.defaults()
	return params.challenge.secondScenarios if c.round == 1 else params.challenge.scenarios

static func start_challenge(c: Dictionary) -> Dictionary:
	if c.phase != "intro":
		return c
	var next = c.duplicate()
	next.phase = "action"
	return next

static func record_outcome(c: Dictionary, o: Dictionary, params: Dictionary = {}) -> Dictionary:
	if c.phase != "action":
		return c
	if params.is_empty():
		params = Params.defaults()
	var next = c.duplicate()
	next.phase = "transition"
	next.results = c.results.duplicate()
	next.results.append(o)
	next.transitionMsLeft = params.challenge.transitionMs
	return next

static func skip_transition(c: Dictionary, params: Dictionary = {}) -> Dictionary:
	if c.phase != "transition":
		return c
	var done = c.results.size() >= scenarios_of(c, params).size()
	var next = c.duplicate()
	next.phase = "summary" if done else "action"
	next.transitionMsLeft = 0
	if not done:
		next.index = c.index + 1
	return next

static func advance_transition(c: Dictionary, ms: float, params: Dictionary = {}) -> Dictionary:
	if c.phase != "transition" or not (ms > 0):
		return c
	var left = c.transitionMsLeft - ms
	if left <= 0:
		return skip_transition(c, params)
	var next = c.duplicate()
	next.transitionMsLeft = left
	return next

static func points(c: Dictionary) -> int:
	var result = 0
	for outcome in c.results:
		if outcome.kind == "goal":
			result += 1
	return result

static func current_scenario(c: Dictionary, params: Dictionary = {}) -> Dictionary:
	var list = scenarios_of(c, params)
	return list[min(c.index, list.size() - 1)]

static func family_of(cause: String) -> Variant:
	for family in FAMILY_ORDER:
		if cause in OBSTACLE_FAMILIES[family]:
			return family
	return null

static func summarize(c: Dictionary, params: Dictionary = {}) -> Dictionary:
	if params.is_empty():
		params = Params.defaults()
	var goal_count = 0
	var mate_goals = 0
	var assists = 0
	var counts: Dictionary = {}
	var rows: Array = []
	var scenarios = scenarios_of(c, params)
	for i in range(c.results.size()):
		var outcome: Dictionary = c.results[i]
		var is_goal = outcome.kind == "goal"
		if is_goal:
			goal_count += 1
			if outcome.get("scorer") == "mate":
				mate_goals += 1
			if outcome.get("assist", false):
				assists += 1
		else:
			var family = family_of(outcome.cause)
			if family != null:
				counts[family] = counts.get(family, 0) + 1
		rows.append({"scenario": scenarios[i].id, "outcome": outcome, "point": is_goal})
	var top = 0
	for count in counts.values():
		top = max(top, count)
	var obstacles: Array = []
	for family in FAMILY_ORDER:
		if top > 0 and counts.get(family) == top:
			obstacles.append(family)
	return {"won": goal_count >= params.challenge.target, "points": goal_count, "ownGoals": goal_count - mate_goals, "mateGoals": mate_goals, "assists": assists, "rows": rows, "obstacles": obstacles}
