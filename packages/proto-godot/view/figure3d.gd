@tool
class_name Figure3D
extends Node3D
## Figura provvisoria a blocchi con giunti: cammina da sola quando la si sposta, tiene una posa,
## gira la testa verso chi guarda. Il davanti è -Z, i piedi stanno all'origine.

@export var maglia := Color("c8372d")
@export var pantaloncini := Color("23262d")
@export var pelle := Color("c98d62")
@export var capelli := Color("2a1d18")
@export var altezza := 1.5
@export var ricci := false

## Gradi per giunto (x in avanti, z verso l'esterno a destra); "bacino" è la quota del bacino
## rispetto a quella in piedi.
const POSE := {
	"fermo": {"spallaD": Vector3(0, 0, 7), "spallaS": Vector3(0, 0, -7), "gomitoD": Vector3(8, 0, 0), "gomitoS": Vector3(8, 0, 0)},
	"porta_borsa": {"spallaD": Vector3(25, 0, 12), "gomitoD": Vector3(125, 0, 0), "spallaS": Vector3(0, 0, -7)},
	"posa_borsa": {"busto": Vector3(-18, 0, 0), "spallaD": Vector3(70, 0, 5), "spallaS": Vector3(70, 0, -5), "gomitoD": Vector3(15, 0, 0), "gomitoS": Vector3(15, 0, 0)},
	# Colpevole: spalle chiuse, braccia che pendono davanti.
	"testa_bassa": {"busto": Vector3(-9, 0, 0), "spallaD": Vector3(8, 0, 2), "spallaS": Vector3(8, 0, -2)},
	# Un ginocchio a terra, le due mani sulla scarpa davanti.
	"laccio": {
		"bacino": 0.5, "busto": Vector3(-48, 0, 0),
		"ancaS": Vector3(96, 0, 0), "ginocchioS": Vector3(-100, 0, 0),
		"ancaD": Vector3(8, 0, 0), "ginocchioD": Vector3(-112, 0, 0),
		"spallaD": Vector3(52, 0, -24), "gomitoD": Vector3(18, 0, 0),
		"spallaS": Vector3(52, 0, 6), "gomitoS": Vector3(18, 0, 0),
	},
	"chiama": {"spallaD": Vector3(168, 0, 14), "gomitoD": Vector3(10, 0, 0), "spallaS": Vector3(15, 0, -22), "gomitoS": Vector3(25, 0, 0)},
	"saluto": {"spallaD": Vector3(125, 0, 28), "gomitoD": Vector3(55, 0, 0), "spallaS": Vector3(0, 0, -7)},
	"spallucce": {"spallaD": Vector3(12, 0, 34), "gomitoD": Vector3(75, 0, 0), "spallaS": Vector3(12, 0, -34), "gomitoS": Vector3(75, 0, 0)},
	"indica": {"spallaD": Vector3(84, 0, -4), "gomitoD": Vector3(4, 0, 0), "spallaS": Vector3(0, 0, -7)},
	# Il braccio si apre verso il campo: «entra».
	"vieni": {"spallaS": Vector3(30, 0, -78), "gomitoS": Vector3(20, 0, 0), "spallaD": Vector3(0, 0, 7)},
	"mani_fianchi": {"spallaD": Vector3(-12, 0, 38), "gomitoD": Vector3(95, 0, -60), "spallaS": Vector3(-12, 0, -38), "gomitoS": Vector3(95, 0, 60)},
}
const GIUNTI := ["busto", "spallaD", "gomitoD", "spallaS", "gomitoS", "ancaD", "ginocchioD", "ancaS", "ginocchioS"]
const MORBIDEZZA := 7.0

## Posa in corso (chiave di POSE).
var posa := "fermo"
## Chi o cosa guarda: un nodo, oppure niente (davanti a sé).
var sguardo: Node3D
## 0 guarda dritto, 1 tiene gli occhi a terra.
var capo_giu := 0.0
## Rapidità con cui gira la testa: bassa per uno sguardo che si abbassa piano.
var sguardo_vel := 5.0
## Le mani tirano il laccio: piccoli strappi sui gomiti.
var tira := false
## Direzione del corpo, in radianti; la figura ci arriva girandosi.
var rivolto := 0.0
var gira_vel := 9.0

var _j := {}
var _ora := {}
var _bacino_ora := 1.0
var _prima := Vector3.ZERO
var _fase := 0.0
var _andatura := 0.0
var _capo := Vector2.ZERO
var _t := 0.0
var _calcio := -1.0


func _ready() -> void:
	_costruisci()
	rivolto = rotation.y
	_prima = global_position
	for g: String in GIUNTI:
		_ora[g] = Vector3.ZERO


func _mat(c: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = 0.9
	return m


func _pezzo(su: Node3D, misura: Vector3, centro: Vector3, m: Material) -> MeshInstance3D:
	var box := BoxMesh.new()
	box.size = misura * altezza
	box.material = m
	var p := MeshInstance3D.new()
	p.mesh = box
	p.position = centro * altezza
	su.add_child(p)
	return p


func _giunto(su: Node3D, nome: String, dove: Vector3) -> Node3D:
	var n := Node3D.new()
	n.name = nome
	n.position = dove * altezza
	su.add_child(n)
	_j[nome] = n
	return n


func _costruisci() -> void:
	if _j.has("bacino"):
		return
	var m_maglia := _mat(maglia)
	var m_corti := _mat(pantaloncini)
	var m_pelle := _mat(pelle)
	var m_capelli := _mat(capelli)
	var m_bianco := _mat(Color("ece6da"))
	var m_scuro := _mat(Color("1b1a1c"))
	var bacino := _giunto(self, "bacino", Vector3(0, 0.53, 0))
	_pezzo(bacino, Vector3(0.19, 0.1, 0.115), Vector3(0, -0.015, 0), m_corti)
	var busto := _giunto(bacino, "busto", Vector3(0, 0.03, 0))
	_pezzo(busto, Vector3(0.235, 0.275, 0.12), Vector3(0, 0.145, 0), m_maglia)
	var collo := _giunto(busto, "collo", Vector3(0, 0.29, 0))
	_pezzo(collo, Vector3(0.06, 0.04, 0.06), Vector3(0, 0.01, 0), m_pelle)
	# Testa grande, da ragazzino: è lei che deve dire dove guarda.
	_pezzo(collo, Vector3(0.15, 0.16, 0.155), Vector3(0, 0.11, 0), m_pelle)
	_pezzo(collo, Vector3(0.028, 0.035, 0.03), Vector3(0, 0.095, -0.088), m_pelle)
	for x: float in [-0.036, 0.036]:
		_pezzo(collo, Vector3(0.024, 0.026, 0.01), Vector3(x, 0.125, -0.079), m_scuro)
	var gonfio := 0.03 if ricci else 0.0
	_pezzo(collo, Vector3(0.165 + gonfio, 0.07 + gonfio, 0.17 + gonfio), Vector3(0, 0.175 + gonfio / 2.0, 0.005), m_capelli)
	_pezzo(collo, Vector3(0.165 + gonfio, 0.13, 0.06 + gonfio / 2.0), Vector3(0, 0.125, 0.06), m_capelli)
	for lato: Array in [["D", 1.0], ["S", -1.0]]:
		var s: float = lato[1]
		var spalla := _giunto(busto, "spalla" + lato[0], Vector3(0.14 * s, 0.265, 0))
		_pezzo(spalla, Vector3(0.062, 0.13, 0.066), Vector3(0, -0.055, 0), m_maglia)
		_pezzo(spalla, Vector3(0.046, 0.06, 0.05), Vector3(0, -0.135, 0), m_pelle)
		var gomito := _giunto(spalla, "gomito" + lato[0], Vector3(0, -0.165, 0))
		_pezzo(gomito, Vector3(0.044, 0.15, 0.046), Vector3(0, -0.075, 0), m_pelle)
		# Mano un po' più grande del vero: i gesti si leggono da lì.
		_pezzo(gomito, Vector3(0.056, 0.062, 0.04), Vector3(0, -0.175, 0), m_pelle)
		var anca := _giunto(bacino, "anca" + lato[0], Vector3(0.058 * s, -0.03, 0))
		_pezzo(anca, Vector3(0.088, 0.115, 0.1), Vector3(0, -0.055, 0), m_corti)
		_pezzo(anca, Vector3(0.068, 0.13, 0.074), Vector3(0, -0.175, 0), m_pelle)
		var ginocchio := _giunto(anca, "ginocchio" + lato[0], Vector3(0, -0.24, 0))
		_pezzo(ginocchio, Vector3(0.058, 0.14, 0.062), Vector3(0, -0.07, 0), m_pelle)
		_pezzo(ginocchio, Vector3(0.064, 0.08, 0.068), Vector3(0, -0.175, 0), m_bianco)
		_pezzo(ginocchio, Vector3(0.074, 0.045, 0.16), Vector3(0, -0.235, -0.036), m_bianco)


## Calcio col destro: carica e affondo in circa un terzo di secondo.
func calcia() -> void:
	_calcio = 0.0


## Porta subito corpo e testa nella posa di arrivo: serve ai tagli di montaggio.
func scatta() -> void:
	var meta: Dictionary = POSE.get(posa, {})
	for g: String in GIUNTI:
		_ora[g] = meta.get(g, Vector3.ZERO)
	_bacino_ora = meta.get("bacino", 1.0)
	rotation.y = rivolto
	_prima = global_position
	_andatura = 0.0


## Gira il corpo verso un punto del mondo.
func verso(punto: Vector3) -> void:
	var d := punto - global_position
	if Vector2(d.x, d.z).length() > 0.05:
		rivolto = atan2(-d.x, -d.z)


func _process(delta: float) -> void:
	if Engine.is_editor_hint() or delta <= 0.0:
		return
	_t += delta
	var k := 1.0 - exp(-delta * MORBIDEZZA)
	rotation.y = lerp_angle(rotation.y, rivolto, 1.0 - exp(-delta * gira_vel))

	# Andatura: gambe e braccia seguono la strada fatta davvero, i piedi non pattinano troppo.
	var passo := global_position - _prima
	_prima = global_position
	passo.y = 0.0
	var vel := passo.length() / delta
	_andatura = lerpf(_andatura, clampf(vel / 4.5, 0.0, 1.0), k)
	_fase += passo.length() / (0.36 * altezza) * (1.0 - 0.3 * _andatura)

	var meta: Dictionary = POSE.get(posa, {})
	_bacino_ora = lerpf(_bacino_ora, meta.get("bacino", 1.0), k)
	for g: String in GIUNTI:
		_ora[g] = _ora[g].lerp(meta.get(g, Vector3.ZERO), k)

	var out := {}
	for g: String in GIUNTI:
		out[g] = _ora[g]
	var a := _andatura
	if a > 0.02:
		var ampiezza := lerpf(20.0, 46.0, a) * minf(1.0, a * 6.0)
		var s := sin(_fase)
		out.ancaD += Vector3(ampiezza * s, 0, 0)
		out.ancaS += Vector3(-ampiezza * s, 0, 0)
		out.ginocchioD += Vector3(-ampiezza * 1.5 * maxf(0.0, -cos(_fase)), 0, 0)
		out.ginocchioS += Vector3(-ampiezza * 1.5 * maxf(0.0, cos(_fase)), 0, 0)
		out.busto += Vector3(-4.0 - 10.0 * a, 0, 0)
		# Un braccio impegnato in un gesto resta nel gesto anche camminando.
		for lato: Array in [["D", -1.0], ["S", 1.0]]:
			if absf(_ora["spalla" + lato[0]].x) < 20.0:
				out["spalla" + lato[0]] += Vector3(ampiezza * 0.8 * s * lato[1], 0, 0)
				out["gomito" + lato[0]] += Vector3(55.0 * a, 0, 0)
	if tira:
		var strappo := maxf(0.0, sin(_t * 9.0)) * 16.0
		out.gomitoD += Vector3(strappo, 0, 0)
		out.gomitoS += Vector3(strappo, 0, 0)
		out.busto += Vector3(strappo * 0.12, 0, 0)
	if _calcio >= 0.0:
		_calcio += delta / 0.34
		var c := _calcio
		var gamba := lerpf(-38.0, 62.0, smoothstep(0.25, 0.6, c)) * (1.0 - smoothstep(0.7, 1.0, c)) if c > 0.0 else 0.0
		gamba = lerpf(0.0, gamba, smoothstep(0.0, 0.2, c))
		out.ancaD += Vector3(gamba, 0, 0)
		out.ginocchioD += Vector3(-55.0 * (1.0 - smoothstep(0.2, 0.55, c)) * smoothstep(0.0, 0.2, c), 0, 0)
		out.spallaS += Vector3(30.0 * sin(PI * clampf(c, 0.0, 1.0)), 0, 0)
		if _calcio >= 1.0:
			_calcio = -1.0
	for g: String in GIUNTI:
		var r: Vector3 = out[g]
		_j[g].rotation = Vector3(deg_to_rad(r.x), deg_to_rad(r.y), deg_to_rad(r.z))
	var molleggio := absf(sin(_fase)) * 0.012 * a
	_j.bacino.position.y = (0.53 * _bacino_ora + molleggio) * altezza

	# Testa: verso chi guarda, entro quanto un collo può girare; poi gli occhi a terra.
	var voluto := Vector2.ZERO
	if sguardo and is_instance_valid(sguardo):
		var occhi: Vector3 = _j.collo.global_position
		var meta_occhi := sguardo.global_position
		if sguardo is Figure3D:
			meta_occhi = sguardo._j.collo.global_position + Vector3(0, 0.1 * sguardo.altezza, 0)
		var d := (global_transform.basis.inverse() * (meta_occhi - occhi)).normalized()
		voluto.x = clampf(atan2(-d.x, -d.z), -1.25, 1.25)
		voluto.y = clampf(asin(clampf(d.y, -1.0, 1.0)), -0.6, 0.6)
	voluto.y -= capo_giu * 0.72
	# La testa compensa il busto piegato, così a terra guarda davvero a terra e non oltre.
	voluto.y -= deg_to_rad(out.busto.x) * 0.5
	_capo = _capo.lerp(voluto, 1.0 - exp(-delta * sguardo_vel))
	_j.collo.rotation = Vector3(_capo.y, _capo.x, 0)
