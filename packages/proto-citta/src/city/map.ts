import type { Vec } from '../sim/types';

/** Rettangolo in metri: x, y sono l'angolo in basso a sinistra; y cresce verso l'alto dello schermo. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type PlaceId = 'home' | 'pitch' | 'gym' | 'shop' | 'agent' | 'estate' | 'dealer' | 'stadium';

export interface PlaceDef {
  id: PlaceId;
  /** Ingombro a terra: non ci si cammina sopra. */
  rect: Rect;
  /** Dove ci si ferma per entrare: davanti alla porta, sul lato verso la telecamera. */
  door: Vec;
  /** Livello di carriera da cui il luogo è aperto. */
  minTier: number;
  /** Altezza della facciata in metri; zero per i luoghi all'aperto. */
  wall: number;
}

/** Misure della città. Unità: metri e m/s. */
export const CITY = {
  width: 44,
  height: 60,
  /** Ingombro del giocatore. */
  radius: 0.45,
  speed: 5.5,
  /** Entro questa distanza dalla porta compare «Entra». */
  doorRadius: 1.8,
  /** Quanto sta la porta davanti alla facciata. */
  doorGap: 0.9,
  start: { x: 10, y: 4.6 },
};

function place(id: PlaceId, rect: Rect, minTier: number, wall: number): PlaceDef {
  return { id, rect, minTier, wall, door: { x: rect.x + rect.w / 2, y: rect.y - CITY.doorGap } };
}

/** Dal basso verso l'alto: si parte da casa e lo stadio sta in fondo. */
export const PLACES: readonly PlaceDef[] = [
  place('home', { x: 6, y: 6, w: 8, h: 6 }, 0, 4.5),
  place('pitch', { x: 28, y: 6, w: 12, h: 9 }, 0, 0),
  place('shop', { x: 5, y: 25, w: 9, h: 6 }, 0, 3.5),
  place('gym', { x: 29, y: 25, w: 10, h: 7 }, 0, 4),
  place('agent', { x: 6, y: 45, w: 8, h: 5 }, 0, 5.5),
  place('estate', { x: 27, y: 45, w: 6, h: 5 }, 1, 3.5),
  place('dealer', { x: 35, y: 45, w: 7, h: 5 }, 1, 3),
  place('stadium', { x: 15, y: 53, w: 14, h: 6 }, 2, 6),
];

export const placeById = (id: PlaceId): PlaceDef => PLACES.find((p) => p.id === id)!;

/** Strade: solo disegno, ci si cammina sopra. */
export const ROADS: readonly Rect[] = [
  { x: 20, y: 0, w: 4, h: 52 },
  { x: 0, y: 18, w: 44, h: 4 },
  { x: 0, y: 38, w: 44, h: 4 },
];

/** Alberi: centro del tronco. */
export const TREES: readonly Vec[] = [
  { x: 3, y: 15 },
  { x: 17, y: 9 },
  { x: 17, y: 15 },
  { x: 26, y: 16 },
  { x: 42, y: 16.5 },
  { x: 2.5, y: 34 },
  { x: 17, y: 27 },
  { x: 17, y: 34 },
  { x: 26.5, y: 34 },
  { x: 41.5, y: 35 },
  { x: 3, y: 53 },
  { x: 17, y: 46 },
  { x: 11, y: 56 },
  { x: 33, y: 56 },
  { x: 41, y: 55 },
];
const TRUNK = 0.5;

export const SOLIDS: readonly Rect[] = [
  ...PLACES.map((p) => p.rect),
  ...TREES.map((t) => ({ x: t.x - TRUNK, y: t.y - TRUNK, w: 2 * TRUNK, h: 2 * TRUNK })),
];

/** Vero se un giocatore con centro in `p` tocca un ostacolo o esce dalla città. */
export function blocked(p: Vec, r = CITY.radius): boolean {
  if (p.x < r || p.y < r || p.x > CITY.width - r || p.y > CITY.height - r) return true;
  for (const s of SOLIDS) {
    const dx = p.x - Math.min(Math.max(p.x, s.x), s.x + s.w);
    const dy = p.y - Math.min(Math.max(p.y, s.y), s.y + s.h);
    if (dx * dx + dy * dy < r * r) return true;
  }
  return false;
}

/**
 * Un passo in città. `move` è il joystick (lunghezza 0..1). Un asse alla volta:
 * contro un muro si scivola invece di fermarsi.
 */
export function moveInCity(pos: Vec, move: Vec, speed: number, dt: number): Vec {
  const l = Math.hypot(move.x, move.y);
  const k = l > 1 ? 1 / l : 1;
  let out = pos;
  const x = { x: pos.x + move.x * k * speed * dt, y: pos.y };
  if (!blocked(x)) out = x;
  const y = { x: out.x, y: pos.y + move.y * k * speed * dt };
  if (!blocked(y)) out = y;
  return out;
}

/** Il luogo alla cui porta ci si trova, se ce n'è uno. */
export function placeAt(pos: Vec): PlaceDef | undefined {
  let best: PlaceDef | undefined;
  let bestD = CITY.doorRadius;
  for (const p of PLACES) {
    const d = Math.hypot(pos.x - p.door.x, pos.y - p.door.y);
    if (d <= bestD) {
      best = p;
      bestD = d;
    }
  }
  return best;
}
