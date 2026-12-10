class_name ArtCam
extends RefCounted
## Macchina da presa sopra un'illustrazione a tutto schermo: inquadra un punto dell'immagine con
## uno zoom, come una vignetta, senza mai scoprire il bordo. Muove solo scala e posizione.


## Posizione e scala che portano il punto «focus» dell'immagine (0..1) sul punto «at» del riquadro
## (0..1), con lo zoom dato. L'illustrazione copre il riquadro mantenendo le proporzioni.
static func frame(art: TextureRect, focus: Vector2, zoom: float, at := Vector2(0.5, 0.5)) -> Dictionary:
	var view := art.size
	var tex := art.texture.get_size()
	var cover := maxf(view.x / tex.x, view.y / tex.y)
	var shown := tex * cover
	var edge := (view - shown) / 2.0
	var z := maxf(zoom, 1.0)
	var pos := view * at - (edge + focus * shown) * z
	# Il riquadro disegna solo la parte dell'immagine che gli sta dentro: è lui che deve restare a
	# coprire lo schermo, non l'immagine intera.
	pos.x = clampf(pos.x, view.x * (1.0 - z), 0.0)
	pos.y = clampf(pos.y, view.y * (1.0 - z), 0.0)
	return {"position": pos, "scale": Vector2(z, z)}


static func cut(art: TextureRect, focus: Vector2, zoom: float, at := Vector2(0.5, 0.5)) -> void:
	var f := frame(art, focus, zoom, at)
	art.pivot_offset = Vector2.ZERO
	art.position = f.position
	art.scale = f.scale


## Carrellata verso una nuova inquadratura: parte svelta e si assesta.
static func move(art: TextureRect, focus: Vector2, zoom: float, seconds: float, at := Vector2(0.5, 0.5)) -> Tween:
	var f := frame(art, focus, zoom, at)
	art.pivot_offset = Vector2.ZERO
	var tw := art.create_tween().set_parallel()
	tw.tween_property(art, "position", f.position, seconds).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	tw.tween_property(art, "scale", f.scale, seconds).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	return tw
