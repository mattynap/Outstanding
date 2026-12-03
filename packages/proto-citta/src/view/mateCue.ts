import { PARAMS, type Params } from '../sim/params';
import type { ActionState } from '../sim/types';

/** Cosa mostrare sul compagno: ogni segno corrisponde a qualcosa che sta per fare. */
export type MateCue =
  | { kind: 'incoming'; recalled: boolean }
  | { kind: 'hold'; progress: number; recalled: boolean }
  | { kind: 'wait'; recalled: boolean }
  | { kind: 'windup'; progress: number };

export function mateCue(s: ActionState, params: Params = PARAMS): MateCue | undefined {
  if (s.outcome) return undefined;
  const m = s.mate;
  if (s.ball.pass?.from === 'player') return { kind: 'incoming', recalled: m.recalled };
  if (s.ball.owner !== 'mate') return undefined;
  if (m.kick?.phase === 'windup') {
    return { kind: 'windup', progress: 1 - m.kick.ticksLeft / m.kick.total };
  }
  if (m.holdTicks > 0) {
    return {
      kind: 'hold',
      progress: 1 - m.holdTicks / params.pass.mateHoldTicks,
      recalled: m.recalled,
    };
  }
  return { kind: 'wait', recalled: m.recalled };
}
