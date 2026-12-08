import Phaser from 'phaser';
import { session } from '../game/session';
import { director } from '../pixel/director';
import { ROOM_H, ROOM_W, ROOM_ZOOM } from '../pixel/rooms';
import type { CareerState } from '../sim/career/career';
import { answerScene, sceneById, type StoryOutcome } from '../sim/career/story';
import type { SceneDef } from '../sim/career/story-content';
import { storyUi } from '../ui/story';
import { nextStep, storyPanel, type StoryPanel, type StoryStep } from '../view/storyView';
import { stage, trackSign, type Staging } from './staging';

/** Fuori dalla stanza: lo stesso inchiostro dei pannelli, la stanza sembra un riquadro. */
const BACKDROP = 0x0b0f14;
const FRAME_LINE = 0x4c3f5e;
/** Zoom minimo: sotto, i busti diventano illeggibili. */
const MIN_ZOOM = 2;
/** Spazio libero minimo sopra e sotto la stanza, in pixel CSS. */
const AIR = 16;
/** Quota minima della larghezza della stanza che deve restare a schermo. */
const MIN_SHOWN = 0.8;

/** La scena della trama dopo una tappa chiave: stanza in pixel art, battute e scelta nel DOM. */
export class StoryScene extends Phaser.Scene {
  private def!: SceneDef;
  private step: StoryStep = 'open';
  private outcome: StoryOutcome | undefined;
  /** La carriera scritta dopo la risposta: il suo arrivo non chiude la scena. */
  private answered: CareerState | undefined;
  private staging: Staging | undefined;
  private zoom = ROOM_ZOOM;

  constructor() {
    super('story');
  }

  create(): void {
    const id = session.career.story.pending;
    const def = id && sceneById(id);
    if (!def) {
      this.scene.start('city');
      return;
    }
    this.def = def;
    this.step = 'open';
    this.outcome = undefined;
    this.answered = undefined;
    this.staging = undefined;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cam = this.cameras.main;
    cam.setBackgroundColor(BACKDROP).setRoundPixels(true);
    this.frameRoom();
    this.layout();
    const tools = director(this, still, trackSign, () => this.zoom);
    // La regia è decorazione: se fallisce, la scena resta giocabile con il solo pannello.
    this.safely(() => {
      this.staging = stage(this, def.id, tools, still);
    });

    storyUi.onNext = () => this.next();
    storyUi.onChoose = (i) => this.choose(i);
    storyUi.onDone = () => this.scene.start('city');
    this.show();

    const stop = session.onChange((c) => {
      // Carriera nuova o scena sparita senza risposta da qui: si torna in città.
      if (c !== this.answered && !c.story.pending) this.scene.start('city');
    });
    const onResize = () => this.layout();
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stop();
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      storyUi.hide();
      storyUi.onNext = () => {};
      storyUi.onChoose = () => {};
      storyUi.onDone = () => {};
      if (import.meta.env.DEV) delete (window as unknown as { __story?: unknown }).__story;
    });
  }

  private panel(step: StoryStep, outcome?: StoryOutcome): StoryPanel {
    return storyPanel(this.def, session.career.story, step, outcome);
  }

  private show(): void {
    storyUi.show(this.panel(this.step, this.outcome));
    if (import.meta.env.DEV)
      (window as unknown as { __story?: unknown }).__story = {
        step: this.step,
        sceneId: this.def.id,
        // Per le prove nel browser: quanti segni di scena («!», lampi, scritte) sono a schermo.
        signs: () => this.children.list.filter((o) => o.name === 'story-sign').length,
      };
  }

  private next(): void {
    const n = nextStep(this.def, this.step);
    if (!n || n === 'react') return;
    this.step = n;
    this.show();
    if (n === 'choose') this.safely(() => this.staging?.gag());
    else this.safely(() => this.staging?.speak(n));
  }

  private choose(index: number): void {
    if (this.step !== 'choose') return;
    const r = answerScene(session.career, index);
    if (!r) return;
    this.step = 'react';
    this.outcome = r.outcome;
    this.answered = r.career;
    session.set(r.career);
    this.safely(() => this.staging?.react(index));
    this.show();
  }

  /**
   * Zoom e posizione della stanza: si misura lo spazio libero più stretto fra tutti i pannelli
   * della scena, così la stanza non salta fra un passo e l'altro.
   */
  private layout(): void {
    const story = session.career.story;
    const steps: StoryStep[] = ['open', 'choose'];
    if (nextStep(this.def, 'open') === 'second') steps.push('second');
    const panels = steps.map((s) => storyPanel(this.def, story, s));
    // Le tre reazioni possibili, calcolate senza toccare la carriera.
    for (let i = 0; i < 3; i++) {
      const r = answerScene(session.career, i);
      if (r) panels.push(storyPanel(this.def, story, 'react', r.outcome));
    }
    if (this.outcome) panels.push(this.panel('react', this.outcome));
    const gap = storyUi.measure(panels);

    const room = gap.bottom - gap.top;
    const width = this.scale.width;
    // Uno zoom regge se la stanza sta in altezza con un po' d'aria e se ai lati si perde poco.
    const fits = (z: number) => ROOM_H * z + AIR <= room && width >= ROOM_W * z * MIN_SHOWN;
    let zoom = ROOM_ZOOM;
    while (zoom > MIN_ZOOM && !fits(zoom)) zoom--;
    this.zoom = zoom;
    const cam = this.cameras.main;
    cam.setZoom(zoom);
    const shown = ROOM_H * zoom;
    let mid = (gap.top + gap.bottom) / 2;
    if (shown + AIR <= room) {
      // Stanza subito sotto il titolo, scheda subito sotto la stanza: un solo vuoto, in fondo.
      storyUi.reserve(shown + AIR);
      mid = gap.top + AIR / 2 + shown / 2;
    }
    cam.centerOn(ROOM_W / 2, ROOM_H / 2 + (cam.height / 2 - mid) / zoom);
  }

  /** Passe-partout attorno alla stanza: chi entra da fuori o sporge non si vede oltre il bordo. */
  private frameRoom(): void {
    const big = 2000;
    const add = (x: number, y: number, w: number, h: number) =>
      this.add.rectangle(x, y, w, h, BACKDROP).setOrigin(0).setDepth(990);
    add(-big, -big, big * 2 + ROOM_W, big);
    add(-big, ROOM_H, big * 2 + ROOM_W, big);
    add(-big, 0, big, ROOM_H);
    add(ROOM_W, 0, big, ROOM_H);
    this.add
      .rectangle(-1, -1, ROOM_W + 2, ROOM_H + 2)
      .setOrigin(0)
      .setStrokeStyle(1, FRAME_LINE)
      .setDepth(991);
  }

  private safely(fn: () => void): void {
    try {
      fn();
    } catch (e) {
      console.error(e);
    }
  }
}
