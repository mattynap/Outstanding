# Handoff

## Stato
Prototipo città: prima versione completa sul ramo locale `proto-citta` (nessun push), blocchi B1–B7,
commit da `1f26af2` a `f124345`. Si inizia una carriera, si esplora, si gioca, ci si allena, si compra,
si salva, si riprende, si arriva al finale; dalla seconda apertura funziona senza rete.
- Verde: `proto-citta` 472/472, tsc, eslint, build. Scala completa ripercorsa via script a 390x844.
- Nessuna persona l'ha giocata; prova sull'iPhone non fatta. Limiti e decisioni: `reports/proto-citta/avanzamento.md`.

## Prossimo passo
Obiettivo dell'utente: iniziare i test seri con utenti veri.
1. Decidere come i tester ricevono il gioco (vedi prima domanda aperta). Per il solo iPhone di Ciro basta
   `npx vite preview --host` in `packages/proto-citta` sulla stessa rete (il service worker vuole HTTPS
   o localhost: in rete locale l'offline non si attiva).
2. Scrivere il protocollo di prova: chi, quanti, durata, compiti (prima partita, primo acquisto, primo
   allenamento, ricarica), cosa osservare, modulo di riscontro. Base: `founder/launch.md`, Prova 1.
3. Misurare ciò che le sonde non dicono: gol reali per tappa, tappe ripetute, punto di abbandono, tempo
   per tappa. Valutare un registro locale esportabile (nessun server).
4. Riscontri solo riportati in `reports/proto-citta/`. Tarature dopo, un valore per volta, con numeri.

## Blocchi e domande aperte
- Dove pubblicare la build per i tester? Serve un indirizzo HTTPS: deploy Vercel (da autorizzare, finora
  vietato ogni deploy pubblico) oppure prova solo in presenza sul telefono di Ciro.
- La carriera si chiude in 22 partite senza allenarsi né comprare; abilità e oggetti pesano solo dalla
  massima serie. Da ritarare dopo i primi dati veri.
- Premi sotto la soglia del più ricco (serve rigiocare la finale): tenerlo? Offline provato solo su Chromium.
- Aperti da prima: `mate.shootRange` 15 o 12 m; contrasto ignorabile in area; 7 test rossi da `progression.json`.
- Non committare i file estranei (iOS, `progression.json`, ricerche, `founder-*`); `CHANGELOG.md`: solo il proprio hunk.

## File toccati
- `packages/proto-citta/src/` (`sim/career/`, `city/`, `ui/`, `game/`, `platform/`, `scenes/`, `view/`, `text/it.ts`),
  `test/`, `vite.config.ts`, `public/`, `index.html`
- `docs/superpowers/plans/2026-12-06-*.md`, `reports/proto-citta/` (avanzamento, b2–b7), `CHANGELOG.md`,
  `ASSETS.md`, `.claude/memory/proto-citta-carriera.md`

## Skill consigliate
- `game-playtest`, `founder-launch` (Prova 1), `brainstorming` per il protocollo, `game-feel` dopo i riscontri.

## Firma
Claude Code, Fable 5.2, 2026-12-06 16:17. Deleghe Codex oggi: 12 (7 giorni: 59; standard 53, leggero 5, forte 1).
