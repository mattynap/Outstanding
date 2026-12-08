import { CAST_LOOK, THEIRS } from '../../pixel/cast';
import { crest } from '../../pixel/props';
import { STORY_SIGNS } from '../../text/story.it';
import { GOLD, OURS, type Kit, type Staging } from './kit';

export function pendulum(k: Kit): Staging {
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
    talkUp,
    enter,
    hand,
    sign,
    desk,
  } = k;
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
