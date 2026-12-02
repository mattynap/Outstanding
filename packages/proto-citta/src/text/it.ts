import type { CauseCode, DribbleResult } from '../sim/types';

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

export const DRIBBLE_TEXT: Record<DribbleResult, string> = {
  beaten: 'Saltato!',
  early: 'Troppo presto',
  late: 'Troppo tardi',
};

export const UI_TEXT = {
  retry: 'Riprova',
  skills: 'Abilità',
  dribble: 'Dribbling',
};
