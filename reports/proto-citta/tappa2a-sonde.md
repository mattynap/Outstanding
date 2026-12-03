# Tappa 2a: sonde sui tre copioni

Data: 2026-12-04. Codice al commit `bc94edc`. Sonde in `packages/proto-citta/test/assist-probes.test.ts`
(`npx vitest run test/assist-probes.test.ts --disable-console-intercept`).

Le sonde descrivono, non tarano: nessun valore di `params.ts` è cambiato. Sono corse deterministiche
con copioni rigidi, non partite giocate: dicono cosa permette la simulazione, non quanto è divertente.

## Valori in gioco

- `PARAMS.mate`: `passing` 40, `shootRange` 15, `aimMargin` 0,5, `shotPower` 0,7, `windupTicks` 18.
- `pass.mateHoldTicks` 30. Abilità del giocatore: 40 in tutto.
- Costanti dei copioni (non del gioco): tiro da 12 m dal centro della porta, potenza 0,8, mira a 0,6 m
  dentro il palo lontano dal portiere.

## Copioni

- **Solitaria:** corsa dritta verso il centro della porta, tiro appena entro 12 m.
- **Uno-due:** passaggio al tick 0, richiamo al primo tick dopo l'evento `pass`, corsa in avanti,
  tiro alla ricezione.
- **Assist:** passaggio al tick 0, poi fermo, nessun richiamo.

## Tabella

| Scenario / copione              | Esito       | Causa              | Segna     | Assist | Tick | Compagno    | Dif. su palla mia | Dif. su palla compagno | Ricezione→tiro | Dif.–compagno min (m) |
| ------------------------------- | ----------- | ------------------ | --------- | ------ | ---- | ----------- | ----------------- | ---------------------- | -------------- | --------------------- |
| 1 contropiede / solitaria       | lost        | loose_ball_lost    |           |        | 275  |             | 13                | 0                      |                |                       |
| 1 contropiede / uno-due         | lost        | loose_ball_lost    |           |        | 215  | restituisce | 0                 | 0                      |                | 2,26                  |
| 1 contropiede / assist          | goal        | goal               | compagno  | sì     | 155  | tira        | 0                 | 0                      | 48             | 1,89                  |
| 2 fascia / solitaria            | goal        | goal               | giocatore |        | 137  |             | 13                | 0                      |                |                       |
| 2 fascia / uno-due              | intercepted | pass_lane_blocked  |           |        | 24   |             | 0                 | 0                      |                |                       |
| 2 fascia / assist               | intercepted | pass_lane_blocked  |           |        | 24   |             | 0                 | 0                      |                |                       |
| 3 tra le linee / solitaria      | lost        | tackled_ball_far   |           |        | 92   |             | 13                | 0                      |                |                       |
| 3 tra le linee / uno-due        | lost        | loose_ball_lost    |           |        | 235  | restituisce | 0                 | 0                      |                | 2,55                  |
| 3 tra le linee / assist         | lost        | shot_blocked       |           |        | 91   | tira        | 0                 | 0                      | 48             | 2,50                  |
| 4 tiro da fuori / solitaria     | goal        | goal               | giocatore |        | 141  |             | 13                | 0                      |                |                       |
| 4 tiro da fuori / uno-due       | intercepted | return_intercepted |           |        | 116  | restituisce | 0                 | 0                      |                | 4,91                  |
| 4 tiro da fuori / assist        | goal        | goal               | compagno  | sì     | 161  | tira        | 0                 | 0                      | 48             | 3,68                  |
| 5 occasione in area / solitaria | lost        | shot_blocked       |           |        | 19   |             | 0                 | 0                      |                |                       |
| 5 occasione in area / uno-due   | lost        | carried_out        |           |        | 106  | restituisce | 0                 | 0                      |                | 2,65                  |
| 5 occasione in area / assist    | timeout     | time_up            |           |        | 900  | restituisce | 275               | 0                      |                | 2,41                  |

Colonne: «Dif. su palla» conta i tick con un difensore in piedi entro `defender.tackleRange` (0,9 m)
dalla palla posseduta. «Ricezione→tiro» è la finestra per richiamare. «Dif.–compagno min» è la
distanza minima del difensore dal compagno mentre ha la palla e non ha ancora tirato.

## Cosa si legge (senza correggere)

1. **L'assist segna stando fermi in 2 scenari su 5** (contropiede e tiro da fuori): passaggio al
   tick 0 e nient'altro. In entrambi il difensore resta ad almeno 1,89 m dal compagno.
2. **La finestra per richiamare è 48 tick (0,8 s)** in tutti i casi in cui il compagno tira, come
   atteso (30 di controllo più 18 di preparazione).
3. **In queste corse il difensore non arriva mai sulla palla del compagno**: zero tick entro il raggio
   di contrasto in tutte e quindici. La regola esiste (`mate_tackled`), ma questi copioni non la
   fanno scattare.
4. **Fascia: il passaggio immediato fallisce.** Al tick 0 il difensore a (-11, 20) è sulla linea fra
   (-15, 16) e (-2, 24): uno-due e assist finiscono in `pass_lane_blocked` al tick 24. Non è
   impossibile in assoluto: nella review indipendente, restando fermi e passando al tick 180, il
   compagno ha segnato su assist. I copioni con passaggio al tick 0 qui non descrivono lo scenario.
5. **Occasione in area: il compagno non tira.** A 8,1 m dalla porta non ha lo specchio libero e
   restituisce la palla. Fermo con la palla, il giocatore subisce un contrasto ogni 70 tick e la
   riprende ogni volta, fino al tempo scaduto (900 tick). È la domanda già aperta dalla tappa 1:
   il contrasto si può ignorare.
6. **Tra le linee: il compagno tira e il difensore respinge** (`shot_blocked`). Lo specchio era libero
   quando ha deciso, non più quando la palla è partita.
7. **L'uno-due rigido non segna in nessuno scenario.** Tre volte la palla torna e l'azione si perde
   dopo (palla libera persa, uscita dal fondo), una volta il ritorno è intercettato, una volta la
   linea è chiusa in partenza. Il copione corre dritto e tira alla ricezione senza guardare il
   difensore: il dato dice che l'uno-due non è automatico, non che sia impossibile.
8. **La solitaria segna in 2 scenari su 5** (fascia e tiro da fuori) con lo stesso copione cieco.

## Limiti

- Un copione per stile: nessuna variazione di tempi, direzione o potenza. Un giocatore vero si sposta.
- «Occasione in area / uno-due» esce dal fondo perché il copione corre dritto da x = 4, fuori dallo
  specchio: è un limite del copione.
- Nessun giudizio sul bilanciamento fra i tre stili: serve la prova sull'iPhone.
