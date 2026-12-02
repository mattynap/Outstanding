import type { ShotInput, TickInput } from '../sim/types';
import { toField, type Camera } from '../view/projection';
import { classifySwipe, GESTURE, type PointerSample } from './gesture';
import { joystickVector } from './joystick';

export interface Hotspots {
  dribbleButton: { x: number; y: number; r: number };
  mate: { x: number; y: number };
  mateHitRadius: number;
}

type Role = 'joystick' | 'swipe' | 'mate' | 'consumed';
type Tracked = { role: Role; samples: PointerSample[] };

/**
 * Smista i puntatori. Il ruolo si decide al down e resta fisso fino a up/cancel:
 * pulsante dribbling > compagno > joystick (metà sinistra) > swipe (metà destra).
 * Unica eccezione: il tocco sul compagno che trascina nella metà sinistra passa a joystick.
 */
export class PointerRouter {
  private pointers = new Map<number, Tracked>();
  private joystickId: number | undefined;
  private pending: { shoot?: ShotInput; dribble?: true; pass?: true } = {};

  constructor(
    private screenWidth: number,
    private cam: Camera,
    private getHotspots: () => Hotspots,
    private joystickRadiusPx = 60,
  ) {}

  down(id: number, x: number, y: number, t: number): void {
    const h = this.getHotspots();
    const sample = { x, y, t };
    let role: Role;
    if (Math.hypot(x - h.dribbleButton.x, y - h.dribbleButton.y) <= h.dribbleButton.r) {
      // Scatta alla pressione: il tempismo non dipende da quanto resta giù il dito.
      this.pending.dribble = true;
      role = 'consumed';
    } else if (Math.hypot(x - h.mate.x, y - h.mate.y) <= h.mateHitRadius) {
      role = 'mate';
    } else if (x < this.screenWidth / 2 && this.joystickId === undefined) {
      role = 'joystick';
      this.joystickId = id;
    } else if (x >= this.screenWidth / 2) {
      role = 'swipe';
    } else {
      role = 'consumed';
    }
    this.pointers.set(id, { role, samples: [sample] });
  }

  move(id: number, x: number, y: number, t: number): void {
    const p = this.pointers.get(id);
    if (!p) return;
    p.samples.push({ x, y, t });
    // Nella metà del joystick un dito che parte dal compagno e trascina voleva muovere:
    // diventa joystick e al rilascio non passa.
    const a = p.samples[0]!;
    if (
      p.role === 'mate' &&
      this.joystickId === undefined &&
      a.x < this.screenWidth / 2 &&
      Math.hypot(x - a.x, y - a.y) > GESTURE.tapMaxPx
    ) {
      p.role = 'joystick';
      this.joystickId = id;
    }
  }

  up(id: number, x: number, y: number, t: number): void {
    const p = this.pointers.get(id);
    if (!p) return;
    p.samples.push({ x, y, t });
    const g = classifySwipe(p.samples);
    if (p.role === 'mate' && g.kind === 'tap') this.pending.pass = true;
    if (p.role === 'swipe' && g.kind === 'shoot') {
      const a = p.samples[0]!;
      const f0 = toField(a.x, a.y, this.cam);
      const f1 = toField(x, y, this.cam);
      const dx = f1.x - f0.x;
      const dy = f1.y - f0.y;
      const l = Math.hypot(dx, dy);
      // rotate() con angolo positivo gira a sinistra: segno invertito perché la palla
      // devii dalla parte in cui piega l'arco dello swipe.
      if (l > 0)
        this.pending.shoot = { dir: { x: dx / l, y: dy / l }, power: g.power, curve: -g.curve };
    }
    this.release(id);
  }

  /** pointercancel: come un rilascio, ma senza comandi. */
  cancel(id: number): void {
    this.release(id);
  }

  resize(screenWidth: number, cam: Camera): void {
    this.screenWidth = screenWidth;
    this.cam = cam;
  }

  /** Da chiamare una volta per passo fisso: move persistente, comandi una sola volta. */
  takeTickInput(): TickInput {
    const j = this.joystick();
    const move = j ? joystickVector(j.origin, j.current, this.joystickRadiusPx) : { x: 0, y: 0 };
    const out: TickInput = { move, ...this.pending };
    this.pending = {};
    return out;
  }

  /** Pagina nascosta o senza focus: i rilasci possono non arrivare più, quindi si azzera tutto. */
  releaseAll(): void {
    this.pointers.clear();
    this.joystickId = undefined;
    this.pending = {};
  }

  /** Scarta i comandi non ancora letti: un'azione nuova non eredita lo swipe di quella finita. */
  dropPending(): void {
    this.pending = {};
  }

  joystick(): { origin: { x: number; y: number }; current: { x: number; y: number } } | undefined {
    if (this.joystickId === undefined) return undefined;
    const s = this.pointers.get(this.joystickId)!.samples;
    const a = s[0]!;
    const b = s[s.length - 1]!;
    return { origin: { x: a.x, y: a.y }, current: { x: b.x, y: b.y } };
  }

  private release(id: number): void {
    this.pointers.delete(id);
    if (this.joystickId === id) this.joystickId = undefined;
  }
}
