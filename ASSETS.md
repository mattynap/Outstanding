# Asset esterni e licenze

Ogni asset esterno (font, suoni, immagini, icone) va registrato qui con fonte e licenza.
Preferire CC0 o OFL. Nessun asset senza licenza chiara.

| Asset            | Tipo  | Fonte                                                                              | Licenza                   | Dove si usa                   |
| ---------------- | ----- | ---------------------------------------------------------------------------------- | ------------------------- | ----------------------------- |
| Barlow Condensed | Font  | Jeremy Tribby, via pacchetto npm `@fontsource/barlow-condensed`                    | SIL Open Font License 1.1 | App: titoli, numeri, pulsanti |
| Inter            | Font  | Rasmus Andersson, via pacchetto npm `@fontsource/inter`                            | SIL Open Font License 1.1 | App: testi                    |
| Jersey 15        | Font  | The Soft Type Project (Sarah Cadigan-Fried), pacchetto npm `@fontsource/jersey-15` | SIL Open Font License 1.1 | App: numeri grandi in pixel   |
| Jersey 15 (file TTF) | Font | The Soft Type Project, da https://github.com/google/fonts (`ofl/jersey15`) | SIL Open Font License 1.1 | Prova Godot: non più in uso dal 2026-12-10 |
| Bangers (file TTF) | Font | The Bangers Project Authors, da https://github.com/google/fonts (`ofl/bangers`) | SIL Open Font License 1.1 | Prova Godot: titoli |
| Comic Neue Bold (file TTF) | Font | The Comic Neue Project Authors, da https://github.com/google/fonts (`ofl/comicneue`) | SIL Open Font License 1.1 | Prova Godot: testi dell'interfaccia |
| Ionicons         | Icone | Ionic, pacchetto npm `ionicons`                                                    | MIT                       | App: icone dell'interfaccia   |

I font sono inclusi nell'app al momento della build (solo alfabeto latino), non caricati da CDN.
Stemmi, maglie e avatar sono generati dal codice, come l'icona e la schermata d'avvio dell'app
Android (`packages/app/assets/make-art.mjs`).

## Prima integrazione animata

Campo, folla, personaggi, palla e oggetti di scena sono disegnati proceduralmente in
`packages/app/src/app/scenes/create-stage.ts`. Nessun filmato, sprite, volto o suono esterno.
Il renderer usa `phaser@4.2.1` (MIT, licenza inclusa nel pacchetto npm;
fonte: https://github.com/phaserjs/phaser). Il codice di libreria è separato dagli asset originali.

## Suoni

Libreria ZzFX 1.4.0 (Frank Force, MIT; fonte: https://github.com/KilledByAPixel/ZzFX), copiata
in `packages/app/src/app/core/vendor/zzfx.ts` con l'intestazione di licenza originale (l'app
non la importa da npm). Genera gli effetti sonori da parametri numerici nel codice: nessun file
audio esterno. Oggi suona solo il +1 di un'abilità; si spegne con "Suoni" nelle impostazioni.

## Icone del prototipo città

`packages/proto-citta/public/icon.svg` è disegnata dal codice per questo progetto (pallone in pixel
su campo verde), nessuna fonte esterna. `apple-touch-icon.png`, `icon-192.png` e `icon-512.png`
sono la stessa SVG resa in PNG.

## Illustrazioni della prova Godot

`packages/proto-godot/assets/story/*.jpg` (20 immagini: schermata iniziale e le 19 scene della
trama) e `packages/proto-godot/assets/city/*.png` (edifici e alberi della città, sfondo trasparente)
sono generate il 2026-12-10 con Higgsfield (modello GPT Image 2.6, piano Starter) da
descrizioni scritte per questo progetto, con una tavola dei personaggi come riferimento. Fonte:
https://higgsfield.ai. Licenza: secondo il centro assistenza di Higgsfield l'azienda non rivendica
la proprietà dei risultati e non ne limita l'uso commerciale, senza distinzione di piano
(https://higgsfield.ai/creator-hub/help-center/account/who-owns-my-generations-and-can-i-use-them-commercially);
le Condizioni d'uso complete non sono state lette per intero: da rileggere prima della pubblicazione (M12).
Da controllare in M12 anche le somiglianze: coppa di `dedication.jpg` e trofeo di `echo.jpg`.

## Musica e ambiente della prova Godot

`packages/proto-godot/assets/music/*.wav` (quattro brani: `title`, `city`, `match`, `story`, più il
brusio `crowd`) sono composti per questo progetto e sintetizzati dal codice con
`packages/proto-godot/tools/make-music.ts` (onde quadre e triangolari, batteria di rumore): nessuna
fonte esterna, nessun campione, nessuna licenza di terzi. Gli effetti sonori restano generati
all'avvio da `packages/proto-godot/sfx.gd`.
