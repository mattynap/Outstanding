import type Phaser from 'phaser';
import type { director } from '../../pixel/director';
import { SKINS, textTexture } from '../../pixel/pixel-art';
import {
  BUST_H,
  BUST_W,
  RAISED_HAND,
  bustFrame,
  ensureBust,
  type BustFrame,
  type BustLook,
} from '../../pixel/pixel-people';
import { ROOM_H, ROOM_W, ensurePlace } from '../../pixel/rooms';
import type { PlaceKind } from '../../sim/career/story-content';
import { HOME_KIT } from '../../sprites/palette';
import type { StoryStep } from '../../view/storyView';

export type Tools = ReturnType<typeof director>;
export type Sprite = Phaser.GameObjects.Sprite;
export type Image = Phaser.GameObjects.Image;

export interface Staging {
  /** Battuta in corso: chi parla muove la bocca. */
  speak(step: StoryStep): void;
  /** All'ingresso nella scelta: l'oggetto della gag si anima. */
  gag(): void;
  /** Il gesto dei personaggi dopo la risposta. */
  react(choice: number): void;
}

/** Nome dato alle scritte del regista: a ogni passo nuovo quelle vecchie spariscono. */
const SIGN = 'story-sign';
/** Da passare a `director`: marca le scritte perché la regia le possa togliere. */
export const trackSign = <T extends Phaser.GameObjects.GameObject>(o: T): T => o.setName(SIGN);

/** Colore di casa: la maglia della squadra del giocatore in partita. */
export const OURS = parseInt(HOME_KIT.shirt[1].slice(1), 16);
export const GOLD = 0xf2c555;

/** Comparse senza nome: il cronista del giornalino e il custode del campo. */
export const REPORTER: BustLook = {
  skin: SKINS[3],
  hair: 0x2a1c15,
  top: 0x6b6f78,
  outfit: 'suit',
  tie: 0x2f5d8a,
  hairStyle: 'side',
};
export const KEEPER: BustLook = {
  skin: SKINS[1],
  hair: 0xd9d4cc,
  top: 0x4a6b3a,
  outfit: 'tracksuit',
  hairStyle: 'short',
};

export interface Actor {
  sprite: Sprite;
  key: string;
}

/** Animazioni in più rispetto a quelle dei busti: ballo e parlare col braccio alzato. */
const EXTRA: Record<'dance' | 'speakUp', { frames: BustFrame[]; rate: number }> = {
  dance: { frames: ['shout', 'smile'], rate: 4 },
  // Chi tiene in mano campanella, foglio o pendolino parla senza abbassare il braccio.
  speakUp: { frames: ['hold', 'ring', 'hold', 'hold'], rate: 5 },
};

/**
 * Strumenti comuni alle regie: chi sta dove, cosa si muove. Ogni passo (battuta, gag, reazione)
 * chiama `cut`, che annulla i tempi e le animazioni del passo prima: un tocco rapido non lascia
 * pose a metà.
 */
export function kit(scene: Phaser.Scene, place: PlaceKind, tools: Tools, still: boolean) {
  const { at, move, loop } = tools;
  let epoch = 0;
  const actors: object[] = [];
  /** Come `at`, ma solo se nel frattempo non è cominciato un altro passo. */
  const later = (ms: number, fn: () => void) => {
    const mine = epoch;
    at(ms, () => {
      if (mine === epoch) fn();
    });
  };
  const clearSigns = () => {
    for (const o of scene.children.list.filter((c) => c.name === SIGN)) {
      scene.tweens.killTweensOf(o);
      o.destroy();
    }
  };
  const cut = () => {
    epoch++;
    for (const o of actors) scene.tweens.killTweensOf(o);
    clearSigns();
  };
  const keep = <T extends object>(o: T): T => {
    actors.push(o);
    return o;
  };
  const person = (
    look: BustLook,
    x: number,
    bottom: number,
    frame: BustFrame,
    depth: number,
  ): Actor => {
    const key = ensureBust(scene, look);
    const sprite = keep(
      scene.add.sprite(x, bottom, key, bustFrame(frame)).setOrigin(0.5, 1).setDepth(depth),
    );
    return { sprite, key };
  };
  const pose = (a: Actor, frame: BustFrame) => a.sprite.stop().setFrame(bustFrame(frame));
  const play = (
    a: Actor,
    name: 'talk' | 'ring' | 'nod' | 'dance' | 'speakUp',
    fallback: BustFrame,
  ) => {
    if (still) {
      pose(a, fallback);
      return;
    }
    if ((name === 'dance' || name === 'speakUp') && !scene.anims.exists(`${a.key}-${name}`))
      scene.anims.create({
        key: `${a.key}-${name}`,
        frames: EXTRA[name].frames.map((f) => ({ key: a.key, frame: bustFrame(f) })),
        frameRate: EXTRA[name].rate,
        repeat: -1,
      });
    a.sprite.play(`${a.key}-${name}`);
  };
  /** Parla tenendo l'oggetto in alto, poi resta fermo col braccio alzato. */
  const talkUp = (a: Actor, ms = 2200) => {
    play(a, 'speakUp', 'hold');
    later(ms, () => pose(a, 'hold'));
  };
  /** Parla per un paio di secondi, poi chiude la bocca: nessuno parla all'infinito. */
  const talk = (a: Actor, rest: BustFrame = 'idle', ms = 2400) => {
    play(a, 'talk', 'talk');
    later(ms, () => pose(a, rest));
  };
  /** Entra dal lato indicato fino al proprio posto. */
  const enter = (a: Actor, from: -1 | 1, delay = 0) => {
    const x = a.sprite.x;
    if (still) return;
    a.sprite.x = from < 0 ? -BUST_W : ROOM_W + BUST_W;
    move(a.sprite, { x }, 420, delay, 'Quad.easeOut');
    // Passo: piccolo saliscendi mentre cammina.
    scene.tweens.add({
      targets: a.sprite,
      y: a.sprite.y - 2,
      duration: 105,
      delay,
      yoyo: true,
      repeat: 1,
    });
  };
  /** Punto della mano destra alzata, per agganciare campanella, foglio e pendolino. */
  const hand = (x: number, bottom: number) => ({
    x: x - BUST_W / 2 + RAISED_HAND.x + 1,
    y: bottom - BUST_H + RAISED_HAND.y,
  });
  /** Scritta a tutta larghezza; resta un paio di secondi, poi lascia libera la stanza. */
  const sign = (text: string, color: number, delay = 0, y = 12) =>
    later(delay, () => {
      tools.banner(text, color, 0, y, ROOM_W);
      later(2200, clearSigns);
    });
  const hop = (o: { y: number }, base: number, h: number, ms: number, delay = 0) => {
    move(o, { y: base - h }, ms, delay, 'Quad.easeOut');
    move(o, { y: base }, ms, delay + ms, 'Quad.easeIn');
  };
  const mark = (x: number, y: number) =>
    later(0, () => {
      // Segno di scena: se il passo cambia prima dei 900 ms lo toglie `cut`.
      const m = trackSign(
        scene.add
          .image(x, y, textTexture(scene, '!', GOLD))
          .setDepth(60)
          .setScale(2),
      );
      move(m, { y: y - 3 }, 160, 0, 'Back.easeOut');
      later(900, () => m.destroy());
    });
  /** Ripete un salto per un po': esultanza, risata, ballo. */
  const bounce = (o: { y: number }, base: number, h: number, ms: number) => {
    o.y = base;
    if (!still) loop(o, { y: base - h }, ms);
  };
  const lowered = (o: Image) => {
    move(o, { alpha: 0 }, 200);
  };
  /** Lampo di una macchina fotografica: compare e si spegne `times` volte. */
  const flashAt = (x: number, y: number, times = 1, delay = 0) =>
    later(delay, () => {
      // Segno, non attore: `cut` ne ferma il tween e lo toglie, invece di lasciarlo acceso a metà.
      const f = trackSign(scene.add.image(x, y, 'prop-flash').setDepth(70));
      if (still) {
        f.destroy();
        return;
      }
      f.setAlpha(0);
      scene.tweens.add({
        targets: f,
        alpha: 1,
        duration: 60,
        yoyo: true,
        repeat: times - 1,
        repeatDelay: 180,
        onComplete: () => f.destroy(),
      });
    });
  /** Il primo piano del fondale ritagliato da `cropY` in giù, davanti ai busti. */
  const desk = (cropY: number) =>
    scene.add
      .image(0, 0, ensurePlace(scene, place, OURS))
      .setOrigin(0)
      .setCrop(0, cropY, ROOM_W, ROOM_H - cropY)
      .setDepth(20);

  return {
    scene,
    still,
    ...tools,
    /** Come quello del regista, ma un passo nuovo annulla i colpi non ancora partiti. */
    impact: (strong: boolean, delay: number) => later(delay, () => tools.impact(strong, 0)),
    later,
    clearSigns,
    cut,
    keep,
    person,
    pose,
    play,
    talkUp,
    talk,
    enter,
    hand,
    sign,
    hop,
    mark,
    bounce,
    lowered,
    flashAt,
    desk,
  };
}

export type Kit = ReturnType<typeof kit>;
