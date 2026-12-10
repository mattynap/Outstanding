extends Node
## Stato della prova: la carriera del prototipo città ridotta alla prima tappa e alla sua scena.
## Niente salvataggio: a ogni avvio si riparte da casa.

signal changed

const STAGE := {"id": "rival", "target": 3, "defenders": 1, "money": 40, "fame": 5}
const LOSS_SHARE := 0.15
const REPLAY_SHARE := 0.4
const SKILL_CAP := 55
const BOND_LIMIT := 8
const BONDS := ["coach", "rival", "press"]
## Le tre risposte della scena «campetto» (story-content.ts).
const STORY_CHOICES := [
	{"bonds": {"rival": 1}, "money_share": -0.3},
	{"bonds": {"rival": -1, "press": 1}},
	{"bonds": {"press": -1}, "skill": "control"},
]

var money := 20
var fame := 0
var stage_won := false
var story_pending := false
var skills := {"shooting": 40, "dribbling": 40, "passing": 40, "control": 40}
var bonds := {"coach": 0, "rival": 0, "press": 0}
## Posizione in città, in metri; si riparte da qui tornando da partita e scena.
var city_pos := Vector2(10, 4.6)
var theme: Theme


func _ready() -> void:
	theme = _make_theme()
	RenderingServer.set_default_clear_color(Pal.BACKDROP)


func prize(won: bool) -> int:
	if not won:
		return roundi(STAGE.money * LOSS_SHARE)
	return roundi(STAGE.money * REPLAY_SHARE) if stage_won else STAGE.money


## Chiude una partita: premi incassati, prima vittoria che apre la scena della trama.
func finish_match(goals: int) -> Dictionary:
	var won: bool = goals >= STAGE.target
	var advanced := won and not stage_won
	var gain := prize(won)
	money += gain
	if advanced:
		fame += STAGE.fame
		stage_won = true
		story_pending = true
	changed.emit()
	return {"won": won, "money": gain, "fame": STAGE.fame if advanced else 0}


## Applica la risposta alla scena in attesa; negli esiti va solo ciò che è cambiato davvero.
func answer_scene(choice: int) -> Dictionary:
	var def: Dictionary = STORY_CHOICES[choice]
	var moved := {}
	for b in BONDS:
		var d: int = def.bonds.get(b, 0)
		if d == 0:
			continue
		var next: int = clampi(bonds[b] + d, -BOND_LIMIT, BOND_LIMIT)
		if next != bonds[b]:
			moved[b] = d
		bonds[b] = next
	var before := money
	if def.has("money_share"):
		money = maxi(0, money + roundi(STAGE.money * def.money_share))
	var skill := ""
	if def.has("skill") and skills[def.skill] < SKILL_CAP:
		skill = def.skill
		skills[skill] += 1
	story_pending = false
	changed.emit()
	return {"choice": choice, "bonds": moved, "money": money - before, "skill": skill}


## Radice dell'interfaccia di una scena, sopra il gioco. Il tema non attraversa i nodi che non
## sono controlli, quindi va messo qui e non sulla finestra.
func ui_root(parent: Node) -> Control:
	var layer := CanvasLayer.new()
	parent.add_child(layer)
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.theme = theme
	layer.add_child(root)
	return root


## Margini sicuri in unità di schermo logico (tacca e barra di casa); zero fuori dai telefoni.
func safe_margins() -> Dictionary:
	var out := {"top": 0.0, "bottom": 0.0}
	if not OS.has_feature("mobile"):
		return out
	var win := DisplayServer.window_get_size()
	var safe := DisplayServer.get_display_safe_area()
	var view := get_viewport().get_visible_rect().size
	if win.y <= 0:
		return out
	var k := view.y / win.y
	out.top = maxf(0.0, safe.position.y * k)
	out.bottom = maxf(0.0, (win.y - safe.end.y) * k)
	return out


func _make_theme() -> Theme:
	var font := SystemFont.new()
	font.font_names = PackedStringArray(["Menlo", "SF Mono", "Consolas", "monospace"])
	font.font_weight = 700
	var t := Theme.new()
	t.default_font = font
	t.default_font_size = 16
	t.set_color("font_color", "Label", Pal.TEXT)
	t.set_constant("line_spacing", "Label", 4)
	t.set_stylebox("panel", "PanelContainer", Pal.box(Pal.INK))
	t.set_stylebox("normal", "Button", Pal.box(Pal.RAISED, Pal.LINE, 4, 12))
	t.set_stylebox("hover", "Button", Pal.box(Pal.RAISED, Pal.LINE, 4, 12))
	t.set_stylebox("pressed", "Button", Pal.box(Pal.PANEL, Pal.LINE, 4, 12))
	t.set_stylebox("focus", "Button", StyleBoxEmpty.new())
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		t.set_color(c, "Button", Pal.TEXT)
	return t
