import Phaser from 'phaser';
import { PointerRouter, type Hotspots } from '../input/router';
import { createAction, step } from '../sim/action';
import { session } from '../game/session';
import {
  canPlay,
  effectiveSkills,
  finishDrill,
  finishMatch,
  skillCap,
  stageById,
  type DrillReport,
  type MatchReport,
} from '../sim/career/career';
import { PICKUP, SKILL_IDS, type SkillId, type StageDef } from '../sim/career/content';
import {
  advanceDrillTransition,
  createDrill,
  drillGates,
  drillSetup,
  GATE_RADIUS,
  recordTry,
  skipDrillTransition,
  startDrill,
  stepTry,
  successes,
  ticksLeft,
  type DrillState,
} from '../sim/career/drills';
import { matchParams } from '../sim/career/match';
import {
  advanceTransition,
  createChallenge,
  currentScenario,
  recordOutcome,
  skipTransition,
  startChallenge,
  summarize,
  type ChallengeState,
} from '../sim/challenge';
import { advanceClock } from '../sim/clock';
import { PARAMS, type Params } from '../sim/params';
import { passLaneBlocked } from '../sim/pass';
import type { ActionState, Kicker, Mover, Vec } from '../sim/types';
import { lerp } from '../sim/vec';
import { DRIBBLE_TEXT, UI_TEXT } from '../text/it';
import { frameName } from '../sprites/atlas';
import { ANCHOR_X, ANCHOR_Y, FRAME_H, FRAME_W, RUN_CYCLE_PX, type Gait } from '../sprites/figure';
import { DEFENDER_KIT, HOME_KIT, KEEPER_KIT, MATE_KIT, type Kit } from '../sprites/palette';
import { kitTexture } from '../sprites/shared';
import { playerKit, playerKitKey } from '../view/look';
import { initAnim, stepAnim, type AnimState, type KickView } from '../view/animator';
import { statusLine, type ButtonId, type Panel } from '../view/challengeView';
import { drillPanel, drillStatus } from '../view/drillView';
import { matchPanel } from '../view/matchView';
import { ballTrail, impactPuff, kickOrigin } from '../view/kickFx';
import { mateCue } from '../view/mateCue';
import { cameraFor, followX, mateTouchPoint, toScreen, type Camera } from '../view/projection';
import {
  COLORS,
  drawBall,
  drawBallTrail,
  drawBodyShadow,
  drawGoalBack,
  drawGoalFrame,
  drawImpactPuff,
  drawPitch,
} from './draw';

type FixedKey = 'player' | 'mate' | 'keeper';
type BodyKey = FixedKey | `def${number}`;
const KITS: Record<FixedKey, Kit> = { player: HOME_KIT, mate: MATE_KIT, keeper: KEEPER_KIT };
/** Sotto questa velocità (m/s) chi non ha un verso proprio guarda il suo riferimento. */
const NPC_TURN_SPEED = 0.5;

// Tanti difensori quanti ne ha la tappa più affollata; quelli in più restano nascosti.
const BODIES: BodyKey[] = ['player', 'mate', 'keeper', 'def0', 'def1', 'def2'];
const isDefender = (body: BodyKey): body is `def${number}` => body.startsWith('def');
const moverOf = (s: ActionState, body: BodyKey): Mover | undefined =>
  isDefender(body) ? s.defenders[Number(body.slice(3))] : s[body];
const DRIBBLE_NOTE_MS = 1000;
const STUNNED_ALPHA = 0.5;
const JOYSTICK_RADIUS = 60;
const MATE_HIT_RADIUS = 40;
const DRIBBLE_RADIUS = 48;
const TRAIL_FADE_MS = 300;
/** Segnale sul compagno: spessori dell'anello e misura dei segni, in pixel di schermo. */
const CUE = { hold: 4, windup: 7, tick: 9, arrow: 9 };
const TOP = -Math.PI / 2;
/** Un fotogramma più lungo di così (scheda in pausa) conta come questo, in ms. */
const MAX_FRAME_MS = 250;
const FONT = 'ui-monospace, Menlo, monospace';
/** Pannello della sfida: margini, spazi e pulsante in pixel; centro verticale in quota di schermo. */
const PANEL = { margin: 16, pad: 20, gap: 14, buttonW: 200, buttonH: 56, barH: 4 };
const PANEL_CENTER: Record<Panel['kind'], number> = {
  intro: 0.45,
  transition: 0.62,
  summary: 0.5,
  proposal: 0.45,
  final: 0.5,
};
/** Più pulsanti di così in un pannello non ce ne sono. */
const MAX_BUTTONS = 2;

type Rect = { x: number; y: number; w: number; h: number };
type Trail = { pts: { x: number; y: number; t: number }[]; endedAt?: number };

const speedOf = (s: ActionState): number => Math.hypot(s.ball.vel.x, s.ball.vel.y);
const lerpVec = (a: Vec, b: Vec, t: number): Vec => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});
const inRect = (r: Rect, x: number, y: number) =>
  x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

export class ActionScene extends Phaser.Scene {
  private cam!: Camera;
  private router!: PointerRouter;
  private prev!: ActionState;
  private cur!: ActionState;
  private acc = 0;
  /** Centro orizzontale della telecamera, in metri di campo. */
  private camX = 0;
  /** La tappa di carriera che si gioca e i suoi parametri. */
  private stage: StageDef = PICKUP;
  private params: Params = PARAMS;
  private challenge: ChallengeState = createChallenge();
  /** Premi della partita appena chiusa; c'è solo nel riepilogo. */
  private report: MatchReport | undefined;
  /** L'esercizio in corso: quando c'è, la scena non gioca una tappa. */
  private drill: DrillState | undefined;
  /** Porte del percorso già toccate nel tentativo. */
  private gate = 0;
  /** Tentativo deciso: la simulazione resta ferma anche senza un esito dell'azione. */
  private tryOver = false;
  private drillReport: DrillReport | undefined;
  private world!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Graphics;
  private dribbleLabel!: Phaser.GameObjects.Text;
  private dribbleNote!: Phaser.GameObjects.Text;
  private dribbleNoteUntil = 0;
  private statusLabel!: Phaser.GameObjects.Text;
  private panelTitle!: Phaser.GameObjects.Text;
  private panelLines!: Phaser.GameObjects.Text;
  private panelRows!: Phaser.GameObjects.Text;
  private panelHint!: Phaser.GameObjects.Text;
  private buttonLabels: Phaser.GameObjects.Text[] = [];
  /** Pulsante del pannello in vista; vuoto quando non ce n'è. */
  private buttons: { id: ButtonId; rect: Rect }[] = [];
  private trails = new Map<number, Trail>();
  /** Ultimo tiro: punto del contatto, potenza e istante, per sbuffo e scia. */
  private lastShot: { origin: Vec; power: number; at: number } | undefined;
  private lastPost: { origin: Vec; power: number; at: number } | undefined;
  /** Recupero del calcio che prosegue a esito deciso, per chi stava calciando. */
  private lateKick: Partial<Record<Kicker, KickView>> = {};
  private lateKickOf: Partial<Record<Kicker, ActionState>> = {};
  private matePx = { x: 0, y: 0 };
  /** Compagno fuori dallo schermo: il punto di tocco è un indicatore sul bordo. */
  private mateOffscreen = false;
  private shadows!: Phaser.GameObjects.Graphics;
  private goalFrame!: Phaser.GameObjects.Graphics;
  private ballG!: Phaser.GameObjects.Graphics;
  private sprites = {} as Record<BodyKey, Phaser.GameObjects.Image>;
  private poses = {} as Record<BodyKey, AnimState>;

  constructor() {
    super('action');
  }

  init(data: { stageId?: string; drill?: SkillId }): void {
    this.drill = data.drill && SKILL_IDS.includes(data.drill) ? createDrill(data.drill) : undefined;
    this.drillReport = undefined;
    const stage = data.stageId ? stageById(data.stageId) : undefined;
    // Una tappa non giocabile non dovrebbe arrivare qui: si ripiega sulla partitella.
    this.stage = stage && canPlay(session.career, stage.id) ? stage : PICKUP;
    // L'allenamento è uguale a ogni livello: il limite è il tetto, non il campo.
    this.params = this.drill ? PARAMS : matchParams(this.stage);
    this.challenge = createChallenge();
    this.report = undefined;
  }

  create(): void {
    this.cam = this.computeCamera();
    this.router = new PointerRouter(
      this.scale.width,
      this.cam,
      () => this.hotspots(),
      JOYSTICK_RADIUS,
    );
    this.world = this.add.graphics().setDepth(0);
    this.shadows = this.add.graphics().setDepth(1);
    this.goalFrame = this.add.graphics();
    this.ballG = this.add.graphics();
    for (const body of BODIES) {
      // In campo il giocatore porta le scarpe comprate; la maglia resta quella della squadra.
      const worn = session.career.equipped;
      const key = body === 'player' ? playerKitKey(worn, 'pitch') : `kit-${body}`;
      const kit =
        body === 'player' ? playerKit(worn, 'pitch') : isDefender(body) ? DEFENDER_KIT : KITS[body];
      kitTexture(this.textures, key, kit);
      this.sprites[body] = this.add
        .image(0, 0, key, frameName(initAnim().frame))
        .setOrigin(ANCHOR_X / FRAME_W, ANCHOR_Y / FRAME_H);
    }
    this.hud = this.add.graphics().setDepth(10);
    const label = (size: number) =>
      this.add
        .text(0, 0, '', {
          fontFamily: FONT,
          fontSize: `${size}px`,
          color: '#ffffff',
          fontStyle: 'bold',
        })
        .setDepth(11);
    this.dribbleLabel = label(12).setText(UI_TEXT.dribble).setOrigin(0.5);
    this.dribbleNote = label(14).setOrigin(0.5, 1).setVisible(false);
    this.statusLabel = label(13).setPosition(12, 14);
    const centred = (size: number, spacing: number) =>
      label(size).setOrigin(0.5, 0).setAlign('center').setLineSpacing(spacing);
    this.panelTitle = centred(22, 0);
    this.panelLines = centred(16, 8);
    this.panelRows = label(13).setLineSpacing(6);
    this.panelHint = centred(12, 0).setAlpha(0.6);
    this.buttonLabels = Array.from({ length: MAX_BUTTONS }, () =>
      label(18).setOrigin(0.5).setColor('#1a1423'),
    );
    this.startAction();
    this.layout();
    this.bindPointers();
    // Solo in sviluppo: le prove nel browser leggono esito e pose senza indovinarli dai pixel.
    if (import.meta.env.DEV) (window as unknown as { __action?: unknown }).__action = this;
    const onResize = () => {
      this.cam = this.computeCamera();
      this.router.resize(this.scale.width, this.cam);
      this.layout();
    };
    this.scale.on('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off('resize', onResize));
  }

  override update(_time: number, deltaMs: number): void {
    // Tempo di gioco limitato per fotogramma: una pausa lunga non manda avanti né l'azione né la transizione.
    // A pagina nascosta non scorre nulla, anche se il browser manda ancora qualche fotogramma.
    const ms = document.hidden ? 0 : Math.min(deltaMs, MAX_FRAME_MS);
    if (this.phase === 'transition') {
      if (this.drill) this.drill = advanceDrillTransition(this.drill, ms);
      else this.challenge = advanceTransition(this.challenge, ms, this.params);
      this.afterTransition();
    }
    const phase = this.phase;
    if (phase === 'action' || phase === 'transition') {
      const clock = advanceClock(this.acc, ms / 1000, this.params.dt, this.params.maxStepsPerFrame);
      this.acc = clock.acc;
      for (let i = 0; i < clock.steps; i++) {
        if (!this.frozen()) {
          this.simStep();
          this.checkTry();
        }
        // In transizione la simulazione è ferma ma il recupero del calcio si conclude.
        this.animate();
      }
      if (!this.drill && phase === 'action' && this.cur.outcome) this.endAction();
    }
    this.render(this.acc / this.params.dt);
  }

  /** La fase di ciò che si sta giocando: l'esercizio, se c'è, altrimenti la partita. */
  private get phase(): ChallengeState['phase'] {
    return this.drill ? this.drill.phase : this.challenge.phase;
  }

  private frozen(): boolean {
    return !!this.cur.outcome || this.tryOver;
  }

  /** Esercizio: il tentativo si chiude appena riesce o fallisce, e conta una volta sola. */
  private checkTry(): void {
    const d = this.drill;
    if (!d || d.phase !== 'action') return;
    const r = stepTry(d.skill, d.index, this.gate, this.cur);
    this.gate = r.gate;
    if (r.result === undefined) return;
    this.tryOver = true;
    this.drill = recordTry(d, r.result, this.params);
    this.prev = this.cur;
    this.router.releaseAll();
    this.trails.clear();
  }

  /** Dopo una transizione: azione successiva, oppure partita chiusa e premi incassati una volta. */
  private afterTransition(): void {
    if (this.phase === 'action') this.startAction();
    if (this.drill) {
      if (this.drill.phase !== 'summary' || this.drillReport) return;
      const done = finishDrill(session.career, this.drill.skill, successes(this.drill));
      this.drillReport = done.report;
      session.set(done.career);
      return;
    }
    if (this.challenge.phase !== 'summary' || this.report) return;
    const s = summarize(this.challenge, this.params);
    const done = finishMatch(session.career, this.stage.id, {
      goals: s.points,
      assists: s.assists,
    });
    if (!done) return;
    this.report = done.report;
    session.set(done.career);
  }

  private simStep(): void {
    this.prev = this.cur;
    this.cur = step(this.cur, this.router.takeTickInput(), this.params);
    for (const e of this.cur.events) {
      if (e.type === 'shot') this.noteShot(this.cur, e.by);
      if (e.type === 'post') {
        this.noteBounce(this.cur, speedOf(this.cur) / this.params.rebound.postRestitution);
      }
      if (e.type === 'parry') this.noteBounce(this.cur, e.speed);
      if (e.type === 'tackle' && e.speed !== undefined) this.noteBounce(this.cur, e.speed);
      if (e.type !== 'dribble') continue;
      this.dribbleNote
        .setText(DRIBBLE_TEXT[e.result])
        .setColor(e.result === 'beaten' ? '#ffd23f' : '#ffffff');
      this.dribbleNoteUntil = performance.now() + DRIBBLE_NOTE_MS;
    }
  }

  /** L'esito va alla sfida una volta sola; le dita ancora giù non valgono per l'azione dopo. */
  private endAction(): void {
    this.challenge = recordOutcome(this.challenge, this.cur.outcome!, this.params);
    this.prev = this.cur;
    this.router.releaseAll();
    this.trails.clear();
  }

  /** Azione dello scenario corrente da capo: simulazione, camera, animazioni, effetti, input. */
  private startAction(): void {
    const setup = this.drill
      ? drillSetup(this.drill.skill, this.drill.index)
      : currentScenario(this.challenge, this.params).setup;
    this.cur = createAction(setup, effectiveSkills(session.career), this.params);
    this.prev = this.cur;
    this.gate = 0;
    this.tryOver = false;
    this.acc = 0;
    this.camX = 0;
    this.router.releaseAll();
    this.trails.clear();
    this.lastShot = undefined;
    this.lastPost = undefined;
    this.lateKick = {};
    this.lateKickOf = {};
    this.dribbleNoteUntil = 0;
    for (const body of BODIES) this.poses[body] = this.animStep(initAnim(), body);
  }

  /** Pixel di schermo per pixel di disegno: lo sprite resta nitido a ogni scala. */
  private pixelScale(): number {
    return Math.max(1, Math.round(this.cam.scale / 16));
  }

  /** Verso da fermi: giocatore e compagno hanno il loro, il portiere guarda il campo, il difensore la palla. */
  private restFacing(body: BodyKey, s: ActionState): Vec {
    if (body === 'player') return s.player.facing;
    if (body === 'keeper') return { x: 0, y: -1 };
    if (isDefender(body)) {
      const d = moverOf(s, body)?.pos ?? s.ball.pos;
      return { x: s.ball.pos.x - d.x, y: s.ball.pos.y - d.y };
    }
    return s.mate.facing;
  }

  /** Il gesto in corso nella simulazione, nella forma che l'animazione sa leggere. */
  private liveKick(s: ActionState, by: Kicker): KickView | undefined {
    if (by === 'player') {
      const k = s.player.kick;
      return (
        k && {
          phase: k.phase,
          ticksLeft: k.ticksLeft,
          total: k.total,
          ...(k.kind === 'shot' ? { shot: { power: k.shot.power } } : {}),
        }
      );
    }
    const k = s.mate.kick;
    return (
      k && { phase: k.phase, ticksLeft: k.ticksLeft, total: k.total, shot: { power: k.power } }
    );
  }

  /**
   * A esito deciso la simulazione si ferma: il recupero del calcio prosegue qui,
   * così il contatto si vede anche quando il tiro viene fermato subito.
   */
  private kickView(s: ActionState, by: Kicker): KickView | undefined {
    if (!s.outcome) {
      delete this.lateKickOf[by];
      return this.liveKick(s, by);
    }
    const late = this.lateKick[by];
    if (this.lateKickOf[by] !== s) {
      this.lateKickOf[by] = s;
      const k = this.liveKick(s, by);
      if (k?.phase === 'recover') this.lateKick[by] = k;
      else delete this.lateKick[by];
    } else if (late) {
      late.ticksLeft -= 1;
      if (late.ticksLeft <= 0) delete this.lateKick[by];
    }
    return this.lateKick[by];
  }

  /** Nel tick del tiro la palla ha già volato o è già stata fermata: il contatto è al piede. */
  private noteShot(s: ActionState, by: Kicker): void {
    this.lastShot = {
      origin: kickOrigin(s, this.params, by),
      power: this.liveKick(s, by)?.shot?.power ?? 0,
      at: performance.now(),
    };
  }

  /**
   * Sbuffo nel punto dell'urto (palo o respinta del portiere), grande quanto la velocità d'impatto.
   * Nel tick dell'evento la palla è ferma su quel punto con la velocità già riflessa.
   */
  private noteBounce(s: ActionState, hitSpeed: number): void {
    this.lastPost = {
      origin: { ...s.ball.pos },
      power: hitSpeed / this.params.shot.maxSpeed,
      at: performance.now(),
    };
  }

  private animStep(a: AnimState, body: BodyKey): AnimState {
    const s = this.cur;
    // A esito deciso la simulazione è congelata: la velocità residua non deve far correre sul posto.
    const vel = (!this.frozen() && moverOf(s, body)?.vel) || { x: 0, y: 0 };
    const facing =
      body !== 'player' && Math.hypot(vel.x, vel.y) > NPC_TURN_SPEED
        ? vel
        : this.restFacing(body, s);
    // Metri di campo per ciclo: la falcata disegnata coincide con lo spostamento reale.
    const m = this.pixelScale() / this.cam.scale;
    const cycle: Record<Gait, number> = { jog: RUN_CYCLE_PX.jog * m, run: RUN_CYCLE_PX.run * m };
    // Il gesto del calcio si legge dalla simulazione, così il contatto cade nel tick giusto.
    const kick = body === 'player' || body === 'mate' ? this.kickView(s, body) : undefined;
    return stepAnim(a, kick ? { vel, facing, kick } : { vel, facing }, this.params.dt, cycle);
  }

  private animate(): void {
    for (const body of BODIES) this.poses[body] = this.animStep(this.poses[body]!, body);
  }

  private computeCamera(): Camera {
    return cameraFor(this.scale.width, this.scale.height);
  }

  private hotspots(): Hotspots {
    return {
      dribbleButton: this.dribbleButton(),
      mate: this.matePx,
      mateHitRadius: MATE_HIT_RADIUS,
    };
  }

  private dribbleButton() {
    return { x: this.scale.width - 72, y: this.scale.height - 96, r: DRIBBLE_RADIUS };
  }

  private layout(): void {
    const w = this.scale.width;
    const b = this.dribbleButton();
    this.dribbleLabel.setPosition(b.x, b.y);
    const wrap = w - 2 * (PANEL.margin + PANEL.pad);
    for (const t of [this.panelTitle, this.panelLines, this.panelRows, this.panelHint]) {
      t.setWordWrapWidth(wrap);
    }
    this.statusLabel.setWordWrapWidth(w - 24);
  }

  /** Eventi nativi: servono pointerId stabile e pointercancel, che il sistema di input di Phaser non espone. */
  private bindPointers(): void {
    const canvas = this.game.canvas;
    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      const p = local(e);
      if (this.handleUiTap(p.x, p.y)) return;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Il puntatore può essere già sparito: senza cattura si perde solo il move fuori dal canvas.
      }
      this.router.down(e.pointerId, p.x, p.y, e.timeStamp);
      if (p.x >= this.scale.width / 2 && !this.isOnDribble(p.x, p.y)) {
        this.trails.set(e.pointerId, { pts: [{ ...p, t: e.timeStamp }] });
      }
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      this.router.move(e.pointerId, p.x, p.y, e.timeStamp);
      const tr = this.trails.get(e.pointerId);
      if (tr && tr.endedAt === undefined) tr.pts.push({ ...p, t: e.timeStamp });
    };
    const onUp = (e: PointerEvent) => {
      const p = local(e);
      this.router.up(e.pointerId, p.x, p.y, e.timeStamp);
      const tr = this.trails.get(e.pointerId);
      if (tr) {
        tr.pts.push({ ...p, t: e.timeStamp });
        tr.endedAt = performance.now();
        // La scia resta visibile anche se lo stesso id viene riusato subito.
        this.trails.delete(e.pointerId);
        this.trails.set(-performance.now(), tr);
      }
    };
    const onCancel = (e: PointerEvent) => {
      this.router.cancel(e.pointerId);
      this.trails.delete(e.pointerId);
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onCancel);
    const onMenu = (e: Event) => e.preventDefault();
    canvas.addEventListener('contextmenu', onMenu);
    // Pagina nascosta o senza focus: i rilasci delle dita possono non arrivare mai.
    const onInterrupt = () => {
      this.router.releaseAll();
      this.trails.clear();
    };
    const onVisibility = () => {
      if (document.hidden) onInterrupt();
    };
    window.addEventListener('blur', onInterrupt);
    window.addEventListener('pagehide', onInterrupt);
    document.addEventListener('visibilitychange', onVisibility);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('blur', onInterrupt);
      window.removeEventListener('pagehide', onInterrupt);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onCancel);
      canvas.removeEventListener('contextmenu', onMenu);
    });
  }

  private isOnDribble(x: number, y: number): boolean {
    const b = this.dribbleButton();
    return Math.hypot(x - b.x, y - b.y) <= b.r;
  }

  /**
   * Fuori dall'azione ogni tocco è del pannello e non arriva mai ai comandi di gioco:
   * quello che salta la transizione non diventa movimento né tiro.
   */
  private handleUiTap(x: number, y: number): boolean {
    const c = this.challenge;
    const d = this.drill;
    if (this.phase === 'action') return false;
    if (this.phase === 'transition') {
      if (d) this.drill = skipDrillTransition(d);
      else this.challenge = skipTransition(c, this.params);
      this.afterTransition();
      return true;
    }
    const tapped = this.buttons.find((b) => inRect(b.rect, x, y))?.id;
    if (tapped === 'back') {
      // La scena della trama viene prima della città: la tappa resta vinta comunque.
      this.scene.start(session.career.story.pending ? 'story' : 'city');
    } else if (tapped === 'start') {
      if (d) this.drill = startDrill(d);
      else this.challenge = startChallenge(c);
      this.startAction();
    } else if (tapped === 'again') {
      // Con una scena in sospeso non si gioca: prima la scena, poi la città.
      if (!d && session.career.story.pending) this.scene.start('story');
      // La tappa appena giocata resta giocabile: vinta si rigioca, persa si riprova.
      else this.scene.restart(d ? { drill: d.skill } : { stageId: this.stage.id });
    }
    return true;
  }

  /** Scrive e impila i testi del pannello; restituisce il rettangolo dello sfondo. */
  private placePanel(panel: Panel | undefined): Rect | undefined {
    const texts = [this.panelTitle, this.panelLines, this.panelRows, this.panelHint];
    this.buttons = [];
    if (!panel) {
      for (const t of [...texts, ...this.buttonLabels]) t.setVisible(false);
      return undefined;
    }
    const w = this.scale.width;
    const h = this.scale.height;
    const gold = panel.kind === 'transition' ? panel.goal : 'won' in panel && panel.won;
    this.panelTitle.setText(panel.title).setColor(gold ? '#ffd23f' : '#ffffff');
    this.panelLines.setText(panel.lines.join('\n'));
    this.panelRows.setText('rows' in panel ? panel.rows.join('\n') : '');
    this.panelHint.setText(panel.kind === 'transition' ? panel.hint : '');
    const buttons = 'buttons' in panel ? panel.buttons.slice(0, MAX_BUTTONS) : [];
    const shown = texts.filter((t) => t.text.length > 0);
    const height =
      2 * PANEL.pad +
      shown.reduce((sum, t) => sum + t.height, 0) +
      PANEL.gap * (shown.length - 1) +
      buttons.length * (PANEL.gap + PANEL.buttonH);
    const top = Math.max(PANEL.margin, Math.round(h * PANEL_CENTER[panel.kind] - height / 2));
    let y = top + PANEL.pad;
    for (const t of texts) {
      t.setVisible(t.text.length > 0);
      if (!t.visible) continue;
      t.setPosition(t === this.panelRows ? PANEL.margin + PANEL.pad : w / 2, y);
      y += t.height + PANEL.gap;
    }
    this.buttonLabels.forEach((t, i) => {
      const b = buttons[i];
      t.setVisible(!!b);
      if (!b) return;
      t.setText(b.label).setPosition(w / 2, y + PANEL.buttonH / 2);
      // Un'etichetta lunga allarga il suo pulsante.
      const bw = Math.max(PANEL.buttonW, t.width + 2 * PANEL.pad);
      this.buttons.push({ id: b.id, rect: { x: w / 2 - bw / 2, y, w: bw, h: PANEL.buttonH } });
      y += PANEL.buttonH + PANEL.gap;
    });
    return { x: PANEL.margin, y: top, w: w - 2 * PANEL.margin, h: height };
  }

  private render(alpha: number): void {
    const g = this.world;
    const f = this.params.field;
    // La telecamera segue il giocatore in orizzontale; la profondità mostra già tutto il campo.
    const w = this.scale.width;
    const px = lerp(this.prev.player.pos.x, this.cur.player.pos.x, alpha);
    this.camX = followX(this.camX, px, w / (2 * this.cam.scale), f);
    this.cam.originX = Math.round(w / 2 - this.camX * this.cam.scale);
    const cam = this.cam;
    g.clear();
    drawPitch(g, cam, f.halfWidth, f.goalLineY);
    drawGoalBack(g, cam, f.goalHalfWidth, f.goalLineY);
    this.drawGates(g);

    const a = this.prev;
    const b = this.cur;
    // Chi non è in questa azione (il secondo difensore nella prima sfida) non ha posizione.
    const at = {} as Record<BodyKey, Vec | undefined>;
    for (const body of BODIES) {
      const from = moverOf(a, body);
      const to = moverOf(b, body);
      at[body] = from && to ? lerpVec(from.pos, to.pos, alpha) : undefined;
    }
    const player = at.player!;
    const mate = at.mate!;
    const ball = lerpVec(a.ball.pos, b.ball.pos, alpha);
    const m = toScreen(mate, cam);
    const touch = mateTouchPoint({ x: m.x, y: m.y - cam.scale }, w, MATE_HIT_RADIUS + 8);
    this.matePx = { x: touch.x, y: touch.y };
    this.mateOffscreen = touch.offscreen;

    // Profondità: più vicino alla telecamera (y di campo minore) = disegnato sopra.
    const depthOf = (y: number) => 2 + (100 - y) / 200;
    this.goalFrame.clear().setDepth(depthOf(f.goalLineY + 0.01));
    drawGoalFrame(this.goalFrame, cam, f.goalHalfWidth, f.goalLineY);
    this.ballG.clear().setDepth(depthOf(ball.y - 0.05));
    const shot = this.lastShot;
    if (shot) {
      const puff = impactPuff(shot.power, performance.now() - shot.at);
      if (puff) drawImpactPuff(this.ballG, cam, shot.origin, puff.radius, puff.alpha);
      // La scia accompagna solo la palla in volo: a esito deciso la palla è ferma.
      const trail =
        b.ball.shot && !b.outcome ? ballTrail(shot.origin, ball, shot.power) : undefined;
      if (trail) drawBallTrail(this.ballG, cam, trail.tail, ball, trail.width);
    }
    const post = this.lastPost;
    const postPuff = post && impactPuff(post.power, performance.now() - post.at);
    if (post && postPuff) {
      drawImpactPuff(this.ballG, cam, post.origin, postPuff.radius, postPuff.alpha);
    }
    drawBall(this.ballG, cam, ball);

    const k = this.pixelScale();
    this.shadows.clear();
    for (const body of BODIES) {
      const pos = at[body];
      this.sprites[body]!.setVisible(!!pos);
      if (!pos) continue;
      const p = toScreen(pos, cam);
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      drawBodyShadow(this.shadows, x, y, k);
      this.sprites[body]!.setFrame(frameName(this.poses[body]!.frame))
        .setScale(k)
        .setPosition(x, y)
        .setDepth(depthOf(pos.y))
        // Il difensore saltato resta fermo e sbiadito finché non si riprende.
        .setAlpha(
          isDefender(body) && b.defenders[Number(body.slice(3))]!.stunnedTicks > 0
            ? STUNNED_ALPHA
            : 1,
        );
    }

    const head = toScreen(player, cam);
    this.dribbleNote
      .setVisible(performance.now() < this.dribbleNoteUntil)
      .setPosition(Math.round(head.x), Math.round(head.y - cam.scale * 2.4));

    this.renderHud();
  }

  /** Porte del percorso, sull'erba: piena quella fatta, gialla la prossima, tenui le altre. */
  private drawGates(g: Phaser.GameObjects.Graphics): void {
    const d = this.drill;
    if (!d || d.phase === 'intro' || d.phase === 'summary') return;
    const cam = this.cam;
    drillGates(d.skill, d.index).forEach((gate, i) => {
      const p = toScreen(gate, cam);
      const w = 2 * GATE_RADIUS * cam.scale;
      const h = w * cam.vScale;
      if (i < this.gate) {
        g.fillStyle(COLORS.ui, 0.28);
        g.fillEllipse(p.x, p.y, w, h);
        return;
      }
      const next = i === this.gate;
      g.fillStyle(next ? COLORS.accent : COLORS.ui, next ? 0.22 : 0.06);
      g.fillEllipse(p.x, p.y, w, h);
      g.lineStyle(next ? 4 : 2, next ? COLORS.accent : COLORS.ui, next ? 0.95 : 0.4);
      g.strokeEllipse(p.x, p.y, w, h);
    });
  }

  /**
   * Segnale sul cerchio di tocco del compagno, uguale in campo e sull'indicatore al bordo.
   * Giallo appena richiamato; arco che si chiude nel controllo; tacche ferme se aspetta una linea;
   * arco spesso con freccia verso la porta mentre prepara il tiro.
   */
  private drawMateCue(x: number, y: number): void {
    const cue = mateCue(this.cur, this.params);
    if (!cue) return;
    const h = this.hud;
    const r = MATE_HIT_RADIUS;
    const color = cue.kind !== 'windup' && cue.recalled ? COLORS.accent : COLORS.ui;
    const arc = (width: number, progress: number) => {
      h.lineStyle(width, color, 0.95);
      h.beginPath();
      h.arc(x, y, r, TOP, TOP + Math.PI * 2 * Math.min(1, Math.max(progress, 0.02)));
      h.strokePath();
    };
    if (cue.kind === 'incoming') {
      if (!cue.recalled) return;
      h.lineStyle(CUE.hold, color, 0.95);
      h.strokeCircle(x, y, r);
    } else if (cue.kind === 'hold') {
      arc(CUE.hold, cue.progress);
    } else if (cue.kind === 'wait') {
      h.lineStyle(CUE.hold, color, 0.95);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        h.lineBetween(
          x + dx * (r - CUE.tick),
          y + dy * (r - CUE.tick),
          x + dx * (r + CUE.tick),
          y + dy * (r + CUE.tick),
        );
      }
    } else {
      arc(CUE.windup, cue.progress);
      const top = y - r - CUE.windup;
      h.fillStyle(color, 0.95);
      h.fillTriangle(x, top - CUE.arrow * 1.4, x - CUE.arrow, top, x + CUE.arrow, top);
    }
  }

  private statusText(): string {
    const d = this.drill;
    if (!d) return statusLine(this.challenge, this.params);
    const left = ticksLeft(d.skill, d.index, this.cur);
    const gates = drillGates(d.skill, d.index).length;
    return drillStatus(
      d,
      left === undefined ? undefined : { gate: this.gate, gates, ticksLeft: left },
      this.params,
    );
  }

  private panel(): Panel | undefined {
    const c = session.career;
    const d = this.drill;
    if (!d) return matchPanel(this.stage, this.challenge, c, this.report, this.params);
    return drillPanel(d, c.skills[d.skill], skillCap(c), this.drillReport);
  }

  private renderHud(): void {
    const h = this.hud;
    h.clear();
    const now = performance.now();

    // Linea di passaggio: tenue se libera, rossa se un difensore è già sulla traiettoria.
    const c = this.cur;
    const phase = this.phase;
    const playing = phase === 'action';
    if (playing && c.ball.owner === 'player' && !c.player.kick && !c.outcome) {
      const blocked = passLaneBlocked(c, c.ball.pos, c.mate.pos, this.params);
      const from = toScreen(c.ball.pos, this.cam);
      const to = toScreen(c.mate.pos, this.cam);
      h.lineStyle(2, blocked ? COLORS.danger : COLORS.ui, blocked ? 0.7 : 0.18);
      h.lineBetween(from.x, from.y, to.x, to.y);
    }

    // Area di tocco del compagno.
    const mp = this.matePx;
    if (!playing) {
      // Fuori dall'azione il compagno non si tocca: nessuna area, nessun segnale.
    } else if (this.mateOffscreen) {
      // Indicatore pieno con freccia verso il compagno: si distingue dall'area dello swipe.
      const dir = mp.x < this.scale.width / 2 ? -1 : 1;
      h.fillStyle(COLORS.outline, 0.85);
      h.fillCircle(mp.x, mp.y, MATE_HIT_RADIUS);
      h.lineStyle(3, COLORS.ui, 0.9);
      h.strokeCircle(mp.x, mp.y, MATE_HIT_RADIUS);
      h.fillStyle(COLORS.ui, 0.95);
      h.fillTriangle(mp.x + dir * 20, mp.y, mp.x - dir * 8, mp.y - 16, mp.x - dir * 8, mp.y + 16);
    } else {
      h.lineStyle(2, COLORS.ui, 0.35);
      h.strokeCircle(mp.x, mp.y, MATE_HIT_RADIUS);
    }
    if (playing) this.drawMateCue(mp.x, mp.y);

    // Fantasma del joystick dove poggia il pollice.
    const j = this.router.joystick();
    if (j) {
      const dx = j.current.x - j.origin.x;
      const dy = j.current.y - j.origin.y;
      const l = Math.hypot(dx, dy);
      const k = l > JOYSTICK_RADIUS ? JOYSTICK_RADIUS / l : 1;
      h.fillStyle(COLORS.ui, 0.12);
      h.fillCircle(j.origin.x, j.origin.y, JOYSTICK_RADIUS);
      h.lineStyle(2, COLORS.ui, 0.4);
      h.strokeCircle(j.origin.x, j.origin.y, JOYSTICK_RADIUS);
      h.fillStyle(COLORS.ui, 0.55);
      h.fillCircle(j.origin.x + dx * k, j.origin.y + dy * k, 24);
    }

    // Scia dello swipe: spessore e colore crescono con la velocità del dito.
    for (const [id, tr] of this.trails) {
      const age = tr.endedAt === undefined ? 0 : now - tr.endedAt;
      if (age > TRAIL_FADE_MS) {
        this.trails.delete(id);
        continue;
      }
      const fade = 1 - age / TRAIL_FADE_MS;
      for (let i = 1; i < tr.pts.length; i++) {
        const p = tr.pts[i - 1]!;
        const q = tr.pts[i]!;
        const v = Math.hypot(q.x - p.x, q.y - p.y) / Math.max(q.t - p.t, 1);
        const intensity = Math.min(1, v / 2.5);
        h.lineStyle(3 + intensity * 7, intensity > 0.6 ? COLORS.accent : COLORS.ui, 0.75 * fade);
        h.lineBetween(p.x, p.y, q.x, q.y);
      }
    }

    // Pulsante dribbling: solo mentre si gioca.
    this.dribbleLabel.setVisible(playing);
    if (playing) {
      const d = this.dribbleButton();
      h.fillStyle(COLORS.outline, 0.45);
      h.fillCircle(d.x, d.y, d.r);
      h.lineStyle(3, COLORS.ui, 0.8);
      h.strokeCircle(d.x, d.y, d.r);
    }

    // Riga di stato dell'azione in corso.
    this.statusLabel.setVisible(playing);
    if (playing) {
      this.statusLabel.setText(this.statusText());
      h.fillStyle(COLORS.outline, 0.55);
      h.fillRoundedRect(6, 6, this.statusLabel.width + 12, this.statusLabel.height + 16, 8);
    }

    // Pannello della fase: presentazione, transizione o riepilogo.
    const box = this.placePanel(this.panel());
    if (!box) return;
    h.fillStyle(COLORS.outline, phase === 'summary' ? 0.94 : 0.85);
    h.fillRoundedRect(box.x, box.y, box.w, box.h, 12);
    if (phase === 'transition') {
      const left =
        (this.drill ?? this.challenge).transitionMsLeft / this.params.challenge.transitionMs;
      h.fillStyle(COLORS.ui, 0.5);
      h.fillRect(box.x + 12, box.y + box.h - 10, (box.w - 24) * left, PANEL.barH);
    }
    h.fillStyle(COLORS.accent, 1);
    for (const { rect: r } of this.buttons) h.fillRoundedRect(r.x, r.y, r.w, r.h, 10);
  }
}
