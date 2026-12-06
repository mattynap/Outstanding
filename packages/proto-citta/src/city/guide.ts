import { goalReached, nextStage, tierOf, type CareerState } from '../sim/career/career';
import { type StageDef } from '../sim/career/content';
import { placeById, PLACES, type PlaceDef, type PlaceId } from './map';

/** Dove si gioca una tappa: al campetto fino alle giovanili, poi allo stadio. */
export function venueOf(stage: StageDef): PlaceId {
  return stage.tier >= placeById('stadium').minTier ? 'stadium' : 'pitch';
}

export function isOpen(c: CareerState, place: PlaceDef): boolean {
  return tierOf(c) >= place.minTier;
}

export const openPlaces = (c: CareerState): PlaceDef[] => PLACES.filter((p) => isOpen(c, p));

export type Objective =
  | { kind: 'stage'; place: PlaceId; stage: StageDef }
  /** Scala finita, manca il primo posto fra i più ricchi. */
  | { kind: 'rich'; place: PlaceId }
  | { kind: 'done'; place: PlaceId };

/** La prossima meta: c'è sempre, e porta sempre a un luogo aperto. */
export function objective(c: CareerState): Objective {
  const stage = nextStage(c);
  if (stage) return { kind: 'stage', place: venueOf(stage), stage };
  return goalReached(c) ? { kind: 'done', place: 'home' } : { kind: 'rich', place: 'stadium' };
}
