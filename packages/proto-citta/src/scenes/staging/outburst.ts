import { CAST_LOOK } from '../../pixel/cast';
import { BUST_W } from '../../pixel/pixel-people';
import { microphone, pressCrowd } from '../../pixel/props';
import { ROOM_H, ROOM_W } from '../../pixel/rooms';
import { STORY_SIGNS } from '../../text/story.it';
import { GOLD, type Kit, type Staging } from './kit';

export function outburst(k: Kit): Staging {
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
    talk,
    sign,
    desk,
  } = k;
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
