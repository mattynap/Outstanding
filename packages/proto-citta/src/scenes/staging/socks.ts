import { CAST_LOOK } from '../../pixel/cast';
import { BUST_W } from '../../pixel/pixel-people';
import { PROP_KEYS, bench } from '../../pixel/props';
import { ROOM_W } from '../../pixel/rooms';
import { type Kit, type Staging } from './kit';

/** Spogliatoio: Dario appende i calzettoni rossi sopra la lavagna, Bertazzi alza il sopracciglio. */
export function socks(k: Kit): Staging {
  const { scene, move, loop, later, cut, keep, person, pose, play, talk, enter } = k;
  const { hop, bounce, mark } = k;
  // Dario guarda la lavagna: girato, la mano alzata cade dal lato della lavagna.
  const rival = person(CAST_LOOK.rival, 80, 72, 'idle', 10);
  rival.sprite.setFlipX(true);
  // Il Mister entra in primo piano: dietro di lui le maglie appese gli farebbero da cappello.
  const coachX = 124;
  const coachY = 104;
  const coach = person(CAST_LOOK.coach, coachX, coachY, 'idle', 30);
  scene.add.image(0, 64, bench(scene)).setOrigin(0).setDepth(20);
  // Appesi al tubo sopra la lavagna.
  const hook = { x: 27, y: 5 };
  const inHand = { x: 64, y: 26 };
  const pair = keep(
    scene.add.image(hook.x, hook.y, PROP_KEYS.socks).setOrigin(0.5, 0).setDepth(12),
  );
  const cones = [60, 80, 100].map((x) =>
    keep(
      scene.add.image(x, 92, PROP_KEYS.cone).setOrigin(0.5, 1).setScale(2).setDepth(31).setAlpha(0),
    ),
  );

  const coachIn = () => {
    coach.sprite.setPosition(coachX, coachY).setAlpha(1);
  };
  const reset = () => {
    pair.setPosition(hook.x, hook.y).setAngle(0).setAlpha(1);
    for (const c of cones) c.setAlpha(0);
    rival.sprite.y = 72;
  };
  const coachOut = () => coach.sprite.setX(ROOM_W + BUST_W).setAlpha(0);

  coachOut();
  // Ingresso: Dario porta i calzettoni dalla mano al tubo.
  pair.setPosition(inHand.x, inHand.y);
  enter(rival, -1);
  later(420, () => pose(rival, 'hold'));
  move(pair, { x: hook.x, y: hook.y }, 360, 520, 'Back.easeOut');
  later(900, () => talk(rival, 'smile', 2200));

  return {
    speak(step) {
      cut();
      reset();
      if (step === 'open') {
        coachOut();
        talk(rival, 'smile', 2200);
      } else {
        // Entra il Mister e si ferma davanti ai calzettoni.
        pose(rival, 'idle');
        coachIn();
        enter(coach, 1);
        later(450, () => pose(coach, 'doubt'));
      }
    },
    gag() {
      cut();
      reset();
      coachIn();
      // I calzettoni dondolano; Dario se la ride, il Mister li fissa.
      pair.setAngle(-10);
      loop(pair, { angle: 10 }, 420);
      pose(rival, 'smile');
      bounce(rival.sprite, 72, 1, 220);
      pose(coach, 'doubt');
      mark(coachX + 8, 56);
    },
    react(choice) {
      cut();
      reset();
      coachIn();
      if (choice === 0) {
        // Dario ride; Bertazzi mette i calzettoni nel cassetto, senza una parola.
        pose(rival, 'smile');
        bounce(rival.sprite, 72, 2, 200);
        later(300, () => pose(coach, 'hold'));
        move(pair, { x: coachX + 16, y: 50 }, 500, 300, 'Quad.easeInOut');
        move(pair, { y: 90, alpha: 0 }, 300, 900, 'Quad.easeIn');
        later(1200, () => pose(coach, 'idle'));
      } else if (choice === 1) {
        // Dario applaude; il Mister libera la lavagna e non partecipa.
        play(rival, 'dance', 'smile');
        bounce(rival.sprite, 72, 2, 250);
        pose(coach, 'doubt');
        move(pair, { y: 50, angle: 30, alpha: 0 }, 500, 400, 'Quad.easeIn');
      } else {
        // Dario si riprende i calzettoni; il Mister ti passa i coni.
        move(pair, { x: inHand.x, y: inHand.y }, 300, 0, 'Quad.easeOut');
        later(0, () => pose(rival, 'hold'));
        move(pair, { alpha: 0 }, 200, 600);
        later(700, () => pose(rival, 'doubt'));
        play(coach, 'nod', 'smile');
        cones.forEach((c, i) => {
          c.setPosition(coachX - 10, 94).setAlpha(0);
          move(c, { alpha: 1 }, 100, 300 + i * 160);
          move(c, { x: 50 + i * 20, y: 92 }, 360, 300 + i * 160, 'Quad.easeOut');
        });
        hop(coach.sprite, coachY, 2, 120, 300);
      }
    },
  };
}
