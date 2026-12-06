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

/** Si vedono circa 24 m di larghezza; la profondità va dalla porta a metà schermo in giù. */
export function cameraFor(width: number, height: number): Camera {
  const vScale = 0.8;
  const scale = Math.min(width / 24, (height * 0.62) / (28 * vScale));
  return { originX: width / 2, originY: height * 0.1 + 33 * scale * vScale, scale, vScale };
}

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

/**
 * Dove si tocca per passare al compagno: su di lui se è in schermo, altrimenti sul bordo dal suo
 * lato, alla sua altezza, rientrato di `inset` perché il cerchio resti tutto visibile.
 */
export function mateTouchPoint(
  px: { x: number; y: number },
  screenWidth: number,
  inset: number,
): { x: number; y: number; offscreen: boolean } {
  if (px.x >= 0 && px.x <= screenWidth) return { x: px.x, y: px.y, offscreen: false };
  return { x: px.x < 0 ? inset : screenWidth - inset, y: px.y, offscreen: true };
}

/** Il campo cresce in y verso l'alto dello schermo (si attacca verso l'alto). */
export function toScreen(p: Vec, cam: Camera): { x: number; y: number } {
  return { x: cam.originX + p.x * cam.scale, y: cam.originY - p.y * cam.scale * cam.vScale };
}

export function toField(x: number, y: number, cam: Camera): Vec {
  return { x: (x - cam.originX) / cam.scale, y: (cam.originY - y) / (cam.scale * cam.vScale) };
}
