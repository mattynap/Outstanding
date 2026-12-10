extends Node
## Suoni generati dal codice all'avvio: nessun file audio, nessuna licenza da registrare.

const RATE := 22050
const VOICES := 6

var _sounds := {}
var _players: Array[AudioStreamPlayer] = []
var _next := 0


func _ready() -> void:
	for i in VOICES:
		var p := AudioStreamPlayer.new()
		add_child(p)
		_players.append(p)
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
	}


func play(id: String, volume_db := 0.0) -> void:
	if not _sounds.has(id):
		return
	var p := _players[_next]
	_next = (_next + 1) % VOICES
	p.stream = _sounds[id]
	p.volume_db = volume_db
	p.play()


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
