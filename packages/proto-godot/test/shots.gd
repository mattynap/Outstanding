extends Node
## Prova a schermo: guida il gioco con tocchi finti e salva le schermate in SHOTS_DIR.
## Uso: SHOTS_DIR=/percorso SHOTS_PLAN=city Godot --path . --resolution 390x844 res://test/shots.tscn

var dir := ""
var party_shot := false
## Giorno più tramonto, più un margine.
const DUSK_WAIT := 27.0


func _ready() -> void:
	if get_parent() != get_tree().root or get_tree().current_scene == self:
		# Il pilota resta sotto la radice: i cambi di scena non lo toccano.
		var pilot: Node = load("res://test/shots.gd").new()
		pilot.name = "Pilot"
		get_tree().root.add_child.call_deferred(pilot)
		get_tree().change_scene_to_file.call_deferred("res://scenes/city.tscn")
		return
	dir = OS.get_environment("SHOTS_DIR")
	_run.call_deferred()


func _run() -> void:
	await frames(20)
	var plan := OS.get_environment("SHOTS_PLAN")
	await call("plan_" + (plan if plan != "" else "city"))
	get_tree().quit()


func frames(n: int) -> void:
	for i in n:
		await get_tree().process_frame


func wait(sec: float) -> void:
	await get_tree().create_timer(sec).timeout


func shot(name: String) -> void:
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(dir.path_join(name + ".png"))
	print("SHOT ", name)


func touch(id: int, pos: Vector2, pressed: bool) -> void:
	var e := InputEventScreenTouch.new()
	e.index = id
	# I tocchi sono scritti in punti del gioco: a finestra più grande vanno portati in pixel.
	e.position = get_tree().root.get_final_transform() * pos
	e.pressed = pressed
	Input.parse_input_event(e)


func drag(id: int, from: Vector2, to: Vector2) -> void:
	var e := InputEventScreenDrag.new()
	e.index = id
	var xf := get_tree().root.get_final_transform()
	e.position = xf * to
	e.relative = xf.basis_xform(to - from)
	Input.parse_input_event(e)


func tap(pos: Vector2) -> void:
	touch(0, pos, true)
	await frames(3)
	touch(0, pos, false)
	await frames(3)


func scene() -> Node:
	return get_tree().current_scene


## Tiene il joystick in una direzione per n fotogrammi.
func hold(dir_px: Vector2, n: int) -> void:
	var o := Vector2(100, 600)
	touch(0, o, true)
	await frames(2)
	drag(0, o, o + dir_px)
	await frames(n)
	touch(0, o + dir_px, false)
	await frames(2)


func center_of(c: Control) -> Vector2:
	return c.get_global_rect().get_center()


func plan_city() -> void:
	await shot("city-1-start")
	print("pos ", scene().pos, " near ", scene().near.get("id", ""))
	var o := Vector2(100, 600)
	touch(0, o, true)
	await frames(2)
	drag(0, o, o + Vector2(56, 0))
	await wait(0.7)
	await shot("city-2-walking")
	await wait(3.7)
	touch(0, o + Vector2(56, 0), false)
	await wait(0.4)
	print("pos ", scene().pos, " near ", scene().near.get("id", ""))
	await shot("city-3-pitch-door")
	await tap(center_of(scene().enter_btn))
	await frames(10)
	print("sheet ", scene().sheet_open)
	await shot("city-4-sheet")


## Ogni scena della trama alla prima battuta e alla scelta, più la schermata iniziale.
func plan_stories() -> void:
	get_tree().change_scene_to_file("res://scenes/title.tscn")
	await wait(4.4)
	await shot("title")
	for sc: Dictionary in StoryData.SCENES:
		Game.story_id = sc.id
		get_tree().change_scene_to_file("res://scenes/story.tscn")
		await wait(0.6)
		await shot("scene-%s-1" % sc.id)
		await tap(center_of(scene().next_btn))
		await wait(0.15)
		await tap(center_of(scene().next_btn))
		await wait(0.3)
		await shot("scene-%s-2" % sc.id)


## Il prologo della prima carriera, carta per carta, fino alla città.
func plan_intro() -> void:
	get_tree().change_scene_to_file("res://scenes/intro.tscn")
	await wait(0.6)
	for i in 3:
		await shot("intro-%d" % (i + 1))
		await tap(center_of(scene().next_btn))
		await wait(0.6)
	print("scene ", scene().name, " intro_seen ", Game.intro_seen)
	await shot("intro-4-city")


## La scheda «Come si gioca» al primo ingresso in città.
func plan_guide() -> void:
	await wait(0.5)
	await shot("guide-1")
	print("guide_seen ", Game.guide_seen, " sheet ", scene().sheet_open)


## Regole di obiettivi, rimborsi e rapporti, senza schermate: stampa RULES OK o i punti falliti.
func plan_rules() -> void:
	var bad: Array[String] = []
	var none := {"own_goals": 0, "assists": 0, "dribbles": 0, "conceded": 0}
	Game.reset(false)
	Game.stage_id = "rival"
	var r: Dictionary = Game.finish_match(0, 2, none.merged({"conceded": 2}, true))
	if r.money != 6 or Game.money != 26:
		bad.append("primo rimborso %d" % r.money)
	r = Game.finish_match(0, 2, none.merged({"conceded": 2}, true))
	if r.money != 0:
		bad.append("secondo rimborso %d" % r.money)
	# Vittoria senza obiettivo (serve 2 gol propri): niente stella, scena in attesa.
	r = Game.finish_match(1, 0, none.merged({"own_goals": 1}, true))
	if not r.advanced or r.goal.met or Game.stars.size() != 0 or Game.story_id != "campetto":
		bad.append("vittoria senza obiettivo %s" % [r.goal])
	var before := Game.money
	Game.answer_scene(1)
	# Rigiocata con l'obiettivo: stella e premio una volta sola.
	r = Game.finish_match(2, 0, none.merged({"own_goals": 2}, true))
	if r.goal.bonus != 20 or Game.stars != ["rival"] or Game.money != before + 17 + 20:
		bad.append("stella alla rigiocata %s soldi %d" % [r.goal, Game.money - before])
	r = Game.finish_match(2, 0, none.merged({"own_goals": 2}, true))
	if r.goal.bonus != 0 or not r.goal.had:
		bad.append("stella pagata due volte")
	# Rapporti: Mister +2 = allenamento -20%, Stampa -3 e oltre = premi -15%, Rivale -2 = un tick in meno.
	Game.bonds = {"coach": 2, "rival": -2, "press": -5}
	if Game.train_cost() != 12 or Game.prize(Career.stage_by_id("scout"), true) != 68 or Game.rival_ticks() != -1:
		bad.append("rapporti: allen %d premio %d tick %d" % [Game.train_cost(), Game.prize(Career.stage_by_id("scout"), true), Game.rival_ticks()])
	var checks := {"clean": [{"conceded": 0}, true], "margin": [{}, true], "assists": [{"assists": 0}, false]}
	for st: Dictionary in Career.STAGES:
		if not st.has("goal"):
			bad.append("tappa senza obiettivo %s" % st.id)
	print("RULES OK" if bad.is_empty() else "RULES FAIL " + "; ".join(bad))


func plan_story() -> void:
	var wanted := OS.get_environment("SHOTS_SCENE")
	Game.story_id = wanted if wanted != "" else "campetto"
	Game.ladder = 1
	Game.money = 60
	var choice := int(OS.get_environment("SHOTS_CHOICE"))
	get_tree().change_scene_to_file("res://scenes/story.tscn")
	await wait(0.35)
	await shot("story-1-enter")
	await wait(1.6)
	await shot("story-2-open")
	await tap(center_of(scene().next_btn))
	await wait(0.2)
	await shot("story-3-second")
	await tap(center_of(scene().next_btn))
	await wait(0.5)
	await shot("story-4-choose")
	await tap(center_of(scene().choices_box.get_child(choice)))
	await wait(0.7)
	await shot("story-5-react-%d" % choice)
	print("money ", Game.money, " bonds ", Game.bonds, " skills ", Game.skills, " pending ", Game.story_pending)
	await tap(center_of(scene().next_btn))
	await wait(0.6)
	print("scene ", scene().name, " pos ", scene().pos, " near ", scene().near.get("id", ""))
	await shot("story-6-city")


## Swipe rapido col secondo dito verso un punto del campo: tiro a piena potenza.
func swipe_at(target: Vector2) -> void:
	var s := scene()
	var d: Vector2 = target - s.cur.player.pos
	var screen := Vector2(d.x * s.px, -d.y * s.px * s.v_scale).normalized() * 220.0
	var from := Vector2(300, 620)
	touch(1, from, true)
	for i in 4:
		await frames(1)
		drag(1, from + screen * (i / 4.0), from + screen * ((i + 1) / 4.0))
	await frames(1)
	touch(1, from + screen, false)


func until(test: Callable, max_sec := 20.0) -> void:
	var left := max_sec
	while not test.call() and left > 0:
		await frames(1)
		left -= get_process_delta_time()


## Sensazione di gioco: il fermo-immagine riparte anche con due impatti vicini, la scossa si spegne,
## tuffo e festa non lasciano le figure fuori posto all'azione dopo.
func plan_feel() -> void:
	get_tree().change_scene_to_file("res://scenes/action.tscn")
	await wait(0.4)
	await tap(center_of(scene().panel_buttons.get_child(0)))
	await until(func() -> bool: return scene().phase() == "action")
	var a: Node = scene()
	var ok := true
	a.hit_stop(0.05)
	await get_tree().create_timer(0.03, true, false, true).timeout
	a.hit_stop(0.1)
	await get_tree().create_timer(0.04, true, false, true).timeout
	# Il primo fermo è scaduto ma il secondo no: il tempo deve restare rallentato.
	var held := Engine.time_scale < 1.0
	await get_tree().create_timer(0.1, true, false, true).timeout
	print("fermo-immagine: tenuto dal secondo ", held, ", scala finale ", Engine.time_scale)
	ok = ok and Engine.time_scale == 1.0
	a.add_trauma(1.0)
	await get_tree().create_timer(1.0 / a.FEEL.decay + 0.15, true, false, true).timeout
	var view := get_viewport().get_visible_rect().size
	var rest_x := roundf(view.x / 2.0 - a.cam_x * a.px)
	print("scossa: trauma ", a.trauma, " campo x ", a.field.position.x, " atteso ", rest_x)
	ok = ok and a.trauma == 0.0 and a.field.position.x == rest_x
	a.dive = {"at": float(Time.get_ticks_msec()), "side": 1.0, "reach": 1.0}
	await wait(0.4)
	var down: float = a.sprites.keeper.rotation
	a._start_action()
	await frames(3)
	print("tuffo: rotazione a terra ", snappedf(down, 0.01), ", all'azione dopo ", a.sprites.keeper.rotation)
	ok = ok and absf(down) > 0.0 and a.sprites.keeper.rotation == 0.0 and a.party.is_empty()
	print("FEEL OK" if ok else "FEEL FALLITA")


## Audio: canali presenti e instradati, cursori che diventano guadagno, muto, musica per scena,
## brusio che cresce con la carriera e con l'azione, abbassamento della musica che torna a zero.
func plan_audio() -> void:
	var ok := true
	var route := {"Musica": "MusicaSotto", "MusicaSotto": "Master", "Effetti": "Master", "Ambiente": "Master"}
	for b: String in route:
		var idx := AudioServer.get_bus_index(b)
		ok = ok and idx > 0 and AudioServer.get_bus_send(idx) == StringName(route[b])
	for p: AudioStreamPlayer in Sfx.get_children():
		ok = ok and p.bus != &"Master"
	print("canali: ", AudioServer.bus_count, " tutti i suoni fuori da Master ", ok)
	var music_idx := AudioServer.get_bus_index("Musica")
	Sfx.set_level("music", 0.5)
	var half := AudioServer.get_bus_volume_db(music_idx)
	Sfx.set_level("music", 0.0)
	var silent := AudioServer.is_bus_mute(music_idx)
	Sfx.set_level("music", Sfx.DEFAULTS.music)
	Sfx.set_muted(true)
	var all_off := AudioServer.is_bus_mute(0)
	Sfx.set_muted(false)
	print("cursore a metà: ", snappedf(half, 0.1), " dB, a zero muto ", silent, ", audio spento ", all_off)
	ok = ok and absf(half - (-12.04)) < 0.1 and silent and all_off and not AudioServer.is_bus_mute(0)
	var heard := []
	for sc: String in ["title", "city", "action"]:
		get_tree().change_scene_to_file("res://scenes/%s.tscn" % sc)
		await wait(1.0)
		var on: AudioStreamPlayer = Sfx._music[Sfx._music_on]
		heard.append("%s=%s %s dB" % [sc, Sfx._music_id, snappedf(on.volume_db, 0.1)])
		ok = ok and on.playing and absf(on.volume_db - Sfx.MUSIC_DB) < 0.5 and not Sfx._music[1 - Sfx._music_on].playing
	print("musica: ", heard)
	ok = ok and Sfx._music_id == "match"
	var small := Sfx.crowd_db()
	Sfx.crowd(1.0)
	var big := Sfx.crowd_db()
	Sfx.crowd_tension(1.0)
	Sfx.crowd_roar()
	var peak := Sfx.crowd_db()
	print("brusio: prima tappa ", small, " dB, ultima ", big, " dB, sotto porta al gol ", peak, " dB")
	ok = ok and small < big and big < peak and Sfx._crowd.playing
	Sfx.duck(0.2)
	await wait(0.2)
	var low := AudioServer.get_bus_volume_db(AudioServer.get_bus_index("MusicaSotto"))
	await wait(1.0)
	var back := AudioServer.get_bus_volume_db(AudioServer.get_bus_index("MusicaSotto"))
	print("musica sotto: ", snappedf(low, 0.1), " dB, poi ", snappedf(back, 0.1), " dB")
	ok = ok and low < -6.0 and absf(back) < 0.01
	get_tree().change_scene_to_file("res://scenes/city.tscn")
	await wait(0.3)
	ok = ok and not Sfx._crowd.playing
	print("in città il brusio tace ", not Sfx._crowd.playing)
	print("AUDIO OK" if ok else "AUDIO FALLITA")


## Apertura animata del titolo: quattro momenti, poi da capo con un tocco che la salta.
func plan_opening() -> void:
	get_tree().change_scene_to_file("res://scenes/title.tscn")
	for t: Array in [[0.15, "1-sun"], [1.4, "2-boy"], [1.5, "3-wide"], [1.3, "4-title"]]:
		await wait(t[0])
		await shot("opening-" + t[1])
	var done: bool = scene().opening == null
	get_tree().change_scene_to_file("res://scenes/title.tscn")
	await wait(0.4)
	# Il tocco cade proprio dove comparirà «Gioca»: deve saltare l'apertura senza avviare la partita.
	await tap(center_of(scene().find_children("*", "Button", true, false)[0]))
	await wait(0.3)
	var skipped: bool = scene().opening == null and scene().art.scale.is_equal_approx(Vector2.ONE)
	await shot("opening-5-skipped")
	print("apertura finita da sola ", done, ", saltata col tocco ", skipped, ", ancora sul titolo ", scene().name)
	print("OPENING OK" if done and skipped and scene().name == "Title" else "OPENING FALLITA")


## Ripresa di presentazione: apertura, città, una partita con gol ed esultanza, una scena di trama.
## Da registrare con --write-movie; i tempi sono quelli che si vedono nel filmato.
func plan_trailer() -> void:
	Game.intro_seen = true
	Game.guide_seen = true
	get_tree().change_scene_to_file("res://scenes/title.tscn")
	await wait(4.6)
	var play: Button = scene().find_children("*", "Button", true, false)[0]
	await tap(center_of(play))
	await wait(0.8)
	# Due passi in città verso il campetto.
	await hold(Vector2(55, -10), 130)
	await hold(Vector2(20, -55), 110)
	get_tree().change_scene_to_file("res://scenes/action.tscn")
	await wait(1.4)
	await tap(center_of(scene().panel_buttons.get_child(0)))
	await until(func() -> bool: return scene().phase() == "action")
	await wait(0.2)
	var o := Vector2(100, 620)
	touch(0, o, true)
	await frames(2)
	drag(0, o, o + Vector2(0, -60))
	await until(func() -> bool: return scene().cur.player.pos.y > 15.5 or scene().phase() != "action", 5.0)
	if scene().phase() == "action":
		var side := 1.0 if scene().cur.keeper.pos.x <= 0 else -1.0
		drag(0, o + Vector2(0, -60), o + Vector2(side * 56, -60))
		var b: Vector2 = scene()._hotspots().shoot.pos
		touch(1, b, true)
		await wait(0.4)
		touch(1, b, false)
	touch(0, o + Vector2(0, -60), false)
	await until(func() -> bool: return scene().phase() != "action")
	print("trailer esito ", scene().challenge.results[-1].cause)
	await wait(3.2)
	Game.story_id = "campetto"
	get_tree().change_scene_to_file("res://scenes/story.tscn")
	await wait(2.6)
	await tap(center_of(scene().next_btn))
	await wait(2.6)
	await tap(center_of(scene().next_btn))
	await wait(2.2)


## Gioca le cinque azioni con una tattica fissa: corre verso la porta e tira all'angolo.
func plan_match() -> void:
	if OS.get_environment("SHOTS_STAGE") != "":
		# Tappa avanzata: la scala è già salita fin lì.
		Game.stage_id = OS.get_environment("SHOTS_STAGE")
		Game.ladder = Career.STAGES.find(Career.stage_by_id(Game.stage_id))
	get_tree().change_scene_to_file("res://scenes/action.tscn")
	await wait(0.4)
	await shot("match-1-intro")
	await tap(center_of(scene().panel_buttons.get_child(0)))
	for n in 5:
		await until(func() -> bool: return scene().phase() == "action")
		await wait(0.15)
		if OS.get_environment("SHOTS_WIN") != "" and n < 3:
			# Gol forzati: il giocatore parte solo davanti alla porta, il tiro resta vero.
			var free := {"player": Vector2(2, 15.5), "mate": Vector2(-8, 20), "defenders": []}
			scene().cur = SimAction.create_action(free, Game.effective_skills(), scene().params)
			scene().prev = scene().cur
		var o := Vector2(100, 620)
		touch(0, o, true)
		await frames(2)
		drag(0, o, o + Vector2(0, -60))
		await until(func() -> bool: return scene().cur.player.pos.y > 15.0 or scene().phase() != "action", 4.0)
		if n == 0:
			await shot("match-2-running")
		if scene().phase() == "action":
			# Mira all'angolo lontano dal portiere col joystick, poi tiene premuto Tiro.
			var side := 1.0 if scene().cur.keeper.pos.x <= 0 else -1.0
			drag(0, o + Vector2(0, -60), o + Vector2(side * 56, -60))
			var b: Vector2 = scene()._hotspots().shoot.pos
			touch(1, b, true)
			await wait(0.45)
			if n == 0:
				await shot("match-3-charge")
			var blocked: bool = scene().shot_block() != Vector2.INF
			if blocked:
				await shot("match-3-blocked-%d" % (n + 1))
			print("azione ", n + 1, " mira bloccata al rilascio ", blocked)
			touch(1, b, false)
			await wait(0.12)
			if n == 0:
				await shot("match-3-shot")
			if n == 0 and OS.get_environment("SHOTS_WIN") != "":
				await until(func() -> bool: return scene().phase() != "action")
				await wait(0.2)
				await shot("match-3b-goal")
		touch(0, o + Vector2(0, -60), false)
		await until(func() -> bool: return scene().phase() != "action")
		if scene().challenge.results[-1].kind == "goal" and not party_shot:
			# Il primo gol vero: palla in rete, tuffo ed esultanza in tre momenti.
			party_shot = true
			for k in 3:
				await wait(0.12 if k == 0 else 0.45)
				await shot("match-3c-party-%d" % (k + 1))
		var c: Dictionary = scene().cur
		print("esito ", scene().challenge.results[-1].cause)
		print("azione ", n + 1, " fase ", scene().phase(), " tick ", c.tick, " palla ", c.ball.owner, " ", c.ball.pos.round(), " gioc ", c.player.pos.round(), " kick ", c.player.get("kick", {}).get("phase", "-"), " compagno ", c.mate.pos.round(), " esiti ", scene().challenge.results.size())
		if Game.turnover(scene().challenge.results[-1]):
			# Palla persa: il contropiede si vede prima del pannello, e un tocco subito non lo salta.
			await wait(0.3)
			await tap(Vector2(195, 300))
			print("contropiede ", scene().counter.get("body", ""), " fase dopo il tocco ", scene().phase(), " pannello ", scene().panel.visible)
			await wait(0.2)
			await shot("match-4-counter-%d" % (n + 1))
			await wait(0.55)
			await shot("match-4-conceded-%d" % (n + 1))
		await until(func() -> bool: return scene().panel.visible and scene().accepts_tap(), 4.0)
		if n == 0 or Game.turnover(scene().challenge.results[-1]):
			await shot("match-4-transition-%d" % (n + 1))
		if scene().phase() == "transition":
			await tap(Vector2(195, 300))
	await wait(0.4)
	await shot("match-5-summary")
	print("report ", scene().report, " money ", Game.money, " fame ", Game.fame, " pending ", Game.story_pending)
	await tap(center_of(scene().panel_buttons.get_child(0)))
	await wait(0.6)
	print("scene ", scene().name)
	await shot("match-6-after")


func plan_evening() -> void:
	await wait(DUSK_WAIT)
	await shot("city-evening")
	var o := Vector2(100, 600)
	touch(0, o, true)
	await frames(2)
	drag(0, o, o + Vector2(56, 0))
	await wait(1.6)
	await shot("city-evening-run")
	touch(0, o + Vector2(56, 0), false)


func plan_walkers() -> void:
	await wait(6.0)
	for w: Dictionary in scene().walkers:
		print("passante ", w.pos, " going ", w.going, " bloccato ", CityMap.blocked(w.pos, 0.2))
	await shot("city-walkers-1")
	var before: Array = scene().walkers.map(func(w: Dictionary) -> Vector2: return w.pos)
	await wait(6.0)
	var moved := 0
	for i in before.size():
		if before[i].distance_to(scene().walkers[i].pos) > 1.0:
			moved += 1
		print("passante ", scene().walkers[i].pos, " bloccato ", CityMap.blocked(scene().walkers[i].pos, 0.2))
	print("mossi ", moved, "/", before.size())
	await shot("city-walkers-2")


func plan_spend() -> void:
	Game.money = 70
	await wait(0.5)
	for id: String in ["gym", "shop", "home"]:
		var place := CityMap.place_by_id(id)
		scene().pos = CityMap.door(place)
		scene().prev_pos = scene().pos
		await wait(0.4)
		scene()._check_door(true)
		scene()._open_sheet()
		await wait(0.3)
		if id == "gym":
			scene()._spend(Game.train.bind("shooting"))
		if id == "shop":
			scene()._spend(Game.buy.bind("boots_shot_1"))
		await wait(0.3)
		print(id, " soldi ", Game.money, " abilita ", Game.skills, " oggetti ", Game.owned)
		await shot("city-sheet-" + id)
		scene()._close_sheet()


func plan_talk() -> void:
	await wait(1.0)
	var w: Dictionary = scene().walkers[0]
	scene().pos = w.pos + Vector2(1.2, -0.8)
	scene().prev_pos = scene().pos
	await wait(0.3)
	print("parla visibile ", scene().talk_btn.visible, " vicino ", scene().chat_near)
	scene()._talk()
	await wait(0.6)
	print("fumetto ", scene().bubble.visible, " ", scene().bubble.text.left(30))
	await shot("city-talk")


func plan_mate() -> void:
	get_tree().change_scene_to_file("res://scenes/action.tscn")
	await wait(0.4)
	await tap(center_of(scene().panel_buttons.get_child(0)))
	await until(func() -> bool: return scene().phase() == "action")
	await shot("mate-0-start")
	var from: Vector2 = scene().cur.mate.pos
	var o := Vector2(100, 620)
	touch(0, o, true)
	await frames(2)
	drag(0, o, o + Vector2(40, -45))
	await wait(1.2)
	print("compagno da ", from, " a ", scene().cur.mate.pos, " giocatore ", scene().cur.player.pos)
	await shot("mate-1-run")
	var b: Vector2 = scene()._hotspots().pass.pos
	touch(1, b, true)
	await frames(2)
	touch(1, b, false)
	await until(func() -> bool: return scene().cur.ball.owner == "mate" or scene().phase() != "action", 3.0)
	print("palla a ", scene().cur.ball.owner, " compagno ", scene().cur.mate.pos)
	await shot("mate-2-received")
	await until(func() -> bool: return scene().phase() != "action", 6.0)
	touch(0, o, false)
	print("esito ", scene().challenge.results[-1] if scene().challenge.results.size() > 0 else "nessuno")


## Scala intera: per ogni tappa gioca la partita vera con il risultato imposto, poi guarda la città.
func plan_career() -> void:
	for i in Career.STAGES.size():
		var st: Dictionary = Career.STAGES[i]
		Game.stage_id = st.id
		var r: Dictionary = Game.finish_match(3, 1, {"own_goals": 3, "assists": 0, "dribbles": 1, "conceded": 1})
		Game.story_pending = false
		print(st.id, " livello ", Game.tier(), " soldi ", Game.money, " fama ", Game.fame, " tetto ", Game.skill_cap(), " trofeo ", r.trophy, " nuovo livello ", r.new_tier, " finita ", r.finished)
	print("scala ", Game.ladder, " trofei ", Game.trophies)
	get_tree().reload_current_scene()
	await wait(0.6)
	for id: String in ["agent", "stadium", "dealer"]:
		scene().pos = CityMap.door(CityMap.place_by_id(id))
		scene().prev_pos = scene().pos
		await wait(0.4)
		scene()._check_door(true)
		scene()._open_sheet()
		await wait(0.3)
		await shot("career-" + id)
		scene()._close_sheet()


func _state() -> String:
	return "scala %d soldi %d fama %d abilita %s scena '%s' partite %d rimborsi %s stelle %s pos %s" % [
		Game.ladder, Game.money, Game.fame, Game.skills.values(), Game.story_id, Game.matches,
		Game.refunds, Game.stars, Game.city_pos.round()
	]


## Chiusura a metà: vince la prima tappa e chiude l'app sul riepilogo, prima della scena.
func plan_resume_close() -> void:
	Game.reset()
	# Come dopo il prologo e la scheda «Come si gioca», che in gioco vengono prima della partita.
	Game.intro_seen = true
	Game.guide_seen = true
	# Cammina, poi l'app va in secondo piano: il punto in città deve finire nel salvataggio.
	await hold(Vector2(56, 0), 90)
	scene().notification(NOTIFICATION_APPLICATION_PAUSED)
	var saved: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(Game.SAVE_PATH))
	print("IN PAUSA in città a ", scene().pos.round(), " salvato ", saved.city_pos)
	if OS.get_environment("SHOTS_STEP") == "walk":
		return
	scene()._play("rival")
	await wait(0.4)
	Game.finish_match(3, 1, {"own_goals": 2, "assists": 1, "dribbles": 0, "conceded": 1})
	print("CHIUSO ", _state())


## Riapertura: dalla schermata iniziale si deve ritrovare la stessa carriera e la scena in attesa.
func plan_resume_open() -> void:
	print("APERTO ", _state())
	get_tree().change_scene_to_file("res://scenes/title.tscn")
	# L'apertura animata deve finire da sola e lasciare i pulsanti pronti.
	await wait(4.4)
	await shot("resume-1-title")
	var play: Button = scene().find_children("*", "Button", true, false)[0]
	await tap(center_of(play))
	await wait(0.8)
	print("dopo il titolo: ", scene().name, " pos ", scene().pos.round() if scene().name == "City" else "")
	await shot("resume-2-after-title")
