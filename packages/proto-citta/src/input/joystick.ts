import type { Vec } from '../sim/types';

type Pt = { x: number; y: number };

/** Direzione in coordinate campo (su dello schermo = avanti), lunghezza 0..1. */
export function joystickVector(origin: Pt, current: Pt, radiusPx: number, deadZone = 0.15): Vec {
  const x = (current.x - origin.x) / radiusPx;
  const y = (origin.y - current.y) / radiusPx;
  const l = Math.hypot(x, y);
  if (l < deadZone) return { x: 0, y: 0 };
  const k = l > 1 ? 1 / l : 1;
  return { x: x * k, y: y * k };
}
