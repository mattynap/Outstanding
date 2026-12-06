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
