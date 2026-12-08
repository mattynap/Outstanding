import type { CareerState } from '../../src/sim/career/career';

/**
 * Lascia cadere la scena in sospeso senza risponderle: con una scena in attesa nessuna partita si
 * gioca, e le prove che non parlano di trama non devono cambiare soldi o abilità rispondendo.
 */
export function skipScene(c: CareerState): CareerState {
  if (!c.story.pending) return c;
  const { pending: _pending, ...story } = c.story;
  return { ...c, story };
}
