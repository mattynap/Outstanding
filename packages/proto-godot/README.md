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

## Audio

Tutto passa dall'autoload `Sfx` (`sfx.gd`): canali Musica (attraverso MusicaSotto, che la abbassa
sotto gol e verdetto), Effetti e Ambiente, creati dal codice. `Sfx.music("title"|"city"|"match"|"story")`
cambia brano in dissolvenza, `Sfx.crowd(0..1)` accende il brusio in base a quanta carriera si è
salita. Livelli e muto si regolano in Casa e dal titolo e stanno in `user://settings.json`, fuori
dal salvataggio della carriera. Musica e brusio si rigenerano con:

```bash
pnpm exec tsx packages/proto-godot/tools/make-music.ts
```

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

# Sensazione di gioco (fermo-immagine, scossa, tuffo): deve stampare FEEL OK
SHOTS_PLAN=feel $G --path packages/proto-godot --resolution 390x844 res://test/shots.tscn

# Audio (canali, cursori, musica per scena, brusio): deve stampare AUDIO OK
SHOTS_PLAN=audio $G --path packages/proto-godot --resolution 390x844 res://test/shots.tscn
# Volume di una partita registrata: obiettivo -18 LUFS (±2), picco entro -1 dB
SHOTS_WIN=1 SHOTS_PLAN=match $G --path packages/proto-godot --resolution 390x844 --write-movie /tmp/cap.avi --fixed-fps 60 res://test/shots.tscn
ffmpeg -hide_banner -nostats -i /tmp/cap.avi -vn -af ebur128=peak=true:framelog=quiet -f null -

# Apertura animata del titolo: deve stampare OPENING OK
SHOTS_PLAN=opening $G --path packages/proto-godot --resolution 390x844 res://test/shots.tscn
# Ripresa di presentazione (25 s). Il filmato ha la misura della finestra: prima creare un
# override.cfg temporaneo con window_width_override=750 e window_height_override=1624, poi toglierlo
SHOTS_WIN=1 SHOTS_PLAN=trailer $G --path packages/proto-godot --write-movie /tmp/ripresa.avi --fixed-fps 60 res://test/shots.tscn

# Chiusura e riapertura del salvataggio: due avvii, il secondo deve ritrovare la stessa carriera
SHOTS_PLAN=resume_close $G --path packages/proto-godot --resolution 390x844 res://test/shots.tscn
SHOTS_PLAN=resume_open $G --path packages/proto-godot --resolution 390x844 res://test/shots.tscn
```

Salvataggi guasti e primo percorso completo (tre avvii, con chiusura forzata davanti alla scelta e
sulla reazione):

```bash
SHOTS_PLAN=save_guasti $G --headless --path packages/proto-godot res://test/shots.tscn   # SALVATAGGI OK
SHOTS_PLAN=percorso SHOTS_STEP=gioca $G --headless --path packages/proto-godot res://test/shots.tscn
SHOTS_KEEP=1 SHOTS_PLAN=percorso SHOTS_STEP=scegli $G --headless --path packages/proto-godot res://test/shots.tscn
SHOTS_KEEP=1 SHOTS_PLAN=percorso SHOTS_STEP=dopo $G --headless --path packages/proto-godot res://test/shots.tscn   # PERCORSO OK
```

La partita persa di `percorso` contiene due tiri affrettati, una palla tolta, un passaggio intercettato
(azione 3) e un ritorno dal secondo piano; quella vinta usa azioni facilitate e un seme fisso per lo
scarto del tiro (`SHOTS_SEED`, predefinito 3). Avvisi di salvataggio, regola in prova e testi del pannello:

```bash
SHOTS_PLAN=avvisi $G --headless --path packages/proto-godot res://test/shots.tscn   # AVVISI OK
```

Regola in prova sul tiro respinto da un difensore: «gol loro» (predefinita) o «azione sprecata». Si cambia
da Casa («Regola in prova») e resta in `user://varianti.json`, fuori dalla carriera; nelle prove vale
sempre «gol», salvo `OUT_RESPINTO=sprecata`.

Il salvataggio si scrive in `.tmp`, si rilegge e solo allora prende il posto del precedente, che resta
in `.bak`; alla lettura valgono nell'ordine il file, `.tmp`, `.bak`. Un file illeggibile viene copiato
in `.scartato` prima che una carriera nuova lo copra.

Le prove scrivono su `user://career-test.json`: la carriera di chi gioca sul Mac resta intatta.

## Prologo di prova «Il posto sul muretto»

Scena 3D sperimentale, fuori dalla carriera (stato in `user://prologo.json`). Dal titolo: voce
«Prova · Il posto sul muretto». Diretta:

```bash
$G --path packages/proto-godot --resolution 390x844 res://scenes/prologo.tscn
```

Sul Mac: frecce o WASD per camminare e mirare, Spazio per battute e passaggio; col mouse si mira
trascinando a sinistra, si lascia e si clicca Passa.

- Regia: `scenes/prologo.tscn`, nodo `Regia` (una traccia di chiamate per animazione), inquadrature
  sotto `Riprese`, punti di scena sotto `Segni`. Pausa di Dario prima che parli: nodo `Prologo`,
  Inspector, gruppo Regia, «Pausa Dario S».
- `tools/make-prologo.gd` ha generato la scena e la riscrive da capo: dopo modifiche a mano
  nell'editor non va rilanciato senza riportarci i valori.
- Il giorno dopo: quando la regia chiama `controllo` (ultima chiave delle tracce `domani_*`) gli ultimi
  passi li fa chi gioca (fase `ingresso`, inquadratura `Riprese/Ingresso`). Da fermi non succede nulla;
  il cancello chiuso si apre solo spingendolo (`VARCO` in `scenes/prologo.gd`).
- Solo il giorno dopo di un ramo: `SHOTS_PLAN=prologo_domani` con
  `SHOTS_STEP=dario_arrivato|dario_sbagliato|lello_arrivato|lello_sbagliato` (deve stampare INGRESSO OK);
  `SHOTS_PLAN=prologo_cancello` con `SHOTS_STEP=salta|chiudi|riapri` (chiudi e riapri in due avvii).
- Prove senza finestra (logica): `SHOTS_PLAN=prologo` con `SHOTS_STEP=dario|lello|sbagliato|lello_sbagliato`,
  `prologo_salta`, `prologo_riapri` (`SHOTS_STEP=prima_chiudi|prima_riapri|dopo_chiudi|dopo_riapri|ricomincia`),
  `prologo_ingresso`, `prologo_tasti`, `prologo_salta_presto` (deve stampare SALTA PRESTO OK), tutte con `--headless`. Con finestra e `SHOTS_DIR` salvano le schermate.
