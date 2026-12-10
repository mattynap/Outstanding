# Prova Godot: piano dei miglioramenti (2026-12-10)

Richiesta di Ciro: migliorare grafica e meccaniche della prova, in autonomia. Le scelte di design
qui sotto le ha prese la sessione: sono ipotesi da confermare giocando, non decisioni approvate.

| # | Blocco | Cosa cambia | Scelta presa |
|---|---|---|---|
| 1 | Punteggio vero | La partita ha un risultato contro il rivale | Palla persa = contropiede e gol loro. Parata, palo e fuori non costano. Vince chi segna di più |
| 2 | Progresso visibile | Le abilità crescono e si vedono | +1 a fine partita per ciò che hai fatto (gol, assist, dribbling, nessuna palla persa); barre nel riepilogo e a casa |
| 3 | Soldi che servono | Centro sportivo e negozio aprono | Allenamento a pagamento (+2 a un'abilità), due oggetti al negozio con bonus fisso |
| 4 | Campo e telecamera | Contorno del campo, pubblico, inquadratura più vicina | Recinzione, panchine, spettatori che crescono con la fama; telecamera che segue in profondità |
| 5 | Interfaccia | Font pixel e cornici | Un font OFL incluso nell'app, registrato in `ASSETS.md` |
| 6 | Suono | Il gioco non è più muto | Suoni generati dal codice: calcio, palo, fischio, boato, tocco dei pulsanti |
| 7 | Città viva | Si parla con i passanti | Pulsante «Parla» vicino a un passante, una battuta a testa |

Fuori da questo piano, perché cambiano la simulazione e vanno prima discussi: compagno che si
smarca, dribbling legato alla direzione, città a mattonelle.

Ogni blocco: prova a schermo sul Mac con tocchi simulati, commit, poi installazione sull'iPhone.
