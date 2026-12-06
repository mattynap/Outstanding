import type { PlaceId } from '../city/map';
import type { ItemKind, SkillId, TierDef } from '../sim/career/content';
import type { ObstacleFamily } from '../sim/challenge';
import type { CauseCode, DribbleResult, Outcome, ScenarioId } from '../sim/types';

export const CAUSE_TEXT: Record<CauseCode, string> = {
  goal: 'Gol! Tiro pulito.',
  goal_post: 'Gol! Palo e dentro.',
  goal_parried: 'Gol! Il portiere la tocca, ma non basta.',
  goal_carried: "Gol! L'hai portata in porta.",
  shot_wide_left: 'Fuori a sinistra: hai calciato troppo a sinistra.',
  shot_wide_right: 'Fuori a destra: hai calciato troppo a destra.',
  shot_post: 'Palo e fuori: un pelo troppo largo.',
  carried_saved: 'Bloccata: hai portato la palla a portata del portiere.',
  shot_saved: 'Parata: il portiere arrivava su quel tiro.',
  rebound_saved: 'Sulla palla libera è arrivato prima il portiere.',
  parried_out: 'Respinta del portiere: palla fuori.',
  shot_too_weak: 'Tiro troppo debole: lo swipe era lento.',
  shot_blocked: "Respinto: c'era un difensore sulla traiettoria.",
  shot_backward: 'Fuori: hai calciato lontano dalla porta.',
  tackled_ball_far: 'Palla persa: la tenevi troppo lontana dal piede.',
  tackled_closed_down: 'Palla persa: il difensore ti ha chiuso. Prova il dribbling.',
  tackled_out: 'Contrasto: la palla è finita fuori.',
  goal_tackled: 'Gol! Il contrasto la manda in porta.',
  dribble_early: 'Dribbling in anticipo: il difensore non era ancora vicino.',
  dribble_late: 'Dribbling in ritardo: era già addosso.',
  pass_lane_blocked: 'Intercettato: il difensore era già sulla linea del passaggio.',
  pass_slow:
    'Intercettato: al tocco la linea era libera, il difensore è arrivato prima della palla.',
  pass_out: 'Palla fuori: il passaggio non è arrivato al compagno.',
  return_missed: "Palla fuori: il compagno te l'ha ridata sulla corsa, ma non ci sei arrivato.",
  return_intercepted: 'Intercettato: il difensore è arrivato sul ritorno del compagno.',
  loose_ball_lost: 'Palla persa: sulla palla libera è arrivato prima il difensore.',
  carried_out: "Palla fuori: l'hai portata oltre la linea.",
  mate_tackled: 'Palla persa: il difensore ha contrastato il compagno.',
  time_up: 'Tempo scaduto.',
};

/** Fine di un tiro del compagno. Sui gol è il dettaglio dopo il titolo. */
export const MATE_SHOT_TEXT: Partial<Record<CauseCode, string>> = {
  goal: 'Tiro pulito.',
  goal_post: 'Palo e dentro.',
  goal_parried: 'Il portiere la tocca, ma non basta.',
  shot_wide_left: 'Fuori a sinistra: il tiro del compagno è uscito.',
  shot_wide_right: 'Fuori a destra: il tiro del compagno è uscito.',
  shot_post: 'Palo e fuori: il tiro del compagno era un pelo largo.',
  shot_saved: 'Parata: il portiere arrivava sul tiro del compagno.',
  rebound_saved: 'Tiro del compagno respinto: sulla palla libera è arrivato prima il portiere.',
  parried_out: 'Il portiere respinge il tiro del compagno: palla fuori.',
  shot_too_weak: 'Tiro del compagno troppo debole.',
  shot_blocked: "Respinto: c'era un difensore sul tiro del compagno.",
  shot_backward: 'Fuori: il compagno ha calciato lontano dalla porta.',
};

export const MATE_GOAL_TEXT = {
  assist: 'Gol del compagno su tuo assist!',
  plain: 'Gol del compagno.',
};

/** Riga di esito: per i tiri e i gol del compagno usa un testo suo, mai «hai calciato». */
export function outcomeText(o: Outcome): string {
  const mateShot = o.shotBy === 'mate' ? MATE_SHOT_TEXT[o.cause] : undefined;
  if (o.kind === 'goal' && o.scorer === 'mate') {
    const title = o.assist ? MATE_GOAL_TEXT.assist : MATE_GOAL_TEXT.plain;
    return mateShot ? `${title} ${mateShot}` : title;
  }
  return mateShot ?? CAUSE_TEXT[o.cause];
}

export const DRIBBLE_TEXT: Record<DribbleResult, string> = {
  beaten: 'Saltato!',
  early: 'Troppo presto',
  late: 'Troppo tardi',
};

export const UI_TEXT = {
  skills: 'Abilità',
  dribble: 'Dribbling',
};

export const SCENARIO_TITLE: Record<ScenarioId, string> = {
  counter: 'Contropiede',
  wing: 'Fascia',
  between: 'Tra le linee',
  longshot: 'Tiro da fuori',
  box: 'Occasione in area',
};

export const OBSTACLE_TEXT: Record<ObstacleFamily, string> = {
  shot: 'Tiro',
  dribble: 'Dribbling',
  pass: 'Passaggio',
  possession: 'Possesso',
  loose: 'Palla libera',
  time: 'Tempo scaduto',
};

export const CHALLENGE_TEXT = {
  introTitle: 'La sfida del rivale',
  introTarget: (target: number, total: number) => `Sfida: almeno ${target} su ${total}`,
  introBody: 'Cinque azioni, sempre le stesse. Gol tuo o del compagno: un punto.',
  start: 'Gioca',
  status: (n: number, total: number, title: string, pts: number) =>
    `${n}/${total} · ${title} · Punti ${pts}`,
  score: (pts: number, target: number) => `Punti ${pts} · bersaglio ${target}`,
  next: (title: string) => `Prossima: ${title}`,
  last: 'Ultima azione giocata.',
  skip: 'Tocca per continuare',
  won: 'Sfida vinta',
  lost: 'Sfida persa',
  total: (pts: number, total: number) => `${pts} su ${total}`,
  goals: (own: number, mate: number, assists: number) =>
    `Gol tuoi ${own} · gol del compagno ${mate} (assist ${assists})`,
  obstacle: (names: string) => `Ostacolo più frequente: ${names}`,
  noObstacle: 'Nessun ostacolo',
  retry: 'Riprova sfida',
  forward: 'Avanti',
  secondTitle: 'La seconda sfida',
  secondBody: 'Le stesse cinque azioni, con un difensore in più.',
  secondMark: '2ª · ',
  observer: 'L’osservatore',
  observerLine: '«Fammi vedere contro uno vero.»',
  rival: 'Il rivale',
  rivalLine: '«Rivincita, ma porto un amico.»',
  accept: 'Seconda sfida',
  finalTitle: 'Le due sfide',
  finalLine: (name: string, pts: number, total: number, won: boolean) =>
    `${name}: ${pts} su ${total} · ${won ? 'vinta' : 'persa'}`,
  firstName: 'Prima',
  secondName: 'Seconda',
  finalHeader: '1ª 2ª',
  finalObstacle: (name: string, obstacles: string) => `Ostacolo ${name}: ${obstacles}`,
  retrySecond: 'Riprova seconda sfida',
  restart: 'Ricomincia',
  point: '●',
  noPoint: '○',
};

/** Soldi con il punto delle migliaia. */
export function moneyText(n: number): string {
  const s = String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '-' : ''}€ ${s}`;
}

export const PLACE_TEXT: Record<PlaceId, string> = {
  home: 'Casa',
  pitch: 'Campetto',
  gym: 'Centro sportivo',
  shop: 'Negozio',
  agent: 'Procuratore',
  estate: 'Immobiliare',
  dealer: 'Concessionaria',
  stadium: 'Stadio',
};

export const TIER_TEXT: Record<TierDef['id'], string> = {
  street: 'Quartiere',
  youth: 'Giovanili',
  province: 'Provincia',
  top: 'Massima serie',
  world: 'Mondo',
};

export const SKILL_TEXT: Record<SkillId, string> = {
  shooting: 'Tiro',
  dribbling: 'Dribbling',
  passing: 'Passaggio',
  control: 'Controllo',
};

/** Nome della tappa e una riga di chi te la propone. */
export const STAGE_TEXT: Record<string, { name: string; line: string }> = {
  pickup: { name: 'Partitella', line: 'Chi c’è, gioca. Pochi spiccioli, zero pensieri.' },
  rival: { name: 'La sfida del rivale', line: '«Tre gol su cinque e il campetto è tuo.»' },
  scout: { name: 'L’osservatore', line: '«Fammi vedere contro due veri.»' },
  street_cup: { name: 'Torneo del campetto', line: 'Tutto il quartiere a bordo campo.' },
  youth_trial: { name: 'Provino per le giovanili', line: '«Hai cinque palloni. Usali bene.»' },
  youth_1: { name: 'Giovanili: esordio', line: 'Maglia larga, numero alto, prima da titolare.' },
  youth_2: { name: 'Giovanili: derby', line: 'Quelli dell’altra sponda non regalano niente.' },
  youth_cup: { name: 'Torneo primavera', line: 'In tribuna c’è gente con il taccuino.' },
  pro_trial: { name: 'Provino in provincia', line: '«Qui si gioca per lo stipendio.»' },
  pro_1: { name: 'Provincia: prima giornata', line: 'Campo pesante, difensori di più.' },
  pro_2: { name: 'Provincia: trasferta', line: 'Tre ore di pullman e uno stadio contro.' },
  pro_3: { name: 'Provincia: scontro diretto', line: 'Chi vince sale, chi perde resta qui.' },
  province_cup: { name: 'Coppa di provincia', line: 'Una finale secca sotto i riflettori.' },
  top_1: { name: 'Massima serie: esordio', line: 'Adesso ti guardano tutti.' },
  top_2: { name: 'Massima serie: big match', line: 'Contro i campioni in carica.' },
  top_3: { name: 'Massima serie: volata', line: 'Ultime giornate, un punto di distacco.' },
  title: { name: 'Sfida scudetto', line: 'Novanta minuti per cucirselo sul petto.' },
  continental: { name: 'Coppa dei Continenti', line: 'Le migliori squadre, una sera sola.' },
  world_cup: { name: 'Mondiale', line: 'Con la maglia della nazionale.' },
  final: { name: 'Finale mondiale', line: 'Chi segna qui vince il Pallone di Platino.' },
};

export const TROPHY_TEXT: Record<string, string> = {
  street_cup: 'Coppa del campetto',
  youth_cup: 'Trofeo primavera',
  province_cup: 'Coppa di provincia',
  title: 'Scudetto',
  continental: 'Coppa dei Continenti',
  world_cup: 'Coppa del Mondo',
  platinum_ball: 'Pallone di Platino',
};

/** Chi sta in classifica: nomi storpiati o inventati. */
export const RIVAL_TEXT: Record<string, string> = {
  me: 'Tu',
  rich_1: 'Cristian Ronaldino',
  rich_2: 'Leo Messio',
  rich_3: 'Neimar Giunior',
  rich_4: 'Kilian Embappe',
  rich_5: 'Gigi Lo Russo',
  rich_6: 'Totò del bar',
  strong_1: 'Erlin Holland',
  strong_2: 'Lamin Yamalo',
  strong_3: 'Giud Bellingam',
  strong_4: 'Viktor Osimeno',
  strong_5: 'Nico Barellino',
  strong_6: 'Il rivale del campetto',
};

export const ITEM_TEXT: Record<string, string> = {
  boots_shot_1: 'Scarpe Bomber',
  boots_drib_1: 'Scarpe Finta',
  boots_pass_2: 'Scarpe Regista',
  boots_ctrl_2: 'Scarpe Velluto',
  boots_shot_3: 'Scarpe Cannone',
  boots_drib_3: 'Scarpe Tunnel',
  boots_ctrl_4: 'Scarpe Calamita',
  boots_shot_5: 'Scarpe Platino',
  shirt_1: 'Maglia Bar Sport',
  shirt_2: 'Maglia Pasta Gino',
  shirt_3: 'Maglia Volt Energia',
  shirt_4: 'Maglia Aerolinee Sud',
  home_room: 'Stanza in affitto',
  home_flat: 'Bilocale',
  home_loft: 'Attico',
  home_villa: 'Villa sul mare',
  car_scooter: 'Motorino',
  car_city: 'Utilitaria',
  car_sport: 'Sportiva',
};

export const TITLE_TEXT = {
  name: 'Outstanding',
  line: 'Dal campetto in cima al mondo.',
  begin: 'Inizia la carriera',
  resume: 'Continua',
  fresh: 'Nuova carriera',
  confirm: 'La carriera salvata verrà cancellata. Non si può tornare indietro.',
  erase: 'Cancella e ricomincia',
  cancel: 'Annulla',
  saved: 'Carriera salvata',
  trophies: 'Trofei',
  autosave: 'Il gioco salva da solo su questo dispositivo.',
  noSave: 'Questo dispositivo non lascia salvare: la carriera dura finché tieni aperto il gioco.',
};

export const CITY_TEXT = {
  menu: 'Menu principale',
  saveTitle: 'Salvataggio',
  saveOk: 'Salvato su questo dispositivo.',
  saveFailed: 'Ultimo salvataggio non riuscito.',
  worthNow: 'Soldi',
  enter: (place: string) => `Entra: ${place}`,
  closed: (place: string, tier: string) => `${place}: apre in ${tier}`,
  closedSign: 'Chiuso',
  goal: (place: string, what: string) => `Meta: ${place} · ${what}`,
  goalRich: (place: string, missing: string) => `Meta: ${place} · ${missing} al più ricco`,
  goalDone: 'Sei il più forte e il più ricco del mondo',
  fame: (n: number) => `Fama ${n}`,
  fameLabel: 'Fama',
  map: 'Mappa',
  mapTitle: 'Luoghi scoperti',
  mapEmpty: 'Avvicinati alle porte per scoprire i luoghi.',
  go: 'Vai',
  here: 'Sei qui',
  close: 'Esci',
  next: 'Prossima tappa',
  pickup: 'Sempre aperta',
  replays: 'Già vinte',
  noStage: 'Qui non c’è niente da giocare, per ora.',
  elsewhere: (place: string) => `La prossima tappa si gioca: ${place}.`,
  stageDetail: (target: number, total: number, defenders: number, prize: string) =>
    `${target} gol su ${total} · ${defenders === 1 ? '1 difensore' : `${defenders} difensori`} · ${prize}`,
  play: 'Gioca',
  skills: 'Abilità',
  skillValue: (trained: number, bonus: number, cap: number) =>
    `${trained}${bonus ? ` +${bonus}` : ''} / ${cap}`,
  capNote: (cap: number) => `Tetto di allenamento: ${cap}. Sale con la carriera e con la casa.`,
  gymNote: 'Tre riusciti su sei e l’abilità sale, fino al tetto.',
  drills: 'Esercizi',
  train: 'Allenati',
  record: 'Carriera',
  level: 'Livello',
  matches: 'Partite',
  wins: 'Vittorie',
  goals: 'Gol',
  assists: 'Assist',
  worth: 'Patrimonio',
  trophyCount: (won: number, of: number) => `Bacheca ${won}/${of}`,
  trophyWon: 'Vinto',
  trophyMissing: 'Da vincere',
  wardrobe: 'Le tue cose',
  nothing: 'Niente',
  use: 'Usa',
  inUse: 'In uso',
  buy: 'Compra',
  owned: 'Tuo',
  tooDear: 'Non bastano i soldi',
  kind: { boots: 'Scarpe', shirt: 'Maglie', home: 'Case', car: 'Auto' } as Record<ItemKind, string>,
  itemEffect: {
    boots: (skill: string, bonus: number) => `${skill} +${bonus} in campo`,
    shirt: (pct: number) => `Sponsor: +${pct}% sui premi vinti`,
    home: (cap: number) => (cap ? `Tetto di allenamento +${cap}` : 'Un letto e poco altro'),
    car: (pct: number) => `In città vai il ${pct}% più veloce`,
  },
  ending: {
    title: 'In cima al mondo',
    line: (start: string) =>
      `Sei partito dal campetto con ${start} in tasca. Adesso in cima alle due classifiche ci sei tu: il più forte e il più ricco.`,
    numbers: 'La tua carriera',
    drills: 'Allenamenti',
    trophies: 'Trofei',
    after: 'La città resta aperta: puoi giocare, allenarti e comprare quello che manca.',
    go: 'Continua a giocare',
  },
  agentLine: {
    stage: (name: string, place: string) => `«La prossima è ${name}. Ti aspettano: ${place}.»`,
    rich: (place: string, missing: string) =>
      `«Hai vinto tutto. Al più ricco ti mancano ${missing}. Si guadagna qui: ${place}.»`,
    done: '«Più forte e più ricco. Non ho altro da insegnarti.»',
  },
  strongest: 'I più forti',
  richest: 'I più ricchi',
};

/** Allenamento: un esercizio per abilità, sei tentativi. */
export const DRILL_TEXT = {
  title: (skill: string) => `Esercizio: ${skill}`,
  tip: {
    shooting: 'Tu e il portiere. Da fermo para: avvicinati e mira il palo lontano.',
    dribbling: 'Salta il difensore: dribbling quando è a due passi, non addosso.',
    passing: 'La linea è chiusa. Muoviti finché si apre, poi tocca il compagno.',
    control: 'Tocca le tre porte in ordine, palla al piede, prima che scada il tempo.',
  } as Record<SkillId, string>,
  what: {
    shooting: 'Gol al portiere',
    dribbling: 'Salta il difensore',
    passing: 'Apri la linea e passa',
    control: 'Percorso a tempo',
  } as Record<SkillId, string>,
  target: (needed: number, tries: number) => `Ne servono ${needed} su ${tries}.`,
  level: (skill: number, cap: number) => `Ora ${skill} · tetto ${cap}`,
  start: 'Inizia',
  again: 'Ripeti',
  status: (skill: string, n: number, tries: number, hits: number) =>
    `${skill} · ${n}/${tries} · Riusciti ${hits}`,
  course: (gate: number, gates: number, seconds: number) =>
    `Porte ${gate}/${gates} · ${seconds.toFixed(1).replace('.', ',')} s`,
  hit: 'Riuscito',
  miss: 'Mancato',
  score: (hits: number, needed: number) => `Riusciti ${hits} · ne servono ${needed}`,
  left: (n: number) => (n === 1 ? 'Ancora un tentativo.' : `Ancora ${n} tentativi.`),
  last: 'Ultimo tentativo fatto.',
  passed: 'Esercizio riuscito',
  failed: 'Esercizio non riuscito',
  total: (hits: number, tries: number) => `Riusciti ${hits} su ${tries}`,
  grown: (skill: string, before: number, after: number, cap: number) =>
    `${skill} ${before} → ${after} · tetto ${cap}`,
  notEnough: (needed: number) => `Sotto ${needed} riusciti l’abilità non sale.`,
  atCap: (skill: string, cap: number) =>
    `${skill} è al tetto (${cap}). Sale con la carriera e con la casa.`,
};

export const MATCH_TEXT = {
  back: 'Torna in città',
  again: 'Rigioca',
  won: 'Vittoria',
  lost: 'Sconfitta',
  prize: (money: string) => `Premio ${money}`,
  sponsor: (money: string) => `di cui sponsor ${money}`,
  consolation: (money: string) => `Rimborso ${money}`,
  noPrize: 'Nessun premio',
  fame: (n: number) => `Fama +${n}`,
  trophy: (name: string) => `Trofeo: ${name}`,
  tierUp: (name: string) => `Nuovo livello: ${name}`,
  goal: 'Sei il più forte e il più ricco del mondo.',
  retryNote: 'Puoi riprovare subito.',
};
