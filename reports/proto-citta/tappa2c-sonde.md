# Tappa 2c: sonde sul secondo difensore

Data: 2026-12-06. Sonde in `packages/proto-citta/test/second-defender-probes.test.ts`
(`npx vitest run test/second-defender-probes.test.ts --disable-console-intercept`).

La spec (§6) chiede di fissare con le sonde dove parte il secondo difensore. Qui ci sono due regole
candidate messe accanto alla prima sfida. Sono corse deterministiche con i tre copioni rigidi della
tappa 2a (solitaria, uno-due, assist; abilità 40): dicono cosa permette la simulazione, non quanto è
difficile o divertente giocando. Nessun valore esistente di `params.ts` è cambiato.

## Le due regole

- **A, marca il compagno:** 2 m dal compagno verso il centro della porta.
- **B, copre la porta:** a metà fra il primo difensore e il centro della porta.

Coordinate arrotondate a 0,5 m. Il secondo difensore si comporta come il primo: stessa velocità,
stesso contrasto, stessa pressione sulla palla.

| Scenario | A marca | B copre |
| --- | --- | --- |
| 1 Contropiede | (5, 20) | (0, 23) |
| 2 Fascia | (-1,5, 26) | (-5,5, 25) |
| 3 Tra le linee | (-6, 19) | (0, 23,5) |
| 4 Tiro da fuori | (-7,5, 21,5) | (1, 24,5) |
| 5 Occasione in area | (-3, 24,5) | (1, 27,5) |

## Gol su 15 corse

| Prima sfida | A marca | B copre |
| --- | --- | --- |
| 4 | 1 | 0 |

## Esiti (causa, tick di fine)

| Scenario / copione | Prima sfida | A marca | B copre |
| --- | --- | --- | --- |
| 1 contropiede / solitaria | loose_ball_lost, 275 | tackled_ball_far, 110 | tackled_ball_far, 110 |
| 1 contropiede / uno-due | loose_ball_lost, 215 | mate_tackled, 99 | loose_ball_lost, 215 |
| 1 contropiede / assist | **gol del compagno**, 155 | mate_tackled, 100 | tackled_ball_far, 306 |
| 2 fascia / solitaria | **gol mio**, 137 | shot_blocked, 109 | tackled_ball_far, 76 |
| 2 fascia / uno-due | pass_lane_blocked, 24 | pass_lane_blocked, 24 | pass_lane_blocked, 24 |
| 2 fascia / assist | pass_lane_blocked, 24 | pass_lane_blocked, 24 | pass_lane_blocked, 24 |
| 3 tra le linee / solitaria | tackled_ball_far, 92 | tackled_ball_far, 73 | tackled_ball_far, 73 |
| 3 tra le linee / uno-due | loose_ball_lost, 235 | mate_tackled, 83 | loose_ball_lost, 217 |
| 3 tra le linee / assist | shot_blocked, 91 | tackled_ball_far, 200 | shot_blocked, 91 |
| 4 tiro da fuori / solitaria | **gol mio**, 141 | **gol mio**, 141 | tackled_ball_far, 100 |
| 4 tiro da fuori / uno-due | return_intercepted, 116 | return_intercepted, 116 | mate_tackled, 182 |
| 4 tiro da fuori / assist | **gol del compagno**, 161 | tackled_ball_far, 333 | shot_blocked, 128 |
| 5 occasione in area / solitaria | shot_blocked, 19 | shot_blocked, 19 | shot_blocked, 19 |
| 5 occasione in area / uno-due | carried_out, 106 | return_intercepted, 72 | carried_out, 106 |
| 5 occasione in area / assist | time_up, 900 | tackled_ball_far, 189 | tackled_ball_far, 189 |

## Cosa si legge

- **A cambia il passaggio.** Il compagno con la palla ora rischia: tre `mate_tackled` (difensore a
  0,58–0,6 m da lui), dove nella prima sfida il minimo era 1,89 m e nessuno lo toccava. Era il
  limite annotato in tappa 2a («il compagno con la palla non rischia»). I due gol del compagno
  spariscono. La corsa solitaria cambia meno: resta il gol in «Tiro da fuori».
- **B cambia la corsa.** Il secondo difensore arriva sul portatore: quattro corse solitarie su
  cinque finiscono in contrasto, nessun gol in 15 corse. Il passaggio cambia poco (un solo
  `mate_tackled`, in «Tiro da fuori»).
- **Fascia:** il passaggio al tick 0 è chiuso in tutte e tre le varianti. Il secondo difensore lì si
  sente solo sulla corsa.
- **Occasione in area / solitaria:** uguale ovunque, il tiro è murato dal primo difensore al tick 19.

## Scelta provvisoria

Nel codice c'è **A** (`SECOND_DEFENDERS` in `params.ts`). Motivo: la domanda della tappa è «la
seconda è più difficile in modo riconoscibile?», e con A il difensore in più si vede accanto al
compagno e lascia almeno una strada aperta nelle sonde; con B i copioni non segnano mai. È una mia
scelta, non una decisione: passare a B vuol dire cambiare cinque coordinate.

## Limiti

- Tre copioni rigidi non sono un giocatore: non dribblano, non aspettano, non cambiano idea. Zero gol
  con B non vuol dire che B sia impossibile.
- Le due regole sono le sole provate. Non sono state ritoccate posizioni singole per far tornare un
  numero.
- Nessuna prova sul telefono.
