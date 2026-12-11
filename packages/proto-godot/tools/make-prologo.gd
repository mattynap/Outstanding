extends SceneTree
## Genera scenes/prologo.tscn: set, attori, segni, riprese e timeline del prologo.
## Avvio dalla cartella del progetto: Godot --headless --script tools/make-prologo.gd
## ATTENZIONE: riscrive la scena. Le modifiche fatte a mano nell'editor (camere spostate, chiavi
## della timeline, pausa) vanno perse: dopo la prima generazione si lavora nell'editor, oppure si
## riportano qui i valori prima di rigenerare.

const OUT := "res://scenes/prologo.tscn"
const RETE := """shader_type spatial;
render_mode cull_disabled, unshaded, depth_draw_never;
uniform vec4 tinta : source_color = vec4(0.30, 0.22, 0.18, 1.0);
uniform float passo = 0.11;
uniform float filo = 0.07;
varying vec3 mondo;
void vertex() { mondo = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float u = mondo.x + mondo.z;
	vec2 g = vec2(u + mondo.y, u - mondo.y) / passo;
	vec2 f = abs(fract(g) - 0.5);
	float vicino = min(f.x, f.y);
	float aa = fwidth(g.x) + fwidth(g.y);
	float pieno = 1.0 - smoothstep(filo, filo + aa, vicino);
	// Da lontano i fili non si distinguono più: resta un velo uniforme, senza sfarfallio.
	float velo = clamp(aa * 1.2, 0.0, 1.0);
	ALBEDO = tinta.rgb;
	ALPHA = mix(pieno, filo * 3.2, velo) * 0.85;
}
"""
const PALLA := """shader_type spatial;
varying vec3 n;
void vertex() { n = normalize(VERTEX); }
void fragment() {
	vec3 a = abs(n);
	float m = max(a.x, max(a.y, a.z));
	float diag = abs(n.x) + abs(n.y) + abs(n.z);
	float toppa = max(step(0.93, m), step(1.68, diag));
	ALBEDO = mix(vec3(0.93, 0.90, 0.84), vec3(0.10, 0.10, 0.11), toppa);
	ROUGHNESS = 0.8;
}
"""

var radice: Node3D
var mats := {}
var meshes := {}
var rete: ShaderMaterial


func mat(nome: String, colore: Color, piatto := false) -> StandardMaterial3D:
	if not mats.has(nome):
		var m := StandardMaterial3D.new()
		m.resource_name = nome
		m.albedo_color = colore
		m.roughness = 0.92
		if piatto:
			m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mats[nome] = m
	return mats[nome]


func gruppo(su: Node, nome: String) -> Node3D:
	var n := Node3D.new()
	n.name = nome
	su.add_child(n)
	return n


func box(su: Node, nome: String, misura: Vector3, centro: Vector3, m: Material, ombra := true) -> MeshInstance3D:
	var chiave := "%s|%s" % [misura, m.resource_name]
	if not meshes.has(chiave):
		var b := BoxMesh.new()
		b.size = misura
		b.material = m
		meshes[chiave] = b
	var p := MeshInstance3D.new()
	p.name = nome
	p.mesh = meshes[chiave]
	p.position = centro
	if not ombra:
		p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	su.add_child(p, true)
	return p


## Pannello di rete metallica fra due punti a terra, alto da y0 a y1.
func pannello(su: Node, nome: String, a: Vector3, b: Vector3, y0: float, y1: float) -> void:
	var q := QuadMesh.new()
	q.size = Vector2(a.distance_to(b), y1 - y0)
	q.material = rete
	var p := MeshInstance3D.new()
	p.name = nome
	p.mesh = q
	p.position = (a + b) / 2.0 + Vector3(0, (y0 + y1) / 2.0, 0)
	p.rotation.y = atan2(-(b.z - a.z), b.x - a.x)
	p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	su.add_child(p, true)


func segno(su: Node, nome: String, dove: Vector3, gradi := 0.0) -> void:
	var m := Marker3D.new()
	m.name = nome
	m.position = dove
	m.rotation.y = deg_to_rad(gradi)
	su.add_child(m)


func ripresa(su: Node, nome: String, da: Vector3, a: Vector3, fov := 50.0) -> void:
	var c := Camera3D.new()
	c.name = nome
	c.transform = Transform3D(Basis.looking_at(a - da, Vector3.UP), da)
	c.fov = fov
	c.far = 500.0
	su.add_child(c)


func attore(su: Node, nome: String, dove: Vector3, maglia: String, corti: String, pelle: String, capelli: String, alto: float, ricci := false) -> void:
	var f: Node3D = load("res://view/figure3d.gd").new()
	f.name = nome
	f.maglia = Color(maglia)
	f.pantaloncini = Color(corti)
	f.pelle = Color(pelle)
	f.capelli = Color(capelli)
	f.altezza = alto
	f.ricci = ricci
	f.position = dove
	su.add_child(f)


func borsa(nome: String, colore: String, chiaro: String) -> Node3D:
	var b := gruppo(radice, nome)
	var m := mat("Tela_" + nome, Color(colore))
	box(b, "Sacca", Vector3(0.44, 0.22, 0.24), Vector3(0, 0.11, 0), m)
	box(b, "Tasca", Vector3(0.2, 0.12, 0.03), Vector3(0.06, 0.1, 0.13), mat("Tasca_" + nome, Color(chiaro)))
	box(b, "Manico", Vector3(0.26, 0.03, 0.04), Vector3(0, 0.235, 0), mat("Manico", Color("2a2b30")))
	return b


## Una traccia di chiamate; due chiavi allo stesso istante si sovrascriverebbero, la seconda slitta.
func animazione(lib: AnimationLibrary, nome: String, durata: float, chiavi: Array) -> void:
	var a := Animation.new()
	a.length = durata
	var tr := a.add_track(Animation.TYPE_METHOD)
	a.track_set_path(tr, NodePath("."))
	var usati := {}
	for k: Array in chiavi:
		var t: float = k[0]
		while usati.has(snappedf(t, 0.001)):
			t += 0.02
		usati[snappedf(t, 0.001)] = true
		a.track_insert_key(tr, t, {"method": k[1], "args": k[2]})
	lib.add_animation(nome, a)


func finestre(su: Node, x: float, z0: float, z1: float, piani: int, verso_x: float) -> void:
	var buio := mat("Finestra", Color("3b3a3c"))
	var persiana := mat("Persiana", Color("2f6b4f"))
	var n := 0
	var z := z0
	while z <= z1:
		for piano in piani:
			var y := 2.2 + piano * 3.0
			box(su, "Vetro", Vector3(0.06, 1.5, 0.9), Vector3(x, y, z), buio, false)
			for lato: float in [-0.62, 0.62]:
				box(su, "Persiana", Vector3(0.08, 1.5, 0.34), Vector3(x + verso_x * 0.03, y, z + lato), persiana, false)
			if (n + piano) % 3 == 1:
				box(su, "Balcone", Vector3(0.7, 0.1, 1.9), Vector3(x + verso_x * 0.35, y - 0.8, z), mat("Soletta", Color("b9aa96")))
				box(su, "Ringhiera", Vector3(0.04, 0.8, 1.9), Vector3(x + verso_x * 0.68, y - 0.35, z), mat("Ferro", Color("384149")), false)
		n += 1
		z += 3.4


func _initialize() -> void:
	radice = Node3D.new()
	radice.name = "Prologo"
	get_root().add_child(radice)
	rete = ShaderMaterial.new()
	rete.resource_name = "Rete"
	rete.shader = Shader.new()
	rete.shader.code = RETE

	# ------------------------------------------------------------ luce e cielo
	var cielo := ProceduralSkyMaterial.new()
	cielo.sky_top_color = Color("1d6a5d")
	cielo.sky_horizon_color = Color("f39a45")
	cielo.sky_curve = 0.07
	cielo.ground_horizon_color = Color("e58a45")
	cielo.ground_bottom_color = Color("5a3a2c")
	cielo.sun_angle_max = 12.0
	cielo.sun_curve = 0.08
	var sky := Sky.new()
	sky.sky_material = cielo
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("a99c9a")
	env.ambient_light_energy = 0.55
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	var mondo := WorldEnvironment.new()
	mondo.name = "Ambiente"
	mondo.environment = env
	radice.add_child(mondo)
	var sole := DirectionalLight3D.new()
	sole.name = "Sole"
	sole.basis = Basis.looking_at(Vector3(-0.45, -0.24, 0.87), Vector3.UP)
	sole.light_color = Color("ffb268")
	sole.light_energy = 0.95
	sole.shadow_enabled = true
	sole.directional_shadow_max_distance = 45.0
	radice.add_child(sole)
	var riempi := DirectionalLight3D.new()
	riempi.name = "LuceDiRiempimento"
	riempi.basis = Basis.looking_at(Vector3(0.3, -0.45, -0.85), Vector3.UP)
	riempi.light_color = Color("ffc9a8")
	riempi.light_energy = 0.22
	radice.add_child(riempi)

	# ------------------------------------------------------------ set
	var set := gruppo(radice, "Set")
	var cemento := mat("Cemento_caldo", Color("c9b79e"))
	var asfalto := mat("Asfalto_vicolo", Color("a3927f"))
	var muro := mat("Muretto", Color("bcae9b"))
	var cimasa := mat("Cimasa", Color("8f8576"))
	var riga := mat("Riga", Color("efe4cf"))
	var ruggine := mat("Palo_ruggine", Color("7a4a36"))
	var ocra := mat("Intonaco_ocra", Color("dcb777"))
	var rosa := mat("Intonaco_rosa", Color("d99a7a"))
	box(set, "Terreno", Vector3(400, 0.2, 400), Vector3(0, -0.11, -60), mat("Terra", Color("8f7c69")), false)
	box(set, "Vicolo", Vector3(7.2, 0.02, 17.0), Vector3(0, 0.0, 8.5), asfalto, false)
	box(set, "Campo", Vector3(15.2, 0.02, 25.5), Vector3(0, 0.0, -12.75), cemento, false)
	var righe := gruppo(set, "Righe")
	for x: float in [-6.6, 6.6]:
		box(righe, "Laterale", Vector3(0.09, 0.012, 23.2), Vector3(x, 0.014, -12.4), riga, false)
	for z: float in [-0.8, -12.4, -24.0]:
		box(righe, "Traversa", Vector3(13.2, 0.012, 0.09), Vector3(0, 0.014, z), riga, false)
	for i in 24:
		var a := TAU * i / 24.0
		var tratto := box(righe, "Cerchio", Vector3(0.62, 0.012, 0.09), Vector3(cos(a) * 2.3, 0.014, -12.4 + sin(a) * 2.3), riga, false)
		tratto.rotation.y = -a + PI / 2.0
	for z: float in [-3.4, -21.4]:
		box(righe, "Area", Vector3(6.0, 0.012, 0.09), Vector3(0, 0.014, z), riga, false)

	# Muretto del cancello: basso, con la rete sopra. È lì che stanno le borse.
	var fronte := gruppo(set, "MurettoCancello")
	for lato: float in [-1.0, 1.0]:
		box(fronte, "Muretto", Vector3(6.85, 0.95, 0.42), Vector3(lato * 4.215, 0.475, 0), muro)
		box(fronte, "Cimasa", Vector3(6.95, 0.07, 0.5), Vector3(lato * 4.215, 0.985, 0), cimasa)
		pannello(fronte, "Rete", Vector3(lato * 0.79, 0, -0.17), Vector3(lato * 7.6, 0, -0.17), 1.0, 2.7)
		for x: float in [0.85, 3.1, 5.35, 7.6]:
			box(fronte, "Palo", Vector3(0.07, 1.75, 0.07), Vector3(lato * x, 1.875, -0.17), ruggine)
	var recinto := gruppo(set, "Recinto")
	box(recinto, "MuroFondo", Vector3(15.4, 1.0, 0.3), Vector3(0, 0.5, -25.6), muro)
	pannello(recinto, "ReteFondo", Vector3(-7.6, 0, -25.5), Vector3(7.6, 0, -25.5), 1.0, 3.4)
	box(recinto, "MuroDestro", Vector3(0.3, 1.0, 25.6), Vector3(7.7, 0.5, -12.8), muro)
	pannello(recinto, "ReteDestra", Vector3(7.6, 0, -25.5), Vector3(7.6, 0, 0), 1.0, 3.4)
	for i in 8:
		box(recinto, "Palo", Vector3(0.07, 2.4, 0.07), Vector3(7.6, 2.2, -25.5 + i * 3.64), ruggine)
		box(recinto, "Palo", Vector3(0.07, 2.4, 0.07), Vector3(-7.6 + i * 2.17, 2.2, -25.5), ruggine)

	var porta := gruppo(set, "Porta")
	var palo := mat("Palo_porta", Color("e6dccb"))
	for x: float in [-1.55, 1.55]:
		box(porta, "Palo", Vector3(0.1, 2.0, 0.1), Vector3(x, 1.0, -24.0), palo)
	box(porta, "Traversa", Vector3(3.2, 0.1, 0.1), Vector3(0, 2.05, -24.0), palo)
	pannello(porta, "ReteDietro", Vector3(-1.55, 0, -25.0), Vector3(1.55, 0, -25.0), 0.0, 2.0)
	pannello(porta, "ReteLato", Vector3(-1.55, 0, -25.0), Vector3(-1.55, 0, -24.0), 0.0, 2.0)
	pannello(porta, "ReteLato", Vector3(1.55, 0, -25.0), Vector3(1.55, 0, -24.0), 0.0, 2.0)

	# Facciata sul lato sinistro del campo e palazzo del vicolo.
	var facciata := gruppo(set, "Facciata")
	box(facciata, "Palazzo", Vector3(6.0, 12.5, 27.0), Vector3(-10.75, 6.25, -12.2), ocra)
	box(facciata, "Zoccolo", Vector3(0.12, 1.1, 27.0), Vector3(-7.7, 0.55, -12.2), mat("Zoccolo", Color("a48d74")), false)
	finestre(facciata, -7.72, -22.0, -2.0, 3, 1.0)
	for i in 5:
		box(facciata, "Panno", Vector3(0.04, 0.9, 0.7), Vector3(-7.15, 4.6, -15.6 + i * 0.85), mat("Panno%d" % (i % 3), [Color("ece6da"), Color("5d7fb5"), Color("c96f4f")][i % 3]), false)
	box(facciata, "Filo", Vector3(0.02, 0.02, 4.6), Vector3(-7.15, 5.07, -13.9), mat("Ferro", Color("384149")), false)
	var vicolo := gruppo(set, "PalazziVicolo")
	box(vicolo, "PalazzoSinistro", Vector3(6.0, 10.0, 15.6), Vector3(-6.6, 5.0, 9.2), rosa)
	finestre(vicolo, -3.57, 3.2, 14.0, 3, 1.0)
	box(vicolo, "MuroDestro", Vector3(0.4, 2.6, 15.6), Vector3(3.8, 1.3, 9.2), mat("Muro_vicolo", Color("c7ad8c")))
	box(vicolo, "CasaDestra", Vector3(7.0, 7.0, 12.0), Vector3(8.6, 3.5, 11.0), ocra)
	box(vicolo, "Fondo", Vector3(16.0, 9.0, 1.0), Vector3(0, 4.5, 18.0), rosa)

	# Orizzonte: case lontane e il vulcano contro il tramonto.
	var lontano := gruppo(set, "Orizzonte")
	var sagoma := mat("Case_lontane", Color("9a5f4c"), true)
	var sagoma2 := mat("Case_lontane_2", Color("b97a55"), true)
	for i in 16:
		var w := 6.0 + (i * 7 % 5) * 2.0
		var h := 5.0 + (i * 5 % 7) * 1.6
		box(lontano, "Casa", Vector3(w, h, 6.0), Vector3(-70.0 + i * 10.0, h / 2.0 - 3.0, -48.0 - (i % 3) * 9.0), sagoma if i % 2 == 0 else sagoma2, false)
	for cono: Array in [[Vector3(95, 6, -330), 80.0, 40.0], [Vector3(40, 4, -340), 62.0, 30.0]]:
		var c := CylinderMesh.new()
		c.top_radius = cono[2] * 0.12
		c.bottom_radius = cono[1]
		c.height = cono[2]
		c.radial_segments = 14
		c.material = mat("Vulcano", Color("6c6680"), true)
		var v := MeshInstance3D.new()
		v.name = "Vulcano"
		v.mesh = c
		v.position = cono[0]
		v.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		lontano.add_child(v, true)

	# ------------------------------------------------------------ oggetti di scena
	var gate: Node3D = load("res://assets/city/cancello_campetto.glb").instantiate()
	gate.name = "Cancello"
	gate.position = Vector3(-0.675, 0, 0)
	radice.add_child(gate)
	var blu := borsa("BorsaBlu", "2b3a78", "5d74b8")
	blu.position = Vector3(-1.2, 1.02, 0.07)
	var rossa := borsa("BorsaRossa", "b5352c", "e2705a")
	rossa.position = Vector3(-1.75, 1.02, 0.07)
	var pallone := gruppo(radice, "Pallone")
	pallone.position = Vector3(0, 0.11, -6)
	var sfera := SphereMesh.new()
	sfera.radius = 0.11
	sfera.height = 0.22
	sfera.radial_segments = 16
	sfera.rings = 8
	var m_palla := ShaderMaterial.new()
	m_palla.resource_name = "Pallone"
	m_palla.shader = Shader.new()
	m_palla.shader.code = PALLA
	sfera.material = m_palla
	var s := MeshInstance3D.new()
	s.name = "Sfera"
	s.mesh = sfera
	pallone.add_child(s)

	# ------------------------------------------------------------ attori
	var attori := gruppo(radice, "Attori")
	attore(attori, "Protagonista", Vector3(0.3, 0, 11.5), "c8372d", "23262d", "c98d62", "2a1d18", 1.48, true)
	attore(attori, "Dario", Vector3(-2.4, 0, -6.0), "2b3a78", "5a5e68", "b97f57", "1f1714", 1.56)
	attore(attori, "Lello", Vector3(2.6, 0, -8.5), "e0a83a", "2f3a4a", "d9a877", "4a2f22", 1.44)
	attore(attori, "Bianco1", Vector3(-1.2, 0, -10.5), "ece6da", "3a3d44", "a9744a", "1a1a22", 1.52)
	attore(attori, "Bianco2", Vector3(3.2, 0, -4.8), "ece6da", "6b3a22", "f0c9a0", "6b3a22", 1.5)

	# ------------------------------------------------------------ segni (dove si mettono gli attori)
	var segni := gruppo(radice, "Segni")
	segno(segni, "P_Inizio", Vector3(0.3, 0, 11.5))
	segno(segni, "P_Muretto", Vector3(-1.75, 0, 0.78))
	segno(segni, "P_Cancello", Vector3(0.2, 0, 2.05))
	segno(segni, "P_Soglia", Vector3(0.0, 0, -1.3))
	segno(segni, "P_Domani", Vector3(0.3, 0, 6.2))
	segno(segni, "D_Campo", Vector3(-2.4, 0, -6.0))
	segno(segni, "D_Cancello", Vector3(-0.22, 0, 0.5), 180.0)
	segno(segni, "D_Lato", Vector3(-0.55, 0, -0.9), -90.0)
	segno(segni, "D_Smarcato", Vector3(-1.8, 0, -4.9), 180.0)
	segno(segni, "L_Campo", Vector3(2.6, 0, -8.5))
	segno(segni, "L_Smarcato", Vector3(2.6, 0, -12.5), 180.0)
	segno(segni, "L_Dentro", Vector3(0.3, 0, -1.3), 180.0)
	segno(segni, "L_Cancello", Vector3(-0.22, 0, 0.5), 180.0)
	segno(segni, "P_Vicino", Vector3(0.12, 0, 1.72))
	segno(segni, "P_Maniglia", Vector3(0.38, 0, 0.95))
	segno(segni, "B1_Campo", Vector3(-1.2, 0, -10.5))
	segno(segni, "B2_Campo", Vector3(3.2, 0, -4.8))
	segno(segni, "B1_Marca", Vector3(-0.2, 0, -3.3), 180.0)
	segno(segni, "B2_Marca", Vector3(2.9, 0, -7.6), 180.0)
	segno(segni, "BorsaBlu_Muretto", Vector3(-1.2, 1.02, 0.07))
	segno(segni, "BorsaRossa_Muretto", Vector3(-1.75, 1.02, 0.07))
	segno(segni, "BorsaBlu_Lontana", Vector3(-5.6, 1.02, 0.07))

	# ------------------------------------------------------------ riprese (inquadrature)
	var riprese := gruppo(radice, "Riprese")
	ripresa(riprese, "AperturaVolto", Vector3(-0.6, 1.15, 8.3), Vector3(0.3, 1.12, 11.5), 36.0)
	ripresa(riprese, "AperturaSpalle", Vector3(0.9, 1.9, 15.2), Vector3(0.0, 1.1, 0.0), 50.0)
	ripresa(riprese, "Cammino", Vector3(0.6, 2.3, 15.4), Vector3(0.1, 1.0, 4.0), 55.0)
	ripresa(riprese, "DueRagazzi", Vector3(3.3, 1.35, 3.2), Vector3(-0.1, 0.95, 1.25), 60.0)
	ripresa(riprese, "PrimoPianoDario", Vector3(1.75, 0.7, 2.35), Vector3(-0.32, 0.62, 0.82), 52.0)
	ripresa(riprese, "VoltoDario", Vector3(0.95, 1.4, 2.9), Vector3(-0.1, 1.2, 0.5), 40.0)
	ripresa(riprese, "Passaggio", Vector3(0.0, 7.0, 3.4), Vector3(0.0, 0.0, -8.0), 64.0)
	ripresa(riprese, "Reazione", Vector3(0.9, 1.7, -1.0), Vector3(-1.8, 0.95, -4.9), 36.0)
	ripresa(riprese, "Domani", Vector3(3.3, 1.4, 3.5), Vector3(-0.1, 0.95, 1.2), 60.0)
	ripresa(riprese, "DomaniCampo", Vector3(1.3, 1.75, 4.6), Vector3(-1.6, 0.9, -4.0), 46.0)
	var camera := Camera3D.new()
	camera.name = "Camera"
	camera.transform = riprese.get_node("Cammino").transform
	camera.fov = 55.0
	camera.far = 500.0
	camera.current = true
	radice.add_child(camera)

	# ------------------------------------------------------------ timeline
	var regia := AnimationPlayer.new()
	regia.name = "Regia"
	regia.callback_mode_method = AnimationMixer.ANIMATION_CALLBACK_MODE_METHOD_IMMEDIATE
	radice.add_child(regia)
	var lib := AnimationLibrary.new()
	var P := "Protagonista"
	var D := "Dario"
	var L := "Lello"
	# Prima il rumore del pallone sul cemento, a schermo buio; poi il ragazzo alza la testa; poi il campo.
	animazione(lib, "apertura", 5.0, [
		[0.0, "ripresa", ["AperturaVolto", 0.0]],
		[0.25, "suono", ["thud", 0.0]],
		[0.8, "suono", ["thud", -2.0]],
		[1.15, "suono", ["kick", -1.0]],
		[1.3, "schiarisci", [0.9]],
		[1.75, "suono", ["thud", -1.0]],
		[2.3, "capo", [P, 0.0]],
		[2.35, "sguardo", [P, "Pallone"]],
		[3.4, "ripresa", ["AperturaSpalle", 0.0]],
		[4.9, "fine_regia", []],
	])
	animazione(lib, "attesa", 12.0, [
		[0.0, "ripresa", ["DueRagazzi", 1.0]],
		[0.0, "vai", [P, "P_Muretto", 1.5]],
		[0.5, "esce", [D]],
		[0.55, "gira", [D, P]],
		[0.6, "sguardo", [D, P]],
		[1.5, "posa_borsa", []],
		[1.6, "vai", [D, "D_Cancello", 2.7]],
		[2.2, "vai", [P, "P_Cancello", 1.3]],
		[2.25, "sguardo", [P, D]],
		[3.3, "cancello", [95.0, 0.8]],
		[3.6, "gira", [P, D]],
		# I due si guardano: è il momento in cui tu cerchi i suoi occhi.
		[4.4, "sguardo", [D, P]],
		[5.4, "capo", [D, 1.0]],
		[5.45, "gesto", [D, "testa_bassa"]],
		[5.9, "ruota", [D, -28.0]],
		# Mezzo passo verso di lui: sei tu che cerchi i suoi occhi.
		[5.95, "vai", [P, "P_Vicino", 0.6]],
		[6.2, "gesto", [D, "laccio"]],
		[6.3, "ripresa", ["PrimoPianoDario", 1.3]],
		[7.1, "tira", [D, true]],
		# QUI la pausa prima che Dario parli: dura pausa_dario_s (Inspector del nodo Prologo).
		[8.0, "pausa_dario", []],
		[8.1, "battuta", [0]],
		[8.2, "tira", [D, false]],
		[8.25, "gesto", [D, "testa_bassa"]],
		[8.3, "ripresa", ["VoltoDario", 0.9]],
		[9.0, "capo", [D, 0.0]],
		[9.6, "battuta", [1]],
		[9.7, "capo", [D, 1.0]],
		[10.0, "ripresa", ["DueRagazzi", 0.7]],
		[10.1, "palla_esce", []],
		[11.4, "fine_regia", []],
	])
	animazione(lib, "domani_dario_arrivato", 6.0, [
		[0.0, "ripresa", ["Domani", 0.0]],
		[0.0, "schiarisci", [0.5]],
		[0.1, "vai", [P, "P_Cancello", 2.3]],
		[1.0, "gesto", [D, "saluto"]],
		[2.5, "gesto", [D, "fermo"]],
		[2.6, "palla_a", [P, 0.45]],
		[3.3, "gesto", [D, "vieni"]],
		[4.0, "battuta", [2]],
		[4.05, "vai", [D, "D_Lato", 0.7]],
		[4.3, "vai", [P, "P_Soglia", 1.5]],
		[5.8, "fine_regia", []],
	])
	animazione(lib, "domani_dario_sbagliato", 6.4, [
		[0.0, "ripresa", ["Domani", 0.0]],
		[0.0, "schiarisci", [0.5]],
		[0.1, "vai", [P, "P_Cancello", 2.3]],
		[1.6, "gesto", [D, "indica"]],
		[2.5, "battuta", [4]],
		[2.6, "gesto", [D, "fermo"]],
		[2.9, "palla_a", [P, 0.6]],
		[3.8, "gesto", [D, "vieni"]],
		[4.4, "vai", [D, "D_Lato", 0.7]],
		[4.6, "vai", [P, "P_Soglia", 1.5]],
		[6.2, "fine_regia", []],
	])
	animazione(lib, "domani_lello_arrivato", 9.2, [
		[0.0, "ripresa", ["DomaniCampo", 0.0]],
		[0.0, "schiarisci", [0.5]],
		[0.1, "vai", [P, "P_Cancello", 2.3]],
		[1.6, "esce", [D]],
		[1.65, "gira", [D, P]],
		[1.7, "sguardo", [D, P]],
		# Ti vede, e stavolta è lui che non regge lo sguardo.
		[2.8, "capo", [D, 1.0]],
		[2.9, "gesto", [D, "testa_bassa"]],
		[3.7, "rientra", [D]],
		[3.8, "esce", [L]],
		[3.9, "vai", [L, "L_Dentro", 1.5]],
		[4.0, "ripresa", ["Domani", 1.4]],
		[5.4, "cancello", [95.0, 0.6]],
		[5.9, "vai", [L, "L_Cancello", 0.7]],
		[6.0, "sguardo", [L, P]],
		[6.6, "gesto", [L, "saluto"]],
		[6.9, "battuta", [3]],
		[7.0, "gesto", [L, "vieni"]],
		[7.05, "vai", [L, "D_Lato", 0.6]],
		[7.3, "vai", [P, "P_Soglia", 1.6]],
		[9.0, "fine_regia", []],
	])
	animazione(lib, "domani_lello_sbagliato", 7.0, [
		[0.0, "ripresa", ["DomaniCampo", 0.0]],
		[0.0, "schiarisci", [0.5]],
		[0.1, "vai", [P, "P_Cancello", 2.3]],
		[1.6, "esce", [D]],
		[1.65, "gira", [D, P]],
		[1.7, "sguardo", [D, P]],
		[2.7, "gesto", [D, "spallucce"]],
		[3.5, "battuta", [5]],
		# Nessuno viene ad aprirti: il cancello lo spingi tu.
		[3.6, "rientra", [D]],
		[3.9, "ripresa", ["Domani", 1.2]],
		[4.2, "vai", [P, "P_Maniglia", 0.7]],
		[4.8, "gesto", [P, "indica"]],
		[5.0, "cancello", [70.0, 0.9]],
		[5.9, "gesto", [P, "porta_borsa"]],
		[6.8, "fine_regia", []],
	])
	regia.add_animation_library("", lib)

	radice.set_script(load("res://scenes/prologo.gd"))
	_possiedi(radice)
	var scena := PackedScene.new()
	var err := scena.pack(radice)
	if err == OK:
		err = ResourceSaver.save(scena, OUT)
	if err != OK:
		push_error(error_string(err))
	print("prologo.tscn: ", error_string(err))
	quit(err)


## Tutto ciò che deve finire nella scena ha la radice come proprietario; i pezzi che una figura o
## il cancello importato si costruiscono da soli no.
func _possiedi(n: Node) -> void:
	for c: Node in n.get_children():
		c.owner = radice
		if c.scene_file_path == "" and not c.get_script():
			_possiedi(c)
