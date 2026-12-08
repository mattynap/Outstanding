import { CAST_LOOK } from '../../pixel/cast';
import { BUST_W } from '../../pixel/pixel-people';
import { PROP_KEYS, bench } from '../../pixel/props';
import { ROOM_H, ROOM_W } from '../../pixel/rooms';
import { REPORTER, type Kit, type Staging } from './kit';

/** Spogliatoio: Bertazzi gira il cartello, sole o nuvola; un cronista sbircia dal lato. */
export function switchScene(k: Kit): Staging {
  const { scene, still, move, loop, later, cut, keep, person, pose, play, talkUp, enter } = k;
  const { hand, mark, flashAt, lowered } = k;
  // Dentro la fascia che si vede anche a 390 px.
  const peekX = 120;
  const reporter = person(REPORTER, ROOM_W + BUST_W, 72, 'doubt', 9);
  reporter.sprite.setFlipX(true);
  const coach = person(CAST_LOOK.coach, 76, 72, 'idle', 10);
  scene.add.image(0, 64, bench(scene)).setOrigin(0).setDepth(20);
  const grip = hand(76, 72);
  const card = keep(
    scene.add
      .image(grip.x, grip.y + 4, PROP_KEYS.sun)
      .setOrigin(0.5, 1)
      .setDepth(12),
  );
  // Per la risposta del cuore: i cartelli posati sulla panca e due sedie in primo piano.
  const rested = [
    keep(scene.add.image(36, 65, PROP_KEYS.sun).setOrigin(0.5, 1).setDepth(21).setAlpha(0)),
    keep(scene.add.image(54, 65, PROP_KEYS.cloud).setOrigin(0.5, 1).setDepth(21).setAlpha(0)),
  ];
  const chairs = [56, 104].map((x) =>
    keep(
      scene.add
        .image(x, ROOM_H + 40, PROP_KEYS.chair)
        .setOrigin(0.5, 1)
        .setScale(2)
        .setDepth(30),
    ),
  );
  const ball = keep(scene.add.image(80, 88, PROP_KEYS.ball).setScale(2).setDepth(31).setAlpha(0));

  let cloudy = false;
  const show = (cloud: boolean) => {
    cloudy = cloud;
    card.setTexture(cloud ? PROP_KEYS.cloud : PROP_KEYS.sun);
  };
  /** Il cartello si gira come una paletta: si stringe, cambia faccia, si riapre. */
  const turn = () => {
    if (still) {
      show(!cloudy);
      return;
    }
    scene.tweens.add({
      targets: card,
      scaleX: 0,
      duration: 70,
      yoyo: true,
      onYoyo: () => show(!cloudy),
    });
  };
  /** Alterna sole e nuvola finché un altro passo non lo ferma. */
  const alternate = (ms: number) => {
    if (still) return;
    const tick = () => {
      turn();
      later(ms, tick);
    };
    later(ms, tick);
  };
  const raise = () => {
    pose(coach, 'hold');
    card
      .setPosition(grip.x, grip.y + 4)
      .setScale(1)
      .setAlpha(1);
  };
  const reset = () => {
    raise();
    show(false);
    for (const r of rested) r.setAlpha(0);
    for (const c of chairs) c.setY(ROOM_H + 40);
    ball.setAlpha(0);
  };
  const peek = () => reporter.sprite.setX(peekX);

  enter(coach, -1);
  later(420, raise);
  later(450, () => talkUp(coach, 2000));
  alternate(900);

  return {
    speak(step) {
      cut();
      reset();
      if (step === 'open') {
        reporter.sprite.setX(ROOM_W + BUST_W);
        talkUp(coach, 2000);
        alternate(900);
      } else {
        // Il cronista sbircia dal lato, taccuino aperto; i cartelli restano alzati.
        reporter.sprite.setX(ROOM_W + BUST_W);
        move(reporter.sprite, { x: peekX }, 420, 0, 'Quad.easeOut');
        later(450, () => pose(reporter, 'hold'));
        alternate(900);
      }
    },
    gag() {
      cut();
      reset();
      peek();
      pose(reporter, 'hold');
      // Sole, nuvola, sole, nuvola: il giudizio cambia a ogni giocata.
      alternate(280);
      mark(grip.x + 6, grip.y - 26);
    },
    react(choice) {
      cut();
      reset();
      peek();
      if (choice === 0) {
        // Cartelli posati sulla panca, due sedie davanti allo schermo.
        lowered(card);
        later(0, () => pose(coach, 'idle'));
        for (const r of rested) move(r, { alpha: 1 }, 200, 200);
        chairs.forEach((c, i) => move(c, { y: ROOM_H + 4 }, 320, 400 + i * 180, 'Back.easeOut'));
        later(800, () => play(coach, 'nod', 'smile'));
        pose(reporter, 'idle');
      } else if (choice === 1) {
        // Resta la nuvola; il cronista scatta e scappa a scrivere.
        show(true);
        pose(coach, 'doubt');
        card.setPosition(grip.x, grip.y + 4);
        pose(reporter, 'smile');
        flashAt(peekX - 8, 40, 2, 200);
        move(reporter.sprite, { x: ROOM_W + BUST_W }, 500, 900, 'Quad.easeIn');
      } else {
        // Il cronista esce; tu ripeti il movimento sbagliato, avanti e indietro.
        lowered(card);
        later(0, () => play(coach, 'nod', 'idle'));
        move(reporter.sprite, { x: ROOM_W + BUST_W }, 500, 200, 'Quad.easeIn');
        move(ball, { alpha: 1 }, 150, 300);
        if (!still) loop(ball, { x: 104 }, 600, 500);
      }
    },
  };
}
