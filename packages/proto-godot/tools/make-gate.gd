extends SceneTree
## Genera il cancello in metri. Avvio dalla cartella del progetto con --headless --script tools/make-gate.gd.

const OUTPUT := "res://assets/city/cancello_campetto.glb"

func piece(parent: Node3D, label: String, size: Vector3, center: Vector3, mat: Material) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = size
	mesh.material = mat
	var part := MeshInstance3D.new()
	part.name = label
	part.mesh = mesh
	parent.add_child(part)
	part.position = center
	return part

func paint(label: String, shade: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.resource_name = label
	mat.albedo_color = shade
	mat.roughness = 0.88
	return mat

func _initialize() -> void:
	var gate := Node3D.new()
	gate.name = "CancelloCampetto"
	var teal := paint("Smalto_petrolio", Color("#285953"))
	var faded := paint("Lamiera_scolorita", Color("#558077"))
	var steel := paint("Ferro_scuro", Color("#384149"))
	var warm := paint("Avorio_consumato", Color("#dfc49a"))
	for x in [-0.065, 1.415]:
		piece(gate, "Pilastro", Vector3(0.10, 2.12, 0.12), Vector3(x, 1.06, 0), steel)
	var leaf := Node3D.new()
	leaf.name = "Anta"
	gate.add_child(leaf)
	# Origine sul cardine sinistro: Godot può aprire l'anta ruotandola sull'asse Y.
	for x in [0.025, 1.325]:
		piece(leaf, "Montante", Vector3(0.05, 1.94, 0.055), Vector3(x, 1.04, 0), teal)
	for y in [0.095, 0.88, 1.985]:
		piece(leaf, "Traversa", Vector3(1.25, 0.05, 0.055), Vector3(0.675, y, 0), teal)
	piece(leaf, "Lamiera", Vector3(1.25, 0.75, 0.024), Vector3(0.675, 0.49, 0), faded)
	for i in range(1, 10):
		var x := 0.05 + i * 0.125
		piece(leaf, "Barra", Vector3(0.021, 1.06, 0.021), Vector3(x, 1.43, 0), teal)
	piece(leaf, "Targa", Vector3(0.39, 0.19, 0.023), Vector3(0.675, 1.49, 0.024), warm)
	for i in range(3):
		var stripe := piece(leaf, "Segno", Vector3(0.026, 0.115, 0.004), Vector3(0.605 + i * 0.07, 1.49, 0.038), teal)
		stripe.rotation.z = -0.22
	piece(leaf, "Serratura", Vector3(0.095, 0.16, 0.08), Vector3(1.285, 1.04, 0), steel)
	piece(leaf, "Maniglia", Vector3(0.15, 0.026, 0.046), Vector3(1.25, 1.075, 0.06), warm)
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err := doc.append_from_scene(gate, state)
	if err == OK:
		err = doc.write_to_filesystem(state, ProjectSettings.globalize_path(OUTPUT))
	gate.free()
	if err != OK:
		push_error(error_string(err))
	quit(err)
