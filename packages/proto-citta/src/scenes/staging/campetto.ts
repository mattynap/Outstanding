import { CAST_LOOK } from '../../pixel/cast';
import { CELL_H, FEET_Y, FRAME, HAIRS, SKINS, ensurePlayer } from '../../pixel/pixel-art';
import { BUST_W } from '../../pixel/pixel-people';
import { ROOM_H } from '../../pixel/rooms';
import { STORY_SIGNS } from '../../text/story.it';
import { type Kit, type Staging } from './kit';

export function campetto(k: Kit): Staging {
  const {
    scene,
    still,
    move,
    loop,
    impact,
    later,
    cut,
    keep,
    person,
    pose,
    play,
    talk,
    enter,
    hand,
    sign,
    hop,
    bounce,
    lowered,
  } = k;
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
