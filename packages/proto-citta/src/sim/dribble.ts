import type { Params } from './params';
import type { ActionState, DefenderState, DribbleResult, Vec } from './types';
import { dist, len, lerp, norm, scale, sub } from './vec';

function nearestStanding(s: ActionState): DefenderState | undefined {
  let best: DefenderState | undefined;
  for (const d of s.defenders) {
    if (d.stunnedTicks > 0) continue;
    if (!best || dist(d.pos, s.ball.pos) < dist(best.pos, s.ball.pos)) best = d;
  }
  return best;
}

/**
 * Esito del dribbling premuto adesso: conta la distanza fra la palla e il difensore in piedi
 * più vicino. Il dribbling allarga la finestra verso il lontano.
 */
export function resolveDribble(s: ActionState, params: Params): DribbleResult {
  const d = nearestStanding(s);
  if (!d) return 'early';
  const p = params.dribble;
  const gap = dist(d.pos, s.ball.pos);
  if (gap > lerp(p.engageFarAt0, p.engageFarAt100, s.skills.dribbling / 100)) return 'early';
  return gap < p.engageNear ? 'late' : 'beaten';
}

/** Scatto del dribbling: parte comunque, riuscito o no. Modifica lo stato del passo in corso. */
export function startDribble(s: ActionState, move: Vec, params: Params): void {
  const d = nearestStanding(s);
  const result = resolveDribble(s, params);
  // Un tick in più: il conteggio scende già a fine di questo passo, così restano recoverTicks pieni.
  if (result === 'beaten' && d) d.stunnedTicks = params.defender.recoverTicks + 1;
  if (result === 'beaten') delete s.player.lastDribble;
  else s.player.lastDribble = { result, tick: s.tick };

  const hasMove = Number.isFinite(move.x) && Number.isFinite(move.y) && len(move) > 1e-9;
  let dir = s.player.facing;
  if (hasMove) {
    dir = norm(move);
  } else if (d) {
    // Joystick rilasciato: di lato rispetto al difensore.
    const to = norm(sub(d.pos, s.player.pos));
    if (len(to) > 0) dir = { x: -to.y, y: to.x };
  }
  s.player.vel = scale(dir, params.player.dribbleBurstSpeed);
  s.player.dribbleTicks = params.player.dribbleBurstTicks;
  s.events.push({ type: 'dribble', result });
}
