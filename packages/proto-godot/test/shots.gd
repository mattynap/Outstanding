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
	# Il mouse vero di chi sta lavorando al Mac non deve diventare un dito dentro la prova.
	Input.emulate_touch_from_mouse = false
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
	# Senza finestra (--headless) le prove controllano solo la logica.
	if DisplayServer.get_name() == "headless" or dir == "":
		return
	# Senza finestra (--headless) le prove controllano solo la logica.
	if DisplayServer.get_name() == "headless" or dir == "":
		return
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


## Una partita intera dalla schermata d'ingresso al riepilogo. Vincendo, le prime tre azioni partono
## soli davanti alla porta (il tiro resta vero); perdendo, si tira subito da lontano o si resta fermi.
func _partita(vinci: bool) -> Array:
	await until(func() -> bool: return scene() != null and scene().name == "Action" and scene().panel_buttons.get_child_count() > 0 and scene().accepts_tap())
	await wait(0.4)
	print("PARTITA ingresso: fase ", scene().phase(), " pulsanti ", scene().panel_buttons.get_children().map(func(b: Button) -> String: return b.text))
	await tap(center_of(scene().panel_buttons.get_child(0)))
	var cause := []
	for n in 5:
		await until(func() -> bool: return scene().phase() == "action")
		await wait(0.15)
		var o := Vector2(100, 620)
		var b: Vector2 = scene()._hotspots().shoot.pos
		if vinci:
			var free := {"player": Vector2(2, 15.5), "mate": Vector2(-8, 20), "defenders": []}
			scene().cur = SimAction.create_action(free, Game.effective_skills(), scene().params)
			scene().prev = scene().cur
			touch(0, o, true)
			await frames(2)
			var side := 1.0 if scene().cur.keeper.pos.x <= 0 else -1.0
			drag(0, o, o + Vector2(side * 56, -60))
			touch(1, b, true)
			await wait(0.45)
			touch(1, b, false)
			await wait(0.12)
			touch(0, o + Vector2(side * 56, -60), false)
		elif n == 1 and not vinci:
			# Ritorno dal secondo piano col pollice sul joystick: i comandi si rilasciano.
			touch(0, o, true)
			await frames(2)
			drag(0, o, o + Vector2(0, -60))
			await wait(0.4)
			scene().notification(NOTIFICATION_APPLICATION_PAUSED)
			# Lo slancio si spegne in pochi decimi: si misura dopo.
			await wait(0.5)
			var prima: Vector2 = scene().cur.player.pos
			await wait(0.4)
			print("PERCORSO dopo la pausa dell'app il giocatore si sposta di ", snappedf(scene().cur.player.pos.distance_to(prima), 0.01), " m (atteso 0)")
			ferma_ok = scene().cur.player.pos.distance_to(prima) < 0.05
			touch(0, o + Vector2(0, -60), false)
			# Poi un tiro affrettato da dove si trova.
			touch(1, b, true)
			await wait(0.08)
			touch(1, b, false)
		elif n == 2:
			# Passaggio dritto al compagno con il difensore in mezzo: chi marca resta fra palla e porta.
			var chiuso := {"player": Vector2(0, 6), "mate": Vector2(0, 14), "defenders": [Vector2(0, 8.5)]}
			scene().cur = SimAction.create_action(chiuso, Game.effective_skills(), scene().params)
			scene().prev = scene().cur
			var passa: Vector2 = scene()._hotspots().pass.pos
			touch(1, passa, true)
			await wait(0.08)
			touch(1, passa, false)
		else:
			# Tiro affrettato: un tocco secco sul Tiro appena parte l'azione.
			touch(1, b, true)
			await wait(0.08)
			touch(1, b, false)
		await until(func() -> bool: return scene().phase() != "action", 25.0)
		cause.append(scene().challenge.results[-1].cause if scene().challenge.results.size() > n else "nessun esito")
		await until(func() -> bool: return scene().panel.visible and scene().accepts_tap(), 6.0)
		if scene().phase() == "transition":
			pannelli.append("%s | %s" % [scene().panel_title.text, scene().panel_lines.text.replace("\n", " / ")])
			if not vinci and n == 2:
				await shot("percorso-0-intercettato")
			await tap(Vector2(195, 300))
	await until(func() -> bool: return scene().panel.visible and scene().accepts_tap() and scene().phase() != "transition", 6.0)
	await wait(0.4)
	return cause


var ferma_ok := true
## Titolo e righe del pannello fra un'azione e l'altra, nell'ordine in cui chi gioca li ha visti.
var pannelli: Array[String] = []


## Il primo percorso completo, in tre avvii con chiusura forzata in mezzo (SHOTS_STEP: gioca,
## scegli, dopo; gli ultimi due con SHOTS_KEEP=1). L'ultimo deve stampare PERCORSO OK.
func plan_percorso() -> void:
	var passo := OS.get_environment("SHOTS_STEP")
	var atteso := "user://percorso-atteso.json"
	var ok := true
	match passo:
		"gioca":
			for suffisso: String in ["", ".tmp", ".bak", ".scartato"]:
				if FileAccess.file_exists(Game.SAVE_PATH + suffisso):
					DirAccess.remove_absolute(ProjectSettings.globalize_path(Game.SAVE_PATH + suffisso))
			Game.reset()
			Game.intro_seen = true
			Game.guide_seen = true
			var soldi0: int = Game.money
			await hold(Vector2(56, 0), 40)
			scene()._play("rival")
			var cause: Array = await _partita(false)
			await shot("percorso-1-sconfitta")
			var testi := []
			for l: Label in scene().panel.find_children("*", "Label", true, false):
				if l.visible and l.text != "":
					testi.append(l.text)
			print("PERCORSO sconfitta: esiti ", cause, " scala ", Game.ladder, " scena '", Game.story_id, "' soldi ", soldi0, " -> ", Game.money, " rimborsi ", Game.refunds)
			print("PERCORSO pannello sconfitta: ", testi)
			ok = ok and Game.ladder == 0 and Game.story_id == "" and Game.matches == 1 and scene().panel_buttons.get_child_count() == 2
			# Passaggio intercettato: conta come gol loro e il pannello lo dice; ogni pannello dice cosa serve.
			for riga: String in pannelli:
				print("PERCORSO fra le azioni: ", riga)
			var intercettato: bool = cause[2] in ["pass_lane_blocked", "pass_slow"] and pannelli.size() == 5 and pannelli[2].begins_with(T.rival_goal(Game.rival_name())) and "Intercettato" in pannelli[2]
			var serve: bool = pannelli.size() == 5 and "Per vincere: 2 gol in 4 azioni." in pannelli[0] and "Per vincere: 3 gol in 3 azioni." in pannelli[1] and "Partita persa" in pannelli[2] and "l’azione che resta" in pannelli[3] and T.LAST in pannelli[4]
			var consiglio: bool = "3 azioni su 5: tiro respinto da un difensore." in scene().panel_lines.text and T.TRY_NEXT in scene().panel_lines.text
			print("PERCORSO intercettato ", intercettato, " cosa serve ", serve, " consiglio ", consiglio)
			ok = ok and intercettato and serve and consiglio
			pannelli.clear()
			var soldi1: int = Game.money
			# «Riprova» con un dito già giù che resta premuto nel cambio di schermata.
			touch(4, Vector2(100, 620), true)
			await frames(2)
			await tap(center_of(scene().panel_buttons.get_child(1)))
			await wait(0.5)
			drag(4, Vector2(100, 620), Vector2(100, 560))
			# Lo scarto del tiro è casuale: con un seme fisso la partita da vincere è sempre la stessa.
			seed(int(OS.get_environment("SHOTS_SEED")) if OS.get_environment("SHOTS_SEED") != "" else 3)
			cause = await _partita(true)
			touch(4, Vector2(100, 560), false)
			await shot("percorso-2-vittoria")
			print("PERCORSO vittoria: esiti ", cause, " scala ", Game.ladder, " scena '", Game.story_id, "' soldi ", soldi1, " -> ", Game.money, " stelle ", Game.stars)
			ok = ok and Game.ladder == 1 and Game.story_id == "campetto" and Game.matches == 2 and Game.money > soldi1 and ferma_ok
			await tap(center_of(scene().panel_buttons.get_child(0)))
			await until(func() -> bool: return scene() != null and scene().name == "Story", 5.0)
			await wait(1.8)
			await tap(center_of(scene().next_btn))
			await wait(0.3)
			await tap(center_of(scene().next_btn))
			await wait(0.5)
			await shot("percorso-3-scelta")
			ok = ok and scene().name == "Story" and scene().step == "choose"
			var f := FileAccess.open(atteso, FileAccess.WRITE)
			f.store_string(JSON.stringify({"ok": ok, "soldi": Game.money, "fama": Game.fame, "partite": Game.matches, "stelle": Game.stars}))
			f.close()
			print("PERCORSO chiuso davanti alla scelta: ", "ok" if ok else "FALLITO", " ", _state())
		"scegli":
			var prima: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(atteso))
			ok = bool(prima.ok) and Game.money == int(prima.soldi) and Game.matches == int(prima.partite) and Game.story_id == "campetto" and Game.answers.is_empty()
			print("PERCORSO riaperto prima della scelta: ", "ok" if ok else "FALLITO", " ", _state())
			get_tree().change_scene_to_file("res://scenes/title.tscn")
			await wait(4.6)
			await tap(center_of(scene().find_children("*", "Button", true, false)[0]))
			await until(func() -> bool: return scene() != null and scene().name == "Story", 5.0)
			ok = ok and scene().name == "Story"
			await wait(1.8)
			await tap(center_of(scene().next_btn))
			await wait(0.3)
			await tap(center_of(scene().next_btn))
			await wait(0.5)
			var legami: Dictionary = Game.bonds.duplicate()
			await tap(center_of(scene().choices_box.get_child(0)))
			await wait(0.7)
			await shot("percorso-4-reazione")
			ok = ok and Game.answers.get("campetto", -1) == 0 and Game.story_id == "" and Game.bonds != legami
			var f := FileAccess.open(atteso, FileAccess.WRITE)
			f.store_string(JSON.stringify({"ok": ok, "soldi": Game.money, "fama": Game.fame, "partite": Game.matches, "legami": Game.bonds, "abilita": Game.skills}))
			f.close()
			print("PERCORSO chiuso sulla reazione: ", "ok" if ok else "FALLITO", " legami ", legami, " -> ", Game.bonds, " ", _state())
		"dopo":
			var prima: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(atteso))
			var uguali := true
			for b: String in Game.bonds:
				uguali = uguali and Game.bonds[b] == int(prima.legami[b])
			for k: String in Game.skills:
				uguali = uguali and Game.skills[k] == int(prima.abilita[k])
			ok = bool(prima.ok) and uguali and Game.money == int(prima.soldi) and Game.fame == int(prima.fama) and Game.matches == int(prima.partite)
			ok = ok and Game.answers.get("campetto", -1) == 0 and Game.story_id == "" and Game.ladder == 1
			print("PERCORSO riaperto dopo la scelta: ", "ok" if ok else "FALLITO", " ", _state(), " legami ", Game.bonds)
			get_tree().change_scene_to_file("res://scenes/title.tscn")
			await wait(4.6)
			await tap(center_of(scene().find_children("*", "Button", true, false)[0]))
			await wait(1.0)
			ok = ok and scene().name == "City"
			await shot("percorso-5-citta")
			# La scena già risolta non si riapre: nessuna seconda scelta, nessun secondo effetto.
			get_tree().change_scene_to_file("res://scenes/story.tscn")
			await wait(0.8)
			ok = ok and scene().name == "City" and Game.money == int(prima.soldi)
			print("PERCORSO scena già risolta -> ", scene().name, " soldi ", Game.money)
			print("PERCORSO OK" if ok else "PERCORSO FALLITO")


## Avvisi di salvataggio a schermo, regola in prova sul tiro respinto, testi di cosa serve per vincere.
## Deve stampare AVVISI OK.
func plan_avvisi() -> void:
	var esiti := []
	var p: String = Game.SAVE_PATH
	for suffisso: String in ["", ".tmp", ".bak", ".scartato"]:
		if FileAccess.file_exists(p + suffisso):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(p + suffisso))
	Game.reset(false)
	Game.intro_seen = true
	Game.guide_seen = true
	Game.save()
	Game.money = 77
	Game.save()
	esiti.append(["nessun avviso", Game.save_notice() == "" and not scene().save_label.visible])
	# Scrittura impossibile: l'avviso compare in città e sparisce quando si torna a salvare.
	Game.SAVE_PATH = "user://cartella-che-non-esiste/career.json"
	# Come quando l'app va in secondo piano: si salva senza passare da una spesa o da una partita.
	Game.save()
	await frames(2)
	esiti.append(["scrittura fallita in città", Game.save_notice() == T.SAVE_FAILED and scene().save_label.visible])
	await shot("avvisi-1-citta")
	Game.SAVE_PATH = p
	Game.save()
	await frames(2)
	esiti.append(["avviso tolto", Game.save_notice() == "" and not scene().save_label.visible])
	# File troncato: si riparte dalla riserva e il titolo lo dice.
	var f := FileAccess.open(p, FileAccess.WRITE)
	f.store_string('{"version": 1, "mon')
	f.close()
	Game.reset(false)
	var letto: bool = Game.load_from_disk()
	get_tree().change_scene_to_file("res://scenes/title.tscn")
	await wait(4.6)
	var avviso: Label = scene().find_child("SaveNotice", true, false)
	esiti.append(["riserva detta al titolo", letto and avviso != null and avviso.text == T.SAVE_FROM_BACKUP])
	await shot("avvisi-2-titolo")
	# Tutto illeggibile: carriera nuova, detto.
	for suffisso: String in ["", ".tmp", ".bak"]:
		f = FileAccess.open(p + suffisso, FileAccess.WRITE)
		f.store_string("{rotto")
		f.close()
	Game.reset(false)
	esiti.append(["scartato detto", not Game.load_from_disk() and Game.save_notice() == T.SAVE_DISCARDED])
	for suffisso: String in ["", ".tmp", ".bak", ".scartato"]:
		if FileAccess.file_exists(p + suffisso):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(p + suffisso))
	Game.reset(false)
	Game.load_from_disk()
	esiti.append(["carriera nuova senza avviso", Game.save_notice() == ""])
	# Regola in prova: il tiro respinto è gol loro oppure azione sprecata; il resto non cambia.
	var esiti_azione := [{"kind": "lost", "cause": "shot_blocked"}, {"kind": "lost", "cause": "tackled_ball_far"}, {"kind": "intercepted", "cause": "pass_slow"}, {"kind": "goal", "cause": "goal"}]
	var prima: String = Game.blocked_rule
	Game.blocked_rule = "gol"
	var con_gol: int = Game.conceded(esiti_azione)
	Game.blocked_rule = "sprecata"
	var sprecata: int = Game.conceded(esiti_azione)
	Game.blocked_rule = prima
	esiti.append(["regola respinto", con_gol == 3 and sprecata == 2 and prima == "gol"])
	esiti.append(["cosa serve", T.need(0, 0, 4) == "Per vincere: 1 gol in 4 azioni." and T.need(2, 1, 2).begins_with("Sei avanti") and T.need(0, 2, 2).begins_with("Non puoi più vincere") and T.need(0, 3, 1).begins_with("Partita persa") and T.need(1, 1, 1) == "Per vincere: 1 gol in 1 azione."])
	var m := T.main_miss(esiti_azione + [{"kind": "lost", "cause": "shot_blocked"}])
	esiti.append(["causa più frequente", m.family == "blocked" and m.n == 2 and T.main_miss([{"kind": "goal", "cause": "goal"}]).is_empty()])
	var tutte := true
	for c: String in T.CAUSE:
		if c.begins_with("goal"):
			continue
		tutte = tutte and not T.main_miss([{"kind": "lost", "cause": c}]).is_empty()
	esiti.append(["ogni causa ha un consiglio", tutte])
	var tutti := true
	for e: Array in esiti:
		print("AVVISO ", e[0], ": ", "ok" if e[1] else "FALLITO")
		tutti = tutti and e[1]
	print("AVVISI OK" if tutti else "AVVISI FALLITI")


## Salvataggi guasti: file troncato, senza campi, entrambi rotti, versione più nuova, scambio
## interrotto a metà. Deve stampare SALVATAGGI OK.
func plan_save_guasti() -> void:
	var p: String = Game.SAVE_PATH
	var scrivi := func(path: String, testo: String) -> void:
		var f := FileAccess.open(path, FileAccess.WRITE)
		f.store_string(testo)
		f.close()
	var pulisci := func() -> void:
		for suffisso: String in ["", ".tmp", ".bak", ".scartato"]:
			if FileAccess.file_exists(p + suffisso):
				DirAccess.remove_absolute(ProjectSettings.globalize_path(p + suffisso))
	var esiti := []
	pulisci.call()
	Game.reset(false)
	Game.money = 111
	Game.save()
	Game.money = 222
	Game.answers = {"campetto": 1}
	Game.save()
	var intero := FileAccess.get_file_as_string(p)
	# 1. Riapertura normale.
	Game.reset(false)
	esiti.append(["normale", Game.load_from_disk() and Game.money == 222 and Game.answers.get("campetto") == 1 and Game.save_recovered == ""])
	# 2. File troncato a metà scrittura: vale la riserva.
	scrivi.call(p, intero.substr(0, intero.length() / 2))
	Game.reset(false)
	esiti.append(["troncato", Game.load_from_disk() and Game.money == 111 and Game.save_recovered == ".bak"])
	# 3. JSON valido ma senza campi: non deve far cadere il gioco.
	scrivi.call(p, '{"version": 1}')
	Game.reset(false)
	esiti.append(["senza campi", Game.load_from_disk() and Game.money == 111])
	# 4. Salvare sopra un file rotto non deve mettere il rotto in riserva.
	Game.money = 333
	Game.save()
	scrivi.call(p, "")
	Game.reset(false)
	esiti.append(["riserva protetta", Game.load_from_disk() and Game.money == 111 and Game.save_error == ""])
	# 5. Chiusura fra i due scambi: resta il file nuovo già verificato, accanto alla riserva.
	Game.money = 444
	Game.save()
	DirAccess.rename_absolute(ProjectSettings.globalize_path(p), ProjectSettings.globalize_path(p + ".tmp"))
	Game.reset(false)
	esiti.append(["scambio interrotto", Game.load_from_disk() and Game.money == 444 and Game.save_recovered == ".tmp"])
	# 5b. Il file recuperato torna subito al suo posto: una scrittura interrotta dopo non lo tocca più.
	esiti.append(["recuperato promosso", FileAccess.file_exists(p) and not FileAccess.file_exists(p + ".tmp")])
	scrivi.call(p + ".tmp", intero.substr(0, 20))
	Game.reset(false)
	esiti.append(["seconda interruzione", Game.load_from_disk() and Game.money == 444 and Game.save_recovered == ""])
	# 5c. JSON intero ma con un campo del tipo sbagliato: si rifiuta tutto e vale la riserva, senza carriera mista.
	Game.money = 555
	Game.save()
	var storto: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(p))
	storto["answers"] = 7
	storto["money"] = 999
	scrivi.call(p, JSON.stringify(storto))
	Game.reset(false)
	esiti.append(["campo storto", Game.load_from_disk() and Game.money == 444 and Game.save_recovered == ".bak"])
	storto["answers"] = {}
	storto["city_pos"] = [null, {}]
	scrivi.call(p, JSON.stringify(storto))
	Game.reset(false)
	esiti.append(["posizione storta", Game.load_from_disk() and Game.money == 444])
	# 5d. Versione più nuova accanto a una riserva valida: si gioca la riserva, ma il file nuovo non sparisce.
	pulisci.call()
	Game.reset(false)
	Game.money = 666
	Game.save()
	DirAccess.rename_absolute(ProjectSettings.globalize_path(p), ProjectSettings.globalize_path(p + ".bak"))
	scrivi.call(p, '{"version": 99, "money": 5}')
	Game.reset(false)
	var da_riserva: bool = Game.load_from_disk() and Game.money == 666 and not Game.save_discarded
	Game.save()
	esiti.append(["versione nuova con riserva", da_riserva and FileAccess.get_file_as_string(p + ".scartato") == '{"version": 99, "money": 5}'])
	# 6. Tutto illeggibile: carriera nuova, e una copia di ciò che c'era.
	pulisci.call()
	scrivi.call(p, "{non è json")
	Game.reset(false)
	var nuova: bool = not Game.load_from_disk() and Game.money == Career.START_MONEY
	esiti.append(["tutto rotto", nuova and FileAccess.get_file_as_string(p + ".scartato") == "{non è json"])
	# 7. Versione più nuova di questa build: non si carica e non si perde.
	pulisci.call()
	scrivi.call(p, '{"version": 99, "money": 5}')
	Game.reset(false)
	esiti.append(["versione nuova", not Game.load_from_disk() and FileAccess.file_exists(p + ".scartato")])
	pulisci.call()
	Game.reset(false)
	var tutti := true
	for e: Array in esiti:
		print("SALVATAGGIO ", e[0], ": ", "ok" if e[1] else "FALLITO")
		tutti = tutti and e[1]
	print("SALVATAGGI OK" if tutti else "SALVATAGGI FALLITI")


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


# ------------------------------------------------------------------ prologo «Il posto sul muretto»


func _prologo(pulito := true) -> void:
	if pulito:
		load("res://scenes/prologo.gd").cancella()
	get_tree().change_scene_to_file("res://scenes/prologo.tscn")
	await frames(4)


func _fino_a(fase: String, massimo := 30.0) -> bool:
	var t := 0.0
	var t0 := Time.get_ticks_msec()
	while scene().fase != fase and t < massimo:
		await frames(2)
		t = (Time.get_ticks_msec() - t0) / 1000.0
	return scene().fase == fase


## Tocca finché le battute in attesa non sono finite e si arriva alla fase voluta.
func _battute_fino_a(fase: String, dove := Vector2(195, 420)) -> void:
	var t := 0.0
	var t0 := Time.get_ticks_msec()
	var cammina := false
	var o := Vector2(100, 640)
	while scene().fase != fase and t < 40.0:
		if scene().attesa_tocco:
			await wait(0.6)
			await tap(dove)
		elif scene().fase == "ingresso" and not cammina:
			# Gli ultimi passi del giorno dopo li fa chi gioca: pollice in su fino al campo.
			cammina = true
			touch(3, o, true)
			await frames(2)
			drag(3, o, o + Vector2(0, -56))
		await frames(3)
		t = (Time.get_ticks_msec() - t0) / 1000.0
	if cammina:
		touch(3, o + Vector2(0, -56), false)


## Il giorno dopo già deciso, senza rigiocare l'arrivo: scrive il ricordo e apre la scena.
func _prologo_da(voluto: String, esito: String) -> void:
	var f := FileAccess.open(load("res://scenes/prologo.gd").percorso(), FileAccess.WRITE)
	f.store_string(JSON.stringify({"version": 1, "fase": "fatto", "voluto": voluto, "esito": esito}))
	f.close()
	await _prologo(false)


## Davanti al varco: il dito della battuta non muove nessuno, da fermi non succede nulla, poi un
## passo, una pausa e la ripartenza fino al campo. Non si attraversa l'anta chiusa.
func _ingresso(ramo: String, dito_battuta: Vector2) -> bool:
	var s := scene()
	var p: Node3D = s.attori.Protagonista
	var ok := true
	var parte: Vector3 = p.global_position
	# Il dito che ha chiuso la battuta è ancora giù e scivola in alto.
	drag(0, dito_battuta, dito_battuta + Vector2(0, -60))
	await wait(0.5)
	touch(0, dito_battuta + Vector2(0, -60), false)
	var mosso: float = p.global_position.distance_to(parte)
	print("INGRESSO dito della battuta: spostamento ", snappedf(mosso, 0.001), " m (atteso 0)")
	ok = ok and mosso < 0.001
	var bianco: Vector3 = s.attori.Bianco1.global_position
	await wait(1.6)
	var fermo: float = p.global_position.distance_to(parte)
	var partita: float = s.attori.Bianco1.global_position.distance_to(bianco)
	print("INGRESSO fermo 1,6 s: spostamento ", snappedf(fermo, 0.001), " m, fase ", s.fase, ", partitella mossa di ", snappedf(partita, 0.01), " m")
	ok = ok and fermo < 0.001 and s.fase == "ingresso" and partita > 0.05
	await shot("prologo-15b-attesa-" + ramo)
	var o := Vector2(100, 640)
	touch(2, o, true)
	await frames(2)
	drag(2, o, o + Vector2(0, -56))
	await wait(0.35)
	touch(2, o + Vector2(0, -56), false)
	await frames(3)
	var passo: float = parte.z - p.global_position.z
	var qui: Vector3 = p.global_position
	await wait(0.8)
	print("INGRESSO un passo: avanti di ", snappedf(passo, 0.01), " m, poi in pausa spostamento ", snappedf(p.global_position.distance_to(qui), 0.001))
	ok = ok and passo > 0.3 and p.global_position.distance_to(qui) < 0.001 and s.fase == "ingresso"
	touch(2, o, true)
	await frames(2)
	drag(2, o, o + Vector2(0, -56))
	var t0 := Time.get_ticks_msec()
	var gradi_min := 999.0
	var scattata := false
	var oltre := 0.0
	while s.fase == "ingresso" and Time.get_ticks_msec() - t0 < 12000:
		var gradi := rad_to_deg(s.anta.rotation.y)
		if p.global_position.z < 0.3:
			gradi_min = minf(gradi_min, gradi)
		# A ogni fotogramma: mai più avanti di quanto l'anta abbia già ceduto.
		if gradi < s.VARCO.gradi:
			var limite := lerpf(s.VARCO.z_spinta, s.VARCO.z_aperto, clampf(gradi / s.VARCO.gradi, 0.0, 1.0))
			oltre = maxf(oltre, limite - p.global_position.z)
		if not scattata and p.global_position.z < 0.75:
			scattata = true
			await shot("prologo-15c-varco-" + ramo)
		await frames(1)
	touch(2, o + Vector2(0, -56), false)
	print("INGRESSO arrivo: fase ", s.fase, ", z ", snappedf(p.global_position.z, 0.01), ", anta al passaggio ", snappedf(gradi_min, 0.1), " gradi, oltre l'anta di ", snappedf(oltre, 0.001), " m, riepiloghi ", s.varchi)
	ok = ok and s.fase == "fine" and gradi_min >= s.VARCO.gradi - 0.01 and oltre < 0.001 and s.varchi == 1 and s.fine_box.visible
	return ok


## Mira col joystick verso un compagno e aspetta che la corsia sia come serve, poi preme Passa.
func _passa(a_chi: String, corsia_chiusa: bool) -> void:
	var s := scene()
	var o := Vector2(100, 640)
	touch(0, o, true)
	await frames(2)
	var t := 0.0
	var t0 := Time.get_ticks_msec()
	while t < 20.0:
		var da: Vector2 = s._campo(s.pallone.global_position)
		var verso: Vector2 = (s._campo(s.attori[a_chi.capitalize()].global_position) - da).normalized()
		drag(0, o, o + Vector2(verso.x, -verso.y) * 56.0)
		await frames(2)
		t = (Time.get_ticks_msec() - t0) / 1000.0
		if s.scelto == a_chi and s.corsia_chiusa == corsia_chiusa and t > 0.5:
			break
	await shot("prologo-scelta-%s%s" % [a_chi, "-chiusa" if corsia_chiusa else ""])
	touch(1, s._pulsanti()["pass"].pos, true)
	await frames(3)
	touch(1, s._pulsanti()["pass"].pos, false)
	touch(0, o, false)


## Percorso intero: arrivo, cammino, attesa, passaggio (SHOTS_STEP: dario, lello, sbagliato, lello_sbagliato).
func plan_prologo() -> void:
	var ramo := OS.get_environment("SHOTS_STEP")
	if ramo == "":
		ramo = "dario"
	await _prologo()
	var s := scene()
	print("fase ", s.fase, " memo ", s.memo)
	await wait(2.9)
	await shot("prologo-1-apertura-volto")
	await _fino_a("cammino")
	await wait(0.3)
	await shot("prologo-2-arrivo")
	var o := Vector2(100, 640)
	touch(0, o, true)
	await frames(2)
	drag(0, o, o + Vector2(0, -56))
	await wait(1.6)
	await shot("prologo-3-cammino")
	await _fino_a("attesa")
	touch(0, o + Vector2(0, -56), false)
	print("attesa a z ", s.attori.Protagonista.global_position.z)
	await wait(2.4)
	await shot("prologo-4-borsa")
	await wait(2.6)
	await shot("prologo-5-sguardi")
	await wait(1.0)
	await shot("prologo-6-abbassa")
	await wait(2.2)
	await shot("prologo-7-laccio")
	while not s.attesa_tocco:
		await frames(1)
	print("PAUSA prima della battuta: misurata ", s.pausa_misurata, " s; pausa_dario_s ", s.pausa_dario_s)
	await wait(0.6)
	await shot("prologo-8-battuta-1")
	# Il tocco che chiude le battute cade dove comparirà il pulsante Passa: non deve far partire la palla.
	var sul_passa := Vector2(get_viewport().get_visible_rect().size.x - 62, get_viewport().get_visible_rect().size.y - 200)
	await tap(sul_passa)
	while not s.attesa_tocco:
		await frames(1)
	await wait(0.6)
	await shot("prologo-9-battuta-2")
	await tap(sul_passa)
	await wait(1.0)
	await shot("prologo-10-palla-esce")
	await _fino_a("passaggio")
	while not s.pronto:
		await frames(1)
	# Stesso dito ancora giù e un altro tocco sul Passa dentro la guardia: niente deve partire.
	await tap(sul_passa)
	await wait(0.2)
	print("TOCCO DIALOGO: passaggi partiti ", s.passaggi_partiti, " calcio ", s.calcio, " (atteso 0 e vuoto)")
	await wait(0.5)
	await shot("prologo-11-passaggio")
	match ramo:
		"dario":
			await _passa("dario", false)
		"lello":
			await _passa("lello", false)
		"sbagliato":
			await _passa("dario", true)
		"lello_sbagliato":
			await _passa("lello", true)
	await wait(0.45)
	await shot("prologo-12-palla-in-volo")
	await _fino_a("reazione")
	print("ESITO memo ", s.memo, " passaggi ", s.passaggi_partiti)
	await wait(1.6)
	await shot("prologo-13-reazione-" + ramo)
	await _fino_a("domani")
	await wait(3.2)
	await shot("prologo-14-domani-a-" + ramo)
	var t := 0.0
	var t0 := Time.get_ticks_msec()
	var dito := Vector2(195, 420)
	while s.fase != "ingresso" and t < 30.0:
		if s.attesa_tocco:
			await wait(0.6)
			await shot("prologo-15-domani-battuta-" + ramo)
			# Il dito resta giù dopo la battuta: non deve diventare un comando.
			touch(0, dito, false)
			await frames(2)
			touch(0, dito, true)
		await frames(3)
		t = (Time.get_ticks_msec() - t0) / 1000.0
	var ok: bool = s.fase == "ingresso" and await _ingresso(ramo, dito)
	await wait(0.3)
	await shot("prologo-16-fine-" + ramo)
	print("FINE fase ", s.fase, " memo ", s.memo, " file ", FileAccess.get_file_as_string(s.percorso()))
	print("INGRESSO OK " if ok else "INGRESSO FALLITO ", ramo)


## Solo il giorno dopo di un ramo (SHOTS_STEP: dario_arrivato, dario_sbagliato, lello_arrivato,
## lello_sbagliato), per riprendere e confrontare i quattro incontri senza rifare l'arrivo.
func plan_prologo_domani() -> void:
	var ramo := OS.get_environment("SHOTS_STEP")
	var parti := ramo.split("_")
	await _prologo_da(parti[0], parti[1])
	var s := scene()
	var dito := Vector2(195, 420)
	var t0 := Time.get_ticks_msec()
	var n := 0
	while s.fase != "ingresso" and Time.get_ticks_msec() - t0 < 30000:
		if s.attesa_tocco:
			await wait(0.6)
			await shot("domani-%s-battuta" % ramo)
			touch(0, dito, false)
			await frames(2)
			touch(0, dito, true)
		elif s.fase == "domani" and n < 12 and Time.get_ticks_msec() - t0 > 1900 + n * 500:
			n += 1
			await shot("domani-%s-t%02d" % [ramo, n])
		await frames(2)
	var ok: bool = s.fase == "ingresso" and await _ingresso(ramo, dito)
	await wait(0.3)
	await shot("domani-%s-fine" % ramo)
	print("INGRESSO OK " if ok else "INGRESSO FALLITO ", ramo, " memo ", s.memo)


## «Salta» mentre si aspetta al cancello porta al menu finale; chiudendo lì, alla riapertura il
## giorno dopo ricomincia con lo stesso esito (SHOTS_STEP: salta, chiudi, riapri).
func plan_prologo_cancello() -> void:
	var passo := OS.get_environment("SHOTS_STEP")
	if passo == "riapri":
		await _prologo(false)
	else:
		await _prologo_da("lello", "sbagliato")
	var s := scene()
	match passo:
		"salta":
			await _battute_fino_a("ingresso")
			await wait(0.6)
			await tap(center_of(s.salta_btn))
			await wait(0.6)
			var ok: bool = s.fase == "fine" and s.fine_box.visible and s.velo.color.a == 0.0 and s.varchi == 0
			print("SALTA al cancello -> ", s.fase, " velo ", s.velo.color.a)
			print("SALTA CANCELLO OK" if ok else "SALTA CANCELLO FALLITO")
		"chiudi":
			await _battute_fino_a("ingresso")
			await hold(Vector2(0, -56), 20)
			print("CHIUSO AL CANCELLO fase ", s.fase, " z ", snappedf(s.attori.Protagonista.global_position.z, 0.01), " file ", FileAccess.get_file_as_string(s.percorso()))
		"riapri":
			await wait(0.6)
			print("RIAPERTO AL CANCELLO fase ", s.fase, " memo ", s.memo)
			var da_capo: bool = s.fase == "domani" and s.memo.voluto == "lello" and s.memo.esito == "sbagliato"
			await _battute_fino_a("fine")
			var ok: bool = da_capo and s.fase == "fine" and s.varchi == 1
			print("RIAPRI CANCELLO OK" if ok else "RIAPRI CANCELLO FALLITO")


## «Salta» in ogni regia: apertura -> cammino, attesa -> passaggio (comandi pronti), domani -> fine.
func plan_prologo_salta() -> void:
	await _prologo()
	var s := scene()
	await wait(0.8)
	await tap(center_of(s.salta_btn))
	await frames(4)
	print("SALTA apertura -> ", s.fase, " velo ", s.velo.color.a)
	await wait(0.6)
	s.attori.Protagonista.global_position.z = 3.0
	await _fino_a("attesa")
	await wait(3.0)
	await tap(center_of(s.salta_btn))
	await frames(6)
	print("SALTA attesa -> ", s.fase, " pronto ", s.pronto, " battuta visibile ", s.battuta_box.visible, " memo ", s.memo)
	await wait(0.7)
	await shot("prologo-salta-passaggio")
	await _passa("lello", false)
	await _fino_a("reazione")
	await tap(center_of(s.salta_btn))
	await frames(4)
	print("SALTA reazione -> ", s.fase)
	await wait(2.6)
	await tap(center_of(s.salta_btn))
	await frames(6)
	print("SALTA domani -> ", s.fase, " menu ", s.fine_box.visible, " memo ", s.memo)
	await shot("prologo-salta-fine")


## «Salta» premuto mentre un'animazione è a metà: la palla che esce dal cancello e la dissolvenza
## del giorno dopo non devono continuare nella fase successiva.
func plan_prologo_salta_presto() -> void:
	await _prologo()
	var s := scene()
	await wait(0.8)
	await tap(center_of(s.salta_btn))
	await wait(0.6)
	s.attori.Protagonista.global_position.z = 3.0
	await _fino_a("attesa")
	var partenza := Vector3(1.6, s.RAGGIO_PALLA, -6.0)
	var t0 := Time.get_ticks_msec()
	while s.pallone.global_position.distance_to(partenza) > 0.5 and Time.get_ticks_msec() - t0 < 30000:
		await frames(1)
	await wait(0.15)
	await tap(center_of(s.salta_btn))
	await wait(0.5)
	var scarto: float = s.pallone.global_position.distance_to(s._ai_piedi(s.attori.Protagonista))
	print("SALTA con palla in uscita -> ", s.fase, " palla a ", snappedf(scarto, 0.01), " m dai piedi (atteso 0)")
	await _passa("lello", false)
	await _fino_a("reazione")
	print("ESITO dopo il salto ", s.memo)
	await tap(center_of(s.salta_btn))
	await frames(3)
	await tap(center_of(s.salta_btn))
	await wait(1.0)
	print("SALTA nella dissolvenza -> ", s.fase, " velo ", s.velo.color.a, " (atteso 0)")
	var ok: bool = scarto < 0.05 and s.memo.esito == "arrivato" and s.fase == "fine" and s.velo.color.a == 0.0
	print("SALTA PRESTO OK" if ok else "SALTA PRESTO FALLITO")


## Chiusura prima della scelta (al momento del passaggio) e dopo: due avvii per ciascuna.
## SHOTS_STEP: prima_chiudi, prima_riapri, dopo_chiudi, dopo_riapri, ricomincia.
func plan_prologo_riapri() -> void:
	var passo := OS.get_environment("SHOTS_STEP")
	await _prologo(passo in ["prima_chiudi", "dopo_chiudi"])
	var s := scene()
	match passo:
		"prima_chiudi":
			await wait(0.5)
			await tap(center_of(s.salta_btn))
			await frames(4)
			s.attori.Protagonista.global_position.z = 3.0
			await _fino_a("attesa")
			await _battute_fino_a("passaggio")
			print("CHIUSO PRIMA fase ", s.fase, " file ", FileAccess.get_file_as_string(s.percorso()))
		"prima_riapri":
			await wait(0.8)
			print("RIAPERTO PRIMA fase ", s.fase, " pronto ", s.pronto, " memo ", s.memo)
			await shot("prologo-riapri-prima")
			await _passa("dario", false)
			await _fino_a("reazione")
			print("dopo il passaggio memo ", s.memo, " passaggi ", s.passaggi_partiti)
		"dopo_chiudi":
			await wait(0.5)
			await tap(center_of(s.salta_btn))
			await frames(4)
			s.attori.Protagonista.global_position.z = 3.0
			await _fino_a("attesa")
			await wait(1.0)
			await tap(center_of(s.salta_btn))
			await wait(0.8)
			await _passa("lello", false)
			await _fino_a("reazione")
			print("CHIUSO DOPO fase ", s.fase, " file ", FileAccess.get_file_as_string(s.percorso()))
		"dopo_riapri":
			await wait(0.5)
			print("RIAPERTO DOPO fase ", s.fase, " memo ", s.memo)
			await _battute_fino_a("fine")
			await wait(0.3)
			await shot("prologo-riapri-dopo-fine")
			print("fine: memo ", s.memo, " file ", FileAccess.get_file_as_string(s.percorso()))
		"ricomincia":
			await _battute_fino_a("fine")
			s.ricomincia_prologo()
			await frames(10)
			print("RICOMINCIATO fase ", scene().fase, " memo ", scene().memo, " file ", FileAccess.get_file_as_string(scene().percorso()))


## Dal titolo: la voce discreta porta al prologo, «Gioca» continua a portare alla carriera.
func plan_prologo_ingresso() -> void:
	load("res://scenes/prologo.gd").cancella()
	get_tree().change_scene_to_file("res://scenes/title.tscn")
	await wait(4.6)
	await shot("prologo-ingresso-titolo")
	var pulsanti := scene().find_children("*", "Button", true, false)
	var prova: Button
	for b: Button in pulsanti:
		if b.text == T.PROLOGO_VOCE:
			prova = b
	await tap(center_of(prova))
	await wait(0.6)
	print("INGRESSO prologo -> ", scene().name, " fase ", scene().fase)
	get_tree().change_scene_to_file("res://scenes/title.tscn")
	await wait(4.6)
	await tap(center_of(scene().find_children("*", "Button", true, false)[0]))
	await wait(0.8)
	print("INGRESSO carriera -> ", scene().name)


func _tasto(codice: Key, giu: bool) -> void:
	var e := InputEventKey.new()
	e.keycode = codice
	e.physical_keycode = codice
	e.pressed = giu
	Input.parse_input_event(e)


## Dal Mac: frecce per camminare e mirare, Spazio per battute e passaggio.
func plan_prologo_tasti() -> void:
	await _prologo()
	var s := scene()
	await _fino_a("cammino")
	_tasto(KEY_UP, true)
	var arrivato := await _fino_a("attesa", 12.0)
	_tasto(KEY_UP, false)
	print("TASTI cammino con freccia su -> attesa: ", arrivato)
	var t0 := Time.get_ticks_msec()
	while s.fase != "passaggio" and Time.get_ticks_msec() - t0 < 40000:
		if s.attesa_tocco:
			await wait(0.6)
			_tasto(KEY_SPACE, true)
			await frames(2)
			_tasto(KEY_SPACE, false)
		await frames(3)
	while not s.pronto:
		await frames(1)
	await wait(0.6)
	_tasto(KEY_LEFT, true)
	_tasto(KEY_UP, true)
	await wait(0.3)
	print("TASTI mira sinistra+su -> scelto ", s.scelto)
	_tasto(KEY_LEFT, false)
	_tasto(KEY_UP, false)
	await wait(0.2)
	print("TASTI a tasti lasciati la mira resta su ", s.scelto)
	t0 = Time.get_ticks_msec()
	while s.corsia_chiusa and Time.get_ticks_msec() - t0 < 10000:
		await frames(2)
	_tasto(KEY_SPACE, true)
	await frames(2)
	_tasto(KEY_SPACE, false)
	await _fino_a("reazione", 8.0)
	print("TASTI dopo Spazio: passaggi ", s.passaggi_partiti, " memo ", s.memo)
