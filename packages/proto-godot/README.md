# Prova Godot del prototipo città

Prova per decidere se portare il gioco su Godot. Rifà in Godot 4.7 una fetta del prototipo
`packages/proto-citta` (Phaser): la città, la prima tappa giocabile e la sua scena di trama.
Non sostituisce nulla: il prototipo Phaser resta com'è.

## Cosa c'è

- **Città** (`scenes/city.gd`): camminata col joystick che nasce dove tocchi, collisioni,
  telecamera morbida, invito a entrare, scheda del campetto.
- **Partita** (`scenes/action.gd`): «La sfida del rivale», cinque azioni, tre gol per vincere.
  Stessi comandi del prototipo: joystick a sinistra, swipe a destra per tirare, tocco sul
  compagno per passare, pulsante dribbling.
- **Schermata iniziale** (`scenes/title.gd`) e **scene di trama** (`scenes/story.gd`): le 19 scene
  di `career/story_data.gd`, una dopo la prima vittoria di ogni tappa, con illustrazione a tutto
  schermo (`assets/story/`, vedi `ASSETS.md`).
- **Simulazione** (`sim/`): traduzione in GDScript di `proto-citta/src/sim`, con prova di
  parità contro l'originale (`test/parity.gd`).

## Cosa manca rispetto al prototipo

Tutto il resto: le altre 18 tappe e scene, esercizi, negozio, oggetti, classifiche, mappa,
schermata iniziale, salvataggio (a ogni avvio si riparte da casa), movimento ridotto.

## Grafica

Le immagini in `assets/` sono esportate dal codice del prototipo, non disegnate a mano:

```bash
pnpm exec tsx packages/proto-godot/tools/export-assets.ts
```

### Stile del campo (prova)

La partita ha due stili, scelti da `Game.comic` e dal pulsante «Stile: … · cambia» nel pannello
iniziale: **fumetto** (predefinito; figure di `view/figure.gd`, campo, rete, pubblico e palla
disegnati dal codice con contorno a china) e **pixel** (l'atlante esportato). Lo stesso interruttore
vale in città: giocatore e passanti (in abiti di tutti i giorni), ombre, ciuffi, fiori e bordi a
china di strade e marciapiedi. Dischi, tratti e riquadri a fumetto
passano da `Figure.disc/seg/tri/quad`: un solo tipo di primitiva con la stessa trama, altrimenti
ogni cerchio costa una chiamata di disegno (832 contro 101 a partita in corso).

## Avvio

Serve Godot 4.7.2 (`/Applications/Godot.app`). Dal Finder: apri Godot, importa
`packages/proto-godot/project.godot`, premi F5. Da terminale:

```bash
G=/Applications/Godot.app/Contents/MacOS/Godot
$G --path packages/proto-godot --import --headless      # solo la prima volta
$G --path packages/proto-godot --resolution 390x844     # gioca in formato telefono
```

Sul Mac il mouse vale come dito; in città funzionano anche le frecce.

## Prove

```bash
# Parità della simulazione con l'originale TypeScript
pnpm exec tsx packages/proto-godot/tools/make-traces.ts
$G --headless --path packages/proto-godot --script res://test/parity.gd

# Prova a schermo con tocchi simulati; SHOTS_PLAN: city, story, match
SHOTS_DIR=/tmp/shots SHOTS_PLAN=city $G --path packages/proto-godot --resolution 390x844 res://test/shots.tscn

# Tavola della figura a fumetto (8 direzioni per posa); SHOTS_STYLE=pixel rigioca un piano coi pixel
SHOTS_DIR=/tmp/shots SHOTS_PLAN=figures $G --path packages/proto-godot --resolution 780x1688 res://test/shots.tscn

# Chiusura e riapertura del salvataggio: due avvii, il secondo deve ritrovare la stessa carriera
SHOTS_PLAN=resume_close $G --path packages/proto-godot --resolution 390x844 res://test/shots.tscn
SHOTS_PLAN=resume_open $G --path packages/proto-godot --resolution 390x844 res://test/shots.tscn
```

Le prove scrivono su `user://career-test.json`: la carriera di chi gioca sul Mac resta intatta.
