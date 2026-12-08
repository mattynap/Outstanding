import { CAST_LOOK } from '../../pixel/cast';
import { fans } from '../../pixel/props';
import { ROOM_H } from '../../pixel/rooms';
import { STORY_SIGNS } from '../../text/story.it';
import { OURS, type Kit, type Staging } from './kit';

export function airport(k: Kit): Staging {
  const {
    scene,
    still,
    move,
    loop,
    later,
    cut,
    keep,
    person,
    pose,
    play,
    talk,
    enter,
    sign,
    bounce,
  } = k;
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
