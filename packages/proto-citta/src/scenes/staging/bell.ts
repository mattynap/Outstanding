import { CAST_LOOK } from '../../pixel/cast';
import { SKINS } from '../../pixel/pixel-art';
import { bench } from '../../pixel/props';
import { STORY_SIGNS } from '../../text/story.it';
import { GOLD, OURS, type Kit, type Staging } from './kit';

export function bell(k: Kit): Staging {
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
    talkUp,
    enter,
    hand,
    sign,
    hop,
    mark,
    bounce,
    lowered,
  } = k;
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
