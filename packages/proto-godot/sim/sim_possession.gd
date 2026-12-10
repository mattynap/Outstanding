class_name SimPossession
extends RefCounted

const SHOT_CAUSES = ["goal", "goal_post", "goal_parried", "shot_wide_left", "shot_wide_right", "shot_post", "shot_saved", "rebound_saved", "parried_out", "shot_too_weak", "shot_blocked", "shot_backward"]

static func take_ball(s: Dictionary, who: String, params: Dictionary) -> void:
	var from_my_pass = s.ball.get("pass", {}).get("from") == "player"
	s.ball.owner = who
	s.ball.lastBy = who
	for key in ["pass", "shot", "loose", "shotBy"]:
		s.ball.erase(key)
	if who == "mate":
		s.mate.holdTicks = params["pass"].mateHoldTicks
		s.mate.erase("kick")
		if from_my_pass:
			s.ball.served = true
	else:
		s.ball.erase("served")
		s.mate.recalled = false

static func close_action(s: Dictionary, kind: String, cause: String) -> void:
	var outcome = {"kind": kind, "cause": cause}
	if kind == "goal":
		outcome.scorer = s.ball.lastBy
		if outcome.scorer == "mate" and s.ball.get("served", false):
			outcome.assist = true
	if cause in SHOT_CAUSES and s.ball.get("shotBy", "") != "":
		outcome.shotBy = s.ball.shotBy
	s.outcome = outcome
	s.mate.recalled = false
