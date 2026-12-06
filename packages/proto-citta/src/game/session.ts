import { CITY } from '../city/map';
import { newCareer, type CareerState } from '../sim/career/career';
import type { Vec } from '../sim/types';
import { clearCareer, loadCareer, saveCareer } from '../platform/storage';

type Listener = (c: CareerState) => void;

/** La partita in corso: una carriera, salvata a ogni cambiamento. */
class Session {
  private state: CareerState = loadCareer() ?? newCareer();
  private listeners = new Set<Listener>();
  /** Dove si è in città; non fa parte del salvataggio: si riparte da casa. */
  cityPos: Vec = { ...CITY.start };
  /** Falso se l'ultimo salvataggio non è riuscito. */
  saved = true;

  get career(): CareerState {
    return this.state;
  }

  set(c: CareerState): void {
    if (c === this.state) return;
    this.state = c;
    this.saved = saveCareer(c);
    for (const l of this.listeners) l(c);
  }

  update(fn: (c: CareerState) => CareerState): void {
    this.set(fn(this.state));
  }

  /** Avvisa a ogni cambiamento; restituisce come smettere. */
  onChange(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  restart(): void {
    clearCareer();
    this.cityPos = { ...CITY.start };
    this.set(newCareer());
  }
}

export const session = new Session();
