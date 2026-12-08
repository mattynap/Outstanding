import { CAST_LOOK } from '../../pixel/cast';
import { PROP_KEYS, fans } from '../../pixel/props';
import { ROOM_H } from '../../pixel/rooms';
import { OURS, type Kit, type Staging } from './kit';

/** Campetto: Dario inquadra la coppa sul muretto col telefono; dietro, il quartiere in posa. */
export function selfie(k: Kit): Staging {
  const { scene, still, move, loop, impact, later, cut, keep, person, pose, talkUp } = k;
  const { enter, hand, bounce, flashAt, desk } = k;
  // Il quartiere sta dietro il muretto: si vedono teste e sciarpe sopra la cima.
  const crowdAt = { x: 22, y: 58 };
  const crowd = keep(
    scene.add
      .image(crowdAt.x, crowdAt.y + 24, fans(scene, OURS, 3))
      .setOrigin(0, 1)
      .setDepth(10),
  );
  desk(53);
  const cupAt = { x: 108, y: 53 };
  const cup = keep(scene.add.image(cupAt.x, cupAt.y, PROP_KEYS.cup).setOrigin(0.5, 1).setDepth(22));
  const rival = person(CAST_LOOK.rival, 66, ROOM_H, 'hold', 25);
  const grip = hand(66, ROOM_H);
  const phoneAt = { x: grip.x, y: grip.y - 4 };
  const phone = keep(
    scene.add.image(phoneAt.x, phoneAt.y, PROP_KEYS['phone-big']).setDepth(26).setAngle(8),
  );
  // Per la risposta di mestiere: due bottiglie e il pallone fra loro.
  const bottles = [104, 128].map((x) =>
    keep(scene.add.image(x, 94, 'prop-bottle').setOrigin(0.5, 1).setDepth(30).setAlpha(0)),
  );
  const ball = keep(scene.add.image(104, 89, PROP_KEYS.ball).setDepth(31).setAlpha(0));

  /** Telefono alzato verso il muretto. */
  const aim = () => {
    pose(rival, 'hold');
    phone.setPosition(phoneAt.x, phoneAt.y).setAngle(8).setAlpha(1);
  };
  const reset = () => {
    aim();
    cup.setPosition(cupAt.x, cupAt.y).setAlpha(1);
    crowd.setPosition(crowdAt.x, crowdAt.y).setAlpha(1);
    for (const b of bottles) b.setAlpha(0);
    ball.setAlpha(0);
  };
  const click = (times: number, delay = 0) => flashAt(phoneAt.x + 1, phoneAt.y - 2, times, delay);

  crowd.setY(crowdAt.y + 24);
  enter(rival, -1);
  later(420, aim);
  later(450, () => talkUp(rival, 2200));

  return {
    speak(step) {
      cut();
      reset();
      if (step === 'open') {
        crowd.setY(crowdAt.y + 24);
        talkUp(rival, 2200);
      } else {
        // Il quartiere sale dietro il muretto, tutti in posa.
        crowd.setY(crowdAt.y + 24);
        move(crowd, { y: crowdAt.y }, 500, 0, 'Back.easeOut');
        aim();
      }
    },
    gag() {
      cut();
      reset();
      // Scatti a raffica: il quartiere si stringe a ogni lampo.
      click(4);
      impact(false, 0);
      if (!still) loop(crowd, { y: crowdAt.y - 2 }, 240);
      if (!still) loop(phone, { angle: 4 }, 240);
    },
    react(choice) {
      cut();
      reset();
      if (choice === 0) {
        // Tutti stretti attorno alla coppa: Dario sorride e scatta.
        move(crowd, { x: cupAt.x - 42 }, 500, 0, 'Quad.easeOut');
        bounce(crowd, crowdAt.y, 2, 260);
        later(500, () => pose(rival, 'smile'));
        later(500, () => phone.setAlpha(0));
        click(1, 450);
      } else if (choice === 1) {
        // La coppa sale sopra la testa di Dario, poi lui ti abbassa il braccio.
        move(cup, { x: 70, y: 40 }, 380, 0, 'Quad.easeOut');
        click(1, 380);
        impact(false, 380);
        later(1000, () => {
          pose(rival, 'idle');
          phone.setAlpha(0);
        });
        move(cup, { x: cupAt.x, y: cupAt.y }, 400, 1000, 'Quad.easeIn');
        later(1400, () => pose(rival, 'doubt'));
      } else {
        // Il quartiere se ne va, Dario fotografa il posto vuoto; tu dribbli fra due bottiglie.
        move(crowd, { y: crowdAt.y + 24 }, 600, 0, 'Quad.easeIn');
        click(1, 700);
        later(900, () => pose(rival, 'idle'));
        later(900, () => phone.setAlpha(0));
        for (const b of bottles) move(b, { alpha: 1 }, 200, 300);
        move(ball, { alpha: 1 }, 200, 300);
        if (!still) loop(ball, { x: 128 }, 500, 500);
        else ball.setX(116);
      }
    },
  };
}
