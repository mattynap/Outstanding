extends SceneTree
## Controllo di bilanciamento della scala: stampa una riga per tappa e fallisce se i numeri
## escono dai bersagli. Uso: godot --headless --path . --script res://test/career_check.gd

## Una seduta di allenamento non deve costare più di questa quota del primo premio del livello.
const TRAIN_SHARE_MAX := 0.5
## Le scarpe meno care di un livello si comprano entro questo numero di prime vittorie nel livello.
const BOOTS_WINS_MAX := 2


func _init() -> void:
	var fails: Array[String] = []
	var total := 0
	var last_money := 0
	var last_tier := -1
	var tier_first := {}
	print("tappa               liv  dif  premio   cumulato  allen.  sedute col premio")
	for st: Dictionary in Career.STAGES:
		total += st.money
		if st.money <= last_money:
			fails.append("premio non crescente a %s" % st.id)
		if st.tier < last_tier or st.tier > last_tier + 1:
			fails.append("livello fuori ordine a %s" % st.id)
		if not tier_first.has(st.tier):
			tier_first[st.tier] = st.money
		if not Career.STAGE_TEXT.has(st.id):
			fails.append("testi mancanti per %s" % st.id)
		var cost: int = Career.TIERS[st.tier].train_cost
		print("%-18s  %d    %d   %7d  %9d  %6d  %5.1f" % [st.id, st.tier, st.defenders, st.money, total, cost, float(st.money) / cost])
		last_money = st.money
		last_tier = st.tier
	for t in Career.TIERS.size():
		var tier: Dictionary = Career.TIERS[t]
		if t > 0 and tier.skill_cap <= Career.TIERS[t - 1].skill_cap:
			fails.append("tetto non crescente al livello %d" % t)
		if not tier_first.has(t):
			fails.append("nessuna tappa al livello %d" % t)
			continue
		if tier.train_cost > tier_first[t] * TRAIN_SHARE_MAX:
			fails.append("allenamento troppo caro al livello %d" % t)
		var cheapest := INF
		for item: Dictionary in Career.ITEMS:
			if item.kind == "boots" and item.min_tier == t:
				cheapest = minf(cheapest, item.price)
		var earned := 0
		var wins := 0
		for st: Dictionary in Career.STAGES:
			if st.tier == t and earned < cheapest:
				earned += st.money
				wins += 1
		if cheapest < INF and (earned < cheapest or wins > BOOTS_WINS_MAX):
			fails.append("scarpe del livello %d fuori portata (%d vittorie)" % [t, wins])
	for item: Dictionary in Career.ITEMS:
		if not Career.ITEM_TEXT.has(item.id):
			fails.append("nome mancante per %s" % item.id)
	for f in fails:
		print("FAIL ", f)
	print("CAREER OK %d tappe" % Career.STAGES.size() if fails.is_empty() else "CAREER FAIL %d" % fails.size())
	quit(0 if fails.is_empty() else 1)
