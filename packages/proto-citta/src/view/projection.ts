import type { Vec } from '../sim/types';

/** scale: pixel per metro; vScale schiaccia la profondità per la vista di tre quarti. */
export interface Camera {
  originX: number;
  originY: number;
  scale: number;
  vScale: number;
}

/** Il campo cresce in y verso l'alto dello schermo (si attacca verso l'alto). */
export function toScreen(p: Vec, cam: Camera): { x: number; y: number } {
  return { x: cam.originX + p.x * cam.scale, y: cam.originY - p.y * cam.scale * cam.vScale };
}

export function toField(x: number, y: number, cam: Camera): Vec {
  return { x: (x - cam.originX) / cam.scale, y: (cam.originY - y) / (cam.scale * cam.vScale) };
}
