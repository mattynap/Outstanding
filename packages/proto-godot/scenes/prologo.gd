extends Node3D
## Prologo di prova «Il posto sul muretto»: arrivo al cancello, attesa di Dario, primo passaggio
## con due compagni liberi, il giorno dopo. Stato in un file suo, separato dalla carriera.
##
## La regia sta nel nodo Regia (AnimationPlayer): ogni animazione ha una traccia di chiamate ai
## metodi qui sotto (ripresa, vai, gesto, sguardo, capo, battuta, pausa_dario...). Le inquadrature
## sono le Camera3D sotto Riprese, i punti di scena i Marker3D sotto Segni: spostarli nell'editor
## non tocca la logica della scelta.

@export_group("Regia")
## Secondi in cui Dario resta chino sul laccio prima di parlare.
@export_range(0.0, 8.0, 0.1) var pausa_dario_s := 1.8
@export var velocita_cammino := 2.4
@export_group("Passaggio")
@export_range(0.0, 100.0, 1.0) var abilita_passaggio := 40.0
## Entro quanti gradi dalla mira un compagno diventa il destinatario.
@export_range(5.0, 60.0, 1.0) var cono_mira := 34.0

const SAVE_VERSION := 1
const GUARDIA_MS := 450.0
const RAGGIO_JOYSTICK := 60.0
const RAGGIO_PASSA := 40.0
## Corridoio del vicolo in cui si cammina e linea oltre cui parte l'attesa.
const VICOLO := {"x": 2.7, "z_fondo": 13.5, "z_arrivo": 3.1}
const RAGGIO_PALLA := 0.11
const TICK_MASSIMI := 260
## Ultimi passi del giorno dopo: fra i due muretti si passa solo dal varco, e il cancello chiuso
## si apre spingendolo (dall'inizio della spinta a "z_aperto" l'anta arriva a "gradi").
const VARCO := {"x_min": -0.12, "x_max": 0.52, "z_muro": 0.8, "z_spinta": 1.05, "z_aperto": 0.5, "z_dentro": -1.2, "z_fondo": 7.5, "gradi": 72.0, "gradi_s": 150.0, "freno": 0.55}
const ATTESA_AVVISO_S := 5.0
## Le maglie bianche tagliano la linea verso un compagno: a che punto della linea, quanto si
## allargano, con che ritmo.
const MARCATURE := {
	"Bianco1": {"su": "Dario", "dove": 0.58, "largo": 1.9, "ritmo": 1.1, "sfasa": 0.0},
	"Bianco2": {"su": "Lello", "dove": 0.55, "largo": 2.3, "ritmo": 0.9, "sfasa": 1.3},
}

var fase := ""
## Ciò che resta dopo la chiusura: fase (arrivo, passaggio, fatto), chi volevi servire, com'è andata.
var memo := {"fase": "arrivo", "voluto": "", "esito": ""}
var giro_regia := 0
var attesa_tocco := false
var tocco_da := 0.0
var router: PointerRouter
var safe := {"top": 0.0, "bottom": 0.0}

var attori := {}
var anta: Node3D
var movimenti := {}
var cam_tween: Tween
var liberi: Array[Tween] = []
var borsa_in_spalla := true

# Partitella di sfondo.
var giro: Array = []
var case := {}
var mete := {}
var palla_di: Node3D
var volo := {}
var prossimo_tocco := 0.0
var rng := RandomNumberGenerator.new()
var orologio := 0.0

# Passaggio.
var params: Dictionary
var pronto := false
var tp := 0.0
var basi := {}
var prima_pos := {}
var velocita := {}
var scelto := ""
var corsia_chiusa := false
var calcio := {}
var sim := {}
var tick_volo := 0
var passaggi_partiti := 0
var tasto_passa := false
var fermo_da := 0.0
var ospite: Figure3D
var varchi := 0
## Durata vera dell'ultima pausa di Dario, per le prove.
var pausa_misurata := 0.0

@onready var camera: Camera3D = $Camera
@onready var regia: AnimationPlayer = $Regia
@onready var segni: Node3D = $Segni
@onready var riprese: Node3D = $Riprese
@onready var pallone: Node3D = $Pallone
@onready var borsa_rossa: Node3D = $BorsaRossa
@onready var borsa_blu: Node3D = $BorsaBlu

var ui: Control
var overlay: Control
var velo: ColorRect
var cartello: Label
var avviso: Label
var salta_btn: Button
var battuta_box: PanelContainer
var chi_label: Label
var riga_label: Label
var fine_box: PanelContainer
var fine_riga: Label
var nomi := {}
var anello: MeshInstance3D


static func percorso() -> String:
	return "user://prologo-test.json" if Game.testing else "user://prologo.json"


static func cancella() -> void:
	if FileAccess.file_exists(percorso()):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(percorso()))


func _ready() -> void:
	Sfx.crowd(-1.0)
	Sfx.music("")
	Input.use_accumulated_input = false
	rng.seed = 7
	safe = Game.safe_margins()
	for f: Node in $Attori.get_children():
		attori[f.name] = f
	anta = $Cancello.find_child("Anta", true, false)
	params = SimParams.defaults()
	# Il campetto è più piccolo del campo di gara: la palla esce ai suoi bordi veri.
	params.field.halfWidth = 7.0
	params.field.goalLineY = 24.0
	router = PointerRouter.new(get_viewport().get_visible_rect().size.x, _pulsanti, RAGGIO_JOYSTICK)
	_costruisci_ui()
	_carica()
	velo.color.a = 1.0
	match memo.fase:
		"fatto":
			_avvia_domani()
		"passaggio":
			_disponi_base()
			_entra_passaggio(false)
		_:
			_avvia_apertura()


func _exit_tree() -> void:
	Input.use_accumulated_input = true


# ------------------------------------------------------------------ memoria


func _carica() -> void:
	if not FileAccess.file_exists(percorso()):
		return
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(percorso()))
	if typeof(data) != TYPE_DICTIONARY or int(data.get("version", 0)) != SAVE_VERSION:
		return
	var f := String(data.get("fase", "arrivo"))
	var v := String(data.get("voluto", ""))
	var e := String(data.get("esito", ""))
	# Un «fatto» senza destinatario o esito validi non è una scelta: si riparte.
	if f == "fatto" and not (v in ["dario", "lello"] and e in ["arrivato", "sbagliato"]):
		return
	if f in ["arrivo", "passaggio", "fatto"]:
		memo = {"fase": f, "voluto": v, "esito": e}


func _salva() -> void:
	var data := memo.duplicate()
	data["version"] = SAVE_VERSION
	var f := FileAccess.open(percorso(), FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(data))


# ------------------------------------------------------------------ interfaccia


func _costruisci_ui() -> void:
	ui = Game.ui_root(self)
	overlay = Control.new()
	overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.draw.connect(_disegna)
	ui.add_child(overlay)
	for id: String in ["dario", "lello"]:
		var n := Pal.outlined(T.PROLOGO_NOMI[id], 14)
		n.autowrap_mode = TextServer.AUTOWRAP_OFF
		n.visible = false
		n.mouse_filter = Control.MOUSE_FILTER_IGNORE
		ui.add_child(n)
		nomi[id] = n
	velo = ColorRect.new()
	velo.color = Color(Pal.BACKDROP, 0.0)
	velo.set_anchors_preset(Control.PRESET_FULL_RECT)
	velo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(velo)
	cartello = Pal.outlined(T.PROLOGO_DOMANI, 30, Pal.ACCENT)
	cartello.set_anchors_preset(Control.PRESET_FULL_RECT)
	cartello.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	cartello.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cartello.modulate.a = 0.0
	ui.add_child(cartello)

	var margin := MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin.add_theme_constant_override("margin_top", int(12 + safe.top))
	margin.add_theme_constant_override("margin_bottom", int(14 + safe.bottom))
	margin.add_theme_constant_override("margin_left", 10)
	margin.add_theme_constant_override("margin_right", 10)
	ui.add_child(margin)
	var col := VBoxContainer.new()
	col.mouse_filter = Control.MOUSE_FILTER_IGNORE
	margin.add_child(col)
	var testa := HBoxContainer.new()
	testa.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(testa)
	var vuoto := Control.new()
	vuoto.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vuoto.mouse_filter = Control.MOUSE_FILTER_IGNORE
	testa.add_child(vuoto)
	salta_btn = Pal.button(T.PROLOGO_SALTA)
	salta_btn.custom_minimum_size = Vector2(84, 44)
	salta_btn.pressed.connect(salta)
	testa.add_child(salta_btn)
	avviso = Pal.outlined("", 15)
	avviso.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(avviso)
	var gap := Control.new()
	gap.size_flags_vertical = Control.SIZE_EXPAND_FILL
	gap.mouse_filter = Control.MOUSE_FILTER_IGNORE
	col.add_child(gap)

	battuta_box = PanelContainer.new()
	battuta_box.add_theme_stylebox_override("panel", Pal.box(Color(Pal.PANEL, 0.94), Pal.LINE, 4, 14))
	battuta_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	battuta_box.visible = false
	col.add_child(battuta_box)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 6)
	box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	battuta_box.add_child(box)
	chi_label = Pal.label("", 14, Pal.ACCENT)
	box.add_child(chi_label)
	riga_label = Pal.wrapped("", 17)
	box.add_child(riga_label)
	var tocca := Pal.label(T.PROLOGO_TOCCA, 12, Pal.DIM)
	tocca.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	box.add_child(tocca)

	fine_box = PanelContainer.new()
	fine_box.add_theme_stylebox_override("panel", Pal.box(Color(Pal.PANEL, 0.94), Pal.LINE, 4, 14))
	fine_box.visible = false
	col.add_child(fine_box)
	var fine := VBoxContainer.new()
	fine.add_theme_constant_override("separation", 8)
	fine_box.add_child(fine)
	fine.add_child(Pal.label(T.PROLOGO_TITOLO, 18, Pal.ACCENT))
	fine_riga = Pal.wrapped("", 15)
	fine.add_child(fine_riga)
	var rivedi := Pal.button(T.PROLOGO_RIVEDI, true)
	rivedi.pressed.connect(_avvia_domani)
	fine.add_child(rivedi)
	var ricomincia := Pal.button(T.PROLOGO_RICOMINCIA)
	ricomincia.pressed.connect(ricomincia_prologo)
	fine.add_child(ricomincia)
	var esci := Pal.button(T.PROLOGO_ESCI)
	esci.pressed.connect(func() -> void: get_tree().change_scene_to_file("res://scenes/title.tscn"))
	fine.add_child(esci)

	# Anello a terra sotto il compagno che stai per servire.
	var toro := TorusMesh.new()
	toro.inner_radius = 0.62
	toro.outer_radius = 0.78
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.albedo_color = Pal.ACCENT
	toro.material = m
	anello = MeshInstance3D.new()
	anello.mesh = toro
	anello.scale = Vector3(1, 0.12, 1)
	anello.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	anello.visible = false
	add_child(anello)


func _pulsanti() -> Dictionary:
	if fase != "passaggio":
		return {}
	var view := get_viewport().get_visible_rect().size
	# Stesso posto del Passa in partita: il pollice lo trova dov'era.
	return {"pass": {"pos": Vector2(view.x - 62, view.y - 200 - safe.bottom), "r": RAGGIO_PASSA}}


func _cambia_fase(nuova: String) -> void:
	fase = nuova
	giro_regia += 1
	attesa_tocco = false
	tocco_da = float(Time.get_ticks_msec())
	router.release_all()
	battuta_box.visible = false
	fine_box.visible = false
	salta_btn.visible = nuova in ["apertura", "attesa", "reazione", "domani", "ingresso"]
	avviso.text = ""
	anello.visible = false
	for n: Label in nomi.values():
		n.visible = false


func _unhandled_input(e: InputEvent) -> void:
	var now := float(Time.get_ticks_msec())
	if e is InputEventScreenTouch:
		if e.pressed:
			# I pollici sono ancora dove stavano un attimo prima: il tocco che chiude una battuta
			# non deve diventare un comando. Camminando non c'è nulla da far partire per sbaglio.
			if not fase in ["cammino", "ingresso"] and now - tocco_da < GUARDIA_MS:
				return
			if attesa_tocco:
				_avanti()
			elif fase in ["cammino", "ingresso", "passaggio"]:
				router.down(e.index, e.position, now)
		else:
			router.up(e.index, e.position, now)
	elif e is InputEventScreenDrag:
		router.move(e.index, e.position, now)
	elif e is InputEventKey and e.pressed and not e.echo and e.keycode in [KEY_SPACE, KEY_ENTER]:
		# Sul Mac: Spazio o Invio chiudono la battuta oppure passano.
		if now - tocco_da < GUARDIA_MS:
			return
		if attesa_tocco:
			_avanti()
		elif fase == "passaggio":
			tasto_passa = true


## Frecce o WASD al posto del joystick, per provare dal Mac.
func _tasti() -> Vector2:
	var v := Vector2.ZERO
	if Input.is_key_pressed(KEY_LEFT) or Input.is_key_pressed(KEY_A):
		v.x -= 1.0
	if Input.is_key_pressed(KEY_RIGHT) or Input.is_key_pressed(KEY_D):
		v.x += 1.0
	if Input.is_key_pressed(KEY_UP) or Input.is_key_pressed(KEY_W):
		v.y += 1.0
	if Input.is_key_pressed(KEY_DOWN) or Input.is_key_pressed(KEY_S):
		v.y -= 1.0
	return v.normalized()


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED:
		if router:
			router.release_all()


# ------------------------------------------------------------------ chiamate della regia


## Porta la camera sull'inquadratura (Camera3D sotto Riprese) in tot secondi; zero è uno stacco.
func ripresa(nome: String, secondi: float) -> void:
	var meta: Camera3D = riprese.get_node(nome)
	if cam_tween:
		cam_tween.kill()
	if secondi <= 0.0:
		camera.global_transform = meta.global_transform
		camera.fov = meta.fov
		return
	var da := camera.global_transform
	var a := meta.global_transform
	cam_tween = create_tween().set_parallel()
	cam_tween.tween_method(
		func(t: float) -> void: camera.global_transform = da.interpolate_with(a, t), 0.0, 1.0, secondi
	).set_trans(Tween.TRANS_SINE)
	cam_tween.tween_property(camera, "fov", meta.fov, secondi).set_trans(Tween.TRANS_SINE)


## Un attore cammina fino a un segno (Marker3D sotto Segni) e lì si gira come il segno.
func vai(chi: String, segno: String, secondi: float) -> void:
	var meta: Node3D = segni.get_node(segno)
	_muovi(attori[chi], meta.global_position, secondi, meta.global_rotation.y)


func gesto(chi: String, nome: String) -> void:
	attori[chi].posa = nome


## Chi guarda chi: il nome di un attore, "Pallone", oppure "" per guardare davanti.
func sguardo(chi: String, verso_chi: String) -> void:
	attori[chi].sguardo = attori.get(verso_chi, pallone if verso_chi == "Pallone" else null)


## Occhi a terra: 0 dritto, 1 giù. La testa di chi si vergogna scende piano.
func capo(chi: String, quanto: float) -> void:
	attori[chi].capo_giu = quanto
	attori[chi].sguardo_vel = 2.6 if quanto > 0.5 else 5.0


func tira(chi: String, acceso: bool) -> void:
	attori[chi].tira = acceso


## Gira il corpo di tot gradi da dove sta: chi si vergogna si mette un po' di lato.
func ruota(chi: String, gradi: float) -> void:
	attori[chi].rivolto += deg_to_rad(gradi)


## Gira il corpo di un attore verso un altro.
func gira(chi: String, verso_chi: String) -> void:
	attori[chi].verso(attori[verso_chi].global_position)


func cancello(gradi: float, secondi: float) -> void:
	_tw().tween_property(anta, "rotation:y", deg_to_rad(gradi), maxf(0.01, secondi)).set_trans(Tween.TRANS_SINE)


func suono(id: String, db: float) -> void:
	Sfx.play(id, db)


func schiarisci(secondi: float) -> void:
	_tw().tween_property(velo, "color:a", 0.0, secondi)


## Il respiro prima della battuta: la timeline si ferma per pausa_dario_s secondi.
func pausa_dario() -> void:
	if pausa_dario_s <= 0.0:
		return
	var mio := giro_regia
	var da := Time.get_ticks_msec()
	regia.pause()
	await get_tree().create_timer(pausa_dario_s).timeout
	if mio == giro_regia:
		pausa_misurata = (Time.get_ticks_msec() - da) / 1000.0
		regia.play()


## Mostra una battuta e ferma la timeline finché il giocatore non tocca.
func battuta(indice: int) -> void:
	var b: Dictionary = T.PROLOGO_BATTUTE[indice]
	chi_label.text = b.chi
	riga_label.text = b.testo
	battuta_box.visible = true
	attesa_tocco = true
	tocco_da = float(Time.get_ticks_msec())
	regia.pause()


func _avanti() -> void:
	attesa_tocco = false
	battuta_box.visible = false
	tocco_da = float(Time.get_ticks_msec())
	Sfx.play("tap")
	regia.play()


## Un attore lascia la partitella e resta a disposizione della regia.
func esce(chi: String) -> void:
	var f: Node3D = attori[chi]
	giro.erase(f)
	if palla_di == f and not giro.is_empty():
		_tocco_partitella()


func rientra(chi: String) -> void:
	var f: Node3D = attori[chi]
	if not giro.has(f):
		giro.append(f)
		mete.erase(f)
	f.posa = "fermo"
	f.capo_giu = 0.0
	f.sguardo = pallone


## Il protagonista posa la borsa sul muretto, accanto a quella di Dario.
func posa_borsa() -> void:
	borsa_in_spalla = false
	var p: Figure3D = attori.Protagonista
	p.posa = "posa_borsa"
	var meta: Node3D = segni.get_node("BorsaRossa_Muretto")
	var t := _tw()
	t.tween_property(borsa_rossa, "global_transform", meta.global_transform, 0.45).set_trans(Tween.TRANS_SINE)
	t.tween_interval(0.2)
	t.tween_callback(func() -> void: p.posa = "fermo")


## Un tiro sbagliato dal campo: la palla passa dal cancello e si ferma ai piedi del protagonista.
func palla_esce() -> void:
	giro.clear()
	volo = {}
	palla_di = null
	Sfx.play("kick", -2.0)
	var arrivo := _ai_piedi(attori.Protagonista)
	var soglia := Vector3(0.38, RAGGIO_PALLA, 0.0)
	pallone.global_position = Vector3(1.6, RAGGIO_PALLA, -6.0)
	var t := _tw()
	t.tween_property(pallone, "global_position", soglia, 0.55)
	t.tween_property(pallone, "global_position", arrivo, 0.5).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	t.tween_callback(func() -> void: Sfx.play("thud", -6.0))


## Chi ha la palla la calcia ai piedi di un altro attore.
func palla_a(chi: String, secondi: float) -> void:
	if palla_di is Figure3D:
		palla_di.calcia()
	var f: Figure3D = attori[chi]
	palla_di = null
	Sfx.play("kick", -6.0)
	var t := _tw()
	t.tween_interval(0.14)
	t.tween_property(pallone, "global_position", _ai_piedi(f), secondi).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	t.tween_callback(func() -> void: palla_di = f)


## La regia lascia il protagonista: gli ultimi passi fino al campo li fa chi gioca. Da qui in poi
## lo muove solo il joystick, gli altri finiscono il gesto che stavano facendo.
func controllo() -> void:
	regia.stop()
	var p: Figure3D = attori.Protagonista
	if movimenti.get(p):
		movimenti[p].kill()
		movimenti.erase(p)
	if cam_tween:
		cam_tween.kill()
	_cambia_fase("ingresso")
	p.posa = "porta_borsa"
	p.sguardo = null
	fermo_da = orologio
	# Chi ti ha fatto posto resta al varco finché non entri; se nessuno è venuto, nessuno aspetta.
	ospite = {"dario": attori.Dario, "lello_arrivato": attori.Lello}.get(memo.voluto if memo.voluto == "dario" else "%s_%s" % [memo.voluto, memo.esito])


## Ultima chiamata di ogni animazione: stessa uscita di «Salta».
func fine_regia() -> void:
	_dopo_regia(true)


func salta() -> void:
	if fase in ["apertura", "attesa", "reazione", "domani", "ingresso"]:
		_dopo_regia(false)


func _dopo_regia(naturale: bool) -> void:
	regia.stop()
	if not naturale:
		_ferma_movimenti()
	match fase:
		"apertura":
			_entra_cammino()
		"attesa":
			_entra_passaggio(naturale)
		"reazione":
			_avvia_domani()
		"domani", "ingresso":
			_entra_fine()


## Le animazioni di scena passano da qui: «Salta» deve poterle fermare, altrimenti finiscono
## nella fase successiva (il velo che torna nero sul menu finale).
func _tw() -> Tween:
	liberi = liberi.filter(func(t: Tween) -> bool: return t.is_valid())
	var t := create_tween()
	liberi.append(t)
	return t


func _ferma_movimenti() -> void:
	for t: Tween in movimenti.values():
		if t:
			t.kill()
	movimenti.clear()
	for t: Tween in liberi:
		t.kill()
	liberi.clear()
	if cam_tween:
		cam_tween.kill()


func _muovi(f: Figure3D, punto: Vector3, secondi: float, yaw_finale: Variant = null) -> void:
	if movimenti.get(f):
		movimenti[f].kill()
	f.verso(punto)
	var t := create_tween()
	t.tween_property(f, "global_position", punto, maxf(0.01, secondi))
	if yaw_finale != null:
		t.tween_callback(func() -> void: f.rivolto = yaw_finale)
	movimenti[f] = t


func _metti(chi: String, segno: String, posa := "fermo") -> void:
	var f: Figure3D = attori[chi]
	var meta: Node3D = segni.get_node(segno)
	if movimenti.get(f):
		movimenti[f].kill()
	f.global_position = meta.global_position
	f.rivolto = meta.global_rotation.y
	f.posa = posa
	f.capo_giu = 0.0
	f.tira = false
	f.sguardo = null
	f.scatta()


func _ai_piedi(f: Node3D) -> Vector3:
	var p := f.global_position - f.global_transform.basis.z * 0.34
	p.y = RAGGIO_PALLA
	return p


# ------------------------------------------------------------------ fasi


## Tutti al punto di partenza del pomeriggio: quattro in campo, tu in fondo al vicolo.
func _disponi_base() -> void:
	_ferma_movimenti()
	_metti("Protagonista", "P_Inizio", "porta_borsa")
	_metti("Dario", "D_Campo")
	_metti("Lello", "L_Campo")
	_metti("Bianco1", "B1_Campo")
	_metti("Bianco2", "B2_Campo")
	anta.rotation.y = deg_to_rad(38.0)
	borsa_in_spalla = true
	borsa_blu.global_transform = segni.get_node("BorsaBlu_Muretto").global_transform
	_partitella(["Dario", "Lello", "Bianco1", "Bianco2"])


func _partitella(chi: Array) -> void:
	giro.clear()
	case.clear()
	mete.clear()
	for nome: String in ["Dario", "Lello", "Bianco1", "Bianco2"]:
		case[attori[nome]] = segni.get_node({"Dario": "D_Campo", "Lello": "L_Campo", "Bianco1": "B1_Campo", "Bianco2": "B2_Campo"}[nome]).global_position
	for nome: String in chi:
		giro.append(attori[nome])
		attori[nome].sguardo = pallone
	volo = {}
	palla_di = giro[0] if not giro.is_empty() else null
	prossimo_tocco = orologio + 0.6


func _avvia_apertura() -> void:
	_cambia_fase("apertura")
	_disponi_base()
	attori.Protagonista.capo_giu = 0.9
	velo.color.a = 1.0
	regia.play("apertura")


func _entra_cammino() -> void:
	_cambia_fase("cammino")
	velo.color.a = 0.0
	attori.Protagonista.capo_giu = 0.0
	attori.Protagonista.sguardo = null
	ripresa("Cammino", 0.0)
	avviso.text = T.PROLOGO_CAMMINA if OS.has_feature("mobile") else T.PROLOGO_CAMMINA_MAC


func _entra_attesa() -> void:
	_cambia_fase("attesa")
	regia.play("attesa")


## Momento giocabile del passaggio. Arrivandoci dalla regia gli attori corrono ai loro posti e la
## camera sale; saltando o riaprendo, tutto è già al suo posto.
func _entra_passaggio(animato: bool) -> void:
	_cambia_fase("passaggio")
	if memo.fase != "passaggio":
		memo = {"fase": "passaggio", "voluto": "", "esito": ""}
		_salva()
	pronto = false
	giro.clear()
	volo = {}
	calcio = {}
	sim = {}
	scelto = ""
	velo.color.a = 0.0
	borsa_in_spalla = false
	borsa_rossa.global_transform = segni.get_node("BorsaRossa_Muretto").global_transform
	borsa_blu.global_transform = segni.get_node("BorsaBlu_Muretto").global_transform
	var posti := {"Protagonista": "P_Soglia", "Dario": "D_Smarcato", "Lello": "L_Smarcato", "Bianco1": "B1_Marca", "Bianco2": "B2_Marca"}
	var p: Figure3D = attori.Protagonista
	if animato:
		cancello(95.0, 0.3)
		for nome: String in posti:
			var f: Figure3D = attori[nome]
			f.capo_giu = 0.0
			f.tira = false
			f.posa = "fermo"
			var meta: Vector3 = segni.get_node(posti[nome]).global_position
			var tempo := 1.0 if nome == "Protagonista" else clampf(f.global_position.distance_to(meta) / 5.5, 0.5, 1.7)
			_muovi(f, meta, tempo, 0.0 if nome == "Protagonista" else null)
		palla_di = p
		ripresa("Passaggio", 1.6)
		var mio := giro_regia
		await get_tree().create_timer(1.75).timeout
		if mio != giro_regia:
			return
	else:
		anta.rotation.y = deg_to_rad(95.0)
		for nome: String in posti:
			_metti(nome, posti[nome])
		ripresa("Passaggio", 0.0)
	palla_di = p
	p.rivolto = 0.0
	for nome: String in ["Dario", "Lello"]:
		attori[nome].posa = "chiama"
		attori[nome].sguardo = p
	for nome: String in ["Bianco1", "Bianco2"]:
		attori[nome].sguardo = pallone
	for nome: String in posti:
		basi[nome] = segni.get_node(posti[nome]).global_position
		prima_pos[nome] = attori[nome].global_position
		velocita[nome] = Vector2.ZERO
	tp = 0.0
	tasto_passa = false
	tocco_da = float(Time.get_ticks_msec())
	router.release_all()
	avviso.text = T.PROLOGO_SCEGLI if OS.has_feature("mobile") else T.PROLOGO_SCEGLI_MAC
	pronto = true


func _esito(arrivato: bool) -> void:
	memo = {"fase": "fatto", "voluto": calcio.chi, "esito": "arrivato" if arrivato else "sbagliato"}
	_salva()
	pronto = false
	var ramo := "%s_%s" % [memo.voluto, memo.esito]
	_cambia_fase("reazione")
	var mio := giro_regia
	var dario: Figure3D = attori.Dario
	var lello: Figure3D = attori.Lello
	ripresa("Reazione", 0.9)
	match ramo:
		"dario_arrivato":
			# L'ha capito: alza la mano verso di te, finalmente ti guarda.
			Sfx.play("thud", -4.0)
			palla_di = dario
			dario.posa = "saluto"
			lello.posa = "fermo"
		"lello_arrivato":
			# Il braccio alzato scende da solo.
			Sfx.play("thud", -4.0)
			palla_di = lello
			lello.posa = "fermo"
			dario.posa = "testa_bassa"
			capo("Dario", 1.0)
		"dario_sbagliato":
			Sfx.play("ooh", -8.0)
			dario.posa = "spallucce"
			lello.posa = "fermo"
		"lello_sbagliato":
			Sfx.play("ooh", -8.0)
			dario.posa = "fermo"
			lello.posa = "mani_fianchi"
			dario.sguardo = null
			dario.verso(dario.global_position + Vector3(-1, 0, -1))
	await get_tree().create_timer(2.6).timeout
	if mio == giro_regia:
		_avvia_domani()


## Stesso cancello, il pomeriggio dopo: la conseguenza dipende da chi volevi servire e da com'è andata.
func _avvia_domani() -> void:
	_cambia_fase("domani")
	var mio := giro_regia
	var ramo := "%s_%s" % [memo.voluto, memo.esito]
	regia.stop()
	_ferma_movimenti()
	var t := _tw()
	t.tween_property(velo, "color:a", 1.0, 0.35)
	t.tween_property(cartello, "modulate:a", 1.0, 0.25)
	t.tween_interval(1.1)
	t.tween_property(cartello, "modulate:a", 0.0, 0.25)
	await t.finished
	if mio != giro_regia:
		cartello.modulate.a = 0.0
		return
	_disponi_domani(ramo)
	regia.play("domani_" + ramo)


func _disponi_domani(ramo: String) -> void:
	_disponi_base()
	_metti("Protagonista", "P_Domani", "porta_borsa")
	attori.Protagonista.sguardo = attori.Dario
	if ramo.begins_with("dario"):
		# Ti aspetta al cancello aperto, la palla ferma sotto il piede.
		anta.rotation.y = deg_to_rad(95.0)
		_partitella(["Lello", "Bianco1", "Bianco2"])
		_metti("Dario", "D_Cancello")
		attori.Dario.sguardo = attori.Protagonista
		palla_di = attori.Dario
	else:
		# Cancello chiuso, la sua borsa non è più accanto al tuo posto.
		anta.rotation.y = 0.0
		borsa_blu.global_transform = segni.get_node("BorsaBlu_Lontana").global_transform


func _entra_fine() -> void:
	_cambia_fase("fine")
	cartello.modulate.a = 0.0
	velo.color.a = 0.0
	fine_riga.text = T.PROLOGO_RIEPILOGO["%s_%s" % [memo.voluto, memo.esito]]
	fine_box.visible = true


func ricomincia_prologo() -> void:
	memo = {"fase": "arrivo", "voluto": "", "esito": ""}
	_salva()
	get_tree().reload_current_scene()


# ------------------------------------------------------------------ ogni fotogramma


func _process(delta: float) -> void:
	orologio += delta
	var prima := pallone.global_position
	_aggiorna_partitella(delta)
	if palla_di and volo.is_empty():
		pallone.global_position = _ai_piedi(palla_di)
	# La palla rotola per la strada che fa.
	var strada := pallone.global_position - prima
	strada.y = 0.0
	if strada.length() > 0.0005:
		pallone.get_node("Sfera").rotate(Vector3.UP.cross(strada.normalized()), strada.length() / RAGGIO_PALLA)
	if borsa_in_spalla:
		var p: Node3D = attori.Protagonista
		borsa_rossa.global_transform = p.global_transform * Transform3D(Basis(), Vector3(0.0, 0.86, 0.17))
	if fase == "cammino":
		var scarto: Vector3 = riprese.get_node("Cammino").global_position - segni.get_node("P_Inizio").global_position
		var meta: Vector3 = attori.Protagonista.global_position + scarto
		meta.x *= 0.6
		camera.global_position = camera.global_position.lerp(meta, 1.0 - exp(-delta * 5.0))
	elif fase == "ingresso":
		# Stessa camera alle spalle dell'arrivo: «su» resta «avanti», come si è imparato ieri.
		var base: Camera3D = riprese.get_node("Ingresso")
		var sposta: Vector3 = attori.Protagonista.global_position - segni.get_node("P_Cancello").global_position
		sposta.x *= 0.6
		var k := 1.0 - exp(-delta * 3.2)
		camera.global_transform = camera.global_transform.interpolate_with(base.global_transform.translated(sposta), k)
		camera.fov = lerpf(camera.fov, base.fov, k)
		if ospite:
			# Se resti fermo, ogni tanto si volta verso la partita e poi torna a cercarti.
			var giri := int((orologio - fermo_da) / 2.4)
			ospite.sguardo = attori.Bianco1 if giri % 2 == 1 else attori.Protagonista
		if avviso.text == "" and orologio - fermo_da > ATTESA_AVVISO_S:
			avviso.text = T.PROLOGO_ENTRA if OS.has_feature("mobile") else T.PROLOGO_ENTRA_MAC
	_aggiorna_segnali()
	overlay.queue_redraw()


func _physics_process(_delta: float) -> void:
	match fase:
		"cammino":
			_tick_cammino()
		"ingresso":
			_tick_ingresso()
		"passaggio":
			if pronto:
				_tick_passaggio()


func _tick_cammino() -> void:
	var p: Figure3D = attori.Protagonista
	var m: Vector2 = router.take_tick_input().move
	if m == Vector2.ZERO:
		m = _tasti()
	if m != Vector2.ZERO:
		avviso.text = ""
		var passo: Vector3 = Vector3(m.x, 0, -m.y) * velocita_cammino * float(params.dt)
		var pos: Vector3 = p.global_position + passo
		pos.x = clampf(pos.x, -VICOLO.x, VICOLO.x)
		pos.z = clampf(pos.z, VICOLO.z_arrivo - 0.2, VICOLO.z_fondo)
		p.verso(pos + passo)
		p.global_position = pos
	if p.global_position.z <= VICOLO.z_arrivo:
		_entra_attesa()


## Il giorno dopo, davanti al cancello: se chi gioca sta fermo non succede nulla e la partitella
## continua; se avanza entra. L'anta chiusa cede solo quanto la si spinge.
func _tick_ingresso() -> void:
	var p: Figure3D = attori.Protagonista
	var m: Vector2 = router.take_tick_input().move
	if m == Vector2.ZERO:
		m = _tasti()
	if m == Vector2.ZERO:
		if p.posa == "indica":
			p.posa = "porta_borsa"
		return
	fermo_da = orologio
	avviso.text = ""
	var dt := float(params.dt)
	var gradi := rad_to_deg(anta.rotation.y)
	var chiusa: bool = gradi < VARCO.gradi
	var era: Vector3 = p.global_position
	var nel_varco: bool = era.x >= VARCO.x_min - 0.01 and era.x <= VARCO.x_max + 0.01
	var spinge: bool = chiusa and nel_varco and era.z <= VARCO.z_spinta and m.y > 0.0
	var passo: Vector3 = Vector3(m.x, 0, -m.y) * velocita_cammino * dt * (float(VARCO.freno) if spinge else 1.0)
	var pos: Vector3 = era + passo
	pos.z = minf(pos.z, VARCO.z_fondo)
	if pos.z < VARCO.z_muro:
		if nel_varco:
			pos.x = clampf(pos.x, VARCO.x_min, VARCO.x_max)
		else:
			pos.z = VARCO.z_muro
	else:
		pos.x = clampf(pos.x, -VICOLO.x, VICOLO.x)
	if spinge:
		if gradi <= 0.5:
			Sfx.play("cardine", -7.0)
		gradi = minf(VARCO.gradi, gradi + float(VARCO.gradi_s) * dt)
		anta.rotation.y = deg_to_rad(gradi)
		chiusa = gradi < VARCO.gradi
	if chiusa:
		# Non si passa attraverso le sbarre: si avanza solo fin dove l'anta ha già ceduto.
		var ceduto: float = clampf(gradi / float(VARCO.gradi), 0.0, 1.0)
		pos.z = maxf(pos.z, lerpf(VARCO.z_spinta, VARCO.z_aperto, ceduto))
	p.posa = "indica" if spinge and chiusa else "porta_borsa"
	if pos.distance_to(era) > 0.0001:
		p.verso(pos + (pos - era))
	p.global_position = pos
	if pos.z <= VARCO.z_dentro:
		varchi += 1
		_entra_fine()


# ------------------------------------------------------------------ partitella di sfondo


func _aggiorna_partitella(delta: float) -> void:
	for f: Figure3D in giro:
		if not mete.has(f) or mete[f].t < orologio or f.global_position.distance_to(mete[f].p) < 0.15:
			var a := rng.randf() * TAU
			mete[f] = {"p": case[f] + Vector3(cos(a), 0, sin(a)) * rng.randf_range(0.4, 1.8), "t": orologio + rng.randf_range(1.2, 2.8)}
		var d: Vector3 = mete[f].p - f.global_position
		if d.length() > 0.15:
			f.global_position += d.normalized() * minf(d.length(), 2.4 * delta)
		f.verso(pallone.global_position)
	if not volo.is_empty():
		volo.t += delta / volo.d
		var k: float = minf(1.0, volo.t)
		var arrivo: Vector3 = _ai_piedi(volo.a_chi)
		pallone.global_position = volo.da.lerp(arrivo, k) + Vector3.UP * absf(sin(PI * k * volo.rimbalzi)) * volo.alt * (1.0 - 0.5 * k)
		if k >= 1.0:
			palla_di = volo.a_chi
			volo = {}
			prossimo_tocco = orologio + rng.randf_range(0.5, 1.1)
			Sfx.play("thud", _db_partitella())
			# Chi nel frattempo ha lasciato la partitella non si porta via il pallone.
			if not giro.has(palla_di):
				pallone.global_position = _ai_piedi(palla_di)
				_tocco_partitella()
	elif palla_di != null and giro.has(palla_di) and orologio >= prossimo_tocco and giro.size() > 1:
		_tocco_partitella()


func _tocco_partitella() -> void:
	var altri := giro.filter(func(f: Node3D) -> bool: return f != palla_di)
	if altri.is_empty():
		palla_di = null
		return
	var a_chi: Figure3D = altri[rng.randi() % altri.size()]
	if palla_di is Figure3D and giro.has(palla_di):
		palla_di.calcia()
	var alto := rng.randf() < 0.35
	volo = {
		"da": pallone.global_position, "a_chi": a_chi, "t": 0.0,
		"d": maxf(0.35, pallone.global_position.distance_to(a_chi.global_position) / (6.5 if alto else 9.0)),
		"alt": 1.3 if alto else 0.0, "rimbalzi": 2.0 if alto else 1.0,
	}
	palla_di = null
	Sfx.play("kick", _db_partitella())


## Il campetto si sente più forte man mano che ci si avvicina.
func _db_partitella() -> float:
	var z: float = attori.Protagonista.global_position.z
	return lerpf(-5.0, -15.0, clampf(inverse_lerp(2.0, 13.0, z), 0.0, 1.0))


# ------------------------------------------------------------------ passaggio


static func _campo(v: Vector3) -> Vector2:
	return Vector2(v.x, -v.z)


static func _mondo(v: Vector2, y := 0.0) -> Vector3:
	return Vector3(v.x, y, -v.y)


## Il compagno più vicino alla direzione della mira, se sta dentro il cono; altrimenti nessuno.
func _bersaglio(mira: Vector2) -> String:
	if mira.length() < 0.2:
		return ""
	var da := _campo(pallone.global_position)
	var migliore := ""
	var minimo := deg_to_rad(cono_mira)
	for id: String in ["dario", "lello"]:
		var verso_lui := _campo(attori[id.capitalize()].global_position) - da
		var angolo := absf(mira.angle_to(verso_lui))
		if angolo < minimo:
			minimo = angolo
			migliore = id
	return migliore


func _posto_bianco(nome: String, t: float) -> Vector3:
	var m: Dictionary = MARCATURE[nome]
	var da: Vector3 = basi.Protagonista
	var a: Vector3 = basi[m.su]
	var lungo := (a - da).normalized()
	var lato := Vector3(-lungo.z, 0, lungo.x)
	return da.lerp(a, m.dove) + lato * (sin(t * m.ritmo + m.sfasa) * m.largo)


func _difensori() -> Array:
	return [
		{"pos": _campo(attori.Bianco1.global_position), "stunnedTicks": 0},
		{"pos": _campo(attori.Bianco2.global_position), "stunnedTicks": 0},
	]


func _tick_passaggio() -> void:
	var dt: float = params.dt
	tp += dt
	var p: Figure3D = attori.Protagonista
	var palla := pallone.global_position

	# I due compagni si smarcano; ogni maglia bianca taglia avanti e indietro una linea di passaggio.
	var nuove := {
		"Dario": basi.Dario + Vector3(sin(tp * 1.7) * 0.35, 0, cos(tp * 1.3) * 0.3),
		"Lello": basi.Lello + Vector3(sin(tp * 0.9) * 1.1, 0, sin(tp * 0.55) * 0.8),
	}
	if sim.is_empty() or not sim.has("outcome"):
		for nome: String in MARCATURE:
			nuove[nome] = _posto_bianco(nome, tp)
	for nome: String in nuove:
		var f: Figure3D = attori[nome]
		if palla_di == f:
			continue
		velocita[nome] = _campo(nuove[nome] - prima_pos[nome]) / dt
		prima_pos[nome] = nuove[nome]
		f.global_position = nuove[nome]
		f.verso(palla)

	var input := router.take_tick_input()
	if input.move == Vector2.ZERO:
		input.move = _tasti()
	if tasto_passa:
		input["pass"] = true
		tasto_passa = false
	if calcio.is_empty():
		# La mira resta sull'ultimo compagno scelto anche a pollice alzato: si può mirare, lasciare
		# e poi premere Passa con lo stesso dito.
		var mirato := _bersaglio(input.move)
		if mirato != "":
			scelto = mirato
		if scelto != "":
			avviso.text = ""
			var f: Figure3D = attori[scelto.capitalize()]
			p.verso(f.global_position)
			corsia_chiusa = _corsia_chiusa(scelto)
		if input.get("pass", false):
			if scelto == "":
				avviso.text = T.PROLOGO_SCEGLI if OS.has_feature("mobile") else T.PROLOGO_SCEGLI_MAC
			else:
				var carica := SimPass.pass_windup_ticks(abilita_passaggio, params)
				calcio = {"chi": scelto, "tick": carica + 1}
				p.calcia()
	elif sim.is_empty():
		calcio.tick -= 1
		if calcio.tick <= 0:
			_parte_la_palla()
	else:
		_vola_la_palla()


func _stato_sim(id: String) -> Dictionary:
	var nome := id.capitalize()
	return {
		"player": {"pos": _campo(attori.Protagonista.global_position)},
		"mate": {"pos": _campo(attori[nome].global_position), "vel": velocita[nome]},
		"defenders": _difensori(),
		"ball": {"pos": _campo(pallone.global_position), "vel": Vector2.ZERO, "lastBy": "player"},
		"skills": {"passing": abilita_passaggio},
		"events": [],
	}


func _corsia_chiusa(id: String) -> bool:
	var s := _stato_sim(id)
	var rapidita := SimPass.pass_speed(abilita_passaggio, params)
	var meta := SimPass.lead_target(s.ball.pos, s.mate, rapidita, params)
	if SimPass.pass_lane_blocked(s, s.ball.pos, meta, params):
		return true
	# Libera adesso non basta: conta dove sarà la maglia bianca quando la palla le passa accanto.
	for nome: String in MARCATURE:
		var m: Dictionary = MARCATURE[nome]
		if m.su.to_lower() != id:
			continue
		var tra: float = SimPass.pass_windup_ticks(abilita_passaggio, params) * params.dt + m.dove * s.ball.pos.distance_to(meta) / rapidita
		for d: Dictionary in s.defenders:
			d.pos = Vector2(9999, 9999)
		s.defenders[0].pos = _campo(_posto_bianco(nome, tp + tra))
		return SimPass.pass_lane_blocked(s, s.ball.pos, meta, params)
	return false


## Rilascio: da qui la palla è della simulazione, come in partita.
func _parte_la_palla() -> void:
	sim = _stato_sim(calcio.chi)
	var rapidita := SimPass.pass_speed(abilita_passaggio, params)
	var meta := SimPass.lead_target(sim.ball.pos, sim.mate, rapidita, params)
	sim.ball.vel = (meta - sim.ball.pos).normalized() * rapidita
	sim.ball["pass"] = {
		"from": "player", "target": meta,
		"laneBlockedAtStart": SimPass.pass_lane_blocked(sim, sim.ball.pos, meta, params),
	}
	palla_di = null
	tick_volo = 0
	passaggi_partiti += 1
	Sfx.play("kick")


func _vola_la_palla() -> void:
	var nome: String = calcio.chi.capitalize()
	sim.mate.pos = _campo(attori[nome].global_position)
	sim.mate.vel = velocita[nome]
	sim.defenders = _difensori()
	SimPass.step_pass_ball(sim, params)
	pallone.global_position = _mondo(sim.ball.pos, RAGGIO_PALLA)
	tick_volo += 1
	for e: Dictionary in sim.events:
		if e.type == "received":
			_esito(e.by == "mate")
			return
	if sim.has("outcome") or tick_volo > TICK_MASSIMI:
		if sim.get("outcome", {}).get("kind", "") == "intercepted":
			# La maglia bianca più vicina se la prende.
			var b1: Figure3D = attori.Bianco1
			var b2: Figure3D = attori.Bianco2
			var palla := pallone.global_position
			palla_di = b1 if b1.global_position.distance_to(palla) < b2.global_position.distance_to(palla) else b2
		_esito(false)


# ------------------------------------------------------------------ segnali a schermo


func _a_schermo(punto: Vector3) -> Vector2:
	return camera.unproject_position(punto)


func _aggiorna_segnali() -> void:
	var gioca: bool = fase == "passaggio" and pronto
	for id: String in nomi:
		var n: Label = nomi[id]
		n.visible = gioca
		if not gioca:
			continue
		var f: Figure3D = attori[id.capitalize()]
		var servito: bool = (calcio.get("chi", scelto) == id)
		n.add_theme_font_size_override("font_size", 19 if servito else 14)
		n.add_theme_color_override("font_color", Pal.ACCENT if servito else Pal.TEXT)
		n.reset_size()
		n.position = _a_schermo(f.global_position + Vector3(0, f.altezza + 0.75, 0)) - Vector2(n.size.x / 2.0, n.size.y)
		n.position.x = clampf(n.position.x, 6.0, get_viewport().get_visible_rect().size.x - n.size.x - 6.0)
	var id_servito: String = calcio.get("chi", scelto)
	anello.visible = gioca and id_servito != ""
	if anello.visible:
		anello.global_position = attori[id_servito.capitalize()].global_position + Vector3(0, 0.03, 0)
		var chiusa: bool = corsia_chiusa and calcio.is_empty()
		anello.mesh.material.albedo_color = Pal.DANGER if chiusa else Pal.ACCENT


func _disegna() -> void:
	var view := get_viewport().get_visible_rect().size
	var white := Color.WHITE
	var gioca: bool = fase == "passaggio" and pronto
	if gioca and calcio.is_empty() and scelto != "":
		# Linea verso chi stai servendo: gialla se libera, rossa se una maglia bianca ci arriva.
		var a := _a_schermo(pallone.global_position)
		var b := _a_schermo(attori[scelto.capitalize()].global_position + Vector3(0, 0.1, 0))
		overlay.draw_line(a, b, Color(Pal.INK, 0.55), 8.0, true)
		overlay.draw_dashed_line(a, b, Pal.DANGER if corsia_chiusa else Pal.ACCENT, 5.0, 12.0)
	if fase in ["cammino", "ingresso"] or gioca:
		var j := router.joystick()
		if j.is_empty():
			var rest := Vector2(96, view.y - 130 - safe.bottom)
			overlay.draw_arc(rest, RAGGIO_JOYSTICK, 0, TAU, 48, Color(white, 0.22), 2.0, true)
			overlay.draw_circle(rest, 22, Color(white, 0.16))
		else:
			var d: Vector2 = (j.current - j.origin).limit_length(RAGGIO_JOYSTICK)
			overlay.draw_circle(j.origin, RAGGIO_JOYSTICK, Color(white, 0.12))
			overlay.draw_arc(j.origin, RAGGIO_JOYSTICK, 0, TAU, 48, Color(white, 0.4), 2.0, true)
			overlay.draw_circle(j.origin + d, 24, Color(white, 0.55))
	if gioca:
		var spot: Dictionary = _pulsanti()["pass"]
		var c: Vector2 = spot.pos
		var acceso: bool = scelto != "" and calcio.is_empty()
		overlay.draw_circle(c, spot.r + 2.0, Color(Pal.INK, 0.9))
		overlay.draw_circle(c, spot.r - 2.0, Pal.ACCENT if acceso else Color(Pal.PANEL, 0.88))
		overlay.draw_arc(c, spot.r - 3.0, 0, TAU, 48, Color(Pal.TEXT, 0.9), 2.0, true)
		var font := ui.theme.default_font
		var misura := font.get_string_size(T.PROLOGO_PASSA, HORIZONTAL_ALIGNMENT_LEFT, -1, 15)
		overlay.draw_string(font, c + Vector2(-misura.x / 2.0, 5.0), T.PROLOGO_PASSA, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Pal.INK if acceso else Pal.TEXT)
