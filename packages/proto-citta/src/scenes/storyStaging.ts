import type Phaser from 'phaser';
import { CAST_LOOK, THEIRS } from '../pixel/cast';
import type { director } from '../pixel/director';
import { CELL_H, FEET_Y, FRAME, HAIRS, SKINS, ensurePlayer, textTexture } from '../pixel/pixel-art';
import {
  BUST_H,
  BUST_W,
  RAISED_HAND,
  bustFrame,
  ensureBust,
  type BustFrame,
  type BustLook,
} from '../pixel/pixel-people';
import { bench, crest, ensureProps, fans, microphone, pressCrowd } from '../pixel/props';
import { ROOM_H, ROOM_W, ensurePlace } from '../pixel/rooms';
import { SCENES, type SceneId } from '../sim/career/story-content';
import { HOME_KIT } from '../sprites/palette';
import { STORY_SIGNS } from '../text/story.it';
import type { StoryStep } from '../view/storyView';

type Tools = ReturnType<typeof director>;
type Sprite = Phaser.GameObjects.Sprite;
type Image = Phaser.GameObjects.Image;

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
const OURS = parseInt(HOME_KIT.shirt[1].slice(1), 16);
const GOLD = 0xf2c555;

interface Actor {
  sprite: Sprite;
  key: string;
}

/**
 * Regia delle otto scene: chi sta dove, cosa si muove. Ogni passo (battuta, gag, reazione) annulla
 * i tempi e le animazioni del passo prima: un tocco rapido non lascia pose a metà.
 */
export function stage(scene: Phaser.Scene, id: SceneId, tools: Tools, still: boolean): Staging {
  const { at, move, loop, hitStop, banner, impact } = tools;
  ensureProps(scene);
  const place = SCENES.find((s) => s.id === id)!.place;
  scene.add
    .image(0, 0, ensurePlace(scene, place, OURS))
    .setOrigin(0)
    .setDepth(0);

  /* ---------------------------------------------------------------- strumenti comuni */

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
  const person = (look: BustLook, x: number, bottom: number, frame: BustFrame, depth: number) => {
    const key = ensureBust(scene, look);
    const sprite = keep(
      scene.add.sprite(x, bottom, key, bustFrame(frame)).setOrigin(0.5, 1).setDepth(depth),
    );
    return { sprite, key };
  };
  const pose = (a: Actor, frame: BustFrame) => a.sprite.stop().setFrame(bustFrame(frame));
  /** Animazioni in più rispetto a quelle dei busti: ballo e parlare col braccio alzato. */
  const EXTRA: Record<'dance' | 'speakUp', { frames: BustFrame[]; rate: number }> = {
    dance: { frames: ['shout', 'smile'], rate: 4 },
    // Chi tiene in mano campanella, foglio o pendolino parla senza abbassare il braccio.
    speakUp: { frames: ['hold', 'ring', 'hold', 'hold'], rate: 5 },
  };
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
      banner(text, color, 0, y, ROOM_W);
      later(2200, clearSigns);
    });
  const hop = (o: { y: number }, base: number, h: number, ms: number, delay = 0) => {
    move(o, { y: base - h }, ms, delay, 'Quad.easeOut');
    move(o, { y: base }, ms, delay + ms, 'Quad.easeIn');
  };
  const mark = (x: number, y: number) =>
    later(0, () => {
      const m = scene.add
        .image(x, y, textTexture(scene, '!', GOLD))
        .setDepth(60)
        .setScale(2);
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
  const desk = (cropY: number) =>
    scene.add
      .image(0, 0, ensurePlace(scene, place, OURS))
      .setOrigin(0)
      .setCrop(0, cropY, ROOM_W, ROOM_H - cropY)
      .setDepth(20);

  const noop: Staging = { speak: () => {}, gag: () => {}, react: () => {} };
  const builders: Record<SceneId, () => Staging> = {
    campetto,
    bell,
    contract,
    outburst,
    zero,
    pendulum,
    airport,
    tunnel,
    // provvisorio: fondale in arrivo (blocco 9b); regia riusata dalla scena più simile
    delivery: campetto,
    selfie: campetto,
    socks: bell,
    switch: bell,
    connection: outburst,
    receipt: contract,
    chalk: bell,
    pasta: contract,
    replay: pendulum,
    dedication: contract,
    echo: tunnel,
  };
  return builders[id]?.() ?? noop;

  /* ---------------------------------------------------------------- 1. campetto */

  function campetto(): Staging {
    const rival = person(CAST_LOOK.rival, 58, ROOM_H, 'hold', 20);
    const kidKey = ensurePlayer(scene, {
      shirt: 0xe0567a,
      shorts: 0x2a2335,
      skin: SKINS[1],
      hair: HAIRS[0],
    });
    const kid = keep(
      scene.add
        .sprite(130, 54, kidKey, FRAME.idle)
        .setOrigin(0.5, FEET_Y / CELL_H)
        .setDepth(8),
    );
    const phone = keep(scene.add.image(136, 41, 'prop-phone').setDepth(9));
    const rec = keep(scene.add.rectangle(137, 38, 1, 1, 0xff3b30).setDepth(10));
    const grip = hand(58, ROOM_H);
    const ball = keep(scene.add.image(grip.x, grip.y - 3, 'prop-ball').setDepth(22));
    const ballRest = { x: 106, y: 88 };
    if (!still) scene.tweens.add({ targets: rec, alpha: 0, duration: 400, yoyo: true, repeat: -1 });

    enter(rival, -1);
    // Il pallone arriva al giocatore: si avvicina alla camera e resta in primo piano.
    later(650, () => pose(rival, 'talk'));
    move(ball, { x: ballRest.x, y: ballRest.y, scale: 2 }, 380, 650, 'Quad.easeIn');
    later(1050, () => talk(rival));

    return {
      speak(step) {
        cut();
        if (step === 'open') talk(rival);
        else {
          // Seconda battuta: il ragazzino sul muretto alza il telefono.
          pose(rival, 'idle');
          kid.setFrame(FRAME.cheer);
          hop(kid, 54, 3, 140);
          later(400, () => kid.setFrame(FRAME.idle));
        }
        ball.setPosition(ballRest.x, ballRest.y).setScale(2);
      },
      gag() {
        cut();
        ball.setPosition(ballRest.x, ballRest.y).setScale(2);
        pose(rival, 'doubt');
        kid.setFrame(FRAME.cheer);
        bounce(kid, 54, 2, 220);
        phone.setY(41);
        loop(phone, { y: 39 }, 220);
        loop(ball, { y: ballRest.y - 2 }, 500);
      },
      react(choice) {
        cut();
        kid.setY(54).setFrame(FRAME.idle);
        phone.setY(41).setAlpha(1);
        ball.setPosition(ballRest.x, ballRest.y).setScale(2);
        if (choice === 0) {
          // Pizza per tutti: il Rivale accetta, il ragazzino esulta.
          play(rival, 'nod', 'smile');
          kid.setFrame(FRAME.cheer);
          bounce(kid, 54, 3, 260);
        } else if (choice === 1) {
          // Il balletto finisce in rete: il Rivale non ride.
          sign(STORY_SIGNS.viral, 0xe0567a, 0);
          kid.setFrame(FRAME.cheer);
          bounce(kid, 54, 4, 180);
          later(0, () => {
            const f = scene.add.image(136, 38, 'prop-flash').setDepth(11);
            keep(f);
            if (!still) loop(f, { alpha: 0 }, 160);
            else f.setAlpha(0);
          });
          later(300, () => pose(rival, 'slam'));
          impact(false, 300);
        } else {
          // Cento palleggi: il Rivale se ne va, il ragazzino si annoia.
          pose(rival, 'idle');
          move(rival.sprite, { x: -BUST_W }, 700, 200, 'Quad.easeIn');
          lowered(phone);
          rec.setAlpha(0);
          if (!still) loop(ball, { y: ballRest.y - 16 }, 320);
        }
      },
    };
  }

  /* ---------------------------------------------------------------- 2. campanella */

  function bell(): Staging {
    const coach = person(CAST_LOOK.coach, 80, 72, 'idle', 10);
    scene.add.image(0, 64, bench(scene)).setOrigin(0).setDepth(20);
    const mates = [
      person(
        { skin: SKINS[2], hair: 0x111114, top: OURS, outfit: 'shirt', hairStyle: 'curly' },
        30,
        104,
        'phone',
        30,
      ),
      person(
        { skin: SKINS[1], hair: 0x5b3a1f, top: OURS, outfit: 'shirt', hairStyle: 'short' },
        130,
        104,
        'yawn',
        30,
      ),
    ] as const;
    const grip = hand(80, 72);
    const bellImg = keep(
      scene.add
        .image(grip.x, grip.y - 1, 'prop-bell')
        .setOrigin(0.5, 0.1)
        .setDepth(12)
        .setAlpha(0),
    );
    const rings = [-1, 1].map((side) =>
      keep(
        scene.add
          .image(grip.x + side * 9, grip.y + 3, 'prop-ring')
          .setFlipX(side < 0)
          .setDepth(13)
          .setAlpha(0),
      ),
    );
    const phone = keep(scene.add.image(32, 90, 'prop-phone').setDepth(35));
    const idleMates = () => {
      pose(mates[0], 'phone');
      pose(mates[1], 'yawn');
      mates[0].sprite.y = 104;
      mates[1].sprite.y = 104;
      loop(mates[1].sprite, { y: 105 }, 900);
      loop(mates[0].sprite, { y: 103 }, 1300);
    };
    const raise = () => {
      pose(coach, 'hold');
      bellImg.setAlpha(1).setAngle(-10);
      loop(bellImg, { angle: 10 }, 260);
    };
    const ring = (times: number) => {
      play(coach, 'ring', 'ring');
      bellImg.setAlpha(1).setAngle(-35);
      if (!still)
        scene.tweens.add({ targets: bellImg, angle: 35, duration: 90, yoyo: true, repeat: times });
      for (const [i, r] of rings.entries()) {
        r.setAlpha(still ? 1 : 0);
        if (!still)
          scene.tweens.add({
            targets: r,
            alpha: 1,
            duration: 140,
            delay: 80 + i * 70,
            yoyo: true,
            repeat: Math.ceil(times / 2),
          });
      }
    };

    idleMates();
    enter(coach, -1);
    later(480, raise);
    later(520, () => talkUp(coach, 2000));

    return {
      speak(step) {
        cut();
        idleMates();
        if (step === 'open') {
          raise();
          talkUp(coach, 2000);
        } else {
          // La campanella trilla ancora, piano.
          ring(3);
          later(800, raise);
        }
      },
      gag() {
        cut();
        phone.setPosition(32, 90).setAngle(0).setAlpha(1);
        ring(9);
        for (const mate of mates) {
          later(320, () => pose(mate, 'wide'));
          hop(mate.sprite, 104, 4, 120, 320);
          mark(mate.sprite.x + 8, 56);
        }
        // Il telefono vola via dalle mani del distratto.
        if (!still) {
          scene.tweens.add({ targets: phone, x: 4, angle: -540, duration: 700, delay: 320 });
          scene.tweens.add({
            targets: phone,
            y: 62,
            duration: 300,
            delay: 320,
            ease: 'Quad.easeOut',
            yoyo: true,
          });
        }
        later(1020, () => phone.setAlpha(0));
        if (still) phone.setAlpha(0);
        impact(false, 320);
        sign(STORY_SIGNS.ring, GOLD, 260);
        later(1600, () => pose(coach, 'hold'));
        move(bellImg, { angle: 0 }, 200, 1600);
      },
      react(choice) {
        cut();
        for (const r of rings) r.setAlpha(0);
        for (const m of mates) m.sprite.y = 104;
        if (choice === 0) {
          // «Sveglio, Mister!»: il Mister approva e abbassa la campanella.
          play(coach, 'nod', 'smile');
          lowered(bellImg);
          for (const m of mates) pose(m, 'idle');
        } else if (choice === 1) {
          // Lo spogliatoio ride, il Mister no.
          for (const [i, m] of mates.entries()) {
            pose(m, 'smile');
            bounce(m.sprite, 104, 2, 200 + i * 40);
          }
          pose(coach, 'slam');
          bellImg.setAngle(0);
          lowered(bellImg);
          impact(false, 0);
        } else {
          // Multa pagata, testa al lavoro: un cenno, niente di più.
          pose(coach, 'doubt');
          lowered(bellImg);
          later(700, () => play(coach, 'nod', 'smile'));
          for (const m of mates) pose(m, 'idle');
        }
      },
    };
  }

  /* ---------------------------------------------------------------- 3. contratto */

  function contract(): Staging {
    const reporter = person(
      {
        skin: SKINS[3],
        hair: 0x2a1c15,
        top: 0x6b6f78,
        outfit: 'suit',
        tie: 0x2f5d8a,
        hairStyle: 'side',
      },
      138,
      66,
      'doubt',
      6,
    );
    const agent = person(CAST_LOOK.agent, 74, 72, 'hold', 10);
    scene.add.image(0, 64, bench(scene)).setOrigin(0).setDepth(20);
    const grip = hand(74, 72);
    const sheet = keep(
      scene.add
        .image(grip.x, grip.y - 2, 'prop-contract')
        .setOrigin(0.5, 0.2)
        .setDepth(12),
    );
    const onBench = { x: 60, y: 62, angle: -8 };
    const pen = keep(scene.add.image(104, 63, 'prop-pen').setDepth(21).setAngle(6));
    const phoneAt = { x: 74, y: 61 };
    const rings = [-1, 1].map((side) =>
      keep(
        scene.add
          .image(phoneAt.x + side * 8, phoneAt.y - 2, 'prop-ring')
          .setFlipX(side < 0)
          .setDepth(13)
          .setAlpha(0),
      ),
    );
    const wave = () => {
      pose(agent, 'hold');
      sheet
        .setPosition(grip.x, grip.y - 2)
        .setAngle(-12)
        .setDepth(12);
      loop(sheet, { angle: 12 }, 240);
    };
    enter(agent, 1);
    later(440, () => {
      wave();
      talkUp(agent);
    });

    return {
      speak(step) {
        cut();
        if (step === 'open') {
          wave();
          talkUp(agent);
        } else {
          // Seconda battuta: la penna sul tavolo, il cronista che aspetta.
          wave();
          move(pen, { angle: -6 }, 160);
          move(pen, { angle: 6 }, 160, 160);
          pose(reporter, 'talk');
          later(900, () => pose(reporter, 'doubt'));
        }
      },
      gag() {
        cut();
        // Il foglio sbatte sulla panca, poi il telefono non smette di squillare.
        pose(agent, 'slam');
        move(sheet, onBench, 140, 0, 'Quad.easeIn');
        later(140, () => {
          sheet.setDepth(21);
          hitStop(70);
        });
        impact(false, 140);
        hop(pen, 63, 4, 90, 140);
        later(520, () => pose(agent, 'phone'));
        for (const [i, r] of rings.entries()) {
          r.setAlpha(still ? 1 : 0);
          if (!still)
            scene.tweens.add({
              targets: r,
              alpha: 1,
              duration: 120,
              delay: 560 + i * 60,
              yoyo: true,
              repeat: -1,
              repeatDelay: 260,
            });
        }
        sign(STORY_SIGNS.call, 0x7fd0ff, 520);
      },
      react(choice) {
        cut();
        for (const r of rings) r.setAlpha(0);
        sheet.setPosition(onBench.x, onBench.y).setAngle(onBench.angle).setDepth(21);
        if (choice === 0) {
          // Firma subito: la penna va sul foglio, il procuratore sospira.
          move(pen, { x: 64, y: 64, angle: -30 }, 260, 0, 'Quad.easeOut');
          pose(agent, 'doubt');
          later(900, () => pose(agent, 'idle'));
        } else if (choice === 1) {
          // L'offerta grossa: il procuratore balla.
          play(agent, 'dance', 'shout');
          bounce(agent.sprite, 72, 2, 250);
          move(sheet, { y: onBench.y - 3 }, 120);
        } else {
          // Clausola per clausola: stretta di mano, il cronista se ne va.
          play(agent, 'nod', 'smile');
          move(reporter.sprite, { x: ROOM_W + BUST_W }, 900, 300, 'Quad.easeIn');
        }
      },
    };
  }

  /* ---------------------------------------------------------------- 4. sala stampa */

  function outburst(): Staging {
    const coach = person(CAST_LOOK.coach, 80, 72, 'idle', 10);
    desk(62);
    const mics = [0xb8322b, 0x2f5d8a, GOLD].map((flag, i) =>
      keep(
        scene.add
          .image(66 + i * 14, 66, microphone(scene, flag))
          .setOrigin(0.5, 1)
          .setDepth(25)
          .setAngle((i - 1) * -8),
      ),
    );
    const bottle = keep(scene.add.image(122, 64, 'prop-bottle').setOrigin(0.5, 1).setDepth(25));
    const crowd = keep(scene.add.image(0, ROOM_H, pressCrowd(scene)).setOrigin(0, 1).setDepth(40));
    const spots = [
      [14, 80],
      [38, 76],
      [61, 86],
      [86, 79],
      [109, 88],
      [127, 77],
      [148, 84],
    ] as const;
    const flashes = spots.map(([x, y]) =>
      keep(scene.add.image(x, y, 'prop-flash').setDepth(45).setAlpha(0)),
    );
    const blink = (count: number, start: number, spread: number) => {
      if (still) return;
      flashes.forEach((f, i) =>
        scene.tweens.add({
          targets: f,
          alpha: 1,
          duration: 50,
          delay: start + ((i * 397) % spread),
          yoyo: true,
          repeat: count,
          repeatDelay: spread / 2,
        }),
      );
    };
    const settle = () => {
      mics.forEach((m, i) => m.setPosition(66 + i * 14, 66).setAngle((i - 1) * -8));
      bottle.setPosition(122, 64).setAngle(0);
      for (const f of flashes) f.setAlpha(0);
      crowd.setY(ROOM_H);
    };
    const slam = (delay: number) => {
      later(delay, () => {
        pose(coach, 'slam');
        hitStop(90);
      });
      impact(true, delay + 20);
      mics.forEach((mic, i) => {
        const a = (i - 1) * -8;
        move(mic, { y: 61, angle: a + (i % 2 ? 18 : -14) }, 110, delay + 20, 'Quad.easeOut');
        move(mic, { y: 66, angle: a + (i % 2 ? 8 : -6) }, 220, delay + 130, 'Bounce.easeOut');
      });
      later(delay + 20, () => {
        if (still) return;
        const papers = scene.add.particles(80, 62, 'prop-paper', {
          speed: { min: 30, max: 80 },
          angle: { min: 200, max: 340 },
          gravityY: 90,
          rotate: { min: 0, max: 360 },
          lifespan: 1400,
          emitting: false,
        });
        papers.setDepth(30).explode(16);
      });
      blink(6, delay + 40, 900);
    };

    // Apertura: il pugno sul tavolo che la battuta racconta.
    play(coach, 'talk', 'talk');
    later(450, () => pose(coach, 'shout'));
    slam(780);
    move(bottle, { angle: 90, x: 128, y: 66 }, 260, 800, 'Quad.easeIn');
    sign(STORY_SIGNS.outburst, 0xff8a6b, 820);
    later(1900, () => talk(coach, 'shout', 1600));

    return {
      speak(step) {
        cut();
        if (step === 'open') {
          talk(coach, 'shout', 2000);
        } else {
          // Seconda battuta: partono tutti i flash, i cronisti si sporgono.
          pose(coach, 'wide');
          blink(4, 0, 700);
          move(crowd, { y: ROOM_H - 2 }, 200);
        }
      },
      gag() {
        cut();
        settle();
        pose(coach, 'wide');
        blink(-1, 0, 1600);
        crowd.setY(ROOM_H - 2);
        loop(crowd, { y: ROOM_H - 3 }, 700);
        // Il microfono al centro è ancora acceso: vibra.
        if (!still) loop(mics[1]!, { angle: 4 }, 90);
      },
      react(choice) {
        cut();
        settle();
        if (choice === 0) {
          // Ti prendi la colpa: il Mister si calma.
          play(coach, 'nod', 'smile');
          blink(2, 0, 1200);
        } else if (choice === 1) {
          // Pugno anche tu: altri flash, il Mister se ne va.
          slam(0);
          later(200, () => pose(coach, 'shout'));
          move(coach.sprite, { x: ROOM_W + BUST_W }, 520, 1100, 'Quad.easeIn');
        } else {
          // Esci tra i flash: il Mister resta senza parole.
          pose(coach, 'doubt');
          blink(5, 0, 600);
        }
      },
    };
  }

  /* ---------------------------------------------------------------- 5. zero titoli */

  function zero(): Staging {
    // Sul maxischermo resta posto per il conteggio: la scritta del confronto si copre.
    scene.add.rectangle(70, 20, 20, 10, 0x0f3a5c).setOrigin(0).setDepth(1);
    const screen = keep(
      scene.add.rectangle(16, 6, 128, 40, 0xffffff).setOrigin(0).setDepth(3).setAlpha(0),
    );
    const big = keep(scene.add.image(114, 26, 'prop-zero').setDepth(4).setScale(0));
    const rival = person(CAST_LOOK.rival, 62, 72, 'idle', 10);
    desk(64);
    const reveal = (delay: number) => {
      later(delay, () => pose(rival, 'hold'));
      if (still) big.setScale(1);
      else {
        scene.tweens.add({ targets: big, scale: 1, duration: 320, delay, ease: 'Back.easeOut' });
        scene.tweens.add({ targets: screen, alpha: 0.6, duration: 60, delay, yoyo: true });
      }
    };

    enter(rival, 1);
    later(450, () => talk(rival, 'smile', 2200));

    return {
      speak(step) {
        cut();
        if (step === 'open') {
          // Conta sulle dita, ridendo.
          play(rival, 'talk', 'talk');
          later(900, () => pose(rival, 'hold'));
          later(1500, () => talk(rival, 'smile', 1200));
        } else pose(rival, 'smile');
      },
      gag() {
        cut();
        big.setScale(0).setAlpha(1);
        reveal(0);
        impact(false, 60);
        sign(STORY_SIGNS.zero, 0xff6b4a, 120, 84);
        later(700, () => pose(rival, 'smile'));
        bounce(rival.sprite, 72, 1, 180);
        if (!still) loop(big, { scale: 1.08 }, 420, 400);
      },
      react(choice) {
        cut();
        rival.sprite.y = 72;
        big.setScale(1).setAlpha(1);
        screen.setAlpha(0);
        if (choice === 0) {
          // Ridi con lui: ride anche lui.
          play(rival, 'nod', 'smile');
          bounce(rival.sprite, 72, 1, 200);
        } else if (choice === 1) {
          // «Meno di zero»: lo studio esplode, il Rivale smette di ridere.
          impact(true, 0);
          pose(rival, 'wide');
          later(500, () => pose(rival, 'slam'));
          move(big, { scale: 1.4, alpha: 0 }, 300, 300, 'Quad.easeIn');
        } else {
          // Collegamento staccato: lo schermo si spegne, il Rivale resta lì.
          pose(rival, 'doubt');
          move(big, { alpha: 0 }, 500);
          move(screen, { alpha: 0.15 }, 300);
        }
      },
    };
  }

  /* ---------------------------------------------------------------- 6. pendolino */

  function pendulum(): Staging {
    const home = keep(scene.add.image(42, 26, crest(scene, OURS, false)).setDepth(2));
    const away = keep(scene.add.image(118, 26, crest(scene, THEIRS, true)).setDepth(2));
    const host = person(CAST_LOOK.pundit, 80, 72, 'hold', 10);
    desk(64);
    const grip = hand(80, 72);
    const pend = keep(
      scene.add
        .image(grip.x, grip.y + 1, 'prop-pendulum')
        .setOrigin(0.5, 0)
        .setDepth(15),
    );
    const sway = (amp: number, ms: number) => {
      pend.setAngle(-amp);
      if (still) pend.setAngle(amp / 2);
      else loop(pend, { angle: amp }, ms);
    };
    const crests = () => {
      home.setScale(1).setAlpha(1);
      away.setScale(1).setAlpha(1);
    };

    enter(host, -1);
    sway(24, 760);
    later(450, () => talkUp(host));

    return {
      speak(step) {
        cut();
        crests();
        sway(24, 760);
        if (step === 'open') talkUp(host, 1800);
        else pose(host, 'hold');
      },
      gag() {
        cut();
        crests();
        pose(host, 'hold');
        // Oscilla forte, poi esita fra i due stemmi: il verdetto aspetta la risposta.
        pend.setAngle(-30);
        if (!still)
          scene.tweens.add({ targets: pend, angle: 30, duration: 240, yoyo: true, repeat: 3 });
        later(1000, () => {
          pose(host, 'ring');
          sway(10, 520);
          loop(home, { scale: 1.12 }, 520);
          loop(away, { scale: 1.12 }, 520, 520);
        });
      },
      react(choice) {
        cut();
        crests();
        if (choice === 0) {
          // Il soffio: il pendolino gira come una trottola, verdetto «campione».
          pose(host, 'shout');
          pend.setAngle(0);
          move(pend, { angle: 1080 }, 1000, 0, 'Cubic.easeOut');
          later(1000, () => pend.setAngle(0));
          sign(STORY_SIGNS.champion, GOLD, 900, 84);
          // Esulta col pendolino in alto: non lo posa mai.
          later(900, () => {
            pose(host, 'shout');
            if (!still)
              scene.tweens.add({
                targets: home,
                scale: 1.25,
                duration: 160,
                yoyo: true,
                repeat: 2,
              });
          });
          move(away, { alpha: 0.35 }, 300, 900);
        } else if (choice === 1) {
          // La pubblicità in diretta: il pendolino torna nel cassetto.
          pose(host, 'hold');
          pend.setAngle(0);
          move(pend, { y: grip.y + 30, alpha: 0 }, 400, 200, 'Quad.easeIn');
          later(600, () => pose(host, 'doubt'));
          move(home, { alpha: 0.35 }, 300, 600);
          move(away, { alpha: 0.35 }, 300, 600);
        } else {
          // Frasi fatte: il pendolino si ferma da solo, deluso.
          pose(host, 'hold');
          move(pend, { angle: 0 }, 700, 0, 'Sine.easeOut');
          later(800, () => pose(host, 'doubt'));
          move(pend, { y: grip.y + 30, alpha: 0 }, 300, 1200, 'Quad.easeIn');
        }
      },
    };
  }

  /* ---------------------------------------------------------------- 7. aeroporto */

  function airport(): Staging {
    // Tifosi dietro il nastro, sciarpe tese: il giocatore li ha davanti appena esce.
    const crowdY = 64;
    const crowd = keep(
      scene.add
        .image(6, crowdY, fans(scene, OURS, 7))
        .setOrigin(0, 1)
        .setDepth(5),
    );
    const flaps = [11, 18].map((y) =>
      keep(scene.add.image(49, y, 'prop-flap').setOrigin(0, 0).setDepth(3).setScale(1, 0)),
    );
    const agent = person(CAST_LOOK.agent, 116, ROOM_H, 'idle', 20);
    const chant = (h: number, ms: number) => {
      crowd.setY(crowdY).setAlpha(1);
      if (!still) loop(crowd, { y: crowdY - h }, ms);
    };
    const flip = (delay: number, times: number) => {
      if (still) return;
      flaps.forEach((f, i) =>
        scene.tweens.add({
          targets: f,
          scaleY: 1,
          duration: 70,
          delay: delay + i * 90,
          yoyo: true,
          repeat: times,
        }),
      );
    };

    chant(1, 600);
    enter(agent, 1);
    later(440, () => {
      pose(agent, 'doubt');
      later(500, () => talk(agent, 'phone', 2000));
    });

    return {
      speak(step) {
        cut();
        if (step === 'open') {
          chant(1, 600);
          talk(agent, 'phone', 2000);
        } else {
          // La folla canta più forte.
          pose(agent, 'phone');
          chant(2, 300);
        }
      },
      gag() {
        cut();
        pose(agent, 'phone');
        // Il tabellone gira le palette; la folla canta a ritmo.
        flip(0, 5);
        chant(2, 260);
      },
      react(choice) {
        cut();
        for (const f of flaps) f.setScale(1, 0);
        if (choice === 0) {
          // Esci agli arrivi: la folla salta, il procuratore porge il conto.
          chant(4, 180);
          sign(STORY_SIGNS.arrivals, 0xffd86b, 0, 38);
          pose(agent, 'doubt');
        } else if (choice === 1) {
          // L'altro volo: il procuratore balla, il tabellone cambia, la folla si spegne.
          play(agent, 'dance', 'smile');
          bounce(agent.sprite, ROOM_H, 2, 250);
          flip(0, 3);
          move(crowd, { y: crowdY + 6, alpha: 0.45 }, 900);
        } else {
          // Rinnovo senza interviste: stretta di mano, la folla resta dietro il nastro.
          play(agent, 'nod', 'smile');
          chant(1, 900);
        }
      },
    };
  }

  /* ---------------------------------------------------------------- 8. tunnel */

  function tunnel(): Staging {
    const glow = keep(
      scene.add.rectangle(64, 27, 32, 30, 0xfffbe8).setOrigin(0).setDepth(1).setAlpha(0),
    );
    const rival = person(CAST_LOOK.rival, 124, ROOM_H, 'idle', 18);
    const coach = person(CAST_LOOK.coach, 38, ROOM_H, 'idle', 20);
    const breathe = (ms: number, peak: number) => {
      glow.setAlpha(0);
      if (!still) loop(glow, { alpha: peak }, ms);
    };
    breathe(1200, 0.25);
    enter(coach, -1);
    enter(rival, 1, 500);
    later(450, () => talk(coach, 'idle', 2400));

    return {
      speak(step) {
        cut();
        breathe(1200, 0.25);
        if (step === 'open') {
          pose(rival, 'idle');
          talk(coach);
        } else {
          // Seconda battuta: tocca al Rivale, il Mister tace.
          pose(coach, 'doubt');
          talk(rival);
        }
      },
      gag() {
        cut();
        // Faccia a faccia: il Rivale fa un passo avanti, la luce dello stadio pulsa.
        pose(coach, 'doubt');
        pose(rival, 'idle');
        move(rival.sprite, { x: 108 }, 300, 0, 'Quad.easeOut');
        breathe(500, 0.45);
        sign(STORY_SIGNS.final, 0xfff3c4, 200);
      },
      react(choice) {
        cut();
        rival.sprite.x = 108;
        if (choice === 0) {
          // L'abbraccio: il Rivale ti viene incontro, il Mister sbuffa.
          play(rival, 'nod', 'smile');
          move(rival.sprite, { x: 92 }, 300, 0, 'Quad.easeOut');
          pose(coach, 'doubt');
        } else if (choice === 1) {
          // La provocazione: pugni stretti, poi se ne va verso la luce.
          pose(rival, 'slam');
          impact(false, 0);
          move(rival.sprite, { x: ROOM_W + BUST_W }, 600, 900, 'Quad.easeIn');
          later(400, () => play(coach, 'nod', 'smile'));
        } else {
          // Lo ignori: il Rivale resta lì, offeso; il Mister approva.
          pose(rival, 'wide');
          later(700, () => pose(rival, 'doubt'));
          play(coach, 'nod', 'smile');
        }
      },
    };
  }
}
