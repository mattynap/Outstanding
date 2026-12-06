import type { CareerState } from '../sim/career/career';
import { HOME_KIT, type Kit } from '../sprites/palette';

type Ramp = [string, string, string];

/** Colori delle scarpe in vendita: ombra, base, luce. Senza scarpe restano quelle di cuoio. */
export const BOOT_LOOK: Record<string, Ramp> = {
  boots_shot_1: ['#8a1c1c', '#d23a32', '#f0685a'],
  boots_drib_1: ['#0f6a5a', '#1fa88c', '#58d8b8'],
  boots_pass_2: ['#8a5a0c', '#e8a020', '#f8cc58'],
  boots_ctrl_2: ['#4a2a7a', '#7c4cc0', '#a880e4'],
  boots_shot_3: ['#9a3a0a', '#f06a1a', '#ffa050'],
  boots_drib_3: ['#0a5a8a', '#1a98e0', '#6cc4f8'],
  boots_ctrl_4: ['#8a1a5a', '#e03a98', '#f880c4'],
  boots_shot_5: ['#8a94a0', '#d4dce4', '#ffffff'],
};

/** Colori delle maglie con lo sponsor, portate in città. */
export const SHIRT_LOOK: Record<string, Ramp> = {
  shirt_1: ['#1f6a34', '#34a04e', '#5cc474'],
  shirt_2: ['#a8780c', '#e8b828', '#f6d660'],
  shirt_3: ['#0c6a7c', '#18a8c0', '#5cd4e4'],
  shirt_4: ['#16161e', '#2c2c38', '#d8b040'],
};

export interface HomeLook {
  /** Altezza della facciata in metri. */
  wall: number;
  wallColor: number;
  roof: number;
  door: number;
  /** File di finestre sulla facciata. */
  floors: number;
}

export const HOME_LOOK: Record<string, HomeLook> = {
  home_room: { wall: 3, wallColor: 0xb89a7a, roof: 0x6e4a3a, door: 0x4a3226, floors: 1 },
  home_flat: { wall: 4.5, wallColor: 0xd9a066, roof: 0xa8452e, door: 0x5b3a29, floors: 1 },
  home_loft: { wall: 7, wallColor: 0xc8d2dc, roof: 0x3a4658, door: 0x232c3a, floors: 3 },
  home_villa: { wall: 5.5, wallColor: 0xf6eedc, roof: 0xc8502e, door: 0x6a4a22, floors: 2 },
};

export interface CarLook {
  body: number;
  /** Lunghezza in metri: sotto 2 è un motorino. */
  length: number;
}

export const CAR_LOOK: Record<string, CarLook> = {
  car_scooter: { body: 0x3aa0a8, length: 1.6 },
  car_city: { body: 0xe0e4e8, length: 3.4 },
  car_sport: { body: 0xd8262e, length: 4.2 },
};

type Equipped = CareerState['equipped'];

/** La divisa del giocatore: le scarpe sempre, la maglia dello sponsor solo fuori dal campo. */
export function playerKit(e: Equipped, where: 'city' | 'pitch'): Kit {
  return {
    ...HOME_KIT,
    boot: (e.boots && BOOT_LOOK[e.boots]) || HOME_KIT.boot,
    shirt: (where === 'city' && e.shirt && SHIRT_LOOK[e.shirt]) || HOME_KIT.shirt,
  };
}

/** Chiave della texture: cambia solo quando cambia ciò che si vede. */
export function playerKitKey(e: Equipped, where: 'city' | 'pitch'): string {
  const boots = e.boots && BOOT_LOOK[e.boots] ? e.boots : 'none';
  const shirt = where === 'city' && e.shirt && SHIRT_LOOK[e.shirt] ? e.shirt : 'none';
  return `kit-me-${where}-${boots}-${shirt}`;
}

export function homeLook(e: Equipped): HomeLook {
  return (e.home && HOME_LOOK[e.home]) || HOME_LOOK.home_room!;
}

export function carLook(e: Equipped): CarLook | undefined {
  return e.car ? CAR_LOOK[e.car] : undefined;
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Il colore che distingue un oggetto nelle schede; lo stesso che poi si vede in città. */
export function itemColor(id: string): string | undefined {
  const ramp = BOOT_LOOK[id] ?? SHIRT_LOOK[id];
  if (ramp) return ramp[1];
  const home = HOME_LOOK[id];
  if (home) return hex(home.wallColor);
  const car = CAR_LOOK[id];
  return car ? hex(car.body) : undefined;
}
