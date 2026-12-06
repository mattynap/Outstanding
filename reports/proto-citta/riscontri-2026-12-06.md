# Riscontri prova su iPhone, 2026-12-06

Tester: Ciro. Dispositivo: iPhone, Safari, rete locale (`vite preview --host`, build del commit `f124345`).
Solo riscontri riportati: nessuna taratura finché non sono precisati.

## Prima impressione (parole del tester)

> "mi sembra tutto molto statico e ridondante, il compagno di squadra non aiuta tanto e dobbiamo
> rivederlo e invece va gestito pure meglio la carriera e la città, molto blanda e esteticamente brutta"

## Punti

| # | Area | Riscontro | Da precisare |
|---|---|---|---|
| 1 | Generale | Tutto statico e ridondante | Cosa si ripete: le partite, le schede, i testi, il giro in città? |
| 2 | Compagno di squadra | Non aiuta abbastanza, da rivedere | Cosa fa di sbagliato: non si smarca, non tira, perde palla, sta fermo? |
| 3 | Carriera | Va gestita meglio | Cosa manca: scelte, senso di avanzamento, posta in gioco fra le partite? |
| 4 | Città | Blanda ed esteticamente brutta | Brutta nel disegno (colori, edifici, personaggio) o vuota (niente da fare)? |

## Risposte del tester

> "non c'è una storia dietro, delle scene che avevo inserito come cult del calcio italiano non
> esistono più, non si sente un progresso dopo le varie partite"

| # | Riscontro precisato | Nota di verifica |
|---|---|---|
| 5 | Manca una storia che leghi le partite | Il prototipo ha solo la scala di tappe, nessun evento narrativo |
| 6 | Le scene cult del calcio italiano sono sparite | Le tre scene di prova (campanella, pendolino, conferenza) stanno in `packages/app`; `packages/proto-citta` è un pacchetto separato e non le ha mai avute. Il catalogo dei 47 momenti è in `reports/Cultura pop calcio italiano.md` |
| 7 | Dopo le partite non si sente un progresso | Coerente con il limite già noto: abilità e oggetti pesano solo dalla massima serie |

Ancora senza risposta: cosa sbaglia il compagno in campo (punto 2), città brutta nel disegno o vuota
(punto 4), fin dove è arrivata la prova.
