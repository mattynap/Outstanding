# Outstanding: avanzamento verso la prima versione completa

Piano: `docs/superpowers/plans/2026-12-06-outstanding-piano-generale.md`. Ramo locale `proto-citta`,
nessun push. Nessuna prova sull'iPhone: tutto ciò che segue è test automatico o prova con script.

## B1 Nucleo della carriera (2026-12-06)

Fatto, solo logica pura in `packages/proto-citta/src/sim/career/`:

- 19 tappe in cinque livelli più la partitella, premi, fama, trofei.
- Abilità con tetto per livello e casa; esercizio da 3 riuscite su 6.
- 19 oggetti: scarpe, maglie, case, auto; acquisto ed equipaggiamento.
- Due classifiche e traguardo; salvataggio in JSON con versione e riparazione dei campi.
- `matchParams`: ogni tappa diventa una sfida a cinque azioni con la sua difficoltà.

Verificato con test automatici (38 nuovi, 412 in tutto): un giocatore finto arriva al traguardo
vincendo sempre, senza comprare, e perdendo due volte a ogni tappa; bloccato su una tappa continua
a guadagnare, allenarsi e comprare.

Scelte mie:

- Secondo difensore: regola A (marca il compagno). La regola B (copre la porta) diventa il terzo
  difensore dei livelli alti.
- Le maglie pagano una quota in più sui premi, non danno fama: così la fama dipende solo dalla scala.
- Il patrimonio conta anche ciò che si possiede.

Non verificato: se le difficoltà dei livelli sono giocabili. I valori sono prime proposte; le sonde
sono nel blocco B5.
