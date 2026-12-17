extends Node
## Tutto l'audio del gioco. Effetti generati dal codice all'avvio; musica e brusio sono file
## sintetizzati da tools/make-music.ts. Nessun asset esterno, nessuna licenza da registrare.
##
## Canali: Musica (attraverso MusicaSotto, che la abbassa sotto i momenti forti), Effetti, Ambiente.
## I cursori delle impostazioni agiscono sui canali, mai sui singoli suoni.

const RATE := 22050
const VOICES := 6
const BUS_MUSIC := &"Musica"
const BUS_DUCK := &"MusicaSotto"
const BUS_SFX := &"Effetti"
const BUS_AMBIENCE := &"Ambiente"
const CHANNELS := {"music": BUS_MUSIC, "sfx": BUS_SFX, "ambience": BUS_AMBIENCE}
const DEFAULTS := {"music": 0.7, "sfx": 0.9, "ambience": 0.7}
## Livello dei file rispetto agli effetti: i brani sono a circa -18 LUFS, devono stare sotto.
const MUSIC_DB := -11.0
const FADE_S := 0.7
const DUCK_DB := -9.0
## Brusio: da un campetto con nove persone a uno stadio pieno, più la spinta vicino alla porta.
const CROWD_DB := [-30.0, -12.0]
const CROWD_TENSION_DB := 3.0
const CROWD_ROAR_DB := 6.0
## Variazione degli effetti ripetuti: semitoni in più o in meno a ogni colpo.
const VARY := {"kick": 1.5, "thud": 2.0, "tap": 0.5, "catch": 1.5, "whoosh": 2.0}

var levels := DEFAULTS.duplicate()
var muted := false
var SETTINGS_PATH := "user://settings.json"

var _sounds := {}
var _players: Array[AudioStreamPlayer] = []
var _next := 0
var _music: Array[AudioStreamPlayer] = []
var _music_on := 0
var _music_id := ""
var _music_tweens: Array = [null, null]
var _crowd: AudioStreamPlayer
var _crowd_far: AudioStreamPlayer
var _crowd_level := -1.0
var _crowd_tension := 0.0
var _crowd_roar := 0.0
var _duck_tween: Tween


func _ready() -> void:
	# Deve suonare anche con l'albero in pausa e nei cambi di scena.
	process_mode = Node.PROCESS_MODE_ALWAYS
	if OS.get_environment("SHOTS_PLAN") != "" or "res://test/shots.tscn" in OS.get_cmdline_args():
		SETTINGS_PATH = "user://settings-test.json"
	_build_buses()
	_load_settings()
	for i in VOICES:
		var p := AudioStreamPlayer.new()
		p.bus = BUS_SFX
		add_child(p)
		_players.append(p)
	for i in 2:
		var m := AudioStreamPlayer.new()
		m.bus = BUS_MUSIC
		m.volume_db = -80.0
		add_child(m)
		_music.append(m)
	_crowd = _ambience_player(1.0)
	# Secondo strato più grave e sfasato: con tanta gente il brusio si fa più fitto.
	_crowd_far = _ambience_player(0.78)
	var rng := RandomNumberGenerator.new()
	rng.seed = 11
	_sounds = {
		"kick": _make(0.14, func(t: float, k: float) -> float:
			return (sin(TAU * (140.0 - 520.0 * t) * t) * 0.9 + rng.randf_range(-0.5, 0.5) * exp(-t * 90.0)) * exp(-t * 26.0)),
		"thud": _make(0.12, func(t: float, k: float) -> float:
			return (sin(TAU * 95.0 * t) * 0.7 + rng.randf_range(-0.3, 0.3)) * exp(-t * 34.0)),
		"post": _make(0.45, func(t: float, k: float) -> float:
			return (sin(TAU * 880.0 * t) + 0.6 * sin(TAU * 1370.0 * t) + 0.3 * sin(TAU * 2210.0 * t)) * 0.4 * exp(-t * 9.0)),
		"whistle": _make(0.42, func(t: float, k: float) -> float:
			return sin(TAU * 2350.0 * t + 2.5 * sin(TAU * 38.0 * t)) * 0.35 * minf(1.0, t * 60.0) * minf(1.0, (1.0 - k) * 12.0)),
		"tap": _make(0.05, func(t: float, k: float) -> float:
			return sin(TAU * 700.0 * t) * 0.3 * (1.0 - k)),
		"coin": _make(0.22, func(t: float, k: float) -> float:
			return sin(TAU * (988.0 if t < 0.07 else 1319.0) * t) * 0.3 * exp(-maxf(0.0, t - 0.07) * 14.0)),
		# Gol subito: due note che scendono, cupe.
		"concede": _make(0.5, func(t: float, k: float) -> float:
			return (sin(TAU * (196.0 if t < 0.2 else 147.0) * t) + 0.4 * sin(TAU * (98.0 if t < 0.2 else 73.5) * t)) * 0.35 * minf(1.0, t * 80.0) * (1.0 - k)),
		"cheer": _noise(1.9, rng, 0.16, func(k: float) -> float: return minf(1.0, k * 7.0) * pow(1.0 - k, 1.4)),
		"ooh": _noise(0.7, rng, 0.06, func(k: float) -> float: return sin(PI * k) * 0.6),
		# Parata bloccata: lo schiocco dei guanti, secco e sordo, diverso dalla respinta.
		"catch": _make(0.16, func(t: float, k: float) -> float:
			return (rng.randf_range(-1.0, 1.0) * exp(-t * 70.0) * 0.7 + sin(TAU * 150.0 * t) * exp(-t * 30.0) * 0.6) * 0.8),
		# Tiro fuori: il pubblico che sospira, un rumore che cala.
		"sigh": _noise(0.9, rng, 0.035, func(k: float) -> float: return minf(1.0, k * 9.0) * pow(1.0 - k, 2.0) * 0.8),
		# Dribbling riuscito: una sferzata d'aria.
		"whoosh": _noise(0.22, rng, 0.45, func(k: float) -> float: return sin(PI * k) * sin(PI * k) * 0.35),
		# Tempo scaduto: due fischi brevi.
		"whistle_end": _make(0.6, func(t: float, k: float) -> float:
			var on := t < 0.2 or (t > 0.3 and t < 0.56)
			return sin(TAU * 2350.0 * t + 2.5 * sin(TAU * 38.0 * t)) * (0.32 if on else 0.0)),
		# Fine partita: quattro note che salgono per la vittoria, tre che scendono per la sconfitta.
		"win": _make(0.9, func(t: float, k: float) -> float:
			var f: float = [523.25, 659.25, 783.99, 1046.5][mini(3, int(t / 0.14))]
			var local := t - mini(3, int(t / 0.14)) * 0.14
			return (_square(f * t) * 0.5 + sin(TAU * f * 0.5 * t) * 0.5) * 0.3 * minf(1.0, local * 200.0) * exp(-local * (3.0 if t > 0.42 else 7.0))),
		"lose": _make(0.9, func(t: float, k: float) -> float:
			var f: float = [392.0, 329.63, 261.63][mini(2, int(t / 0.22))]
			var local := t - mini(2, int(t / 0.22)) * 0.22
			return (_square(f * t) * 0.35 + sin(TAU * f * 0.5 * t) * 0.65) * 0.3 * minf(1.0, local * 200.0) * exp(-local * (2.5 if t > 0.44 else 5.0))),
		# Cancello spinto a mano: il cardine arrugginito che geme salendo, più un colpo di ferro.
		"cardine": _make(0.55, func(t: float, k: float) -> float:
			var gemito := sin(TAU * (310.0 + 260.0 * k) * t + 3.0 * sin(TAU * 23.0 * t)) * 0.16 * sin(PI * k)
			return gemito + sin(TAU * 118.0 * t) * 0.35 * exp(-t * 42.0)),
	}


func _exit_tree() -> void:
	# Alla chiusura i lettori lasciano i brani, altrimenti il motore li segnala come ancora in uso.
	for t: Variant in _music_tweens + [_duck_tween]:
		if t:
			t.kill()
	for p: AudioStreamPlayer in get_children():
		p.stop()
		p.stream = null


func play(id: String, volume_db := 0.0) -> void:
	if not _sounds.has(id):
		return
	var p := _players[_next]
	_next = (_next + 1) % VOICES
	p.stream = _sounds[id]
	p.volume_db = volume_db
	# Lo stesso calcio non suona mai identico due volte di fila.
	var semis: float = VARY.get(id, 0.0)
	p.pitch_scale = pow(2.0, randf_range(-semis, semis) / 12.0)
	p.play()


static func _square(cycles: float) -> float:
	return 1.0 if fposmod(cycles, 1.0) < 0.5 else -1.0


# ------------------------------------------------------------------ canali e impostazioni


func _build_buses() -> void:
	# Ordine: chi riceve viene prima di chi manda.
	for b: Array in [[BUS_DUCK, &"Master"], [BUS_MUSIC, BUS_DUCK], [BUS_SFX, &"Master"], [BUS_AMBIENCE, &"Master"]]:
		if AudioServer.get_bus_index(b[0]) >= 0:
			continue
		AudioServer.add_bus()
		var idx := AudioServer.bus_count - 1
		AudioServer.set_bus_name(idx, b[0])
		AudioServer.set_bus_send(idx, b[1])
	# Rete di sicurezza contro i picchi sommati, non un modo di mixare.
	var limit := AudioEffectHardLimiter.new()
	limit.ceiling_db = -1.0
	AudioServer.add_bus_effect(0, limit)


func _load_settings() -> void:
	if FileAccess.file_exists(SETTINGS_PATH):
		var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(SETTINGS_PATH))
		if typeof(data) == TYPE_DICTIONARY:
			for k: String in levels:
				levels[k] = clampf(float(data.get(k, DEFAULTS[k])), 0.0, 1.0)
			muted = bool(data.get("muted", false))
	_apply()


func _apply() -> void:
	AudioServer.set_bus_mute(0, muted)
	for k: String in CHANNELS:
		var idx := AudioServer.get_bus_index(CHANNELS[k])
		var gain: float = levels[k]
		# Cursore al quadrato: il cambio si sente lungo tutta la corsa; a zero è silenzio vero.
		AudioServer.set_bus_mute(idx, gain <= 0.0)
		AudioServer.set_bus_volume_db(idx, linear_to_db(maxf(gain * gain, 0.0001)))


func set_level(channel: String, value: float) -> void:
	levels[channel] = clampf(value, 0.0, 1.0)
	_apply()
	_save_settings()


func set_muted(on: bool) -> void:
	muted = on
	_apply()
	_save_settings()


func _save_settings() -> void:
	var f := FileAccess.open(SETTINGS_PATH, FileAccess.WRITE)
	if f:
		var data := levels.duplicate()
		data["muted"] = muted
		f.store_string(JSON.stringify(data))


# ------------------------------------------------------------------ musica


static func _loop(path: String) -> AudioStreamWAV:
	var w: AudioStreamWAV = load(path)
	w.loop_mode = AudioStreamWAV.LOOP_FORWARD
	w.loop_begin = 0
	w.loop_end = int(w.get_length() * w.mix_rate)
	return w


## Brano di sottofondo: title, city, match, story; stringa vuota per il silenzio.
## Lo stesso brano già in corso prosegue; un brano nuovo entra in dissolvenza sul vecchio.
func music(id: String) -> void:
	if id == _music_id:
		return
	_music_id = id
	var out := _music[_music_on]
	_music_on = 1 - _music_on
	var into := _music[_music_on]
	# Due cambi ravvicinati: le dissolvenze vecchie non devono contendersi il volume.
	for t: Tween in _music_tweens:
		if t:
			t.kill()
	var fade := create_tween()
	fade.tween_property(out, "volume_db", -80.0, FADE_S)
	fade.tween_callback(out.stop)
	_music_tweens = [fade, null]
	if id != "":
		into.stream = _loop("res://assets/music/%s.wav" % id)
		into.volume_db = -40.0
		into.play()
		_music_tweens[1] = create_tween()
		_music_tweens[1].tween_property(into, "volume_db", MUSIC_DB, FADE_S)
	else:
		into.stop()


## Abbassa la musica per qualche secondo sotto un momento forte, senza toccare il cursore.
func duck(seconds: float) -> void:
	var idx := AudioServer.get_bus_index(BUS_DUCK)
	if _duck_tween:
		_duck_tween.kill()
	_duck_tween = create_tween()
	_duck_tween.tween_method(func(db: float) -> void: AudioServer.set_bus_volume_db(idx, db), AudioServer.get_bus_volume_db(idx), DUCK_DB, 0.12)
	_duck_tween.tween_interval(seconds)
	_duck_tween.tween_method(func(db: float) -> void: AudioServer.set_bus_volume_db(idx, db), DUCK_DB, 0.0, 0.6)


# ------------------------------------------------------------------ ambiente dello stadio


func _ambience_player(pitch: float) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new()
	p.bus = BUS_AMBIENCE
	p.stream = _loop("res://assets/music/crowd.wav")
	p.pitch_scale = pitch
	p.volume_db = -80.0
	add_child(p)
	return p


## Brusio del pubblico: level 0..1 è quanta gente c'è; un valore negativo lo spegne.
func crowd(level: float) -> void:
	_crowd_level = level
	_crowd_tension = 0.0
	_crowd_roar = 0.0
	for p: AudioStreamPlayer in [_crowd, _crowd_far]:
		if level < 0.0:
			p.stop()
		elif not p.playing:
			p.play(randf() * p.stream.get_length())


## Quanto l'azione è vicina alla porta, 0..1: il brusio sale con l'attesa.
func crowd_tension(v: float) -> void:
	_crowd_tension = clampf(v, 0.0, 1.0)


## Boato che si spegne da solo, sopra il brusio: al gol.
func crowd_roar() -> void:
	_crowd_roar = 1.0


func crowd_db() -> float:
	return lerpf(CROWD_DB[0], CROWD_DB[1], _crowd_level) + CROWD_TENSION_DB * _crowd_tension + CROWD_ROAR_DB * _crowd_roar


func _process(delta: float) -> void:
	if _crowd_level < 0.0:
		return
	_crowd_roar = maxf(0.0, _crowd_roar - delta / 2.5)
	var db := crowd_db()
	_crowd.volume_db = lerpf(_crowd.volume_db, db, minf(1.0, delta * 6.0))
	# Il secondo strato entra solo quando la tribuna è grande.
	var far := db - 4.0 if _crowd_level > 0.35 else -80.0
	_crowd_far.volume_db = lerpf(_crowd_far.volume_db, far, minf(1.0, delta * 3.0))


# ------------------------------------------------------------------ sintesi degli effetti


## Un suono da una formula: tempo in secondi e avanzamento 0..1.
func _make(seconds: float, wave: Callable) -> AudioStreamWAV:
	var n := int(seconds * RATE)
	var data := PackedByteArray()
	data.resize(n * 2)
	for i in n:
		var v: float = clampf(wave.call(float(i) / RATE, float(i) / n), -1.0, 1.0)
		data.encode_s16(i * 2, int(v * 32000.0))
	return _wav(data)


## Folla: rumore addolcito (più basso smooth = più cupo) con un inviluppo.
func _noise(seconds: float, rng: RandomNumberGenerator, smooth: float, envelope: Callable) -> AudioStreamWAV:
	var n := int(seconds * RATE)
	var data := PackedByteArray()
	data.resize(n * 2)
	var low := 0.0
	for i in n:
		low += (rng.randf_range(-1.0, 1.0) - low) * smooth
		var v: float = clampf(low * 3.0 * envelope.call(float(i) / n), -1.0, 1.0)
		data.encode_s16(i * 2, int(v * 32000.0))
	return _wav(data)


func _wav(data: PackedByteArray) -> AudioStreamWAV:
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = RATE
	w.stereo = false
	w.data = data
	return w
