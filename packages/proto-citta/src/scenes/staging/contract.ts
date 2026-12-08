import { CAST_LOOK } from '../../pixel/cast';
import { SKINS } from '../../pixel/pixel-art';
import { BUST_W } from '../../pixel/pixel-people';
import { bench } from '../../pixel/props';
import { ROOM_W } from '../../pixel/rooms';
import { STORY_SIGNS } from '../../text/story.it';
import { type Kit, type Staging } from './kit';

export function contract(k: Kit): Staging {
  const {
    scene,
    still,
    move,
    loop,
    hitStop,
    impact,
    later,
    cut,
    keep,
    person,
    pose,
    play,
    talkUp,
    enter,
    hand,
    sign,
    hop,
    bounce,
  } = k;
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
