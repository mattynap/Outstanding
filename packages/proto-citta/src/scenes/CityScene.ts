import Phaser from 'phaser';
import { isOpen, objective } from '../city/guide';
import {
  CITY,
  moveInCity,
  placeAt,
  placeById,
  PLACES,
  ROADS,
  TREES,
  type PlaceDef,
  type PlaceId,
} from '../city/map';
import { session } from '../game/session';
import { joystickVector } from '../input/joystick';
import { citySpeed, discover } from '../sim/career/career';
import type { Vec } from '../sim/types';
import { frameName } from '../sprites/atlas';
import { ANCHOR_X, ANCHOR_Y, FRAME_H, FRAME_W, RUN_CYCLE_PX, type Gait } from '../sprites/figure';
import { kitTexture } from '../sprites/shared';
import { CITY_TEXT, PLACE_TEXT } from '../text/it';
import { hud } from '../ui/hud';
import { title } from '../ui/title';
import { initAnim, stepAnim, type AnimState } from '../view/animator';
import {
  carLook,
  homeLook,
  playerKit,
  playerKitKey,
  type CarLook,
  type HomeLook,
} from '../view/look';
import { COLORS, drawBodyShadow } from './draw';

/** Misure del disegno, in pixel dello schermo. */
const VIEW = {
  /** Pixel per metro in orizzontale. */
  ppm: 26,
  /** Schiacciamento verticale della vista di tre quarti. */
  tilt: 0.8,
  /** Pixel di facciata per metro di altezza. */
  rise: 15,
  sprite: 2,
  /** Spazio sopra la mappa per le facciate degli edifici in fondo. */
  sky: 120,
  /** Prato sotto la mappa: in fondo alla città il giocatore non finisce sotto l'invito a entrare. */
  ground: 170,
  follow: 7,
  joystickRadius: 56,
  /** Margini dell'indicatore al bordo: in alto c'è la barra. */
  edgeTop: 120,
  edgeSide: 28,
  edgeBottom: 72,
};
const DT = 1 / 60;
const FONT = 'ui-monospace, Menlo, Consolas, monospace';

const GROUND = { grass: 0x3c8a45, grassDark: 0x347c3d, road: 0x55505f, roadLine: 0xd8d2c4 };
/** La casa non sta qui: il suo aspetto dipende da quella in cui si abita. */
const STYLE: Record<Exclude<PlaceId, 'home'>, { wall: number; roof: number; door: number }> = {
  pitch: { wall: 0, roof: 0, door: 0 },
  shop: { wall: 0xe6d3a3, roof: 0x2f6f8f, door: 0x23414f },
  gym: { wall: 0xb9c2cc, roof: 0x4a5564, door: 0x2c3340 },
  agent: { wall: 0xc9b6d8, roof: 0x5a3f78, door: 0x2f2140 },
  estate: { wall: 0xf0e2c4, roof: 0x3f7a5a, door: 0x234534 },
  dealer: { wall: 0xcfd8dc, roof: 0xb53a3a, door: 0x33383c },
  stadium: { wall: 0xdcdcdc, roof: 0x2a4d8f, door: 0x1a2b4d },
};

const wx = (x: number) => x * VIEW.ppm;
const wy = (y: number) => VIEW.sky + (CITY.height - y) * VIEW.ppm * VIEW.tilt;
const WORLD_W = wx(CITY.width);
const WORLD_H = wy(0);
/** Dove sta parcheggiata l'auto: accanto a casa, fuori dal passaggio. */
const CAR_SPOT: Vec = { x: 14.6, y: 4.6 };

function shade(color: number, k: number): number {
  const c = (shift: number) => Math.round(((color >> shift) & 0xff) * k) << shift;
  return c(16) | c(8) | c(0);
}

/** La città: si cammina col pollice, i luoghi sono il menu. */
export class CityScene extends Phaser.Scene {
  private pos: Vec = { ...CITY.start };
  private facing: Vec = { x: 0, y: -1 };
  private vel: Vec = { x: 0, y: 0 };
  private move: Vec = { x: 0, y: 0 };
  private anim: AnimState = initAnim();
  private acc = 0;
  private stick: { id: number; ox: number; oy: number; x: number; y: number } | undefined;
  private near: PlaceDef | undefined;
  private goal: PlaceId = 'pitch';
  private reducedMotion = false;
  /** Vero dopo aver chiesto il passaggio alla scena della trama: la città non si aggiorna più. */
  private leaving = false;

  private player!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Graphics;
  private stickG!: Phaser.GameObjects.Graphics;
  private marker!: Phaser.GameObjects.Graphics;
  private edge!: Phaser.GameObjects.Graphics;
  private locks = new Map<PlaceId, Phaser.GameObjects.Text>();
  private kitKey = '';
  private home: HomeLook | undefined;
  private homeParts: Phaser.GameObjects.GameObject[] = [];
  private car: CarLook | undefined;
  private carG!: Phaser.GameObjects.Graphics;

  constructor() {
    super('city');
  }

  create(): void {
    this.pos = { ...session.cityPos };
    this.anim = initAnim();
    this.acc = 0;
    this.stick = undefined;
    this.near = undefined;
    this.move = { x: 0, y: 0 };
    this.locks.clear();
    this.leaving = false;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.drawGround();
    for (const p of PLACES) if (p.id !== 'home') this.drawPlace(p, STYLE[p.id], p.wall, 1);
    for (const t of TREES) this.drawTree(t);
    this.home = undefined;
    this.homeParts = [];
    this.car = undefined;
    this.carG = this.add.graphics().setDepth(wy(CAR_SPOT.y));

    const worn = session.career.equipped;
    this.kitKey = playerKitKey(worn, 'city');
    kitTexture(this.textures, this.kitKey, playerKit(worn, 'city'));
    this.shadow = this.add.graphics();
    this.player = this.add
      .image(0, 0, this.kitKey, frameName(this.anim.frame))
      .setOrigin(ANCHOR_X / FRAME_W, ANCHOR_Y / FRAME_H)
      .setScale(VIEW.sprite);
    this.marker = this.add.graphics().setDepth(WORLD_H + 1);
    this.edge = this.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(WORLD_H + 2);
    this.stickG = this.add
      .graphics()
      .setScrollFactor(0)
      .setDepth(WORLD_H + 3);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H + VIEW.ground);
    cam.setRoundPixels(true);
    this.followCamera(1);

    this.input.on('pointerdown', this.onDown, this);
    this.input.on('pointermove', this.onMove, this);
    this.input.on('pointerup', this.onUp, this);
    this.input.on('pointerupoutside', this.onUp, this);

    // Un rilascio fuori dall'app non arriva a Phaser: a ogni interruzione il joystick si azzera.
    const release = () => {
      this.stick = undefined;
    };
    window.addEventListener('blur', release);
    window.addEventListener('pagehide', release);
    document.addEventListener('visibilitychange', release);

    hud.onPlay = (stageId) => this.scene.start('action', { stageId });
    hud.onTravel = (place) => this.travel(place);
    hud.onDrill = (skill) => this.scene.start('action', { drill: skill });
    title.onNew = () => this.travel('home');
    hud.mount();
    const stop = session.onChange(() => this.refreshCareer());
    this.refreshCareer();
    this.checkDoor();
    this.storyDue();

    if (import.meta.env.DEV) {
      (window as unknown as { __city?: unknown }).__city = {
        state: () => ({
          pos: this.pos,
          near: this.near?.id,
          goal: this.goal,
          kit: this.kitKey,
          home: this.home,
          car: this.car,
        }),
        carSpot: CAR_SPOT,
        travel: (place: PlaceId) => this.travel(place),
        toScreen: (p: Vec) => ({
          x: wx(p.x) - cam.scrollX,
          y: wy(p.y) - cam.scrollY,
        }),
      };
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stop();
      window.removeEventListener('blur', release);
      window.removeEventListener('pagehide', release);
      document.removeEventListener('visibilitychange', release);
      session.cityPos = { ...this.pos };
      // A città ferma (scena della trama aperta) «nuova carriera» non deve muovere una scena spenta.
      title.onNew = () => {};
      hud.unmount();
      this.input.off('pointerdown', this.onDown, this);
      this.input.off('pointermove', this.onMove, this);
      this.input.off('pointerup', this.onUp, this);
      this.input.off('pointerupoutside', this.onUp, this);
    });
  }

  override update(_time: number, deltaMs: number): void {
    // Una scena in attesa si apre appena il titolo è chiuso: all'avvio o dopo «Continua».
    if (this.leaving || this.storyDue()) return;
    // Una scheda aperta ferma il giocatore: il pollice sta scorrendo un elenco.
    if (hud.sheetOpen && this.stick) this.stick = undefined;
    this.move = this.stick
      ? joystickVector(
          { x: this.stick.ox, y: this.stick.oy },
          { x: this.stick.x, y: this.stick.y },
          VIEW.joystickRadius,
        )
      : { x: 0, y: 0 };

    this.acc = Math.min(this.acc + deltaMs / 1000, 0.1);
    while (this.acc >= DT) {
      this.acc -= DT;
      this.simStep();
    }
    this.followCamera(Math.min(1, (deltaMs / 1000) * VIEW.follow));
    this.render();
  }

  private simStep(): void {
    const speed = CITY.speed * citySpeed(session.career);
    const next = moveInCity(this.pos, this.move, speed, DT);
    this.vel = { x: (next.x - this.pos.x) / DT, y: (next.y - this.pos.y) / DT };
    if (Math.hypot(this.move.x, this.move.y) > 0) this.facing = this.move;
    if (next !== this.pos) {
      this.pos = next;
      this.checkDoor();
    }
    const m = VIEW.sprite / VIEW.ppm;
    const cycle: Record<Gait, number> = { jog: RUN_CYCLE_PX.jog * m, run: RUN_CYCLE_PX.run * m };
    this.anim = stepAnim(this.anim, { vel: this.vel, facing: this.facing }, DT, cycle);
  }

  /** Davanti a una porta compare l'invito; un luogo aperto visto da vicino entra nella mappa. */
  private checkDoor(): void {
    const place = placeAt(this.pos);
    if (place === this.near) return;
    this.near = place;
    hud.setNear(place);
    if (place && isOpen(session.career, place)) {
      session.update((c) => discover(c, place.id));
    }
  }

  private travel(place: PlaceId): void {
    this.pos = { ...placeById(place).door };
    this.facing = { x: 0, y: 1 };
    this.vel = { x: 0, y: 0 };
    this.followCamera(1);
    this.checkDoor();
  }

  /** Con una scena della trama in attesa la città non si usa: si passa prima dalla scena. */
  private storyDue(): boolean {
    if (this.leaving) return true;
    if (title.open || !session.career.story.pending) return false;
    this.leaving = true;
    this.scene.start('story');
    return true;
  }

  private refreshCareer(): void {
    const c = session.career;
    this.goal = objective(c).place;
    const e = c.equipped;
    const key = playerKitKey(e, 'city');
    if (key !== this.kitKey) {
      kitTexture(this.textures, key, playerKit(e, 'city'));
      this.player.setTexture(key, frameName(this.anim.frame));
      this.kitKey = key;
    }
    const home = homeLook(e);
    if (home !== this.home) {
      for (const o of this.homeParts) o.destroy();
      const style = { wall: home.wallColor, roof: home.roof, door: home.door };
      this.homeParts = this.drawPlace(placeById('home'), style, home.wall, home.floors);
      this.home = home;
    }
    const car = carLook(e);
    if (car !== this.car) {
      this.drawCar(car);
      this.car = car;
    }
    for (const p of PLACES) this.locks.get(p.id)?.setVisible(!isOpen(c, p));
  }

  private followCamera(k: number): void {
    const cam = this.cameras.main;
    const tx = wx(this.pos.x) - cam.width / 2;
    // Il giocatore sta un po' sotto il centro: davanti a lui si vede più strada.
    const ty = wy(this.pos.y) - cam.height * 0.58;
    cam.setScroll(cam.scrollX + (tx - cam.scrollX) * k, cam.scrollY + (ty - cam.scrollY) * k);
  }

  private onDown(p: Phaser.Input.Pointer): void {
    if (this.stick || hud.sheetOpen) return;
    this.stick = { id: p.id, ox: p.x, oy: p.y, x: p.x, y: p.y };
  }

  private onMove(p: Phaser.Input.Pointer): void {
    if (this.stick?.id !== p.id) return;
    this.stick.x = p.x;
    this.stick.y = p.y;
  }

  private onUp(p: Phaser.Input.Pointer): void {
    if (this.stick?.id === p.id) this.stick = undefined;
  }

  private render(): void {
    const x = Math.round(wx(this.pos.x));
    const y = Math.round(wy(this.pos.y));
    this.shadow.clear().setDepth(y - 0.5);
    drawBodyShadow(this.shadow, x, y, VIEW.sprite);
    this.player.setFrame(frameName(this.anim.frame)).setPosition(x, y).setDepth(y);

    this.renderGoal();

    const g = this.stickG.clear();
    if (this.stick) {
      g.lineStyle(3, COLORS.ui, 0.5).strokeCircle(
        this.stick.ox,
        this.stick.oy,
        VIEW.joystickRadius,
      );
      const kx = this.stick.ox + this.move.x * VIEW.joystickRadius;
      const ky = this.stick.oy - this.move.y * VIEW.joystickRadius;
      g.fillStyle(COLORS.ui, 0.75).fillCircle(kx, ky, 20);
    }
  }

  /** Segnale sopra la porta della meta; se è fuori schermo, una freccia al bordo. */
  private renderGoal(): void {
    const cam = this.cameras.main;
    const door = placeById(this.goal).door;
    const bob = this.reducedMotion ? 0 : Math.sin(this.time.now / 260) * 4;
    const mx = wx(door.x);
    const my = wy(door.y) - 54 + bob;
    const m = this.marker.clear();
    m.fillStyle(COLORS.outline, 1).fillTriangle(mx - 14, my - 16, mx + 14, my - 16, mx, my + 6);
    m.fillStyle(COLORS.accent, 1).fillTriangle(mx - 10, my - 13, mx + 10, my - 13, mx, my + 2);

    const sx = mx - cam.scrollX;
    const sy = wy(door.y) - cam.scrollY;
    const e = this.edge.clear();
    const inside =
      sx > VIEW.edgeSide &&
      sx < cam.width - VIEW.edgeSide &&
      sy > VIEW.edgeTop &&
      sy < cam.height - VIEW.edgeBottom;
    if (inside || hud.sheetOpen) return;
    const ex = Phaser.Math.Clamp(sx, VIEW.edgeSide, cam.width - VIEW.edgeSide);
    const ey = Phaser.Math.Clamp(sy, VIEW.edgeTop, cam.height - VIEW.edgeBottom);
    const a = Math.atan2(sy - ey, sx - ex);
    const tip = (r: number, da: number) => ({
      x: ex + Math.cos(a + da) * r,
      y: ey + Math.sin(a + da) * r,
    });
    const draw = (r: number, color: number) => {
      const p0 = tip(r, 0);
      const p1 = tip(r, 2.5);
      const p2 = tip(r, -2.5);
      e.fillStyle(color, 1).fillTriangle(p0.x, p0.y, p1.x, p1.y, p2.x, p2.y);
    };
    draw(20, COLORS.outline);
    draw(14, COLORS.accent);
  }

  private drawGround(): void {
    const g = this.add.graphics().setDepth(-2);
    g.fillStyle(0x23512b, 1).fillRect(0, 0, WORLD_W, VIEW.sky);
    g.fillStyle(GROUND.grass, 1).fillRect(0, VIEW.sky, WORLD_W, WORLD_H - VIEW.sky);
    g.fillStyle(GROUND.grassDark, 1).fillRect(0, WORLD_H, WORLD_W, VIEW.ground);
    // Scacchi d'erba: danno il senso del movimento anche lontano dagli edifici.
    g.fillStyle(GROUND.grassDark, 1);
    for (let x = 0; x < CITY.width; x += 4) {
      for (let y = 0; y < CITY.height; y += 4) {
        if ((x + y) % 8 === 0) g.fillRect(wx(x), wy(y + 4), wx(4), wy(y) - wy(y + 4));
      }
    }
    for (const r of ROADS) {
      g.fillStyle(GROUND.road, 1).fillRect(
        wx(r.x),
        wy(r.y + r.h),
        wx(r.w),
        wy(r.y) - wy(r.y + r.h),
      );
    }
    g.fillStyle(GROUND.roadLine, 0.8);
    for (const r of ROADS) {
      const vertical = r.h > r.w;
      const len = vertical ? r.h : r.w;
      for (let d = 1; d < len; d += 3) {
        if (vertical) g.fillRect(wx(r.x + r.w / 2) - 2, wy(r.y + d + 1.2), 4, wy(0) - wy(1.2));
        else g.fillRect(wx(r.x + d), wy(r.y + r.h / 2) - 2, wx(1.2), 4);
      }
    }
  }

  private sign(x: number, y: number, text: string, depth: number): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, text, {
        fontFamily: FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#1a1423',
        padding: { x: 5, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(depth);
  }

  /** Disegna un luogo e restituisce ciò che ha creato, per poterlo rifare quando cambia. */
  private drawPlace(
    p: PlaceDef,
    s: { wall: number; roof: number; door: number },
    wall: number,
    floors: number,
  ): Phaser.GameObjects.GameObject[] {
    const { x, y, w, h } = p.rect;
    const left = wx(x);
    const width = wx(w);
    const base = wy(y);
    const back = wy(y + h);
    const g = this.add.graphics().setDepth(base - 1);
    const cx = left + width / 2;

    if (wall === 0) {
      // Campetto: recinto basso, erba rasata, due porte.
      g.fillStyle(0x2f7a35, 1).fillRect(left, back, width, base - back);
      g.lineStyle(2, COLORS.line, 0.9).strokeRect(left + 6, back + 6, width - 12, base - back - 12);
      g.lineBetween(left + 6, (base + back) / 2, left + width - 6, (base + back) / 2);
      g.strokeCircle(cx, (base + back) / 2, 22);
      g.fillStyle(COLORS.post, 1);
      g.fillRect(cx - 26, back + 2, 52, 5).fillRect(cx - 26, base - 7, 52, 5);
      g.lineStyle(3, COLORS.outline, 1).strokeRect(left, back, width, base - back);
    } else {
      const rise = wall * VIEW.rise;
      g.fillStyle(0x000000, 0.22).fillRect(left + 6, base, width, 8);
      g.fillStyle(s.roof, 1).fillRect(left, back - rise, width, base - back);
      g.fillStyle(shade(s.roof, 0.8), 1).fillRect(left, back - rise, width, 6);
      g.fillStyle(s.wall, 1).fillRect(left, base - rise, width, rise);
      g.fillStyle(shade(s.wall, 0.82), 1).fillRect(left, base - 8, width, 8);
      // Finestre ai lati della porta, una fila per piano.
      const first = Math.max(10, (rise * 0.22) / floors);
      const step = (rise - first) / floors;
      const winH = Math.min(18, floors === 1 ? rise * 0.3 : step - 10);
      g.lineStyle(2, COLORS.outline, 1);
      for (let f = 0; f < floors; f++) {
        const winY = base - rise + first + f * step;
        for (const k of [0.2, 0.8]) {
          g.fillStyle(0x9fd3e6, 1).fillRect(left + width * k - 10, winY, 20, winH);
          g.strokeRect(left + width * k - 10, winY, 20, winH);
        }
      }
      const doorH = Math.min(30, rise - 8);
      g.fillStyle(s.door, 1).fillRect(cx - 11, base - doorH, 22, doorH);
      g.strokeRect(cx - 11, base - doorH, 22, doorH);
      g.lineStyle(3, COLORS.outline, 1);
      g.strokeRect(left, back - rise, width, base - back + rise);
      g.lineBetween(left, base - rise, left + width, base - rise);
    }

    const top = wall === 0 ? back : base - wall * VIEW.rise;
    const name = this.sign(cx, top + (wall === 0 ? -2 : 2), PLACE_TEXT[p.id], base - 0.5);
    name.setOrigin(0.5, 0);
    const lock = this.sign(cx, top - 2, CITY_TEXT.closedSign, base - 0.4).setColor('#ffd23f');
    this.locks.set(p.id, lock);
    return [g, name, lock];
  }

  /** L'auto comprata sta parcheggiata accanto a casa: si vede cosa si possiede. */
  private drawCar(car: CarLook | undefined): void {
    const g = this.carG.clear();
    if (!car) return;
    const len = wx(car.length);
    const x = wx(CAR_SPOT.x) - len / 2;
    const y = wy(CAR_SPOT.y);
    g.fillStyle(0x000000, 0.22).fillEllipse(x + len / 2, y, len + 10, 12);
    g.lineStyle(2, COLORS.outline, 1);
    if (car.length < 2) {
      // Motorino: due ruote, pedana, sella e manubrio.
      g.fillStyle(car.body, 1).fillRect(x + 6, y - 16, len - 12, 8);
      g.strokeRect(x + 6, y - 16, len - 12, 8);
      g.fillStyle(COLORS.outline, 1).fillRect(x + 8, y - 22, 14, 6);
      g.fillRect(x + len - 9, y - 30, 3, 16).fillRect(x + len - 14, y - 31, 12, 3);
    } else {
      g.fillStyle(car.body, 1).fillRect(x, y - 20, len, 14);
      g.strokeRect(x, y - 20, len, 14);
      g.fillStyle(shade(car.body, 0.8), 1).fillRect(x, y - 10, len, 4);
      const cab = len * 0.5;
      const low = car.length > 4 ? 9 : 13;
      g.fillStyle(0x9fd3e6, 1).fillRect(x + len * 0.22, y - 20 - low, cab, low);
      g.strokeRect(x + len * 0.22, y - 20 - low, cab, low);
    }
    for (const k of car.length < 2 ? [7, len - 7] : [len * 0.2, len * 0.8]) {
      g.fillStyle(COLORS.outline, 1).fillCircle(x + k, y - 6, 7);
      g.fillStyle(0x8a8a94, 1).fillCircle(x + k, y - 6, 3);
    }
  }

  private drawTree(t: Vec): void {
    const x = wx(t.x);
    const y = wy(t.y);
    const g = this.add.graphics().setDepth(y);
    g.fillStyle(0x000000, 0.22).fillEllipse(x, y, 34, 12);
    g.fillStyle(0x6b4a2f, 1).fillRect(x - 4, y - 22, 8, 22);
    g.fillStyle(COLORS.outline, 1).fillCircle(x, y - 38, 22);
    g.fillStyle(0x2f6f3a, 1).fillCircle(x, y - 38, 19);
    g.fillStyle(0x3f8a4b, 1).fillCircle(x - 5, y - 43, 10);
  }
}
