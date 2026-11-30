export type PointerSample = { x: number; y: number; t: number }; // t in ms

export type SwipeResult =
  | { kind: 'shoot'; dirScreen: { x: number; y: number }; power: number; curve: number }
  | { kind: 'tap' }
  | { kind: 'none' };

export const GESTURE = {
  swipeMinPx: 30,
  swipeMaxMs: 350,
  tapMaxPx: 12,
  tapMaxMs: 250,
  speedMinPxMs: 0.4,
  speedMaxPxMs: 2.5,
  curveGain: 4,
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Swipe veloce = tiro: la velocità dà la potenza, la deviazione dalla corda dà la curvatura
 * (positiva se l'arco piega a destra rispetto alla direzione dello swipe).
 */
export function classifySwipe(samples: PointerSample[]): SwipeResult {
  if (samples.length === 0) return { kind: 'none' };
  const a = samples[0]!;
  const b = samples[samples.length - 1]!;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const duration = b.t - a.t;
  let maxTravel = 0;
  for (const p of samples) maxTravel = Math.max(maxTravel, Math.hypot(p.x - a.x, p.y - a.y));

  if (length >= GESTURE.swipeMinPx && duration <= GESTURE.swipeMaxMs) {
    const ux = dx / length;
    const uy = dy / length;
    let dev = 0;
    for (const p of samples) {
      // Prodotto vettoriale in coordinate schermo (y verso il basso): positivo = a destra.
      const c = ux * (p.y - a.y) - uy * (p.x - a.x);
      if (Math.abs(c) > Math.abs(dev)) dev = c;
    }
    const speed = length / Math.max(duration, 1);
    return {
      kind: 'shoot',
      dirScreen: { x: ux, y: uy },
      power: clamp(
        (speed - GESTURE.speedMinPxMs) / (GESTURE.speedMaxPxMs - GESTURE.speedMinPxMs),
        0,
        1,
      ),
      curve: dev === 0 ? 0 : clamp((dev / length) * GESTURE.curveGain, -1, 1),
    };
  }
  if (maxTravel <= GESTURE.tapMaxPx && duration <= GESTURE.tapMaxMs) return { kind: 'tap' };
  return { kind: 'none' };
}
