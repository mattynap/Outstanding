import type { CareerState } from '../sim/career/career';
import { deserialize, serialize } from '../sim/career/save';

const KEY = 'outstanding.career.v1';

/** Il salvataggio sul dispositivo, se c'è ed è leggibile. */
export function loadCareer(): CareerState | undefined {
  try {
    const text = localStorage.getItem(KEY);
    return text ? deserialize(text) : undefined;
  } catch {
    // Archivio bloccato (navigazione privata): si gioca senza salvataggio.
    return undefined;
  }
}

/** Falso se il dispositivo non ha salvato. */
export function saveCareer(c: CareerState): boolean {
  try {
    localStorage.setItem(KEY, serialize(c));
    return true;
  } catch {
    return false;
  }
}

/** Falso se il dispositivo non lascia scrivere (navigazione privata, archivio pieno o bloccato). */
export function canStore(): boolean {
  try {
    const probe = `${KEY}.probe`;
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function clearCareer(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Niente da cancellare.
  }
}
