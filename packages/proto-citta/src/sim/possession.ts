import type { Params } from './params';
import { SHOT_CAUSES } from './types';
import type { ActionState, CauseCode, Kicker, Outcome } from './types';

/** Unico punto in cui la palla passa a uno dei due. */
export function takeBall(s: ActionState, who: Kicker, params: Params): void {
  // La provenienza va letta prima di cancellare il passaggio.
  const fromMyPass = s.ball.pass?.from === 'player';
  s.ball.owner = who;
  s.ball.lastBy = who;
  delete s.ball.pass;
  delete s.ball.shot;
  delete s.ball.loose;
  delete s.ball.shotBy;
  if (who === 'mate') {
    s.mate.holdTicks = params.pass.mateHoldTicks;
    delete s.mate.kick;
    // Se riprende una sua ribattuta la palla resta «servita da me».
    if (fromMyPass) s.ball.served = true;
  } else {
    delete s.ball.served;
    s.mate.recalled = false;
  }
}

/** Unico punto in cui l'azione si chiude: completa l'esito con chi ha segnato e chi ha tirato. */
export function closeAction(s: ActionState, kind: Outcome['kind'], cause: CauseCode): void {
  const outcome: Outcome = { kind, cause };
  if (kind === 'goal') {
    outcome.scorer = s.ball.lastBy;
    if (outcome.scorer === 'mate' && s.ball.served) outcome.assist = true;
  }
  if (SHOT_CAUSES.has(cause) && s.ball.shotBy) outcome.shotBy = s.ball.shotBy;
  s.outcome = outcome;
  s.mate.recalled = false;
}
