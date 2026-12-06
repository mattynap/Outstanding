import { CITY } from '../city/map';
import { newCareer, type CareerState } from '../sim/career/career';
import type { Vec } from '../sim/types';
import { canStore, clearCareer, loadCareer, saveCareer } from '../platform/storage';

type Listener = (c: CareerState) => void;

/** La partita in corso: una carriera, salvata a ogni cambiamento. */
class Session {
  private loaded = loadCareer();
  private state: CareerState = this.loaded ?? newCareer();
  /** Vero se c'è una carriera da continuare: letta dal dispositivo o cominciata in questa sessione. */
  started = this.loaded !== undefined;
  /** Falso se il dispositivo non lascia salvare. */
  readonly canSave = canStore();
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
    this.started = true;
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
    // Niente da salvare finché la carriera nuova non fa il primo passo.
    this.state = newCareer();
    this.started = false;
    this.saved = true;
    for (const l of this.listeners) l(this.state);
  }
}

export const session = new Session();
