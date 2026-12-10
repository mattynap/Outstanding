extends SceneTree

const Action = preload("res://sim/sim_action.gd")
const Challenge = preload("res://sim/sim_challenge.gd")
const Params = preload("res://sim/sim_params.gd")

func decode(value: Variant) -> Variant:
	if value is Dictionary:
		if value.size() == 2 and value.has("x") and value.has("y"):
			return Vector2(value.x, value.y)
		var result: Dictionary = {}
		for key in value:
			result[key] = decode(value[key])
		return result
	if value is Array:
		return value.map(decode)
	return value

func fail_at(name_: String, tick: int, reason: String) -> void:
	print("PARITY FAIL %s tick %d: %s" % [name_, tick, reason])
	quit(1)

func _initialize() -> void:
	var file = FileAccess.open("res://test/traces.json", FileAccess.READ)
	if file == null:
		fail_at("traces", 0, "file assente")
		return
	var data = JSON.parse_string(file.get_as_text())
	if not data is Dictionary or not data.get("traces") is Array or data.traces.size() < 12:
		fail_at("traces", 0, "formato o numero tracce non valido")
		return
	var params = Params.defaults()
	var contract_failure = compare_contracts(decode(data.contracts), params)
	if not contract_failure.is_empty():
		fail_at("contracts", 0, contract_failure)
		return
	print("CONTRACT OK params, scenari, sfide, famiglie")
	var passed = 0
	for raw in data.traces:
		var failure = compare_trace(raw, params)
		if failure.is_empty():
			passed += 1
			print("PASS %s (%d tick)" % [raw.name, raw.inputs.size()])
		else:
			print("FAIL %s %s" % [raw.name, failure])
	if passed == data.traces.size():
		print("PARITY OK %d/%d" % [passed, data.traces.size()])
		quit(0)
	else:
		print("PARITY FAIL %d/%d" % [passed, data.traces.size()])
		quit(1)

func compare_trace(raw: Dictionary, params: Dictionary) -> String:
	var trace = decode(raw)
	var state = Action.create_action(trace.setup, trace.skills, params)
	for i in range(trace.inputs.size()):
		var original = state
		var previous = state.duplicate(true)
		state = Action.step(state, trace.inputs[i], params)
		if original != previous:
			return "tick %d: %s" % [i + 1, "step ha modificato lo stato in ingresso"]
		var expected = trace.ticks[i]
		if state.ball.owner != expected.owner:
			return "tick %d: %s" % [i + 1, "ball.owner: %s != %s" % [state.ball.owner, expected.owner]]
		for who in ["player", "ball", "mate", "keeper"]:
			if state[who].pos.distance_to(expected[who]) > 0.02:
				return "tick %d: %s" % [i + 1, "%s: %s != %s" % [who, state[who].pos, expected[who]]]
		if state.defenders.size() != expected.defenders.size():
			return "tick %d: %s" % [i + 1, "numero difensori"]
		for d in range(state.defenders.size()):
			if state.defenders[d].pos.distance_to(expected.defenders[d]) > 0.02:
				return "tick %d: %s" % [i + 1, "defender %d" % d]
		if state.has("outcome") and i != trace.inputs.size() - 1:
			return "tick %d: %s" % [i + 1, "outcome anticipato"]
	if state.get("outcome", {}) != trace.outcome:
		return "tick %d: %s" % [state.tick, "outcome: %s != %s" % [state.get("outcome"), trace.outcome]]
	return ""

func compare_contracts(contracts: Dictionary, params: Dictionary) -> String:
	if not same_value(params, contracts.params):
		return "parametri diversi dal TypeScript"
	if not same_value(Params.EXTRA_DEFENDERS, contracts.extras):
		return "difensori extra diversi dal TypeScript"
	for item in contracts.scenarios:
		if not same_value(Params.scenarios_with(item.count), item.value):
			return "scenarios_with(%d)" % item.count
	if Params.scenarios_with(2, []) != []:
		return "scenari base vuoti"
	for item in contracts.families:
		if Challenge.family_of(item.cause) != item.family:
			return "family_of(%s)" % item.cause
	for item in contracts.challenges:
		var state = Challenge.create_challenge(item.round)
		for i in range(item.commands.size()):
			var command: Dictionary = item.commands[i]
			match command.kind:
				"start": state = Challenge.start_challenge(state)
				"record": state = Challenge.record_outcome(state, command.outcome, params)
				"advance": state = Challenge.advance_transition(state, command.ms, params)
				"skip": state = Challenge.skip_transition(state, params)
			var actual = {"state": state, "summary": Challenge.summarize(state, params), "points": Challenge.points(state), "scenario": Challenge.current_scenario(state, params)}
			if not same_value(actual, item.expected[i]):
				return "sfida %d comando %d" % [item.round, i]
	return ""

func same_value(actual: Variant, expected: Variant) -> bool:
	if (actual is int or actual is float) and (expected is int or expected is float):
		return float(actual) == float(expected)
	if actual is Dictionary and expected is Dictionary:
		if actual.size() != expected.size():
			return false
		for key in actual:
			if not expected.has(key) or not same_value(actual[key], expected[key]):
				return false
		return true
	if actual is Array and expected is Array:
		if actual.size() != expected.size():
			return false
		for i in range(actual.size()):
			if not same_value(actual[i], expected[i]):
				return false
		return true
	return actual == expected
