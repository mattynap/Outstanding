import type { Vec } from '../sim/types';

/** scale: pixel per metro; vScale schiaccia la profondità per la vista di tre quarti. */
export interface Camera {
  originX: number;
  originY: number;
  scale: number;
  vScale: number;
}

/** Margini della telecamera, in metri. */
export const CAMERA = {
  /** Il giocatore resta almeno a questa distanza dai bordi laterali dello schermo. */
  edgeMargin: 4,
  /** Spazio che resta visibile oltre ciascun palo. */
  goalMargin: 1,
  /** Spazio visibile oltre la linea laterale: oltre non serve inquadrare. */
  sideMargin: 0.5,
};

/**
 * Centro orizzontale della telecamera (x di campo): si sposta solo quando il giocatore si
 * avvicina a un bordo dello schermo, e mai tanto da far uscire un palo dall'inquadratura.
 */
export function followX(
  camX: number,
  targetX: number,
  visHalf: number,
  field: { halfWidth: number; goalHalfWidth: number },
): number {
  const slack = Math.max(0, visHalf - CAMERA.edgeMargin);
  const wanted = Math.min(Math.max(camX, targetX - slack), targetX + slack);
  const limit = Math.max(
    0,
    Math.min(
      visHalf - field.goalHalfWidth - CAMERA.goalMargin,
      field.halfWidth + CAMERA.sideMargin - visHalf,
    ),
  );
  return Math.min(Math.max(wanted, -limit), limit);
}

/** Il campo cresce in y verso l'alto dello schermo (si attacca verso l'alto). */
export function toScreen(p: Vec, cam: Camera): { x: number; y: number } {
  return { x: cam.originX + p.x * cam.scale, y: cam.originY - p.y * cam.scale * cam.vScale };
}

export function toField(x: number, y: number, cam: Camera): Vec {
  return { x: (x - cam.originX) / cam.scale, y: (cam.originY - y) / (cam.scale * cam.vScale) };
}
