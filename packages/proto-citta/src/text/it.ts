import type { CauseCode, DribbleResult } from '../sim/types';

export const CAUSE_TEXT: Record<CauseCode, string> = {
  goal: 'Gol! Tiro pulito.',
  shot_wide_left: 'Fuori a sinistra: hai calciato troppo a sinistra.',
  shot_wide_right: 'Fuori a destra: hai calciato troppo a destra.',
  shot_post: 'Palo! Un pelo troppo largo.',
  shot_saved: 'Parata: il portiere arrivava su quel tiro.',
  shot_too_weak: 'Tiro troppo debole: lo swipe era lento.',
  shot_blocked: "Respinto: c'era un difensore sulla traiettoria.",
  tackled_ball_far: 'Palla persa: la tenevi troppo lontana dal piede.',
  tackled_closed_down: 'Palla persa: il difensore ti ha chiuso. Prova il dribbling.',
  dribble_early: 'Dribbling in anticipo: il difensore non era ancora vicino.',
  dribble_late: 'Dribbling in ritardo: era già addosso.',
  pass_lane_blocked: 'Intercettato: il difensore era già sulla linea del passaggio.',
  pass_slow: 'Intercettato: il passaggio era troppo lento.',
  return_missed: "Palla persa: il compagno l'ha ridata dove eri, ma ti eri spostato.",
  mate_tackled: "Palla persa: il compagno non aveva una linea libera e gliel'hanno tolta.",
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
