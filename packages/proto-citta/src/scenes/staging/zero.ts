import { CAST_LOOK } from '../../pixel/cast';
import { STORY_SIGNS } from '../../text/story.it';
import { type Kit, type Staging } from './kit';

export function zero(k: Kit): Staging {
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
    sign,
    bounce,
    desk,
  } = k;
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
